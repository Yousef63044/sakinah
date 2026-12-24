import { el, arDigits, toast, vibrate, todayISO } from '../util.js';
import { icon } from '../icons.js';
import { adhkarData } from '../data.js';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';

const progressFor = (state, date, category) => state.adhkar?.[date]?.[category] || {};

function sourceLine(entry) {
  return el('div', { class: 'adhkar-foot' },
    el('a', {
      href: entry.url, target: '_blank', rel: 'noopener',
      title: 'المصدر على sunnah.com',
    }, icon('external', 13), `حصن المسلم ${arDigits(entry.ref)}`),
    el('span', { class: 'small', style: { flex: '1', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: entry.shortRef ? `تخريج: ${entry.shortRef}` : '' }),
  );
}

function adhkarCard(ctx, entry, categoryId, onChange) {
  const date = todayISO(TZ);
  const store = progressFor(ctx.state, date, categoryId);
  let count = store[entry.id] || 0;
  const target = entry.repeat || 1;

  const pad = (n) => arDigits(String(n).padStart(2, '0'));
  const counter = el('span', { class: 'badge', dir: 'ltr', text: `${pad(Math.min(count, target))}/${pad(target)}` });
  const fill = el('div', { class: 'progress-bar', style: { width: `${Math.min(100, (count / target) * 100)}%` } });

  const card = el('article', {
    class: `adhkar-card${count >= target ? ' is-done' : ''}`,
    tabindex: '0',
    role: 'button',
    'aria-label': `ذكر ${entry.ref}، ${target} مرة`,
  },
  el('div', { class: 'adhkar-text', text: entry.arabic }),
  sourceLine(entry),
  fill,
  );

  const foot = card.querySelector('.adhkar-foot');
  foot.append(counter);

  function setCount(next) {
    count = Math.max(0, Math.min(target, next));
    ctx.patch((s) => {
      s.adhkar[date] = s.adhkar[date] || {};
      s.adhkar[date][categoryId] = s.adhkar[date][categoryId] || {};
      s.adhkar[date][categoryId][entry.id] = count;
    });
    counter.textContent = `${pad(count)}/${pad(target)}`;
    fill.style.width = `${Math.min(100, (count / target) * 100)}%`;
    card.classList.toggle('is-done', count >= target);
    if (count >= target) vibrate([14, 40, 14]);
    onChange?.();
  }

  function bump() {
    if (count >= target) {
      setCount(0);
      return;
    }
    vibrate(10);
    setCount(count + 1);
  }

  card.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    bump();
  });
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      bump();
    }
  });

  if (target >= 10) {
    card.addEventListener('dblclick', (event) => {
      event.preventDefault();
      setCount(target);
    });
    foot.append(el('button', {
      class: 'chip', type: 'button', style: { marginInlineStart: '8px' },
      on: { click: (event) => { event.stopPropagation(); setCount(target); } },
    }, 'تم'));
  }

  return card;
}

async function categoryView(ctx, id) {
  const data = await adhkarData();
  const category = data.categories.find((c) => c.id === id);
  if (!category) throw new Error('قسم غير موجود');

  const root = el('div');
  const list = el('div');
  const date = todayISO(TZ);

  const header = el('div', { class: 'card', style: { padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '12px' } });
  const summary = el('div', { style: { flex: '1' } });

  function refreshSummary() {
    const store = progressFor(ctx.state, date, id);
    const done = category.entryIds.filter((entryId) => {
      const entry = data.entries[entryId];
      return (store[entryId] || 0) >= (entry.repeat || 1);
    }).length;
    summary.replaceChildren(
      el('div', { class: 'hero__label', text: category.subtitle }),
      el('div', { style: { fontWeight: '700', fontSize: '1.1rem', display: 'flex', gap: '8px', alignItems: 'baseline' } },
        el('span', { text: `${arDigits(done)} / ${arDigits(category.entryIds.length)}` }),
        el('span', { class: 'small muted', style: { fontWeight: '500' }, text: 'مكتمل' })),
    );
  }

  refreshSummary();
  header.append(
    el('a', { class: 'icon-btn', href: '#/adhkar', 'aria-label': 'رجوع' }, icon('back')),
    summary,
    el('button', {
      class: 'chip', type: 'button',
      on: {
        click: () => {
          ctx.patch((s) => {
            if (s.adhkar[date]) delete s.adhkar[date][id];
          });
          list.replaceChildren(...category.entryIds.map((entryId) =>
            adhkarCard(ctx, data.entries[entryId], id, refreshSummary)));
          refreshSummary();
          toast('أُعيد ضبط القسم');
        },
      },
    }, icon('refresh', 15), 'إعادة'),
  );

  list.append(...category.entryIds.map((entryId) => adhkarCard(ctx, data.entries[entryId], id, refreshSummary)));
  root.append(header, el('div', { style: { marginTop: '12px' } }, list));

  root.append(el('div', { class: 'notice', style: { marginTop: '16px' } },
    icon('info'),
    el('div', {}, 'الأذكار منقولة كما وردت في «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني، بترقيم الطبعة المنشورة على ',
      el('a', { href: 'https://sunnah.com/hisn', target: '_blank', rel: 'noopener', style: { color: 'var(--gold)' } }, 'sunnah.com'),
      '، ومعها تخريج الحديث كما في الأصل.'),
  ));
  return root;
}

async function indexView(ctx) {
  const data = await adhkarData();
  const date = todayISO(TZ);
  const root = el('div');

  for (const category of data.categories) {
    const store = progressFor(ctx.state, date, category.id);
    const done = category.entryIds.filter((id) => {
      const entry = data.entries[id];
      return (store[id] || 0) >= (entry.repeat || 1);
    }).length;
    const pct = Math.round((done / category.entryIds.length) * 100);
    root.append(el('a', {
      class: 'card', href: `#/adhkar/${category.id}`,
      style: { display: 'block', padding: '18px', marginBottom: '10px' },
    },
    el('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' } },
      el('div', { style: { fontWeight: '700', fontSize: '1.05rem' }, text: category.title }),
      el('div', { class: 'small muted', text: `${arDigits(done)}/${arDigits(category.entryIds.length)}` }),
    ),
    el('div', { class: 'small muted', style: { marginTop: '2px' }, text: category.subtitle }),
    el('div', { style: { height: '4px', borderRadius: '4px', background: 'var(--surface-2)', marginTop: '12px', overflow: 'hidden' } },
      el('div', { style: { height: '100%', width: `${pct}%`, background: 'var(--gold)', borderRadius: '4px', transition: 'width .3s ease' } }),
    ),
    ));
  }

  root.append(
    el('div', { class: 'section-head' }, el('h2', { text: 'المزيد' })),
    el('a', { class: 'card', href: '#/salawat', style: { display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 18px' } },
      icon('star', 20),
      el('div', { style: { flex: '1' } },
        el('div', { style: { fontWeight: '700' }, text: 'الصلاة على النبي ﷺ' }),
        el('div', { class: 'small muted', text: 'عدّاد متصل مع فضل الصلاة عليه' }),
      ),
      icon('back', 18),
    ),
    el('div', { class: 'footer-note' },
      el('div', { text: 'كل نص هنا مأخوذ من مصدره ومعه رقمه في الكتاب وتخريج الحديث.' }),
      el('div', {}, el('a', { href: 'https://sunnah.com/hisn', target: '_blank', rel: 'noopener' }, 'حصن المسلم على sunnah.com')),
    ),
  );
  return root;
}

export default async function adhkarView(ctx) {
  const [id] = ctx.params;
  return id ? categoryView(ctx, id) : indexView(ctx);
}
