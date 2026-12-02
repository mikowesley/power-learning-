import { h, rich, shuffle, toast } from '../core/ui.js';
import { S, save, addXP, addCoins, award, markPlayed, today } from '../core/store.js';
import { sfx, buzz, bulbBurst } from '../core/fx.js';
import { FEED, FEED_COLORS } from '../data/feed.js';
import { currentLevel } from './map.js';

export function feedScreen(view) {
  const cur = currentLevel();
  const reach = cur ? cur.stage : 5;
  const pool = FEED.filter(f => f.s <= reach + 1);
  const unseen = shuffle(pool.filter(f => !S.feed.seen[f.id]));
  const seen = shuffle(pool.filter(f => S.feed.seen[f.id]));
  let queue = [...unseen, ...seen];
  const feed = h('div.feed');
  view.appendChild(feed);
  let n = 0;
  const intro = h('div.fcard', h('div.fin', { style: { background: 'linear-gradient(160deg,#3A2CB0,#140F45)' } },
    h('div.fe', '📰⚡'), h('div.fh.center', 'Spark Feed'), h('div.ft.center', 'Bite-size electricity facts and mini quizzes. Every swipe teaches you something.'),
    h('div.swipehint', '👆 Swipe up')));
  feed.appendChild(intro);
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const id = en.target.dataset.id;
      if (id) {
        if (!S.feed.seen[id]) {
          S.feed.seen[id] = Date.now(); addXP(2); save();
          if (Object.keys(S.feed.seen).length >= 25) award('scroller');
        }
        const t = today();
        if (S.feed.day !== t) { S.feed.day = t; S.feed.dayIds = {}; }
        if (!S.feed.dayIds[id]) {
          S.feed.dayIds[id] = 1; save();
          if (Object.keys(S.feed.dayIds).length >= 3) markPlayed();
        }
      }
      if (en.target === feed.lastElementChild) addMore();
    }
  }, { root: feed, threshold: 0.6 });
  function addMore() {
    for (let k = 0; k < 6; k++) {
      if (!queue.length) queue = shuffle(pool);
      const f = queue.shift();
      const el = card(f, n++);
      feed.appendChild(el); io.observe(el);
    }
  }
  io.observe(intro);
  addMore();
}

function card(f, i) {
  const [c1, c2] = FEED_COLORS[(f.id.length + i) % FEED_COLORS.length];
  const inner = h('div.fin', { style: { background: `linear-gradient(160deg,${c1},${c2})` } });
  const wrap = h('div.fcard', { 'data-id': f.id }, inner);
  inner.appendChild(h('div.fe', f.e));
  if (f.k === 'f') {
    inner.append(h('div.fh', f.h), h('div.ft', { html: rich(f.t) }));
  } else {
    inner.append(h('span.pill', { style: { alignSelf: 'flex-start', background: 'rgba(0,0,0,.25)', color: '#fff' } }, '🧠 Quick quiz'), h('div.fh', f.q));
    const opts = h('div.opts');
    const done = S.feed.answered[f.id];
    f.o.map((t, k) => ({ t, k })).sort(() => Math.random() - .5).forEach(({ t, k }) => {
      const b = h('button.opt', { style: { background: 'rgba(0,0,0,.25)', borderColor: 'rgba(255,255,255,.25)' } }, t);
      b.onclick = () => {
        opts.classList.add('locked');
        const ok = k === f.a;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) [...opts.children].find(x => x.textContent === f.o[f.a])?.classList.add('right');
        sfx(ok ? 'right' : 'wrong'); buzz(ok ? 12 : 30);
        if (ok) bulbBurst();
        if (!S.feed.answered[f.id]) { S.feed.answered[f.id] = ok ? 1 : -1; if (ok) { addXP(5); addCoins(2); } save(); }
        inner.appendChild(h('div.ft', { style: { background: 'rgba(0,0,0,.25)', borderRadius: '14px', padding: '10px 12px' }, html: (ok ? '✅ ' : '💡 ') + rich(f.ex) }));
      };
      opts.appendChild(b);
    });
    inner.appendChild(opts);
  }
  const liked = !!S.feed.liked[f.id];
  const like = h('button' + (liked ? '.on' : ''), { 'aria-label': 'Like' }, liked ? '❤️' : '🤍');
  like.onclick = () => { S.feed.liked[f.id] = !S.feed.liked[f.id]; save(); like.classList.toggle('on'); like.textContent = S.feed.liked[f.id] ? '❤️' : '🤍'; sfx('pop'); };
  const keep = h('button', { 'aria-label': 'Save to notes' }, '🔖');
  keep.onclick = () => {
    if (S.notes.some(n => n.src === 'feed:' + f.id)) { toast('Already in your notes'); return; }
    S.notes.unshift({ id: Date.now(), ts: Date.now(), text: f.k === 'f' ? `${f.h}: ${f.t}` : `${f.q} → ${f.o[f.a]}. ${f.ex}`, src: 'feed:' + f.id });
    save(); award('notetaker'); sfx('coin'); toast('🔖 Saved to your notes');
  };
  inner.appendChild(h('div.fside', like, keep));
  return wrap;
}
