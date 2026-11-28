import { h, rich } from '../core/ui.js';
import { S, save, award, addXP, log } from '../core/store.js';
import { sfx, confetti } from '../core/fx.js';
import { say, sparky } from '../core/mascot.js';
import { PLACEMENT, PLACEMENT_MAX_STAGE } from '../data/placement.js';
import { stageLevels, STAGES } from '../data/levels.js';
import { runQuiz } from './quiz.js';
import { go } from '../main.js';

export function welcomeScreen(view) {
  document.body.classList.add('fullscreen');
  const nameIn = h('input.search', { placeholder: 'Your first name (optional)', maxlength: 24, 'aria-label': 'Your name', style: { textAlign: 'center' } });
  view.append(h('div.stack.center.fadein', { style: { marginTop: '6vh' } },
    sparky('party', 140),
    h('h1', 'Power Up! ⚡'),
    h('p', { style: { fontSize: '1.1rem' } }, 'Learn electricity from zero. Start with a light bulb. Zoom out until you can run your own power business.'),
    say('Hi! I\'m <b>Sparky</b>. I\'ll be your guide. Every lesson takes 2 or 3 minutes. Promise. 🤞', 'happy', 56),
    h('b', 'What should I call you?'), nameIn,
    h('button.btn', { onclick: () => { S.name = nameIn.value.trim(); save(); sfx('whoosh'); step2(); } }, 'Nice to meet you! →')));
  function step2() {
    view.innerHTML = '';
    view.append(h('div.stack.fadein', { style: { marginTop: '6vh' } },
      h('div.center', { style: { fontSize: '4rem' } }, '🤔'),
      h('h1.center', 'Do you know any electricity already?'),
      say('No wrong answer! If you know some stuff, a quick test lets you skip ahead.', 'think', 56),
      h('button.btn.green', { onclick: () => { S.onboarded = true; save(); go('#/lesson/1'); } }, '🐣 I\'m brand new. Start at the beginning!'),
      h('button.btn.ghost', { onclick: () => { S.onboarded = true; save(); go('#/placement'); } }, '🎯 Take the 2-minute placement test')));
  }
}

export function placementScreen(view) {
  document.body.classList.add('fullscreen');
  const intro = h('div.stack.fadein', { style: { marginTop: '4vh' } },
    h('div.center', { style: { fontSize: '4rem' } }, '🎯'),
    h('h1.center', 'Placement test'),
    say(`${PLACEMENT.length} quick questions, 3 for each of the first ${PLACEMENT_MAX_STAGE} stages. Get all 3 right in a stage to skip it. Stages 4 and 5 are always yours to play. If you're not sure, guessing is fine!`, 'happy', 56),
    h('button.btn', { onclick: start }, 'Start →'),
    h('button.btn.ghost', { onclick: () => go('#/map') }, 'Maybe later'));
  view.append(intro);
  function start() {
    view.innerHTML = '';
    const body = h('div');
    view.append(h('div.lessontop', h('button.iconbtn', { 'aria-label': 'Close', onclick: () => go('#/map') }, '✕'), h('b', '🎯 Placement test')), body);
    const res = {};
    runQuiz(body, PLACEMENT.map((q, i) => ({ ...q, id: 'P' + i, ex: '' })), {
      label: 'Placement', mode: 'placement',
      onAnswer: (q, ok) => { (res[q.stage] ||= []).push(ok); },
      onFinish: () => {
        let passed = 0;
        for (let s = 1; s <= PLACEMENT_MAX_STAGE; s++) { const r = res[s] || [], need = PLACEMENT.filter(q => q.stage === s).length; if (r.length === need && r.every(Boolean)) passed = s; else break; }
        for (let s = 1; s <= passed; s++) stageLevels(s).forEach(l => { if (!S.levels[l.id]) S.levels[l.id] = { status: 'skipped', at: Date.now() }; });
        S.placementDone = true; save(); award('placement'); addXP(20); log('placement', { passed });
        body.innerHTML = '';
        if (passed) confetti(100);
        sfx('win');
        body.append(h('div.stack.center.fadein', { style: { marginTop: '4vh' } }, sparky(passed ? 'party' : 'happy', 100),
          h('h1', passed ? `You skipped ${passed} stage${passed > 1 ? 's' : ''}!` : 'Let\'s start from the top!'),
          h('p', passed ? `You already know ${STAGES.slice(0, passed).map(s => s.e + ' ' + s.title).join(', ')}. Those levels are unlocked (blue on the map) so you can still play them anytime.` : 'That\'s perfect. Level 1 is quick and fun, and you\'ll fly through the basics.'),
          h('button.btn.green', { onclick: () => go('#/map') }, 'See my journey →')));
      },
    });
  }
}
