import { EditableElementId } from './georeference';

export type SupportedModelFormat = 'glb' | 'gltf' | 'dae' | 'obj' | 'fbx';

export interface CustomModelRecord {
  id: EditableElementId;
  fileName: string;
  format: SupportedModelFormat;
  sizeBytes: number;
  data: ArrayBuffer;
  /** Faktor skala agar sesuai skala kawasan 1 unit = 1 meter */
  scale: number;
  /** Rotasi tambahan Y (derajat) terhadap orientasi elemen */
  rotationYDeg: number;
  /** Offset elevasi vertikal Y (meter) */
  offsetY: number;
  /** Jika true, model unggahan menggantikan model bawaan di Google Maps & 3D Studio */
  showOnMap: boolean;
  /** Timestamp stabil saat file diunggah (tidak berubah saat ubah skala/rotasi/elevasi) */
  uploadedAt?: number;
  updatedAt: number;
}

export type CustomModelsMap = Partial<Record<EditableElementId, CustomModelRecord>>;

export function getCustomModelFileKey(record: CustomModelRecord): string {
  return `${record.id}:${record.fileName}:${record.sizeBytes}:${record.uploadedAt ?? 0}`;
}

const DB_NAME = 'mtq45_custom_3d_models_db';
const DB_VERSION = 1;
const STORE_NAME = 'models';

export function detectModelFormat(fileName: string): SupportedModelFormat | 'skp' | null {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'glb' || ext === 'gltf' || ext === 'dae' || ext === 'obj' || ext === 'fbx') {
    return ext;
  }
  if (ext === 'skp') return 'skp';
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function openModelsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia pada browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan model 3D.'));
  });
}

export async function loadAllCustomModels(): Promise<CustomModelsMap> {
  try {
    const db = await openModelsDb();
    return await new Promise<CustomModelsMap>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const result: CustomModelsMap = {};
        const items = (req.result ?? []) as CustomModelRecord[];
        for (const item of items) {
          if (item && item.id && item.data instanceof ArrayBuffer) {
            result[item.id] = item;
          }
        }
        resolve(result);
      };
      req.onerror = () => reject(req.error ?? new Error('Gagal membaca daftar model 3D.'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return {};
  }
}

export async function saveCustomModel(record: CustomModelRecord): Promise<void> {
  const db = await openModelsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Gagal menyimpan model 3D ke browser.'));
    };
  });
}

export async function deleteCustomModel(id: EditableElementId): Promise<void> {
  const db = await openModelsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Gagal menghapus model 3D dari browser.'));
    };
  });
}
