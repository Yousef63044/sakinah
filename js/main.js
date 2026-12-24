import { state, patch, subscribe } from './store.js';
import { el, toast } from './util.js';
import { icon } from './icons.js';
import todayView from './views/today.js';
import quranView from './views/quran.js';
import adhkarView from './views/adhkar.js';
import tasbihView from './views/tasbih.js';
import qiblaView from './views/qibla.js';
import salawatView from './views/salawat.js';
import { openSettings } from './views/settings.js';

const ROUTES = {
  today: { label: 'اليوم', icon: 'today', view: todayView, title: 'سكينة' },
  quran: { label: 'القرآن', icon: 'quran', view: quranView, title: 'المصحف' },
  adhkar: { label: 'الأذكار', icon: 'adhkar', view: adhkarView, title: 'الأذكار' },
  tasbih: { label: 'المسبحة', icon: 'tasbih', view: tasbihView, title: 'المسبحة' },
  qibla: { label: 'القبلة', icon: 'qibla', view: qiblaView, title: 'القبلة' },
  salawat: { label: 'الصلاة على النبي', icon: 'star', view: salawatView, title: 'الصلاة على النبي', tab: 'adhkar' },
};

const TAB_ORDER = ['today', 'quran', 'adhkar', 'tasbih', 'qibla'];

const view = document.getElementById('view');
const topbar = document.getElementById('topbar');
const tabbar = document.getElementById('tabbar');

let cleanup = [];
let renderToken = 0;
let subtitle = '';

export const navigate = (path) => {
  if (location.hash === `#${path}`) render();
  else location.hash = `#${path}`;
};

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [id = 'today', ...params] = raw.split('/');
  return { id: ROUTES[id] ? id : 'today', params: params.filter(Boolean) };
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
}

function buildTabbar(activeId) {
  const activeTab = ROUTES[activeId]?.tab || activeId;
  tabbar.replaceChildren(
    ...TAB_ORDER.map((id) => {
      const route = ROUTES[id];
      const isActive = id === activeTab;
      const link = el(
        'a',
        {
          class: 'tab',
          href: `#/${id}`,
          'aria-current': isActive ? 'page' : null,
          on: { click: (event) => { event.preventDefault(); navigate(`/${id}`); } },
        },
        icon(route.icon, 22),
        el('span', { text: route.label }),
      );
      return link;
    }),
  );
}

function buildTopbar(route) {
  topbar.replaceChildren(
    el('div', { class: 'topbar__titles' },
      el('div', { class: 'topbar__title', text: route.title }),
      el('div', { class: 'topbar__sub', text: subtitle }),
    ),
    el('div', { class: 'topbar__actions' },
      el('button', {
        class: 'icon-btn',
        type: 'button',
        'aria-label': 'الإعدادات',
        on: { click: () => openSettings() },
      }, icon('settings')),
    ),
  );
}

const bootSkeleton = () => el('div', { class: 'boot' },
  el('div', { class: 'boot-mark' }),
  el('div', { class: 'boot-line' }),
);

function errorCard(error) {
  return el('div', { class: 'card', style: { padding: '22px' } },
    el('h3', { text: 'تعذّر تحميل هذه الصفحة', style: { marginBottom: '6px' } }),
    el('p', { class: 'small muted', text: String(error?.message || error || '') }),
    el('button', {
      class: 'btn btn--gold', type: 'button', style: { marginTop: '14px' },
      on: { click: () => render() },
    }, icon('refresh'), 'إعادة المحاولة'),
  );
}

async function render() {
  const token = ++renderToken;
  for (const fn of cleanup.splice(0)) {
    try { fn(); } catch { /* a failed teardown must not block the next view */ }
  }

  const { id, params } = parseHash();
  const route = ROUTES[id];
  subtitle = state.location.label;
  buildTabbar(id);
  buildTopbar(route);
  view.replaceChildren(bootSkeleton());

  const ctx = {
    params,
    navigate,
    state,
    patch,
    onLeave(fn) { cleanup.push(fn); },
    setSubtitle(text) {
      subtitle = text;
      const node = topbar.querySelector('.topbar__sub');
      if (node) node.textContent = text;
    },
    rerender() { render(); },
  };

  try {
    const node = await route.view(ctx);
    if (token !== renderToken) return;
    view.replaceChildren(node);
    node.classList.add('view-enter');
  } catch (err) {
    if (token !== renderToken) return;
    view.replaceChildren(errorCard(err));
  }
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* --- global wiring -------------------------------------------------------- */
applyTheme();
subscribe(() => applyTheme());

window.addEventListener('hashchange', render);
window.addEventListener('online', () => toast('عاد الاتصال'));
window.addEventListener('offline', () => toast('أنت الآن دون اتصال — البيانات المحفوظة تعمل'));

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') render();
});

/* Sticky topbar shadow */
window.addEventListener('scroll', () => {
  topbar.classList.toggle('is-stuck', window.scrollY > 6);
}, { passive: true });

/* --- install lifecycle ---------------------------------------------------- */
window.addEventListener('appinstalled', () => {
  patch((s) => { s.installed = true; });
  toast('تم تثبيت سكينة');
});

/* --- service worker ------------------------------------------------------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((registration) => {
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            toast('تحديث جاهز — أعد فتح التطبيق');
          }
        });
      });
    }).catch(() => { /* the app still works without a service worker */ });
  });
}

if (!location.hash) location.hash = '#/today';
render();
