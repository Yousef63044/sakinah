import { el, arDigits, stripDiacritics, toast } from '../util.js';
import { icon } from '../icons.js';
import { quranIndex, surah } from '../data.js';

const REVELATION = { makki: 'مكية', madani: 'مدنية' };

function surahRow(info) {
  return el('a', { class: 'surah', href: `#/quran/${info.number}` },
    el('span', { class: 'surah__num', text: arDigits(info.number) }),
    el('span', {},
      el('span', { class: 'surah__name', text: info.name }),
      el('span', { class: 'surah__meta', text: `${REVELATION[info.revelation]} · ${arDigits(info.ayahs)} آية` }),
    ),
    el('span', { class: 'surah__count', text: arDigits(info.number) }),
  );
}

async function listView(ctx) {
  const index = await quranIndex();
  const root = el('div');
  const listHost = el('div');

  const search = el('input', {
    class: 'input',
    type: 'search',
    placeholder: 'ابحث عن سورة بالاسم أو الرقم',
    'aria-label': 'بحث في السور',
    style: { paddingInlineStart: '42px' },
  });

  const searchWrap = el('div', { style: { position: 'relative' } },
    el('div', { style: { position: 'absolute', insetInlineStart: '14px', top: '13px', color: 'var(--text-3)' } }, icon('quran', 18)),
    search,
  );

  function renderList(query = '') {
    const q = stripDiacritics(query.trim());
    const items = index.surahs.filter((info) => {
      if (!q) return true;
      const name = stripDiacritics(info.name);
      return name.includes(q) || String(info.number) === q || arDigits(info.number) === q;
    });
    listHost.replaceChildren(
      items.length
        ? el('div', { class: 'card', style: { padding: '6px' } }, items.map(surahRow))
        : el('div', { class: 'empty' }, el('h3', { text: 'لا نتائج' }), el('p', { class: 'small', text: 'جرّب كتابة اسم السورة دون تشكيل.' })),
    );
  }

  search.addEventListener('input', () => renderList(search.value));
  renderList();

  root.append(searchWrap, listHost);

  const last = ctx.state.quran.lastRead;
  if (last) {
    const info = index.surahs.find((s) => s.number === last.surah);
    if (info) {
      root.prepend(el('a', { class: 'card', href: `#/quran/${last.surah}/${last.ayah}`,
        style: { display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', marginBottom: '12px' } },
        el('div', { style: { width: '38px', height: '38px', borderRadius: '50%', background: 'var(--gold-dim)', display: 'grid', placeItems: 'center', color: 'var(--gold-strong)' } }, icon('quran', 18)),
        el('div', { style: { flex: '1' } },
          el('div', { class: 'small muted', text: 'متابعة القراءة' }),
          el('div', { style: { fontWeight: '700' }, text: `سورة ${info.name} · الآية ${arDigits(last.ayah)}` }),
        ),
        icon('back', 18),
      ));
    }
  }

  root.append(el('div', { class: 'footer-note' },
    el('div', { text: 'نص المصحف: مشروع تنزيل (Tanzil) — رواية حفص، الرسم العثماني، الإصدار ١.١' }),
    el('div', {}, el('a', { href: 'https://tanzil.net', target: '_blank', rel: 'noopener' }, 'tanzil.net')),
  ));
  return root;
}

async function readerView(ctx, number, targetAyah) {
  const [index, data] = await Promise.all([quranIndex(), surah(number)]);
  const info = index.surahs.find((s) => s.number === number);
  if (!info) throw new Error('سورة غير موجودة');

  const root = el('div');
  const scale = ctx.state.quran.fontSize || 1;

  const bar = el('div', {
    class: 'reader__toolbar',
    style: {
      position: 'sticky', top: 'calc(env(safe-area-inset-top) + 62px)', zIndex: '20',
      padding: '8px 4px', margin: '-4px -4px 6px',
      background: 'color-mix(in srgb, var(--bg) 88%, transparent)',
      backdropFilter: 'blur(14px)', borderRadius: '14px',
    },
  });
  const back = el('a', { class: 'icon-btn', href: '#/quran', 'aria-label': 'رجوع' }, icon('back'));
  const title = el('div', { style: { flex: '1', minWidth: '0' } },
    el('div', { style: { fontWeight: '700', fontSize: '.95rem' }, text: `سورة ${info.name}` }),
    el('div', { class: 'small muted', text: `${REVELATION[info.revelation]} · ${arDigits(info.ayahs)} آية` }),
  );
  const dec = el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'تصغير الخط' }, icon('minus', 18));
  const inc = el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'تكبير الخط' }, icon('plus', 18));
  bar.append(back, title, dec, inc);

  const body = el('div', { class: 'reader' });
  const textHost = el('div', { class: 'ayah-text', id: 'quran-text' });
  if (info.bismillah) body.append(el('div', { class: 'reader__bismillah', text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' }));

  let selected = null;
  const actions = el('div', {
    class: 'card', style: {
      display: 'none', position: 'sticky', bottom: 'calc(var(--tab-h) + 12px)', zIndex: '21',
      padding: '8px', gap: '6px', marginTop: '14px',
    },
  });

  const applyScale = (value) => {
    ctx.patch((s) => { s.quran.fontSize = value; });
    textHost.style.setProperty('--quran-scale', String(value));
  };
  dec.addEventListener('click', () => applyScale(Math.max(0.8, Math.round((ctx.state.quran.fontSize - 0.1) * 10) / 10)));
  inc.addEventListener('click', () => applyScale(Math.min(1.8, Math.round((ctx.state.quran.fontSize + 0.1) * 10) / 10)));
  textHost.style.setProperty('--quran-scale', String(scale));

  const savePosition = (ayah) => {
    ctx.patch((s) => { s.quran.lastRead = { surah: number, ayah, ts: Date.now() }; });
    toast(`حُفظ الموضع: ${info.name} · ${arDigits(ayah)}`);
  };

  data.ayahs.forEach((text, i) => {
    const n = i + 1;
    const span = el('span', {
      class: 'ayah', id: `ayah-${n}`, dataset: { n: String(n) },
      on: {
        click: () => {
          if (selected === n) {
            selected = null;
            actions.style.display = 'none';
            span.classList.remove('is-target');
            return;
          }
          selected = n;
          textHost.querySelectorAll('.ayah.is-target').forEach((node) => node.classList.remove('is-target'));
          span.classList.add('is-target');
          actions.style.display = 'flex';
          actions.replaceChildren(
            el('button', { class: 'chip', type: 'button', on: { click: () => savePosition(n) } }, icon('star', 16), 'حفظ الموضع'),
            el('button', {
              class: 'chip', type: 'button',
              on: {
                click: async () => {
                  const text2 = `${data.ayahs[n - 1]} (${info.name}: ${n})`;
                  try {
                    await navigator.clipboard.writeText(text2);
                    toast('نُسخت الآية');
                  } catch {
                    toast('تعذّر النسخ على هذا المتصفح');
                  }
                },
              },
            }, icon('copy', 16), 'نسخ'),
            el('button', {
              class: 'chip', type: 'button',
              on: {
                click: () => {
                  selected = null;
                  actions.style.display = 'none';
                  span.classList.remove('is-target');
                },
              },
            }, icon('close', 16), 'إلغاء'),
          );
        },
      },
    }, text, el('span', { class: 'ayah-marker', text: arDigits(n) }));
    textHost.append(span, document.createTextNode(' '));
  });

  body.append(textHost, actions);
  root.append(bar, body);

  if (targetAyah) {
    requestAnimationFrame(() => {
      const node = document.getElementById(`ayah-${targetAyah}`);
      if (node) {
        node.classList.add('is-target');
        node.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setTimeout(() => node.classList.remove('is-target'), 2400);
      }
    });
  }

  return root;
}

export default async function quranView(ctx) {
  const [first, second] = ctx.params;
  if (first) return readerView(ctx, Number(first), second ? Number(second) : null);
  return listView(ctx);
}
