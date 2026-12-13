// Job runner: a customer job is a list of steps on the real bench. It keeps the labor clock,
// the parts bill, the safety record and the verified fix, then writes the invoice.
import { h, toast, seeded, hashStr } from '../core/ui.js';
import { S, save, addXP, addCoins, award, markPlayed, log, emit, levelDone } from '../core/store.js';
import { benchSound, buzz } from '../core/fx.js';
import { levelById } from '../data/levels.js';
import { openBench } from './board.js';
import { createMeter } from './meter.js';
import { CATALOG, usd } from './parts.js';
import { ppeBar } from './handtools.js';

export const WJ = () => { S.workshop ||= { builds: {} }; S.workshop.jobs ||= {}; return S.workshop; };

// A job opens when its level is done and the job before it is finished.
export function jobState(job, JOBS) {
  if (!levelDone(job.level)) return { open: false, why: `Finish level ${job.level}: ${levelById(job.level)?.title || ''}` };
  const prev = JOBS[JOBS.indexOf(job) - 1];
  if (prev && !WJ().jobs[prev.id]) return { open: false, why: `Finish job ${prev.n} first: ${prev.title}` };
  return { open: true };
}

// ---------- reusable step widgets ----------
// Multiple choice with a real consequence: a wrong pick costs labor time (and sometimes money).
export function choice(area, ctx, { q, options, onRight, shuffle = true }) {
  const opts = shuffle ? [...options].sort((a, b) => hashStr(ctx.job.id + a.t) - hashStr(ctx.job.id + b.t)) : options;
  const fb = h('div.toolmsg', '');
  const box = h('div.choice', h('div.q', { html: q }), ...opts.map(o => h('button.copt', {
    'data-ok': o.ok ? '1' : '0',
    onclick: e => {
      if (box.dataset.solved) return;
      const b = e.currentTarget;
      if (o.ok) {
        box.dataset.solved = '1'; b.classList.add('right'); benchSound('beep');
        fb.innerHTML = o.why || 'Right.'; fb.className = 'toolmsg ok';
        onRight ? onRight(o) : ctx.done();
      } else {
        b.classList.add('wrong'); b.disabled = true; buzz(25);
        if (o.min) ctx.labor(o.min, 'wrong turn');
        if (o.usd) ctx.spend(o.usd, o.part || 'parts you didn\'t need');
        fb.innerHTML = (o.why || 'Not quite.') + (o.min ? ` <span class="muted">(+${o.min} min)</span>` : '') + (o.usd ? ` <span class="muted">(${usd(o.usd)} wasted)</span>` : '');
        fb.className = 'toolmsg bad';
      }
    },
  }, h('span', { html: o.t }))), fb);
  area.append(box);
  return box;
}

// Put steps in the right order. Each wrong tap costs time; some wrong orders are dangerous (onDanger).
export function order(area, ctx, { q, items, onDone }) {
  // items: [{ t, why }] in the correct order; shown shuffled
  const shown = items.map((x, i) => ({ ...x, i })).sort((a, b) => hashStr(ctx.job.id + a.t) - hashStr(ctx.job.id + b.t));
  let next = 0;
  const list = h('ol.orderdone');
  const fb = h('div.toolmsg');
  const btns = h('div.orderopts', shown.map(x => h('button.copt', {
    'data-i': x.i,
    onclick: e => {
      if (x.i === next) {
        e.currentTarget.remove(); list.append(h('li', h('b', x.t), x.why ? h('div.small.muted', { html: x.why }) : null)); next++; benchSound('click');
        fb.textContent = ''; fb.className = 'toolmsg';
        if (next === items.length) { fb.innerHTML = 'That\'s the order a pro uses.'; fb.className = 'toolmsg ok'; onDone ? onDone() : ctx.done(); }
      } else {
        buzz(25); ctx.labor(1, 'wrong order');
        const want = items[next];
        if (x.danger) { ctx.violate(x.danger.key, x.danger.msg); fb.innerHTML = `<b>Unsafe.</b> ${x.danger.msg}`; }
        else fb.innerHTML = `Not yet. ${want.hint || 'Think about what has to happen first.'}`;
        fb.className = 'toolmsg bad';
      }
    },
  }, x.t)));
  area.append(h('div.choice', h('div.q', { html: q }), list, btns, fb));
}

// Type a number. Accepts answers within tol (fraction). Shows the worked math after.
export function calc(area, ctx, { q, unit, answer, tol = 0.05, work, onRight, min = 1 }) {
  const inp = h('input.calcin', { type: 'text', inputmode: 'decimal', 'aria-label': q.replace(/<[^>]+>/g, ''), placeholder: '?' });
  const fb = h('div.toolmsg');
  let tries = 0, solved = false;
  const check = () => {
    if (solved) return;
    const v = parseFloat(String(inp.value).replace(/,/g, ''));
    if (!isFinite(v)) { fb.textContent = 'Type a number.'; return; }
    tries++;
    if (Math.abs(v - answer) <= Math.abs(answer) * tol) {
      solved = true; inp.disabled = true; benchSound('beep');
      fb.innerHTML = `<b>Right.</b> ${work}`; fb.className = 'toolmsg ok';
      onRight ? onRight(v) : ctx.done();
    } else {
      ctx.labor(min, 'recalculating'); buzz(25);
      fb.innerHTML = tries >= 2 ? `Not quite. Here's the math: ${work}<br>Type the answer to go on.` : `Not quite (${v > answer ? 'too high' : 'too low'}). Check your math. <span class="muted">(+${min} min)</span>`;
      fb.className = 'toolmsg bad';
    }
  };
  area.append(h('div.choice', h('div.q', { html: q }), h('div.calcrow', inp, h('span.mono', unit), h('button.bbtn', { 'data-act': 'check', onclick: check }, 'Check')), fb));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  return inp;
}

// Did the meter just read this? m: { mode, a, b (nets, any order unless ordered), test(value) }
export function readMatches(r, m, bench) {
  if (!r || !r.ok || r.mode !== m.mode) return false;
  const net = id => id && bench.G.byId[id] ? bench.G.byId[id].net : id;
  const A = m.a && (bench.G.byId[m.a] ? net(m.a) : m.a), B = m.b && (bench.G.byId[m.b] ? net(m.b) : m.b);
  const nets = [r.redNet, r.blackNet];
  if (A && B) { const same = nets[0] === A && nets[1] === B, swap = nets[0] === B && nets[1] === A; if (!(m.ordered ? same : same || swap)) return false; }
  return m.test ? m.test(r.value) : true;
}

// ---------- the runner ----------
export function runJob(view, job, { JOBS, exit, onFinish } = {}) {
  document.body.classList.add('shop', 'fullscreen');
  const rng = seeded(hashStr(job.id + ':' + Date.now()));
  const J = { labor: 0, spent: 0, issues: {}, verified: false, skipped: false, data: {}, ppe: { glasses: false, esd: false }, lines: [] };
  let si = -1, current = null;
  const wrap = h('div.wk.job');
  const bar = h('i');
  const head = h('div.jobtop', h('button.bbtn.ghost', { 'aria-label': 'Close job', onclick: () => exit() }, 'Close'), h('div.jprog', bar), h('span.mono.small', `JOB ${String(job.n).padStart(2, '0')}`));
  const meters = h('div.jmeters');
  const body = h('div');
  wrap.append(head, meters, body);
  view.append(wrap);

  function drawMeters() {
    const iss = Object.keys(J.issues).length;
    meters.replaceChildren(
      h('div.jm' + (J.labor > job.minutes ? '.over' : ''), h('span', 'Labor'), h('b.mono', `${J.labor} / ${job.minutes} min`)),
      h('div.jm' + (J.spent > job.budget ? '.over' : ''), h('span', 'Parts'), h('b.mono', `${usd(J.spent)} / ${usd(job.budget)}`)),
      h('div.jm' + (iss ? '.over' : ''), h('span', 'Safety'), h('b.mono', iss ? `${iss} issue${iss > 1 ? 's' : ''}` : 'clean')));
  }
  const ctx = {
    job, data: J.data, rng, J,
    labor(min, why) { J.labor += min; drawMeters(); },
    spend(v, what) { J.spent = Math.round((J.spent + v) * 100) / 100; J.lines.push([what, v]); drawMeters(); },
    refund(v, what) { J.spent = Math.max(0, Math.round((J.spent - v) * 100) / 100); const i = J.lines.findIndex(l => l[0] === what && l[1] === v); if (i >= 0) J.lines.splice(i, 1); drawMeters(); },
    violate(key, msg) {
      if (J.issues[key]) return;
      J.issues[key] = msg; drawMeters(); buzz([30, 40, 30]);
      toast('Safety: ' + msg.split('.')[0], 3200);
    },
    need(list, why) { for (const k of list) if (!J.ppe[k]) ctx.violate('ppe-' + k, `${k === 'glasses' ? 'No safety glasses' : 'No ESD strap'} ${why}.`); },
    verify() { J.verified = true; },
    done(label) { showNext(label); },
    status(html, kind) { current?.bench?.setStatus(html, kind); },
    get cur() { return current; },
    // A bench plus a meter with the job's money, time and safety hooks wired in.
    // Step-specific reactions go through ctx.on({ onRead, onTick, onEdit, onEvent }) so a later step can reuse the bench.
    bench(opts = {}) {
      let b;
      const placedCost = new Map();
      const H = () => current.h || {};
      const act = () => { if (current.needs) { const [list, why] = current.needs; current.needs = null; ctx.need(list, why); } };
      b = openBench({
        rows: 20, ...opts,
        onLiveEdit: () => { ctx.violate('live', 'Changed the circuit with the power on. Disconnect power first.'); b.setStatus('Power was on while you changed the circuit. A pro disconnects power first.', 'warn'); },
        onEdit: (kind, p) => {
          act();
          const c = CATALOG[p.cat];
          if (kind === 'place' && !p.preset) { ctx.labor(1, 'placing parts'); if (c.price) { ctx.spend(c.price, c.short); placedCost.set(p.uid, c.price); } }
          if (kind === 'remove' && placedCost.has(p.uid) && !p.s?.burnt && !p.s?.vented && !p.s?.swollen) { ctx.refund(placedCost.get(p.uid), c.short); placedCost.delete(p.uid); }
          if (kind === 'remove' && c.type === 'cap' && Math.abs(p.s?.v || 0) > 3) ctx.violate('discharge', `Pulled out a capacitor still charged to ${Math.abs(p.s.v).toFixed(1)} V. Discharge it through a resistor first.`);
          H().onEdit && H().onEdit(kind, p, b);
        },
        onPower: on => { act(); H().onPower && H().onPower(on, b); },
        onEvent: (ev, p, bb) => { H().onEvent && H().onEvent(ev, p, bb); },
        onTick: (bb, dt) => { H().onTick && H().onTick(bb, dt); },
      });
      const m = createMeter(b, {
        onEvent: (k, info) => {
          if (k === 'fuse-replace') { ctx.spend(info.price, 'meter fuse'); ctx.labor(3, 'replacing meter fuse'); }
          if (k === 'fuse') { b.setStatus('<b>Pop.</b> The meter\'s fuse blew: the red lead was in a current jack while the probes were across a voltage. Current is measured in series (break the circuit), never across a source.', 'bad'); ctx.labor(2, 'blown meter fuse'); }
          if (k === 'ohm-live') b.setStatus('Ohms on a live circuit give garbage numbers. Power off first.', 'warn');
          H().onMeter && H().onMeter(k, info);
        },
        onRead: r => { if (r.ok) act(); H().onRead && H().onRead(r, b, m); },
      });
      b.placed.forEach(p => { p.preset = true; });
      const el = h('div.benchbox', b.el, h('h3.toolh', 'Multimeter'), m.el);
      current.bench = b; current.meter = m; current.benchEl = el;
      return { bench: b, meter: m, el };
    },
    on(handlers) { current.h = { ...(current.h || {}), ...handlers }; },
    // Check the safety kit the first time the player actually does something in this step.
    needOnAction(list, why) { current.needs = [list, why]; },
    // Keep the bench from the previous step (same circuit, same probes).
    reuse() { return current.prev; },
  };

  function brief() {
    body.replaceChildren();
    window.scrollTo(0, 0);
    const rec = WJ().jobs[job.id];
    body.append(h('div.ticket',
      h('div.tickhead', h('span.tag', 'WORK ORDER'), h('span.mono.small', job.where || '')),
      h('h1', job.title),
      h('div.cust', h('b', job.who), h('blockquote', { html: job.note })),
      h('div.kv', h('b', 'Quote'), h('span', usd(job.quote) + ' (labor + parts)'), h('b', 'Parts budget'), h('span', usd(job.budget)), h('b', 'Labor time'), h('span', `${job.minutes} min`), h('b', 'Bring'), h('span', job.bring || 'Multimeter, hand tools')),
      job.parts?.length ? h('details.partlist', h('summary', 'Parts on hand (US prices)'), h('table', job.parts.map(([n, p]) => h('tr', h('td', n), h('td.mono', usd(p)))))) : null,
      h('div.small.muted', { style: { marginTop: '8px' } }, 'Three marks on the invoice: the fix is verified with a meter, a clean safety record, and on time and under budget.'),
      rec ? h('div.small', { style: { marginTop: '6px' } }, `Your best: ${rec.stars}/3 marks.`) : null),
      h('button.wbtn.go', { 'data-act': 'start', onclick: () => { benchSound('click'); next(); } }, 'Take the job'));
  }

  function showNext(label) {
    if (current?.nextShown) return;
    current.nextShown = true;
    const last = si === job.steps.length - 1;
    current.after.replaceChildren(h('button.wbtn.go', { 'data-act': 'next', onclick: () => { benchSound('click'); next(); } }, label || (last ? 'Write the invoice' : 'Next step')));
    current.after.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }
  function next() {
    const st0 = job.steps[si + 1];
    const keep = st0?.reuse && current?.bench ? { bench: current.bench, meter: current.meter, el: current.benchEl } : null;
    if (!keep) current?.bench?.destroy?.();
    si++;
    if (si >= job.steps.length) return invoice();
    const st = job.steps[si];
    bar.style.width = (si / job.steps.length) * 100 + '%';
    body.replaceChildren();
    window.scrollTo(0, 0);
    const area = h('div.jarea'), after = h('div.jafter');
    current = { area, after, nextShown: false, prev: keep, bench: keep?.bench, meter: keep?.meter, benchEl: keep?.el };
    const hintBox = h('div');
    const tech = st.hint ? h('button.bbtn.ghost.small', { 'data-act': 'hint', onclick: () => {
      ctx.labor(3, 'asked the senior tech');
      hintBox.replaceChildren(h('div.toolmsg', { html: '<b>Senior tech:</b> ' + st.hint }), st.skip !== false ? h('button.bbtn.ghost', { 'data-act': 'skip', onclick: () => { J.skipped = true; st.skip && st.skip(ctx); toast('The senior tech finished this step. The fix won\'t count as yours.', 3000); showNext(); } }, 'Let the senior tech do this step') : null);
      tech.remove();
    } }, 'Ask the senior tech (+3 min)') : null;
    body.append(h('div.jstep', h('div.jsteph', h('span.mono', `${si + 1}/${job.steps.length}`), h('b', st.title)), h('div.jtext', { html: st.text })),
      st.ppe !== false ? ppeBar(J.ppe) : null, area, h('div.jtech', tech, hintBox), after);
    st.run(area, ctx);
  }

  function invoice() {
    bar.style.width = '100%';
    body.replaceChildren();
    window.scrollTo(0, 0);
    const fixed = J.verified && !J.skipped;
    const safe = Object.keys(J.issues).length === 0;
    const onTime = J.labor <= job.minutes && J.spent <= job.budget;
    const marks = [fixed, safe, onTime];
    const stars = marks.filter(Boolean).length;
    const prev = WJ().jobs[job.id];
    const first = !prev;
    const gain = Math.max(0, stars - (prev?.stars || 0));
    const xp = first ? 60 + stars * 20 : 10 + gain * 20;
    const coins = first ? 25 + stars * 10 : gain * 10;
    WJ().jobs[job.id] = { stars: Math.max(stars, prev?.stars || 0), at: prev?.at || Date.now(), last: Date.now(), plays: (prev?.plays || 0) + 1, best: { labor: Math.min(J.labor, prev?.best?.labor ?? Infinity), spent: Math.min(J.spent, prev?.best?.spent ?? Infinity) } };
    addXP(xp); if (coins) addCoins(coins); markPlayed(); log('job', { id: job.id, stars });
    save(true); // write the finished job to the phone right away
    award('wfirst');
    if (stars === 3) award('w3star');
    if (Object.keys(WJ().jobs).length >= 3) award('wbuilder3');
    emit('stats');
    const profit = job.quote - J.spent;
    const rows = [
      ['Fix verified with a meter', fixed, fixed ? 'You measured that it works.' : J.skipped ? 'The senior tech did a step for you.' : 'Not verified.'],
      ['Safety', safe, safe ? 'No shortcuts.' : Object.values(J.issues).join(' ')],
      ['On time and under budget', onTime, `${J.labor} of ${job.minutes} min · ${usd(J.spent)} of ${usd(job.budget)} parts`],
    ];
    body.append(h('div.invoice',
      h('div.tickhead', h('span.tag' + (stars === 3 ? '.ok' : ''), 'INVOICE'), h('span.mono.small', `#${1000 + job.n * 37 + (prev?.plays || 0)}`)),
      h('h1', job.title), h('div.small.muted', job.who),
      h('table.inv', h('tr', h('td', 'Quoted job'), h('td.mono', usd(job.quote))), ...J.lines.map(([n, v]) => h('tr.cost', h('td', n), h('td.mono', '−' + usd(v)))), h('tr.tot', h('td', 'Shop keeps'), h('td.mono', usd(profit)))),
      h('div.marks', rows.map(([t, ok, note]) => h('div.mark' + (ok ? '.ok' : ''), h('span.mk', ok ? '✓' : '–'), h('div', h('b', t), h('div.small.muted', note))))),
      h('div.kv', { style: { marginTop: '10px' } }, h('b', 'XP'), h('span', '+' + xp), h('b', 'Coins'), h('span', '+' + coins))),
      h('div.panel.pro', h('h3', 'What a real pro would do'), h('div', { html: job.pro })),
      job.rw ? h('div.panel', h('h3', 'Real world notes'), h('ul.rwl', job.rw.map(x => h('li', { html: x })))) : null,
      h('button.wbtn.go', { 'data-act': 'back', onclick: () => exit() }, 'Back to the job board'),
      stars < 3 ? h('button.wbtn.sec', { 'data-act': 'again', onclick: () => onFinish && onFinish('again') }, 'Do the job again') : null);
    benchSound(stars === 3 ? 'beep' : 'click');
  }
  drawMeters();
  brief();
  return ctx;
}
