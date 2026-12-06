import { h, rich, richEl, toast, countUp, plain } from '../core/ui.js';
import { S, save, addXP, addCoins, award, recordAnswer, markPlayed, log, emit } from '../core/store.js';
import { sfx, buzz, confetti, coinFly } from '../core/fx.js';
import { say, sparky, pick, JOKES } from '../core/mascot.js';
import { levelById, stageLevels, QBANK, STAGES } from '../data/levels.js';
import { visual } from '../data/visuals.js';
import { GAMES } from '../games/index.js';
import { runQuiz } from './quiz.js';
import { mysteryBox, completeMission, completeSnap } from '../core/rewards.js';
import { go } from '../main.js';

export function lessonScreen(view, id) {
  const L = levelById(id);
  if (!L || L.soon) { go('#/map'); return; }
  document.body.classList.add('fullscreen');
  const steps = ['intro', 'learn', 'challenge', 'quiz', 'reward', 'mission'];
  if (L.snap) steps.push('snap');
  if (L.cliff) steps.push('cliff');
  let step = 0;
  const bar = h('i');
  const top = h('div.lessontop',
    h('button.iconbtn', { 'aria-label': 'Close lesson', onclick: () => { sfx('tap'); go('#/map'); } }, '✕'),
    h('div.progress', bar),
    h('button.iconbtn', { 'aria-label': 'Hint from Sparky', onclick: hint }, '💬'));
  const body = h('div');
  view.append(top, body);
  let quizScore = 0;

  function hint() {
    sfx('tap');
    const tips = { intro: pick(JOKES), learn: 'Tap any <b style="color:#0aa">blue dotted word</b> to see what it means. Swipe the cards sideways!', challenge: L.challenge?.hint || 'Stuck? Every circuit needs a full loop: out of the battery, through the part, and back to the battery.', quiz: 'Think back to the comparison on the cards. ' + rich(L.takeaway) };
    toast(say(tips[steps[step]] || pick(JOKES), 'happy', 40).outerHTML, 4500);
  }
  function next() { step++; render(); }
  function render() {
    bar.style.width = (step / (steps.length - 1)) * 100 + '%';
    body.innerHTML = '';
    window.scrollTo(0, 0);
    const s = steps[step];
    const fn = { intro, learn, challenge, quiz, reward, mission, snap, cliff }[s];
    fn();
  }

  function intro() {
    const st = STAGES[L.stage - 1];
    body.append(h('div.stack.fadein',
      h('div.center', { style: { marginTop: '4vh' } }, h('span.pill.y', `Stage ${L.stage} · Level ${L.id}`)),
      h('div.center', { style: { fontSize: '6rem', lineHeight: 1.1 } }, L.e),
      h('h1.center', L.title),
      h('p.center.muted', `${st.e} ${st.title} · about 2–3 minutes`),
      say(L.intro, 'happy', 70),
      h('button.btn', { onclick: () => { sfx('whoosh'); next(); } }, 'Let\'s go! ⚡')));
  }

  // One different fun fact per card. Unseen facts first, so replays show new ones.
  let factPick = null;
  function pickFacts(n) {
    const all = L.facts || [];
    const seen = new Set(S.factsSeen[L.id] || []);
    const fresh = all.map((_, i) => i).filter(i => !seen.has(i));
    const old = all.map((_, i) => i).filter(i => seen.has(i)).sort(() => Math.random() - 0.5);
    return [...fresh, ...old].slice(0, n);
  }
  function markFactSeen(i) {
    if (i == null) return;
    const arr = S.factsSeen[L.id] || (S.factsSeen[L.id] = []);
    if (!arr.includes(i)) { arr.push(i); save(); }
  }

  function learn() {
    const cards = L.cards;
    if (!factPick) factPick = pickFacts(cards.length);
    const sw = h('div.swiper');
    const dots = h('div.dots', cards.map((_, i) => h('i' + (i === 0 ? '.on' : ''))));
    cards.forEach((c, i) => {
      const saved = S.notes.some(n => n.src === `L${L.id}c${i}`);
      const sb = h('button.savebtn' + (saved ? '.saved' : ''), { 'aria-label': 'Save to notes', title: 'Save to my notes' }, saved ? '⭐' : '☆');
      sb.onclick = () => {
        if (S.notes.some(n => n.src === `L${L.id}c${i}`)) return;
        S.notes.unshift({ id: Date.now(), ts: Date.now(), text: `${c.title}: ${plain(c.text)}`, src: `L${L.id}c${i}`, level: L.id });
        save(); award('notetaker'); sfx('coin'); sb.classList.add('saved'); sb.textContent = '⭐'; toast('⭐ Saved to your notes');
      };
      const card = h('div.card.learncard',
        sb,
        h('div.visual', { html: visual(c.visual, L.e) }),
        h('h2', c.title),
        richEl('p', c.text),
        c.compare ? h('div.compare', { html: `<b>${c.ce || '💭'} Think of it like this:</b> ` + rich(c.compare) }) : null);
      sw.appendChild(h('div.slide', card));
    });
    const btn = h('button.btn', 'Next card →');
    let idx = 0, lock = 0;
    const factText = h('span');
    const factBox = h('div.card', { style: { marginBottom: '14px', background: 'rgba(255,210,63,.1)', borderColor: 'rgba(255,210,63,.4)' } }, h('b', '🤯 Fun fact: '), factText);
    const showFact = i => {
      const fi = factPick[i];
      if (fi == null) { factBox.style.display = 'none'; return; }
      factBox.style.display = '';
      factText.innerHTML = rich(L.facts[fi]);
      factBox.classList.remove('fadein'); void factBox.offsetWidth; factBox.classList.add('fadein');
      markFactSeen(fi);
    };
    const setIdx = i => {
      idx = i; [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
      showFact(i);
      btn.textContent = i === cards.length - 1 ? 'I\'m ready for the challenge! 🎮' : 'Next card →';
    };
    sw.addEventListener('scroll', () => {
      if (Date.now() < lock || !sw.clientWidth) return;
      const i = Math.round(sw.scrollLeft / sw.clientWidth);
      if (i !== idx) { setIdx(i); sfx('tap'); }
    }, { passive: true });
    btn.onclick = () => {
      if (idx < cards.length - 1) {
        const nextIdx = idx + 1;
        lock = Date.now() + 450;
        sw.scrollTo({ left: nextIdx * sw.clientWidth, behavior: 'smooth' });
        setIdx(nextIdx); sfx('tap');
      } else { sfx('whoosh'); next(); }
    };
    body.append(h('div.fadein', sw, dots,
      factBox,
      btn, h('p.center.small.muted', '👆 Swipe sideways · tap blue words for meanings')));
    showFact(0);
  }

  function challenge() {
    const c = L.challenge;
    const wrap = h('div.fadein');
    wrap.append(h('div.row', { style: { marginBottom: '8px' } }, h('span.pill.p', '🎮 Hands-on challenge'), h('b', c.title)));
    body.appendChild(wrap);
    const area = h('div');
    wrap.appendChild(area);
    GAMES[c.type](area, c, () => {
      if (L.id === 1) award('loop');
      sfx('win'); next();
    });
  }

  function quiz() {
    const qs = L.quiz.map((q, i) => QBANK[`L${L.id}q${i + 1}`]);
    // 3 questions per quiz; extra ones rotate in on replays
    const pool = qs.slice(0, 3);
    if (qs.length > 3 && S.levels[L.id]) pool[Math.floor(Math.random() * 3)] = qs[3 + Math.floor(Math.random() * (qs.length - 3))];
    const wrap = h('div');
    body.appendChild(wrap);
    runQuiz(wrap, pool, {
      label: '🧠 3-question quiz', mode: 'lesson',
      onAnswer: (q, ok) => recordAnswer(q.id, ok),
      onFinish: score => {
        quizScore = score;
        if (score >= 2) { next(); return; }
        body.innerHTML = '';
        body.append(h('div.stack.fadein.center', { style: { marginTop: '6vh' } },
          h('div', { style: { fontSize: '4rem' } }, '🔋'),
          h('h2', `${score} of 3. So close!`),
          say('You need 2 of 3 to unlock the next level. No stress, no penalty. Want a quick look back at the cards, or try again right away?', 'think', 60),
          h('button.btn', { onclick: () => { step = steps.indexOf('learn'); render(); } }, '📖 Re-read the cards'),
          h('button.btn.ghost', { onclick: () => { render(); } }, '🔁 Try the quiz again')));
      },
    });
  }

  function reward() {
    const prev = S.levels[L.id];
    const first = !prev || prev.status !== 'done';
    const stars = quizScore;
    const xp = (first ? 50 + stars * 10 : 15 + stars * 5) + (first && L.id === 19 ? 400 : 0);
    const coins = first ? 20 + stars * 5 : 5 + stars * 2;
    S.levels[L.id] = { ...(prev || {}), status: 'done', stars: Math.max(stars, prev?.stars || 0), at: prev?.at || Date.now(), last: Date.now() };
    S.stats.lessons++;
    log('lesson', { id: L.id, stars });
    markPlayed();
    addXP(xp); addCoins(coins);
    award('first');
    if (stars === 3) award('perfect');
    const stageDone = stageLevels(L.stage).every(x => S.levels[x.id]?.status === 'done' || S.levels[x.id]?.status === 'skipped');
    if (stageDone) award('stage' + L.stage);
    import('./workshop.js').then(({ buildState }) => import('../workshop/builds.js').then(({ BUILDS }) => {
      const b = BUILDS.find(x => x.level === L.id && !S.workshop?.builds?.[x.n] && buildState(x).open);
      if (b) setTimeout(() => toast(`🛠️ New Workshop build unlocked: ${b.e} ${b.title}!`, 3500), 1500);
    }));
    save(); emit('stats');

    const surprise = Math.random() < 0.3 ? 10 + Math.floor(Math.random() * 4) * 10 : 0;
    if (surprise) addCoins(surprise);
    const boxChance = first && L.id === 1 ? 1 : stars === 3 ? 0.55 : 0.3;
    const getsBox = Math.random() < boxChance;

    const xpEl = h('div.bigstat', '0'), coinEl = h('div.bigstat', '0');
    const panel = h('div.stack.fadein.center',
      h('div', { style: { marginTop: '3vh' } }, sparky('party', 96)),
      h('h1', first ? 'Level complete!' : 'Level replayed!'),
      h('div.starrow', [0, 1, 2].map(i => h('span' + (i < stars ? '' : '.off'), { style: { animationDelay: (0.2 + i * 0.25) + 's' } }, '⭐'))),
      h('div.row', { style: { justifyContent: 'center', gap: '24px' } },
        h('div', h('div.small.muted', 'XP'), h('div.row', { style: { gap: '4px' } }, h('span', '⚡'), xpEl)),
        h('div', h('div.small.muted', 'Coins'), h('div.row', { style: { gap: '4px' } }, h('span', '🪙'), coinEl))),
      surprise ? h('div.card.glow', h('b', '⚡ Surprise power surge! '), `+${surprise} bonus coins`) : null,
      h('div.card', { style: { textAlign: 'left' } }, h('b', '🧠 Remember this: '), h('span', { html: rich(L.takeaway) })));
    body.appendChild(panel);
    setTimeout(() => { countUp(xpEl, xp, 900, '+'); countUp(coinEl, coins + surprise, 900, '+'); sfx('win'); confetti(first ? 110 : 50); coinFly(coinEl, 6); }, 300);
    const cont = h('button.btn.green', 'Continue →');
    cont.onclick = () => {
      if (getsBox) {
        body.innerHTML = ''; window.scrollTo(0, 0);
        body.appendChild(h('div.fadein', { style: { marginTop: '8vh' } }, mysteryBox(() => next())));
      } else next();
    };
    panel.appendChild(cont);
    // Library hook: book chapter and videos for this level
    // Leaving for the Library: open a waiting mystery box first, so it's never lost.
    const leave = hash => { if (!getsBox) return go(hash); body.innerHTML = ''; window.scrollTo(0, 0); body.appendChild(h('div.fadein', { style: { marginTop: '8vh' } }, mysteryBox(() => go(hash)))); };
    import('./library.js').then(({ goDeeperCard }) => { const c = goDeeperCard(L.id, leave); if (c && cont.isConnected) panel.insertBefore(c, cont); }).catch(() => {});
    // Optional Math card (opens in a sheet)
    import('../math/screen.js').then(({ mathButton }) => { const b = mathButton(L.id); if (b && cont.isConnected) panel.insertBefore(b, cont); }).catch(() => {});
  }

  function mission() {
    const m = L.mission;
    const st = S.missions[L.id] || {};
    body.append(h('div.stack.fadein',
      h('div.center', { style: { marginTop: '2vh' } }, h('span.pill.c', '🔎 Real-world mission')),
      h('div.center', { style: { fontSize: '4.5rem' } }, '🕵️'),
      h('h2.center', m.title),
      h('div.card', richEl('p', m.text), m.tip ? h('div.compare', { html: '<b>💡 Tip:</b> ' + rich(m.tip) }) : null),
      say('Do it now or later. It\'ll wait in <b>More → Missions</b>. Finish it for <b>+15 coins</b>!', 'happy', 52),
      st.done ? h('div.center.owned', '✅ Mission already completed!') :
        h('button.btn.cyan', { onclick: e => { completeMission(L.id); sfx('coin'); coinFly(e.currentTarget, 5); toast('🔎 Mission complete! +15 🪙'); next(); } }, '✅ I did it!'),
      st.done ? null : h('button.btn', { onclick: () => { S.missions[L.id] = { ...st, accepted: Date.now() }; save(); sfx('tap'); toast('📌 Saved to your missions'); next(); } }, '📌 I\'ll do it later'),
      h('button.btn.ghost', { onclick: () => next() }, st.done ? 'Continue →' : 'Skip')));
  }

  function snap() {
    const sn = L.snap;
    const done = S.levels[L.id]?.snap;
    body.append(h('div.stack.fadein', snapCard(L, sn, done, () => next()),
      h('button.btn.ghost', { onclick: () => next() }, done ? 'Continue →' : 'Skip for now (find it in More → Snap builds)')));
  }

  function cliff() {
    const c = L.cliff;
    confetti(160); sfx('levelup'); buzz([30, 50, 30, 50, 80]);
    body.append(h('div.stack.fadein.cliff',
      h('span.pill.y', c.pill || (c.final ? '🏆 Journey complete!' : `🏁 Stage ${L.stage} complete!`)),
      h('h1', `${STAGES[L.stage - 1].e} You beat "${STAGES[L.stage - 1].title}"!`),
      c.final ? h('div', { style: { fontSize: '5rem' } }, c.e) : h('div.silhouette', c.e),
      h('h2', c.final ? 'You did it!' : `Coming up: ${c.next}`),
      h('p', { html: rich(c.text) }),
      h('div.card', { style: { textAlign: 'left' } }, h('b', '🔓 Unlocked:'), h('ul', c.unlocks.map(u => h('li', u)))),
      h('button.btn', { onclick: () => { sfx('whoosh'); go('#/map'); } }, c.final ? 'Back to my journey 👑' : `Open Stage ${L.stage + 1} →`)));
  }

  // finished all steps
  const origNext = next;
  next = function () { if (step + 1 >= steps.length) { go('#/map'); return; } origNext(); };
  render();
}

export function snapCard(L, sn, done, after) {
  const box = h('div.card',
    h('div.row', { style: { justifyContent: 'space-between', marginBottom: '6px' } }, h('span.pill', '🧩 Build it for real'), h('span.pill.y', '+30 🪙')),
    h('h2', sn.title),
    h('p.small.muted', 'Optional! Using a beginner kit like Snap Circuits Jr. SC-100. Part labels are printed on each piece.'),
    h('b', 'You need:'),
    h('div', { style: { margin: '6px 0 10px' } }, sn.parts.map(([id, name]) => h('span.partchip', id ? h('i', id) : null, name))),
    h('b', 'Steps:'),
    sn.steps.map((s, i) => h('div.snapstep', h('span.sn', String(i + 1)), h('div', { html: s }))),
    h('div.compare', { style: { marginTop: '10px' }, html: '<b>👀 What you should see:</b> ' + sn.see }),
    h('div.compare', { style: { marginTop: '8px', borderColor: 'rgba(255,90,106,.6)', background: 'rgba(255,90,106,.1)' }, html: '<b style="color:#FF8C95">⚠️ Safety:</b> ' + sn.safety + ' Follow the manual that came with your kit, too.' }));
  const chk = h('button.li', { style: { marginTop: '12px', background: 'var(--card2)' } }, h('span.check' + (done ? '.on' : ''), done ? '✓' : ''), h('div.lx', h('b', done ? 'Built it! Nice work.' : 'I built it!'), h('span', done ? 'Bonus collected' : 'Tap to check it off for +30 coins')));
  chk.onclick = e => {
    if (!completeSnap(L.id)) return;
    chk.querySelector('.check').classList.add('on'); chk.querySelector('.check').textContent = '✓';
    sfx('coin'); confetti(60); coinFly(chk, 6); toast('🧩 Real circuit built! +30 🪙');
    setTimeout(() => after && after(), 900);
  };
  box.appendChild(chk);
  return box;
}
