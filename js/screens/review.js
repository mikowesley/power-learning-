import { h, shuffle, rich } from '../core/ui.js';
import { S, dueReviews, mistakeList, recordAnswer, fixMistake, addXP, addCoins, markPlayed, log, save } from '../core/store.js';
import { sfx, confetti } from '../core/fx.js';
import { say, sparky } from '../core/mascot.js';
import { QBANK, levelById } from '../data/levels.js';
import { runQuiz } from './quiz.js';
import { go } from '../main.js';

export function reviewScreen(view, mode) {
  if (mode === 'smart' || mode === 'mistakes' || mode === 'practice') return session(view, mode);
  const due = dueReviews(QBANK), mis = mistakeList(QBANK), misAll = mistakeList(QBANK, false);
  const answered = Object.keys(S.srs).filter(id => QBANK[id]);
  view.append(
    h('h1', '🧠 Review'),
    say(due.length ? `I saved <b>${due.length}</b> question${due.length > 1 ? 's' : ''} for you right before you\'d forget ${due.length > 1 ? 'them' : 'it'}. Quick refresh?` : answered.length ? 'Your memory is fresh right now! I\'ll bring questions back right before you\'d forget them.' : 'Finish a lesson and I\'ll bring its questions back at just the right time.', 'happy', 58),
    h('div', { style: { height: '14px' } }),
    h('div.stack',
      h('button.li', { onclick: () => due.length && go('#/review/smart'), style: due.length ? { borderColor: 'var(--yellow)' } : { opacity: .7 } },
        h('span.le', '⏰'), h('div.lx', h('b', 'Smart review'), h('span', due.length ? `${Math.min(5, due.length)} questions · ~1 minute` : 'Nothing due. Nice!')), h('span.pill.y', String(due.length))),
      h('button.li', { onclick: () => mis.length && go('#/review/mistakes'), style: mis.length ? { borderColor: 'var(--pink)' } : { opacity: .7 } },
        h('span.le', '🔁'), h('div.lx', h('b', 'Mistake replay'), h('span', mis.length ? 'Questions you missed, explained a new way' : misAll.length ? `${misAll.length} coming back soon (I give your brain a little break first)` : 'No mistakes waiting!')), h('span.pill.p', String(mis.length))),
      h('button.li', { onclick: () => answered.length && go('#/review/practice'), style: answered.length ? {} : { opacity: .6 } },
        h('span.le', '🎲'), h('div.lx', h('b', 'Bonus practice'), h('span', answered.length ? '5 random questions from levels you\'ve played' : 'Unlocks after your first lesson')))),
    h('div.sectiontitle', h('h3', '📈 Your memory')),
    memoryStats());
}

function memoryStats() {
  const boxes = [0, 0, 0, 0, 0, 0];
  Object.entries(S.srs).forEach(([id, it]) => { if (QBANK[id]) boxes[Math.max(0, (it.box || 1) - 1)]++; });
  const names = ['New', 'Warming', 'Getting it', 'Solid', 'Strong', 'Locked in'];
  return h('div.card', h('div.gridstat', h('div', h('b', String(S.stats.correct)), h('span', 'correct')), h('div', h('b', String(S.stats.mistakesFixed)), h('span', 'mistakes fixed')), h('div', h('b', String(Object.keys(S.words).length)), h('span', 'words learned'))),
    h('div', { style: { marginTop: '12px' } }, boxes.map((n, i) => h('div.row', { style: { gap: '8px', margin: '4px 0' } }, h('span.small', { style: { width: '84px' } }, names[i]), h('div.bar', { style: { flex: 1 } }, h('i', { style: { width: Math.min(100, n * 10) + '%', background: `hsl(${i * 25 + 20},90%,60%)` } })), h('span.small.muted', String(n))))),
    h('p.small.muted', { style: { marginBottom: 0 } }, 'Each time you get a question right, it moves up and comes back later: 1, 2, 4, 8, 16, then 35 days.'));
}

function session(view, mode) {
  document.body.classList.add('fullscreen');
  let ids;
  if (mode === 'smart') ids = dueReviews(QBANK).slice(0, 5);
  else if (mode === 'mistakes') ids = mistakeList(QBANK).slice(0, 5);
  else ids = shuffle(Object.keys(S.srs).filter(id => QBANK[id])).slice(0, 5);
  if (!ids.length) { go('#/review'); return; }
  const top = h('div.lessontop', h('button.iconbtn', { 'aria-label': 'Close', onclick: () => go('#/review') }, '✕'), h('b', mode === 'mistakes' ? '🔁 Mistake replay' : mode === 'smart' ? '⏰ Smart review' : '🎲 Bonus practice'));
  const body = h('div');
  view.append(top, body);
  let right = 0;
  runQuiz(body, ids.map(id => QBANK[id]), {
    mode: mode === 'mistakes' ? 'mistake' : 'review', label: mode === 'mistakes' ? 'Second chance' : 'Review',
    onAnswer: (q, ok) => {
      if (ok) right++;
      if (mode === 'mistakes') { if (ok) { fixMistake(q.id); recordAnswer(q.id, true); } else { recordAnswer(q.id, false); } }
      else recordAnswer(q.id, ok);
    },
    onFinish: (score) => {
      const xp = score * 6, coins = score * 3;
      addXP(xp); addCoins(coins); markPlayed(); log('review', { mode, score, n: ids.length });
      body.innerHTML = '';
      if (score === ids.length) confetti(80);
      sfx('win');
      body.append(h('div.stack.fadein.center', { style: { marginTop: '6vh' } }, sparky(score === ids.length ? 'party' : 'happy', 96),
        h('h1', `${score} / ${ids.length}`),
        h('p.muted', mode === 'mistakes' ? (score ? `You fixed ${score} mistake${score > 1 ? 's' : ''}! Those are now in regular review.` : 'Those will come back again. Every try makes the memory stronger.') : 'Each right answer pushes that question further into the future.'),
        h('div.row', { style: { justifyContent: 'center' } }, h('span.pill.y', `+${xp} XP`), h('span.pill.y', `+${coins} 🪙`)),
        h('button.btn.green', { onclick: () => go('#/review') }, 'Done →')));
    },
  });
}
