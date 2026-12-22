/**
 * Saat di-build untuk Firebase Hosting statis (Opsi A: publik hanya-lihat),
 * variabel VITE_PUBLIC_READONLY disetel ke "true" sehingga aplikasi tidak memanggil
 * endpoint server Express (/api/admin/* atau /api/surrounding-buildings) dan
 * menyembunyikan seluruh tombol edit/admin dari pengunjung publik.
 */
export const IS_PUBLIC_READONLY =
  String(import.meta.env.VITE_PUBLIC_READONLY ?? '').toLowerCase() === 'true';
