/// <reference types="google.maps" />
import * as THREE from 'three';
import { IS_PUBLIC_READONLY } from '../config/appMode';
import { LightingMode } from '../config/masterplanData';
import { CustomModelsMap } from '../utils/customModelStore';
import {
  EditableElementId,
  ElementOffsetMap,
  LatLngPoint,
  MASJID_LOCAL_ORIGIN,
} from '../utils/georeference';
import { AnimatedFlagItem, buildZonaA, MovingBeamItem } from './builders/buildZonaA';
import { buildZonaB } from './builders/buildZonaB';
import { buildZonaC } from './builders/buildZonaC';
import { buildZonaD } from './builders/buildZonaD';
import {
  buildSurroundingContext,
  SurroundingContextHandle,
  SurroundingContextPayload,
} from './builders/buildSurroundingContext';
import { CustomModelSceneSync } from './customModelSync';
import { applyEditableState, EditableGroupRegistry } from './editableRegistry';
import { createMaterialLibrary, MaterialLibrary } from './materials';

interface OverlayLightingPreset {
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  ambientIntensity: number;
  emissiveMult: number;
  beamOpacity: number;
  exposure: number;
}

const OVERLAY_LIGHTING: Record<LightingMode, OverlayLightingPreset> = {
  senja: {
    sunColor: 0xffc680,
    sunIntensity: 1.85,
    sunPos: [-95, 75, 110],
    hemiSky: 0x60a5fa,
    hemiGround: 0x1e293b,
    hemiIntensity: 1.05,
    rimColor: 0x38bdf8,
    rimIntensity: 0.75,
    ambientIntensity: 0.42,
    emissiveMult: 1.35,
    beamOpacity: 0.22,
    exposure: 1.15,
  },
  siang: {
    sunColor: 0xfff8e7,
    sunIntensity: 2.55,
    sunPos: [85, 70, 145],
    hemiSky: 0xbae6fd,
    hemiGround: 0x475569,
    hemiIntensity: 1.25,
    rimColor: 0xe0f2fe,
    rimIntensity: 0.45,
    ambientIntensity: 0.52,
    emissiveMult: 0.55,
    beamOpacity: 0.04,
    exposure: 1.08,
  },
  malam: {
    sunColor: 0x93c5fd,
    sunIntensity: 0.85,
    sunPos: [-60, 85, 115],
    hemiSky: 0x2563eb,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.72,
    rimColor: 0x26a6e8,
    rimIntensity: 0.95,
    ambientIntensity: 0.34,
    emissiveMult: 2.0,
    beamOpacity: 0.34,
    exposure: 1.2,
  },
};

function detectSoftwareContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface GoogleMapsThreeOverlayOptions {
  anchor: LatLngPoint;
  azimuthDeg: number;
  lightingMode: LightingMode;
  elementOffsets: ElementOffsetMap;
  deletedElements: EditableElementId[];
  customModels?: CustomModelsMap;
  visible?: boolean;
  showSurrounding?: boolean;
}

// Reusable scratch objects for zero-GC 3D raycasting on Google Maps WebGLOverlayView
const _invProjection = new THREE.Matrix4();
const _rayNear = new THREE.Vector3();
const _rayFar = new THREE.Vector3();
const _boxHitPoint = new THREE.Vector3();
const _tempBox = new THREE.Box3();
const _raycaster = new THREE.Raycaster();

interface PickableElementCache {
  id: EditableElementId;
  box: THREE.Box3;
  solidMeshes: THREE.Mesh[];
}

function isSolidPickableMesh(obj: THREE.Object3D): obj is THREE.Mesh {
  if (!(obj instanceof THREE.Mesh) || !obj.visible || !obj.geometry) return false;
  if (obj.userData?.ignoreRaycast) return false;
  const mat = obj.material;
  if (!mat) return false;
  const isNonSolidVfx = Array.isArray(mat)
    ? mat.every(
        (m) =>
          !m.visible ||
          m.blending === THREE.AdditiveBlending ||
          (m.transparent && m.opacity < 0.35),
      )
    : !mat.visible ||
      mat.blending === THREE.AdditiveBlending ||
      (mat.transparent && mat.opacity < 0.35);
  return !isNonSolidVfx;
}

/**
 * Controller native google.maps.WebGLOverlayView + Three.js untuk merender langsung
 * seluruh bangunan 3D Masterplan MTQ ke-45 (Zona A, B, C, D) berskala 1:1 meter
 * tepat di atas peta Vector/Satelit Google Maps (mendukung tilt 3D, rotasi heading, orbit 360°, & raycasting 3D).
 */
export class GoogleMapsThreeOverlay {
  private overlay: google.maps.WebGLOverlayView;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private renderer: THREE.WebGLRenderer | null = null;

  private azimuthWrapper: THREE.Group | null = null;
  private mats: MaterialLibrary | null = null;
  private sunLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private ambientLight: THREE.AmbientLight | null = null;

  private flags: AnimatedFlagItem[] = [];
  private beams: MovingBeamItem[] = [];
  private beamMaterials: THREE.MeshBasicMaterial[] = [];
  private knotPivot: THREE.Object3D | null = null;
  private mushafPivot: THREE.Object3D | null = null;
  private fountainJets: THREE.Mesh[] = [];
  private editableRegistry: EditableGroupRegistry = {};
  private extraDisposables: Array<THREE.Texture | THREE.Material> = [];

  private anchor: LatLngPoint;
  private azimuthDeg: number;
  private lightingMode: LightingMode;
  private elementOffsets: ElementOffsetMap;
  private deletedElements: EditableElementId[];
  private customModels: CustomModelsMap;
  private customModelSync = new CustomModelSceneSync();
  private visible: boolean;
  private showSurrounding: boolean;
  private surroundingHandle: SurroundingContextHandle | null = null;
  private surroundingBuiltAnchor: LatLngPoint | null = null;

  private isSoftwareGl = false;
  private lastDrawMs = 0;
  private elapsedSec = 0;
  private redrawRafId: number | null = null;
  private redrawTimerId: number | null = null;
  private lastProjectionMatrix = new THREE.Matrix4();
  private hasProjectionMatrix = false;
  private pickCache: PickableElementCache[] = [];
  private pickCacheDirty = true;
  private disposed = false;

  constructor(map: google.maps.Map, options: GoogleMapsThreeOverlayOptions) {
    this.anchor = { ...options.anchor };
    this.azimuthDeg = options.azimuthDeg;
    this.lightingMode = options.lightingMode;
    this.elementOffsets = options.elementOffsets;
    this.deletedElements = [...options.deletedElements];
    this.customModels = options.customModels ?? {};
    this.visible = options.visible ?? true;
    this.showSurrounding = options.showSurrounding ?? true;

    this.overlay = new google.maps.WebGLOverlayView();
    this.overlay.onAdd = () => this.handleAdd();
    this.overlay.onContextRestored = ({ gl }) => this.handleContextRestored(gl);
    this.overlay.onContextLost = () => this.handleContextLost();
    this.overlay.onDraw = ({ transformer }) => this.handleDraw(transformer);
    this.overlay.onRemove = () => this.handleRemove();

    this.overlay.setMap(map);
  }

  private handleAdd(): void {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera();

    // Pencahayaan dalam sistem koordinat Maps ENU (Z = Atas, X = Timur, Y = Utara)
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.42);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x1e293b, 1.05);
    this.hemiLight.position.set(0, 0, 120);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffc680, 1.85);
    this.sunLight.position.set(-95, 75, 110);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    this.rimLight.position.set(95, -80, 90);
    this.scene.add(this.rimLight);

    // Hierarki transformasi ENU Google Maps (Z-up) <-> Three.js Masterplan (Y-up, Masjid di [0, -108])
    // 1. azimuthWrapper: rotasi sekitar sumbu +Z Maps sebesar (180° - azimuthDeg)
    // 2. yUpToZUp: rotasi +90° pada sumbu X (memetakan +Y -> +Z Atas, +Z -> -Y Selatan, +X -> +X Timur)
    // 3. masterOffset: geser (0, 0, +108) agar pusat Masjid Agung (0, -108) jatuh tepat di anchor (0, 0, 0)
    this.azimuthWrapper = new THREE.Group();
    this.azimuthWrapper.rotation.z = THREE.MathUtils.degToRad(180 - this.azimuthDeg);

    const yUpToZUp = new THREE.Group();
    yUpToZUp.rotation.x = Math.PI / 2;

    const masterOffset = new THREE.Group();
    // Angkat +0.22 m di atas bidang altitude=0 peta Google Maps agar alas bangunan tidak Z-fighting
    masterOffset.position.set(-MASJID_LOCAL_ORIGIN[0], 0.22, -MASJID_LOCAL_ORIGIN[1]);

    yUpToZUp.add(masterOffset);
    this.azimuthWrapper.add(yUpToZUp);
    this.scene.add(this.azimuthWrapper);

    // Nonaktifkan multi-pass transmission (disableTransmission=true) di konteks WebGL bersama Google Maps
    // agar Three.js tidak mengganti framebuffer peta di tengah onDraw (penyebab utama 3D berkedip).
    this.mats = createMaterialLibrary(4, true);

    const zonaA = buildZonaA(this.mats, 4);
    masterOffset.add(zonaA.group);
    this.flags = zonaA.flags;
    this.beams = zonaA.beams;
    this.beamMaterials = zonaA.beamMaterials;
    this.extraDisposables.push(...zonaA.extraDisposables);

    const zonaB = buildZonaB(this.mats, 4);
    masterOffset.add(zonaB.group);
    this.extraDisposables.push(...zonaB.extraDisposables);

    const zonaC = buildZonaC(this.mats, 4);
    masterOffset.add(zonaC.group);
    this.extraDisposables.push(...zonaC.extraDisposables);

    const zonaD = buildZonaD(this.mats, 4);
    masterOffset.add(zonaD.group);
    this.knotPivot = zonaD.knotPivot;
    this.mushafPivot = zonaD.mushafPivot;
    this.fountainJets = zonaD.fountainJets;
    this.extraDisposables.push(...zonaD.extraDisposables);

    this.editableRegistry = {
      ...zonaA.editableGroups,
      ...zonaB.editableGroups,
      ...zonaC.editableGroups,
      ...zonaD.editableGroups,
    };

    for (const id of Object.keys(this.editableRegistry) as EditableElementId[]) {
      const entry = this.editableRegistry[id];
      if (entry) {
        entry.object.userData.editableId = id;
      }
    }

    this.applyLighting();
    this.applyEditableChanges();
    this.pickCacheDirty = true;
    this.customModelSync.sync(this.editableRegistry, this.customModels, () => {
      this.pickCacheDirty = true;
      if (this.renderer && !this.disposed) {
        this.overlay.requestRedraw();
      }
    });

    // Muat layer massing 3D bangunan sekitar kawasan Pasir Pengaraian secara asinkron
    void this.loadSurroundingContext();
  }

  private async loadSurroundingContext(): Promise<void> {
    try {
      const fetchJsonIfValid = async (url: string): Promise<SurroundingContextPayload | null> => {
        try {
          const res = await fetch(url);
          const contentType = res.headers.get('content-type') ?? '';
          if (!res.ok || !contentType.includes('application/json')) return null;
          return (await res.json()) as SurroundingContextPayload;
        } catch {
          return null;
        }
      };

      const payload = IS_PUBLIC_READONLY
        ? await fetchJsonIfValid('/data/surrounding-buildings.json')
        : (await fetchJsonIfValid('/api/surrounding-buildings')) ??
          (await fetchJsonIfValid('/data/surrounding-buildings.json'));

      if (!payload || this.disposed || !this.scene) return;

      if (this.surroundingHandle) {
        this.surroundingHandle.group.removeFromParent();
        this.surroundingHandle.dispose();
        this.surroundingHandle = null;
      }

      const builtAnchor = { ...this.anchor };
      const handle = buildSurroundingContext(payload, builtAnchor, this.lightingMode);
      handle.group.visible = this.showSurrounding;
      this.scene.add(handle.group);
      this.surroundingHandle = handle;
      this.surroundingBuiltAnchor = builtAnchor;

      if (this.renderer && !this.disposed) {
        this.overlay.requestRedraw();
      }
    } catch {
      // Abaikan bila offline; bangunan utama masterplan tetap tampil penuh
    }
  }

  private handleContextRestored(gl: WebGLRenderingContext): void {
    if (!gl || !gl.canvas) return;
    this.isSoftwareGl = detectSoftwareContext(gl);
    const attrs = gl.getContextAttributes();

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: gl.canvas,
        context: gl,
        ...(attrs ?? {}),
      });
      this.renderer.autoClear = false;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = OVERLAY_LIGHTING[this.lightingMode].exposure;

      this.lastDrawMs = performance.now();
      this.overlay.requestRedraw();
    } catch {
      this.renderer = null;
    }
  }

  private handleContextLost(): void {
    this.stopRedrawTicker();
    this.renderer = null;
  }

  private handleDraw(transformer: google.maps.CoordinateTransformer): void {
    if (this.disposed || !this.visible || !this.renderer || !this.scene || !this.camera) {
      return;
    }

    try {
      const now = performance.now();
      const delta = this.lastDrawMs > 0 ? Math.min((now - this.lastDrawMs) / 1000, 0.1) : 0.016;
      this.lastDrawMs = now;
      this.elapsedSec += delta;

      this.updateAnimations(delta, this.elapsedSec);

      const matrix = transformer.fromLatLngAltitude({
        lat: this.anchor.lat,
        lng: this.anchor.lng,
        altitude: 0,
      });
      this.camera.projectionMatrix.fromArray(matrix);
      this.lastProjectionMatrix.copy(this.camera.projectionMatrix);
      this.hasProjectionMatrix = true;

      this.renderer.render(this.scene, this.camera);
      // Reset state WebGL sesudah render agar state internal Three.js tidak bentrok dengan frame Google Maps berikutnya
      this.renderer.resetState();

      this.scheduleNextRedraw();
    } catch {
      // Abaikan gangguan frame WebGL sementara agar overlay tidak memutus render peta
    }
  }

  private rebuildPickCache(): void {
    this.pickCache = [];
    if (!this.scene) {
      this.pickCacheDirty = false;
      return;
    }

    this.scene.updateMatrixWorld(true);

    for (const id of Object.keys(this.editableRegistry) as EditableElementId[]) {
      const entry = this.editableRegistry[id];
      if (!entry || !entry.object.visible) continue;

      const solidMeshes: THREE.Mesh[] = [];
      const box = new THREE.Box3();

      entry.object.traverse((child) => {
        if (!child.visible || child.userData?.ignoreRaycast) return;
        if (!isSolidPickableMesh(child)) return;

        // Pastikan seluruh ancestor di bawah root elemen juga visible & tidak diabaikan
        let ancestor: THREE.Object3D | null = child.parent;
        while (ancestor && ancestor !== entry.object) {
          if (!ancestor.visible || ancestor.userData?.ignoreRaycast) return;
          ancestor = ancestor.parent;
        }

        solidMeshes.push(child);
        if (!child.geometry.boundingBox) {
          child.geometry.computeBoundingBox();
        }
        if (child.geometry.boundingBox) {
          _tempBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
          box.union(_tempBox);
        }
      });

      if (solidMeshes.length > 0 && !box.isEmpty()) {
        this.pickCache.push({ id, box, solidMeshes });
      }
    }

    this.pickCacheDirty = false;
  }

  /**
   * Mendeteksi elemen 3D pada koordinat layar (clientX, clientY) menggunakan projective raycasting
   * 2-tahap (broad-phase Box3 + narrow-phase mesh solid saja) agar super ringan & bebas patah-patah.
   */
  public pickElementAt(clientX: number, clientY: number): EditableElementId | null {
    if (
      this.disposed ||
      !this.visible ||
      !this.renderer ||
      !this.scene ||
      !this.hasProjectionMatrix
    ) {
      return null;
    }

    try {
      const domEl = this.renderer.domElement;
      if (!domEl || typeof domEl.getBoundingClientRect !== 'function') return null;

      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      if (ndcX < -1 || ndcX > 1 || ndcY < -1 || ndcY > 1) return null;

      if (Math.abs(this.lastProjectionMatrix.determinant()) < 1e-12) return null;

      if (this.pickCacheDirty) {
        this.rebuildPickCache();
      }
      if (this.pickCache.length === 0) return null;

      // Gunakan z_ndc -1 (near plane) ke 0 (mid-clip) agar akurat saat zoom dekat & bebas singularitas far-plane (z=1)
      _invProjection.copy(this.lastProjectionMatrix).invert();
      _rayNear.set(ndcX, ndcY, -1).applyMatrix4(_invProjection);
      _rayFar.set(ndcX, ndcY, 0).applyMatrix4(_invProjection);
      if (
        !Number.isFinite(_rayNear.x) ||
        !Number.isFinite(_rayFar.x) ||
        _rayNear.distanceToSquared(_rayFar) < 1e-6
      ) {
        return null;
      }
      _raycaster.ray.origin.copy(_rayNear);
      _raycaster.ray.direction.copy(_rayFar).sub(_rayNear).normalize();

      // Tahap 1: Broad-phase AABB Box3 (sangat cepat, <0.02 ms)
      const candidates: Array<{ item: PickableElementCache; boxDistSq: number }> = [];
      for (let i = 0; i < this.pickCache.length; i++) {
        const item = this.pickCache[i];
        const hitPt = _raycaster.ray.intersectBox(item.box, _boxHitPoint);
        if (hitPt) {
          candidates.push({
            item,
            boxDistSq: _rayNear.distanceToSquared(hitPt),
          });
        }
      }

      if (candidates.length === 0) return null;
      if (candidates.length > 1) {
        candidates.sort((a, b) => a.boxDistSq - b.boxDistSq);
      }

      // Tahap 2: Narrow-phase hanya pada mesh solid dari kandidat terdekat
      let closestId: EditableElementId | null = null;
      let closestDist = Infinity;

      for (let i = 0; i < candidates.length; i++) {
        const { item, boxDistSq } = candidates[i];
        if (closestDist < Infinity && boxDistSq > closestDist * closestDist) {
          break;
        }
        const hits = _raycaster.intersectObjects(item.solidMeshes, false);
        if (hits.length > 0 && hits[0].distance < closestDist) {
          closestDist = hits[0].distance;
          closestId = item.id;
        }
      }

      return closestId;
    } catch {
      return null;
    }
  }

  private updateAnimations(delta: number, elapsed: number): void {
    // 1. Kibaran 14 bendera LED
    for (let f = 0; f < this.flags.length; f++) {
      const item = this.flags[f];
      const posAttr = item.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = item.basePositions;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = base[idx];
        const by = base[idx + 1];
        const waveFactor = Math.max(0, bx / 2.2);
        const zWave =
          Math.sin(bx * 2.4 - elapsed * 4.2 + item.phase) * 0.16 * waveFactor +
          Math.cos(by * 2.0 - elapsed * 2.6 + item.phase) * 0.04 * waveFactor;
        arr[idx + 2] = base[idx + 2] + zWave;
      }
      posAttr.needsUpdate = true;
    }

    // 2. Sorotan moving-head di atas Astaka & LED Wings
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      b.pivot.rotation.z = b.baseRotZ + Math.sin(elapsed * b.speed + b.phase) * 0.26;
      b.pivot.rotation.x = -0.38 + Math.cos(elapsed * (b.speed * 0.7) + b.phase) * 0.16;
    }

    // 3. Patung Simpul Cahaya & Mushaf Al-Qur'an berputar pelan
    if (this.knotPivot) {
      this.knotPivot.rotation.y += delta * 0.32;
    }
    if (this.mushafPivot) {
      this.mushafPivot.rotation.y -= delta * 0.22;
      this.mushafPivot.position.y = 9.4 + Math.sin(elapsed * 1.4) * 0.16;
    }

    // 4. Semburan air mancur bundaran
    for (let i = 0; i < this.fountainJets.length; i++) {
      const jet = this.fountainJets[i];
      const pulse = 0.85 + 0.22 * Math.sin(elapsed * 2.8 + i * 0.55);
      jet.scale.set(1, pulse, 1);
    }
  }

  private scheduleNextRedraw(): void {
    if (this.disposed || !this.visible || !this.renderer) return;
    if (this.redrawRafId !== null || this.redrawTimerId !== null) return;

    if (this.isSoftwareGl) {
      this.redrawTimerId = window.setTimeout(() => {
        this.redrawTimerId = null;
        if (!this.disposed && this.visible && this.renderer) {
          this.overlay.requestRedraw();
        }
      }, 180);
    } else {
      this.redrawRafId = window.requestAnimationFrame(() => {
        this.redrawRafId = null;
        if (!this.disposed && this.visible && this.renderer) {
          this.overlay.requestRedraw();
        }
      });
    }
  }

  private stopRedrawTicker(): void {
    if (this.redrawRafId !== null) {
      window.cancelAnimationFrame(this.redrawRafId);
      this.redrawRafId = null;
    }
    if (this.redrawTimerId !== null) {
      window.clearTimeout(this.redrawTimerId);
      this.redrawTimerId = null;
    }
  }

  private applyLighting(): void {
    const cfg = OVERLAY_LIGHTING[this.lightingMode];
    if (this.sunLight) {
      this.sunLight.color.setHex(cfg.sunColor);
      this.sunLight.intensity = cfg.sunIntensity;
      this.sunLight.position.set(...cfg.sunPos);
    }
    if (this.hemiLight) {
      this.hemiLight.color.setHex(cfg.hemiSky);
      this.hemiLight.groundColor.setHex(cfg.hemiGround);
      this.hemiLight.intensity = cfg.hemiIntensity;
    }
    if (this.rimLight) {
      this.rimLight.color.setHex(cfg.rimColor);
      this.rimLight.intensity = cfg.rimIntensity;
    }
    if (this.ambientLight) {
      this.ambientLight.intensity = cfg.ambientIntensity;
    }
    if (this.mats) {
      this.mats.ledBlue.emissiveIntensity = 1.6 * cfg.emissiveMult;
      this.mats.ledGold.emissiveIntensity = 1.5 * cfg.emissiveMult;
      this.mats.ledWarmBulb.emissiveIntensity = 1.8 * cfg.emissiveMult;
      this.mats.ledMushaf.emissiveIntensity = 1.3 * cfg.emissiveMult;
      this.mats.acrylicGlowing.emissiveIntensity = 0.75 * cfg.emissiveMult;
    }
    for (let i = 0; i < this.beamMaterials.length; i++) {
      this.beamMaterials[i].opacity = cfg.beamOpacity;
      this.beamMaterials[i].visible = cfg.beamOpacity > 0.05;
    }
    if (this.renderer) {
      this.renderer.toneMappingExposure = cfg.exposure;
    }
    this.surroundingHandle?.applyLighting(this.lightingMode);
  }

  private applyEditableChanges(): void {
    applyEditableState(this.editableRegistry, this.elementOffsets, this.deletedElements);
  }

  public setTransform(anchor: LatLngPoint, azimuthDeg: number): void {
    this.anchor = { ...anchor };
    this.azimuthDeg = azimuthDeg;
    if (this.azimuthWrapper) {
      this.azimuthWrapper.rotation.z = THREE.MathUtils.degToRad(180 - azimuthDeg);
    }
    // Pertahankan posisi GPS nyata bangunan sekitar saat titik jangkar digeser
    if (this.surroundingHandle && this.surroundingBuiltAnchor) {
      const metersPerDegLng = 111320 * Math.cos((anchor.lat * Math.PI) / 180);
      const shiftEast = (this.surroundingBuiltAnchor.lng - anchor.lng) * metersPerDegLng;
      const shiftNorth = (this.surroundingBuiltAnchor.lat - anchor.lat) * 111320;
      this.surroundingHandle.group.position.set(shiftEast, shiftNorth, 0);
    }
    this.pickCacheDirty = true;
    this.overlay.requestRedraw();
  }

  public setLightingMode(mode: LightingMode): void {
    this.lightingMode = mode;
    this.applyLighting();
    this.overlay.requestRedraw();
  }

  public setElementOffsets(offsets: ElementOffsetMap): void {
    this.elementOffsets = offsets;
    this.applyEditableChanges();
    this.pickCacheDirty = true;
    this.overlay.requestRedraw();
  }

  public setDeletedElements(deletedElements: EditableElementId[]): void {
    this.deletedElements = [...deletedElements];
    this.applyEditableChanges();
    this.pickCacheDirty = true;
    this.overlay.requestRedraw();
  }

  public setCustomModels(customModels: CustomModelsMap): void {
    this.customModels = customModels;
    this.customModelSync.sync(this.editableRegistry, this.customModels, () => {
      this.pickCacheDirty = true;
      if (this.renderer && !this.disposed) {
        this.overlay.requestRedraw();
      }
    });
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    if (!visible) {
      this.stopRedrawTicker();
    }
    this.overlay.requestRedraw();
  }

  public setShowSurrounding(show: boolean): void {
    this.showSurrounding = show;
    if (this.surroundingHandle) {
      this.surroundingHandle.group.visible = show;
    }
    this.overlay.requestRedraw();
  }

  private handleRemove(): void {
    this.stopRedrawTicker();
    this.customModelSync.dispose();
    if (this.surroundingHandle) {
      this.surroundingHandle.group.removeFromParent();
      this.surroundingHandle.dispose();
      this.surroundingHandle = null;
      this.surroundingBuiltAnchor = null;
    }
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    }
    this.extraDisposables.forEach((d) => d.dispose());
    this.extraDisposables = [];
    this.mats?.dispose();
    this.mats = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.azimuthWrapper = null;
    this.editableRegistry = {};
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopRedrawTicker();
    this.overlay.setMap(null);
  }
}
