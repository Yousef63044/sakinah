/* Persisted app state: settings, counters, reading position. */
import { safeStorage } from './util.js';

const KEY = 'sakinah:state:v1';
const storage = safeStorage();

export const DEFAULTS = {
  version: 1,
  theme: 'auto', // auto | dark | light
  location: { lat: 30.0131, lng: 31.2089, label: 'الجيزة، مصر', source: 'default' },
  method: 5,
  school: 0,
  quran: { lastRead: null, fontSize: 1 },
  tasbih: { total: 0, target: 33, preset: 'hisn-91', sessions: [] },
  adhkar: {},
  salawat: { day: '', count: 0, total: 0 },
};

function merge(base, patch) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return patch ?? base;
  const out = { ...base };
  for (const [key, value] of Object.entries(patch || {})) {
    out[key] = key in base ? merge(base[key], value) : value;
  }
  return out;
}

function load() {
  if (!storage) return structuredClone(DEFAULTS);
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    return merge(structuredClone(DEFAULTS), JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export const state = load();
const listeners = new Set();

export function save() {
  if (storage) {
    try {
      storage.setItem(KEY, JSON.stringify(state));
    } catch { /* quota or private mode: keep running in memory */ }
  }
  for (const fn of listeners) fn(state);
}

export function patch(mutator) {
  mutator(state);
  save();
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function reset() {
  Object.assign(state, structuredClone(DEFAULTS));
  save();
}
