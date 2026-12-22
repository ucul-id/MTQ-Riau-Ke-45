import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { ELEMENT_DETAILS } from '../config/elementDetails';
import { auth, db, handleFirestoreError, OperationType } from '../config/firebase';
import { EDITABLE_ELEMENTS_BY_ID, EditableElementId } from './georeference';

export const ELEMENT_PHOTOS_COLLECTION = 'elementPhotos';
export const ELEMENT_SETTINGS_COLLECTION = 'elementSettings';
export const RENDER_3D_PHOTO_KEY = '__render3d__';
export const MAX_DATA_URL_LENGTH = 700_000;
export const MAX_CAPTION_LENGTH = 240;
export const MAX_HIDDEN_KEYS = 50;
export const MAX_HIDDEN_KEY_LENGTH = 256;

export interface DefaultPhotoEntry {
  key: string;
  src: string;
  caption: string;
}

export type HiddenDefaultPhotosByElement = Partial<Record<EditableElementId, string[]>>;

export function getDefaultConceptPhotos(elementId: EditableElementId): DefaultPhotoEntry[] {
  const detail = ELEMENT_DETAILS[elementId];
  if (!detail) return [];
  if (detail.conceptPhotos && detail.conceptPhotos.length > 0) {
    return detail.conceptPhotos.map((photo) => ({
      key: photo.src,
      src: photo.src,
      caption: photo.caption,
    }));
  }
  if (detail.conceptPhotoUrl) {
    return [
      {
        key: detail.conceptPhotoUrl,
        src: detail.conceptPhotoUrl,
        caption: detail.conceptPhotoCaption,
      },
    ];
  }
  return [];
}

export interface CloudElementPhoto {
  id: string;
  elementId: EditableElementId;
  dataUrl: string;
  caption: string;
  ownerId: string;
  createdAtMs: number;
}

export type CloudPhotosByElement = Partial<Record<EditableElementId, CloudElementPhoto[]>>;

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function isValidElementId(value: unknown): value is EditableElementId {
  return (
    typeof value === 'string' &&
    value.length <= 64 &&
    VALID_ID_PATTERN.test(value) &&
    value in EDITABLE_ELEMENTS_BY_ID
  );
}

function sanitizeCaption(raw: string | undefined, fallback: string): string {
  const cleaned = (raw ?? fallback).trim().replace(/\s+/g, ' ');
  return cleaned.slice(0, MAX_CAPTION_LENGTH);
}

function compressImageElement(img: HTMLImageElement): string {
  const attempts: Array<{ maxWidth: number; quality: number }> = [
    { maxWidth: 1120, quality: 0.78 },
    { maxWidth: 960, quality: 0.72 },
    { maxWidth: 800, quality: 0.66 },
    { maxWidth: 640, quality: 0.6 },
  ];

  for (const attempt of attempts) {
    const scale = img.width > attempt.maxWidth ? attempt.maxWidth / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Konteks kanvas browser tidak tersedia untuk mengompresi foto.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
      return dataUrl;
    }
  }

  throw new Error('Ukuran foto terlalu besar untuk disimpan di database. Gunakan gambar beresolusi lebih kecil.');
}

export function compressImageFileForFirestore(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        try {
          resolve(compressImageElement(img));
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ensureDataUrlFitsFirestore(dataUrl: string): Promise<string> {
  if (dataUrl.length <= MAX_DATA_URL_LENGTH && dataUrl.startsWith('data:image/')) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Gagal memproses tangkapan gambar 3D.'));
    img.onload = () => {
      try {
        resolve(compressImageElement(img));
      } catch (err) {
        reject(err);
      }
    };
    img.src = dataUrl;
  });
}

export async function fetchAllCloudPhotos(): Promise<CloudPhotosByElement> {
  const path = ELEMENT_PHOTOS_COLLECTION;
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const grouped: CloudPhotosByElement = {};

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      if (!isValidElementId(data.elementId)) return;
      if (typeof data.dataUrl !== 'string' || !data.dataUrl.startsWith('data:image/')) return;

      const createdAtVal = data.createdAt;
      const createdAtMs =
        createdAtVal instanceof Timestamp ? createdAtVal.toMillis() : Date.now();

      const photo: CloudElementPhoto = {
        id: docSnap.id,
        elementId: data.elementId,
        dataUrl: data.dataUrl,
        caption: typeof data.caption === 'string' ? data.caption : '',
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
        createdAtMs,
      };

      const existing = grouped[photo.elementId] ?? [];
      existing.push(photo);
      grouped[photo.elementId] = existing;
    });

    // Urutkan foto terbaru tampil pertama per elemen
    (Object.keys(grouped) as EditableElementId[]).forEach((elId) => {
      grouped[elId]?.sort((a, b) => b.createdAtMs - a.createdAtMs);
    });

    return grouped;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudPhotoRecord(
  elementId: EditableElementId,
  dataUrl: string,
  caption?: string,
): Promise<CloudElementPhoto> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk sebagai admin terlebih dahulu sebelum mengunggah foto.');
  }
  if (!isValidElementId(elementId)) {
    throw new Error('ID elemen tidak valid.');
  }
  const safeDataUrl = await ensureDataUrlFitsFirestore(dataUrl);
  if (safeDataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Ukuran foto melebihi batas penyimpanan database.');
  }
  const elementTitle = EDITABLE_ELEMENTS_BY_ID[elementId]?.title ?? elementId;
  const safeCaption = sanitizeCaption(caption, `Foto Desain · ${elementTitle}`);

  const path = ELEMENT_PHOTOS_COLLECTION;
  try {
    const docRef = await addDoc(collection(db, path), {
      elementId,
      dataUrl: safeDataUrl,
      caption: safeCaption,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      elementId,
      dataUrl: safeDataUrl,
      caption: safeCaption,
      ownerId: uid,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudPhotoRecord(photoId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk sebagai admin terlebih dahulu untuk menghapus foto.');
  }
  if (!VALID_ID_PATTERN.test(photoId) || photoId.length > 128) {
    throw new Error('ID foto tidak valid.');
  }
  const path = `${ELEMENT_PHOTOS_COLLECTION}/${photoId}`;
  try {
    await deleteDoc(doc(db, ELEMENT_PHOTOS_COLLECTION, photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllHiddenDefaultPhotos(): Promise<HiddenDefaultPhotosByElement> {
  const path = ELEMENT_SETTINGS_COLLECTION;
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const result: HiddenDefaultPhotosByElement = {};

    snapshot.forEach((docSnap) => {
      if (!isValidElementId(docSnap.id)) return;
      const data = docSnap.data() as Record<string, unknown>;
      const rawList = data.hiddenDefaultPhotos;
      if (!Array.isArray(rawList)) return;

      const cleaned = rawList
        .filter(
          (item): item is string =>
            typeof item === 'string' &&
            item.length > 0 &&
            item.length <= MAX_HIDDEN_KEY_LENGTH,
        )
        .slice(0, MAX_HIDDEN_KEYS);

      if (cleaned.length > 0) {
        result[docSnap.id] = Array.from(new Set(cleaned));
      }
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHiddenDefaultPhotos(
  elementId: EditableElementId,
  hiddenKeys: string[],
): Promise<string[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk sebagai admin terlebih dahulu untuk mengubah pengaturan foto default.');
  }
  if (!isValidElementId(elementId)) {
    throw new Error('ID elemen tidak valid.');
  }

  const sanitizedKeys = Array.from(
    new Set(
      hiddenKeys.filter(
        (item): item is string =>
          typeof item === 'string' &&
          item.length > 0 &&
          item.length <= MAX_HIDDEN_KEY_LENGTH,
      ),
    ),
  ).slice(0, MAX_HIDDEN_KEYS);

  const path = `${ELEMENT_SETTINGS_COLLECTION}/${elementId}`;
  try {
    await setDoc(doc(db, ELEMENT_SETTINGS_COLLECTION, elementId), {
      elementId,
      hiddenDefaultPhotos: sanitizedKeys,
      ownerId: uid,
      updatedAt: serverTimestamp(),
    });
    return sanitizedKeys;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
