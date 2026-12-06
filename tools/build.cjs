// Regenerates sw.js with the current file list and a content hash version.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(path.join(root, d))) {
    const rel = d ? d + '/' + f : f;
    if (/^(\.git|tools|node_modules|test|docs|PROGRESS\.md|README\.md|sw\.js|\.nojekyll)$/.test(rel) || f.startsWith('.')) continue;
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walk(rel); else files.push(rel);
  }
})('');
files.sort();
const h = crypto.createHash('sha1');
for (const f of files) h.update(f).update(fs.readFileSync(path.join(root, f)));
const version = h.digest('hex').slice(0, 10);
const list = ['./', ...files.map(f => './' + f)];
const tpl = fs.readFileSync(path.join(__dirname, 'sw.template.js'), 'utf8');
fs.writeFileSync(path.join(root, 'sw.js'), tpl.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(list, null, 0)));
console.log('sw.js version', version, 'files', list.length);
