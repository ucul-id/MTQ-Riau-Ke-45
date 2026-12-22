import * as THREE from 'three';
import {
  CustomModelRecord,
  CustomModelsMap,
  getCustomModelFileKey,
} from '../utils/customModelStore';
import { EditableElementId } from '../utils/georeference';
import {
  applyCustomModelTransform,
  disposeObject3DDeep,
  parseCustomModelBuffer,
} from './customModelLoader';
import { EditableGroupRegistry } from './editableRegistry';

interface MountedCustomEntry {
  host: THREE.Group;
  fileSignature: string;
  builtInChildren: THREE.Object3D[];
}

/**
 * Menyinkronkan model 3D unggahan pengguna (hasil ekspor SketchUp) ke dalam registry elemen
 * di Google Maps WebGLOverlayView maupun di 3D Studio secara sinkron dan non-destruktif
 * (model bawaan otomatis pulih bila model kustom dihapus atau dimatikan).
 */
export class CustomModelSceneSync {
  private mounted = new Map<EditableElementId, MountedCustomEntry>();
  private loadSeq = new Map<EditableElementId, number>();
  private disposed = false;

  public sync(
    registry: EditableGroupRegistry,
    customModels: CustomModelsMap,
    onVisualUpdated?: () => void,
  ): void {
    if (this.disposed) return;

    const allIds = Object.keys(registry) as EditableElementId[];
    for (const id of allIds) {
      const regEntry = registry[id];
      if (!regEntry) continue;
      const record = customModels[id];
      const shouldShowCustom = Boolean(record && record.showOnMap);
      const existing = this.mounted.get(id);

      if (!shouldShowCustom) {
        if (existing) {
          this.unmountElement(id, existing);
          onVisualUpdated?.();
        }
        continue;
      }

      if (!record) continue;
      const sig = getCustomModelFileKey(record);

      // Jika file sama sudah terpasang, cukup perbarui transformasi skala/rotasi/elevasi secara instan
      if (existing && existing.fileSignature === sig) {
        applyCustomModelTransform(existing.host, record);
        onVisualUpdated?.();
        continue;
      }

      // File baru atau diperbarui: parsing asinkron lalu pasang pada parent elemen
      this.mountOrReplace(id, regEntry.object, record, sig, onVisualUpdated);
    }
  }

  private mountOrReplace(
    id: EditableElementId,
    targetParent: THREE.Object3D,
    record: CustomModelRecord,
    sig: string,
    onVisualUpdated?: () => void,
  ): void {
    const seq = (this.loadSeq.get(id) ?? 0) + 1;
    this.loadSeq.set(id, seq);

    void parseCustomModelBuffer(record.data, record.format)
      .then((parsed) => {
        if (this.disposed || this.loadSeq.get(id) !== seq) {
          disposeObject3DDeep(parsed.root);
          return;
        }

        const prev = this.mounted.get(id);
        let builtInChildren: THREE.Object3D[];
        if (prev) {
          builtInChildren = prev.builtInChildren;
          prev.host.removeFromParent();
          disposeObject3DDeep(prev.host);
        } else {
          builtInChildren = [...targetParent.children];
        }

        // Sembunyikan model prosedural bawaan tanpa menghapusnya
        for (const child of builtInChildren) {
          child.visible = false;
        }

        applyCustomModelTransform(parsed.root, record);
        targetParent.add(parsed.root);

        this.mounted.set(id, {
          host: parsed.root,
          fileSignature: sig,
          builtInChildren,
        });
        onVisualUpdated?.();
      })
      .catch(() => {
        // Biarkan model bawaan tetap tampil bila file tidak valid
      });
  }

  private unmountElement(id: EditableElementId, entry: MountedCustomEntry): void {
    this.loadSeq.set(id, (this.loadSeq.get(id) ?? 0) + 1);
    entry.host.removeFromParent();
    disposeObject3DDeep(entry.host);
    for (const child of entry.builtInChildren) {
      child.visible = true;
    }
    this.mounted.delete(id);
  }

  public dispose(): void {
    this.disposed = true;
    this.mounted.forEach((entry) => {
      entry.host.removeFromParent();
      disposeObject3DDeep(entry.host);
      for (const child of entry.builtInChildren) {
        child.visible = true;
      }
    });
    this.mounted.clear();
    this.loadSeq.clear();
  }
}
