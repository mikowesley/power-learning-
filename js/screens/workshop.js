// Workshop: a real electronics repair bench. Job board, customer jobs, free bench, Daily Fix.
import { h, toast } from '../core/ui.js';
import { dayKey } from '../core/store.js';
import { go } from '../main.js';
import { JOBS_A } from '../bench/jobs-a.js';
import { JOBS_B } from '../bench/jobs-b.js';
import { jobState, runJob, WJ } from '../bench/jobkit.js';
import { usd } from '../bench/parts.js';

export const JOBS = [...JOBS_A, ...JOBS_B];
export const jobOpen = j => jobState(j, JOBS).open;
// The first open job that isn't finished yet (for the map and lesson shortcuts).
export const nextJob = () => JOBS.find(j => !WJ().jobs[j.id] && jobOpen(j));

export function workshopScreen(view, sub, arg) {
  document.body.classList.add('shop');
  if (sub === 'job') return job(view, arg);
  if (sub === 'bench' || sub === 'sandbox') return import('../bench/freebench.js').then(m => m.freeBench(view, { back: () => go('#/workshop') }));
  if (sub === 'daily') return import('../bench/dailyfix.js').then(m => m.dailyOpen() ? m.dailyFix(view, { back: () => go('#/workshop') }) : go('#/workshop'));
  if (sub === 'b') { go('#/workshop'); return; } // old build links
  hub(view);
}

function job(view, id) {
  const j = JOBS.find(x => x.id === id);
  if (!j || !jobOpen(j)) { go('#/workshop'); return; }
  runJob(view, j, { JOBS, exit: () => go('#/workshop'), onFinish: k => { if (k === 'again') { go('#/workshop'); setTimeout(() => go('#/workshop/job/' + j.id), 50); } } });
}

function hub(view) {
  const W = WJ();
  const done = JOBS.filter(j => W.jobs[j.id]);
  const marks = done.reduce((s, j) => s + (W.jobs[j.id].stars || 0), 0);
  const next = nextJob();
  const wrap = h('div.wk');
  view.append(wrap);
  wrap.append(
    h('h1', 'Workshop'),
    h('p.sub', `Repair and install jobs on a real bench, with a real multimeter. ${done.length}/${JOBS.length} jobs done · ${marks}/${JOBS.length * 3} invoice marks.`));
  if (next) wrap.append(h('button.jobrow', { 'data-job': next.id, style: { borderColor: '#3D7DA3', background: '#16262F' }, onclick: () => go('#/workshop/job/' + next.id) },
    h('span.jn', String(next.n).padStart(2, '0')), h('div.jx', h('b', 'Next job: ' + next.title), h('span', `${next.who} · quote ${usd(next.quote)} · ${next.minutes} min`)), h('span.mono', 'OPEN')));
  else if (!done.length) wrap.append(h('div.panel', h('b', 'No jobs yet.'), h('div.small.muted', `Finish level 1 in your journey to get your first work order. Meanwhile, the free bench is open.`)));
  wrap.append(h('h3.toolh', 'Job board'));
  JOBS.forEach(j => {
    const st = jobState(j, JOBS), rec = W.jobs[j.id];
    wrap.append(h('button.jobrow' + (st.open ? '' : '.locked'), { 'data-job': j.id, 'aria-label': `Job ${j.n}: ${j.title}`, onclick: () => { if (st.open) go('#/workshop/job/' + j.id); else toast('Locked: ' + st.why); } },
      h('span.jn', String(j.n).padStart(2, '0')),
      h('div.jx', h('b', j.title), h('span', rec ? `${j.who} · best ${rec.stars}/3 marks` : st.open ? `${j.who} · ${j.where}` : st.why)),
      h('span.jm2', rec ? '✓'.repeat(rec.stars) + '·'.repeat(3 - rec.stars) : st.open ? 'OPEN' : 'LOCKED')));
  });
  const dailyOk = !!(W.builds?.[3] || W.jobs.flashlight);
  wrap.append(h('h3.toolh', 'At the bench'),
    h('button.jobrow', { 'data-go': 'bench', onclick: () => go('#/workshop/bench') }, h('span.jn', '∞'), h('div.jx', h('b', 'Free bench'), h('span', 'Every part, the meter, the supply, the sun. Build and break things.')), h('span.mono', 'OPEN')),
    h('button.jobrow' + (dailyOk ? '' : '.locked'), { 'data-go': 'daily', onclick: () => { if (dailyOk) go('#/workshop/daily'); else toast('Locked: finish job 2 (Flickering flashlight).'); } }, h('span.jn', 'D'), h('div.jx', h('b', 'Daily Fix'), h('span', !dailyOk ? 'After job 2' : W.daily?.[dayKey()] ? 'Done today' : 'One broken circuit a day, +30 coins')), h('span.mono', dailyOk ? 'OPEN' : 'LOCKED')));
  // Progress from the old cartoon Workshop is kept in the save and acknowledged here.
  const old = Object.values(W.builds || {});
  if (old.length) wrap.append(h('div.panel', h('h3', 'Earlier builds'), h('div.small.muted', `You finished ${old.length} build${old.length > 1 ? 's' : ''} (${old.reduce((s, b) => s + (b.stars || 0), 0)} stars) in the first version of the Workshop. They stay in your save, and every badge you earned is kept.`)));
}
