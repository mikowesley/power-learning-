import { h, rich, toast, sheet, closeSheet, icon } from '../core/ui.js';
import { S, save, spend, award, log, emit, levelDone } from '../core/store.js';
import { sfx, confetti, buzz } from '../core/fx.js';
import { say } from '../core/mascot.js';
import { HOUSE_ITEMS, PLANT_ITEMS } from '../data/shop.js';
import { stageLevels } from '../data/levels.js';

let tab = 'house', night = false;

export function powerScreen(view, sub) {
  if (sub === 'house' || sub === 'plant') tab = sub;
  if (tab !== 'house' && tab !== 'plant') tab = 'house';
  const segs = h('div.segs', ['house', 'plant'].map(t => h('button' + (tab === t ? '.on' : ''), { onclick: () => { tab = t; sfx('tap'); rerender(); } }, { house: 'My house', plant: 'My plant' }[t])));
  const body = h('div');
  view.append(h('h1', 'My Power'), segs, body);
  function rerender() { [...segs.children].forEach((b, i) => b.classList.toggle('on', ['house', 'plant'][i] === tab)); body.innerHTML = ''; ({ house, plant })[tab](body); }
  rerender();
}

function buy(item, prefix, el, after) {
  if (S.owned[prefix + item.id]) return;
  if (item.req && !S.owned[prefix + item.req]) { toast(`🔒 Build "${(prefix === 'p_' ? PLANT_ITEMS : HOUSE_ITEMS).find(x => x.id === item.req).n}" first.`); sfx('wrong'); return; }
  if (!spend(item.cost)) { toast(`You need ${item.cost - S.coins} more coins. Lessons and reviews earn more.`); sfx('wrong'); buzz(30); return; }
  S.owned[prefix + item.id] = Date.now(); save(); log('buy', { id: prefix + item.id });
  award(prefix === 'p_' ? 'plantowner' : 'homeowner');
  sfx('levelup'); buzz(20);
  sheet(h('div.stack.center', h('div', { style: { fontSize: '4rem' } }, item.e), h('h2', `${item.n} installed`), h('div.card', { style: { textAlign: 'left' } }, h('b', 'Real world: '), h('span', { html: rich(item.fact) })), h('button.btn', { onclick: () => closeSheet() }, 'Done')), { onClose: after });
  emit('stats');
}

function house(body) {
  const own = id => !!S.owned['h_' + id];
  const base = 145;
  const savings = HOUSE_ITEMS.reduce((s, it) => s + (own(it.id) ? it.save : 0), 0);
  const bill = Math.max(10, base - savings);
  const glow = own('led') ? '#E8C46A' : '#E0A050';
  const scene = h('div.scene' + (night ? '.night' : ''), { title: 'Tap to switch day/night' });
  scene.innerHTML = `<svg viewBox="0 0 360 210">
    ${night ? '<path d="M318 24a14 14 0 1 0 6 24a11 11 0 1 1 -6 -24z" fill="none" stroke="#C9D3DA" stroke-width="1.5"/>' : '<g stroke="#E8B341" stroke-width="1.6" fill="none"><circle cx="315" cy="38" r="11"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="${315 + 15 * Math.cos(a * Math.PI / 180)}" y1="${38 + 15 * Math.sin(a * Math.PI / 180)}" x2="${315 + 20 * Math.cos(a * Math.PI / 180)}" y2="${38 + 20 * Math.sin(a * Math.PI / 180)}"/>`).join('') + '</g>'}
    <line x1="0" x2="360" y1="192" y2="192" stroke="#3A464D" stroke-width="2"/>
    <rect x="92" y="98" width="176" height="94" fill="#1E2529" stroke="#8C979E" stroke-width="1.5"/>
    <polygon points="80,102 180,40 280,102" fill="#262E32" stroke="#8C979E" stroke-width="1.5"/>
    ${own('insul') ? '<polygon points="100,98 180,52 260,98" fill="#B98A7A" opacity=".45"/><path d="M108 94 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6" fill="none" stroke="#D9A898" stroke-width="1"/><text x="180" y="84" font-size="8" text-anchor="middle" fill="#E6C4C0" font-family="ui-monospace,monospace">R-49</text>' : ''}
    ${own('solar') ? [0, 1, 2].map(i => `<polygon points="${120 + i * 34},88 ${146 + i * 34},88 ${158 + i * 34},68 ${132 + i * 34},68" fill="#1F3550" stroke="#5B7FA6" stroke-width="1.5"/>`).join('') + '<text x="180" y="62" font-size="9" text-anchor="middle" fill="#DDE4E8" font-family="ui-monospace,monospace">7 kW</text>' : ''}
    <rect x="112" y="118" width="42" height="34" rx="3" fill="${night || own('led') ? glow : '#2A3A44'}" stroke="#8C979E" stroke-width="2"/>
    <rect x="206" y="118" width="42" height="34" rx="3" fill="${night || own('led') ? glow : '#2A3A44'}" stroke="#8C979E" stroke-width="2"/>
    ${night ? `<rect x="112" y="118" width="42" height="34" fill="${glow}" opacity=".5"><animate attributeName="opacity" values=".3;.6;.3" dur="2s" repeatCount="indefinite"/></rect>` : ''}
    ${own('fan') ? '<g transform="translate(133 128)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1s" repeatCount="indefinite"/><rect x="-12" y="-1.5" width="24" height="3" fill="#555"/><rect x="-1.5" y="-12" width="3" height="24" fill="#555"/></g></g>' : ''}
    <rect x="163" y="140" width="34" height="52" fill="#2A3236" stroke="#8C979E" stroke-width="1.5"/><circle cx="191" cy="168" r="2" fill="#C9CFD3"/>
    ${own('thermo') ? '<rect x="214" y="160" width="22" height="16" rx="3" fill="#C9CFD3"/><rect x="217" y="163" width="16" height="7" fill="#0E1A14"/><text x="225" y="169" font-size="5.5" text-anchor="middle" fill="#6FD08C" font-family="ui-monospace,monospace">68°F</text>' : ''}
    ${own('strip') ? '<rect x="206" y="182" width="40" height="8" rx="2" fill="#ECECE6" stroke="#8C979E"/>' + [0, 1, 2, 3].map(i => `<rect x="${210 + i * 9}" y="184" width="4" height="4" fill="#333"/>`).join('') : ''}
    ${own('heatpump') ? '<rect x="276" y="160" width="40" height="32" rx="4" fill="#C9CFD3" stroke="#6B7280" stroke-width="2"/><circle cx="296" cy="176" r="11" fill="#9CA3AF"/><g transform="translate(296 176)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur=".8s" repeatCount="indefinite"/><rect x="-9" y="-1.5" width="18" height="3" fill="#374151"/><rect x="-1.5" y="-9" width="3" height="18" fill="#374151"/></g></g>' : ''}
    ${own('batt') ? '<rect x="96" y="150" width="14" height="30" rx="2" fill="#C9CFD3" stroke="#4B5563" stroke-width="1.5"/><rect x="99" y="160" width="8" height="16" fill="#6FD08C"/>' : ''}
    ${own('ev') ? '<path d="M8 186 v-12 l10 -10 h32 l12 10 h6 v12 z" fill="#3A4A56" stroke="#8C979E" stroke-width="1.2"/><path d="M22 166 h26 l8 8 h-38 z" fill="#1A2227"/><circle cx="20" cy="187" r="5" fill="#111" stroke="#8C979E"/><circle cx="56" cy="187" r="5" fill="#111" stroke="#8C979E"/><rect x="74" y="156" width="10" height="20" rx="2" fill="#2E7D4F"/><path d="M79 176 q0 10 -15 4" fill="none" stroke="#111" stroke-width="2"/><text x="79" y="152" font-size="7" text-anchor="middle" fill="#9FB0BC" font-family="ui-monospace,monospace">240 V</text>' : ''}
    ${own('garden') ? [20, 300, 335].map(x => `<g><line x1="${x}" y1="205" x2="${x}" y2="190" stroke="#444" stroke-width="2"/><circle cx="${x}" cy="188" r="4" fill="${night ? '#FFE9B0' : '#ddd'}"/>${night ? `<circle cx="${x}" cy="188" r="10" fill="#FFE9B0" opacity=".35"/>` : ''}</g>`).join('') : ''}
  </svg>`;
  scene.onclick = () => { night = !night; sfx('click'); body.innerHTML = ''; house(body); };
  body.append(scene,
    h('div.gridstat', { style: { margin: '12px 0' } },
      h('div', h('b', '$' + bill), h('span', 'est. monthly bill')),
      h('div', h('b', savings >= 0 ? '−$' + savings : '+$' + (-savings)), h('span', 'vs. $145 average')),
      h('div', h('b', S.coins + ' coins'), h('span', 'your coins'))),
    h('p.small.muted', 'Tap the house to switch day and night. Bill estimates assume the US average of about 860 kWh a month at about 17¢ per kWh. Real savings depend on your home and state.'),
    h('div.list', HOUSE_ITEMS.map(it => shopRow(it, 'h_', () => { body.innerHTML = ''; house(body); }))));
}

function plant(body) {
  const stage2Done = stageLevels(2).every(l => levelDone(l.id));
  const unlocked = S.badges.stage2 || stage2Done || Object.keys(S.owned).some(k => k.startsWith('p_'));
  if (!unlocked) {
    body.append(h('div.card.center.stack', h('div', { style: { fontSize: '3rem', color: 'var(--muted)' } }, icon('factory')),
      h('h2', 'Your own power plant'), h('p.muted', 'Finish Stage 2: Your house to unlock it. Then you\'ll lease land, connect to the grid, build solar rows, batteries and a wind turbine, and watch your megawatts grow.'), say('Save up your coins. The bigger projects cost a few hundred.')));
    return;
  }
  const own = id => !!S.owned['p_' + id];
  const mw = PLANT_ITEMS.reduce((s, it) => s + (own(it.id) ? it.mw : 0), 0);
  const scene = h('div.scene');
  const pvRows = (own('pv1') ? 2 : 0) + (own('pv2') ? 5 : 0);
  scene.innerHTML = `<svg viewBox="0 0 360 200">
    <g stroke="#E8B341" stroke-width="1.6" fill="none"><circle cx="40" cy="34" r="11"/></g>
    ${own('land') ? '<rect x="0" y="140" width="360" height="60" fill="#232B2F"/><line x1="0" x2="360" y1="140" y2="140" stroke="#6B7880" stroke-width="1.5"/><text x="352" y="194" text-anchor="end" font-size="8" fill="#9FB0BC" font-family="ui-monospace,monospace">40 acres</text>' : '<rect x="10" y="142" width="340" height="52" fill="none" stroke="#6B7880" stroke-dasharray="6 5"/><text x="180" y="173" text-anchor="middle" font-size="12" fill="#9AA7AF" font-weight="600">Empty field for lease</text>'}
    ${Array.from({ length: pvRows }, (_, i) => `<polygon points="${20 + (i % 4) * 44},${150 + Math.floor(i / 4) * 22} ${56 + (i % 4) * 44},${150 + Math.floor(i / 4) * 22} ${62 + (i % 4) * 44},${138 + Math.floor(i / 4) * 22} ${26 + (i % 4) * 44},${138 + Math.floor(i / 4) * 22}" fill="#1F3550" stroke="#5B7FA6" stroke-width="1.5"/>`).join('')}
    ${own('sub') ? '<g transform="translate(300 100)"><line x1="0" y1="0" x2="-14" y2="48" stroke="#8C979E" stroke-width="3"/><line x1="0" y1="0" x2="14" y2="48" stroke="#8C979E" stroke-width="3"/><line x1="-12" y1="14" x2="12" y2="14" stroke="#555" stroke-width="3"/><line x1="-9" y1="28" x2="9" y2="28" stroke="#555" stroke-width="2"/><line x1="0" y1="0" x2="60" y2="-10" stroke="#333" stroke-width="1.5"/></g><text x="300" y="166" text-anchor="middle" font-size="9" font-weight="800" fill="#DDE4E8">substation</text>' : ''}
    ${own('bess') ? '<rect x="200" y="144" width="46" height="24" rx="2" fill="#F3F4F6" stroke="#6B7280" stroke-width="2"/><rect x="204" y="150" width="38" height="5" fill="#6FD08C"/><text x="223" y="180" text-anchor="middle" font-size="9" font-weight="800" fill="#DDE4E8">battery</text>' : ''}
    ${own('wind') ? '<g transform="translate(250 60)"><line x1="0" y1="0" x2="0" y2="82" stroke="#F9FAFB" stroke-width="5"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/>' + [0, 120, 240].map(r => `<rect x="-2.5" y="-44" width="5" height="44" rx="2" fill="#F9FAFB" transform="rotate(${r})"/>`).join('') + '</g><circle r="5" fill="#C9CFD3"/></g>' : ''}
    ${own('ctrl') ? '<rect x="144" y="108" width="34" height="30" fill="#2A3236" stroke="#8C979E"/><rect x="149" y="114" width="24" height="10" fill="#0E1A14"/><polyline points="150,122 156,118 162,120 168,115 172,117" fill="none" stroke="#6FD08C" stroke-width="1.2"/><text x="161" y="134" font-size="6" text-anchor="middle" fill="#9FB0BC">CONTROL</text>' : ''}
    ${own('dc') ? '<rect x="72" y="100" width="50" height="38" fill="#262E32" stroke="#8C979E"/>' + [0, 1, 2, 3].map(i => `<rect x="${77 + i * 11}" y="106" width="8" height="26" fill="#1A2023" stroke="#3A464D"/><circle cx="${81 + i * 11}" cy="110" r="1" fill="#7FD3FF"/>`).join('') + '<text x="97" y="96" font-size="7" text-anchor="middle" fill="#9FB0BC" font-family="ui-monospace,monospace">DATA CENTER</text>' : ''}
  </svg>`;
  body.append(scene,
    h('div.gridstat', { style: { margin: '12px 0' } },
      h('div', h('b', mw + ' MW'), h('span', 'capacity')),
      h('div', h('b', '~' + (own('pv1') || own('wind') ? Math.round((own('pv1') ? 170 : 0) + (own('pv2') ? 680 : 0) + (own('wind') ? 900 : 0)) : 0)), h('span', 'homes powered')),
      h('div', h('b', S.coins + ' coins'), h('span', 'your coins'))),
    h('p.small.muted', 'Homes powered = yearly energy made ÷ what an average US home uses. Batteries don\'t make new energy; they move it to when it\'s needed.'),
    h('div.list', PLANT_ITEMS.map(it => shopRow(it, 'p_', () => { body.innerHTML = ''; plant(body); }))));
}

function shopRow(it, prefix, after) {
  const owned = !!S.owned[prefix + it.id];
  const locked = it.req && !S.owned[prefix + it.req];
  const row = h('div.shopitem', h('div.si', it.e), h('div.sx', h('b', it.n), h('span', owned ? 'Installed ✓' : locked ? '🔒 Needs: ' + PLANT_ITEMS.concat(HOUSE_ITEMS).find(x => x.id === it.req).n : (it.save ? (it.save > 0 ? `Saves about $${it.save}/mo` : `Adds about $${-it.save}/mo to the bill (but no gas!)`) : it.mw ? `+${it.mw} MW` : 'Unlocks more upgrades'))),
    owned ? h('button.btn.ghost.small', { onclick: () => { sfx('tap'); sheet(h('div.stack', h('h2', it.e + ' ' + it.n), h('p', { html: rich(it.fact) }), h('button.btn', { onclick: () => closeSheet() }, 'OK'))); } }, 'ℹ️')
      : h('button.btn.small' + (S.coins >= it.cost && !locked ? '' : '.ghost'), { onclick: e => buy(it, prefix, e.currentTarget, after) }, `${it.cost} coins`));
  return row;
}

