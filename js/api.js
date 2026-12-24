/**
 * The client half of the API layer.
 *
 * Order of preference for anything that comes from outside:
 *   1. our own /api/* endpoints (server-side cache, one upstream call per day)
 *   2. the provider directly, if the app is hosted statically
 *   3. the last answer we stored on the device (offline)
 */
import { normalizeTimings, timingsUrl, DEFAULT_METHOD } from './shared/aladhan.js';
import { bearingToKaaba, distanceToKaaba } from './shared/qibla.js';
import { safeStorage } from './util.js';

const NS = 'sakinah:cache:v1';
const storage = safeStorage();
const DAY = 24 * 60 * 60 * 1000;

const memory = (() => {
  if (!storage) return {};
  try {
    return JSON.parse(storage.getItem(NS) || '{}');
  } catch {
    return {};
  }
})();

function persist() {
  if (!storage) return;
  try {
    storage.setItem(NS, JSON.stringify(memory));
  } catch { /* ignore quota errors */ }
}

const cacheKey = (kind, lat, lng, extra = '') =>
  `${kind}:${lat.toFixed(3)}:${lng.toFixed(3)}${extra ? `:${extra}` : ''}`;

export function readCache(key, maxAgeMs = DAY * 3) {
  const hit = memory[key];
  if (!hit) return null;
  if (Date.now() - hit.t > maxAgeMs) return null;
  return hit.v;
}

function writeCache(key, value) {
  memory[key] = { t: Date.now(), v: value };
  persist();
  return value;
}

async function getJson(url, { timeout = 7000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Synchronous read used to paint instantly before the network answers. */
export function cachedPrayerTimes({ lat, lng, date, method = DEFAULT_METHOD }) {
  return readCache(cacheKey('pt', lat, lng, `${date}:${method}`));
}

export async function prayerTimes({ lat, lng, date, method = DEFAULT_METHOD, school = 0 }) {
  const key = cacheKey('pt', lat, lng, `${date}:${method}`);
  const query = new URLSearchParams({
    lat: String(lat), lng: String(lng), date, method: String(method), school: String(school),
  });

  try {
    const data = await getJson(`api/prayer-times?${query}`);
    if (!data?.timings) throw new Error('bad payload');
    return writeCache(key, { ...data, offline: false });
  } catch {
    // Static hosting: talk to AlAdhan directly.
    try {
      const raw = await getJson(timingsUrl({ lat, lng, dateISO: date, method, school }));
      const normalized = normalizeTimings(raw);
      return writeCache(key, {
        ...normalized,
        date,
        source: { provider: 'AlAdhan', method, methodName: normalized.method.name },
        offline: false,
      });
    } catch {
      const cached = readCache(key, DAY * 7);
      if (cached) return { ...cached, offline: true };
      throw new Error('offline');
    }
  }
}

export async function qibla({ lat, lng }) {
  const key = cacheKey('qibla', lat, lng);
  const local = {
    direction: bearingToKaaba(lat, lng),
    localBearing: bearingToKaaba(lat, lng),
    distanceKm: distanceToKaaba(lat, lng),
    source: { provider: 'local' },
  };
  try {
    const data = await getJson(`api/qibla?lat=${lat}&lng=${lng}`);
    if (!Number.isFinite(Number(data?.direction))) throw new Error('bad payload');
    return writeCache(key, { ...local, ...data, offline: false });
  } catch {
    return { ...local, offline: true };
  }
}

export function clearCache() {
  for (const key of Object.keys(memory)) delete memory[key];
  persist();
}
