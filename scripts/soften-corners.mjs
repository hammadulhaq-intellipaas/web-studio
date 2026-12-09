// One-off (10 Dec 2026): the user wants the edges "curved a little bit": smaller than the old
// soft cards and pill buttons, but not square. Every radius on the public pages shrinks to
//   pills (999) -> 6px, large (14px and up) -> 8px, medium (8-13px) -> 6px, small (under 8px) -> 4px.
// True circles ('50%') and the review page's round number badges and spinner stay round.
// Run from the repo root: node scripts/soften-corners.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = [
  'src/components/funnel', 'src/components/onboarding', 'src/components/review', 'src/components/showcase',
  'src/components/landing', 'src/components/LanguagePills.tsx', 'src/app/[locale]', 'src/app/review', 'src/app/drafts',
  'src/app/globals.css',
];

const soft = (n) => (n >= 999 ? 6 : n >= 14 ? 8 : n >= 8 ? 6 : Math.min(n, 4));

function files(p) {
  const st = fs.statSync(p);
  if (st.isFile()) return /\.(tsx?|css)$/.test(p) ? [p] : [];
  return fs.readdirSync(p).flatMap((f) => files(path.join(p, f)));
}

// Tailwind: big roundings become rounded-md (6px); rounded-full stays only on circles
// (equal width and height, e.g. "h-6 w-6") and the spinner.
const tw = (line) => {
  const circle = /animate-spin|\bh-(\d+)\b[^"]*\bw-\1\b|\bh-(\d+)\b[^"]*\bmin-w-\2\b/.test(line);
  return line
    .replace(/\brounded-(?:lg|xl|2xl|3xl)\b/g, 'rounded-md')
    .replace(/\brounded-full\b/g, circle ? 'rounded-full' : 'rounded-md');
};

let changed = 0;
for (const file of ROOTS.flatMap(files)) {
  const before = fs.readFileSync(file, 'utf8');
  let s = before
    .replace(/borderRadius: (\d+)\b/g, (_, n) => `borderRadius: ${soft(+n)}`)
    .replace(/borderRadius: '4px 16px 16px 16px'/g, "borderRadius: '2px 8px 8px 8px'")
    .replace(/border-radius: (\d+)px;/g, (_, n) => `border-radius: ${soft(+n)}px;`);
  s = s.split('\n').map(tw).join('\n');
  if (s !== before) { fs.writeFileSync(file, s); changed++; }
}
console.log(`softened corners in ${changed} files`);
