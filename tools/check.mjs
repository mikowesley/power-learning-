// Checks every [[glossary word]] in lesson/feed text exists, and quiz answers are valid.
import { LEVELS } from '../js/data/levels.js';
import { GLOSSARY, glossKey } from '../js/data/glossary.js';
import { FEED } from '../js/data/feed.js';
let bad = 0;
const scan = (txt, where) => { for (const m of String(txt).matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) { const k = glossKey(m[2] || m[1]); if (!GLOSSARY[k]) { console.log('MISSING TERM', k, 'in', where); bad++; } } };
for (const l of LEVELS) {
  if (l.soon) continue;
  const all = JSON.stringify(l);
  scan(all, 'level ' + l.id);
  for (const q of l.quiz) { if (!(q.a >= 0 && q.a < q.o.length)) { console.log('BAD ANSWER', l.id, q.q); bad++; } if (!q.alt || !q.ex) { console.log('MISSING ex/alt', l.id, q.q); bad++; } }
  if (l.quiz.length < 3) { console.log('FEW QUESTIONS', l.id); bad++; }
}
for (const f of FEED) scan(JSON.stringify(f), 'feed ' + f.id);
console.log(bad ? `${bad} problems` : 'content OK', '·', LEVELS.filter(l => !l.soon).length, 'levels built');
