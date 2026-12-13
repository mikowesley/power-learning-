// Hand tools: wire strippers, soldering iron, heat shrink and a heat gun, plus the safety kit.
// Each tool is a small panel that reports what really happened (clean strip, nicked strands,
// cold joint ...). Numbers are real shop numbers; simplifications say so in a "real world" note.
import { h } from '../core/ui.js';
import { benchSound } from '../core/fx.js';
import { buzz } from '../core/fx.js';

// ---------- wire data (copper, stranded hook-up / landscape wire) ----------
// AWG: conductor diameter (mm), resistance (Ω per 1000 ft at 20 °C), typical insulated diameter (mm)
export const AWG = {
  8: { d: 3.26, ohmKft: 0.6282, od: 4.6 },
  10: { d: 2.59, ohmKft: 0.999, od: 3.9 },
  12: { d: 2.05, ohmKft: 1.588, od: 3.3 },
  14: { d: 1.63, ohmKft: 2.525, od: 2.9 },
  16: { d: 1.29, ohmKft: 4.016, od: 2.4 },
  18: { d: 1.02, ohmKft: 6.385, od: 2.1 },
  20: { d: 0.81, ohmKft: 10.15, od: 1.8 },
  22: { d: 0.64, ohmKft: 16.14, od: 1.6 },
};
// 2:1 heat shrink (inches → mm): supplied inside diameter, and the most it shrinks down to.
export const SHRINK = [
  { id: '1/16', name: '1/16"', d: 1.6, rec: 0.8, price: 0.1 },
  { id: '3/32', name: '3/32"', d: 2.4, rec: 1.2, price: 0.1 },
  { id: '1/8', name: '1/8"', d: 3.2, rec: 1.6, price: 0.12 },
  { id: '3/16', name: '3/16"', d: 4.8, rec: 2.4, price: 0.15 },
  { id: '1/4', name: '1/4"', d: 6.4, rec: 3.2, price: 0.18 },
];
const NS = 'http://www.w3.org/2000/svg';
const mk = html => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 360 120'); s.setAttribute('class', 'toolsvg'); s.innerHTML = html; return s; };
const INS = { red: ['#C8261C', '#7E140E'], black: ['#262829', '#060707'], white: ['#E8E6DE', '#A6A49A'], green: ['#2F8A46', '#175A27'] };

// ---------- wire strippers ----------
// opts: awg (the wire), color, target [minMm, maxMm], onDone({ok, quality, len, msg}), labor(min)
export function stripper(opts) {
  const awg = opts.awg, W = AWG[awg], color = opts.color || 'black';
  const [tmin, tmax] = opts.target || [8, 11];
  let notch = null, len = 6, done = false;
  const pic = h('div.toolpic');
  const msg = h('div.toolmsg', `The wire is printed <b>${awg} AWG</b>. Pick the notch on the strippers, set how much to strip, then squeeze.`);
  const notches = h('div.notchrow', [10, 12, 14, 16, 18, 20, 22].map(g => h('button.bbtn.notch', { 'data-awg': g, onclick: () => { notch = g; benchSound('click'); sync(); } }, String(g))));
  const lenIn = h('input.knob', { type: 'range', min: 2, max: 25, step: 1, value: len, 'aria-label': 'Strip length', oninput: e => { len = +e.target.value; sync(); } });
  const lenLab = h('b.mono');
  const go = h('button.wbtn', { 'data-tool': 'strip', onclick: squeeze }, 'Squeeze and pull');
  const el = h('div.tool', h('div.toolhead', h('b', 'Wire strippers'), h('span.tag', '10–22 AWG')), pic, h('div.small.muted', 'Notch (AWG):'), notches,
    h('div.wrow', h('span', 'Strip length'), lenIn), h('div.small', 'Length: ', lenLab), go, msg);
  function draw(state = {}) {
    const ins = INS[color] || INS.black, cu = W.d * 7, od = W.od * 7, L = len * 6;
    const x0 = 330 - L;
    const nicks = state.nicked ? Array.from({ length: 4 }, (_, i) => `<path d="M${x0 + 2} ${60 - cu / 2 + i * cu / 4}l-6 ${cu / 8}" stroke="#7A2A10" stroke-width="2"/>`).join('') : '';
    pic.replaceChildren(mk(`<rect width="360" height="120" rx="8" fill="#1B2328"/>
      <rect x="10" y="${60 - od / 2}" width="${x0 - 10}" height="${od}" rx="${od / 2}" fill="${ins[0]}" stroke="${ins[1]}"/>
      <text x="40" y="${64}" font-size="9" fill="${color === 'white' ? '#333' : '#EEE'}" font-family="ui-monospace,monospace">${awg} AWG STRANDED</text>
      ${state.stripped ? `<rect x="${x0}" y="${60 - cu / 2}" width="${L}" height="${cu}" fill="#C98A4A"/>${Array.from({ length: 5 }, (_, i) => `<line x1="${x0}" x2="${x0 + L}" y1="${60 - cu / 2 + (i + 0.5) * cu / 5}" y2="${60 - cu / 2 + (i + 0.5) * cu / 5}" stroke="#E7B07A" stroke-width=".8"/>`).join('')}${nicks}`
        : `<rect x="${x0}" y="${60 - od / 2}" width="${L}" height="${od}" rx="${od / 2}" fill="${ins[0]}" stroke="${ins[1]}" opacity="${state.stretched ? .6 : 1}"/>`}
      <line x1="${x0}" x2="${x0}" y1="${60 - od / 2 - 14}" y2="${60 + od / 2 + 14}" stroke="#7FD3FF" stroke-dasharray="3 3"/>
      <text x="${x0}" y="${60 - od / 2 - 18}" text-anchor="middle" font-size="9" fill="#7FD3FF" font-family="ui-monospace,monospace">cut here</text>
      <text x="345" y="112" text-anchor="end" font-size="8" fill="#8C9AA3" font-family="ui-monospace,monospace">${(len / 25.4).toFixed(2)}" (${len} mm)</text>`));
  }
  function sync() {
    notches.querySelectorAll('.notch').forEach(b => b.classList.toggle('on', +b.dataset.awg === notch));
    lenLab.textContent = `${len} mm (${(len / 25.4).toFixed(2)}")`;
    if (!done) draw();
  }
  function squeeze() {
    if (done) return;
    if (notch == null) { msg.innerHTML = 'Pick a notch first. The number must match the wire gauge.'; return; }
    opts.labor && opts.labor(1, 'stripping');
    benchSound('snap'); buzz(15);
    if (notch > awg) { // smaller hole than the wire: the blades bite the copper
      draw({ stripped: true, nicked: true });
      msg.innerHTML = `<b>Nicked.</b> The ${notch} AWG notch is smaller than ${awg} AWG wire, so the blades cut into the copper strands. Nicked wire breaks and runs hot. Cut it back and strip again.`;
      msg.className = 'toolmsg bad'; opts.onTry && opts.onTry('nicked'); return;
    }
    if (notch <= awg - 4) {
      draw({ stretched: true });
      msg.innerHTML = `<b>Nothing came off.</b> The ${notch} AWG notch is much bigger than the wire, so it only squeezed the insulation.`;
      msg.className = 'toolmsg warn'; opts.onTry && opts.onTry('loose'); return;
    }
    draw({ stripped: true });
    if (len < tmin) { msg.innerHTML = `<b>Too short.</b> ${len} mm of copper isn't enough for this joint (aim for ${tmin}–${tmax} mm). Strip a bit more.`; msg.className = 'toolmsg warn'; opts.onTry && opts.onTry('short'); return; }
    if (len > tmax) { msg.innerHTML = `<b>Too long.</b> ${len} mm of bare copper will stick out past the joint and the heat shrink (aim for ${tmin}–${tmax} mm). Trim it.`; msg.className = 'toolmsg warn'; opts.onTry && opts.onTry('long'); return; }
    done = true;
    const quality = notch === awg ? 'clean' : 'ragged';
    msg.innerHTML = quality === 'clean' ? `<b>Clean strip.</b> ${len} mm of bright, uncut strands. Twist them tight so no strand sticks out.` : `<b>Stripped, a little ragged.</b> The ${notch} notch is one size big, so the insulation tore instead of cutting clean. Usable. The matching ${awg} notch is cleaner.`;
    msg.className = 'toolmsg ok';
    go.disabled = true;
    opts.onDone && opts.onDone({ ok: true, quality, len });
  }
  sync();
  return { el };
}

// ---------- soldering a splice: heat shrink first, twist, iron temperature, heat, feed solder, shrink ----------
// opts: awg, labor(min), onDone({quality: good|cold|hot, sleeve: bool, fit, msg}), onTry(kind), ppe() -> {glasses}
export function splicer(opts) {
  const awg = opts.awg, W = AWG[awg];
  const jointD = W.d * 2.1; // two conductors twisted side by side, roughly
  let sleeve = null, sleeveOn = false, twisted = false, temp = 330, solder = '63/37', T = 22, heatS = 0, heating = false, timer = 0, joint = null, shrinkPct = 0, shrinkT = 0;
  const msg = h('div.toolmsg', 'A pro splices in this order: slide on heat shrink, twist the wires, heat the joint, feed solder into the joint (not the iron), let it cool, then shrink the tube over it.');
  const pic = h('div.toolpic');
  const step = h('div.toolsteps');
  const el = h('div.tool', h('div.toolhead', h('b', 'Soldering station'), h('span.tag', 'temperature-controlled iron')), pic, step, msg,
    h('p.rw', h('b', 'Real world: '), `Joint temperature here is a simple heating curve (the joint warms toward the iron with a ~1.5 s time constant for ${awg} AWG). Real joints vary with tip size, tinning and flux. Outdoors, use adhesive-lined (3:1) heat shrink so water can't creep in.`));
  function draw() {
    const glow = T > 150 ? Math.min(.8, (T - 150) / 250) : 0;
    const jcol = joint ? (joint === 'good' ? '#DDE2E6' : joint === 'cold' ? '#8A8D86' : '#6E5236') : twisted ? '#C98A4A' : '#C98A4A';
    const s = sleeve ? SHRINK.find(x => x.id === sleeve) : null;
    const sw = s ? (shrinkPct >= 100 ? Math.max(s.rec, W.od) : s.d) * 7 : 0;
    const sx = sleeveOn && joint && shrinkT > 0 ? 150 : 40;
    pic.replaceChildren(mk(`<rect width="360" height="120" rx="8" fill="#1B2328"/>
      <rect x="0" y="${60 - W.od * 3.5}" width="140" height="${W.od * 7}" rx="6" fill="#262829"/><rect x="220" y="${60 - W.od * 3.5}" width="140" height="${W.od * 7}" rx="6" fill="#262829"/>
      ${twisted ? `<rect x="140" y="${60 - jointD * 3.5}" width="80" height="${jointD * 7}" rx="${jointD * 3.5}" fill="${jcol}"/><path d="M140 60 q10 -${jointD * 3} 20 0 t20 0 t20 0 t20 0" stroke="#8A5A2A" fill="none" stroke-width="1.2" opacity=".6"/>`
        : `<rect x="140" y="${60 - W.d * 3.5}" width="30" height="${W.d * 7}" fill="#C98A4A"/><rect x="190" y="${60 - W.d * 3.5}" width="30" height="${W.d * 7}" fill="#C98A4A"/>`}
      ${joint === 'good' ? `<ellipse cx="172" cy="${60 - jointD * 2}" rx="22" ry="3" fill="#fff" opacity=".7"/>` : ''}
      ${joint === 'cold' ? Array.from({ length: 7 }, (_, i) => `<circle cx="${148 + i * 10}" cy="${60 + ((i % 3) - 1) * 4}" r="3" fill="#6E716A"/>`).join('') : ''}
      ${sleeveOn ? `<rect x="${sx}" y="${60 - sw / 2}" width="70" height="${sw}" rx="4" fill="#111" opacity="${shrinkPct >= 100 ? 1 : .85}" stroke="#333"/>${shrinkPct > 0 && shrinkPct < 100 ? `<text x="${sx + 35}" y="${60 - sw / 2 - 4}" text-anchor="middle" font-size="9" fill="#9FB0BC">${Math.round(shrinkPct)}%</text>` : ''}${shrinkT > 160 ? `<rect x="${sx}" y="${60 - sw / 2}" width="70" height="${sw}" rx="4" fill="#7A4A1A" opacity=".5"/>` : ''}` : ''}
      ${heating ? `<g transform="translate(180 ${60 - jointD * 3.5}) rotate(-35)"><rect x="-3" y="-80" width="6" height="70" fill="url(#g-steel)"/><path d="M-3 -10 L0 0 L3 -10Z" fill="#AAA"/><rect x="-8" y="-130" width="16" height="50" rx="5" fill="#2A2D30"/></g>` : ''}
      ${glow ? `<circle cx="180" cy="60" r="30" fill="#FF7A1A" opacity="${glow * .5}" filter="url(#f-soft)"/>` : ''}
      <text x="10" y="112" font-size="9" fill="#8C9AA3" font-family="ui-monospace,monospace">iron ${temp} °C · solder ${solder}${heatS ? ` · heated ${heatS.toFixed(1)} s` : ''}</text>`));
  }
  const melt = () => solder === '63/37' ? 183 : 217;
  function render() {
    step.replaceChildren();
    // 1: heat shrink choice and slide on
    step.append(h('div.tstep' + (sleeveOn ? '.done' : ''),
      h('b', '1. Heat shrink (2:1)'), h('div.small.muted', `Joint ≈ ${jointD.toFixed(1)} mm thick · wire insulation ${W.od} mm.`),
      h('div.notchrow', SHRINK.map(s => h('button.bbtn.notch', { 'data-shrink': s.id, class: 'bbtn notch' + (sleeve === s.id ? ' on' : ''), onclick: () => { if (sleeveOn) return; sleeve = s.id; render(); } }, s.name))),
      h('button.bbtn', { 'data-tool': 'slide', disabled: sleeveOn || !sleeve || joint, onclick: () => { const s = SHRINK.find(x => x.id === sleeve); if (s.d < jointD) { msg.innerHTML = `<b>It won't fit.</b> ${s.name} tube is ${s.d} mm inside; the joint will be ${jointD.toFixed(1)} mm. Pick a bigger size.`; msg.className = 'toolmsg warn'; return; } sleeveOn = true; benchSound('click'); msg.innerHTML = 'Tube slid on, parked well away from where the heat will be.'; msg.className = 'toolmsg'; render(); } }, sleeveOn ? 'Slid on, parked away' : 'Slide it onto the wire')));
    // 2: twist
    step.append(h('div.tstep' + (twisted ? '.done' : ''), h('b', '2. Twist'), h('button.bbtn', { 'data-tool': 'twist', disabled: twisted, onclick: () => { twisted = true; opts.labor && opts.labor(1, 'twisting'); benchSound('click'); render(); } }, twisted ? 'Twisted (inline splice)' : 'Twist the strands together')));
    // 3: iron
    const tIn = h('input.knob', { type: 'range', min: 200, max: 480, step: 10, value: temp, 'aria-label': 'Iron temperature', oninput: e => { temp = +e.target.value; tLab.textContent = temp + ' °C'; draw(); } });
    const tLab = h('b.mono', temp + ' °C');
    const heatBtn = h('button.wbtn.sec', { 'data-tool': 'heat', disabled: !twisted || joint }, 'Hold to heat the joint');
    const start = e => { e.preventDefault(); if (!twisted || joint) return; heating = true; heatBtn.classList.add('on'); tick(); };
    const stop = () => { heating = false; heatBtn.classList.remove('on'); };
    heatBtn.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => heatBtn.addEventListener(k, stop));
    step.append(h('div.tstep' + (joint ? '.done' : ''), h('b', '3. Solder'),
      h('div.wrow', h('span', 'Iron temp'), tIn), h('div.small', 'Set: ', tLab, '. Solder: ',
        h('select.wsel', { 'aria-label': 'Solder', onchange: e => { solder = e.target.value; draw(); } }, h('option', { value: '63/37' }, '63/37 tin-lead, rosin core (melts 183 °C)'), h('option', { value: 'SAC305' }, 'Lead-free SAC305 (melts 217 °C)'))),
      heatBtn,
      h('button.wbtn', { 'data-tool': 'feed', disabled: !twisted || joint, onclick: feed }, 'Feed solder into the joint')));
    // 4: shrink
    if (joint) {
      const gun = h('button.wbtn.sec', { 'data-tool': 'gun', disabled: !sleeveOn || shrinkPct >= 100 && shrinkT > 0 && done4 }, 'Hold the heat gun on the tube');
      const gs = e => { e.preventDefault(); if (!sleeveOn) return; gunOn = true; gtick(); };
      const ge = () => { if (gunOn) { gunOn = false; finishShrink(); } };
      gun.addEventListener('pointerdown', gs); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => gun.addEventListener(k, ge));
      step.append(h('div.tstep' + (done4 ? '.done' : ''), h('b', '4. Shrink'), sleeveOn ? gun : h('div.small', 'No tube on the wire.')));
    }
    draw();
  }
  let gunOn = false, done4 = false;
  function gtick() {
    if (!gunOn) return;
    shrinkT += 6; shrinkPct = Math.min(100, shrinkT / 1.0);
    draw();
    if (shrinkT > 200) { gunOn = false; finishShrink(); return; }
    setTimeout(gtick, 60);
  }
  function finishShrink() {
    if (done4) return;
    const s = SHRINK.find(x => x.id === sleeve);
    if (shrinkPct < 100) { msg.innerHTML = `Shrunk ${Math.round(shrinkPct)}%. Keep going until it's tight all the way along.`; msg.className = 'toolmsg warn'; return; }
    done4 = true;
    opts.labor && opts.labor(1, 'heat shrink');
    const fit = s.rec <= W.od ? 'tight' : 'loose';
    const scorched = shrinkT > 160;
    msg.innerHTML = fit === 'tight' ? `<b>Sealed.</b> ${s.name} shrinks down to ${s.rec} mm, smaller than the ${W.od} mm insulation, so it grips both sides.${scorched ? ' You kept the heat on too long: the tube is a bit brown and brittle.' : ''}` : `<b>Loose.</b> ${s.name} can only shrink to ${s.rec} mm, but the insulation is ${W.od} mm, so it slides around. It insulates, but water and dirt get in.`;
    msg.className = 'toolmsg ' + (fit === 'tight' ? 'ok' : 'warn');
    report(fit, scorched);
    render();
  }
  function tick() {
    if (!heating) return;
    const dt = 0.1, tau = 0.6 + W.d * 0.7;
    T = temp - (temp - T) * Math.exp(-dt / tau);
    heatS += dt;
    draw();
    timer = setTimeout(tick, 100);
  }
  function feed() {
    if (!twisted || joint) return;
    opts.labor && opts.labor(2, 'soldering');
    benchSound('hiss');
    if (opts.ppe && !opts.ppe().glasses) opts.onTry && opts.onTry('no-glasses');
    const m = melt();
    if (T < m + 25) {
      joint = 'cold';
      msg.innerHTML = `<b>Cold joint.</b> The joint was only about ${Math.round(T)} °C. Solder needs the copper well above ${m} °C to flow in, so it balled up on the surface: dull, grainy and loose. It can work for a while, then fail. Heat the joint (not the solder) for 2–4 s, then feed.`;
      msg.className = 'toolmsg bad';
    } else if (heatS > 9 || temp >= 440) {
      joint = 'hot';
      msg.innerHTML = `<b>Overheated.</b> ${temp >= 440 ? `${temp} °C is too hot for wire this size.` : `${heatS.toFixed(0)} s of heat is too long.`} The flux burned off, the copper oxidized and the insulation melted back. It conducts, but it's ugly and brittle. Good joints take 2–5 s at 320–370 °C.`;
      msg.className = 'toolmsg warn';
    } else {
      joint = 'good';
      msg.innerHTML = `<b>Good joint.</b> The copper reached about ${Math.round(T)} °C, so solder wicked into the strands: shiny, smooth, a little concave. Let it cool without moving it.`;
      msg.className = 'toolmsg ok';
    }
    heating = false; clearTimeout(timer);
    if (!sleeveOn) {
      msg.innerHTML += '<br><b>But the heat shrink is still in the bag!</b> You can\'t slide a tube over a finished joint. A pro cuts the joint out and starts again, or (on low voltage only) wraps it in electrical tape, which comes loose outdoors.';
      opts.onTry && opts.onTry('no-sleeve');
      report(null, false);
    }
    render();
  }
  let reported = false;
  function report(fit, scorched) {
    if (reported) return; reported = true;
    opts.onDone && opts.onDone({ quality: joint, sleeve: sleeveOn, fit, scorched, R: joint === 'good' ? 0.002 : joint === 'hot' ? 0.01 : 0.9 });
  }
  render();
  return { el, get joint() { return joint; } };
}

// ---------- safety kit: what's on the bench before you start ----------
// state: { glasses, esd, gloves } held by the job runner.
export function ppeBar(state, onChange) {
  const items = [['glasses', 'Safety glasses'], ['esd', 'ESD wrist strap']];
  const row = h('div.ppe');
  const draw = () => row.replaceChildren(h('span.small.muted', 'Wearing:'), ...items.map(([k, n]) => h('button.bbtn' + (state[k] ? '.on' : ''), { 'data-ppe': k, 'aria-pressed': String(!!state[k]), onclick: () => { state[k] = !state[k]; benchSound('click'); draw(); onChange && onChange(k, state[k]); } }, (state[k] ? '✓ ' : '') + n)));
  draw();
  return row;
}

// ---------- clamp meter ----------
// Reads the magnetic field around whatever is inside the jaws. Around a whole cord, the current going
// out on the hot wire and back on the neutral cancel: it reads ~0. Use a line splitter to clamp one wire.
// opts: amps() -> current on the hot wire (A), onRead({ where, value })
export function clampMeter(opts) {
  let where = null;
  const lcd = h('div.clcd', h('div.clv', '-.--'), h('div.clu', 'A AC'));
  const msg = h('div.toolmsg', 'Put the jaws around something.');
  const pick = (k) => {
    where = k; benchSound('click');
    const I = opts.amps();
    const v = k === 'cord' ? Math.abs(I - I) + 0.02 * Math.random() : k === 'hot' ? I : I * 10;
    lcd.querySelector('.clv').textContent = v.toFixed(2);
    msg.innerHTML = k === 'cord' ? `<b>${v.toFixed(2)} A</b> around the whole cord. The hot wire carries the current out and the neutral brings it back: their magnetic fields cancel. Clamp one conductor only.`
      : k === 'hot' ? `<b>${v.toFixed(2)} A</b> on one conductor (through the line splitter).`
        : `<b>${v.toFixed(2)}</b> on the 10× loop: divide by 10 = <b>${I.toFixed(2)} A</b>. The 10× loop is for small currents.`;
    msg.className = 'toolmsg' + (k === 'cord' ? ' warn' : ' ok');
    opts.onRead && opts.onRead({ where: k, value: k === 'x10' ? I : v });
  };
  return {
    el: h('div.tool.clamp', h('div.toolhead', h('b', 'Clamp meter'), h('span.tag', 'AC amps, 400 A range')), lcd,
      h('div.selrow', h('button.bbtn', { 'data-clamp': 'cord', onclick: () => pick('cord') }, 'Clamp the whole cord'), h('button.bbtn', { 'data-clamp': 'hot', onclick: () => pick('hot') }, 'Line splitter: 1× side'), h('button.bbtn', { 'data-clamp': 'x10', onclick: () => pick('x10') }, 'Line splitter: 10× side')), msg),
    get where() { return where; },
  };
}
