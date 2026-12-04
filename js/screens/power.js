import { h, rich, toast, sheet, closeSheet } from '../core/ui.js';
import { S, save, spend, award, log, emit } from '../core/store.js';
import { sfx, confetti, buzz } from '../core/fx.js';
import { say, sparky, HAT_LIST } from '../core/mascot.js';
import { HOUSE_ITEMS, PLANT_ITEMS, HAT_COSTS } from '../data/shop.js';
import { stageLevels } from '../data/levels.js';

let tab = 'house', night = false;

export function powerScreen(view, sub) {
  if (sub === 'house' || sub === 'plant' || sub === 'sparky') tab = sub;
  const segs = h('div.segs', ['house', 'plant', 'sparky'].map(t => h('button' + (tab === t ? '.on' : ''), { onclick: () => { tab = t; sfx('tap'); rerender(); } }, { house: '🏠 My house', plant: '🏭 My plant', sparky: '⚡ Sparky' }[t])));
  const body = h('div');
  view.append(h('h1', '🏗️ My Power'), segs, body);
  function rerender() { [...segs.children].forEach((b, i) => b.classList.toggle('on', ['house', 'plant', 'sparky'][i] === tab)); body.innerHTML = ''; ({ house, plant, sparkyTab })[tab === 'sparky' ? 'sparkyTab' : tab](body); }
  rerender();
}

function buy(item, prefix, el, after) {
  if (S.owned[prefix + item.id]) return;
  if (item.req && !S.owned[prefix + item.req]) { toast(`🔒 Build "${(prefix === 'p_' ? PLANT_ITEMS : HOUSE_ITEMS).find(x => x.id === item.req).n}" first.`); sfx('wrong'); return; }
  if (!spend(item.cost)) { toast(`🪙 You need ${item.cost - S.coins} more coins. Finish a lesson or review to earn more!`); sfx('wrong'); buzz(30); return; }
  S.owned[prefix + item.id] = Date.now(); save(); log('buy', { id: prefix + item.id });
  award(prefix === 'p_' ? 'plantowner' : 'homeowner');
  sfx('levelup'); confetti(70); buzz([20, 30, 40]);
  sheet(h('div.stack.center', h('div', { style: { fontSize: '4rem' } }, item.e), h('h2', `${item.n} installed!`), h('div.card', { style: { textAlign: 'left' } }, h('b', '📚 Real-world fact: '), h('span', { html: rich(item.fact) })), h('button.btn', { onclick: () => closeSheet() }, 'Awesome!')), { onClose: after });
  emit('stats');
}

function house(body) {
  const own = id => !!S.owned['h_' + id];
  const base = 145;
  const savings = HOUSE_ITEMS.reduce((s, it) => s + (own(it.id) ? it.save : 0), 0);
  const bill = Math.max(10, base - savings);
  const glow = own('led') ? '#FFE97A' : '#FFB55A';
  const scene = h('div.scene' + (night ? '.night' : ''), { title: 'Tap to switch day/night' });
  scene.innerHTML = `<svg viewBox="0 0 360 210">
    ${night ? '<circle cx="310" cy="35" r="16" fill="#FFF6C8"/><circle cx="303" cy="30" r="16" fill="#2B2470"/>' : '<circle cx="315" cy="38" r="20" fill="#FFE45C"><animate attributeName="r" values="19;22;19" dur="3s" repeatCount="indefinite"/></circle>'}
    <rect x="92" y="98" width="176" height="94" fill="#F4E1C1" stroke="#8B6B4A" stroke-width="2"/>
    ${own('insul') ? '<polygon points="84,100 180,38 276,100" fill="#FF9CC9"/>' : ''}
    <polygon points="80,102 180,${own('insul') ? 44 : 40} 280,102" fill="#C0504D" stroke="#7A2E2C" stroke-width="2"/>
    ${own('solar') ? [0, 1, 2].map(i => `<polygon points="${120 + i * 34},88 ${146 + i * 34},88 ${158 + i * 34},68 ${132 + i * 34},68" fill="#1E3A8A" stroke="#93C5FD" stroke-width="1.5"/>`).join('') + '<text x="180" y="62" font-size="9" text-anchor="middle" fill="#fff" font-weight="800">☀️ 7 kW</text>' : ''}
    <rect x="112" y="118" width="42" height="34" rx="3" fill="${night || own('led') ? glow : '#BFE3FF'}" stroke="#8B6B4A" stroke-width="3"/>
    <rect x="206" y="118" width="42" height="34" rx="3" fill="${night || own('led') ? glow : '#BFE3FF'}" stroke="#8B6B4A" stroke-width="3"/>
    ${night ? `<rect x="112" y="118" width="42" height="34" fill="${glow}" opacity=".5"><animate attributeName="opacity" values=".3;.6;.3" dur="2s" repeatCount="indefinite"/></rect>` : ''}
    ${own('fan') ? '<g transform="translate(133 128)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1s" repeatCount="indefinite"/><rect x="-12" y="-1.5" width="24" height="3" fill="#555"/><rect x="-1.5" y="-12" width="3" height="24" fill="#555"/></g></g>' : ''}
    <rect x="163" y="140" width="34" height="52" rx="3" fill="#8B5A2B"/><circle cx="191" cy="168" r="2.5" fill="#FFD23F"/>
    ${own('thermo') ? '<text x="227" y="146" font-size="14" text-anchor="middle">🌡️</text>' : ''}
    ${own('strip') ? '<text x="227" y="182" font-size="13" text-anchor="middle">🔌</text>' : ''}
    ${own('heatpump') ? '<rect x="276" y="160" width="40" height="32" rx="4" fill="#E5E7EB" stroke="#6B7280" stroke-width="2"/><circle cx="296" cy="176" r="11" fill="#9CA3AF"/><g transform="translate(296 176)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur=".8s" repeatCount="indefinite"/><rect x="-9" y="-1.5" width="18" height="3" fill="#374151"/><rect x="-1.5" y="-9" width="3" height="18" fill="#374151"/></g></g>' : ''}
    ${own('batt') ? '<rect x="96" y="150" width="14" height="30" rx="3" fill="#F9FAFB" stroke="#4B5563" stroke-width="2"/><rect x="99" y="160" width="8" height="16" fill="#4BE38A"/>' : ''}
    ${own('ev') ? '<text x="40" y="190" font-size="34">🚙</text><rect x="74" y="160" width="8" height="18" rx="2" fill="#10B981"/>' : ''}
    ${own('garden') ? [20, 300, 335].map(x => `<g><line x1="${x}" y1="205" x2="${x}" y2="190" stroke="#444" stroke-width="2"/><circle cx="${x}" cy="188" r="4" fill="${night ? '#FFF6B0' : '#ddd'}"/>${night ? `<circle cx="${x}" cy="188" r="10" fill="#FFF6B0" opacity=".35"/>` : ''}</g>`).join('') : ''}
  </svg>`;
  scene.onclick = () => { night = !night; sfx('click'); body.innerHTML = ''; house(body); };
  body.append(scene,
    h('div.gridstat', { style: { margin: '12px 0' } },
      h('div', h('b', '$' + bill), h('span', 'est. monthly bill')),
      h('div', h('b', savings >= 0 ? '−$' + savings : '+$' + (-savings)), h('span', 'vs. $145 average')),
      h('div', h('b', '🪙 ' + S.coins), h('span', 'your coins'))),
    h('p.small.muted', 'Tap the house to switch day and night. Bill estimates assume the US average of about 860 kWh a month at about 17¢ per kWh. Real savings depend on your home and state.'),
    h('div.list', HOUSE_ITEMS.map(it => shopRow(it, 'h_', () => { body.innerHTML = ''; house(body); }))));
}

function plant(body) {
  const stage2Done = stageLevels(2).every(l => S.levels[l.id]?.status === 'done' || S.levels[l.id]?.status === 'skipped');
  const unlocked = S.badges.stage2 || stage2Done || Object.keys(S.owned).some(k => k.startsWith('p_'));
  if (!unlocked) {
    body.append(h('div.card.center.stack', h('div', { style: { fontSize: '4rem', filter: 'brightness(0) drop-shadow(0 0 14px #9B7BFF)' } }, '🏭'),
      h('h2', 'Your own power plant'), h('p.muted', 'Finish Stage 2: Your house to unlock it. Then you\'ll lease land, connect to the grid, build solar rows, batteries and a wind turbine, and watch your megawatts grow.'), say('Save up your coins! The good stuff costs a few hundred. 😉', 'happy', 52)));
    return;
  }
  const own = id => !!S.owned['p_' + id];
  const mw = PLANT_ITEMS.reduce((s, it) => s + (own(it.id) ? it.mw : 0), 0);
  const scene = h('div.scene');
  const pvRows = (own('pv1') ? 2 : 0) + (own('pv2') ? 5 : 0);
  scene.innerHTML = `<svg viewBox="0 0 360 200">
    <circle cx="40" cy="34" r="18" fill="#FFE45C"/>
    ${own('land') ? '<rect x="0" y="140" width="360" height="60" fill="#8BC34A"/><rect x="0" y="140" width="360" height="4" fill="#689F38"/>' : '<text x="180" y="185" text-anchor="middle" font-size="13" fill="#245" font-weight="800">Empty field for lease</text>'}
    ${Array.from({ length: pvRows }, (_, i) => `<polygon points="${20 + (i % 4) * 44},${150 + Math.floor(i / 4) * 22} ${56 + (i % 4) * 44},${150 + Math.floor(i / 4) * 22} ${62 + (i % 4) * 44},${138 + Math.floor(i / 4) * 22} ${26 + (i % 4) * 44},${138 + Math.floor(i / 4) * 22}" fill="#1E3A8A" stroke="#93C5FD" stroke-width="1.5"/>`).join('')}
    ${own('sub') ? '<g transform="translate(300 100)"><line x1="0" y1="0" x2="-14" y2="48" stroke="#555" stroke-width="3"/><line x1="0" y1="0" x2="14" y2="48" stroke="#555" stroke-width="3"/><line x1="-12" y1="14" x2="12" y2="14" stroke="#555" stroke-width="3"/><line x1="-9" y1="28" x2="9" y2="28" stroke="#555" stroke-width="2"/><line x1="0" y1="0" x2="60" y2="-10" stroke="#333" stroke-width="1.5"/></g><text x="300" y="166" text-anchor="middle" font-size="9" font-weight="800" fill="#123">substation</text>' : ''}
    ${own('bess') ? '<rect x="200" y="144" width="46" height="24" rx="2" fill="#F3F4F6" stroke="#6B7280" stroke-width="2"/><rect x="204" y="150" width="38" height="5" fill="#4BE38A"/><text x="223" y="180" text-anchor="middle" font-size="9" font-weight="800" fill="#123">battery</text>' : ''}
    ${own('wind') ? '<g transform="translate(250 60)"><line x1="0" y1="0" x2="0" y2="82" stroke="#F9FAFB" stroke-width="5"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/>' + [0, 120, 240].map(r => `<rect x="-2.5" y="-44" width="5" height="44" rx="2" fill="#F9FAFB" transform="rotate(${r})"/>`).join('') + '</g><circle r="5" fill="#E5E7EB"/></g>' : ''}
    ${own('ctrl') ? '<text x="160" y="128" font-size="28" text-anchor="middle">🏢</text>' : ''}
    ${own('dc') ? '<text x="95" y="124" font-size="26" text-anchor="middle">🏬</text><text x="112" y="104" font-size="14">🤖</text>' : ''}
  </svg>`;
  body.append(scene,
    h('div.gridstat', { style: { margin: '12px 0' } },
      h('div', h('b', mw + ' MW'), h('span', 'capacity')),
      h('div', h('b', '~' + (own('pv1') || own('wind') ? Math.round((own('pv1') ? 170 : 0) + (own('pv2') ? 680 : 0) + (own('wind') ? 900 : 0)) : 0)), h('span', 'homes powered')),
      h('div', h('b', '🪙 ' + S.coins), h('span', 'your coins'))),
    h('p.small.muted', 'Homes powered = yearly energy made ÷ what an average US home uses. Batteries don\'t make new energy; they move it to when it\'s needed.'),
    h('div.list', PLANT_ITEMS.map(it => shopRow(it, 'p_', () => { body.innerHTML = ''; plant(body); }))));
}

function shopRow(it, prefix, after) {
  const owned = !!S.owned[prefix + it.id];
  const locked = it.req && !S.owned[prefix + it.req];
  const row = h('div.shopitem', h('div.si', it.e), h('div.sx', h('b', it.n), h('span', owned ? 'Installed ✓' : locked ? '🔒 Needs: ' + PLANT_ITEMS.concat(HOUSE_ITEMS).find(x => x.id === it.req).n : (it.save ? (it.save > 0 ? `Saves about $${it.save}/mo` : `Adds about $${-it.save}/mo to the bill (but no gas!)`) : it.mw ? `+${it.mw} MW` : 'Unlocks more upgrades'))),
    owned ? h('button.btn.ghost.small', { onclick: () => { sfx('tap'); sheet(h('div.stack', h('h2', it.e + ' ' + it.n), h('p', { html: rich(it.fact) }), h('button.btn', { onclick: () => closeSheet() }, 'OK'))); } }, 'ℹ️')
      : h('button.btn.small' + (S.coins >= it.cost && !locked ? '' : '.ghost'), { onclick: e => buy(it, prefix, e.currentTarget, after) }, `🪙 ${it.cost}`));
  return row;
}

function sparkyTab(body) {
  body.append(h('div.card.center', sparky('party', 120), h('h2', 'Dress up Sparky'), h('p.muted', 'Hats show up everywhere Sparky goes. Buy them here or find most of them in mystery boxes!')));
  const list = h('div.list', { style: { marginTop: '12px' } });
  list.appendChild(h('div.shopitem', h('div.si', '🚫'), h('div.sx', h('b', 'No hat')), h('button.btn.small' + (S.hat ? '.ghost' : ''), { onclick: () => { S.hat = null; save(); sfx('tap'); body.innerHTML = ''; sparkyTab(body); } }, S.hat ? 'Wear' : 'Wearing')));
  HAT_LIST.forEach(x => {
    const owned = !!S.owned['hat_' + x.id];
    const cost = HAT_COSTS[x.id];
    list.appendChild(h('div.shopitem', h('div.si', x.e), h('div.sx', h('b', x.n), h('span', owned ? (S.hat === x.id ? 'Wearing now' : 'Owned') : (x.id === 'crown' ? 'Shop exclusive' : 'Buy or find in a mystery box'))),
      owned ? h('button.btn.small' + (S.hat === x.id ? '' : '.ghost'), { onclick: () => { S.hat = x.id; save(); sfx('pop'); body.innerHTML = ''; sparkyTab(body); emit('stats'); } }, S.hat === x.id ? 'Wearing' : 'Wear')
        : h('button.btn.small' + (S.coins >= cost ? '' : '.ghost'), { onclick: () => { if (!spend(cost)) { toast(`🪙 Need ${cost - S.coins} more coins`); sfx('wrong'); return; } S.owned['hat_' + x.id] = true; S.hat = x.id; save(); sfx('levelup'); confetti(50); body.innerHTML = ''; sparkyTab(body); } }, `🪙 ${cost}`)));
  });
  body.appendChild(list);
}
