import * as THREE from 'three';
import { ELEMENT_DETAILS } from '../config/elementDetails';
import { LightingMode } from '../config/masterplanData';
import { EditableElementId } from '../utils/georeference';
import { AnimatedFlagItem, buildZonaA, MovingBeamItem } from './builders/buildZonaA';
import { buildZonaB } from './builders/buildZonaB';
import { buildZonaC } from './builders/buildZonaC';
import { buildZonaD } from './builders/buildZonaD';
import { createMaterialLibrary, MaterialLibrary } from './materials';

export interface IsolatedElementBuild {
  wrapper: THREE.Group;
  boundingSize: THREE.Vector3;
  boundingRadius: number;
  centerY: number;
  flags: AnimatedFlagItem[];
  beams: MovingBeamItem[];
  beamMaterials: THREE.MeshBasicMaterial[];
  knotPivot?: THREE.Object3D;
  mushafPivot?: THREE.Object3D;
  fountainJets?: THREE.Mesh[];
  extraDisposables: Array<THREE.Texture | THREE.Material>;
}

/**
 * Membangun hanya satu elemen 3D dari builder kawasan lalu menengahkan tapaknya di (0, 0, 0)
 * agar siap ditampilkan pada studio preview 360° maupun pengambilan foto thumbnail otomatis.
 */
export function buildIsolatedElementModel(
  elementId: EditableElementId,
  mats: MaterialLibrary,
  maxAnisotropy: number,
): IsolatedElementBuild {
  const detail = ELEMENT_DETAILS[elementId];
  let sourceGroup: THREE.Group;
  let targetObject: THREE.Object3D | undefined;
  let baseRotY = 0;
  let flags: AnimatedFlagItem[] = [];
  let beams: MovingBeamItem[] = [];
  let beamMaterials: THREE.MeshBasicMaterial[] = [];
  let knotPivot: THREE.Object3D | undefined;
  let mushafPivot: THREE.Object3D | undefined;
  let fountainJets: THREE.Mesh[] | undefined;
  let extraDisposables: Array<THREE.Texture | THREE.Material> = [];

  if (detail.builderZone === 'A') {
    const res = buildZonaA(mats, maxAnisotropy);
    sourceGroup = res.group;
    const entry = res.editableGroups[elementId];
    targetObject = entry?.object;
    baseRotY = entry?.baseRotY ?? 0;
    if (elementId === 'tiang_bendera') flags = res.flags;
    if (elementId === 'astaka') {
      beams = res.beams;
      beamMaterials = res.beamMaterials;
    }
    extraDisposables = res.extraDisposables;
  } else if (detail.builderZone === 'B') {
    const res = buildZonaB(mats, maxAnisotropy);
    sourceGroup = res.group;
    const entry = res.editableGroups[elementId];
    targetObject = entry?.object;
    baseRotY = entry?.baseRotY ?? 0;
    extraDisposables = res.extraDisposables;
  } else if (detail.builderZone === 'C') {
    const res = buildZonaC(mats, maxAnisotropy);
    sourceGroup = res.group;
    const entry = res.editableGroups[elementId];
    targetObject = entry?.object;
    baseRotY = entry?.baseRotY ?? 0;
    extraDisposables = res.extraDisposables;
  } else {
    const res = buildZonaD(mats, maxAnisotropy);
    sourceGroup = res.group;
    const entry = res.editableGroups[elementId];
    targetObject = entry?.object;
    baseRotY = entry?.baseRotY ?? 0;
    knotPivot = res.knotPivot;
    mushafPivot = res.mushafPivot;
    fountainJets = res.fountainJets;
    extraDisposables = res.extraDisposables;
  }

  const wrapper = new THREE.Group();
  if (targetObject) {
    targetObject.removeFromParent();
    targetObject.position.set(0, 0, 0);
    targetObject.rotation.set(0, baseRotY, 0);
    wrapper.add(targetObject);
  }

  // Bersihkan geometri elemen lain yang tidak digunakan pada zona builder tersebut
  const usedGeometries = new Set<THREE.BufferGeometry>();
  wrapper.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      usedGeometries.add(obj.geometry);
    }
  });
  sourceGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry && !usedGeometries.has(obj.geometry)) {
      obj.geometry.dispose();
    }
  });

  // Hitung bounding box dan posisikan elemen rapi di tengah plinth (y = 0)
  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  if (targetObject && Number.isFinite(center.x) && Number.isFinite(box.min.y)) {
    targetObject.position.set(-center.x, -box.min.y, -center.z);
  }

  wrapper.updateMatrixWorld(true);
  const centeredBox = new THREE.Box3().setFromObject(wrapper);
  const sphere = new THREE.Sphere();
  centeredBox.getBoundingSphere(sphere);

  return {
    wrapper,
    boundingSize: size,
    boundingRadius: Math.max(4, sphere.radius),
    centerY: Math.max(1.5, size.y * 0.45),
    flags,
    beams,
    beamMaterials,
    knotPivot,
    mushafPivot,
    fountainJets,
    extraDisposables,
  };
}

export function applyStudioLighting(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  keyLight: THREE.DirectionalLight,
  fillLight: THREE.DirectionalLight,
  rimLight: THREE.DirectionalLight,
  hemiLight: THREE.HemisphereLight,
  mode: LightingMode,
  beamMaterials: THREE.MeshBasicMaterial[],
): void {
  if (mode === 'siang') {
    scene.background = new THREE.Color(0xdce8f5);
    scene.fog = new THREE.FogExp2(0xdce8f5, 0.0022);
    hemiLight.color.setHex(0xffffff);
    hemiLight.groundColor.setHex(0x64748b);
    hemiLight.intensity = 1.25;
    keyLight.color.setHex(0xfff7e6);
    keyLight.intensity = 2.2;
    fillLight.color.setHex(0x93c5fd);
    fillLight.intensity = 0.7;
    rimLight.color.setHex(0xfef08a);
    rimLight.intensity = 0.5;
    mats.emissiveMaterials.forEach((m) => {
      m.emissiveIntensity = 0.55;
    });
    beamMaterials.forEach((bm) => {
      bm.opacity = 0.04;
    });
  } else if (mode === 'malam') {
    scene.background = new THREE.Color(0x050e1f);
    scene.fog = new THREE.FogExp2(0x050e1f, 0.003);
    hemiLight.color.setHex(0x2563eb);
    hemiLight.groundColor.setHex(0x091326);
    hemiLight.intensity = 0.65;
    keyLight.color.setHex(0x93c5fd);
    keyLight.intensity = 1.05;
    fillLight.color.setHex(0xfde68a);
    fillLight.intensity = 0.72;
    rimLight.color.setHex(0x38bdf8);
    rimLight.intensity = 0.95;
    mats.emissiveMaterials.forEach((m) => {
      m.emissiveIntensity = 1.95;
    });
    beamMaterials.forEach((bm) => {
      bm.opacity = 0.28;
    });
  } else {
    // Senja (Blue Hour default)
    scene.background = new THREE.Color(0x0c2142);
    scene.fog = new THREE.FogExp2(0x0c2142, 0.0026);
    hemiLight.color.setHex(0x60a5fa);
    hemiLight.groundColor.setHex(0x0f172a);
    hemiLight.intensity = 0.95;
    keyLight.color.setHex(0xffd59e);
    keyLight.intensity = 1.65;
    fillLight.color.setHex(0x38bdf8);
    fillLight.intensity = 0.75;
    rimLight.color.setHex(0xf5c400);
    rimLight.intensity = 0.78;
    mats.emissiveMaterials.forEach((m) => {
      m.emissiveIntensity = 1.45;
    });
    beamMaterials.forEach((bm) => {
      bm.opacity = 0.18;
    });
  }
}

export function disposeIsolatedElementBuild(
  build: IsolatedElementBuild,
  mats: MaterialLibrary,
): void {
  build.wrapper.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
  build.extraDisposables.forEach((item) => item.dispose());
  mats.dispose();
}

const thumbnailCache = new Map<EditableElementId, string>();
const inFlightThumbnails = new Map<EditableElementId, Promise<string | null>>();

export function getCachedElement3DThumbnail(elementId: EditableElementId): string | null {
  return thumbnailCache.get(elementId) ?? null;
}

/**
 * Merender satu bingkai foto studio 3D untuk elemen tertentu di kanvas offscreen,
 * menyimpan hasilnya di cache memori, dan langsung melepas konteks WebGL agar tidak membebani GPU.
 */
export function renderElement3DThumbnail(
  elementId: EditableElementId,
): Promise<string | null> {
  const cached = thumbnailCache.get(elementId);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightThumbnails.get(elementId);
  if (pending) return pending;

  const task = new Promise<string | null>((resolve) => {
    window.requestAnimationFrame(() => {
      let renderer: THREE.WebGLRenderer | null = null;
      let mats: MaterialLibrary | null = null;
      let build: IsolatedElementBuild | null = null;
      const studioGeos: THREE.BufferGeometry[] = [];
      const studioMats: THREE.Material[] = [];

      try {
        const width = 480;
        const height = 270;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: 'default',
        });
        renderer.setSize(width, height, false);
        renderer.setPixelRatio(1);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 600);

        const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x0f172a, 0.95);
        const keyLight = new THREE.DirectionalLight(0xffd59e, 1.7);
        keyLight.position.set(45, 55, 42);
        const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
        fillLight.position.set(-40, 28, -32);
        const rimLight = new THREE.DirectionalLight(0xf5c400, 0.75);
        rimLight.position.set(0, 34, -55);
        scene.add(hemiLight, keyLight, fillLight, rimLight);

        mats = createMaterialLibrary(4, false);
        build = buildIsolatedElementModel(elementId, mats, 4);
        scene.add(build.wrapper);

        // Plinth arsitektural bulat di bawah elemen
        const plinthRadius = Math.max(10, build.boundingRadius * 1.18);
        const plinthGeo = new THREE.CylinderGeometry(plinthRadius, plinthRadius * 1.04, 0.4, 48);
        const plinthMat = new THREE.MeshStandardMaterial({
          color: 0x0f2547,
          roughness: 0.78,
          metalness: 0.15,
        });
        const plinth = new THREE.Mesh(plinthGeo, plinthMat);
        plinth.position.y = -0.22;
        scene.add(plinth);
        studioGeos.push(plinthGeo);
        studioMats.push(plinthMat);

        const ringGeo = new THREE.RingGeometry(plinthRadius * 0.97, plinthRadius, 48);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x26a6e8,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.01;
        scene.add(ring);
        studioGeos.push(ringGeo);
        studioMats.push(ringMat);

        applyStudioLighting(
          scene,
          mats,
          keyLight,
          fillLight,
          rimLight,
          hemiLight,
          'senja',
          build.beamMaterials,
        );

        const angle = ELEMENT_DETAILS[elementId].previewAngle;
        const dist = build.boundingRadius * angle.distanceMultiplier * 1.65;
        const azRad = (angle.azimuthDeg * Math.PI) / 180;
        const elRad = (angle.elevationDeg * Math.PI) / 180;
        camera.position.set(
          Math.sin(azRad) * Math.cos(elRad) * dist,
          build.centerY + Math.sin(elRad) * dist,
          Math.cos(azRad) * Math.cos(elRad) * dist,
        );
        camera.lookAt(0, build.centerY, 0);

        renderer.render(scene, camera);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        thumbnailCache.set(elementId, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(null);
      } finally {
        studioGeos.forEach((g) => g.dispose());
        studioMats.forEach((m) => m.dispose());
        if (build && mats) {
          disposeIsolatedElementBuild(build, mats);
        }
        if (renderer) {
          const gl = renderer.getContext();
          renderer.dispose();
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
        inFlightThumbnails.delete(elementId);
      }
    });
  });

  inFlightThumbnails.set(elementId, task);
  return task;
}
