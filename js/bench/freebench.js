// Free bench: every part, the meter, the power supply, sunlight controls. No goals: build, measure, break things.
import { h } from '../core/ui.js';
import { openBench } from './board.js';
import { createMeter } from './meter.js';
import { psuPanel, sunPanel } from './tools.js';
import { stripper, splicer, ppeBar } from './handtools.js';

export const FREE_DRAWER = ['wire', 'r100', 'r220', 'r330', 'r470', 'r1000', 'r10000', 'ledred', 'ledgreen', 'ledyellow', 'ledblue', 'ledwhite', 'c100', 'c470', 'c1000', 'c1000l', 'd4001', 'slide', 'button', 'buzzer', 'fuse', 'aa2', 'v9', 'li18650', 'psu', 'motor', 'panel'];
const COLORS = ['red', 'black', 'yellow', 'blue', 'green', 'orange', 'white'];

export function freeBench(view, { back } = {}) {
  document.body.classList.add('shop');
  const wrap = h('div.wk');
  view.append(wrap);
  let color = 0;
  const psuBox = h('div'), sunBox = h('div');
  const env = {};
  const bench = openBench({
    rows: 30, drawer: FREE_DRAWER, speeds: true, env,
    hint: 'Tap a part in the drawer, then tap two holes. Batteries, the supply, the motor and the solar panel sit in the tray: tap a hole for the red lead, then one for the black lead.',
    wireColor: () => COLORS[color++ % COLORS.length],
    onEdit: () => showTools(),
  });
  const meter = createMeter(bench);
  function showTools() {
    const psu = bench.partByCat('psu');
    if (psu && !psuBox.dataset.uid) { psuBox.dataset.uid = psu.uid; psuBox.replaceChildren(h('h3.toolh', 'Bench power supply'), psuPanel(bench, psu)); }
    if (!psu) { delete psuBox.dataset.uid; psuBox.replaceChildren(); }
    const pv = bench.partByCat('panel');
    if (pv && !sunBox.firstChild) sunBox.replaceChildren(h('h3.toolh', 'Sunlight on the panel'), sunPanel(env));
    if (!pv) { sunBox.replaceChildren(); env.irr = 1000; }
  }
  wrap.append(
    back ? h('button.bbtn.ghost', { onclick: back, style: { marginBottom: '6px' } }, '← Shop') : null,
    h('h1', 'Free bench'), h('p.sub', 'Every part, a real multimeter, real physics. Nothing here costs anything, so break things on purpose and watch what happens. Use the time buttons to fast-forward a battery running down.'),
    bench.el, psuBox, sunBox, h('h3.toolh', 'Multimeter'), meter.el, practice());
  return { bench, meter };
}

// Hand-tool practice: strip and solder an 18 AWG splice. Nothing is scored here.
function practice() {
  const box = h('div');
  const ppe = { glasses: false, esd: false };
  const start = () => {
    const out = h('div');
    const st = stripper({ awg: 18, color: 'red', target: [8, 11], onDone: () => { out.append(splicer({ awg: 18, ppe: () => ppe, onTry: k => { if (k === 'no-glasses') out.append(h('div.toolmsg.warn', 'Tip: put on safety glasses before you solder. In a job, forgetting costs you the safety mark.')); } }).el); } });
    box.replaceChildren(out);
    out.append(st.el);
    box.append(h('button.bbtn.ghost', { onclick: start, style: { marginTop: '6px' } }, 'Start over'));
  };
  const wrapEl = h('div', h('h3.toolh', 'Hand tools practice'), h('p.sub', 'Strip and solder a splice in 18 AWG wire. Try the wrong notch, a cold joint or forgetting the heat shrink, to see what happens.'), ppeBar(ppe), h('button.wbtn.sec', { 'data-act': 'practice', onclick: start }, 'Practice a splice'), box);
  return wrapEl;
}
