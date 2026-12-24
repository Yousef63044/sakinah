import { el, arDigits, vibrate, toast } from '../util.js';
import { icon } from '../icons.js';
import { qibla } from '../api.js';
import { angleDelta } from '../shared/qibla.js';

function buildCompass() {
  const dial = el('div', { class: 'compass__dial' });

  for (let deg = 0; deg < 360; deg += 6) {
    const major = deg % 30 === 0;
    dial.append(el('div', { style: { position: 'absolute', inset: '0', transform: `rotate(${deg}deg)` } },
      el('span', {
        style: {
          position: 'absolute', top: major ? '10px' : '12px', left: '50%',
          width: major ? '2px' : '1px', height: major ? '12px' : '6px',
          marginLeft: major ? '-1px' : '-0.5px',
          background: major ? 'var(--line-2)' : 'var(--line)',
          borderRadius: '2px',
        },
      })));
  }

  for (const [label, deg] of [['شمال', 0], ['شرق', 90], ['جنوب', 180], ['غرب', 270]]) {
    dial.append(el('div', { style: { position: 'absolute', inset: '0', transform: `rotate(${deg}deg)` } },
      el('span', {
        style: {
          position: 'absolute', top: '30px', left: '50%', transform: 'translateX(-50%)',
          fontSize: '.7rem', fontWeight: '700', color: 'var(--text-2)', letterSpacing: '0.02em',
        },
        text: label,
      })));
  }

  const needle = el('div', { class: 'compass__needle' },
    el('div', { class: 'needle-arm' }),
    el('div', { class: 'needle-tip' }, el('span', { class: 'kaaba-mark' })),
  );

  const face = el('div', { class: 'compass', id: 'compass' },
    dial, needle, el('div', { class: 'compass__hub' }), el('div', { class: 'compass__index' }),
  );
  return { face, dial, needle };
}

export default async function qiblaView(ctx) {
  const { lat, lng } = ctx.state.location;
  let data = null;
  try {
    data = await qibla({ lat, lng });
  } catch { data = null; }

  const bearing = data ? data.direction : 0;
  const { face, dial, needle } = buildCompass();

  const degOut = el('div', { class: 'qibla-deg', text: `${arDigits(Math.round(bearing))}°` });
  const status = el('div', { class: 'small muted', style: { marginTop: '4px' }, text: 'زاوية القبلة من الشمال الحقيقي' });

  const enableBtn = el('button', { class: 'btn btn--gold btn--block', type: 'button', style: { marginTop: '14px' } },
    icon('qibla'), 'تشغيل البوصلة');

  let heading = null;
  let display = 0;
  let frame = null;
  let detach = null;
  let aligned = false;

  function draw() {
    const target = heading === null ? 0 : heading;
    display += angleDelta(display, target) * 0.18;
    dial.style.transform = `rotate(${-display}deg)`;
    needle.style.transform = `rotate(${bearing - display}deg)`;
    const off = Math.abs(angleDelta(display, bearing));
    const isAligned = heading !== null && off < 4;
    if (isAligned !== aligned) {
      aligned = isAligned;
      face.classList.toggle('is-aligned', aligned);
      if (aligned) {
        vibrate([12, 40, 12]);
        toast('أنت في اتجاه القبلة');
      }
    }
    frame = requestAnimationFrame(draw);
  }

  function onHeading(value) {
    heading = value;
    status.textContent = `الهاتف متجه إلى ${arDigits(Math.round(value))}° · أدره حتى تصبح الكعبة في الأعلى`;
  }

  function listen() {
    const handler = (event) => {
      if (typeof event.webkitCompassHeading === 'number' && event.webkitCompassHeading >= 0) {
        onHeading(event.webkitCompassHeading);
      } else if (typeof event.alpha === 'number') {
        onHeading((360 - event.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientationabsolute', handler, true);
    window.addEventListener('deviceorientation', handler, true);
    detach = () => {
      window.removeEventListener('deviceorientationabsolute', handler, true);
      window.removeEventListener('deviceorientation', handler, true);
    };
  }

  enableBtn.addEventListener('click', async () => {
    const api = window.DeviceOrientationEvent;
    if (api && typeof api.requestPermission === 'function') {
      try {
        const permission = await api.requestPermission();
        if (permission !== 'granted') {
          status.textContent = 'لم يُسمح بالوصول للبوصلة — استخدم الزاوية المكتوبة أعلاه.';
          return;
        }
      } catch {
        status.textContent = 'تعذّر تشغيل البوصلة على هذا الجهاز.';
        return;
      }
    }
    listen();
    enableBtn.remove();
    status.textContent = 'حرّك الهاتف على شكل رقم ٨ لمعايرة البوصلة.';
  });

  frame = requestAnimationFrame(draw);
  ctx.onLeave(() => {
    cancelAnimationFrame(frame);
    if (detach) detach();
  });

  const root = el('div');
  root.append(
    el('div', { class: 'card', style: { padding: '20px 16px 22px' } },
      face,
      el('div', { class: 'qibla-readout' }, degOut, status, enableBtn),
    ),
    el('div', { class: 'stat-grid', style: { marginTop: '14px' } },
      el('div', { class: 'stat' }, el('b', { text: arDigits(Math.round(data?.distanceKm ?? 0)) }), el('span', { text: 'كم إلى مكة' })),
      el('div', { class: 'stat' }, el('b', { text: `${arDigits(lat.toFixed(2))}°` }), el('span', { text: 'خط العرض' })),
      el('div', { class: 'stat' }, el('b', { text: `${arDigits(lng.toFixed(2))}°` }), el('span', { text: 'خط الطول' })),
    ),
    el('div', { class: 'notice', style: { marginTop: '14px' } },
      icon('info'),
      el('div', { text: 'تعتمد دقة البوصلة على مغناطيسية الهاتف؛ ابتعد عن المعادن والأجهزة قبل الاعتماد عليها. الزاوية محسوبة من موقعك الحالي إلى الكعبة، ويمكنك التحقق منها بمقارنة الشمال على الخريطة.' }),
    ),
  );
  return root;
}
