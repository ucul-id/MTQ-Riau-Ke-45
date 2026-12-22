import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Pola paving kotak-kotak (Plaza depan Tribun & Koridor 7 Gerbang)
 */
export function createCheckeredPavingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const tiles = 4;
  const size = canvas.width / tiles;

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const isLight = (x + y) % 2 === 0;
      ctx.fillStyle = isLight ? '#d8dfe7' : '#8e9bab';
      ctx.fillRect(x * size, y * size, size, size);

      // Sub-block paving brick joints
      const sub = 4;
      const subSize = size / sub;
      ctx.strokeStyle = isLight ? 'rgba(80, 95, 115, 0.22)' : 'rgba(30, 42, 58, 0.28)';
      ctx.lineWidth = 2;
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const jitter = ((sx * 7 + sy * 13 + x * 3 + y * 5) % 9) - 4;
          const base = isLight ? 216 + jitter : 144 + jitter;
          ctx.fillStyle = `rgb(${base - 4}, ${base}, ${base + 8})`;
          ctx.fillRect(x * size + sx * subSize + 1, y * size + sy * subSize + 1, subSize - 2, subSize - 2);
          ctx.strokeRect(x * size + sx * subSize, y * size + sy * subSize, subSize, subSize);
        }
      }

      // Subtle bevel border around major square
      ctx.strokeStyle = 'rgba(20, 35, 55, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x * size + 1.5, y * size + 1.5, size - 3, size - 3);
    }
  }

  return finalizeTexture(canvas, maxAnisotropy, 12, 6);
}

/**
 * Tekstur lapangan rumput terawat (Lapangan Utama Opening/Closing)
 */
export function createTurfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Mowing stripes
  const stripes = 8;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b673c' : '#327444';
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }

  // Organic grass grain
  for (let i = 0; i < 6500; i++) {
    const px = (i * 97) % 512;
    const py = (i * 53 + Math.floor(i / 512) * 31) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(10,30,15,0.06)';
    ctx.fillRect(px, py, 2, 4);
  }

  return finalizeTexture(canvas, maxAnisotropy, 5, 4);
}

/**
 * Tekstur aspal jalan kawasan dengan marka jalan
 */
export function createAsphaltTexture(maxAnisotropy: number, repeatX = 1, repeatY = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252d3a';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = (i * 73) % 256;
    const y = (i * 41 + Math.floor(i / 256) * 19) % 256;
    const v = 32 + (i % 24);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.fillRect(10, 0, 5, 256);
  ctx.fillRect(241, 0, 5, 256);

  // Center dashed line
  ctx.fillStyle = 'rgba(245, 196, 0, 0.72)';
  ctx.fillRect(125, 24, 6, 92);
  ctx.fillRect(125, 152, 6, 92);

  return finalizeTexture(canvas, maxAnisotropy, repeatX, repeatY);
}

/**
 * Panel Ornamen Melayu Suluo Kekaik & Pucuk Rebung (Procedural Canvas)
 */
export function createSuluoKekaikTexture(
  maxAnisotropy: number,
  variant: 'royal' | 'gold' | 'white' = 'royal',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg = variant === 'royal' ? '#0B4E8C' : variant === 'white' ? '#F1F5F9' : '#123A6B';
  const primary = variant === 'white' ? '#0D5EA6' : '#F5C400';
  const secondary = variant === 'white' ? '#26A6E8' : '#26A6E8';

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  if (variant === 'royal') {
    grad.addColorStop(0, '#093B6E');
    grad.addColorStop(0.5, '#0D5EA6');
    grad.addColorStop(1, '#083563');
  } else if (variant === 'gold') {
    grad.addColorStop(0, '#0E4885');
    grad.addColorStop(0.5, '#135CA5');
    grad.addColorStop(1, '#0A3566');
  } else {
    grad.addColorStop(0, '#F8FAFC');
    grad.addColorStop(1, '#E2E8F0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Outer gold & red Pucuk Rebung border
  ctx.strokeStyle = primary;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 484);

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 456);

  // Pucuk Rebung triangular motifs along top and bottom edge
  const teeth = 14;
  const tw = 448 / teeth;
  for (let i = 0; i < teeth; i++) {
    const x0 = 32 + i * tw;
    ctx.fillStyle = i % 2 === 0 ? '#F5C400' : '#C81E1E';
    // Top
    ctx.beginPath();
    ctx.moveTo(x0, 32);
    ctx.lineTo(x0 + tw * 0.5, 58);
    ctx.lineTo(x0 + tw, 32);
    ctx.closePath();
    ctx.fill();
    // Bottom
    ctx.beginPath();
    ctx.moveTo(x0, 480);
    ctx.lineTo(x0 + tw * 0.5, 454);
    ctx.lineTo(x0 + tw, 480);
    ctx.closePath();
    ctx.fill();
  }

  // Suluo Kekaik interlocking geometric rosette + spiral curls
  ctx.save();
  ctx.translate(256, 256);

  // 8-point Rub el Hizb star
  ctx.strokeStyle = primary;
  ctx.lineWidth = 5;
  for (let r = 0; r < 2; r++) {
    ctx.save();
    ctx.rotate((r * Math.PI) / 4);
    ctx.strokeRect(-118, -118, 236, 236);
    ctx.restore();
  }

  // Flowing Suluo Kekaik C-scrolls around 8 axes
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.bezierCurveTo(36, -68, 46, -128, 0, -160);
    ctx.bezierCurveTo(-46, -128, -36, -68, 0, -44);
    ctx.stroke();

    // Inner curl flourish
    ctx.beginPath();
    ctx.arc(0, -118, 16, 0, Math.PI * 1.65);
    ctx.stroke();

    // Small Malay green/gold jewel dot
    ctx.fillStyle = i % 2 === 0 ? '#F5C400' : '#15803D';
    ctx.beginPath();
    ctx.arc(0, -162, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Central medallion
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#F5C400';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Layar LED Wings Astaka Utama (Kiri / Kanan)
 */
export function createLedScreenTexture(
  maxAnisotropy: number,
  side: 'left' | 'right',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich luminous blue radial gradient
  const grad = ctx.createRadialGradient(512, 240, 40, 512, 256, 620);
  grad.addColorStop(0, '#26A6E8');
  grad.addColorStop(0.42, '#0D5EA6');
  grad.addColorStop(1, '#062044');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle geometric Islamic lattice overlay
  ctx.strokeStyle = 'rgba(245, 196, 0, 0.16)';
  ctx.lineWidth = 2;
  for (let gx = -64; gx <= 1088; gx += 96) {
    for (let gy = -64; gy <= 576; gy += 96) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 44);
      ctx.lineTo(gx + 44, gy);
      ctx.lineTo(gx, gy + 44);
      ctx.lineTo(gx - 44, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Luminous sweeping light arcs ("Cahaya Seribu Suluk")
  ctx.strokeStyle = 'rgba(255, 218, 92, 0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 420 - i * 24);
    ctx.bezierCurveTo(320, 290 - i * 32, 700, 180 + i * 26, 1024, 96 + i * 18);
    ctx.stroke();
  }

  // Gold top & bottom frame trim
  ctx.fillStyle = '#F5C400';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 498, 1024, 14);
  ctx.fillStyle = '#C81E1E';
  ctx.fillRect(0, 14, 1024, 5);
  ctx.fillRect(0, 493, 1024, 5);

  // Typography
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C400';
  ctx.font = '700 32px Outfit, sans-serif';
  ctx.fillText('MUSABAQAH TILAWATIL QUR’AN KE-45', 512, 118);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 68px Outfit, sans-serif';
  ctx.fillText('PROVINSI RIAU 2027', 512, 206);

  // Ornamental divider
  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, 244);
  ctx.lineTo(804, 244);
  ctx.stroke();

  ctx.fillStyle = '#FFE27A';
  ctx.font = '600 44px Outfit, sans-serif';
  ctx.fillText('“Cahaya Seribu Suluk”', 512, 314);

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 28px Plus Jakarta Sans, sans-serif';
  ctx.fillText(
    side === 'left'
      ? 'KABUPATEN ROKAN HULU · NEGERI SERIBU SULUK'
      : 'ISLAMIC CENTER ROKAN HULU · PASIR PENGARAIAN',
    512,
    382,
  );

  // Accent bar at bottom
  ctx.fillStyle = '#15803D';
  ctx.fillRect(362, 422, 300, 10);
  ctx.fillStyle = '#F5C400';
  ctx.fillRect(452, 422, 120, 10);

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Papan Nama Fasia Main Gate: "MTQ KE-45 TINGKAT PROVINSI RIAU TAHUN 2027"
 */
export function createMainGateBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 2048, 0);
  grad.addColorStop(0, '#073566');
  grad.addColorStop(0.25, '#0D5EA6');
  grad.addColorStop(0.5, '#197BC8');
  grad.addColorStop(0.75, '#0D5EA6');
  grad.addColorStop(1, '#073566');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 320);

  // Subtle golden lattice sides
  ctx.strokeStyle = 'rgba(245, 196, 0, 0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.strokeRect(24 + i * 28, 34, 24, 252);
    ctx.strokeRect(2000 - i * 28, 34, 24, 252);
  }

  // Gold & Red top/bottom trim
  ctx.fillStyle = '#F5C400';
  ctx.fillRect(0, 0, 2048, 16);
  ctx.fillRect(0, 304, 2048, 16);
  ctx.fillStyle = '#C81E1E';
  ctx.fillRect(0, 16, 2048, 7);
  ctx.fillRect(0, 297, 2048, 7);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 72px Outfit, sans-serif';
  ctx.fillText('MTQ KE-45 TINGKAT PROVINSI RIAU TAHUN 2027', 1024, 152);

  ctx.fillStyle = '#F5C400';
  ctx.font = '600 40px Plus Jakarta Sans, sans-serif';
  ctx.fillText('KABUPATEN ROKAN HULU  ·  CAHAYA SERIBU SULUK', 1024, 232);

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Backdrop Fotobooth Tematik (8.2m x 4.5m)
 */
export function createFotoboothTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#072D5C');
  grad.addColorStop(0.5, '#0D5EA6');
  grad.addColorStop(1, '#1A85CE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Decorative Islamic arch frame
  ctx.strokeStyle = '#F5C400';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(96, 470);
  ctx.lineTo(96, 176);
  ctx.quadraticCurveTo(96, 54, 512, 36);
  ctx.quadraticCurveTo(928, 54, 928, 176);
  ctx.lineTo(928, 470);
  ctx.stroke();

  // Inner luminous cyan line
  ctx.strokeStyle = '#26A6E8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(122, 462);
  ctx.lineTo(122, 184);
  ctx.quadraticCurveTo(122, 78, 512, 62);
  ctx.quadraticCurveTo(902, 78, 902, 184);
  ctx.lineTo(902, 462);
  ctx.stroke();

  // Sunburst rays behind text
  ctx.save();
  ctx.translate(512, 235);
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.fillStyle = 'rgba(245, 196, 0, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, -220);
    ctx.lineTo(18, -220);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C400';
  ctx.font = '700 34px Outfit, sans-serif';
  ctx.fillText('SELAMAT DATANG DI', 512, 144);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 66px Outfit, sans-serif';
  ctx.fillText('MTQ KE-45 RIAU 2027', 512, 230);

  ctx.fillStyle = '#FFE066';
  ctx.font = '700 48px Outfit, sans-serif';
  ctx.fillText('CAHAYA SERIBU SULUK', 512, 312);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '600 26px Plus Jakarta Sans, sans-serif';
  ctx.fillText('ISLAMIC CENTER KABUPATEN ROKAN HULU', 512, 384);

  // Pucuk rebung ribbon
  ctx.fillStyle = '#C81E1E';
  ctx.fillRect(280, 424, 150, 10);
  ctx.fillStyle = '#F5C400';
  ctx.fillRect(437, 424, 150, 10);
  ctx.fillStyle = '#15803D';
  ctx.fillRect(594, 424, 150, 10);

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Fasia Gate UMKM (9.6m x 6.0m)
 */
export function createUmkmGateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#09437A');
  grad.addColorStop(0.5, '#0D5EA6');
  grad.addColorStop(1, '#09437A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = '#F5C400';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 242, 1024, 14);
  ctx.fillStyle = '#15803D';
  ctx.fillRect(0, 14, 1024, 6);
  ctx.fillRect(0, 236, 1024, 6);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 64px Outfit, sans-serif';
  ctx.fillText('BAZAR UMKM & EKONOMI KREATIF', 512, 118);

  ctx.fillStyle = '#F5C400';
  ctx.font = '600 34px Plus Jakarta Sans, sans-serif';
  ctx.fillText('MTQ KE-45 PROVINSI RIAU · ROKAN HULU 2027', 512, 186);

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Fasia Paviliun Daerah Kab/Kota (5m x 5m)
 */
export function createBoothFasciaTexture(
  maxAnisotropy: number,
  regionName: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0D5EA6';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#F5C400';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 118, 512, 10);

  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 20, 14, 88);
  ctx.fillRect(484, 20, 14, 88);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C400';
  ctx.font = '600 20px Plus Jakarta Sans, sans-serif';
  ctx.fillText('PAVILIUN KAFILAH', 256, 48);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 36px Outfit, sans-serif';
  ctx.fillText(regionName.toUpperCase(), 256, 94);

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Totem Signage & Wayfinding LED (tinggi 4.5m)
 */
export function createTotemTexture(
  maxAnisotropy: number,
  zoneTitle: string,
  arrows: string[],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 768);
  grad.addColorStop(0, '#08325E');
  grad.addColorStop(0.45, '#0D5EA6');
  grad.addColorStop(1, '#072445');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 768);

  // Side LED borders
  ctx.fillStyle = '#26A6E8';
  ctx.fillRect(0, 0, 10, 768);
  ctx.fillRect(246, 0, 10, 768);

  // Top gold crown band
  ctx.fillStyle = '#F5C400';
  ctx.fillRect(10, 16, 236, 12);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C400';
  ctx.font = '700 24px Outfit, sans-serif';
  ctx.fillText('MTQ 45 RIAU', 128, 72);
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 17px Plus Jakarta Sans, sans-serif';
  ctx.fillText('CAHAYA SERIBU SULUK', 128, 102);

  // Zone title box
  ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
  ctx.fillRect(22, 128, 212, 68);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 22px Outfit, sans-serif';
  ctx.fillText(zoneTitle, 128, 170);

  // Directional rows
  ctx.textAlign = 'left';
  arrows.forEach((line, idx) => {
    const y = 254 + idx * 82;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(22, y - 34, 212, 62);
    ctx.fillStyle = '#F5C400';
    ctx.fillRect(22, y - 34, 6, 62);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 19px Plus Jakarta Sans, sans-serif';
    ctx.fillText(line, 38, y + 4);
  });

  // Mini map grid schematic at bottom
  ctx.strokeStyle = 'rgba(38, 166, 232, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 586, 192, 132);
  ctx.fillStyle = '#F5C400';
  ctx.beginPath();
  ctx.arc(128, 652, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  ctx.textAlign = 'center';
  ctx.font = '600 14px Plus Jakarta Sans, sans-serif';
  ctx.fillText('PETA KAWASAN', 128, 706);

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Tekstur Bendera (Merah Putih, Panji MTQ, dan 12 Kab/Kota)
 */
export function createFlagTexture(
  maxAnisotropy: number,
  type: 'indonesia' | 'mtq' | 'kabkota',
  label?: string,
  accentHex = '#0D5EA6',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  if (type === 'indonesia') {
    ctx.fillStyle = '#C81E1E';
    ctx.fillRect(0, 0, 256, 80);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 80, 256, 80);
  } else if (type === 'mtq') {
    ctx.fillStyle = '#0D5EA6';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#F5C400';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 144);
    ctx.fillStyle = '#F5C400';
    ctx.beginPath();
    ctx.arc(128, 72, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0D5EA6';
    ctx.beginPath();
    ctx.arc(138, 68, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.font = '700 22px Outfit, sans-serif';
    ctx.fillText('MTQ 45 RIAU', 128, 134);
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#0D5EA6';
    ctx.fillRect(0, 0, 256, 48);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 128, 256, 32);
    ctx.fillStyle = '#F5C400';
    ctx.fillRect(0, 48, 256, 8);
    ctx.fillStyle = '#0D5EA6';
    ctx.textAlign = 'center';
    ctx.font = '700 24px Outfit, sans-serif';
    ctx.fillText((label ?? 'RIAU').toUpperCase(), 128, 102);
  }

  return finalizeTexture(canvas, maxAnisotropy);
}

/**
 * Tekstur sorotan volumetric moving-head beam (soft vertical fade)
 */
export function createBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.35, 'rgba(130, 212, 255, 0.35)');
  grad.addColorStop(1, 'rgba(38, 166, 232, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
