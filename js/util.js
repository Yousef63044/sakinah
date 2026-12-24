/* Small DOM + formatting helpers. No framework, no build step. */

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'style') Object.assign(node.style, value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'on') for (const [evt, fn] of Object.entries(value)) node.addEventListener(evt, fn);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arDigits = (value) => String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);

export const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
export const AR_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/** "05:15" -> "٥:١٥ ص" (Egyptian convention: 12-hour clock with a marker). */
export function clock(hhmm, { period = true } = {}) {
  const [hRaw, m] = String(hhmm).split(':').map(Number);
  if (!Number.isFinite(hRaw) || !Number.isFinite(m)) return hhmm;
  const suffix = hRaw < 12 ? 'ص' : 'م';
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  const text = `${arDigits(h)}:${arDigits(String(m).padStart(2, '0'))}`;
  return period ? `${text} ${suffix}` : text;
}

export function duration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return {
    text: `${arDigits(String(h).padStart(2, '0'))}:${arDigits(String(m).padStart(2, '0'))}:${arDigits(String(s).padStart(2, '0'))}`,
    h, m, s,
  };
}

export function gregorian(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${arDigits(d)} ${AR_MONTHS[m - 1]} ${arDigits(y)}`;
}

export function weekday(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return AR_WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function vibrate(pattern = 12) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch { /* haptics are a nicety, never a failure */ }
}

export function toast(message, ms = 2000) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const node = el('div', { class: 'toast', role: 'status', text: message });
  root.append(node);
  setTimeout(() => {
    node.style.transition = 'opacity .25s ease, transform .25s ease';
    node.style.opacity = '0';
    node.style.transform = 'translateY(6px)';
    setTimeout(() => node.remove(), 260);
  }, ms);
}

export function debounce(fn, ms = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/** Removes Arabic diacritics so search works with plain letters. */
export function stripDiacritics(text) {
  return String(text)
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED\u08F0-\u08FF]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function formatNumber(n) {
  return arDigits(Number(n).toLocaleString('en-US'));
}

export function safeStorage() {
  try {
    const probe = '__sakinah__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

export const todayISO = (timeZone) => {
  try {
    const parts = {};
    const dtf = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    });
    for (const part of dtf.formatToParts(new Date())) parts[part.type] = part.value;
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

export function addDaysISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}
