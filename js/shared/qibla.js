/**
 * Great-circle bearing to the Kaaba.
 *
 * Kaaba coordinates as published by the AlAdhan qibla service
 * (https://aladhan.com/qibla-api): 21.4224779, 39.8251832.
 * tests/qibla.test.mjs checks this maths against AlAdhan's own answer.
 */
export const KAABA = { lat: 21.4224779, lng: 39.8251832 };

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

/** Initial bearing from (lat,lng) to the Kaaba, degrees clockwise from true north. */
export function bearingToKaaba(lat, lng) {
  const φ1 = toRad(lat);
  const φ2 = toRad(KAABA.lat);
  const Δλ = toRad(KAABA.lng - lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Distance in kilometres (haversine, mean Earth radius 6371.0088 km). */
export function distanceToKaaba(lat, lng) {
  const R = 6371.0088;
  const φ1 = toRad(lat);
  const φ2 = toRad(KAABA.lat);
  const Δφ = φ2 - φ1;
  const Δλ = toRad(KAABA.lng - lng);
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Shortest signed difference between two headings, in degrees (-180..180). */
export function angleDelta(from, to) {
  return ((to - from + 540) % 360) - 180;
}
