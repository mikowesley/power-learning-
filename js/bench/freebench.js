// Free bench: every part, the meter, the power supply, sunlight controls. No goals: build, measure, break things.
import { h } from '../core/ui.js';
import { openBench } from './board.js';
import { createMeter } from './meter.js';
import { psuPanel, sunPanel } from './tools.js';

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
    bench.el, psuBox, sunBox, h('h3.toolh', 'Multimeter'), meter.el);
  return { bench, meter };
}
