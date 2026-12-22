import * as THREE from 'three';
import { LightingMode } from '../../config/masterplanData';
import { LatLngPoint } from '../../utils/georeference';

export interface SurroundingPolygonBuilding {
  id: string;
  name?: string;
  /** Daftar titik [lat, lng] pembentuk tapak bangunan nyata dari OpenStreetMap */
  coords: Array<[number, number]>;
  heightM: number;
  category: 'government' | 'commercial' | 'residential' | 'civic';
}

export interface SurroundingLandmarkMassing {
  id: string;
  name: string;
  lat: number;
  lng: number;
  widthM: number;
  depthM: number;
  heightM: number;
  rotDeg: number;
  category: 'government' | 'hotel' | 'school' | 'commercial' | 'monument' | 'civic';
  roofStyle: 'hip' | 'flat' | 'spire';
}

export interface SurroundingContextPayload {
  polygons: SurroundingPolygonBuilding[];
  landmarks: SurroundingLandmarkMassing[];
}

export interface SurroundingContextHandle {
  group: THREE.Group;
  applyLighting: (mode: LightingMode) => void;
  dispose: () => void;
}

const METERS_PER_DEG_LAT = 111320;

interface MassingPalette {
  wallColor: number;
  roofColor: number;
  plinthColor: number;
  edgeColor: number;
  edgeOpacity: number;
  windowColor: number;
  windowEmissive: number;
  windowEmissiveIntensity: number;
  monumentAccent: number;
}

const MASSING_PALETTE: Record<LightingMode, MassingPalette> = {
  senja: {
    wallColor: 0xd8e0eb,
    roofColor: 0x64748b,
    plinthColor: 0x475569,
    edgeColor: 0x94a3b8,
    edgeOpacity: 0.32,
    windowColor: 0x334155,
    windowEmissive: 0xffd27d,
    windowEmissiveIntensity: 0.65,
    monumentAccent: 0xf5c400,
  },
  siang: {
    wallColor: 0xe8edf4,
    roofColor: 0x7c8aa0,
    plinthColor: 0x64748b,
    edgeColor: 0x64748b,
    edgeOpacity: 0.24,
    windowColor: 0x475569,
    windowEmissive: 0x000000,
    windowEmissiveIntensity: 0.0,
    monumentAccent: 0xeab308,
  },
  malam: {
    wallColor: 0x8ea2bd,
    roofColor: 0x3b4c66,
    plinthColor: 0x26354d,
    edgeColor: 0x60a5fa,
    edgeOpacity: 0.28,
    windowColor: 0x1e293b,
    windowEmissive: 0xfbbf24,
    windowEmissiveIntensity: 1.05,
    monumentAccent: 0xfacc15,
  },
};

function latLngToEnuMeters(lat: number, lng: number, anchor: LatLngPoint): [number, number] {
  const metersPerDegLng = METERS_PER_DEG_LAT * Math.cos((anchor.lat * Math.PI) / 180);
  const east = (lng - anchor.lng) * metersPerDegLng;
  const north = (lat - anchor.lat) * METERS_PER_DEG_LAT;
  return [east, north];
}

function buildPolygonExtrusion(
  def: SurroundingPolygonBuilding,
  anchor: LatLngPoint,
  wallMat: THREE.MeshStandardMaterial,
  roofMat: THREE.MeshStandardMaterial,
  edgeMat: THREE.LineBasicMaterial,
  disposableGeos: THREE.BufferGeometry[],
): THREE.Group | null {
  if (def.coords.length < 3) return null;

  const pts = def.coords.map(([lat, lng]) => latLngToEnuMeters(lat, lng, anchor));
  // Hapus titik penutup duplikat di akhir jika identik dengan titik awal
  if (
    pts.length > 3 &&
    Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05
  ) {
    pts.pop();
  }
  if (pts.length < 3) return null;

  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const height = Math.max(3.5, Math.min(28, def.heightM));
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  bodyGeo.computeVertexNormals();
  disposableGeos.push(bodyGeo);

  const buildingGroup = new THREE.Group();
  buildingGroup.position.z = 0.12;

  const bodyMesh = new THREE.Mesh(bodyGeo, wallMat);
  buildingGroup.add(bodyMesh);

  // Pelat atap tipis untuk kontras material & siluet arsitektural
  const capGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.18,
    bevelSegments: 1,
    curveSegments: 1,
  });
  capGeo.computeVertexNormals();
  disposableGeos.push(capGeo);

  const capMesh = new THREE.Mesh(capGeo, roofMat);
  capMesh.position.z = height - 0.05;
  buildingGroup.add(capMesh);

  // Garis tepi arsitektur yang halus
  const edgesGeo = new THREE.EdgesGeometry(bodyGeo, 28);
  disposableGeos.push(edgesGeo);
  const edgeLines = new THREE.LineSegments(edgesGeo, edgeMat);
  buildingGroup.add(edgeLines);

  return buildingGroup;
}

function buildLandmarkMaquette(
  def: SurroundingLandmarkMassing,
  anchor: LatLngPoint,
  mats: {
    wall: THREE.MeshStandardMaterial;
    roof: THREE.MeshStandardMaterial;
    plinth: THREE.MeshStandardMaterial;
    windowBand: THREE.MeshStandardMaterial;
    edge: THREE.LineBasicMaterial;
    accent: THREE.MeshStandardMaterial;
  },
  disposableGeos: THREE.BufferGeometry[],
): THREE.Group {
  const [east, north] = latLngToEnuMeters(def.lat, def.lng, anchor);
  const g = new THREE.Group();
  g.position.set(east, north, 0.14);
  g.rotation.z = THREE.MathUtils.degToRad(-def.rotDeg);

  if (def.roofStyle === 'spire') {
    // Tugu / monumen vertikal (Tugu Ratik Togak)
    const baseGeo = new THREE.CylinderGeometry(4.6, 5.4, 1.4, 8);
    baseGeo.rotateX(Math.PI / 2);
    disposableGeos.push(baseGeo);
    const base = new THREE.Mesh(baseGeo, mats.plinth);
    base.position.z = 0.7;
    g.add(base);

    const shaftGeo = new THREE.CylinderGeometry(1.1, 2.2, def.heightM * 0.72, 8);
    shaftGeo.rotateX(Math.PI / 2);
    disposableGeos.push(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, mats.wall);
    shaft.position.z = 1.4 + def.heightM * 0.36;
    g.add(shaft);

    const tipGeo = new THREE.ConeGeometry(1.45, def.heightM * 0.28, 8);
    tipGeo.rotateX(Math.PI / 2);
    disposableGeos.push(tipGeo);
    const tip = new THREE.Mesh(tipGeo, mats.accent);
    tip.position.z = 1.4 + def.heightM * 0.72 + def.heightM * 0.14;
    g.add(tip);

    return g;
  }

  const w = def.widthM;
  const d = def.depthM;
  const h = def.heightM;

  // 1. Podium / Plinth alas bangunan
  const plinthH = 0.75;
  const plinthGeo = new THREE.BoxGeometry(w + 1.4, d + 1.4, plinthH);
  disposableGeos.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, mats.plinth);
  plinthMesh.position.z = plinthH * 0.5;
  g.add(plinthMesh);

  // 2. Massa utama bangunan
  const bodyH = Math.max(3.6, h - plinthH);
  const bodyGeo = new THREE.BoxGeometry(w, d, bodyH);
  disposableGeos.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.wall);
  bodyMesh.position.z = plinthH + bodyH * 0.5;
  g.add(bodyMesh);

  const edgeGeo = new THREE.EdgesGeometry(bodyGeo, 25);
  disposableGeos.push(edgeGeo);
  const edgeMesh = new THREE.LineSegments(edgeGeo, mats.edge);
  edgeMesh.position.z = plinthH + bodyH * 0.5;
  g.add(edgeMesh);

  // 3. Pita jendela horizontal per lantai (memberi kesan hidup saat senja/malam)
  const floors = Math.max(1, Math.min(5, Math.round(bodyH / 3.4)));
  const bandH = 0.85;
  const bandGeo = new THREE.BoxGeometry(w + 0.14, d + 0.14, bandH);
  disposableGeos.push(bandGeo);
  for (let f = 0; f < floors; f++) {
    const band = new THREE.Mesh(bandGeo, mats.windowBand);
    band.position.z = plinthH + (f + 0.56) * (bodyH / floors);
    g.add(band);
  }

  // 4. Kanopi teras depan untuk bangunan pemerintahan / hotel
  if (def.category === 'government' || def.category === 'hotel') {
    const porchW = Math.min(w * 0.42, 11);
    const porchD = 3.2;
    const porchGeo = new THREE.BoxGeometry(porchW, porchD, 0.55);
    disposableGeos.push(porchGeo);
    const porch = new THREE.Mesh(porchGeo, mats.roof);
    porch.position.set(0, -(d * 0.5 + porchD * 0.45), plinthH + 3.2);
    g.add(porch);
  }

  // 5. Atap arsitektural (Limasan / Hip roof khas Melayu-Riau atau parapet datar)
  if (def.roofStyle === 'hip') {
    const roofH = Math.min(4.8, Math.max(2.2, Math.min(w, d) * 0.24));
    const overhangW = w + 1.8;
    const overhangD = d + 1.8;
    // Gunakan piramida limasan segi-4 (CylinderGeometry 4 sisi) dengan puncak terpotong
    const roofGeo = new THREE.CylinderGeometry(0.18, 0.7071, 1, 4, 1);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.rotateX(Math.PI / 2);
    roofGeo.scale(overhangW, overhangD, roofH);
    roofGeo.computeVertexNormals();
    disposableGeos.push(roofGeo);

    const roofMesh = new THREE.Mesh(roofGeo, mats.roof);
    roofMesh.position.z = plinthH + bodyH + roofH * 0.5;
    g.add(roofMesh);
  } else {
    const parapetGeo = new THREE.BoxGeometry(w + 0.6, d + 0.6, 0.65);
    disposableGeos.push(parapetGeo);
    const parapet = new THREE.Mesh(parapetGeo, mats.roof);
    parapet.position.z = plinthH + bodyH + 0.325;
    g.add(parapet);
  }

  return g;
}

/**
 * Membangun layer 3D Massing Bangunan Sekitar bergaya maket arsitektur di sistem ENU Google Maps (Z-up)
 * berdasarkan gabungan tapak nyata OpenStreetMap & massa bangunan landmark sekitar Pasir Pengaraian.
 */
export function buildSurroundingContext(
  payload: SurroundingContextPayload,
  anchor: LatLngPoint,
  lightingMode: LightingMode,
): SurroundingContextHandle {
  const root = new THREE.Group();
  root.name = 'surrounding_3d_massing';
  root.userData.ignoreRaycast = true;

  const palette = MASSING_PALETTE[lightingMode];
  const wallMat = new THREE.MeshStandardMaterial({
    color: palette.wallColor,
    roughness: 0.78,
    metalness: 0.06,
    transparent: true,
    opacity: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: palette.roofColor,
    roughness: 0.52,
    metalness: 0.14,
    transparent: true,
    opacity: 0.92,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: palette.plinthColor,
    roughness: 0.9,
    metalness: 0.04,
  });
  const windowBandMat = new THREE.MeshStandardMaterial({
    color: palette.windowColor,
    emissive: palette.windowEmissive,
    emissiveIntensity: palette.windowEmissiveIntensity,
    roughness: 0.25,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.monumentAccent,
    emissive: palette.monumentAccent,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.65,
  });
  const edgeMat = new THREE.LineBasicMaterial({
    color: palette.edgeColor,
    transparent: true,
    opacity: palette.edgeOpacity,
  });

  const disposableGeos: THREE.BufferGeometry[] = [];
  const sharedMats = {
    wall: wallMat,
    roof: roofMat,
    plinth: plinthMat,
    windowBand: windowBandMat,
    edge: edgeMat,
    accent: accentMat,
  };

  for (const poly of payload.polygons) {
    const meshGroup = buildPolygonExtrusion(
      poly,
      anchor,
      wallMat,
      roofMat,
      edgeMat,
      disposableGeos,
    );
    if (meshGroup) {
      root.add(meshGroup);
    }
  }

  for (const lm of payload.landmarks) {
    const landmarkGroup = buildLandmarkMaquette(lm, anchor, sharedMats, disposableGeos);
    root.add(landmarkGroup);
  }

  // Tandai seluruh child agar tidak pernah diproses oleh raycaster elemen MTQ
  root.traverse((obj) => {
    obj.userData.ignoreRaycast = true;
  });

  const applyLighting = (mode: LightingMode) => {
    const p = MASSING_PALETTE[mode];
    wallMat.color.setHex(p.wallColor);
    roofMat.color.setHex(p.roofColor);
    plinthMat.color.setHex(p.plinthColor);
    edgeMat.color.setHex(p.edgeColor);
    edgeMat.opacity = p.edgeOpacity;
    windowBandMat.color.setHex(p.windowColor);
    windowBandMat.emissive.setHex(p.windowEmissive);
    windowBandMat.emissiveIntensity = p.windowEmissiveIntensity;
    accentMat.color.setHex(p.monumentAccent);
    accentMat.emissive.setHex(p.monumentAccent);
    accentMat.emissiveIntensity = mode === 'siang' ? 0.12 : mode === 'malam' ? 0.65 : 0.35;
  };

  const dispose = () => {
    for (let i = 0; i < disposableGeos.length; i++) {
      disposableGeos[i].dispose();
    }
    wallMat.dispose();
    roofMat.dispose();
    plinthMat.dispose();
    windowBandMat.dispose();
    accentMat.dispose();
    edgeMat.dispose();
  };

  return { group: root, applyLighting, dispose };
}
