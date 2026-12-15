import { h, toast } from '../core/ui.js';
import { S, save, award } from '../core/store.js';
import { sfx } from '../core/fx.js';
import { say } from '../core/mascot.js';
import { createBoard } from '../games/circuit.js';
import { houseLab } from '../games/house.js';
import { cityLab } from '../games/grid.js';
import { tycoonGame } from '../games/biz.js';
import { go } from '../main.js';

export const LABS = {};
export function registerLab(id, def) { LABS[id] = def; }
registerLab('house', { run: houseLab });
registerLab('city', { run: cityLab });
registerLab('tycoon', { run: v => { v.append(h('h2', '🏆 Solar Tycoon')); tycoonGame(v, {}, () => { toast('👑 Tycoon run complete.'); go('#/sandbox'); }); } });

export function sandboxScreen(view, which) {
  if (which === 'circuit') return circuitLab(view);
  if (which && LABS[which]) return LABS[which].run(view);
  view.append(h('h1', '🧪 Sandbox'), say('No quizzes, no goals. Just play and experiment. Break things here so you never break them at home. 😄', 'happy', 56), h('div', { style: { height: '14px' } }));
  const labs = [
    { id: 'circuit', e: '🔌', n: 'Circuit Lab', d: 'Batteries, bulbs, switches, LEDs, motors, fuses. Build anything.', open: true },
    { id: 'house', e: '🏠', n: 'House Lab', d: 'Plug in appliances, wire circuits, trip breakers.', need: 6 },
    { id: 'city', e: '🌆', n: 'City Grid Lab', d: 'Place power plants and keep a city lit, day and night.', need: 13 },
    { id: 'tycoon', e: '🏆', n: 'Solar Tycoon', d: 'Replay the final challenge. Can you beat your best?', need: 19 },
  ];
  const list = h('div.list');
  labs.forEach(l => {
    const built = l.open || LABS[l.id];
    const unlocked = l.open || (S.levels[l.need]?.status);
    list.appendChild(h('button.li', { style: built && unlocked ? {} : { opacity: .6 }, onclick: () => {
      if (!built) { toast('🚧 This lab is being built right now.'); return; }
      if (!unlocked) { toast(`🔒 Finish level ${l.need} to unlock the ${l.n}.`); return; }
      sfx('tap'); go('#/sandbox/' + l.id);
    } }, h('span.le', l.e), h('div.lx', h('b', l.n), h('span', l.d)), h('span', built ? (unlocked ? '▶️' : '🔒') : '🚧')));
  });
  view.appendChild(list);
}

function circuitLab(view) {
  const wide = innerWidth > 700;
  const cols = wide ? 6 : 4, rows = wide ? 4 : 4;
  view.append(h('div.row', { style: { justifyContent: 'space-between', marginBottom: '8px' } }, h('h2', { style: { margin: 0 } }, '🔌 Circuit Lab'), h('button.btn.small.ghost', { style: { flex: 'none' }, onclick: () => { b.clear(); sfx('whoosh'); } }, '🧽 Clear')));
  let litBefore = 0, shortBefore = false;
  const inf = Infinity;
  const b = createBoard({
    cols, rows, sandbox: true,
    tray: { battery: inf, bulb: inf, wire: inf, switch: inf, led: inf, resistor: inf, motor: inf, fuse: inf },
    onChange: (s) => {
      const lit = Object.values(s.bulbs).filter(x => x > 0.05).length;
      if (lit > litBefore) { S.sandbox.bulbsLit += lit - litBefore; save(); if (S.sandbox.bulbsLit >= 5) award('scientist'); }
      litBefore = lit;
      if (s.short && !shortBefore) { S.sandbox.shorts++; save(); award('oops'); }
      shortBefore = s.short;
    },
  });
  view.append(b.el,
    h('div.card.small', { style: { marginTop: '12px' } },
      h('b', 'Try these experiments:'),
      h('ul', { style: { margin: '6px 0 0', paddingLeft: '20px' } },
        h('li', 'Put 2 batteries in series with one bulb. What happens?'),
        h('li', 'Make an LED glow. Then flip it. LEDs only work one way.'),
        h('li', 'Add a resistor in front of the LED. Dimmer, but safer.'),
        h('li', 'Flip a battery next to a motor to reverse the spin.'),
        h('li', 'Make a short circuit with a fuse in the loop. The fuse melts to protect the battery.'))),
    h('p.small.muted', 'Each battery is a 2×AA pack (3 V). Bulbs are 2.5 V 0.3 A flashlight bulbs. Tap a part on the board to flip, switch or remove it.'),
    h('div.card.small', h('b', 'Real world: '), 'The numbers under the board come from a real circuit solver (Ohm\'s law and Kirchhoff\'s laws). Two simplifications: each bulb keeps its hot resistance (about 10 Ω; a real filament is under 1 Ω when cold), and the LED has no burn-out limit here. On a real bench, always add a resistor in front of an LED.'));
}
