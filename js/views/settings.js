import { el, toast } from '../util.js';
import { icon } from '../icons.js';
import { state, patch } from '../store.js';
import { clearCache } from '../api.js';
import { installAvailable, promptInstall, isStandalone } from '../install.js';

const CITIES = [
  { label: 'الجيزة', lat: 30.0131, lng: 31.2089 },
  { label: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  { label: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
  { label: 'المنصورة', lat: 31.0409, lng: 31.3785 },
  { label: 'أسيوط', lat: 27.1809, lng: 31.1837 },
  { label: 'أسوان', lat: 24.0889, lng: 32.8998 },
];

const METHODS = [
  { id: 5, label: 'الهيئة المصرية العامة للمسح' },
  { id: 3, label: 'رابطة العالم الإسلامي' },
  { id: 4, label: 'جامعة أم القرى، مكة' },
  { id: 1, label: 'جامعة العلوم الإسلامية، كراتشي' },
  { id: 2, label: 'الجمعية الإسلامية لأمريكا الشمالية' },
  { id: 13, label: 'رئاسة الشؤون الدينية التركية' },
];

function closeSheet() {
  document.getElementById('sheet-root')?.replaceChildren();
  document.body.style.overflow = '';
}

function section(title, ...children) {
  return el('div', { style: { marginBottom: '20px' } },
    el('div', { class: 'hero__label', style: { marginBottom: '8px' }, text: title }),
    ...children,
  );
}

export function openSettings() {
  const host = document.getElementById('sheet-root');
  if (!host) return;
  document.body.style.overflow = 'hidden';

  const backdrop = el('div', { class: 'sheet-backdrop', on: { click: closeSheet } });
  const sheet = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'الإعدادات' });

  /* theme */
  const themeSeg = el('div', { class: 'seg' },
    ...[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']].map(([value, label]) =>
      el('button', {
        type: 'button', 'aria-pressed': String(state.theme === value),
        on: {
          click: (event) => {
            patch((s) => { s.theme = value; });
            document.documentElement.dataset.theme = value;
            event.currentTarget.parentElement.querySelectorAll('button')
              .forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
          },
        },
      }, label)),
  );

  /* location */
  const locLabel = el('div', { style: { fontWeight: '700', marginBottom: '8px' }, text: state.location.label });
  const cityRow = el('div', { class: 'preset-row' },
    ...CITIES.map((city) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(state.location.label === `${city.label}، مصر`),
      on: {
        click: () => {
          patch((s) => {
            s.location = { lat: city.lat, lng: city.lng, label: `${city.label}، مصر`, source: 'city' };
          });
          locLabel.textContent = `${city.label}، مصر`;
          toast(`تم تغيير الموقع إلى ${city.label}`);
        },
      },
    }, city.label)),
  );

  const geoBtn = el('button', {
    class: 'btn btn--ghost btn--block', type: 'button', style: { marginTop: '10px' },
    on: {
      click: () => {
        if (!navigator.geolocation) {
          toast('جهازك لا يدعم تحديد الموقع');
          return;
        }
        geoBtn.disabled = true;
        geoBtn.textContent = 'جارٍ تحديد موقعك…';
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            patch((s) => {
              s.location = {
                lat: Number(latitude.toFixed(4)),
                lng: Number(longitude.toFixed(4)),
                label: 'موقعي الحالي',
                source: 'gps',
              };
            });
            locLabel.textContent = 'موقعي الحالي';
            geoBtn.disabled = false;
            geoBtn.replaceChildren(icon('location'), 'استخدم موقعي الحالي');
            toast('تم تحديد موقعك');
          },
          () => {
            geoBtn.disabled = false;
            geoBtn.replaceChildren(icon('location'), 'استخدم موقعي الحالي');
            toast('لم نتمكن من قراءة موقعك — تأكد من السماح بالوصول');
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 },
        );
      },
    },
  }, icon('location'), 'استخدم موقعي الحالي');

  /* method + school */
  const methodSelect = el('select', {
    class: 'input',
    on: {
      change: (event) => {
        patch((s) => { s.method = Number(event.target.value); });
        toast('تم تغيير طريقة الحساب');
      },
    },
  }, ...METHODS.map((m) => el('option', { value: String(m.id), selected: state.method === m.id }, m.label)));

  const schoolSeg = el('div', { class: 'seg' },
    ...[['0', 'شافعي'], ['1', 'حنفي']].map(([value, label]) =>
      el('button', {
        type: 'button', 'aria-pressed': String(String(state.school) === value),
        on: {
          click: (event) => {
            patch((s) => { s.school = Number(value); });
            event.currentTarget.parentElement.querySelectorAll('button')
              .forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
          },
        },
      }, label)),
  );

  /* data */
  const clearBtn = el('button', {
    class: 'btn btn--ghost btn--block', type: 'button',
    on: {
      click: () => {
        clearCache();
        toast('مُسحت المواقيت المحفوظة — ستُجلب من جديد');
      },
    },
  }, icon('refresh'), 'مسح المواقيت المحفوظة');

  const installBlock = (!isStandalone() && installAvailable())
    ? el('button', {
        class: 'btn btn--gold btn--block', type: 'button', style: { marginBottom: '20px' },
        on: { click: async () => { if (await promptInstall()) toast('جارٍ التثبيت'); } },
      }, icon('star'), 'تثبيت التطبيق على الجهاز')
    : null;

  sheet.append(
    el('div', { class: 'sheet__grip' }),
    el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' } },
      el('div', { class: 'sheet__title', style: { margin: '0' }, text: 'الإعدادات' }),
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'إغلاق', on: { click: closeSheet } }, icon('close')),
    ),
    installBlock,
    section('المظهر', themeSeg),
    section('الموقع', locLabel, cityRow, geoBtn,
      el('p', { class: 'small muted', style: { marginTop: '8px' } },
        'يُستخدم الموقع لحساب المواقيت واتجاه القبلة على جهازك فقط، ولا يُرسل إلى أي جهة إلا كإحداثيات للطلب.')),
    section('طريقة حساب المواقيت', methodSelect,
      el('div', { style: { marginTop: '10px' } }, schoolSeg)),
    section('البيانات', clearBtn),
    section('عن التطبيق',
      el('p', { class: 'small muted' },
        'سكينة تطبيق يعمل دون إنترنت: المصحف والأذكار محفوظة داخل التطبيق، ومواقيت اليوم تُحفظ بعد أول تحميل.'),
      el('div', { class: 'small muted', style: { marginTop: '10px', lineHeight: '2' } },
        el('div', {}, 'القرآن: مشروع تنزيل — ', el('a', { href: 'https://tanzil.net', target: '_blank', rel: 'noopener', style: { color: 'var(--gold)' } }, 'tanzil.net')),
        el('div', {}, 'المواقيت والقبلة: ', el('a', { href: 'https://aladhan.com', target: '_blank', rel: 'noopener', style: { color: 'var(--gold)' } }, 'AlAdhan')),
        el('div', {}, 'الأذكار: حصن المسلم عبر ', el('a', { href: 'https://sunnah.com/hisn', target: '_blank', rel: 'noopener', style: { color: 'var(--gold)' } }, 'sunnah.com')),
      ),
    ),
  );

  host.replaceChildren(backdrop, sheet);

  const onKey = (event) => {
    if (event.key === 'Escape') {
      closeSheet();
      document.removeEventListener('keydown', onKey);
    }
  };
  document.addEventListener('keydown', onKey);
}
