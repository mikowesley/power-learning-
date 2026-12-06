// Shared helpers so no challenge step can leave a player stuck:
//  - nextButton(): a big green button that scrolls into view the moment a step is done
//  - helper(): after 3 wrong tries (or 40 seconds), shows "Show me" + "Skip this step"
import { h } from '../core/ui.js';
import { sfx } from '../core/fx.js';

export function nextButton(container, label, onClick) {
  container.querySelectorAll(':scope > .nextbtn').forEach(b => b.remove());
  const b = h('button.btn.green.nextbtn', { style: { marginTop: '12px' } }, label);
  let used = false;
  b.onclick = () => { if (used) return; used = true; sfx('whoosh'); onClick(); };
  container.appendChild(b);
  requestAnimationFrame(() => { if (b.isConnected) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  return b;
}

export function helper(container, { showMe, skip, after = 3, idleMs = 40000 }) {
  let misses = 0, el = null, done = false;
  const timer = setTimeout(() => api.show(), idleMs);
  const api = {
    miss(n = 1) { if (done) return; misses += n; if (misses >= after) api.show(); },
    show() {
      if (done || el || !container.isConnected) return;
      el = h('div.helprow',
        showMe ? h('button.btn.cyan.small', { onclick: () => { sfx('tap'); showMe(); } }, '💡 Show me') : null,
        h('button.skiplink', { onclick: () => { sfx('tap'); api.finish(); skip(); } }, 'Skip this step'));
      container.appendChild(el);
      requestAnimationFrame(() => el?.isConnected && el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    },
    finish() { done = true; clearTimeout(timer); el?.remove(); el = null; },
    get misses() { return misses; },
  };
  return api;
}

// The Next button for multi-part challenges: the last part says "Next: the quiz!".
export const stepNext = (box, last, fn) => nextButton(box, last ? 'Next: the quiz! →' : 'Next →', fn);
