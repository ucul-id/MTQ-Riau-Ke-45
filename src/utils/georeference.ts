import { CameraPresetId } from '../config/masterplanData';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface SiteGeoTransform {
  /** Titik jangkar pusat Masjid Agung Islamic Center Rohul (diperoleh live dari Google Places API New) */
  anchor: LatLngPoint;
  /**
   * Azimuth sumbu utama kawasan (+Z di dunia 3D) dalam derajat searah jarum jam dari Utara Sejati.
   */
  azimuthDeg: number;
}

export type EditableElementId =
  | 'masjid_agung'
  | 'paviliun_kabkota'
  | 'astaka'
  | 'tenda_vvip'
  | 'tenda_backstage_10x10'
  | 'foh_booth'
  | 'tenda_roders_30x20'
  | 'tenda_roders_khalifa_40x20'
  | 'tiang_bendera'
  | 'koridor_7_kiri'
  | 'koridor_7_kanan'
  | 'fotobooth'
  | 'main_gate'
  | 'simpul_cahaya'
  | 'bazar_umkm';

export interface ElementOffset {
  /** Pergeseran tambahan pengguna pada sumbu X lokal (meter) terhadap posisi permanen */
  dx: number;
  /** Pergeseran tambahan pengguna pada sumbu Z lokal (meter) terhadap posisi permanen */
  dz: number;
  /** Rotasi tambahan pengguna (derajat) terhadap orientasi permanen */
  rotDeg: number;
  /** Catatan opsional dari pengguna untuk elemen ini */
  note?: string;
}

export type ElementOffsetMap = Partial<Record<EditableElementId, ElementOffset>>;

export interface EditableElementMeta {
  id: EditableElementId;
  code: string;
  title: string;
  zone: string;
  presetId: CameraPresetId;
  dimensions: string;
  color: string;
  /** Koordinat awal di builder 3D sebelum kalibrasi permanen */
  baseXZ: [number, number];
  zoomLevel: number;
}

/**
 * Koordinat pusat Masjid Agung di ruang lokal 3D awal (meter)
 */
export const MASJID_LOCAL_ORIGIN: [number, number] = [0, -108];

/**
 * Default bearing pintu utama Masjid Agung Madani Islamic Center (MAMIC) Rokan Hulu: 113°
 */
export const DEFAULT_SITE_AZIMUTH_DEG = 113;

/**
 * Kalibrasi permanen hasil penyesuaian langsung di citra satelit Google Maps Rokan Hulu.
 * Seluruh offset baru dari pengguna (ΔX, ΔZ, Rotasi) dihitung sebagai koreksi tambahan di atas kalibrasi ini.
 */
export const PERMANENT_ELEMENT_CALIBRATION: Record<
  EditableElementId,
  { dx: number; dz: number; rotDeg: number }
> = {
  masjid_agung: { dx: -13.9, dz: -7.6, rotDeg: 0 },
  paviliun_kabkota: { dx: -342.1, dz: 275.1, rotDeg: -30 },
  astaka: { dx: -169.9, dz: 181.5, rotDeg: -30 },
  tenda_vvip: { dx: -222.1, dz: 196.2, rotDeg: -30 },
  tenda_backstage_10x10: { dx: -106.0, dz: 200.0, rotDeg: -30 },
  foh_booth: { dx: -158.3, dz: 185.4, rotDeg: -30 },
  tenda_roders_30x20: { dx: -220.5, dz: 111.9, rotDeg: -30 },
  tenda_roders_khalifa_40x20: { dx: -171.6, dz: 215.8, rotDeg: 60 },
  tiang_bendera: { dx: -283.2, dz: 167.5, rotDeg: -30 },
  koridor_7_kiri: { dx: -231.2, dz: 176.0, rotDeg: -30 },
  koridor_7_kanan: { dx: -229.9, dz: 211.7, rotDeg: -30 },
  fotobooth: { dx: -218.4, dz: 193.3, rotDeg: -30 },
  main_gate: { dx: -262.9, dz: 203.6, rotDeg: -30 },
  simpul_cahaya: { dx: -249.6, dz: 146.3, rotDeg: 0 },
  bazar_umkm: { dx: -20.5, dz: -29.1, rotDeg: 60 },
};

export const EDITABLE_ELEMENTS: EditableElementMeta[] = [
  {
    id: 'masjid_agung',
    code: 'B1',
    title: 'Masjid Agung Islamic Center Rohul',
    zone: 'Zona B',
    presetId: 'booth_kabkota',
    dimensions: '64 × 64 m · Menara Pusat 58 m · 5 Kubah Hijau',
    color: '#15803D',
    baseXZ: [0, -108],
    zoomLevel: 18,
  },
  {
    id: 'paviliun_kabkota',
    code: 'B2',
    title: '12 Paviliun Modular Kab/Kota',
    zone: 'Zona B',
    presetId: 'booth_kabkota',
    dimensions: '12 Unit × (5×5 m, T 5,2 m) · 2 Baris Berhadapan',
    color: '#26A6E8',
    baseXZ: [58, -103],
    zoomLevel: 19,
  },
  {
    id: 'astaka',
    code: 'A1',
    title: 'Astaka Utama, Stage 2 Layer & LED Wings',
    zone: 'Zona A',
    presetId: 'astaka',
    dimensions: 'Apron 48×12 m · Upper 28×8 m · Tugu Ratib Togak',
    color: '#0D5EA6',
    baseXZ: [0, -28],
    zoomLevel: 19,
  },
  {
    id: 'tenda_vvip',
    code: 'A2',
    title: 'Tenda Roders VVIP',
    zone: 'Zona A',
    presetId: 'astaka',
    dimensions: '45 × 10 m · Tribun Tamu Kehormatan',
    color: '#0D5EA6',
    baseXZ: [0, 37],
    zoomLevel: 19,
  },
  {
    id: 'tenda_backstage_10x10',
    code: 'A2b',
    title: 'Tenda Roders Backstage 10 × 10 m',
    zone: 'Zona A',
    presetId: 'astaka',
    dimensions: '10 × 10 m · Area Persiapan Belakang Panggung',
    color: '#26A6E8',
    baseXZ: [-34, -34],
    zoomLevel: 19.5,
  },
  {
    id: 'foh_booth',
    code: 'A2c',
    title: 'FOH Booth (Front of House)',
    zone: 'Zona A',
    presetId: 'astaka',
    dimensions: '6,8 × 5,6 m · Kendali Audio & Pencahayaan',
    color: '#F5C400',
    baseXZ: [0, 16],
    zoomLevel: 19.5,
  },
  {
    id: 'tenda_roders_30x20',
    code: 'A2d',
    title: 'Tenda Roders 30 × 20 m',
    zone: 'Zona A',
    presetId: 'astaka',
    dimensions: '30 × 20 m · Tenda Utama Undangan / Kafilah',
    color: '#0D5EA6',
    baseXZ: [0, 12],
    zoomLevel: 19,
  },
  {
    id: 'tenda_roders_khalifa_40x20',
    code: 'A2e',
    title: 'Tenda Roders Khalifa 40 × 20 m',
    zone: 'Zona A',
    presetId: 'astaka',
    dimensions: '40 × 20 m · Tenda Roders Khalifa',
    color: '#15803D',
    baseXZ: [0, 12],
    zoomLevel: 19,
  },
  {
    id: 'tiang_bendera',
    code: 'A3',
    title: '14 Tiang Bendera LED',
    zone: 'Zona A',
    presetId: 'tiang_bendera',
    dimensions: '2 Tiang 12 m + 12 Tiang 8,5 m Ber-LED Biru-Emas',
    color: '#C81E1E',
    baseXZ: [35, 17],
    zoomLevel: 19,
  },
  {
    id: 'koridor_7_kiri',
    code: 'A5a',
    title: 'Koridor 7 Gerbang — Jalur Kiri',
    zone: 'Zona A',
    presetId: 'koridor_7',
    dimensions: '1 Jalur × 7 Portal (5,5×3,5 m, Jarak 4 m)',
    color: '#26A6E8',
    baseXZ: [-28, 56],
    zoomLevel: 19.2,
  },
  {
    id: 'koridor_7_kanan',
    code: 'A5b',
    title: 'Koridor 7 Gerbang — Jalur Kanan',
    zone: 'Zona A',
    presetId: 'koridor_7',
    dimensions: '1 Jalur × 7 Portal (5,5×3,5 m, Jarak 4 m)',
    color: '#26A6E8',
    baseXZ: [28, 56],
    zoomLevel: 19.2,
  },
  {
    id: 'fotobooth',
    code: 'A6',
    title: 'Fotobooth Tematik Plaza',
    zone: 'Zona A',
    presetId: 'fotobooth',
    dimensions: '8,2 × 4,5 m · Podium +0,35 m',
    color: '#0D5EA6',
    baseXZ: [0, 79],
    zoomLevel: 19.5,
  },
  {
    id: 'main_gate',
    code: 'A7',
    title: 'Main Gate MTQ ke-45 Riau',
    zone: 'Zona A',
    presetId: 'main_gate',
    dimensions: '±16,8 × 8,5 m · 3 Pilar / 2 Bentang · 2 Kubah Putih',
    color: '#F5C400',
    baseXZ: [0, 100],
    zoomLevel: 19.5,
  },
  {
    id: 'simpul_cahaya',
    code: 'D1',
    title: 'Air Mancur "Simpul Cahaya Al-Qur’an"',
    zone: 'Zona D',
    presetId: 'simpul_cahaya',
    dimensions: 'Bundaran Utama · Kolam LED Diameter 22 m',
    color: '#0D5EA6',
    baseXZ: [0, 134],
    zoomLevel: 19.5,
  },
  {
    id: 'bazar_umkm',
    code: 'C1',
    title: 'Gate UMKM & 24 Sarnavil Bazar',
    zone: 'Zona C',
    presetId: 'bazar_umkm',
    dimensions: 'Gate 9,6×6 m · 24 Tenda 3×3 m · Koridor Pejalan 6 m',
    color: '#15803D',
    baseXZ: [68, 134],
    zoomLevel: 19,
  },
];

export const EDITABLE_ELEMENTS_BY_ID: Record<EditableElementId, EditableElementMeta> =
  EDITABLE_ELEMENTS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<EditableElementId, EditableElementMeta>,
  );

/**
 * Mengembalikan koordinat permanen lokal [x, z] suatu elemen (baseXZ + kalibrasi permanen).
 */
export function getElementPermanentXZ(id: EditableElementId): [number, number] {
  const meta = EDITABLE_ELEMENTS_BY_ID[id];
  const cal = PERMANENT_ELEMENT_CALIBRATION[id];
  return [meta.baseXZ[0] + cal.dx, meta.baseXZ[1] + cal.dz];
}

/**
 * Mengembalikan total offset efektif (kalibrasi permanen + offset koreksi tambahan pengguna saat ini).
 */
export function getTotalElementOffset(
  id: EditableElementId,
  userOffsets: ElementOffsetMap,
): { dx: number; dz: number; rotDeg: number } {
  const cal = PERMANENT_ELEMENT_CALIBRATION[id];
  const user = userOffsets[id];
  return {
    dx: cal.dx + (user?.dx ?? 0),
    dz: cal.dz + (user?.dz ?? 0),
    rotDeg: cal.rotDeg + (user?.rotDeg ?? 0),
  };
}

export interface MapZonePolygonDef {
  id: string;
  label: string;
  zone: string;
  presetId: CameraPresetId;
  editableId?: EditableElementId;
  dimensions: string;
  fillColor: string;
  strokeColor: string;
  fillOpacity: number;
  strokeWeight: number;
  /** Sudut-sudut poligon dalam koordinat lokal 3D awal [x, z] (meter) */
  localCorners: Array<[number, number]>;
}

export interface MapZonePolylineDef {
  id: string;
  label: string;
  editableId?: EditableElementId;
  strokeColor: string;
  strokeWeight: number;
  localPoints: Array<[number, number]>;
}

export interface MapMarkerDef {
  id: string;
  editableId: EditableElementId;
  presetId: CameraPresetId;
  code: string;
  title: string;
  zone: string;
  dimensions: string;
  color: string;
  localXZ: [number, number];
  zoomLevel: number;
}

/**
 * Mengonversi koordinat lokal 3D (x, z dalam meter) ke WGS84 (lat, lng)
 * dengan titik jangkar pusat Masjid Agung di (0, -108) dan rotasi azimuth nyata.
 */
export function localXZToLatLng(
  x: number,
  z: number,
  transform: SiteGeoTransform,
): LatLngPoint {
  const dx = x - MASJID_LOCAL_ORIGIN[0];
  const dz = z - MASJID_LOCAL_ORIGIN[1];

  const azRad = (transform.azimuthDeg * Math.PI) / 180;
  const sinAz = Math.sin(azRad);
  const cosAz = Math.cos(azRad);

  const eastMeters = dz * sinAz - dx * cosAz;
  const northMeters = dz * cosAz + dx * sinAz;

  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((transform.anchor.lat * Math.PI) / 180);

  return {
    lat: transform.anchor.lat + northMeters / metersPerDegLat,
    lng: transform.anchor.lng + eastMeters / metersPerDegLng,
  };
}

/**
 * Invers eksak dari localXZToLatLng: mengonversi koordinat WGS84 (lat, lng) dari Google Maps
 * kembali ke koordinat lokal 3D [x, z] dalam meter.
 */
export function latLngToLocalXZ(
  point: LatLngPoint,
  transform: SiteGeoTransform,
): [number, number] {
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((transform.anchor.lat * Math.PI) / 180);

  const northMeters = (point.lat - transform.anchor.lat) * metersPerDegLat;
  const eastMeters = (point.lng - transform.anchor.lng) * metersPerDegLng;

  const azRad = (transform.azimuthDeg * Math.PI) / 180;
  const sinAz = Math.sin(azRad);
  const cosAz = Math.cos(azRad);

  const dz = eastMeters * sinAz + northMeters * cosAz;
  const dx = -eastMeters * cosAz + northMeters * sinAz;

  return [MASJID_LOCAL_ORIGIN[0] + dx, MASJID_LOCAL_ORIGIN[1] + dz];
}

/**
 * Menerapkan total offset (kalibrasi permanen + offset tambahan pengguna) pada suatu titik lokal [x, z]
 * terhadap pivot awal elemennya, agar poligon 2D & marker identik dengan model 3D Three.js.
 */
export function transformLocalXZWithOffset(
  localXZ: [number, number],
  editableId: EditableElementId | undefined,
  userOffsets: ElementOffsetMap,
): [number, number] {
  if (!editableId) return localXZ;
  const total = getTotalElementOffset(editableId, userOffsets);
  if (total.dx === 0 && total.dz === 0 && total.rotDeg === 0) {
    return localXZ;
  }
  const meta = EDITABLE_ELEMENTS_BY_ID[editableId];
  if (!meta) return localXZ;

  const [px, pz] = meta.baseXZ;
  const rx = localXZ[0] - px;
  const rz = localXZ[1] - pz;
  const rad = (total.rotDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);

  const rotX = rx * c + rz * s;
  const rotZ = -rx * s + rz * c;

  return [px + total.dx + rotX, pz + total.dz + rotZ];
}

function rect(cx: number, cz: number, w: number, d: number): Array<[number, number]> {
  const hw = w / 2;
  const hd = d / 2;
  return [
    [cx - hw, cz - hd],
    [cx + hw, cz - hd],
    [cx + hw, cz + hd],
    [cx - hw, cz + hd],
  ];
}

function circlePoly(cx: number, cz: number, radius: number, segments = 24): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const a = (i * Math.PI * 2) / segments;
    pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius]);
  }
  return pts;
}

/**
 * Daftar poligon tapak masterplan presisi 1:1 meter (masing-masing terikat ke editableId elemennya)
 */
export const MASTERPLAN_POLYGONS: MapZonePolygonDef[] = [
  {
    id: 'poly-masjid-core',
    label: 'Masjid Agung Islamic Center Rohul',
    zone: 'Zona B',
    presetId: 'booth_kabkota',
    editableId: 'masjid_agung',
    dimensions: '64 × 64 m · Menara 58 m',
    fillColor: '#15803D',
    strokeColor: '#F5C400',
    fillOpacity: 0.34,
    strokeWeight: 2.2,
    localCorners: rect(0, -108, 64, 64),
  },
  {
    id: 'poly-paviliun-west',
    label: 'Paviliun 6 Kab/Kota (Baris Barat)',
    zone: 'Zona B',
    presetId: 'booth_kabkota',
    editableId: 'paviliun_kabkota',
    dimensions: '6 Unit × (5 × 5 m)',
    fillColor: '#26A6E8',
    strokeColor: '#F8FAFC',
    fillOpacity: 0.36,
    strokeWeight: 1.6,
    localCorners: rect(48, -103, 5.4, 48),
  },
  {
    id: 'poly-paviliun-east',
    label: 'Paviliun 6 Kab/Kota (Baris Timur)',
    zone: 'Zona B',
    presetId: 'booth_kabkota',
    editableId: 'paviliun_kabkota',
    dimensions: '6 Unit × (5 × 5 m)',
    fillColor: '#26A6E8',
    strokeColor: '#F8FAFC',
    fillOpacity: 0.36,
    strokeWeight: 1.6,
    localCorners: rect(68, -103, 5.4, 48),
  },
  {
    id: 'poly-astaka-stage',
    label: 'Astaka Utama, Stage 2 Layer & LED Wings',
    zone: 'Zona A',
    presetId: 'astaka',
    editableId: 'astaka',
    dimensions: 'Apron 48×12 m · Upper 28×8 m',
    fillColor: '#F5C400',
    strokeColor: '#F8FAFC',
    fillOpacity: 0.45,
    strokeWeight: 2,
    localCorners: rect(0, -22, 48, 20),
  },
  {
    id: 'poly-backstage-10x10',
    label: 'Tenda Roders Backstage 10 × 10 m',
    zone: 'Zona A',
    presetId: 'astaka',
    editableId: 'tenda_backstage_10x10',
    dimensions: '10 × 10 m',
    fillColor: '#F8FAFC',
    strokeColor: '#26A6E8',
    fillOpacity: 0.4,
    strokeWeight: 1.6,
    localCorners: rect(-34, -34, 10, 10),
  },
  {
    id: 'poly-vvip',
    label: 'Tenda Roders VVIP',
    zone: 'Zona A',
    presetId: 'astaka',
    editableId: 'tenda_vvip',
    dimensions: '45 × 10 m',
    fillColor: '#F8FAFC',
    strokeColor: '#F5C400',
    fillOpacity: 0.38,
    strokeWeight: 1.6,
    localCorners: rect(0, 37, 45, 10),
  },
  {
    id: 'poly-foh',
    label: 'FOH Booth (Front of House)',
    zone: 'Zona A',
    presetId: 'astaka',
    editableId: 'foh_booth',
    dimensions: '6,8 × 5,6 m',
    fillColor: '#26A6E8',
    strokeColor: '#F5C400',
    fillOpacity: 0.5,
    strokeWeight: 1.8,
    localCorners: rect(0, 16, 6.8, 5.6),
  },
  {
    id: 'poly-roders-30x20',
    label: 'Tenda Roders 30 × 20 m',
    zone: 'Zona A',
    presetId: 'astaka',
    editableId: 'tenda_roders_30x20',
    dimensions: '30 × 20 m',
    fillColor: '#F8FAFC',
    strokeColor: '#0D5EA6',
    fillOpacity: 0.42,
    strokeWeight: 1.8,
    localCorners: rect(0, 12, 30, 20),
  },
  {
    id: 'poly-roders-khalifa-40x20',
    label: 'Tenda Roders Khalifa 40 × 20 m',
    zone: 'Zona A',
    presetId: 'astaka',
    editableId: 'tenda_roders_khalifa_40x20',
    dimensions: '40 × 20 m',
    fillColor: '#F8FAFC',
    strokeColor: '#15803D',
    fillOpacity: 0.42,
    strokeWeight: 1.8,
    localCorners: rect(0, 12, 40, 20),
  },
  {
    id: 'poly-fotobooth',
    label: 'Fotobooth Tematik',
    zone: 'Zona A',
    presetId: 'fotobooth',
    editableId: 'fotobooth',
    dimensions: '8,2 × 4,5 m (Podium +0,35 m)',
    fillColor: '#F5C400',
    strokeColor: '#0D5EA6',
    fillOpacity: 0.55,
    strokeWeight: 1.8,
    localCorners: rect(0, 79, 8.8, 3.6),
  },
  {
    id: 'poly-maingate',
    label: 'Main Gate MTQ ke-45',
    zone: 'Zona A',
    presetId: 'main_gate',
    editableId: 'main_gate',
    dimensions: '±16,8 × 8,5 m (2 Bentang Portal)',
    fillColor: '#F5C400',
    strokeColor: '#C81E1E',
    fillOpacity: 0.52,
    strokeWeight: 2,
    localCorners: rect(0, 100, 16.8, 3.2),
  },
  {
    id: 'poly-bundaran',
    label: 'Bundaran Utama "Simpul Cahaya Al-Qur’an"',
    zone: 'Zona D',
    presetId: 'simpul_cahaya',
    editableId: 'simpul_cahaya',
    dimensions: 'Kolam Diameter 22 m · Jalan Radius 25 m',
    fillColor: '#26A6E8',
    strokeColor: '#F5C400',
    fillOpacity: 0.36,
    strokeWeight: 2.2,
    localCorners: circlePoly(0, 134, 14, 28),
  },
  {
    id: 'poly-umkm-north',
    label: 'Bazar UMKM Sarnavil (12 Unit Sisi Utara)',
    zone: 'Zona C',
    presetId: 'bazar_umkm',
    editableId: 'bazar_umkm',
    dimensions: '12 × (3 × 3 m)',
    fillColor: '#15803D',
    strokeColor: '#F5C400',
    fillOpacity: 0.42,
    strokeWeight: 1.6,
    localCorners: rect(72, 129.5, 58, 3.2),
  },
  {
    id: 'poly-umkm-south',
    label: 'Bazar UMKM Sarnavil (12 Unit Sisi Selatan)',
    zone: 'Zona C',
    presetId: 'bazar_umkm',
    editableId: 'bazar_umkm',
    dimensions: '12 × (3 × 3 m)',
    fillColor: '#15803D',
    strokeColor: '#F5C400',
    fillOpacity: 0.42,
    strokeWeight: 1.6,
    localCorners: rect(72, 138.5, 58, 3.2),
  },
];

/**
 * Garis sumbu elemen linear (14 Tiang Bendera LED, 2 Jalur Koridor 7 Gerbang, Koridor 6m UMKM)
 */
export const MASTERPLAN_POLYLINES: MapZonePolylineDef[] = [
  {
    id: 'line-flags',
    label: 'Barisan 14 Tiang Bendera LED',
    editableId: 'tiang_bendera',
    strokeColor: '#C81E1E',
    strokeWeight: 4,
    localPoints: [
      [35, -8.35],
      [35, 42.35],
    ],
  },
  {
    id: 'line-koridor-w',
    label: 'Koridor 7 Gerbang — Jalur Kiri',
    editableId: 'koridor_7_kiri',
    strokeColor: '#26A6E8',
    strokeWeight: 4,
    localPoints: [
      [-28, 68],
      [-28, 44],
    ],
  },
  {
    id: 'line-koridor-e',
    label: 'Koridor 7 Gerbang — Jalur Kanan',
    editableId: 'koridor_7_kanan',
    strokeColor: '#26A6E8',
    strokeWeight: 4,
    localPoints: [
      [28, 68],
      [28, 44],
    ],
  },
  {
    id: 'line-umkm-axis',
    label: 'Koridor Pejalan Kaki UMKM 6m + Festoon',
    editableId: 'bazar_umkm',
    strokeColor: '#F5C400',
    strokeWeight: 3,
    localPoints: [
      [38, 134],
      [102, 134],
    ],
  },
];

export const MASTERPLAN_MAP_MARKERS: MapMarkerDef[] = EDITABLE_ELEMENTS.map((el) => ({
  id: `m-${el.id}`,
  editableId: el.id,
  presetId: el.presetId,
  code: el.code,
  title: el.title,
  zone: el.zone,
  dimensions: el.dimensions,
  color: el.color,
  localXZ: el.baseXZ,
  zoomLevel: el.zoomLevel,
}));

export function getPresetMapTarget(
  presetId: CameraPresetId,
  offsets: ElementOffsetMap = {},
): {
  localXZ: [number, number];
  zoom: number;
  tilt: number;
} {
  if (presetId === 'master') {
    // Pusat pandangan mencakup keseluruhan kawasan terkalibrasi (Masjid Agung -> Lapangan Utama -> Bazar UMKM)
    return { localXZ: [-168, 132], zoom: 16.4, tilt: 52 };
  }
  if (presetId === 'koridor_7') {
    const leftMeta = EDITABLE_ELEMENTS_BY_ID.koridor_7_kiri;
    const rightMeta = EDITABLE_ELEMENTS_BY_ID.koridor_7_kanan;
    const leftXZ = transformLocalXZWithOffset(leftMeta.baseXZ, 'koridor_7_kiri', offsets);
    const rightXZ = transformLocalXZWithOffset(rightMeta.baseXZ, 'koridor_7_kanan', offsets);
    return {
      localXZ: [(leftXZ[0] + rightXZ[0]) * 0.5, (leftXZ[1] + rightXZ[1]) * 0.5],
      zoom: 18.8,
      tilt: 58,
    };
  }
  const presetToEditable: Partial<Record<CameraPresetId, EditableElementId>> = {
    astaka: 'astaka',
    main_gate: 'main_gate',
    fotobooth: 'fotobooth',
    tiang_bendera: 'tiang_bendera',
    booth_kabkota: 'paviliun_kabkota',
    bazar_umkm: 'bazar_umkm',
    simpul_cahaya: 'simpul_cahaya',
  };
  const edId = presetToEditable[presetId];
  if (edId) {
    const meta = EDITABLE_ELEMENTS_BY_ID[edId];
    const shifted = transformLocalXZWithOffset(meta.baseXZ, edId, offsets);
    return { localXZ: shifted, zoom: meta.zoomLevel, tilt: 58 };
  }
  return { localXZ: [-168, 132], zoom: 16.4, tilt: 52 };
}

export function countModifiedChanges(
  offsets: ElementOffsetMap,
  deletedElements: EditableElementId[],
): number {
  const touched = new Set<EditableElementId>(deletedElements);
  for (const key of Object.keys(offsets) as EditableElementId[]) {
    const o = offsets[key];
    if (!o) continue;
    if (
      Math.abs(o.dx) > 0.05 ||
      Math.abs(o.dz) > 0.05 ||
      Math.abs(o.rotDeg) > 0.1 ||
      (o.note && o.note.trim().length > 0)
    ) {
      touched.add(key);
    }
  }
  return touched.size;
}

/**
 * Menghasilkan teks laporan koreksi posisi & penghapusan elemen yang siap ditempel ke chat.
 */
export function formatCorrectionReport(params: {
  transform: SiteGeoTransform;
  offsets: ElementOffsetMap;
  deletedElements: EditableElementId[];
  generalNote?: string;
}): string {
  const { transform, offsets, deletedElements, generalNote } = params;
  const deletedSet = new Set(deletedElements);

  const lines: string[] = [
    'LAPORAN KOREKSI POSISI & ELEMEN MASTERPLAN 3D MTQ KE-45 RIAU 2027',
    `Jangkar Masjid Agung: ${transform.anchor.lat.toFixed(6)}, ${transform.anchor.lng.toFixed(6)}`,
    `Azimuth Sumbu Kawasan: ${transform.azimuthDeg}° (default ${DEFAULT_SITE_AZIMUTH_DEG}°)`,
    '',
  ];

  const changedItems: string[] = [];
  for (const el of EDITABLE_ELEMENTS) {
    if (deletedSet.has(el.id)) continue;
    const off = offsets[el.id];
    if (!off) continue;
    const hasShift =
      Math.abs(off.dx) > 0.05 ||
      Math.abs(off.dz) > 0.05 ||
      Math.abs(off.rotDeg) > 0.1 ||
      Boolean(off.note?.trim());
    if (!hasShift) continue;

    const total = getTotalElementOffset(el.id, offsets);
    const newXZ: [number, number] = [el.baseXZ[0] + total.dx, el.baseXZ[1] + total.dz];
    const newLatLng = localXZToLatLng(newXZ[0], newXZ[1], transform);
    const dxStr = `${total.dx >= 0 ? '+' : ''}${total.dx.toFixed(1)}m`;
    const dzStr = `${total.dz >= 0 ? '+' : ''}${total.dz.toFixed(1)}m`;
    const rotStr = `${total.rotDeg >= 0 ? '+' : ''}${Math.round(total.rotDeg)}°`;
    const notePart = off.note?.trim() ? ` | Catatan: "${off.note.trim()}"` : '';

    changedItems.push(
      `- [${el.code}] ${el.title} (id: ${el.id}): Total ΔX=${dxStr}, ΔZ=${dzStr}, Rotasi=${rotStr} -> Target (${newLatLng.lat.toFixed(6)}, ${newLatLng.lng.toFixed(6)})${notePart}`,
    );
  }

  if (changedItems.length > 0) {
    lines.push('Koreksi Posisi Elemen:');
    lines.push(...changedItems);
  }

  if (deletedElements.length > 0) {
    if (changedItems.length > 0) lines.push('');
    lines.push('Elemen Dihapus:');
    for (const delId of deletedElements) {
      const el = EDITABLE_ELEMENTS_BY_ID[delId];
      if (!el) continue;
      lines.push(`- [${el.code}] ${el.title} (id: ${el.id})`);
    }
  }

  if (changedItems.length === 0 && deletedElements.length === 0) {
    lines.push('Koreksi Elemen: (Belum ada perubahan tambahan di atas posisi permanen saat ini)');
  }

  if (generalNote && generalNote.trim().length > 0) {
    lines.push('', `Catatan Tambahan: ${generalNote.trim()}`);
  }

  lines.push('', 'Mohon permanenkan perubahan posisi dan/atau penghapusan elemen di atas.');
  return lines.join('\n');
}
