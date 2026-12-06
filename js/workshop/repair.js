// Phone repair shop (build 6): customers, a clock, a multimeter and three parts to swap.
import { h, toast } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { money } from './parts.js';

const PHONE_PARTS = {
  battery: { e: '🔋', n: 'Battery', cost: 15, price: 69 },
  port: { e: '🔌', n: 'Charging port', cost: 8, price: 59 },
  screen: { e: '📱', n: 'Screen', cost: 40, price: 129 },
};
// What the meter and your eyes find for each problem (good parts read normal values).
const CASES = {
  deadBattery: { fix: 'battery', who: '🧑‍🍳', name: 'Rosa', says: '"My phone won\'t turn on at all. Not even the charging logo."',
    look: 'Looks normal. No cracks, no bulges.', battery: { V: 0.4, note: '0.4 V. A healthy phone battery reads about 3.7 to 4.2 V. This one is deeply drained and won\'t hold a charge.' }, port: { R: 0.1 }, screen: { V: 0, note: '0 V at the screen connector: no power is getting there, because the battery is empty.' } },
  badPort: { fix: 'port', who: '👨‍🎓', name: 'Jamal', says: '"It works, but it won\'t charge anymore. The battery keeps dropping."',
    look: 'Lint packed in the charging port, and one pin looks bent.', battery: { V: 3.5, note: '3.5 V: low, but the battery itself is OK.' }, port: { R: Infinity, note: 'OL: no connection through the port. A broken pin means charging current can\'t get in.' }, screen: { V: 3.3, note: '3.3 V: the screen is getting power and working.' } },
  deadScreen: { fix: 'screen', who: '👵', name: 'Dot', says: '"It buzzes when I get a text, but the screen stays black."',
    look: 'A small crack in the corner of the glass.', battery: { V: 3.9, note: '3.9 V: a healthy battery.' }, port: { R: 0.1 }, screen: { V: 3.3, note: '3.3 V reaches the screen connector, so power is fine. The screen itself is dead.' } },
  swollen: { fix: 'battery', who: '🧔', name: 'Lee', says: '"The back of my phone is popping open. Is that bad?"', swollen: true,
    look: '⚠️ The battery is puffed up like a pillow! That\'s a swollen lithium battery. Don\'t press on it.', battery: { V: 3.9, note: '3.9 V. The voltage looks normal, but your eyes found the real problem: it\'s swollen.' }, port: { R: 0.1 }, screen: { V: 3.3, note: '3.3 V: the screen works.' } },
};
const GOOD = { battery: { V: 3.9, note: '3.9 V: a healthy battery.' }, port: { R: 0.1, note: '0.1 Ω: a clean path through the port.' }, screen: { V: 3.3, note: '3.3 V: power reaches the screen.' } };
const LESSONS = {
  badPort: { t: '🔥 Why do chargers get warm?', b: 'A charger turns 120 V AC from the wall into about 5 to 9 V DC. That conversion isn\'t perfect: roughly 10% to 20% of the energy turns into heat. Warm is normal. Too hot to touch is not.' },
  swollen: { t: '🎈 Why do batteries swell?', b: 'As a lithium battery ages, or gets too hot or overcharged, side reactions inside make gas. The gas has nowhere to go, so the soft pouch puffs up. A swollen battery can catch fire if it\'s punctured or charged.' },
};

export function createRepairShop({ onDone, onMiss }) {
  const order = [...['deadBattery', 'badPort', 'deadScreen'].sort(() => Math.random() - 0.5), 'swollen'];
  let i = 0, mode = 'V', reading = null, t0 = 0, timer = null, looked = false;
  const stats = { tips: 0, wrong: 0, waste: 0, profit: 0, fixed: 0, readings: 0 };
  const wrap = h('div.bench');
  const score = h('div.gridstat');
  const custEl = h('div');
  wrap.append(score, custEl);
  function drawScore() {
    score.innerHTML = '';
    score.append(h('div', h('b', `${i + 1 > 4 ? 4 : i + 1}/4`), h('span', 'customer')), h('div', h('b', money(stats.profit)), h('span', 'profit')), h('div', h('b', String(stats.tips)), h('span', 'tips')));
  }
  function start() {
    const C = CASES[order[i]];
    reading = null; looked = false; t0 = Date.now();
    custEl.innerHTML = '';
    const clock = h('div.bar', { style: { height: '12px' } }, h('i', { style: { width: '100%', background: 'linear-gradient(90deg,#4BE38A,#FFD23F)' } }));
    const meter = h('div.meterpanel');
    const status = h('div.statusline.info', 'Look, measure, then swap a part.');
    const phone = h('div.card.phonecase');
    const swaps = h('div.list');
    const swapHead = h('b', '🔧 Swap a part');
    custEl.append(
      h('div.card', h('div.row', h('span', { style: { fontSize: '2.6rem' } }, C.who), h('div', h('b', `${C.name} walks in`), h('div.small', C.says))), h('div.small.muted', { style: { marginTop: '6px' } }, '⏱️ Fix it in under 45 seconds for a tip'), clock),
      phone, meter, status, swapHead, swaps);
    const partBtn = (k) => h('button.phonepart', { 'data-p': k, onclick: () => measure(k) }, h('span', { style: { fontSize: '1.8rem' } }, PHONE_PARTS[k].e), h('span', PHONE_PARTS[k].n));
    phone.append(h('div.row', { style: { justifyContent: 'space-between', marginBottom: '8px' } }, h('b', '📱 Phone, opened up'), h('button.chip', { onclick: () => { looked = true; sfx('tap'); status.className = 'statusline ' + (C.swollen ? 'warn' : 'info'); status.textContent = '👀 ' + C.look; phone.classList.toggle('swollen', !!C.swollen); } }, '👀 Look closely')),
      h('div.phoneparts', partBtn('battery'), partBtn('port'), partBtn('screen')));
    function drawMeter() {
      meter.innerHTML = '';
      meter.append(h('div.meterbody', h('div.lcd', h('div.lcdval', reading ? reading.text : '- - -'), h('div.lcdunit', mode === 'V' ? 'VOLTS' : 'OHMS')),
        h('div.meterdial', ['V', 'Ω'].map(m => h('button.dialbtn' + (mode === m ? '.on' : ''), { 'aria-label': 'Meter mode ' + m, onclick: () => { mode = m; reading = null; sfx('click'); drawMeter(); } }, m)))),
        h('div.small.meterhint', reading?.note || 'Pick V or Ω, then tap a part in the phone.'));
    }
    function measure(k) {
      stats.readings++;
      const d = { ...GOOD[k], ...C[k] };
      if (mode === 'V') {
        if (k === 'port') reading = { text: '0.00', note: 'The port only has voltage while a charger is plugged in. Use Ω to test the port\'s connection.' };
        else reading = { text: d.V.toFixed(2), note: d.note || GOOD[k].note };
      } else {
        if (k === 'battery') reading = { text: '- - -', note: 'Never measure a battery in Ω mode. Use V.' };
        else if (k === 'screen') reading = { text: '- - -', note: 'The screen is tested by checking the voltage reaching it. Use V.' };
        else reading = { text: d.R === Infinity ? 'OL' : d.R.toFixed(1), note: d.R === Infinity ? d.note : GOOD.port.note };
      }
      sfx('click'); drawMeter();
    }
    Object.keys(PHONE_PARTS).forEach(k => swaps.appendChild(h('button.li', { 'data-swap': k, onclick: () => swap(k) }, h('span.le', PHONE_PARTS[k].e), h('div.lx', h('b', `Swap the ${PHONE_PARTS[k].n.toLowerCase()}`), h('span', `Part costs ${money(PHONE_PARTS[k].cost)} · you charge ${money(PHONE_PARTS[k].price)}`)), h('span', '🔧'))));
    function swap(k) {
      const P = PHONE_PARTS[k];
      if (k !== C.fix) {
        stats.wrong++; stats.waste += P.cost; stats.profit -= P.cost; drawScore();
        sfx('wrong'); buzz(30); onMiss?.();
        status.className = 'statusline warn'; status.textContent = `📵 Still broken! That ${P.n.toLowerCase()} was fine, and the part cost you ${money(P.cost)}. Measure first!`;
        return;
      }
      clearInterval(timer);
      const secs = Math.round((Date.now() - t0) / 1000);
      const tip = secs <= 45 ? 10 : 0;
      stats.fixed++; if (tip) stats.tips++;
      stats.profit += P.price - P.cost + tip; drawScore();
      sfx('win'); confetti(50); buzz([20, 30, 20]);
      status.className = 'statusline ok';
      status.textContent = `✅ The phone boots up! ${C.name} pays ${money(P.price)}${tip ? ` plus a ${money(tip)} tip for the ${secs}-second repair` : ''}. Your profit on this job: ${money(P.price - P.cost + tip)}.`;
      if (C.swollen) toast('⚠️ Swollen batteries go to a battery recycler, never in the trash.', 4000);
      swaps.remove(); swapHead.remove();
      const L = LESSONS[order[i]];
      if (L) custEl.appendChild(h('div.card', { style: { borderColor: 'var(--yellow)' } }, h('b', L.t), h('p.small', { style: { margin: '6px 0 0' } }, L.b)));
      const next = h('button.btn.green', { style: { marginTop: '6px' } }, i + 1 < order.length ? 'Next customer →' : 'Close the shop for the day →');
      next.onclick = () => { i++; if (i < order.length) start(); else onDone?.(stats); };
      custEl.appendChild(next);
      next.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    timer = setInterval(() => {
      if (!wrap.isConnected) return clearInterval(timer);
      const left = Math.max(0, 1 - (Date.now() - t0) / 45000);
      clock.firstChild.style.width = (left * 100) + '%';
      if (!left) { clock.firstChild.style.background = '#FF5A6A'; clearInterval(timer); }
    }, 250);
    drawMeter(); drawScore();
    api.current = C; api.looked = () => looked;
  }
  const api = {
    el: wrap,
    hint() {
      const C = api.current;
      if (C.swollen && !looked) { custEl.querySelector('.chip').classList.add('glowhint'); toast('💡 Tap "Look closely" first. Some problems you can see.'); return; }
      custEl.querySelector(`[data-swap="${C.fix}"]`)?.classList.add('glowhint');
      toast(`💡 The clues point to the ${PHONE_PARTS[C.fix].n.toLowerCase()}. Swap it!`);
    },
  };
  start();
  return api;
}
