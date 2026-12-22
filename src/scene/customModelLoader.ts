import * as THREE from 'three';
import { ColladaLoader } from 'three/examples/jsm/loaders/ColladaLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { CustomModelRecord, SupportedModelFormat } from '../utils/customModelStore';

export interface ParsedCustomModel {
  /** Group luar yang dapat diatur skala/rotasi/elevasi secara instan */
  root: THREE.Group;
  /** Ukuran bounding box mentah sebelum faktor skala pengguna (satuan file asal) */
  rawSize: THREE.Vector3;
  /** Dimensi terbesar mentah (untuk menyarankan konversi mm/cm/inci ke meter) */
  rawMaxDim: number;
}

function normalizeMaterial(mat: THREE.Material): THREE.Material {
  // Model SketchUp sering memiliki permukaan dua sisi tanpa back-face culling
  mat.side = THREE.DoubleSide;
  // Ekspor COLLADA (.dae) / FBX SketchUp sering keliru menandai material solid (opacity=1) sebagai transparent=true,
  // yang menyebabkan kedipan (flicker) depth-sorting antar bidang saat kamera berputar.
  const hasAlphaMap = 'alphaMap' in mat && Boolean((mat as THREE.MeshStandardMaterial).alphaMap);
  if (mat.transparent && mat.opacity >= 0.99 && !hasAlphaMap) {
    mat.transparent = false;
    mat.depthWrite = true;
  } else if (mat.transparent && mat.opacity < 0.99) {
    mat.depthWrite = false;
  }
  if ('map' in mat && mat.map instanceof THREE.Texture) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
  }
  return mat;
}

/**
 * Mem-parsing file 3D hasil ekspor SketchUp (.glb, .gltf, .dae, .obj, .fbx) dari ArrayBuffer,
 * menengahkan tapaknya di (0, 0) dengan dasar rata di y = 0, dan mengaktifkan bayangan.
 */
export async function parseCustomModelBuffer(
  buffer: ArrayBuffer,
  format: SupportedModelFormat,
): Promise<ParsedCustomModel> {
  let loadedObject: THREE.Object3D;

  if (format === 'glb' || format === 'gltf') {
    const loader = new GLTFLoader();
    loadedObject = await new Promise<THREE.Object3D>((resolve, reject) => {
      loader.parse(
        buffer.slice(0),
        '',
        (gltf) => resolve(gltf.scene),
        (err) => reject(err instanceof Error ? err : new Error('Gagal membaca file GLB/GLTF.')),
      );
    });
  } else if (format === 'dae') {
    const text = new TextDecoder('utf-8').decode(buffer);
    const loader = new ColladaLoader();
    const collada = loader.parse(text, '');
    if (!collada || !collada.scene) {
      throw new Error('File COLLADA (.dae) tidak valid atau tidak berisi scene 3D.');
    }
    loadedObject = collada.scene;
  } else if (format === 'obj') {
    const text = new TextDecoder('utf-8').decode(buffer);
    const loader = new OBJLoader();
    loadedObject = loader.parse(text);
  } else {
    const loader = new FBXLoader();
    loadedObject = loader.parse(buffer.slice(0), '');
  }

  let meshCount = 0;
  loadedObject.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      meshCount += 1;
      child.castShadow = true;
      child.receiveShadow = true;

      if (!child.material) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.55,
          metalness: 0.1,
          side: THREE.DoubleSide,
        });
      } else if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => normalizeMaterial(m));
      } else {
        child.material = normalizeMaterial(child.material);
      }

      if (child.geometry && !child.geometry.attributes.normal) {
        child.geometry.computeVertexNormals();
      }
    }
  });

  if (meshCount === 0) {
    throw new Error('File 3D tidak mengandung geometri mesh yang dapat ditampilkan.');
  }

  // Bungkus dalam container yang menengahkan pivot di dasar-tengah (0, 0, 0)
  const centeredInner = new THREE.Group();
  centeredInner.add(loadedObject);
  centeredInner.updateMatrixWorld(true);

  const rawBox = new THREE.Box3().setFromObject(centeredInner);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  if (Number.isFinite(rawCenter.x) && Number.isFinite(rawBox.min.y)) {
    loadedObject.position.x -= rawCenter.x;
    loadedObject.position.y -= rawBox.min.y;
    loadedObject.position.z -= rawCenter.z;
  }

  const root = new THREE.Group();
  root.add(centeredInner);

  const rawMaxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  return { root, rawSize, rawMaxDim };
}

/**
 * Menerapkan skala, rotasi tambahan Y, dan elevasi Y milik record model kustom ke root Three.js.
 */
export function applyCustomModelTransform(
  root: THREE.Group,
  record: Pick<CustomModelRecord, 'scale' | 'rotationYDeg' | 'offsetY'>,
): void {
  const safeScale = Math.max(0.0001, record.scale);
  root.scale.setScalar(safeScale);
  root.rotation.set(0, THREE.MathUtils.degToRad(record.rotationYDeg), 0);
  root.position.set(0, record.offsetY, 0);
}

/**
 * Menyarankan skala awal otomatis bila model diekspor dalam satuan mm/cm dari SketchUp.
 */
export function suggestInitialModelScale(rawMaxDim: number, format: SupportedModelFormat): number {
  if (format === 'fbx' && rawMaxDim > 150) return 0.01;
  if (rawMaxDim > 1500) return 0.001; // Kemungkinan satuan milimeter
  if (rawMaxDim > 180) return 0.01; // Kemungkinan satuan sentimeter
  if (rawMaxDim < 0.25) return 10; // Terlalu kecil
  return 1; // Sudah 1 unit = 1 meter
}

/**
 * Membersihkan seluruh memori GPU (geometri, material, tekstur) dari objek model kustom.
 */
export function disposeObject3DDeep(object: THREE.Object3D): void {
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();

  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (!mat) return;
        materials.add(mat);
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            textures.add(value);
          }
        }
      });
    }
  });

  textures.forEach((tex) => tex.dispose());
  materials.forEach((mat) => mat.dispose());
}
