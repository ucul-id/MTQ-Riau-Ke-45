import { EditableElementId } from './georeference';

export type CustomElementPhotosMap = Partial<Record<EditableElementId, string[]>>;

const STORAGE_KEY = 'mtq45_custom_element_photos_v1';

export function loadCustomElementPhotos(): CustomElementPhotosMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as CustomElementPhotosMap;
  } catch {
    return {};
  }
}

export function saveCustomElementPhotos(photos: CustomElementPhotosMap): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
    return true;
  } catch {
    return false;
  }
}

/**
 * Memperkecil dan mengompresi foto desain unggahan pengguna agar ringan disimpan di browser
 * namun tetap tajam untuk preview detail dan efek hover kursor.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1280,
  quality = 0.84,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Konteks kanvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
