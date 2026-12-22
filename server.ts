/// <reference types="node" />
import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Kunci penandatanganan token sesi di server (fallback acak di memori bila tidak disetel)
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam
const SURROUNDING_CACHE_TTL_MS = 30 * 60 * 1000; // 30 menit
const OSM_PASIR_PENGARAIAN_URL =
  'https://api.openstreetmap.org/api/0.6/map.json?bbox=100.3025,0.8895,100.3160,0.9015';

interface SurroundingPolygonBuilding {
  id: string;
  name?: string;
  coords: Array<[number, number]>;
  heightM: number;
  category: 'government' | 'commercial' | 'residential' | 'civic';
}

interface SurroundingLandmarkMassing {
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

interface SurroundingContextPayload {
  polygons: SurroundingPolygonBuilding[];
  landmarks: SurroundingLandmarkMassing[];
}

interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
}

let surroundingCache: { data: SurroundingContextPayload; expiresAt: number } | null = null;

// Data cadangan bangunan & gedung pemerintahan sekitar Masjid Agung Madani Rokan Hulu (jika OSM sementara lambat)
const FALLBACK_SURROUNDING_LANDMARKS: SurroundingLandmarkMassing[] = [
  { id: 'fb-hotel-sapadia', name: 'Hotel Sapadia Rokan Hulu', lat: 0.896619, lng: 100.311682, widthM: 32, depthM: 18, heightM: 15.5, rotDeg: 23, category: 'hotel', roofStyle: 'flat' },
  { id: 'fb-gedung-daerah', name: 'Gedung Daerah', lat: 0.894702, lng: 100.312172, widthM: 34, depthM: 22, heightM: 10.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-dprd-rohul', name: 'Kantor DPRD Rokan Hulu', lat: 0.893469, lng: 100.313112, widthM: 44, depthM: 24, heightM: 12.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-kemenag', name: 'Kantor Kemenag Rokan Hulu', lat: 0.894992, lng: 100.306097, widthM: 28, depthM: 16, heightM: 9.2, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-smp-tahfizh', name: 'SMP Tahfizh', lat: 0.896285, lng: 100.306852, widthM: 28, depthM: 14, heightM: 8.2, rotDeg: 23, category: 'school', roofStyle: 'hip' },
  { id: 'fb-diskominfo', name: 'Diskominfo Kab. Rokan Hulu', lat: 0.895479, lng: 100.305187, widthM: 26, depthM: 15, heightM: 8.8, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-dinsos', name: 'Dinas Sosial & Pemberdayaan Perempuan', lat: 0.893659, lng: 100.30508, widthM: 26, depthM: 15, heightM: 8.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-dishut', name: 'Dinas Kehutanan & Peternakan', lat: 0.894921, lng: 100.304168, widthM: 26, depthM: 14, heightM: 8.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-dispertan', name: 'Dinas Pertanian & Hortikultura', lat: 0.896453, lng: 100.303709, widthM: 26, depthM: 15, heightM: 8.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-disdikpora', name: 'Disdikpora Kab. Rokan Hulu', lat: 0.897369, lng: 100.303566, widthM: 30, depthM: 16, heightM: 9.2, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-dinkes', name: 'Dinas Kesehatan Kab. Rokan Hulu', lat: 0.89844, lng: 100.305005, widthM: 28, depthM: 16, heightM: 9.0, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-bpkad', name: 'BPKAD Kab. Rokan Hulu', lat: 0.898714, lng: 100.306051, widthM: 26, depthM: 15, heightM: 9.0, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-samsat', name: 'Samsat Pasir Pengaraian', lat: 0.8986, lng: 100.306659, widthM: 24, depthM: 14, heightM: 8.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-kantor-bupati', name: 'Kantor Bupati Rokan Hulu', lat: 0.899818, lng: 100.307261, widthM: 56, depthM: 26, heightM: 14.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-bappeda', name: 'Bappeda Kab. Rokan Hulu', lat: 0.900355, lng: 100.304847, widthM: 30, depthM: 16, heightM: 9.5, rotDeg: 23, category: 'government', roofStyle: 'hip' },
  { id: 'fb-bank-mandiri', name: 'Bank Mandiri Pasir Pengaraian', lat: 0.892289, lng: 100.308193, widthM: 18, depthM: 13, heightM: 8.5, rotDeg: 23, category: 'commercial', roofStyle: 'flat' },
  { id: 'fb-bank-riau', name: 'Bank Riau Kepri Pasir Pengaraian', lat: 0.891383, lng: 100.306798, widthM: 20, depthM: 14, heightM: 9.2, rotDeg: 23, category: 'commercial', roofStyle: 'flat' },
  { id: 'fb-tugu-ratik', name: 'Tugu Ratik Togak', lat: 0.894887, lng: 100.311056, widthM: 8, depthM: 8, heightM: 16.5, rotDeg: 0, category: 'monument', roofStyle: 'spire' },
];

function approxMetersBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = (lat2 - lat1) * 111320;
  const dLng = (lng2 - lng1) * 111320 * Math.cos((lat1 * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

function isInsideMasterplanExclusionZone(lat: number, lng: number): boolean {
  // Jangan timpa model hero Masjid Agung Madani
  if (approxMetersBetween(lat, lng, 0.895891, 100.308449) < 68) return true;
  // Jangan timpa area inti Lapangan Utama MTQ (Astaka, Tenda VVIP, Koridor 7, Main Gate)
  if (lat >= 0.8922 && lat <= 0.8943 && lng >= 100.3094 && lng <= 100.3115) return true;
  return false;
}

function classifyOsmPoi(
  id: number,
  lat: number,
  lng: number,
  tags: Record<string, string>,
): SurroundingLandmarkMassing | null {
  const name = (tags.name ?? '').trim();
  const lowerName = name.toLowerCase();

  // Lewati entri non-bangunan (titik kota, ATM kecil, taman, tempat parkir)
  if (tags.place || tags.amenity === 'atm' || tags.leisure || tags.highway) return null;
  if (lowerName.includes('masjid agung') || lowerName.includes('islamic centre')) return null;

  if (tags.historic === 'monument' || lowerName.includes('tugu')) {
    return {
      id: `osm-poi-${id}`,
      name: name || 'Monumen Kawasan',
      lat,
      lng,
      widthM: 8,
      depthM: 8,
      heightM: 16.5,
      rotDeg: 0,
      category: 'monument',
      roofStyle: 'spire',
    };
  }

  if (tags.tourism === 'hotel' || lowerName.includes('hotel')) {
    return {
      id: `osm-poi-${id}`,
      name: name || 'Hotel',
      lat,
      lng,
      widthM: 32,
      depthM: 18,
      heightM: 15.5,
      rotDeg: 23,
      category: 'hotel',
      roofStyle: 'flat',
    };
  }

  if (tags.office || lowerName.includes('kantor') || lowerName.includes('dinas') || lowerName.includes('gedung') || lowerName.includes('bappeda') || lowerName.includes('bpkad') || lowerName.includes('samsat')) {
    const isGrandComplex = lowerName.includes('bupati') || lowerName.includes('dprd');
    const isHall = lowerName.includes('gedung daerah');
    return {
      id: `osm-poi-${id}`,
      name: name || 'Gedung Pemerintahan',
      lat,
      lng,
      widthM: isGrandComplex ? (lowerName.includes('bupati') ? 54 : 44) : isHall ? 34 : 26,
      depthM: isGrandComplex ? 24 : isHall ? 20 : 15,
      heightM: isGrandComplex ? 13.5 : isHall ? 10.5 : 8.8,
      rotDeg: 23,
      category: 'government',
      roofStyle: 'hip',
    };
  }

  if (tags.amenity === 'school' || lowerName.includes('smp') || lowerName.includes('smk') || lowerName.includes('sd')) {
    return {
      id: `osm-poi-${id}`,
      name: name || 'Sekolah',
      lat,
      lng,
      widthM: 28,
      depthM: 14,
      heightM: 8.2,
      rotDeg: 23,
      category: 'school',
      roofStyle: 'hip',
    };
  }

  if (tags.amenity === 'bank' || tags.amenity === 'cafe' || tags.amenity === 'restaurant' || tags.shop) {
    const isBank = tags.amenity === 'bank';
    return {
      id: `osm-poi-${id}`,
      name: name || 'Bangunan Komersial',
      lat,
      lng,
      widthM: isBank ? 19 : 15,
      depthM: isBank ? 13 : 11,
      heightM: isBank ? 8.8 : 6.2,
      rotDeg: 23,
      category: 'commercial',
      roofStyle: isBank ? 'flat' : 'hip',
    };
  }

  if (tags.amenity === 'place_of_worship') {
    return {
      id: `osm-poi-${id}`,
      name: name || 'Rumah Ibadah',
      lat,
      lng,
      widthM: 18,
      depthM: 18,
      heightM: 8.5,
      rotDeg: 23,
      category: 'civic',
      roofStyle: 'hip',
    };
  }

  return null;
}

async function fetchSurroundingBuildings(): Promise<SurroundingContextPayload> {
  const now = Date.now();
  if (surroundingCache && surroundingCache.expiresAt > now) {
    return surroundingCache.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch(OSM_PASIR_PENGARAIAN_URL, {
      headers: {
        'User-Agent': 'MTQ45RiauMasterplan3D/1.0',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`OSM HTTP ${res.status}`);
    }

    const json = (await res.json()) as { elements?: OsmElement[] };
    const elements = Array.isArray(json.elements) ? json.elements : [];

    const nodes = new Map<number, [number, number]>();
    for (const el of elements) {
      if (el.type === 'node' && typeof el.lat === 'number' && typeof el.lon === 'number') {
        nodes.set(el.id, [el.lat, el.lon]);
      }
    }

    const polygons: SurroundingPolygonBuilding[] = [];
    const polygonCenters: Array<[number, number]> = [];

    for (const el of elements) {
      if (el.type !== 'way' || !el.tags?.building || !Array.isArray(el.nodes)) continue;
      const coords = el.nodes
        .map((nid) => nodes.get(nid))
        .filter((pt): pt is [number, number] => Boolean(pt));
      if (coords.length < 3) continue;

      const avgLat = coords.reduce((s, p) => s + p[0], 0) / coords.length;
      const avgLng = coords.reduce((s, p) => s + p[1], 0) / coords.length;
      if (isInsideMasterplanExclusionZone(avgLat, avgLng)) continue;

      const parsedHeight = Number.parseFloat(el.tags.height ?? '');
      const parsedLevels = Number.parseFloat(el.tags['building:levels'] ?? '');
      const isOffice = Boolean(el.tags.office || el.tags.government);
      const isHouse = el.tags.building === 'house' || el.tags.building === 'residential';
      const heightM =
        Number.isFinite(parsedHeight) && parsedHeight > 2
          ? Math.min(26, parsedHeight)
          : Number.isFinite(parsedLevels) && parsedLevels > 0
            ? Math.min(26, parsedLevels * 3.6 + 1.2)
            : isOffice
              ? 9.2
              : isHouse
                ? 4.8
                : 7.4;

      polygons.push({
        id: `osm-way-${el.id}`,
        name: el.tags.name,
        coords,
        heightM,
        category: isOffice ? 'government' : isHouse ? 'residential' : 'civic',
      });
      polygonCenters.push([avgLat, avgLng]);
    }

    const landmarks: SurroundingLandmarkMassing[] = [];
    for (const el of elements) {
      if (el.type !== 'node' || !el.tags || typeof el.lat !== 'number' || typeof el.lon !== 'number') {
        continue;
      }
      if (isInsideMasterplanExclusionZone(el.lat, el.lon)) continue;
      // Lewati POI bila sudah memiliki tapak poligon OSM nyata di lokasi yang sama
      const hasRealPolygon = polygonCenters.some(
        ([pLat, pLng]) => approxMetersBetween(el.lat!, el.lon!, pLat, pLng) < 28,
      );
      if (hasRealPolygon) continue;

      const classified = classifyOsmPoi(el.id, el.lat, el.lon, el.tags);
      if (classified) {
        landmarks.push(classified);
      }
    }

    const payload: SurroundingContextPayload = {
      polygons,
      landmarks: landmarks.length > 0 ? landmarks : FALLBACK_SURROUNDING_LANDMARKS,
    };
    surroundingCache = { data: payload, expiresAt: now + SURROUNDING_CACHE_TTL_MS };
    return payload;
  } catch {
    const fallback: SurroundingContextPayload = {
      polygons: [],
      landmarks: FALLBACK_SURROUNDING_LANDMARKS,
    };
    surroundingCache = { data: fallback, expiresAt: now + 5 * 60 * 1000 };
    return fallback;
  }
}

interface ClaimedPasscodeRecord {
  salt: string;
  hashHex: string;
}

interface RateLimitBucket {
  failures: number;
  resetAt: number;
}

let claimedPasscode: ClaimedPasscodeRecord | null = null;
const activeSessions = new Map<string, number>(); // jti -> expiresAtMs
const loginRateLimits = new Map<string, RateLimitBucket>();

const MAX_FAILED_ATTEMPTS = 8;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function getEnvAdminPin(): string {
  return (process.env.ADMIN_PIN ?? '').trim();
}

function getPasscodeSource(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvAdminPin().length > 0) return 'env';
  if (claimedPasscode !== null) return 'claimed';
  return 'unclaimed';
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function hashPasscodeWithScrypt(pin: string, salt: string): string {
  return crypto.scryptSync(pin, salt, 64).toString('hex');
}

function verifyPasscode(pin: string): boolean {
  const envPin = getEnvAdminPin();
  if (envPin.length > 0) {
    return timingSafeCompareStrings(pin, envPin);
  }
  if (claimedPasscode) {
    const derived = Buffer.from(hashPasscodeWithScrypt(pin, claimedPasscode.salt), 'hex');
    const stored = Buffer.from(claimedPasscode.hashHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }
  return false;
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [jti, exp] of activeSessions.entries()) {
    if (exp <= now) activeSessions.delete(jti);
  }
}

function issueSessionToken(): { token: string; expiresAt: number } {
  pruneExpiredSessions();
  const jti = crypto.randomBytes(24).toString('base64url');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ jti, exp: expiresAt }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  activeSessions.set(jti, expiresAt);
  return { token: `${payload}.${sig}`, expiresAt };
}

function parseAndVerifyBearerToken(authHeader: string | undefined): { jti: string; exp: number } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      jti?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.jti !== 'string' || typeof parsed.exp !== 'number') return null;
    const storedExp = activeSessions.get(parsed.jti);
    if (!storedExp || storedExp <= Date.now() || parsed.exp <= Date.now()) {
      activeSessions.delete(parsed.jti);
      return null;
    }
    return { jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = loginRateLimits.get(clientKey);
  if (!bucket || bucket.resetAt <= now) {
    loginRateLimits.delete(clientKey);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.failures >= MAX_FAILED_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedAttempt(clientKey: string): void {
  const now = Date.now();
  const bucket = loginRateLimits.get(clientKey);
  if (!bucket || bucket.resetAt <= now) {
    loginRateLimits.set(clientKey, { failures: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    bucket.failures += 1;
  }
}

function clearRateLimit(clientKey: string): void {
  loginRateLimits.delete(clientKey);
}

function validatePinInput(raw: unknown): { ok: true; pin: string } | { ok: false; message: string } {
  if (typeof raw !== 'string') {
    return { ok: false, message: 'PIN admin wajib berupa teks.' };
  }
  const pin = raw.trim();
  if (pin.length < 4 || pin.length > 64) {
    return { ok: false, message: 'PIN admin harus terdiri dari 4 hingga 64 karakter.' };
  }
  return { ok: true, pin };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Status konfigurasi PIN Admin & validitas sesi Bearer saat ini
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const source = getPasscodeSource();
    const session = parseAndVerifyBearerToken(req.header('authorization'));
    res.json({
      configured: source !== 'unclaimed',
      source,
      authenticated: session !== null,
      expiresAt: session?.exp ?? null,
    });
  });

  // Pengaturan PIN Admin pertama kali (hanya aktif jika ADMIN_PIN env belum disetel & belum diklaim)
  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (getPasscodeSource() !== 'unclaimed') {
      res.status(409).json({
        error: 'PIN admin sudah dikonfigurasi. Silakan masuk menggunakan PIN yang berlaku.',
      });
      return;
    }

    const body = req.body as { pin?: unknown; confirmPin?: unknown } | undefined;
    const validation = validatePinInput(body?.pin);
    if (!validation.ok) {
      res.status(400).json({ error: validation.message });
      return;
    }

    if (typeof body?.confirmPin === 'string' && body.confirmPin.trim() !== validation.pin) {
      res.status(400).json({ error: 'Konfirmasi PIN tidak cocok.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasscodeWithScrypt(validation.pin, salt);
    claimedPasscode = { salt, hashHex };

    const session = issueSessionToken();
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      source: 'claimed',
    });
  });

  // Verifikasi PIN Admin di sisi server
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const source = getPasscodeSource();
    if (source === 'unclaimed') {
      res.status(409).json({
        error: 'PIN admin belum diatur. Buat PIN admin pertama terlebih dahulu.',
        needsSetup: true,
      });
      return;
    }

    const clientKey = getClientKey(req);
    const limit = checkRateLimit(clientKey);
    if (!limit.allowed) {
      const waitMin = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
      res.status(429).json({
        error: `Terlalu banyak percobaan PIN salah. Coba lagi dalam ${waitMin} menit.`,
      });
      return;
    }

    const body = req.body as { pin?: unknown } | undefined;
    const validation = validatePinInput(body?.pin);
    if (!validation.ok) {
      res.status(400).json({ error: validation.message });
      return;
    }

    if (!verifyPasscode(validation.pin)) {
      recordFailedAttempt(clientKey);
      res.status(401).json({ error: 'PIN admin salah. Silakan periksa kembali.' });
      return;
    }

    clearRateLimit(clientKey);
    const session = issueSessionToken();
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      source,
    });
  });

  // Keluar & kunci kembali Mode Admin (cabut sesi di server)
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const session = parseAndVerifyBearerToken(req.header('authorization'));
    if (session) {
      activeSessions.delete(session.jti);
    }
    res.json({ ok: true });
  });

  // Data bangunan 3D sekitar kawasan Masjid Agung Madani Rokan Hulu (OpenStreetMap + konteks massing)
  app.get('/api/surrounding-buildings', async (_req: Request, res: Response) => {
    const data = await fetchSurroundingBuildings();
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.json(data);
  });

  // Mount Vite middleware pada mode pengembangan, atau sajikan hasil build di produksi
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build tidak ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Masterplan 3D MTQ ke-45 Riau berjalan pada http://0.0.0.0:${PORT}`);
  });
}

void startServer();
