// Stage 4 games: power lines, keep-the-grid-alive arcade, AI data center planner, City Grid Lab.
import { h, sheet, closeSheet } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';

import { helper, stepNext } from './assist.js';

// ---------- Long-distance lines ----------
export function linesGame(el, cfg, done) {
  const box = h('div.stack'); el.appendChild(box);
  const opts = [13, 69, 138, 345, 765];
  let won = false;
  box.append(h('div.goalbox', h('span.gn', '🗼'), h('div', { html: 'Send <b>100 MW</b> from a wind farm to a city <b>150 miles</b> away. Pick the line voltage. Goal: lose <b>less than 5%</b> as heat.' })));
  const pic = h('div.card', { style: { padding: '6px' } });
  const stats = h('div.gridstat');
  const row = h('div.choices', { style: { justifyContent: 'center' } });
  const msg = h('div.statusline.info', 'Higher voltage = less current for the same power.');
  box.append(pic, stats, h('b', '⚡ Line voltage'), row, msg);
  const linesFinish = (skipped, loss) => {
    won = true; help.finish();
    if (!skipped) { sfx('win'); confetti(50); }
    msg.className = 'statusline ' + (skipped ? 'info' : 'ok');
    msg.textContent = (skipped ? '⏭️ Skipped. At 345 kV only about 2% is lost. ' : `✨ Only ${loss.toFixed(1)}% lost. `) + 'High voltage means low current, and low current means little heat. Big US lines run at 345 kV to 765 kV.';
    stepNext(box, false, () => done({ ok: true }));
  };
  const help = helper(box, {
    showMe: () => { [...row.children].find(b => b.textContent === '345 kV').classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 Try the glowing voltage. Way more volts = way fewer amps = way less heat.'; },
    skip: () => linesFinish(true),
  });
  function draw(kv) {
    const I = kv ? 100e6 / (kv * 1e3) : 0; // amps (simplified, single line)
    const loss = kv ? Math.min(100, 2380 / (kv * kv) * 100) : 0;
    const melt = kv && loss >= 100;
    const got = kv ? Math.max(0, 100 - loss) : 0;
    pic.innerHTML = `<svg viewBox="0 0 320 120" style="width:100%"><rect width="320" height="120" fill="#1A2227"/><rect y="95" width="320" height="25" fill="#2A3236"/>
      <g transform="translate(28 95)"><line x1="0" y1="0" x2="0" y2="-42" stroke="#C9CFD3" stroke-width="2.5"/><g transform="translate(0 -42)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/>${[0, 120, 240].map(r => `<rect x="-1.5" y="-18" width="3" height="18" rx="1" fill="#E6EAEC" transform="rotate(${r})"/>`).join('')}</g></g></g><g transform="translate(278 95)" fill="#262E32" stroke="#8C979E"><rect x="0" y="-24" width="10" height="24"/><rect x="11" y="-38" width="12" height="38"/><rect x="24" y="-18" width="10" height="18"/></g>
      ${[70, 130, 190, 250].map(x => `<g><line x1="${x}" y1="95" x2="${x - 8}" y2="45" stroke="#666" stroke-width="3"/><line x1="${x}" y1="95" x2="${x + 8}" y2="45" stroke="#666" stroke-width="3"/><line x1="${x - 14}" y1="48" x2="${x + 14}" y2="48" stroke="#666" stroke-width="3"/></g>`).join('')}
      <path d="M40 60 Q100 75 130 50 Q160 75 190 50 Q220 75 250 50 Q270 65 290 60" fill="none" stroke="${melt ? '#D04A3A' : loss > 20 ? '#E08A3C' : '#C98A4A'}" stroke-width="${melt ? 5 : 3}"/>
      ${kv && loss > 5 ? Array.from({ length: Math.min(12, Math.round(loss / 4)) }, (_, i) => `<path d="M${60 + i * 20} ${40 - (i % 2) * 8} q3 -5 0 -10 q-3 -5 0 -10" fill="none" stroke="#E08A3C" stroke-width="1.6" opacity=".8"/>`).join('') : ''}
      ${kv ? `<text x="160" y="20" text-anchor="middle" font-size="12" font-weight="900" fill="#DDE4E8">${kv} kV · ${Math.round(I).toLocaleString()} amps</text>` : ''}</svg>`;
    stats.innerHTML = '';
    stats.append(h('div', h('b', kv ? Math.round(I).toLocaleString() + ' A' : '–'), h('span', 'current')), h('div', h('b', kv ? (melt ? '💥' : loss.toFixed(1) + '%') : '–'), h('span', 'lost as heat')), h('div', h('b', kv ? (melt ? '0' : got.toFixed(1)) + ' MW' : '–'), h('span', 'delivered')));
    return { loss, melt };
  }
  opts.forEach(kv => row.appendChild(h('button.choice', { onclick: e => {
    [...row.children].forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); sfx('click');
    const { loss, melt } = draw(kv);
    if (won) { msg.className = 'statusline ok'; msg.textContent = `${melt ? 'That one melts.' : loss.toFixed(1) + '% lost.'} Tap Next when you're ready.`; return; }
    if (melt) { help.miss(); sfx('zap'); buzz([60, 40, 60]); msg.className = 'statusline warn'; msg.textContent = `At ${kv} kV you'd need over 7,000 amps. The wires would overheat and sag long before the city. Way more volts.`; }
    else if (loss >= 5) { help.miss(); sfx('wrong'); msg.className = 'statusline warn'; msg.textContent = `${loss.toFixed(0)}% wasted as heat. Lots of current = lots of heat. Go higher.`; }
    else linesFinish(false, loss);
  } }, kv + ' kV')));
  draw(0);
}

// ---------- Keep the grid alive (arcade) ----------
export function gridGame(el, cfg, done) {
  const box = h('div.stack'); el.appendChild(box);
  box.append(h('div.goalbox', h('span.gn', '🕹️'), h('div', { html: 'You\'re the grid operator. Keep frequency near <b>60 Hz</b> for 40 seconds. Slide the <b>gas plants</b> to match demand. Use the <b>battery</b> and <b>demand response</b> for emergencies.' })));
  const dial = h('div.card.center', { style: { padding: '8px' } });
  const stats = h('div.gridstat');
  const gas = h('input.range', { type: 'range', min: 0, max: 100, value: 40, 'aria-label': 'Gas plant output' });
  const btns = h('div.row');
  const battB = h('button.btn.cyan.small', '🔋 Battery (3)');
  const drB = h('button.btn.purple.small', '🙏 Demand response (2)');
  btns.append(battB, drB);
  const msg = h('div.statusline.info', 'Press Start. Watch for surprises.');
  const go = h('button.btn', '▶️ Start shift');
  box.append(dial, stats, h('b', '🔥 Gas plants output'), gas, btns, msg, go);
  const DUR = 40;
  let t = 0, gasOut = 40, batt = 0, battLeft = 3, dr = 0, drLeft = 2, inBand = 0, badFor = 0, running = false, ev = '', freq = 60;
  const solarAt = t => Math.max(0, Math.sin(Math.PI * (t / DUR) * 0.9 + 0.3)) * 260 * (t > 14 && t < 22 ? 0.35 : 1);
  const demandAt = t => 520 + 180 * Math.sin(t / DUR * Math.PI * 1.1) + (t > 24 && t < 34 ? 120 : 0);
  const nuclear = t => (t > 30 && t < 37) ? 100 : 200; // a plant trips offline
  battB.onclick = () => { if (!running || battLeft <= 0 || batt > 0) return; battLeft--; batt = 4; sfx('zap'); battB.textContent = `🔋 Battery (${battLeft})`; };
  drB.onclick = () => { if (!running || drLeft <= 0 || dr > 0) return; drLeft--; dr = 6; sfx('pop'); drB.textContent = `🙏 Demand response (${drLeft})`; };
  function draw(sup, dem) {
    const ang = Math.max(-80, Math.min(80, (freq - 60) * 120));
    const ok = Math.abs(freq - 60) <= 0.25;
    dial.innerHTML = `<svg viewBox="0 0 260 150" style="width:100%;max-width:340px">
      <path d="M30 130 A100 100 0 0 1 230 130" fill="none" stroke="#5B6970" stroke-width="18"/>
      <path d="M100 37 A100 100 0 0 1 160 37" fill="none" stroke="#6FD08C" stroke-width="18"/>
      <g transform="translate(130 130) rotate(${ang})"><line x1="0" y1="0" x2="0" y2="-92" stroke="${ok ? '#6FD08C' : '#C0574A'}" stroke-width="6" stroke-linecap="round"/></g><circle cx="130" cy="130" r="9" fill="#fff"/>
      <text x="130" y="110" text-anchor="middle" font-size="22" font-weight="900" fill="${ok ? '#6FD08C' : '#C0574A'}">${freq.toFixed(2)} Hz</text>
      <text x="26" y="148" font-size="11" fill="#CED3D6" font-weight="800">59.5</text><text x="210" y="148" font-size="11" fill="#CED3D6" font-weight="800">60.5</text>
      <text x="130" y="22" text-anchor="middle" font-size="12" fill="#E8B341" font-weight="900">${ev}</text></svg>`;
    stats.innerHTML = '';
    stats.append(h('div', h('b', Math.round(sup) + ' MW'), h('span', 'supply')), h('div', h('b', Math.round(dem) + ' MW'), h('span', 'demand')), h('div', h('b', `${Math.round(Math.max(0, DUR - t))}s`), h('span', 'left in shift')));
  }
  let auto = false;
  const help = helper(box, {
    idleMs: 90000,
    showMe: () => { if (running) return; box.querySelectorAll('.againbtn').forEach(b => b.remove()); t = 0; gasOut = 40; gas.value = 40; batt = 0; battLeft = 3; dr = 0; drLeft = 2; inBand = 0; badFor = 0; freq = 60; auto = true; box.appendChild(go); go.click(); msg.textContent = '💡 Autopilot: watch how the gas slider follows demand, and the battery jumps in when a plant trips.'; },
    skip: () => { running = false; box.querySelectorAll('.againbtn').forEach(b => b.remove()); msg.className = 'statusline info'; msg.textContent = '⏭️ Skipped. Operators raise output when frequency falls below 60 Hz, lower it when it rises, and use batteries and demand response for sudden emergencies.'; stepNext(box, true, () => done({ ok: true })); },
  });
  if (cfg._fails) help.show();
  draw(500, 520);
  go.onclick = () => {
    go.remove(); running = true; sfx('whoosh');
    let t0 = performance.now();
    const loop = now => {
      if (!running || !box.isConnected) return;
      const dt = Math.min(0.1, (now - t0) / 1000); t0 = now; t += dt;
      if (auto) { const need = demandAt(t) - solarAt(t) - nuclear(t) - (batt > 0 ? 150 : 0); gas.value = Math.max(0, Math.min(100, need / 5 + (need / 5 - gasOut) * 0.6)); if (freq < 59.85) { battB.click(); drB.click(); } }
      gasOut += (+gas.value - gasOut) * Math.min(1, dt * 1.2); // gas ramps, not instant
      if (batt > 0) batt -= dt; if (dr > 0) dr -= dt;
      const sup = solarAt(t) + nuclear(t) + gasOut * 5 + (batt > 0 ? 150 : 0);
      const dem = demandAt(t) * (dr > 0 ? 0.88 : 1);
      freq += ((60 + (sup - dem) / 260) - freq) * Math.min(1, dt * 2.5);
      ev = t > 14 && t < 22 ? '☁️ Clouds. Solar dropped' : t > 24 && t < 34 ? (t > 30 && t < 37 ? '🔥 Heat wave + ⚠️ nuclear plant tripped.' : '🔥 Heat wave. Everyone\'s AC is on') : t > 30 && t < 37 ? '⚠️ A nuclear plant tripped offline.' : '';
      if (Math.abs(freq - 60) <= 0.25) inBand += dt;
      badFor = Math.abs(freq - 60) > 0.5 ? badFor + dt : 0;
      draw(sup, dem);
      if (Math.abs(freq - 60) > 0.25) { msg.className = 'statusline warn'; msg.textContent = freq < 60 ? '⬇️ Frequency falling. Demand is beating supply. Add power.' : '⬆️ Frequency rising. Too much supply. Turn gas down.'; }
      else { msg.className = 'statusline ok'; msg.textContent = '✅ Balanced. Nice work, operator.'; }
      if (badFor > 3) return end(false, 'blackout');
      if (t >= DUR) return end(inBand / DUR >= 0.6);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  function end(win, why) {
    running = false;
    if (win) { help.finish(); sfx('win'); confetti(90); msg.className = 'statusline ok'; msg.textContent = `✨ Shift complete. You kept the grid balanced ${Math.round(inBand / DUR * 100)}% of the time. Real operators do this every second of every day.`; stepNext(box, true, () => done({ ok: true })); }
    else {
      sfx('zap'); buzz([100, 50, 100]); document.body.animate([{ filter: 'brightness(.2)' }, { filter: 'none' }], { duration: 900 });
      msg.className = 'statusline warn'; msg.textContent = why === 'blackout' ? '🌑 BLACKOUT. Frequency stayed too far from 60 Hz, so safety systems cut power. Try again: react faster to the events.' : `Balanced only ${Math.round(inBand / DUR * 100)}% of the time. Aim for 60%.`;
      cfg._fails = (cfg._fails || 0) + 1; auto = false;
      const again = h('button.btn.againbtn', '🔁 Try again'); again.onclick = () => { help.finish(); el.innerHTML = ''; gridGame(el, cfg, done); }; box.insertBefore(again, box.querySelector('.helprow'));
      help.miss(3);
    }
  }
}

// ---------- AI data center planner ----------
export const DC_OPTIONS = [
  { k: 'gas', e: '🔥', n: 'Build a new gas plant', mw: 300, firm: 300, yrs: 4, bill: 2, co2: 3, d: 'Reliable 24/7, but takes years (long waits for turbines) and adds emissions.' },
  { k: 'solarbatt', e: '☀️🔋', n: 'Solar farm + big batteries', mw: 300, firm: 160, yrs: 2, bill: -1, co2: 0, d: 'Fast to build and cheap power, but can\'t cover every night alone.' },
  { k: 'wind', e: '🌬️', n: 'Wind farm contract', mw: 200, firm: 60, yrs: 2, bill: -1, co2: 0, d: 'Cheap and clean, often windy at night, but not guaranteed.' },
  { k: 'line', e: '🗼', n: 'New long-distance power line', mw: 400, firm: 300, yrs: 8, bill: 1, co2: 1, d: 'Imports power from far away. Permits can take nearly a decade.' },
  { k: 'flex', e: '🤝', n: 'Data center uses less at peak times', mw: 0, firm: 80, yrs: 0, bill: -1, co2: 0, d: 'The company agrees to throttle or use backup power during the grid\'s busiest hours.' },
  { k: 'pays', e: '💵', n: 'Data center pays for its own upgrades', mw: 0, firm: 0, yrs: 0, bill: -3, co2: 0, d: 'A special rate makes the big customer cover its costs, protecting household bills.' },
  { k: 'nuke', e: '⚛️', n: 'Restart an old nuclear plant', mw: 800, firm: 800, yrs: 4, bill: 0, co2: 0, d: 'Clean and 24/7. Only possible where a closed plant can be restarted.' },
];
export function dcGame(el, cfg, done) {
  const box = h('div.stack'); el.appendChild(box);
  const pick = new Set();
  box.append(h('div.goalbox', h('span.gn', '🤖'), h('div', { html: 'A <b>300 MW AI data center</b> wants to open in your town in <b>3 years</b>. You run the utility. Pick up to <b>3 moves</b> that hit all goals.' })));
  const goals = h('div.stack', { style: { gap: '8px' } });
  const list = h('div.list');
  const msg = h('div.statusline.info', 'Tap options to add them to your plan.');
  box.append(goals, list, msg);
  let won = false;
  const dcFinish = skipped => {
    won = true; help.finish();
    if (!skipped) { sfx('win'); confetti(80); }
    msg.className = 'statusline ' + (skipped ? 'info' : 'ok');
    msg.textContent = (skipped ? '⏭️ Skipped. One plan that works: solar + batteries, a wind contract, and a data center that uses less at peak times. ' : '✨ Plan approved. ') + 'Real utilities mix fast clean power, batteries, flexible data centers and special rates so the new giant customer doesn\'t raise everyone else\'s bills.';
    stepNext(box, true, () => done({ ok: true }));
  };
  const help = helper(box, {
    showMe: () => { pick.clear(); ['solarbatt', 'wind', 'flex'].forEach(k => pick.add(k)); sfx('click'); draw(); },
    skip: () => dcFinish(true),
  });
  function draw() {
    const P = DC_OPTIONS.filter(o => pick.has(o.k));
    const firm = P.reduce((s, o) => s + o.firm, 0), yrs = P.length ? Math.max(...P.map(o => o.yrs)) : 0, bill = P.reduce((s, o) => s + o.bill, 0), co2 = P.reduce((s, o) => s + o.co2, 0);
    const g = [
      { n: '⚡ Power 24/7 (reliable)', ok: firm >= 300, t: `${firm} of 300 MW you can count on, even at night` },
      { n: '⏱️ Ready in 3 years', ok: P.length > 0 && yrs <= 3, t: P.length ? `slowest piece takes ${yrs} year${yrs === 1 ? '' : 's'}` : 'pick something' },
      { n: '🏠 Home bills don\'t go up', ok: P.length > 0 && bill <= 0, t: bill > 0 ? 'households would pay more' : P.length ? 'households protected' : 'pick something' },
      { n: '🌿 Low pollution', ok: co2 <= 1, t: co2 > 1 ? 'adds a lot of emissions' : 'clean enough' },
    ];
    goals.innerHTML = '';
    g.forEach(x => goals.appendChild(h('div.card', { style: { padding: '10px 12px', borderColor: x.ok ? 'var(--green)' : 'var(--line)' } }, h('div.row', { style: { justifyContent: 'space-between' } }, h('b', x.n), h('span', x.ok ? '✅' : '⬜')), h('div.small.muted', x.t))));
    list.innerHTML = '';
    DC_OPTIONS.forEach(o => list.appendChild(h('button.li', { style: pick.has(o.k) ? { borderColor: 'var(--yellow)', background: 'var(--card2)' } : {}, onclick: () => {
      if (won) return;
      if (pick.has(o.k)) pick.delete(o.k); else { if (pick.size >= 3) { msg.className = 'statusline warn'; msg.textContent = 'Only 3 moves. Tap one of your picks to remove it first.'; sfx('wrong'); help.miss(); return; } pick.add(o.k); }
      sfx('click'); draw();
      if (!won && pick.size === 3) help.miss();
    } }, h('span.le', o.e), h('div.lx', h('b', o.n), h('span', o.d)), h('span.check' + (pick.has(o.k) ? '.on' : ''), pick.has(o.k) ? '✓' : ''))));
    if (!won && g.every(x => x.ok)) dcFinish(false);
    else if (!won) { msg.className = 'statusline info'; msg.textContent = `${pick.size}/3 moves picked.`; }
  }
  draw();
}

// ---------- City Grid Lab (sandbox) ----------
const TILES = {
  homes: { e: '🏘️', n: 'Neighborhood', load: 40 }, factory: { e: '🏭', n: 'Factory', load: 80 }, dc: { e: '🏬', n: 'AI data center', load: 150 },
  solar: { e: '☀️', n: 'Solar farm', cap: 100 }, wind: { e: '🌬️', n: 'Wind farm', cap: 80 }, gas: { e: '🔥', n: 'Gas plant', cap: 120 },
  nuclear: { e: '⚛️', n: 'Nuclear plant', cap: 200 }, hydro: { e: '🌊', n: 'Hydro dam', cap: 90 }, batt: { e: '🔋', n: 'Battery', cap: 60, store: 240 },
};
export function cityLab(view) {
  const W = 4, H = 5;
  const grid = Array(W * H).fill(null);
  ['homes', 'homes', 'homes', 'factory'].forEach((k, i) => grid[[0, 1, 4, 5][i]] = k);
  grid[16] = 'gas'; grid[17] = 'solar'; grid[18] = 'wind'; grid[19] = 'batt';
  let hour = 10, playing = true, soc = 120, lastBlack = false;
  view.append(h('h2', '🌆 City Grid Lab'), h('p.muted.small', 'Tap a square to build. Power plants on the bottom, the city on top. Watch day turn to night. Can you keep every light on without a blackout?'));
  const sky = h('div.card', { style: { padding: '8px' } });
  const board = h('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${W},1fr)`, gap: '6px', margin: '10px 0' } });
  const stats = h('div.gridstat');
  const ctl = h('div.row', { style: { marginTop: '10px' } });
  const pp = h('button.btn.small.ghost', '⏸️ Pause');
  pp.onclick = () => { playing = !playing; pp.textContent = playing ? '⏸️ Pause' : '▶️ Play'; sfx('click'); };
  ctl.append(pp, h('button.btn.small.ghost', { onclick: () => { grid.fill(null); sfx('whoosh'); drawBoard(); } }, '🧽 Clear'));
  view.append(sky, stats, board, ctl);
  function drawBoard() {
    board.innerHTML = '';
    grid.forEach((k, i) => {
      const t = k && TILES[k];
      const b = h('button', { style: { aspectRatio: '1', borderRadius: '14px', background: t ? (t.load ? 'rgba(166,177,182,.18)' : 'rgba(75,227,138,.16)') : 'var(--card)', border: '1px dashed var(--line)', fontSize: '1.8rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }, 'aria-label': t ? t.n : 'Empty lot' },
        t ? t.e : '➕', t ? h('span', { style: { fontSize: '.55rem', fontWeight: 800 } }, t.load ? `-${t.load} MW` : `+${t.cap} MW`) : null);
      b.onclick = () => {
        if (k) { grid[i] = null; sfx('whoosh'); drawBoard(); return; }
        sheet(h('div.stack', h('h2', 'Build here'), h('div.tiles', Object.entries(TILES).map(([kk, tt]) => h('button.tile', { onclick: () => { grid[i] = kk; sfx('place'); closeSheet(); drawBoard(); } }, h('div.te', tt.e), h('div', h('b', tt.n), h('span', tt.load ? `uses ${tt.load} MW` : `up to ${tt.cap} MW${tt.store ? ', stores 4 h' : ''}`)))))));
      };
      board.appendChild(b);
    });
  }
  drawBoard();
  let t0 = performance.now();
  const loop = now => {
    if (!view.isConnected) return;
    const dt = Math.min(0.1, (now - t0) / 1000); t0 = now;
    if (playing) hour = (hour + dt * 1) % 24; // 24 s per day
    const sun = Math.max(0, Math.sin((hour - 6) / 12 * Math.PI));
    const wind = 0.35 + 0.3 * Math.sin(hour / 24 * 2 * Math.PI + 2) + 0.15 * Math.sin(hour * 1.7);
    const demandMult = 0.75 + 0.25 * Math.exp(-((hour - 19) ** 2) / 8) + 0.1 * Math.exp(-((hour - 8) ** 2) / 4);
    let dem = 0, firm = 0, varr = 0, battCap = 0, battStore = 0;
    grid.forEach(k => { if (!k) return; const t = TILES[k]; if (t.load) dem += t.load * (k === 'dc' ? 1 : demandMult); else if (k === 'solar') varr += t.cap * sun; else if (k === 'wind') varr += t.cap * Math.max(0, wind); else if (k === 'batt') { battCap += t.cap; battStore += t.store; } else if (k === 'nuclear') firm += t.cap; else firm += t.cap; });
    // gas/hydro follow demand; nuclear runs flat
    const nuc = grid.filter(k => k === 'nuclear').length * 200;
    const flex = firm - nuc;
    let need = dem - nuc - varr;
    let flexUsed = Math.max(0, Math.min(flex, need));
    need -= flexUsed;
    let battFlow = 0;
    soc = Math.min(soc, battStore);
    if (need > 0 && battCap) { battFlow = Math.min(battCap, need, soc / Math.max(dt, 0.01)); soc -= battFlow * dt * (playing ? 1 : 0); need -= battFlow; }
    else if (need < 0 && battCap) { const ch = Math.min(battCap, -need, (battStore - soc) / Math.max(dt, 0.01)); soc += ch * dt * (playing ? 1 : 0); battFlow = -ch; }
    const short = need > 1;
    const sup = nuc + varr + flexUsed + Math.max(0, battFlow);
    const night = sun < 0.05;
    sky.innerHTML = `<svg viewBox="0 0 320 70" style="width:100%"><rect width="320" height="70" fill="${night ? '#272D30' : `rgb(${120 + sun * 70},${190 + sun * 40},255)`}"/>
      <circle cx="${20 + (hour / 24) * 280}" cy="${60 - Math.max(0, sun) * 45}" r="10" fill="${night ? '#FFE9B0' : '#E8B341'}"/>
      ${Array.from({ length: 10 }, (_, i) => `<rect x="${10 + i * 31}" y="${40 - (i % 3) * 8}" width="22" height="${30 + (i % 3) * 8}" fill="#3A4348"/><rect x="${15 + i * 31}" y="${46 - (i % 3) * 8}" width="5" height="5" fill="${short ? '#333' : night ? '#E8B341' : '#7FA8D0'}"/><rect x="${23 + i * 31}" y="${46 - (i % 3) * 8}" width="5" height="5" fill="${short ? '#333' : night ? '#E8B341' : '#7FA8D0'}"/>`).join('')}
      <text x="8" y="14" font-size="11" font-weight="900" fill="#fff">${String(Math.floor(hour)).padStart(2, '0')}:00 ${short ? 'BLACKOUT' : 'lights on'}</text></svg>`;
    if (short && !lastBlack) { sfx('zap'); buzz(60); }
    lastBlack = short;
    stats.innerHTML = '';
    stats.append(h('div', h('b', Math.round(dem) + ' MW'), h('span', 'demand')), h('div', h('b', { style: { color: short ? 'var(--red)' : 'var(--green)' } }, Math.round(sup) + ' MW'), h('span', 'supply')), h('div', h('b', battStore ? Math.round(soc / battStore * 100) + '%' : '–'), h('span', 'battery charge')));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
