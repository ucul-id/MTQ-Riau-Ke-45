import { EditableElementId } from '../utils/georeference';

export interface ElementSpecRow {
  label: string;
  value: string;
}

export interface ElementDetailInfo {
  id: EditableElementId;
  subtitle: string;
  description: string;
  /** Foto visualisasi arsitektur (hasil render) bila tersedia; bila kosong, gunakan snapshot 3D live */
  conceptPhotoUrl?: string;
  conceptPhotoCaption: string;
  /** Daftar galeri foto konsep permanen (opsional, untuk lebih dari 1 foto per elemen) */
  conceptPhotos?: Array<{ src: string; caption: string }>;
  /** Zona builder asal untuk merender model 3D terisolasi */
  builderZone: 'A' | 'B' | 'C' | 'D';
  /** Sudut pandang kamera ideal di studio 3D (azimuth & elevasi dalam derajat) */
  previewAngle: { azimuthDeg: number; elevationDeg: number; distanceMultiplier: number };
  specs: ElementSpecRow[];
  highlights: string[];
  materials: string[];
}

export const GENERATED_CONCEPT_PHOTOS = {} as const;

export const ELEMENT_DETAILS: Record<EditableElementId, ElementDetailInfo> = {
  masjid_agung: {
    id: 'masjid_agung',
    subtitle: 'Ikon Utama & Latar Belakang Sakral Kawasan MTQ ke-45 Provinsi Riau',
    description:
      'Masjid Agung Madani Islamic Center (MAMIC) Kabupaten Rokan Hulu menjadi jangkar orientasi sekaligus latar belakang megah seluruh rangkaian Opening dan Closing Ceremony MTQ ke-45. Siluet kubah hijau zamrud dan menara pusat setinggi 58 meter disorot tata cahaya warm-gold dan biru muda pada jam senja hingga malam gala.',
    conceptPhotoCaption: 'Preview desain 3D Masjid Agung Islamic Center Rohul & pelataran paviliun',
    builderZone: 'B',
    previewAngle: { azimuthDeg: 38, elevationDeg: 26, distanceMultiplier: 1.55 },
    specs: [
      { label: 'Tapak Bangunan', value: '64,0 × 64,0 m' },
      { label: 'Menara Pusat', value: 'Tinggi 58,0 m (+ 4 Menara Sudut)' },
      { label: 'Komposisi Kubah', value: '1 Kubah Hijau Utama + 4 Kubah Sudut' },
      { label: 'Fungsi Kawasan', value: 'Jangkar Orientasi & Pelataran Utama Zona B' },
    ],
    highlights: [
      'Menjadi jangkar koordinat geografis utama (0,895891°, 100,308449°) bagi seluruh masterplan 3D',
      'Kubah hijau metalik berpadu pencahayaan uplight biru muda dan warm-gold di galeri menara',
      'Pelataran luas menghubungkan area ibadah langsung dengan kawasan pameran 12 Kabupaten/Kota',
    ],
    materials: ['Beton Arsitektural Putih', 'Kubah Enamel Hijau Zamrud', 'Ornamen Emas Melayu', 'Uplight LED Warm-Gold'],
  },
  paviliun_kabkota: {
    id: 'paviliun_kabkota',
    subtitle: '12 Anjungan Pameran Budaya & Kaligrafi Kabupaten/Kota se-Provinsi Riau',
    description:
      'Dua belas unit paviliun modular berukuran 5 × 5 meter tertata simetris dalam dua baris saling berhadapan di pelataran kawasan. Setiap paviliun membawa identitas 12 Kabupaten/Kota se-Riau dengan mahkota atap Selembayung emas, panel ornamen Suluo Kekaik, dan papan identitas bercahaya.',
    conceptPhotoCaption: 'Preview desain 3D 12 Paviliun Modular Daerah Kab/Kota beraksen Biru Royal & Selembayung Emas',
    builderZone: 'B',
    previewAngle: { azimuthDeg: 42, elevationDeg: 28, distanceMultiplier: 1.45 },
    specs: [
      { label: 'Jumlah Unit', value: '12 Paviliun (2 Baris × 6 Unit)' },
      { label: 'Dimensi Per Unit', value: '5,0 × 5,0 m · Tinggi 5,2 m' },
      { label: 'Konfigurasi Koridor', value: '2 Baris Saling Berhadapan' },
      { label: 'Peserta', value: 'Seluruh 12 Kabupaten/Kota Provinsi Riau' },
    ],
    highlights: [
      'Struktur rangka modular cepat pasang dengan estetika rumah Melayu modern berwarna Biru Royal dan Putih',
      'Mahkota Selembayung emas pada puncak setiap paviliun memperkuat identitas budaya Melayu Riau',
      'Dilengkapi pencahayaan pameran interior hangat serta fasia identitas masing-masing daerah',
    ],
    materials: ['Rangka Modular Aluminium', 'Panel Suluo Kekaik', 'Ornamen Selembayung Emas', 'Lampu Sorot Pameran'],
  },
  astaka: {
    id: 'astaka',
    subtitle: 'Panggung Utama Tilawah, Stage Deck 2 Layer, LED Wings & Miniatur Tugu Ratib Togak',
    description:
      'Refurbish Astaka Utama eksisting mempertahankan satu kubah perak sentral beserta empat menara sudutnya, lalu dibingkai dua sayap LED lebar dengan sirip lengkung Islami berlapis. Di bagian depan Stage Upper berdiri Miniatur Tugu Ratib Togak dengan lima bilah akrilik transparan bercahaya dan rantai bola emas sebagai pusat perhatian panggung.',
    conceptPhotoCaption: 'Preview desain 3D panggung Astaka Utama, LED Wings berlapis & Miniatur Tugu Ratib Togak',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 28, elevationDeg: 22, distanceMultiplier: 1.4 },
    specs: [
      { label: 'Stage Apron (L1)', value: '48,0 × 12,0 m (Elevasi +0,65 m)' },
      { label: 'Stage Upper (L2)', value: '28,0 × 8,0 m (Elevasi +1,25 m)' },
      { label: 'LED Wings', value: '2 × (13,4 × 6,7 m) + 5 Sirip Lengkung' },
      { label: 'Ikon Panggung', value: 'Miniatur Tugu Ratib Togak (5 Bilah Akrilik)' },
    ],
    highlights: [
      'Mempertahankan 1 kubah silver eksisting dan 4 menara sudut dengan balutan warna Biru Royal, Putih & Emas',
      'Tangga panggung dua lapis dilengkapi strip LED warm-gold pada setiap anak tangga',
      'Rigging PA Line-Array tersembunyi rapi di belakang sayap LED dengan truss moving-head di atas panggung',
    ],
    materials: ['Kubah Perak Eksisting', 'ACP Biru Royal Gloss', 'Akrilik Transparan LED', 'Truss Rigging & Moving Head'],
  },
  tenda_vvip: {
    id: 'tenda_vvip',
    subtitle: 'Tribun Kehormatan Tamu VVIP, Kepala Daerah & Dewan Hakim',
    description:
      'Tenda Roders bentang bebas berukuran 45 × 10 meter yang menghadap langsung ke panggung Astaka Utama. Interior dilengkapi empat baris podium duduk bertingkat berlapis Biru Royal, plafon kain putih bersih dengan jalur lampu LED warm-gold, serta lis luar Biru Royal dan Kuning Emas Melayu.',
    conceptPhotoUrl: '/assets/aistudio/Gemini_Generated_Image_766bc0c1cbd50901_89715dcd.jpeg',
    conceptPhotoCaption: 'Tampak perspektif 3/4 Tenda Roders VVIP saat senja — MTQ ke-45 Provinsi Riau 2027',
    conceptPhotos: [
      {
        src: '/assets/aistudio/Gemini_Generated_Image_766bc0c1cbd50901_89715dcd.jpeg',
        caption: 'Tampak perspektif 3/4 Tenda Roders VVIP saat senja — MTQ ke-45 Provinsi Riau 2027',
      },
      {
        src: '/assets/aistudio/Gemini_Generated_Image_785c8e168de58f94_c3197852.jpeg',
        caption: 'Tampak depan simetris Tenda Roders VVIP dengan lampu gantung hangat',
      },
      {
        src: '/assets/aistudio/Gemini_Generated_Image_808df49e01e52cee_0aeeb928.jpeg',
        caption: 'Tampak atas Tenda Roders VVIP dengan latar Masjid Agung Islamic Center Rohul',
      },
      {
        src: '/assets/aistudio/Gemini_Generated_Image_6b08ad8ae6ac43f5_855a1246.png',
        caption: 'Tampilan objek terisolasi (cutout) Tenda Roders VVIP',
      },
    ],
    builderZone: 'A',
    previewAngle: { azimuthDeg: 34, elevationDeg: 24, distanceMultiplier: 1.38 },
    specs: [
      { label: 'Dimensi Tenda', value: '45,0 × 10,0 m' },
      { label: 'Tinggi Eave / Bubungan', value: '4,2 m / 6,1 m' },
      { label: 'Tata Duduk', value: '4 Tingkat Podium VVIP Berhadapan Panggung' },
      { label: 'Sistem Struktur', value: 'Clear-Span Aluminium Roders (Kolom tiap 5 m)' },
    ],
    highlights: [
      'Pandangan bebas kolom langsung menuju panggung Astaka Utama dan kedua sayap LED',
      'Lis fasia Biru Royal berpadu garis Kuning Emas Melayu menjaga keselarasan visual kawasan',
      'Pencahayaan plafon warm-gold menciptakan suasana resepsi resmi yang hangat di malam gala',
    ],
    materials: ['Membran PVC Putih', 'Rangka Aluminium Roders', 'Karpet & Podium Biru Royal', 'Strip LED Warm-Gold'],
  },
  tenda_backstage_10x10: {
    id: 'tenda_backstage_10x10',
    subtitle: 'Ruang Persiapan Qori/Qoriah, Pengisi Acara & Kru Produksi Panggung',
    description:
      'Tenda Roders tertutup berukuran 10 × 10 meter yang ditempatkan strategis di dekat akses belakang panggung Astaka. Dilengkapi dinding tirai kain putih tiga sisi, penutup gable rapi, dan penerangan interior warm-gold untuk kenyamanan ruang tunggu serta persiapan teknis acara.',
    conceptPhotoCaption: 'Preview desain 3D Tenda Roders Backstage 10 × 10 m tertutup dengan akses langsung menuju panggung',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 40, elevationDeg: 26, distanceMultiplier: 1.55 },
    specs: [
      { label: 'Dimensi Tenda', value: '10,0 × 10,0 m' },
      { label: 'Tinggi Eave / Bubungan', value: '3,6 m / 5,2 m' },
      { label: 'Penutup Sisi', value: 'Tirai Kain Putih 3 Sisi + Panel Gable' },
      { label: 'Fungsi', value: 'Holding Room, Wardrobe & Akses Kru Panggung' },
    ],
    highlights: [
      'Ukuran ringkas 10 × 10 m memudahkan penempatan presisi di sisi persiapan Astaka',
      'Dinding tirai penuh menjaga privasi pengisi acara dan keamanan perlengkapan teknis',
      'Keseragaman fasia biru-emas menjaga kerapian estetika area belakang panggung',
    ],
    materials: ['Membran PVC Putih', 'Tirai Dinding Tertutup', 'Rangka Roders Aluminium', 'Penerangan Plafon LED'],
  },
  foh_booth: {
    id: 'foh_booth',
    subtitle: 'Pos Kendali Utama Audio, Pencahayaan Moving-Head & Visual LED Panggung',
    description:
      'Booth Front of House (FOH) berukuran 6,8 × 5,6 meter dengan dek panggung terangkat agar operator audio, tata cahaya, dan multimedia LED memiliki garis pandang penuh ke seluruh Astaka Utama. Dilengkapi kanopi pelindung cuaca berbingkai emas serta meja konsol kendali di sisi depan.',
    conceptPhotoCaption: 'Preview desain 3D FOH Booth (Front of House) dengan konsol audio-visual & kanopi pelindung',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 35, elevationDeg: 25, distanceMultiplier: 1.65 },
    specs: [
      { label: 'Dimensi Kanopi', value: '6,8 × 5,6 m' },
      { label: 'Dek Operator', value: '6,4 × 5,2 m (Elevasi +1,3 m)' },
      { label: 'Tinggi Kanopi', value: '4,25 m' },
      { label: 'Perangkat Utama', value: 'Konsol FOH Audio, Lighting DMX & Video Wall' },
    ],
    highlights: [
      'Dek terangkat +1,3 m memberikan garis pandang bersih operator di atas kerumunan penonton',
      'Kanopi putih beraksen lis emas melindungi perangkat konsol dari hujan dan panas tropis',
      'Dapat digeser dan diputar mandiri agar akurat pada poros akustik lapangan',
    ],
    materials: ['Rangka Baja Gelap', 'Cladding Biru Royal', 'Kanopi Putih & Lis Emas', 'Konsol Kendali Bercahaya'],
  },
  tenda_roders_30x20: {
    id: 'tenda_roders_30x20',
    subtitle: 'Tenda Roders Bentang Besar 30 × 20 Meter untuk Undangan & Tamu Resmi',
    description:
      'Tenda Roders skala besar berukuran 30 × 20 meter dengan bentang bebas 20 meter tanpa kolom tengah. Dirancang dengan bubungan tinggi 8,2 meter, panel segitiga gable penuh di kedua ujung, tiga jalur pencahayaan plafon LED warm-gold, serta lantai karpet Biru Royal dengan jalur sirkulasi putih bersih di tengah.',
    conceptPhotoCaption: 'Preview desain 3D Tenda Roders bentang besar 30 × 20 m berkarpet Biru Royal & lampu plafon hangat',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 36, elevationDeg: 26, distanceMultiplier: 1.42 },
    specs: [
      { label: 'Dimensi Tenda', value: '30,0 × 20,0 m (Luas 600 m²)' },
      { label: 'Tinggi Eave / Bubungan', value: '4,6 m / 8,2 m' },
      { label: 'Tata Lantai', value: 'Karpet Biru Royal + Aisle Tengah 2,8 m' },
      { label: 'Pencahayaan', value: '3 Jalur Strip LED Warm-Gold Memanjang' },
    ],
    highlights: [
      'Kapasitas luas 600 m² tanpa kolom tengah untuk kenyamanan tamu undangan dan delegasi',
      'Panel gable tertutup dan lis biru-emas di keempat sisi menghadirkan tampilan seragam dari segala arah',
      'Jalur sirkulasi tengah 2,8 m memperlancar arus masuk-keluar tamu dan protokol',
    ],
    materials: ['Membran PVC Clear-Span 20 m', 'Struktur Aluminium Heavy-Duty', 'Karpet Biru Royal', 'LED Plafon Warm-Gold'],
  },
  tenda_roders_khalifa_40x20: {
    id: 'tenda_roders_khalifa_40x20',
    subtitle: 'Tenda Roders Khalifa Bentang Utama 40 × 20 Meter untuk Kafilah & Peserta',
    description:
      'Tenda Roders berkapasitas terbesar di Zona A dengan dimensi 40 × 20 meter (luas 800 m²). Dibangun dengan struktur clear-span bentang 20 meter, tinggi bubungan 8,2 meter, tiga deret pencahayaan plafon warm-gold sepanjang 37,5 meter, serta karpet Biru Royal dan koridor sirkulasi tengah yang lapang bagi seluruh kafilah.',
    conceptPhotoCaption: 'Preview desain 3D Tenda Roders Khalifa 40 × 20 m berkapasitas besar untuk kafilah & undangan',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 35, elevationDeg: 25, distanceMultiplier: 1.4 },
    specs: [
      { label: 'Dimensi Tenda', value: '40,0 × 20,0 m (Luas 800 m²)' },
      { label: 'Tinggi Eave / Bubungan', value: '4,6 m / 8,2 m' },
      { label: 'Tata Lantai', value: 'Karpet Biru Royal + Aisle Tengah 2,8 m' },
      { label: 'Pencahayaan', value: '3 Jalur LED Warm-Gold (37,5 m)' },
    ],
    highlights: [
      'Ruang lindung terluas (800 m²) bagi kafilah seluruh 12 Kabupaten/Kota Provinsi Riau',
      'Orientasi fleksibel dengan rotasi terkalibrasi +60° mengikuti geometri lapangan aktual',
      'Finishing fasia Biru Royal dan garis Kuning Emas Melayu di seluruh keliling atap',
    ],
    materials: ['Membran PVC Clear-Span 20 m', 'Rangka Aluminium Roders', 'Karpet Biru Royal', 'LED Plafon Warm-Gold'],
  },
  tiang_bendera: {
    id: 'tiang_bendera',
    subtitle: 'Barisan Kehormatan 14 Tiang Bendera Ber-LED Biru-Emas di Sisi Timur Lapangan',
    description:
      'Formasi linear 14 tiang bendera resmi yang terdiri dari 2 tiang utama setinggi 12 meter di tengah (Sang Saka Merah Putih dan Panji MTQ ke-45) diapit simetris oleh 12 tiang setinggi 8,5 meter untuk seluruh Kabupaten/Kota Provinsi Riau. Setiap tiang dilengkapi umpak bercincin LED emas dan strip LED vertikal biru-emas.',
    conceptPhotoCaption: 'Preview desain 3D barisan 14 Tiang Bendera LED dengan simulasi bendera berkibar',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 52, elevationDeg: 22, distanceMultiplier: 1.38 },
    specs: [
      { label: 'Tiang Utama (Tengah)', value: '2 Unit · Tinggi 12,0 m (Merah Putih & MTQ)' },
      { label: 'Tiang Daerah (Sayap)', value: '12 Unit · Tinggi 8,5 m (12 Kab/Kota Riau)' },
      { label: 'Bentang Barisan', value: '50,7 m (Jarak Antar Tiang 3,9 m)' },
      { label: 'Tata Cahaya', value: 'Strip LED Vertikal Biru-Emas + Uplight Base' },
    ],
    highlights: [
      'Hierarki tinggi 12 m di poros tengah menegaskan kehormatan bendera kebangsaan dan MTQ',
      'Strip LED vertikal biru muda dan emas menerangi setiap tiang secara dramatis di malam hari',
      'Umpak putih beraksen emas dan bola puncak metalik menjaga kerapian barisan kehormatan',
    ],
    materials: ['Tiang Stainless Metalik', 'Umpak Beton Putih & Biru Royal', 'Strip LED Vertikal', 'Kain Bendera Satin'],
  },
  koridor_7_kiri: {
    id: 'koridor_7_kiri',
    subtitle: 'Jalur Kiri 7 Portal Lengkung Filosofi Benteng Tujuh Lapis Rokan Hulu',
    description:
      'Jalur kiri koridor seremonial yang menerjemahkan filosofi historis Benteng Tujuh Lapis Rokan Hulu ke dalam tujuh portal lengkung modern mengalir (fluid rounded curves). Dibangun berselang-seling warna Biru Royal dan Putih Bersih dengan strip neon-LED, pot pemberat tanaman hias di kaki portal, lampu festoon gantung hangat, serta lantai paving natural tanpa karpet merah.',
    conceptPhotoCaption: 'Preview desain 3D Koridor 7 Gerbang (Filosofi Benteng 7 Lapis) dengan lampu festoon & planter box',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 32, elevationDeg: 20, distanceMultiplier: 1.38 },
    specs: [
      { label: 'Jumlah Portal', value: '7 Portal Lengkung Berurutan' },
      { label: 'Ukuran Per Portal', value: 'Lebar 5,5 m × Tinggi 3,5 m' },
      { label: 'Jarak & Panjang Jalur', value: 'Spasi 4,0 m · Panjang Total 24,0 m' },
      { label: 'Lantai & Kaki', value: 'Paving Natural (Tanpa Karpet Merah) + Planter Box' },
    ],
    highlights: [
      'Geometri lengkung modern mengalir dengan neon-LED biru muda dan warm-gold yang fotogenik',
      'Ballast planter box berisikan tanaman hijau di kedua kaki berfungsi sebagai pemberat sekaligus lanskap',
      'Untaian lampu festoon zig-zag menciptakan koridor penyambutan hangat dari plaza menuju lapangan',
    ],
    materials: ['Rangka ACP Lengkung Biru & Putih', 'Neon Flex LED Biru & Emas', 'Planter Box Pemberat', 'Lampu Festoon Hangat'],
  },
  koridor_7_kanan: {
    id: 'koridor_7_kanan',
    subtitle: 'Jalur Kanan 7 Portal Lengkung Filosofi Benteng Tujuh Lapis Rokan Hulu',
    description:
      'Jalur kanan koridor penyambutan yang melengkapi poros sirkulasi pengunjung dari plaza depan menuju lapangan utama. Tujuh gerbang lengkung modern berskala temporer event (5,5 × 3,5 m, jarak 4 m) berdiri di atas lantai paving natural tanpa karpet merah, diperkuat ballast planter box hijau dan untaian lampu festoon hangat.',
    conceptPhotoCaption: 'Preview desain 3D Koridor 7 Gerbang Jalur Kanan dengan pencahayaan neon-LED biru-emas',
    builderZone: 'A',
    previewAngle: { azimuthDeg: -32, elevationDeg: 20, distanceMultiplier: 1.38 },
    specs: [
      { label: 'Jumlah Portal', value: '7 Portal Lengkung Berurutan' },
      { label: 'Ukuran Per Portal', value: 'Lebar 5,5 m × Tinggi 3,5 m' },
      { label: 'Jarak & Panjang Jalur', value: 'Spasi 4,0 m · Panjang Total 24,0 m' },
      { label: 'Lantai & Kaki', value: 'Paving Natural (Tanpa Karpet Merah) + Planter Box' },
    ],
    highlights: [
      'Dapat diatur posisi dan sudutnya secara mandiri mengikuti alur jalan paving eksisting',
      'Kaki portal menggunakan planter box pemberat tanpa merusak perkerasan paving eksisting',
      'Kombinasi cahaya neon-LED dan lampu festoon memperkuat pengalaman kedatangan pengunjung',
    ],
    materials: ['Rangka ACP Lengkung Biru & Putih', 'Neon Flex LED Biru & Emas', 'Planter Box Pemberat', 'Lampu Festoon Hangat'],
  },
  fotobooth: {
    id: 'fotobooth',
    subtitle: 'Instalasi Foto Ikonik Tema "Cahaya Seribu Suluk" di Plaza Utama',
    description:
      'Struktur fotobooth tematik berukuran 8,2 × 4,5 meter berdiri di atas podium setinggi +0,35 meter berbingkai LED warm-gold. Menghadap langsung ke alur kedatangan pengunjung dari Main Gate dengan backdrop grafis Suluo Kekaik bercahaya, sayap samping putih ber-LED biru, mahkota Selembayung emas, dan dua bollard lentera di sudut depan.',
    conceptPhotoCaption: 'Preview desain 3D Fotobooth Tematik 8,2 × 4,5 m dengan podium +0,35 m & mahkota Selembayung',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 26, elevationDeg: 18, distanceMultiplier: 1.5 },
    specs: [
      { label: 'Dimensi Backdrop', value: '8,2 × 4,5 m' },
      { label: 'Podium Pengunjung', value: '8,8 × 3,2 m (Elevasi +0,35 m)' },
      { label: 'Mahkota & Ornamen', value: 'Selembayung Emas & Sayap LED Biru' },
      { label: 'Pencahayaan', value: 'Backlit Backdrop + LED Podium & 2 Lentera Sudut' },
    ],
    highlights: [
      'Menjadi titik dokumentasi utama pengunjung tepat setelah melewati Main Gate',
      'Podium +0,35 m berbingkai LED warm-gold memastikan komposisi foto kelompok yang rapi',
      'Grafis Suluo Kekaik dan tipografi tema Cahaya Seribu Suluk tampil tajam siang maupun malam',
    ],
    materials: ['Rangka Multiplex & ACP Biru Royal', 'Backdrop Backlit Vinyl', 'Ornamen Selembayung Emas', 'LED Warm-Gold & Biru'],
  },
  main_gate: {
    id: 'main_gate',
    subtitle: 'Gerbang Penyambutan Utama 3 Pilar (2 Bentang Portal) & 2 Kubah Putih Eksisting',
    description:
      'Main Gate setinggi ±8,5 meter dan lebar ±16,8 meter membungkus rangka besi eksisting tiga pilar menjadi dua bentang portal lebar ber-clearance ≥ 5,2 meter untuk kelancaran kendaraan protokol. Dua kubah putih eksisting pada menara kiri-kanan dipertahankan utuh, dipadukan fasia bercahaya bertuliskan "MTQ KE-45 TINGKAT PROVINSI RIAU TAHUN 2027" dan mahkota Selembayung emas di puncak tengah.',
    conceptPhotoCaption: 'Preview desain 3D Main Gate MTQ ke-45 Provinsi Riau dengan 2 kubah putih eksisting & ornamen Melayu',
    builderZone: 'A',
    previewAngle: { azimuthDeg: 24, elevationDeg: 18, distanceMultiplier: 1.45 },
    specs: [
      { label: 'Dimensi Total', value: '±16,8 × 8,5 m' },
      { label: 'Clearance Portal', value: '5,45 m (≥ 5,2 m · 2 Bentang)' },
      { label: 'Struktur Eksisting', value: '3 Pilar Besi + 2 Kubah Putih Dipertahankan' },
      { label: 'Fasia Utama', value: 'Teks LED "MTQ KE-45 TINGKAT PROVINSI RIAU TAHUN 2027"' },
    ],
    highlights: [
      'Cladding membungkus pilar eksisting secara non-destruktif tanpa membongkar dua kubah putih',
      'Relief panel Suluo Kekaik dan strip LED vertikal biru muda mempertegas proporsi pilar',
      'Mahkota Selembayung emas dan lengkungan soffit emas menghadirkan kesan megah sejak pintu masuk',
    ],
    materials: ['Cladding ACP Biru Royal & Putih', 'Kubah Putih Eksisting', 'Panel Suluo Kekaik', 'Fasia LED Backlit'],
  },
  simpul_cahaya: {
    id: 'simpul_cahaya',
    subtitle: 'Landmark Bundaran Utama "Simpul Cahaya Al-Qur’an" dengan Air Mancur LED',
    description:
      'Penanda kedatangan ikonik di bundaran persimpangan menuju Main Gate dan Bazar UMKM. Kolam air mancur berdiameter 22 meter berbingkai cincin LED biru-emas menyemburkan pancaran air bercahaya mengelilingi patung simpul emas Melayu yang berputar pelan serta ikon Mushaf Al-Qur’an bercahaya di atas rehal ukir.',
    conceptPhotoCaption: 'Preview desain 3D Landmark Air Mancur "Simpul Cahaya Al-Qur’an" di Bundaran Utama',
    builderZone: 'D',
    previewAngle: { azimuthDeg: 36, elevationDeg: 24, distanceMultiplier: 1.42 },
    specs: [
      { label: 'Diameter Kolam', value: '22,0 m (Cincin LED Biru-Emas)' },
      { label: 'Patung Simpul', value: 'Simpul Emas Melayu Berputar Halus' },
      { label: 'Puncak Landmark', value: 'Ikon Mushaf Al-Qur’an Bercahaya di Atas Rehal' },
      { label: 'Tata Air & Cahaya', value: 'Semburan Air Mancur Bercahaya Cyan & Warm-Gold' },
    ],
    highlights: [
      'Menyampaikan simbol tema "Cahaya Seribu Suluk" langsung di titik orientasi bundaran utama',
      'Gerakan rotasi halus patung simpul emas memberi dinamika visual baik siang maupun malam',
      'Pantulan air kolam menggandakan kilau lampu biru muda dan emas Melayu',
    ],
    materials: ['Kolam Beton Berbingkai LED', 'Struktur Simpul Emas Metalik', 'Mushaf Akrilik Bercahaya', 'Nozzle Air Mancur LED'],
  },
  bazar_umkm: {
    id: 'bazar_umkm',
    subtitle: 'Gate UMKM & 24 Tenda Bazar Sarnavil di Jl. Komp. Perkantoran Pemda Rohul',
    description:
      'Koridor ekonomi kreatif, kuliner, dan kerajinan Melayu Riau yang diawali Gate UMKM berukuran 9,6 × 6,0 meter beraksen Biru, Emas, dan Hijau Melayu. Dua puluh empat tenda kerucut Sarnavil berukuran 3 × 3 meter tersusun rapi 12 unit per sisi mengapit koridor pejalan kaki selebar 6 meter beratapkan untaian lampu festoon hangat dan pohon peneduh.',
    conceptPhotoCaption: 'Preview desain 3D Gate UMKM 9,6 × 6,0 m & 24 Tenda Sarnavil Bazar dengan koridor festoon',
    builderZone: 'C',
    previewAngle: { azimuthDeg: 38, elevationDeg: 25, distanceMultiplier: 1.32 },
    specs: [
      { label: 'Gate UMKM', value: '9,6 × 6,0 m (Aksen Biru, Emas & Hijau)' },
      { label: 'Tenda Sarnavil', value: '24 Unit × (3,0 × 3,0 m) · 12 per Sisi' },
      { label: 'Koridor Pejalan Kaki', value: 'Lebar 6,0 m Berpenerangan Festoon' },
      { label: 'Lanskap Pendukung', value: 'Deretan Pohon Peneduh Kiri-Kanan Jalan' },
    ],
    highlights: [
      'Menghidupkan UMKM lokal Rokan Hulu dan Riau sepanjang koridor strategis Perkantoran Pemda',
      'Koridor 6 meter memberi ruang gerak nyaman bagi pengunjung dan antrean kuliner',
      'Untaian lampu festoon melintang menciptakan suasana pasar malam budaya yang meriah dan tertata',
    ],
    materials: ['Gate ACP Biru-Emas-Hijau', 'Tenda Kerucut Sarnavil PVC', 'Untaian Lampu Festoon', 'Penghijauan Pohon Peneduh'],
  },
};
