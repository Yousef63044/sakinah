/**
 * Prayer schedule maths. Pure functions, no DOM, no Node: the same code runs
 * in the browser, in the API layer and in the tests.
 *
 * AlAdhan returns wall-clock times ("05:15") for a named timezone. Turning
 * those into instants needs the zone offset for that exact date, which is what
 * zonedTimeToUtc does (Intl carries the full tz database, DST included).
 */

export const PRAYERS = [
  { key: 'fajr', name: 'الفجر', timeKey: 'fajr' },
  { key: 'sunrise', name: 'الشروق', timeKey: 'sunrise', info: true },
  { key: 'dhuhr', name: 'الظهر', timeKey: 'dhuhr' },
  { key: 'asr', name: 'العصر', timeKey: 'asr' },
  { key: 'maghrib', name: 'المغرب', timeKey: 'maghrib' },
  { key: 'isha', name: 'العشاء', timeKey: 'isha' },
];

export const FARD = PRAYERS.filter((p) => !p.info);

function tzOffsetMs(date, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = {};
  for (const part of dtf.formatToParts(date)) parts[part.type] = part.value;
  const hour = parts.hour === '24' ? '00' : parts.hour;
  const asUTC = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUTC - date.getTime();
}

/** "2026-07-01" + "05:15" in "Africa/Cairo" -> Date */
export function zonedTimeToUtc(dateISO, hhmm, timeZone) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  let ts = Date.UTC(y, m - 1, d, hh, mm, 0);
  for (let i = 0; i < 3; i++) {
    const offset = tzOffsetMs(new Date(ts), timeZone);
    const next = Date.UTC(y, m - 1, d, hh, mm, 0) - offset;
    if (next === ts) break;
    ts = next;
  }
  return new Date(ts);
}

/**
 * days: [{ dateISO, timings, timezone }]
 * Returns an ordered list of { key, name, hhmm, date, dateISO, info }.
 */
export function buildSchedule(days) {
  const out = [];
  for (const day of days) {
    if (!day?.timings) continue;
    const tz = day.timezone || 'UTC';
    for (const prayer of PRAYERS) {
      const hhmm = day.timings[prayer.timeKey];
      if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) continue;
      out.push({
        key: prayer.key,
        name: prayer.name,
        info: Boolean(prayer.info),
        hhmm,
        dateISO: day.dateISO,
        date: zonedTimeToUtc(day.dateISO, hhmm, tz),
      });
    }
  }
  return out.sort((a, b) => a.date - b.date);
}

/** The next entry strictly after `now`, plus the window it belongs to. */
export function nextPrayer(schedule, now = new Date()) {
  const index = schedule.findIndex((entry) => entry.date > now);
  if (index === -1) return null;
  const current = schedule[index];
  const previous = index > 0 ? schedule[index - 1] : null;
  const span = previous ? current.date - previous.date : 0;
  const elapsed = previous ? now - previous.date : 0;
  return {
    prayer: current,
    previous,
    msUntil: current.date - now,
    progress: span > 0 ? Math.min(1, Math.max(0, elapsed / span)) : 0,
    index,
  };
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/** Local calendar date in a given timezone, as YYYY-MM-DD. */
export function dateISOIn(timeZone, date = new Date()) {
  const parts = {};
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  for (const part of dtf.formatToParts(date)) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addDaysISO(dateISO, days) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}
