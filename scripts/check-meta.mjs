import { readFileSync, globSync } from 'node:fs';

const files = globSync('dist/**/index.html');
let bad = 0;
for (const f of files) {
  const html = readFileSync(f, 'utf8');
  if (/http-equiv="refresh"/i.test(html)) continue; // skip redirect stubs
  const title = (html.match(/<title>(.*?)<\/title>/s) || [])[1] ?? '';
  const desc = (html.match(/<meta name="description" content="(.*?)"/s) || [])[1] ?? '';
  const t = title.length, d = desc.length;
  const ok = t >= 30 && t <= 60 && d >= 120 && d <= 160;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'FIX'} T${t} D${d}  ${f}`);
}
process.exit(bad ? 1 : 0);
