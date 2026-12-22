export type LightingMode = 'senja' | 'siang' | 'malam';

export type CameraPresetId =
  | 'master'
  | 'astaka'
  | 'main_gate'
  | 'koridor_7'
  | 'fotobooth'
  | 'tiang_bendera'
  | 'booth_kabkota'
  | 'bazar_umkm'
  | 'simpul_cahaya';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  zone: string;
  title: string;
  subtitle: string;
  position: [number, number, number];
  target: [number, number, number];
  specs: Array<{ label: string; value: string }>;
  highlights: string[];
}

export interface ZoneLabelConfig {
  id: string;
  title: string;
  zoneCode: string;
  position: [number, number, number];
  presetId: CameraPresetId;
  editableId?:
    | 'masjid_agung'
    | 'paviliun_kabkota'
    | 'astaka'
    | 'tiang_bendera'
    | 'koridor_7_kiri'
    | 'koridor_7_kanan'
    | 'fotobooth'
    | 'main_gate'
    | 'simpul_cahaya'
    | 'bazar_umkm';
}

/**
 * Palet Warna Wajib MTQ ke-45 Provinsi Riau 2027 ("Cahaya Seribu Suluk"):
 * - 60% Dominan: Biru Royal (#0D5EA6) & Biru Muda Luminous (#26A6E8)
 * - 20% Penyeimbang: Putih Bersih (#F8FAFC)
 * - 15% Aksen Kemegahan: Kuning Emas Melayu (#F5C400)
 * - 5% Aksen Tegas & Sekunder: Merah Pucuk Rebung (#C81E1E) & Hijau Melayu (#15803D)
 */
export const PALETTE = {
  royalBlue: 0x0d5ea6,
  royalBlueHex: '#0D5EA6',
  luminousBlue: 0x26a6e8,
  luminousBlueHex: '#26A6E8',
  deepNavy: 0x07264a,
  cleanWhite: 0xf8fafc,
  cleanWhiteHex: '#F8FAFC',
  malayGold: 0xf5c400,
  malayGoldHex: '#F5C400',
  warmGoldLed: 0xffd54f,
  malayRed: 0xc81e1e,
  malayRedHex: '#C81E1E',
  malayGreen: 0x15803d,
  malayGreenHex: '#15803D',
  domeGreen: 0x16794b,
  silverDome: 0xdbe5ef,
  asphalt: 0x27303d,
  pavingLight: 0xd7dde5,
  pavingDark: 0x9aa6b5,
  grassField: 0x2e6d3e,
  grassOuter: 0x234f31,
} as const;

export const KAB_KOTA_RIAU: Array<{ name: string; short: string; accent: string }> = [
  { name: 'Kab. Rokan Hulu', short: 'Rokan Hulu', accent: '#0D5EA6' },
  { name: 'Kota Pekanbaru', short: 'Pekanbaru', accent: '#26A6E8' },
  { name: 'Kota Dumai', short: 'Dumai', accent: '#15803D' },
  { name: 'Kab. Kampar', short: 'Kampar', accent: '#F5C400' },
  { name: 'Kab. Siak', short: 'Siak', accent: '#C81E1E' },
  { name: 'Kab. Bengkalis', short: 'Bengkalis', accent: '#0D5EA6' },
  { name: 'Kab. Rokan Hilir', short: 'Rokan Hilir', accent: '#26A6E8' },
  { name: 'Kab. Pelalawan', short: 'Pelalawan', accent: '#15803D' },
  { name: 'Kab. Indragiri Hulu', short: 'Inhu', accent: '#F5C400' },
  { name: 'Kab. Indragiri Hilir', short: 'Inhil', accent: '#C81E1E' },
  { name: 'Kab. Kuantan Singingi', short: 'Kuansing', accent: '#0D5EA6' },
  { name: 'Kab. Kepulauan Meranti', short: 'Meranti', accent: '#26A6E8' },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'master',
    label: 'Master',
    shortLabel: 'Master',
    zone: 'Master Kawasan',
    title: 'Master Kawasan MTQ ke-45 Provinsi Riau 2027',
    subtitle: 'Kawasan Terpadu Islamic Center Kabupaten Rokan Hulu — Tema Cahaya Seribu Suluk',
    position: [-330, 150, 410],
    target: [-168, 4, 150],
    specs: [
      { label: 'Skala 3D', value: '1 unit = 1 meter' },
      { label: 'Zona Utama', value: '4 Zona (A, B, C, D)' },
      { label: 'Dominasi Warna', value: '60% Biru · 20% Putih · 15% Emas · 5% Aksen' },
      { label: 'Sumbu Utama', value: 'Bundaran → Main Gate → Astaka → Masjid Agung' },
    ],
    highlights: [
      'Integrasi visual Astaka Utama langsung berlatar Masjid Agung Islamic Center Rohul',
      'Sirkulasi terarah dari Simpul Cahaya Al-Qur’an menuju Plaza, Koridor 7 Gerbang, dan Bazar UMKM',
      '5 Totem Wayfinding LED tersebar di seluruh simpul persimpangan zona',
    ],
  },
  {
    id: 'astaka',
    label: 'Astaka & LED Wings',
    shortLabel: 'Astaka',
    zone: 'Zona A · Arena Utama',
    title: 'Astaka Utama, Stage Deck 2 Layer & LED Wings',
    subtitle: 'Refurbish Astaka Eksisting berlatar Masjid Agung Islamic Center Rohul',
    position: [-190, 20, 202],
    target: [-170, 6.5, 154],
    specs: [
      { label: 'Stage Apron (L1)', value: '48,0 × 12,0 m (Elevasi +0,65 m)' },
      { label: 'Stage Upper (L2)', value: '28,0 × 8,0 m (Elevasi +1,25 m)' },
      { label: 'Tenda VVIP / Backstage', value: '45 × 10 m / 10 × 30 m (Roders)' },
      { label: 'Ikon Panggung', value: 'Miniatur Tugu Ratib Togak (5 Bilah Akrilik)' },
    ],
    highlights: [
      'Mempertahankan 1 kubah silver pusat + 4 menara eksisting dengan balutan Biru Royal & Emas Melayu',
      'LED Wings lebar kiri-kanan berbingkai sirip lengkung Islami berlapis & truss moving-head',
      'Rigging PA Line-Array tersembunyi rapi di balik struktur wings serta FOH di sumbu tengah',
    ],
  },
  {
    id: 'main_gate',
    label: 'Main Gate',
    shortLabel: 'Main Gate',
    zone: 'Zona A · Gerbang Utama',
    title: 'Main Gate MTQ ke-45 Provinsi Riau',
    subtitle: 'Cladding Rangka Besi 3 Pilar (2 Bentang Portal) & 2 Kubah Putih Eksisting',
    position: [-274, 10, 329],
    target: [-263, 4.8, 304],
    specs: [
      { label: 'Dimensi Total', value: '±16,8 × 8,5 m' },
      { label: 'Clearance Portal', value: '≥ 5,2 m (2 Bentang Akses)' },
      { label: 'Struktur Eksisting', value: '3 Pilar Besi + 2 Kubah Putih Dipertahankan' },
      { label: 'Ornamen & Fasia', value: 'Selembayung, Suluo Kekaik & LED Fasia Utama' },
    ],
    highlights: [
      'Membungkus rangka eksisting 3 pilar tanpa membongkar 2 kubah putih menara kiri-kanan',
      'Teks fasia luminous "MTQ KE-45 TINGKAT PROVINSI RIAU TAHUN 2027"',
      'Aksen garis Biru Muda Luminous dan warm-gold LED yang megah di jam senja maupun malam',
    ],
  },
  {
    id: 'koridor_7',
    label: 'Koridor 7 Gerbang',
    shortLabel: '7 Gerbang',
    zone: 'Zona A · Filosofi Benteng 7 Lapis',
    title: 'Koridor 7 Gerbang (Filosofi Benteng 7 Lapis)',
    subtitle: '2 Jalur Kiri & Kanan Tribun dengan Lengkungan Modern Mengalir',
    position: [-264, 9.5, 274],
    target: [-231, 2.4, 248],
    specs: [
      { label: 'Konfigurasi', value: '2 Jalur × 7 Portal (Total 14 Gerbang)' },
      { label: 'Ukuran Portal', value: 'Lebar 5,5 m × Tinggi 3,5 m (Skala Event)' },
      { label: 'Jarak Antar Portal', value: '4,0 m per Bentang' },
      { label: 'Lantai & Kaki', value: 'Paving Natural (Tanpa Karpet Merah) + Ballast Planter' },
    ],
    highlights: [
      'Geometri fluid rounded curves berpadu strip neon-LED biru muda dan warm-gold',
      'Ballast planter box tanaman hias di kedua kaki gerbang sebagai pemberat aman dan estetis',
      'Lampu festoon gantung hangat di atas koridor dengan lantai paving natural',
    ],
  },
  {
    id: 'fotobooth',
    label: 'Fotobooth',
    shortLabel: 'Fotobooth',
    zone: 'Zona A · Plaza Depan Tribun',
    title: 'Fotobooth Tematik Cahaya Seribu Suluk',
    subtitle: 'Instalasi Ikonik di Plaza Paving Kotak-Kotak Depan Bangunan Tribun',
    position: [-226, 5.4, 286],
    target: [-218, 2.4, 271],
    specs: [
      { label: 'Dimensi Struktur', value: '8,2 × 4,5 m' },
      { label: 'Elevasi Podium', value: '+0,35 m Berbingkai LED Warm-Gold' },
      { label: 'Lokasi', value: 'Sumbu Plaza Paving Kotak-Kotak Depan Tribun' },
      { label: 'Visual Backdrop', value: 'Panel Suluo Kekaik & Tipografi Timbul Bercahaya' },
    ],
    highlights: [
      'Menghadap langsung ke pengunjung yang baru memasuki Main Gate',
      'Latar bertingkat dengan lengkungan Islami biru-emas dan pencahayaan foto merata',
      'Berdiri di atas plaza paving kotak-kotak dengan latar Bangunan Tribun beratap biru',
    ],
  },
  {
    id: 'tiang_bendera',
    label: '14 Tiang Bendera',
    shortLabel: '14 Bendera',
    zone: 'Zona A · Sisi Timur Lapangan',
    title: 'Barisan 14 Tiang Bendera LED',
    subtitle: '2 Tiang Utama (Merah Putih & MTQ) + 12 Tiang Kabupaten/Kota se-Riau',
    position: [-216, 13, 198],
    target: [-248, 6.2, 185],
    specs: [
      { label: 'Tiang Utama (2 Unit)', value: 'Tinggi 12,0 m (Merah Putih & MTQ)' },
      { label: 'Tiang Kab/Kota (12 Unit)', value: 'Tinggi 8,5 m ber-LED Strip Biru-Emas' },
      { label: 'Tata Letak', value: 'Linear Sisi Timur Lapangan Utama' },
      { label: 'Animasi', value: 'Simulasi Berkibar Real-Time & Uplight Base' },
    ],
    highlights: [
      '2 tiang 12 meter di tengah menandai poros kehormatan Sang Saka Merah Putih & Panji MTQ',
      '12 tiang 8,5 meter mengapit simetris dengan strip LED vertikal biru muda & emas',
      'Umpak putih beraksen emas Melayu sejajar rapi sepanjang tepi timur lapangan',
    ],
  },
  {
    id: 'booth_kabkota',
    label: 'Booth 12 Kab/Kota',
    shortLabel: '12 Kab/Kota',
    zone: 'Zona B · Pelataran Masjid Agung',
    title: 'Masjid Agung & 12 Paviliun Modular Kab/Kota',
    subtitle: '2 Baris Paviliun Saling Berhadapan di Pelataran Masjid Agung Islamic Center Rohul',
    position: [-242, 24, 224],
    target: [-284, 5, 172],
    specs: [
      { label: 'Masjid Agung', value: 'Menara Pusat 58 m + 4 Menara & 5 Kubah Hijau' },
      { label: 'Jumlah Paviliun', value: '12 Unit Modular (2 Baris × 6 Unit)' },
      { label: 'Dimensi Paviliun', value: '5,0 × 5,0 m, Tinggi 5,2 m' },
      { label: 'Atap & Ornamen', value: 'Selembayung Emas & Fasia LED Daerah' },
    ],
    highlights: [
      'Model megah Masjid Agung Islamic Center Rohul dengan 1 kubah hijau utama dan menara 58 m',
      '12 Paviliun Kabupaten/Kota se-Riau berjejer rapi 2 baris saling berhadapan di pelataran',
      'Setiap paviliun dilengkapi papan identitas daerah, panel Suluo Kekaik, dan pencahayaan pameran',
    ],
  },
  {
    id: 'bazar_umkm',
    label: 'Bazar UMKM',
    shortLabel: 'Bazar UMKM',
    zone: 'Zona C · Jl. Komp. Perkantoran Pemda',
    title: 'Gate UMKM & 24 Tenda Bazar Sarnavil',
    subtitle: 'Koridor Kuliner & Kerajinan Melayu di Jl. Komp. Perkantoran Pemda Rohul',
    position: [16, 14, 136],
    target: [48, 3.2, 105],
    specs: [
      { label: 'Gate UMKM', value: '9,6 × 6,0 m (Aksen Biru, Emas & Hijau)' },
      { label: 'Tenda Sarnavil', value: '24 Unit × (3,0 × 3,0 m) — 12 per Sisi' },
      { label: 'Koridor Pejalan', value: 'Lebar 6,0 m Berpenerangan Festoon' },
      { label: 'Lanskap', value: 'Deretan Pohon Rindang Kiri-Kanan Jalan' },
    ],
    highlights: [
      'Akses langsung dari Bundaran Utama melewati Gate UMKM berukuran 9,6 × 6,0 m',
      '24 tenda kerucut Sarnavil putih-biru tersusun simetris 12 unit per sisi jalan',
      'Atmosfer hangat dengan untaian lampu festoon melintang koridor 6 m dan pohon peneduh',
    ],
  },
  {
    id: 'simpul_cahaya',
    label: 'Simpul Cahaya',
    shortLabel: 'Simpul Cahaya',
    zone: 'Zona D · Bundaran Utama',
    title: 'Air Mancur "Simpul Cahaya Al-Qur’an"',
    subtitle: 'Landmark Bundaran Utama & 5 Totem Signage Wayfinding LED',
    position: [-228, 12, 305],
    target: [-250, 4.5, 280],
    specs: [
      { label: 'Kolam Bundaran', value: 'Diameter 22,0 m Berbingkai LED Biru-Emas' },
      { label: 'Patung Simpul', value: 'Simpul Emas Melayu Berputar Halus' },
      { label: 'Puncak Landmark', value: 'Ikon Mushaf Al-Qur’an Bercahaya di atas Rehal' },
      { label: 'Totem Signage', value: '5 Unit Wayfinding LED (Tinggi 4,5 m)' },
    ],
    highlights: [
      'Menjadi penanda kedatangan utama di bundaran persimpangan menuju Main Gate & Bazar UMKM',
      'Patung simpul emas berputar pelan di atas semburan air mancur bercahaya cyan-gold',
      'Ikon Mushaf Al-Qur’an bercahaya menyimbolkan tema "Cahaya Seribu Suluk" Rokan Hulu',
    ],
  },
];

export const ZONE_LABELS: ZoneLabelConfig[] = [
  {
    id: 'lbl-masjid',
    title: 'Masjid Agung Islamic Center',
    zoneCode: 'Zona B',
    position: [-14, 36, -116],
    presetId: 'booth_kabkota',
    editableId: 'masjid_agung',
  },
  {
    id: 'lbl-booth',
    title: '12 Paviliun Kab/Kota',
    zoneCode: 'Zona B',
    position: [-284, 10, 172],
    presetId: 'booth_kabkota',
    editableId: 'paviliun_kabkota',
  },
  {
    id: 'lbl-astaka',
    title: 'Astaka Utama & LED Wings',
    zoneCode: 'Zona A',
    position: [-170, 21, 154],
    presetId: 'astaka',
    editableId: 'astaka',
  },
  {
    id: 'lbl-bendera',
    title: '14 Tiang Bendera LED',
    zoneCode: 'Zona A',
    position: [-248, 15, 185],
    presetId: 'tiang_bendera',
    editableId: 'tiang_bendera',
  },
  {
    id: 'lbl-koridor-kiri',
    title: 'Koridor 7 Gerbang (Kiri)',
    zoneCode: 'Zona A',
    position: [-259, 7.5, 232],
    presetId: 'koridor_7',
    editableId: 'koridor_7_kiri',
  },
  {
    id: 'lbl-koridor-kanan',
    title: 'Koridor 7 Gerbang (Kanan)',
    zoneCode: 'Zona A',
    position: [-202, 7.5, 268],
    presetId: 'koridor_7',
    editableId: 'koridor_7_kanan',
  },
  {
    id: 'lbl-fotobooth',
    title: 'Fotobooth Tematik',
    zoneCode: 'Zona A',
    position: [-218, 7.5, 272],
    presetId: 'fotobooth',
    editableId: 'fotobooth',
  },
  {
    id: 'lbl-maingate',
    title: 'Main Gate MTQ 45',
    zoneCode: 'Zona A',
    position: [-263, 12.5, 304],
    presetId: 'main_gate',
    editableId: 'main_gate',
  },
  {
    id: 'lbl-simpul',
    title: 'Simpul Cahaya Al-Qur’an',
    zoneCode: 'Zona D',
    position: [-250, 14, 280],
    presetId: 'simpul_cahaya',
    editableId: 'simpul_cahaya',
  },
  {
    id: 'lbl-umkm',
    title: 'Bazar UMKM (24 Sarnavil)',
    zoneCode: 'Zona C',
    position: [48, 10, 105],
    presetId: 'bazar_umkm',
    editableId: 'bazar_umkm',
  },
];

export const LIGHTING_LABELS: Record<LightingMode, { label: string; desc: string }> = {
  senja: { label: 'Senja', desc: 'Blue Hour (Default)' },
  siang: { label: 'Siang', desc: 'Cerah Tropis' },
  malam: { label: 'Malam Gala', desc: 'Tata Cahaya Puncak' },
};
