/* Loads the bundled JSON datasets once and keeps them in memory. */
const memo = new Map();

export function loadJson(path) {
  if (!memo.has(path)) {
    memo.set(
      path,
      fetch(path, { headers: { accept: 'application/json' } }).then((res) => {
        if (!res.ok) throw new Error(`Cannot load ${path}`);
        return res.json();
      }).catch((err) => {
        memo.delete(path);
        throw err;
      }),
    );
  }
  return memo.get(path);
}

export const quranIndex = () => loadJson('data/quran/index.json');
export const surah = (n) => loadJson(`data/quran/surah-${String(n).padStart(3, '0')}.json`);
export const adhkarData = () => loadJson('data/adhkar.json');
export const salawatData = () => loadJson('data/salawat.json');
export const tasbihData = () => loadJson('data/tasbih.json');
