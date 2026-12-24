import { el, arDigits, toast, vibrate, todayISO } from '../util.js';
import { icon } from '../icons.js';
import { tasbihData } from '../data.js';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
const clockOf = (ts) => {
  const d = new Date(ts);
  return arDigits(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`);
};

export default async function tasbihView(ctx) {
  const data = await tasbihData();
  const presets = data.presets;
  let preset = presets.find((p) => p.id === ctx.state.tasbih.preset) || presets[0];
  let count = 0;

  const root = el('div');

  const pad = (n) => arDigits(String(n).padStart(2, '0'));
  const countOut = el('div', { class: 'tap-count', text: pad(0) });
  const targetOut = el('div', { class: 'tap-target', text: '' });
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('class', 'ring');
  ring.setAttribute('viewBox', '0 0 100 100');
  ring.innerHTML = '<circle cx="50" cy="50" r="47" fill="none" stroke="var(--line)" stroke-width="2"/>' +
    '<circle id="tasbih-ring" cx="50" cy="50" r="47" fill="none" stroke="var(--gold)" stroke-width="2.5" ' +
    'pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" stroke-linecap="round"/>';

  const circle = el('button', {
    class: 'tap-circle', type: 'button', 'aria-label': 'عدّ التسبيح',
    on: { click: () => bump() },
  }, ring, el('div', { class: 'tap-circle__inner' }, countOut, targetOut));

  const dhikrText = el('div', { class: 'tap-dhikr', text: preset.arabic });
  const citation = el('div', { class: 'small muted', style: { textAlign: 'center', fontSize: '.72rem' }, text: preset.shortRef ? `تخريج: ${preset.shortRef}` : 'حصن المسلم' });

  function targetValue() {
    return Number(ctx.state.tasbih.target) || 0;
  }

  function paint() {
    countOut.textContent = pad(count);
    const target = targetValue();
    targetOut.textContent = target ? `من ${arDigits(target)}` : 'بلا حد';
    const pct = target ? Math.min(100, (count / target) * 100) : 0;
    const ringEl = circle.querySelector('#tasbih-ring');
    if (ringEl) {
      ringEl.setAttribute('stroke-dashoffset', String(100 - pct));
      ringEl.setAttribute('stroke-linecap', pct > 0 ? 'round' : 'butt');
    }
  }

  function saveSession(finalCount) {
    if (finalCount <= 0) return;
    ctx.patch((s) => {
      s.tasbih.total = (s.tasbih.total || 0) + finalCount;
      s.tasbih.sessions = [
        { id: Date.now(), preset: preset.id, label: preset.label, count: finalCount, at: Date.now() },
        ...(s.tasbih.sessions || []),
      ].slice(0, 12);
    });
    renderSessions();
  }

  function bump() {
    count += 1;
    vibrate(8);
    const target = targetValue();
    if (target && count === target) {
      vibrate([18, 60, 18]);
      toast(`تمّت ${arDigits(target)} تسبيحة`);
      saveSession(count);
      count = 0;
    }
    paint();
  }

  const sessionsHost = el('div');
  function renderSessions() {
    const sessions = ctx.state.tasbih.sessions || [];
    sessionsHost.replaceChildren(
      el('div', { class: 'section-head' }, el('h2', { text: 'الجلسات المحفوظة' }),
        el('span', { text: `${pad(ctx.state.tasbih.total || 0)} إجمالاً` })),
      sessions.length
        ? el('div', {}, sessions.slice(0, 6).map((session) => el('div', { class: 'session' },
            el('div', {},
              el('div', { style: { fontWeight: '600', fontSize: '.86rem' }, text: session.label || 'تسبيح' }),
              el('div', { class: 'small muted', text: `${clockOf(session.at)}` }),
            ),
            el('div', { class: 'session__count', text: `${pad(session.count)} ×` }),
          )))
        : el('div', { class: 'empty', style: { padding: '26px 10px' } },
            el('p', { class: 'small', text: 'لم تُحفظ جلسات بعد. أكمل العدد المحدد أو اضغط «حفظ الجلسة».' })),
    );
  }

  const presetRow = el('div', { class: 'preset-row preset-row--wrap' });
  function renderPresets() {
    presetRow.replaceChildren(...presets.map((p) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(p.id === preset.id),
      on: {
        click: () => {
          preset = p;
          dhikrText.textContent = p.arabic;
          citation.textContent = p.shortRef ? `تخريج: ${p.shortRef}` : 'حصن المسلم';
          ctx.patch((s) => { s.tasbih.preset = p.id; });
          renderPresets();
        },
      },
    }, p.label)));
  }

  const targetRow = el('div', { class: 'preset-row preset-row--wrap' });
  function renderTargets() {
    targetRow.replaceChildren(...[33, 99, 100, 0].map((value) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(targetValue() === value),
      on: {
        click: () => {
          ctx.patch((s) => { s.tasbih.target = value; });
          renderTargets();
          paint();
        },
      },
    }, value ? arDigits(value) : 'بلا حد')));
  }

  const actions = el('div', { style: { display: 'flex', gap: '8px', marginTop: '4px' } },
    el('button', {
      class: 'btn btn--ghost', type: 'button',
      on: { click: () => { if (count > 0) { saveSession(count); count = 0; paint(); toast('حُفظت الجلسة'); } } },
    }, icon('check', 17), 'حفظ الجلسة'),
    el('button', {
      class: 'btn btn--ghost', type: 'button',
      on: { click: () => { count = 0; paint(); } },
    }, icon('refresh', 17), 'تصفير'),
  );

  renderPresets();
  renderTargets();
  renderSessions();
  paint();

  root.append(
    el('div', { class: 'tasbih' },
      circle,
      dhikrText,
      citation,
      actions,
    ),
    el('div', { style: { marginTop: '8px' } }, presetRow),
    el('div', { style: { marginTop: '6px' } }, targetRow),
    sessionsHost,
    el('div', { class: 'section-head' }, el('h2', { text: 'من فضل الذكر' })),
    el('div', { class: 'card', style: { padding: '6px 14px' } },
      data.virtues.slice(0, 6).map((v) => el('div', { style: { padding: '12px 0', borderBottom: '1px solid var(--line)' } },
        el('div', { class: 'adhkar-text', style: { fontSize: '1.05rem' }, text: v.arabic }),
        el('div', { class: 'small muted', style: { marginTop: '8px', display: 'flex', justifyContent: 'space-between', gap: '8px' } },
          el('span', { style: { flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: v.shortRef ? `تخريج: ${v.shortRef}` : '' }),
          el('a', { href: v.url, target: '_blank', rel: 'noopener', 'aria-label': 'المصدر' }, icon('external', 13)),
        ),
      )),
    ),
    el('div', { class: 'footer-note' }, 'الأذكار والفضائل من «حصن المسلم» كما هي على sunnah.com.'),
  );
  return root;
}
