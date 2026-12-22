import * as THREE from 'three';
import {
  EditableElementId,
  ElementOffsetMap,
  getTotalElementOffset,
} from '../utils/georeference';

export interface EditableGroupEntry {
  object: THREE.Object3D;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRotY: number;
}

export type EditableGroupRegistry = Partial<Record<EditableElementId, EditableGroupEntry>>;

/**
 * Menerapkan posisi kalibrasi permanen + offset koreksi pengguna + status hapus (visible)
 * secara identik di Google Maps 3D WebGLOverlayView maupun di 3D Studio.
 */
export function applyEditableState(
  registry: EditableGroupRegistry,
  userOffsets: ElementOffsetMap,
  deletedElements: EditableElementId[] = [],
): void {
  const deletedSet = new Set(deletedElements);
  const entries = Object.entries(registry) as Array<
    [EditableElementId, EditableGroupEntry | undefined]
  >;

  for (let i = 0; i < entries.length; i++) {
    const [id, entry] = entries[i];
    if (!entry) continue;
    const total = getTotalElementOffset(id, userOffsets);
    const rotRad = THREE.MathUtils.degToRad(total.rotDeg);

    entry.object.position.set(entry.baseX + total.dx, entry.baseY, entry.baseZ + total.dz);
    entry.object.rotation.y = entry.baseRotY + rotRad;
    entry.object.visible = !deletedSet.has(id);
  }
}
