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
// fun facts: 5-8 per level, under 30 words, never repeated anywhere
const seenFacts = new Map();
const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
for (const f of FEED) if (f.t) seenFacts.set(norm(f.t), 'feed ' + f.id);
for (const l of LEVELS) {
  if (l.soon) continue;
  if (l.fact) { console.log('OLD single fact still on level', l.id); bad++; }
  const fs = l.facts || [];
  if (fs.length < 5 || fs.length > 8) { console.log('LEVEL', l.id, 'needs 5-8 facts, has', fs.length); bad++; }
  if (fs.length < l.cards.length) { console.log('LEVEL', l.id, 'has fewer facts than cards'); bad++; }
  fs.forEach((t, i) => {
    const words = t.split(/\s+/).length;
    if (words >= 30) { console.log(`LONG FACT (${words} words) level ${l.id} #${i + 1}: ${t}`); bad++; }
    const k = norm(t);
    if (seenFacts.has(k)) { console.log(`DUPLICATE FACT level ${l.id} #${i + 1} (also in ${seenFacts.get(k)}): ${t}`); bad++; }
    seenFacts.set(k, 'level ' + l.id);
  });
}
console.log(bad ? `${bad} problems` : 'content OK', '·', LEVELS.filter(l => !l.soon).length, 'levels built');
