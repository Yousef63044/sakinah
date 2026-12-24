import { el, clock, arDigits, duration, gregorian, weekday, todayISO, addDaysISO, toast } from '../util.js';
import { icon, PRAYER_ICONS } from '../icons.js';
import { cachedPrayerTimes, prayerTimes } from '../api.js';
import { buildSchedule, nextPrayer } from '../shared/prayer.js';
import { quranIndex, surah } from '../data.js';
import { installAvailable, promptInstall, isIos, isStandalone } from '../install.js';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';

function ring() {
  const wrap = el('div', {
    style: { position: 'relative', flex: '0 0 92px', width: '92px', height: '92px', display: 'grid', placeItems: 'center' },
  });
  const dial = el('div', { class: 'hero__ring', id: 'hero-ring', style: { '--p': '0' } });
  const badge = el('div', { style: { position: 'relative', color: 'var(--gold-strong)' } });
  wrap.append(dial, badge);
  return { wrap, badge };
}

function hero(data, next) {
  const node = el('section', { class: 'hero', 'aria-label': 'الصلاة القادمة' });
  const { wrap, badge } = ring();
  if (next) badge.append(icon(PRAYER_ICONS[next.prayer.key] || 'today', 26));

  const count = el('div', { class: 'hero__count', id: 'hero-count' });
  const name = el('div', { class: 'hero__name', text: next ? next.prayer.name : '—' });
  const time = el('div', { class: 'hero__time', text: next ? clock(next.prayer.hhmm) : '' });

  node.append(
    el('div', { class: 'hero__row' },
      el('div', { style: { flex: '1', minWidth: '0' } },
        el('div', { class: 'hero__label', text: next ? 'الصلاة القادمة' : 'المواقيت' }),
        name,
        time,
        count,
      ),
      wrap,
    ),
  );
  return node;
}

function prayerRow(entry, { isNext, isPast }) {
  const cls = ['prow'];
  if (isNext) cls.push('prow--next');
  if (isPast) cls.push('prow--past');
  if (entry.info) cls.push('prow--info');
  return el('div', { class: cls.join(' ') },
    el('div', { class: 'prow__icon' }, icon(PRAYER_ICONS[entry.key] || 'today', 17)),
    el('div', {},
      el('div', { class: 'prow__name', text: entry.name }),
      isNext ? el('div', { class: 'prow__meta', text: 'الوقت الحالي' }) : null,
    ),
    el('div', { class: 'prow__time', text: clock(entry.hhmm) }),
  );
}

async function ayahOfDay() {
  try {
    const index = await quranIndex();
    const dayNumber = Math.floor(Date.now() / 86_400_000);
    let target = (dayNumber * 7) % index.ayahCount;
    for (const info of index.surahs) {
      if (target < info.ayahs) {
        const data = await surah(info.number);
        return {
          surah: info,
          ayah: target + 1,
          text: data.ayahs[target],
        };
      }
      target -= info.ayahs;
    }
  } catch { /* offline and not cached yet */ }
  return null;
}

function salawatCard(ctx) {
  const { state, patch, navigate } = ctx;
  const today = todayISO(TZ);
  if (state.salawat.day !== today) {
    patch((s) => { s.salawat.day = today; s.salawat.count = 0; });
  }
  const count = el('b', { text: arDigits(state.salawat.count), style: { fontSize: '1.5rem', color: 'var(--gold-strong)' } });
  const btn = el('button', {
    class: 'card',
    type: 'button',
    style: { display: 'flex', alignItems: 'center', gap: '14px', width: '100%', padding: '16px 18px', textAlign: 'start' },
    'aria-label': 'عدّاد الصلاة على النبي',
  },
    el('div', { style: { flex: '1' } },
      el('div', { class: 'hero__label', text: 'الصلاة على النبي ﷺ' }),
      el('div', { class: 'tap-dhikr', style: { textAlign: 'start', marginTop: '4px' }, text: 'اللهم صلِّ على محمد وعلى آل محمد' }),
    ),
    el('div', {
      style: {
        display: 'grid', placeItems: 'center', gap: '0px', minWidth: '62px',
        padding: '8px 10px', borderRadius: '18px', background: 'var(--gold-dim)',
        border: '1px solid var(--line)',
      },
    }, count, el('div', { class: 'small muted', style: { fontSize: '.66rem' }, text: 'اليوم' })),
  );
  btn.addEventListener('click', () => navigate('/salawat'));
  return btn;
}

export default async function todayView(ctx) {
  const { lat, lng } = ctx.state.location;
  const method = ctx.state.method;
  const school = ctx.state.school;

  const root = el('div');
  const dateBar = el('div', {
    style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '2px 4px 0', fontSize: '.76rem', color: 'var(--text-3)' },
  });
  const heroSlot = el('div');
  const listSlot = el('div');
  const restSlot = el('div');
  root.append(dateBar, heroSlot, listSlot, restSlot);

  let schedule = [];
  let timer = null;
  let currentNext = null;
  let dataToday = null;

  function paint() {
    if (!dataToday) return;
    const now = new Date();
    const next = nextPrayer(schedule, now);
    currentNext = next;
    heroSlot.replaceChildren(hero(dataToday, next));
    const rows = schedule
      .filter((entry) => entry.dateISO === dataToday.date)
      .map((entry) => prayerRow(entry, {
        isNext: next?.prayer === entry,
        isPast: entry.date < now && next?.prayer !== entry,
      }));
    listSlot.replaceChildren(el('div', { class: 'card plist' }, rows));
    tick();
  }

  function tick() {
    const node = document.getElementById('hero-count');
    if (!node || !currentNext) return;
    const msLeft = currentNext.prayer.date - new Date();
    if (msLeft <= 0) {
      paint();
      return;
    }
    const parts = duration(msLeft);
    node.replaceChildren(
      document.createTextNode(parts.text),
      el('small', { text: 'متبقٍ' }),
    );
    const ring = document.getElementById('hero-ring');
    if (ring) {
      const total = currentNext.previous ? currentNext.prayer.date - currentNext.previous.date : 0;
      const elapsed = currentNext.previous ? new Date() - currentNext.previous.date : 0;
      const progress = total > 0 ? Math.min(1, Math.max(0, elapsed / total)) : 0;
      ring.style.setProperty('--p', String(progress * 100));
    }
  }

  function setDates(data) {
    const hijri = data.hijri;
    const hijriText = hijri
      ? `${hijri.weekday} ${arDigits(hijri.day)} ${hijri.month} ${arDigits(hijri.year)}هـ`
      : '';
    dateBar.replaceChildren(
      el('span', { text: hijriText }),
      el('span', { text: `${weekday(data.date)}، ${gregorian(data.date)}` }),
    );
    ctx.setSubtitle(ctx.state.location.label);
  }

  function offlineNotice(retry) {
    return el('div', { class: 'notice', style: { marginBottom: '12px' } },
      icon('info'),
      el('div', {},
        el('div', { text: 'أنت دون اتصال. هذه آخر مواقيت محفوظة على جهازك.' }),
        el('button', {
          class: 'btn btn--ghost', type: 'button', style: { marginTop: '8px', minHeight: '36px', padding: '0 14px' },
          on: { click: retry },
        }, icon('refresh'), 'تحديث'),
      ),
    );
  }

  async function load({ background = false } = {}) {
    const date = todayISO(TZ);
    if (!background) {
      const cached = cachedPrayerTimes({ lat, lng, date, method });
      if (cached) {
        dataToday = { ...cached, date };
        schedule = buildSchedule([{ dateISO: date, timings: cached.timings, timezone: cached.timezone }]);
        setDates(dataToday);
        paint();
      }
    }
    try {
      const [today, tomorrow, yesterday] = await Promise.all([
        prayerTimes({ lat, lng, date, method, school }),
        prayerTimes({ lat, lng, date: addDaysISO(date, 1), method, school }).catch(() => null),
        prayerTimes({ lat, lng, date: addDaysISO(date, -1), method, school }).catch(() => null),
      ]);
      dataToday = today;
      const days = [];
      if (yesterday) days.push({ dateISO: addDaysISO(date, -1), timings: yesterday.timings, timezone: yesterday.timezone });
      days.push({ dateISO: date, timings: today.timings, timezone: today.timezone });
      if (tomorrow) days.push({ dateISO: addDaysISO(date, 1), timings: tomorrow.timings, timezone: tomorrow.timezone });
      schedule = buildSchedule(days);
      setDates(today);
      paint();
      if (today.offline) {
        restSlot.prepend(offlineNotice(() => load()));
      } else if (restSlot.firstElementChild?.classList?.contains('notice')) {
        restSlot.firstElementChild.remove();
      }
    } catch {
      if (!dataToday) {
        heroSlot.replaceChildren(el('div', { class: 'card', style: { padding: '22px' } },
          el('h3', { text: 'لم نتمكن من جلب المواقيت', style: { marginBottom: '6px' } }),
          el('p', { class: 'small muted', text: 'تحقّق من الاتصال ثم أعد المحاولة. المواقيت المحفوظة تظهر تلقائياً عند توفرها.' }),
          el('button', { class: 'btn btn--gold', type: 'button', style: { marginTop: '14px' }, on: { click: () => load() } },
            icon('refresh'), 'إعادة المحاولة'),
        ));
      } else {
        toast('تعذّر تحديث المواقيت');
      }
    }
  }

  timer = setInterval(tick, 1000);
  ctx.onLeave(() => clearInterval(timer));

  await load();

  // Secondary content, loaded after the prayer card so the screen is useful immediately.
  const extras = el('div');
  extras.append(salawatCard(ctx));

  const ayah = await ayahOfDay();
  if (ayah) {
    extras.append(
      el('div', { class: 'section-head' }, el('h2', { text: 'آية اليوم' })),
      el('a', { class: 'card', href: `#/quran/${ayah.surah.number}/${ayah.ayah}`, style: { display: 'block', padding: '18px' } },
        el('div', { class: 'ayah-text', style: { fontSize: '1.35rem' }, text: ayah.text }),
        el('div', { class: 'small muted', style: { marginTop: '10px', textAlign: 'start' }, text: `سورة ${ayah.surah.name} · الآية ${arDigits(ayah.ayah)}` }),
      ),
    );
  }

  if (installAvailable() || (isIos() && !isStandalone())) {
    const card = el('div', { class: 'card', style: { padding: '16px 18px', display: 'flex', gap: '12px', alignItems: 'center' } },
      icon('star', 22),
      el('div', { style: { flex: '1' } },
        el('div', { style: { fontWeight: '700', fontSize: '.9rem' }, text: 'ثبّت سكينة على جهازك' }),
        el('div', { class: 'small muted', text: isIos() ? 'من زر المشاركة اختر «إضافة إلى الشاشة الرئيسية».' : 'تطبيق كامل يعمل دون إنترنت.' }),
      ),
    );
    if (installAvailable()) {
      card.append(el('button', {
        class: 'btn btn--gold', type: 'button',
        on: { click: async () => { if (await promptInstall()) toast('جارٍ التثبيت'); } },
      }, 'تثبيت'));
    }
    extras.append(el('div', { style: { marginTop: '14px' } }, card));
  }

  extras.append(el('div', { class: 'footer-note' },
    el('div', {}, 'المواقيت من ', el('a', { href: 'https://aladhan.com/prayer-times-api', target: '_blank', rel: 'noopener' }, 'AlAdhan'), ' بطريقة الهيئة المصرية العامة للمسح.'),
    el('div', {}, 'القرآن الكريم من ', el('a', { href: 'https://tanzil.net', target: '_blank', rel: 'noopener' }, 'مشروع تنزيل'), '.'),
  ));

  restSlot.append(extras);
  return root;
}
