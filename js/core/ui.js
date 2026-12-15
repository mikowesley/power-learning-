import { GLOSSARY, glossKey } from '../data/glossary.js';
import { S, save } from './store.js';
import { sfx } from './fx.js';
import { icon, noEmoji, emojiOnly, cleanHTML, hasEmoji } from './icons.js';
export { icon };

// h('div.card#id', {onclick}, children...)
export function h(sel, attrs, ...kids) {
  const [tag, ...rest] = sel.split(/(?=[.#])/);
  const el = document.createElement(tag || 'div');
  for (const r of rest) { if (r[0] === '.') el.classList.add(r.slice(1)); else el.id = r.slice(1); }
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = cleanHTML(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids) {
    if (k == null || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else if (k instanceof Node) el.appendChild(k);
    else {
      const t = String(k), only = emojiOnly(t);
      if (only !== null) { const i = only && icon(only); if (i) el.appendChild(i); }
      else el.appendChild(document.createTextNode(noEmoji(t)));
    }
  }
}
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Rich text: **bold**, [[term]] or [[shown text|term]] → tappable glossary word
export function rich(text) {
  let s = esc(text);
  s = s.replace(/&lt;(\/?)b&gt;/g, '<$1b>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => {
    const key = glossKey(b || a);
    return `<button class="gloss" data-term="${esc(key)}">${a}</button>`;
  });
  return cleanHTML(s);
}
export function richEl(tag, text) { const el = h(tag); el.innerHTML = rich(text); return el; }
export const plain = text => String(text).replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, '$1').replace(/\*\*/g, '');

// global tap on glossary words
document.addEventListener('click', e => {
  const g = e.target.closest('.gloss');
  if (!g) return;
  e.preventDefault(); e.stopPropagation();
  showTerm(g.dataset.term);
}, true);

export function showTerm(key) {
  const t = GLOSSARY[key];
  if (!t) return;
  sfx('tap');
  if (!S.words[key]) { S.words[key] = Date.now(); save(); }
  const body = h('div',
    h('div.row', { style: { justifyContent: 'space-between' } }, h('div', h('h2', { style: { margin: 0 } }, t.t), t.fr ? h('div.frterm', { lang: 'fr' }, '🇫🇷 ' + t.fr) : null), h('span.pill.c', '📖 Glossary')),
    richEl('p', t.d),
    t.e ? h('div.compare', { html: '<b>Example:</b> ' + rich(t.e) }) : null,
    h('div', { style: { height: '12px' } }),
    h('button.btn', { onclick: () => closeSheet() }, 'Got it!'));
  sheet(body);
}

// ---- bottom sheet ----
let openSheet = null;
export function sheet(content, { onClose } = {}) {
  closeSheet(true);
  const root = document.getElementById('overlay-root');
  const scrim = h('div.scrim', { onclick: () => closeSheet() });
  const panel = h('div.sheet', { role: 'dialog' }, h('div.grab'), content);
  root.append(scrim, panel);
  requestAnimationFrame(() => { scrim.classList.add('on'); panel.classList.add('on'); });
  // swipe down to close
  let y0 = null, dy = 0;
  panel.addEventListener('touchstart', e => { if (panel.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  panel.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) panel.style.transform = `translate(-50%,${dy}px)`; }, { passive: true });
  panel.addEventListener('touchend', () => { if (y0 != null && dy > 90) closeSheet(); else panel.style.transform = ''; y0 = null; dy = 0; });
  openSheet = { scrim, panel, onClose };
  return panel;
}
export function closeSheet(instant) {
  if (!openSheet) return;
  const { scrim, panel, onClose } = openSheet; openSheet = null;
  scrim.classList.remove('on'); panel.classList.remove('on'); panel.style.transform = '';
  setTimeout(() => { scrim.remove(); panel.remove(); }, instant ? 0 : 280);
  onClose && onClose();
}

// ---- centered modal ----
export function modal(content, { dismiss = true } = {}) {
  const root = document.getElementById('overlay-root');
  const scrim = h('div.scrim', { style: { zIndex: 62 } });
  const box = h('div.modal', { style: { zIndex: 63 } }, content);
  const close = () => { scrim.classList.remove('on'); box.classList.remove('on'); setTimeout(() => { scrim.remove(); box.remove(); }, 230); };
  if (dismiss) scrim.addEventListener('click', close);
  root.append(scrim, box);
  requestAnimationFrame(() => { scrim.classList.add('on'); box.classList.add('on'); });
  return close;
}

// ---- toast ----
let toastBox = null;
export function toast(content, ms = 2600) {
  if (!toastBox) { toastBox = h('div.toasts'); document.body.appendChild(toastBox); }
  const t = h('div.toast', typeof content === 'string' ? { html: content } : null, typeof content === 'string' ? null : content);
  if (!t.textContent.trim() && !t.querySelector('svg')) return;
  toastBox.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
}

export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function hashStr(str) { let x = 2166136261; for (const c of str) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; }
export function countUp(el, to, ms = 800, prefix = '') {
  const from = 0, t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / ms); el.textContent = prefix + Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// Safety net: emoji that reach the page any other way (textContent, innerHTML in older code) are removed.
// Pictures that want an emoji-free drawing use SVG shapes, not emoji text.
function fixText(t) { const v = t.nodeValue; if (!hasEmoji(v)) return; const c = noEmoji(v); if (c !== v) t.nodeValue = c; }
function scrub(node) {
  if (node.nodeType === 3) { fixText(node); return; }
  if (node.nodeType !== 1 || node.closest?.('[data-emoji]')) return;
  const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) fixText(t);
}
if (typeof MutationObserver !== 'undefined' && document.body) {
  new MutationObserver(list => { for (const m of list) { if (m.type === 'characterData') scrub(m.target); else m.addedNodes.forEach(scrub); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  scrub(document.body);
}
