/* Inline line icons. Stroke-based, 24x24, currentColor. */
const PATHS = {
  today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/>',
  fajr: '<path d="M3 18h18M7.5 14.5a4.5 4.5 0 0 1 9 0"/><path d="M12 4v3M5.6 7.6l1.4 1.4M18.4 7.6L17 9"/>',
  sunrise: '<path d="M3 18h18M7.5 14.5a4.5 4.5 0 0 1 9 0"/><path d="M12 8V3M9.2 5.4L12 2.6l2.8 2.8"/>',
  dhuhr: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/>',
  asr: '<circle cx="12" cy="13" r="3.6"/><path d="M3 18h18M12 3v2M5 6l1.5 1.5M19 6l-1.5 1.5"/>',
  maghrib: '<path d="M3 18h18M7.5 14.5a4.5 4.5 0 0 1 9 0"/><path d="M12 3v5M9.2 5.8L12 8.6l2.8-2.8"/>',
  isha: '<path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a6.9 6.9 0 0 0 11.1 11.1Z"/><path d="M17 4.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  quran: '<path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H19v15.5H6.2A2.2 2.2 0 0 0 4 20.7Z"/><path d="M4 20.7A2.2 2.2 0 0 1 6.2 18.5H19V21H6.2A2.2 2.2 0 0 1 4 20.7Z"/><path d="M9 7.5h6"/>',
  adhkar: '<circle cx="12" cy="4.6" r="1.7"/><circle cx="7.4" cy="7.4" r="1.7"/><circle cx="4.6" cy="12" r="1.7"/><circle cx="7.4" cy="16.6" r="1.7"/><circle cx="12" cy="19.4" r="1.7"/><circle cx="16.6" cy="16.6" r="1.7"/><circle cx="19.4" cy="12" r="1.7"/><path d="M12 6.3v11.4"/>',
  tasbih: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3.4"/><path d="M12 3.6v2.2"/>',
  qibla: '<circle cx="12" cy="12" r="8.6"/><path d="M15.4 8.6l-2.1 4.7-4.7 2.1 2.1-4.7z"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  location: '<path d="M12 21s6.6-6.1 6.6-10.6A6.6 6.6 0 0 0 5.4 10.4C5.4 14.9 12 21 12 21Z"/><circle cx="12" cy="10.3" r="2.4"/>',
  check: '<path d="M4.5 12.5l4.6 4.6L19.5 6.8"/>',
  share: '<path d="M12 15V4M8.5 7.5L12 4l3.5 3.5"/><path d="M5 13v6.5h14V13"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 9V5.4A2.4 2.4 0 0 0 12.6 3H5.4A2.4 2.4 0 0 0 3 5.4v7.2A2.4 2.4 0 0 0 5.4 15H9"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v5a1.6 1.6 0 0 1-1.6 1.6H5A1.6 1.6 0 0 1 3.4 19V7.6A1.6 1.6 0 0 1 5 6h5"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4M12 7.9v.2"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.4h-4.4"/>',
  back: '<path d="M9.5 6l6 6-6 6"/>',
  star: '<path d="M12 3.4l2.5 5.6 6.1.6-4.6 4 1.4 6-5.4-3.2-5.4 3.2 1.4-6-4.6-4 6.1-.6z"/>',
  moon: '<path d="M20.4 14.6A8.6 8.6 0 1 1 9.3 3.5a6.9 6.9 0 0 0 11.1 11.1Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/>',
  play: '<path d="M7 4.6l12 7.4-12 7.4z"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
};

export function icon(name, size = 22) {
  const body = PATHS[name] || PATHS.info;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = body;
  return svg;
}

export const PRAYER_ICONS = {
  fajr: 'fajr', sunrise: 'sunrise', dhuhr: 'dhuhr', asr: 'asr', maghrib: 'maghrib', isha: 'isha',
};
