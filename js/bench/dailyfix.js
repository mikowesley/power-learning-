// Daily Fix on the real bench: one broken LED circuit a day. Find the bad part with the meter, fix it.
import { h, seeded, hashStr } from '../core/ui.js';
import { S, save, addXP, addCoins, award, markPlayed, log, dayKey } from '../core/store.js';
import { benchSound } from '../core/fx.js';
import { CATALOG } from './parts.js';
import { createMeter } from './meter.js';
import { openBench } from './board.js';

const FAULTS = [
  { k: 'led', part: 'led', name: 'the LED (open inside: it reads OL both ways on the diode test)' },
  { k: 'res', part: 'res', name: 'the resistor (cracked open inside: OL on ohms)' },
  { k: 'wire', part: 'wire', name: 'the jumper wire (broken inside the insulation: no continuity)' },
  { k: 'switch', part: 'switch', name: 'the slide switch (its contact doesn\'t close)' },
  { k: 'flip', part: 'led', name: 'the LED, which was in backwards (long leg must go toward +)' },
];
export function dailyFixFor(key = dayKey()) {
  const rnd = seeded(hashStr('fix2' + key));
  return FAULTS[Math.floor(rnd() * FAULTS.length)];
}
export const dailyOpen = () => !!(S.workshop?.builds?.[3] || S.workshop?.jobs?.flashlight);

export function dailyFix(view, { back }) {
  document.body.classList.add('shop');
  const key = dayKey();
  const W = S.workshop ||= { builds: {} };
  const F = dailyFixFor(key);
  const wrap = h('div.wk');
  view.append(wrap);
  wrap.append(h('button.bbtn.ghost', { onclick: back, style: { marginBottom: '6px' } }, '← Workshop'), h('h1', 'Daily Fix'));
  if (W.daily?.[key]) {
    const t = new Date(), mins = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1) - t) / 60000);
    wrap.append(h('div.panel', h('h3', 'Today\'s repair is done.'), h('p.muted', `The next broken circuit arrives in ${Math.floor(mins / 60)} h ${mins % 60} min.`)));
    return;
  }
  wrap.append(h('p.sub', 'A customer\'s LED indicator board is dead. Power it, measure, find the one bad part and fix it. Measuring first is cheaper than swapping parts.'));
  const preset = [
    { cat: 'v9', slot: 0, a: 'L+:2', b: 'L-:2', s: { enabled: false } },
    { cat: 'slide', a: 'L+:3', b: 'a3', on: true },
    { cat: 'r330', a: 'b3', b: 'b6' },
    F.k === 'flip' ? { cat: 'ledred', a: 'c8', b: 'c6' } : { cat: 'ledred', a: 'c6', b: 'c8' },
    { cat: 'wire', a: 'a8', b: 'L-:8', color: 'black' },
  ];
  const bad = F.k === 'flip' ? null : preset.find(p => CATALOG[p.cat].type === (F.part === 'res' ? 'res' : F.part));
  if (bad) bad.fault = 'open';
  let swapped = 0, done = false;
  const bench = openBench({
    rows: 10, preset, drawer: ['r330', 'ledred', 'wire', 'slide'],
    hint: 'Tap the battery and switch it on. Then measure the voltage across each part: a part that is open inside has the full battery voltage across it.',
    onEdit: (kind, p) => { if (kind === 'remove' && p.preset0) swapped++; },
    onTick: b => {
      if (done || !b.poweredSources()) return;
      const sw = b.placed.find(p => CATALOG[p.cat].type === 'switch');
      if (sw && !sw.on) return;
      const I = b.placed.filter(p => CATALOG[p.cat].kind === 'led' && !p.s.burnt && !p.s.broken).map(p => b.last?.I[p.uid] || 0).find(i => i > 0.005 && i < 0.03);
      if (!I) return;
      done = true;
      (W.daily ||= {})[key] = true; save(true);
      addCoins(30); addXP(30); markPlayed(); log('dailyfix', { fault: F.k }); award('wdailyfix');
      benchSound('beep');
      b.setStatus(`<b>Fixed.</b> The bad part was ${F.name}. ${swapped > 1 ? `You pulled ${swapped} of the original parts; next time measure first and swap only the bad one.` : 'Clean repair.'} +30 coins, +30 XP.`, 'ok');
    },
  });
  bench.placed.forEach(p => { p.preset0 = true; });
  const meter = createMeter(bench);
  wrap.append(bench.el, h('h3.toolh', 'Multimeter'), meter.el);
}
