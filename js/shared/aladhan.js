/**
 * Normalisation of the AlAdhan API payload.
 * Shared by the Node API layer (lib/routes.js) and the browser fallback
 * (public/js/api.js) so both produce exactly the same shape.
 *
 * AlAdhan: https://aladhan.com/prayer-times-api
 */

export const METHODS = {
  1: 'University of Islamic Sciences, Karachi',
  2: 'Islamic Society of North America',
  3: 'Muslim World League',
  4: 'Umm al-Qura University, Makkah',
  5: 'Egyptian General Authority of Survey',
  8: 'Gulf Region',
  9: 'Kuwait',
  10: 'Qatar',
  13: 'Diyanet İşleri Başkanlığı, Turkey',
};

export const DEFAULT_METHOD = 5;

const clean = (value) => String(value ?? '').replace(/\s*\([^)]*\)\s*$/, '').trim();

/** "05:15 (EET)" -> "05:15" */
export const cleanTime = clean;

export function normalizeTimings(payload) {
  const data = payload?.data;
  if (!data?.timings) throw new Error('Unexpected AlAdhan payload');
  const t = data.timings;
  const timings = {
    fajr: cleanTime(t.Fajr),
    sunrise: cleanTime(t.Sunrise),
    dhuhr: cleanTime(t.Dhuhr),
    asr: cleanTime(t.Asr),
    maghrib: cleanTime(t.Maghrib),
    isha: cleanTime(t.Isha),
    midnight: cleanTime(t.Midnight),
    lastThird: cleanTime(t.Lastthird),
  };
  const hijri = data.date?.hijri;
  const gregorian = data.date?.gregorian;
  return {
    timings,
    hijri: hijri
      ? {
          day: hijri.day,
          month: hijri.month?.ar || hijri.month?.en || '',
          monthEn: hijri.month?.en || '',
          year: hijri.year,
          weekday: hijri.weekday?.ar || '',
          designation: hijri.designation?.abbreviated || 'AH',
        }
      : null,
    gregorian: gregorian
      ? { date: gregorian.date, weekday: gregorian.weekday?.en || '' }
      : null,
    timezone: data.meta?.timezone || 'UTC',
    method: {
      id: Number(data.meta?.method?.id ?? DEFAULT_METHOD),
      name: data.meta?.method?.name || METHODS[DEFAULT_METHOD],
    },
    latitude: Number(data.meta?.latitude),
    longitude: Number(data.meta?.longitude),
  };
}

/** Builds the request URL for a single day. */
export function timingsUrl({ lat, lng, dateISO, method = DEFAULT_METHOD, school = 0 }) {
  const [y, m, d] = dateISO.split('-');
  const qs = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    method: String(method),
    school: String(school),
  });
  return `https://api.aladhan.com/v1/timings/${d}-${m}-${y}?${qs.toString()}`;
}
