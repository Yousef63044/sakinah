import { el, arDigits, toast, vibrate, todayISO } from '../util.js';
import { icon } from '../icons.js';
import { salawatData } from '../data.js';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';

export default async function salawatView(ctx) {
  const data = await salawatData();
  let formIndex = 0;
  const today = todayISO(TZ);

  if (ctx.state.salawat.day !== today) {
    ctx.patch((s) => { s.salawat.day = today; s.salawat.count = 0; });
  }

  const root = el('div');
  const pad = (n) => arDigits(String(n).padStart(2, '0'));
  const countOut = el('div', { class: 'tap-count', text: pad(ctx.state.salawat.count) });
  const totalOut = el('div', { class: 'tap-target', text: `الإجمالي ${arDigits(ctx.state.salawat.total || 0)}` });

  const circle = el('button', {
    class: 'tap-circle', type: 'button', 'aria-label': 'الصلاة على النبي',
    on: {
      click: () => {
        ctx.patch((s) => { s.salawat.count += 1; s.salawat.total = (s.salawat.total || 0) + 1; });
        countOut.textContent = pad(ctx.state.salawat.count);
        totalOut.textContent = `الإجمالي ${arDigits(ctx.state.salawat.total)}`;
        vibrate(10);
      },
    },
  },
  el('div', { class: 'tap-circle__inner' },
    countOut,
    totalOut,
    el('div', { class: 'small muted', style: { marginTop: '6px' }, text: 'اليوم' }),
  ));

  const formHost = el('div', { class: 'card', style: { padding: '18px', marginTop: '16px' } });
  function renderForm() {
    const form = data.forms[formIndex];
    formHost.replaceChildren(
      el('div', { class: 'hero__label', text: 'صيغة الصلاة على النبي ﷺ' }),
      el('div', { class: 'adhkar-text', style: { marginTop: '8px' }, text: form.arabic }),
      el('div', { class: 'adhkar-foot' },
        el('a', { href: form.url, target: '_blank', rel: 'noopener' }, icon('external', 13), `حصن المسلم ${arDigits(form.id.replace('hisn-', ''))}`),
        el('span', { class: 'small', style: { flex: '1', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: form.shortRef ? `تخريج: ${form.shortRef}` : '' }),
      ),
    );
  }
  renderForm();

  const switcher = el('div', { class: 'seg', style: { marginTop: '10px' } },
    ...data.forms.map((form, i) => el('button', {
      type: 'button', 'aria-pressed': String(i === formIndex),
      on: { click: () => { formIndex = i; renderForm(); switcher.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); } },
    }, i === 0 ? 'الصيغة الأولى' : 'الصيغة الثانية')),
  );

  root.append(
    el('div', { class: 'tasbih' }, circle,
      el('div', { class: 'tap-dhikr', text: 'اضغط للصلاة على النبي ﷺ' })),
    switcher,
    formHost,
    el('div', { class: 'section-head' }, el('h2', { text: 'فضل الصلاة عليه ﷺ' })),
    el('div', { class: 'card', style: { padding: '6px 14px' } },
      data.virtues.map((v) => el('div', { style: { padding: '12px 0', borderBottom: '1px solid var(--line)' } },
        el('div', { class: 'adhkar-text', style: { fontSize: '1.02rem' }, text: v.arabic }),
        el('div', { class: 'small muted', style: { marginTop: '8px', display: 'flex', justifyContent: 'space-between', gap: '8px' } },
          el('span', { style: { flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: v.shortRef ? `تخريج: ${v.shortRef}` : '' }),
          el('a', { href: v.url, target: '_blank', rel: 'noopener', 'aria-label': 'المصدر' }, icon('external', 13)),
        ),
      )),
    ),
    el('div', { class: 'footer-note' }, 'الصيغ والفضائل من «حصن المسلم» بترقيمه المنشور على sunnah.com.'),
  );
  return root;
}
