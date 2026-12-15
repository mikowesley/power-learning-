// Stage 3 games: generator crank, dam operator, solar setup, power mix, grid battery.
import { h, rich } from '../core/ui.js';
import { sfx, buzz, confetti, bulbBurst } from '../core/fx.js';

import { helper, stepNext } from './assist.js';
const bulbSVG = (on) => `<svg viewBox="-30 -30 60 70" width="54"><circle r="${on ? 28 : 0}" fill="#E8B341" opacity="${on * .5}"/><circle r="16" fill="${on > .2 ? '#FFE9B0' : '#8C979E'}" stroke="#fff" stroke-width="2.5" opacity="${.5 + on / 2}"/><rect x="-8" y="14" width="16" height="12" rx="3" fill="#9AA3B5"/></svg>`;

// ---------- Generator crank ----------
export function crankGame(el, cfg, done) {
  let r = 0;
  const box = h('div.stack'); el.appendChild(box);
  function start() {
    const R = cfg.rounds[r];
    box.innerHTML = '';
    let speed = 0, angle = 0, last = null, held = 0, won = false, magnet = 1, coils = 1, raf;
    const head = h('div.goalbox', h('span.gn', `${r + 1}/${cfg.rounds.length}`), h('div', { html: rich(R.text) }));
    const wheel = h('div.card.center', { style: { touchAction: 'none', padding: '8px' } });
    wheel.innerHTML = `<svg viewBox="0 0 260 220" style="width:100%;max-width:360px">
      <g transform="translate(130 110)">
        <circle r="92" fill="#232B2F" stroke="#8C979E" stroke-width="2"/><circle r="70" fill="none" stroke="#3A464D"/>
        ${Array.from({ length: 10 }, (_, i) => `<rect x="-8" y="-86" width="16" height="22" rx="2" fill="#C98A4A" stroke="#7A5530" transform="rotate(${i * 36})"/>`).join('')}
        <g id="rotor"><rect x="-50" y="-16" width="50" height="32" rx="6" fill="#C0574A"/><rect x="0" y="-16" width="50" height="32" rx="6" fill="#4A7BA6"/><text x="-25" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">N</text><text x="25" y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">S</text>
          <line x1="0" y1="0" x2="0" y2="-62" stroke="#ddd" stroke-width="6"/><circle cx="0" cy="-66" r="13" fill="#E8B341" stroke="#8A6A1A" stroke-width="3"/></g>
        <circle r="6" fill="#fff"/>
      </g></svg>
      <div class="small muted">Spin the yellow handle in circles. (Or tap the crank button fast.)</div>`;
    const bulbs = h('div.row', { style: { justifyContent: 'center', gap: '4px', minHeight: '70px' } });
    const meter = h('div.meter', h('span', '⚡ Voltage made'), h('span.mv', '0.0 V'));
    const toggles = h('div.choices', { style: { justifyContent: 'center' } });
    if (R.boosts) {
      toggles.append(
        h('button.choice', { onclick: e => { magnet = magnet === 1 ? 2 : 1; e.currentTarget.classList.toggle('on'); sfx('click'); } }, '🧲 Stronger magnet'),
        h('button.choice', { onclick: e => { coils = coils === 1 ? 2 : 1; e.currentTarget.classList.toggle('on'); sfx('click'); } }, '🌀 More coil loops'));
    }
    const tapBtn = h('button.btn.ghost', 'Crank (tap fast)');
    tapBtn.onclick = () => { speed = Math.min(speed + 0.9, 9); };
    const msg = h('div.statusline.info', `Goal: light ${R.need} bulb${R.need > 1 ? 's' : ''} and keep ${R.need > 1 ? 'them' : 'it'} glowing for 2 seconds.`);
    box.append(head, wheel, meter, bulbs, toggles, tapBtn, msg);
    const finish = skipped => {
      won = true; help.finish(); tapBtn.classList.remove('glowhint');
      if (!skipped) { sfx('win'); confetti(60); buzz([20, 30, 20]); }
      msg.className = 'statusline ' + (skipped ? 'info' : 'ok'); msg.textContent = (skipped ? '⏭️ Skipped. ' : '✨ ') + R.win;
      stepNext(box, r + 1 === cfg.rounds.length, () => { cancelAnimationFrame(raf); r++; r < cfg.rounds.length ? start() : done({ ok: true }); });
    };
    const help = helper(box, {
      idleMs: 15000,
      showMe: () => {
        if (R.boosts) { magnet = 2; coils = 2; toggles.querySelectorAll('button').forEach(b => b.classList.add('on')); }
        tapBtn.classList.add('glowhint');
        msg.className = 'statusline info'; msg.textContent = R.boosts ? '💡 Both upgrades are on now. Tap the glowing Crank button fast and keep going for 2 seconds.' : '💡 Tap the glowing Crank button fast, about 4 times a second, and keep going for 2 seconds.';
      },
      skip: () => finish(true),
    });
    const svg = wheel.querySelector('svg'), rotor = wheel.querySelector('#rotor');
    const ang = e => { const b = svg.getBoundingClientRect(); return Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)); };
    wheel.addEventListener('pointerdown', e => { last = ang(e); wheel.setPointerCapture(e.pointerId); });
    wheel.addEventListener('pointermove', e => { if (last == null) return; const a = ang(e); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; speed = Math.min(9, speed + Math.abs(d) * 1.1); angle += d * 57.3; last = a; e.preventDefault(); });
    const up = () => { last = null; }; wheel.addEventListener('pointerup', up); wheel.addEventListener('pointercancel', up);
    let t0 = performance.now();
    const loop = t => {
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      speed *= Math.pow(0.35, dt);
      angle += speed * 60 * dt * 6;
      rotor.setAttribute('transform', `rotate(${angle})`);
      const V = speed * magnet * coils * 0.55;
      meter.querySelector('.mv').textContent = V.toFixed(1) + ' V';
      const lit = Math.min(R.need, V / 1.5);
      bulbs.innerHTML = Array.from({ length: R.need }, (_, i) => bulbSVG(Math.max(0, Math.min(1, lit - i)))).join('');
      if (!won) {
        if (lit >= R.need - 0.05) { held += dt; if (held > 2) finish(false); }
        else held = Math.max(0, held - dt);
      }
      if (box.isConnected) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  start();
}

// ---------- Dam operator ----------
export function damGame(el, cfg, done) {
  const box = h('div.stack'); el.appendChild(box);
  const head = h('div.goalbox', h('span.gn', '🌊'), h('div', { html: rich(cfg.text) }));
  const scene = h('div.card', { style: { padding: '6px' } });
  const stats = h('div.gridstat');
  const gate = h('input.range', { type: 'range', min: 0, max: 100, value: 30, 'aria-label': 'Gate opening' });
  const msg = h('div.statusline.info', 'Press Start, then slide the gate to match the city\'s demand.');
  const go = h('button.btn', '▶️ Start the day');
  box.append(head, scene, stats, h('b', '🚪 Gate opening'), gate, msg, go);
  const DUR = 24;
  const demandAt = t => { const hr = t / DUR * 24; return 300 + 160 * Math.exp(-((hr - 8) ** 2) / 6) + 120 * Math.exp(-((hr - 13) ** 2) / 10) + 330 * Math.exp(-((hr - 19) ** 2) / 5); };
  let level = 80, t = 0, good = 0, running = false;
  function draw(out, dem) {
    const ok = Math.abs(out - dem) <= dem * 0.12;
    scene.innerHTML = `<svg viewBox="0 0 320 150" style="width:100%">
      <rect x="0" y="0" width="320" height="150" fill="#1A2227"/>
      <rect x="0" y="${130 - level}" width="150" height="${level + 20}" fill="#2E6E9E"/>
      <polygon points="150,20 175,20 195,150 150,150" fill="#6B7880" stroke="#4A5358" stroke-width="2"/>
      <rect x="175" y="${118}" width="${8 + gate.value / 5}" height="10" fill="#2E6E9E"/>
      <circle cx="215" cy="128" r="13" fill="#C9CFD3" stroke="#555" stroke-width="2"/><g transform="translate(215 128)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${gate.value > 2 ? (60 / gate.value).toFixed(2) : 999}s" repeatCount="indefinite"/><rect x="-11" y="-2" width="22" height="4" fill="#555"/><rect x="-2" y="-11" width="4" height="22" fill="#555"/></g></g>
      <path d="M228 135 Q270 140 320 138 L320 150 L228 150Z" fill="#2E6E9E" opacity="${.3 + gate.value / 150}"/>
      <text x="70" y="18" font-size="12" font-weight="800" fill="#DDE4E8">Reservoir ${Math.round(level)}%</text>
      <g transform="translate(268 38)" stroke="#8C979E" stroke-width="1"><rect x="0" y="-22" width="9" height="22" fill="#262E32"/><rect x="10" y="-32" width="11" height="32" fill="#262E32"/><rect x="22" y="-16" width="9" height="16" fill="#262E32"/>${[[3, -18], [13, -27], [16, -20], [25, -11]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="3" stroke="none" fill="${ok ? '#E8C46A' : '#3A464D'}"/>`).join('')}</g>
      <text x="300" y="50" text-anchor="end" font-size="11" font-weight="800" fill="${ok ? '#6FD08C' : '#FF7A5C'}">${ok ? 'lights on.' : out < dem ? 'flickering.' : 'wasting water.'}</text>
      <text x="240" y="98" font-size="11" font-weight="900" fill="#DDE4E8">${String(Math.floor(t / DUR * 24)).padStart(2, '0')}:00</text></svg>`;
    stats.innerHTML = '';
    stats.append(h('div', h('b', Math.round(out) + ' MW'), h('span', 'your output')), h('div', h('b', { style: { color: ok ? 'var(--green)' : 'var(--red)' } }, Math.round(dem) + ' MW'), h('span', 'city demand')), h('div', h('b', Math.round(good / Math.max(t, 0.01) * 100) + '%'), h('span', 'time matched')));
  }
  const output = () => level > 2 ? gate.value * 8 * (0.6 + level / 250) : 0;
  let auto = false, damDone = false;
  const damFinish = skipped => {
    damDone = true; help.finish(); running = false;
    if (!skipped) { sfx('win'); confetti(70); }
    msg.className = 'statusline ' + (skipped ? 'info' : 'ok');
    msg.textContent = skipped ? '⏭️ Skipped. Dam operators open the gates wider for the morning and evening peaks and save water at night.' : `✨ You matched demand ${Math.round(good / DUR * 100)}% of the day. Hydro is great at this: gates open and close in minutes.`;
    box.querySelectorAll('.againbtn').forEach(b => b.remove());
    stepNext(box, true, () => done({ ok: true }));
  };
  const help = helper(box, {
    idleMs: 60000,
    showMe: () => { if (running) return; box.querySelectorAll('.againbtn').forEach(b => b.remove()); auto = true; level = 80; t = 0; good = 0; box.appendChild(go); go.click(); msg.textContent = '💡 Watch: the gate follows the city\'s demand all day. Wider for the peaks, narrower at night.'; },
    skip: () => damFinish(true),
  });
  draw(output(), demandAt(0));
  gate.oninput = () => { if (!running) draw(output(), demandAt(t)); };
  go.onclick = () => {
    go.remove(); running = true; sfx('whoosh'); msg.className = 'statusline info'; msg.textContent = 'Keep your output close to the city demand.';
    let t0 = performance.now();
    const loop = now => {
      if (!box.isConnected) return;
      const dt = Math.min(0.1, (now - t0) / 1000); t0 = now;
      t += dt;
      if (!running) return;
      if (auto) gate.value = Math.min(100, demandAt(t) / (8 * (0.6 + level / 250)));
      const out = output(), dem = demandAt(t);
      level = Math.max(0, Math.min(100, level - gate.value * 0.035 * dt + 0.9 * dt));
      if (Math.abs(out - dem) <= dem * 0.12) good += dt;
      draw(out, dem);
      if (t < DUR) requestAnimationFrame(loop);
      else {
        const pct = good / DUR;
        if (pct >= 0.6) damFinish(false);
        else {
          running = false; help.miss(3);
          sfx('wrong'); msg.className = 'statusline warn'; msg.textContent = `You matched demand ${Math.round(pct * 100)}% of the day. Aim for 60%. Tip: open the gate wider for the morning and evening peaks, and save water at night.`;
          const again = h('button.btn.againbtn', '🔁 Try the day again'); again.onclick = () => { again.remove(); level = 80; t = 0; good = 0; box.appendChild(go); go.click(); }; box.insertBefore(again, box.querySelector('.helprow'));
        }
      }
    };
    requestAnimationFrame(loop);
  };
}

// ---------- Solar setup ----------
export function solarGame(el, cfg, done) {
  let r = 0;
  const box = h('div.stack'); el.appendChild(box);
  const rounds = [
    { k: 'tilt', text: 'The sun is <b>45° up</b> in the sky. Tilt the panel so it faces the sun head-on. Get output above <b>95%</b>!' },
    { k: 'shade', text: 'Your panel is in the shade and covered in dust. Fix both problems to get above <b>95%</b>.' },
    { k: 'face', text: 'You live in the US (the Northern Hemisphere). Which way should a roof\'s solar panels face for the most energy all year?' },
  ];
  function start() {
    const R = rounds[r];
    box.innerHTML = '';
    box.append(h('div.goalbox', h('span.gn', `${r + 1}/3`), h('div', { html: R.text })));
    const msg = h('div.statusline.info', ' ');
    let won = false, showMeFn = () => {};
    const finish = (skipped, text) => {
      won = true; help.finish();
      if (!skipped) { sfx('win'); confetti(50); }
      msg.className = 'statusline ' + (skipped ? 'info' : 'ok'); msg.textContent = (skipped ? '⏭️ Skipped. ' : '✨ ') + text;
      stepNext(box, r === rounds.length - 1, () => { r++; r < rounds.length ? start() : done({ ok: true }); });
    };
    const WIN = { tilt: 'Facing the sun head-on catches the most light. Big solar farms often use trackers that tilt panels all day.', shade: 'Shade is solar\'s worst enemy. Even partial shade can slash output. Clean panels help too.', face: 'South. In the US, the sun arcs across the southern sky, so south-facing panels catch the most light. West-facing ones make more in the late afternoon, which can help with the evening peak.' };
    const help = helper(box, { showMe: () => showMeFn(), skip: () => finish(true, WIN[R.k]) });
    if (R.k === 'face') {
      let won = false;
      const row = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } });
      [['⬆️', 'North'], ['⬇️', 'South'], ['⬅️', 'West'], ['➡️', 'East']].forEach(([e, d]) => row.appendChild(h('button.btn.ghost', { onclick: () => {
        if (won) return;
        if (d === 'South') { bulbBurst(); finish(false, WIN.face); }
        else { sfx('wrong'); help.miss(); msg.className = 'statusline warn'; msg.textContent = d === 'North' ? 'North-facing panels in the US point away from the sun most of the day.' : `${d}-facing works OK, but only catches strong sun for half the day.`; }
      } }, e + ' ' + d)));
      box.insertBefore(h('div.card.center', { style: { fontSize: '3rem' } }, '🧭🏠☀️'), box.querySelector('.helprow'));
      box.insertBefore(row, box.querySelector('.helprow')); box.insertBefore(msg, box.querySelector('.helprow'));
      showMeFn = () => { [...row.children].find(b => b.textContent.includes('South')).classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 Think about where the sun is at noon in the US sky. Try the glowing one.'; };
      return;
    }
    let tilt = 10, shade = R.k === 'shade', dust = R.k === 'shade';
    if (R.k === 'shade') tilt = 45;
    const pic = h('div.card', { style: { padding: '6px' } });
    const meter = h('div.meter', h('span', '☀️ Panel output'), h('span.mv', '0%'));
    const ctrl = h('div');
    [pic, meter, ctrl, msg].forEach(x => box.insertBefore(x, box.querySelector('.helprow')));
    if (R.k === 'tilt') {
      const s = h('input.range', { type: 'range', min: 0, max: 90, value: tilt, 'aria-label': 'Panel tilt' });
      s.oninput = () => { tilt = +s.value; draw(); };
      s.onchange = () => { if (!won) help.miss(); };
      ctrl.append(h('b', '📐 Tilt the panel'), s);
      showMeFn = () => { tilt = 45; s.value = 45; msg.textContent = '💡 The sun is 45° up, so tilt the panel to 45° to face it head-on.'; draw(); };
    } else {
      ctrl.append(h('div.choices', h('button.choice', { onclick: e => { if (!shade) return; shade = false; sfx('whoosh'); e.currentTarget.classList.add('on'); draw(); } }, '🌳✂️ Trim the tree'), h('button.choice', { onclick: e => { if (!dust) return; dust = false; sfx('pop'); e.currentTarget.classList.add('on'); draw(); } }, '🧽 Wash the panel')));
      showMeFn = () => { ctrl.querySelectorAll('button:not(.on)').forEach(b => b.classList.add('glowhint')); msg.className = 'statusline info'; msg.textContent = '💡 Tap both glowing buttons: trim the tree and wash the panel.'; };
    }
    function draw() {
      const eff = Math.max(0, Math.cos((tilt - 45) * Math.PI / 180)) * (shade ? 0.3 : 1) * (dust ? 0.85 : 1);
      const pct = Math.round(eff * 100);
      pic.innerHTML = `<svg viewBox="0 0 320 170" style="width:100%"><rect width="320" height="170" fill="#1A2227"/><rect y="140" width="320" height="30" fill="#2A3236"/>
        <circle cx="290" cy="30" r="20" fill="#E8B341"/>${[0, 1, 2, 3, 4].map(i => `<line x1="${270 - i * 30}" y1="${50 + i * 20}" x2="${190 - i * 30}" y2="${120 + i * 10}" stroke="#E8B341" stroke-width="3" stroke-dasharray="6 6" opacity=".7"/>`).join('')}
        <g transform="translate(140 130) rotate(${-tilt})"><rect x="-55" y="-6" width="110" height="12" rx="2" fill="#1F3550" stroke="#5B7FA6" stroke-width="2"/>${dust ? '<rect x="-55" y="-6" width="110" height="12" fill="#A0855B" opacity=".45"/>' : ''}</g>
        <line x1="140" y1="130" x2="140" y2="150" stroke="#555" stroke-width="5"/>
        ${shade ? '<g><rect x="215" y="70" width="12" height="75" fill="#5A4630"/><circle cx="221" cy="62" r="42" fill="#3E5A48"/><circle cx="195" cy="80" r="28" fill="#4A6A52"/></g>' : '<rect x="215" y="115" width="12" height="30" fill="#5A4630"/>'}
        <text x="10" y="20" font-size="13" font-weight="900" fill="#DDE4E8">tilt ${tilt}°</text></svg>`;
      meter.querySelector('.mv').textContent = pct + '%';
      if (!won && pct >= 95) finish(false, WIN[R.k]);
      else if (!won) { msg.className = 'statusline info'; msg.textContent = pct < 50 ? 'Weak output. Keep adjusting.' : 'Getting warmer...'; }
    }
    draw();
  }
  start();
}

// ---------- Power mix ----------
export const SOURCES = [
  { k: 'gas', e: '🔥', n: 'Natural gas', cost: 3, co2: 4, rel: 1 },
  { k: 'coal', e: '🪨', n: 'Coal', cost: 4, co2: 9, rel: 1 },
  { k: 'nuclear', e: '⚛️', n: 'Nuclear', cost: 5, co2: 0, rel: 1 },
  { k: 'wind', e: '🌬️', n: 'Wind', cost: 2, co2: 0, rel: 0.35 },
  { k: 'solar', e: '☀️', n: 'Solar', cost: 2, co2: 0, rel: 0.25 },
  { k: 'hydro', e: '🌊', n: 'Hydro', cost: 2, co2: 0, rel: 0.8, max: 1 },
];
export function mixGame(el, cfg, done) {
  const N = 10;
  const mix = { gas: 0, coal: 0, nuclear: 0, wind: 0, solar: 0, hydro: 0 };
  const box = h('div.stack'); el.appendChild(box);
  const head = h('div.goalbox', h('span.gn', '🏙️'), h('div', { html: 'Build a power mix for a city of 500,000 people using <b>10 power blocks</b>. Hit all three goals.' }));
  const goals = h('div.stack', { style: { gap: '8px' } });
  const list = h('div.list');
  const msg = h('div.statusline.info', 'Tap + and − to add power blocks.');
  box.append(head, goals, list, msg);
  let won = false;
  const mixFinish = skipped => {
    won = true; help.finish();
    if (!skipped) { sfx('win'); confetti(80); }
    msg.className = 'statusline ' + (skipped ? 'info' : 'ok'); msg.textContent = (skipped ? '⏭️ Skipped. ' : '✨ Balanced. ') + 'Real grids mix steady sources (nuclear, gas, hydro) with cheap clean ones (wind, solar). The US mix in 2024 was about 43% gas, 18% nuclear, 15% coal, 10% wind, 7% solar, 6% hydro.';
    stepNext(box, true, () => done({ ok: true }));
  };
  const help = helper(box, {
    showMe: () => { Object.assign(mix, { gas: 3, coal: 0, nuclear: 3, wind: 2, solar: 1, hydro: 1 }); draw(); },
    skip: () => mixFinish(true),
  });
  function draw() {
    const used = Object.values(mix).reduce((a, b) => a + b, 0);
    const S = k => SOURCES.reduce((s, x) => s + mix[x.k] * x[k], 0);
    const rel = S('rel') / N, cost = used ? S('cost') / used : 0, co2 = used ? S('co2') / used : 0;
    const g = [
      { n: '💡 Keep the lights on', v: rel, ok: rel >= 0.7 && used === N, txt: `${Math.round(rel * 100)}% reliable (need 70%)`, pct: rel / 0.7 },
      { n: '💵 Affordable bills', v: cost, ok: used === N && cost <= 3.2, txt: used ? `cost score ${cost.toFixed(1)} (need 3.2 or less)` : 'add blocks', pct: used ? 3.2 / Math.max(cost, 0.1) : 0 },
      { n: '🌿 Clean air', v: co2, ok: used === N && co2 <= 2.5, txt: used ? `pollution score ${co2.toFixed(1)} (need 2.5 or less)` : 'add blocks', pct: used ? 2.5 / Math.max(co2, 0.1) : 0 },
    ];
    goals.innerHTML = '';
    g.forEach(x => goals.appendChild(h('div.card', { style: { padding: '10px 12px', borderColor: x.ok ? 'var(--green)' : 'var(--line)' } }, h('div.row', { style: { justifyContent: 'space-between' } }, h('b', x.n), h('span', x.ok ? '✅' : '⬜')), h('div.small.muted', x.txt))));
    list.innerHTML = '';
    SOURCES.forEach(s => list.appendChild(h('div.li', h('span.le', s.e), h('div.lx', h('b', s.n), h('span', `cost ${s.cost} · pollution ${s.co2} · ${s.rel === 1 ? 'runs anytime' : s.k === 'hydro' ? 'mostly reliable, 1 river max' : 'only when ' + (s.k === 'wind' ? 'windy' : 'sunny')}`)),
      h('button.iconbtn', { 'aria-label': 'Remove ' + s.n, onclick: () => { if (mix[s.k] > 0) { mix[s.k]--; changed = true; sfx('click'); draw(); } } }, '−'),
      h('b', { style: { minWidth: '22px', textAlign: 'center' } }, String(mix[s.k])),
      h('button.iconbtn', { 'aria-label': 'Add ' + s.n, onclick: () => { if (used >= N) { msg.className = 'statusline warn'; msg.textContent = 'All 10 blocks used. Remove one first.'; sfx('wrong'); return; } if (s.max && mix[s.k] >= s.max) { msg.className = 'statusline warn'; msg.textContent = 'Only 1 hydro block: there\'s just one good river.'; sfx('wrong'); return; } mix[s.k]++; changed = true; sfx('place'); draw(); } }, '+'))));
    if (!won && g.every(x => x.ok)) mixFinish(false);
    else if (!won) {
      msg.className = 'statusline info'; msg.textContent = `${N - used} block${N - used === 1 ? '' : 's'} left to place.`;
      if (used === N && changed) { help.miss(); msg.textContent = 'All 10 blocks are placed, but a goal isn\'t met yet. Swap a block or two.'; }
    }
    changed = false;
  }
  draw();
}
let changed = false;

// ---------- Grid battery timing ----------
export function storageGame(el, cfg, done) {
  const slots = [
    { t: '3 AM', price: 30, solar: 0, dem: 3 }, { t: '9 AM', price: 40, solar: 2, dem: 4 }, { t: 'Noon', price: 10, solar: 6, dem: 5 },
    { t: '3 PM', price: 35, solar: 4, dem: 6 }, { t: '6 PM', price: 150, solar: 1, dem: 9 }, { t: '9 PM', price: 50, solar: 0, dem: 6 },
  ];
  const plan = slots.map(() => 0); // +1 charge, -1 discharge
  let won = false;
  const box = h('div.stack'); el.appendChild(box);
  box.append(h('div.goalbox', h('span.gn', '🔋'), h('div', { html: 'You run a grid battery that holds <b>4 units</b>. Each time slot you can <b>charge 2</b> (buy power) or <b>sell 2</b>. Buy low, sell high, and help the evening peak. Goal: earn <b>$250+</b>.' })));
  const chart = h('div.card', { style: { padding: '8px' } });
  const rows = h('div.list');
  const res = h('div.gridstat');
  const msg = h('div.statusline.info', 'Tap each time slot to choose: idle → charge → sell.');
  const run = h('button.btn', '▶️ Run the day');
  box.append(chart, rows, res, msg, run);
  let stDone = false;
  const stFinish = (skipped, cash) => {
    stDone = true; help.finish(); run.remove();
    if (!skipped) { sfx('win'); confetti(80); }
    msg.className = 'statusline ' + (skipped ? 'info' : 'ok');
    msg.textContent = skipped ? '⏭️ Skipped. The trick: charge when power is cheap (like noon) and sell at the 6 PM peak.' : `✨ $${cash} profit. You bought cheap midday solar and sold it at the 6 PM peak. That's exactly how real grid batteries earn money and replace expensive peaker plants.`;
    stepNext(box, true, () => done({ ok: true }));
  };
  const help = helper(box, {
    showMe: () => { [1, 0, 1, 0, -1, -1].forEach((v, i) => plan[i] = v); draw(); run.classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 Charge at 3 AM and noon (cheap), sell at 6 PM and 9 PM (expensive). Now tap Run the day.'; },
    skip: () => stFinish(true),
  });
  function sim() {
    let soc = 0, cash = 0, err = null;
    plan.forEach((p, i) => { soc += p * 2; if (soc < 0 && !err) err = `At ${slots[i].t} the battery is empty. You can't sell what you don't have.`; if (soc > 4 && !err) err = `At ${slots[i].t} the battery would overflow. It only holds 4 units.`; cash += -p * 2 * slots[i].price; });
    return { soc, cash, err };
  }
  function draw() {
    const W = 300, bw = 40;
    chart.innerHTML = `<svg viewBox="0 0 ${W + 20} 150" style="width:100%"><text x="6" y="14" font-size="11" fill="#CED3D6" font-weight="600"><tspan fill="#E8B341">■</tspan> solar  <tspan fill="#B6BFC4">■</tspan> demand  · price per MWh</text>
      ${slots.map((s, i) => { const x = 14 + i * 50; return `<rect x="${x}" y="${130 - s.dem * 11}" width="${bw / 2}" height="${s.dem * 11}" fill="#B6BFC4"/><rect x="${x + bw / 2}" y="${130 - s.solar * 11}" width="${bw / 2}" height="${s.solar * 11}" fill="#E8B341"/><text x="${x + bw / 2}" y="145" text-anchor="middle" font-size="10" fill="#fff" font-weight="800">${s.t}</text><text x="${x + bw / 2}" y="${124 - s.dem * 11}" text-anchor="middle" font-size="10" fill="${s.price > 100 ? '#C0574A' : '#6FD08C'}" font-weight="900">$${s.price}</text>`; }).join('')}</svg>`;
    rows.innerHTML = '';
    slots.forEach((s, i) => rows.appendChild(h('button.li', { onclick: () => { if (won) return; plan[i] = plan[i] === 0 ? 1 : plan[i] === 1 ? -1 : 0; sfx('click'); draw(); } },
      h('span.le', ['⏸️', '🔌', '💰'][plan[i] === 0 ? 0 : plan[i] === 1 ? 1 : 2]), h('div.lx', h('b', s.t), h('span', `Price $${s.price} per unit`)),
      h('span.pill' + (plan[i] === 1 ? '.c' : plan[i] === -1 ? '.y' : ''), plan[i] === 1 ? 'Charge +2' : plan[i] === -1 ? 'Sell 2' : 'Idle'))));
    const { soc, cash, err } = sim();
    res.innerHTML = '';
    res.append(h('div', h('b', `$${cash}`), h('span', 'profit')), h('div', h('b', `${Math.max(0, Math.min(4, soc))}/4`), h('span', 'charge at end')), h('div', h('b', plan[4] === -1 ? '✅' : '❌'), h('span', 'helped 6 PM peak')));
    if (err) { msg.className = 'statusline warn'; msg.textContent = err; } else { msg.className = 'statusline info'; msg.textContent = 'Tap slots to plan, then run the day.'; }
  }
  run.onclick = () => {
    if (won) return;
    const { cash, err } = sim();
    if (stDone) return;
    if (err) { sfx('wrong'); msg.className = 'statusline warn'; msg.textContent = err; help.miss(); return; }
    if (cash >= 250 && plan[4] === -1) stFinish(false, cash);
    else { sfx('wrong'); help.miss(); msg.className = 'statusline warn'; msg.textContent = cash < 250 ? `Only $${cash}. Hint: when is power cheapest? When is it most expensive?` : 'Make sure you sell during the 6 PM peak, when the city needs it most.'; }
  };
  draw();
}
