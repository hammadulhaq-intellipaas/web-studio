// One-off: moves the public pages from the old blue theme to the IntelliPaaS light palette
// (ink #16112B, violet #6D28D9, lavender greys). Gradients become solid colours.
// Status colours (red, green, amber) are untouched. Run from the repo root: node scripts/retheme-light.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = [
  'src/components/funnel', 'src/components/onboarding', 'src/components/review', 'src/components/showcase',
  'src/components/LanguagePills.tsx', 'src/app/[locale]', 'src/app/review', 'src/app/drafts', 'src/app/globals.css',
];

const GRADIENTS = [
  ['linear-gradient(115deg,#0F2440,#1E4FD6 90%)', '#16112B'],
  ['linear-gradient(120deg,#101A3C,#1E4FD6 55%,#22B8D8 130%)', '#16112B'],
  ['linear-gradient(120deg,#1E4FD6,#22B8D8)', '#16112B'],
  ['linear-gradient(100deg,#1E4FD6,#22B8D8)', '#16112B'],
  ['linear-gradient(90deg,#1E4FD6,#22B8D8)', '#6D28D9'],
  ['linear-gradient(135deg, #1E5EFF 0%, #22C3E6 100%)', '#6D28D9'],
  ['linear-gradient(90deg, #1E5EFF, #22C3E6)', '#6D28D9'],
  ['linear-gradient(100deg,#F5A524,#FFC75F)', '#F5A524'],
];

const HEX = {
  // ink and text
  '0F2440': '16112B', '4A5872': '514A6B', '7A879B': '6B6588', '9AA7BC': '9A94B3', '5B6B85': '5E5878',
  '5A6780': '5D5777', '33405A': '38324F', '3C5480': '4A3F78', '1B3558': '261D45', '1B2433': '1C1730', '101A3C': '16112B',
  // surfaces
  'F5F7FB': 'F7F6FC', 'F8FAFE': 'FAF9FD', 'FAFBFE': 'FBFAFE', 'F7F9FC': 'F9F8FC', 'EEF1F7': 'EFEDF6', 'EEF2F8': 'EFEDF6',
  'E9EDF4': 'ECE9F3', 'E6ECF5': 'E9E6F2',
  // borders
  'E4E9F2': 'E4E0F0', 'D5DCE8': 'DCD7EA', 'CBD5E4': 'D3CEE3', 'C9D2E1': 'D1CBE0', 'C3CFE2': 'CCC5DF', 'C3CBD8': 'CCC7D9',
  'B9C6DB': 'C4BDD8', 'B6C2D6': 'C2BBD6', 'A8B2C3': 'ADA7C0',
  // brand blue -> violet, cyan -> teal
  '1E5EFF': '6D28D9', '1E4FD6': '6D28D9', '1A52E0': '5B21B6', '22B8D8': '0E7C90', '22C3E6': '0E97B0',
  // blue tints -> violet tints
  'EDF3FF': 'F4EFFE', 'EEF3FF': 'F4EFFE', 'EEF4FF': 'F4EFFE', 'F3F7FF': 'F8F5FF', 'F4F8FF': 'F8F5FF', 'F3F6FF': 'F8F5FF',
  'E8F0FF': 'EFE8FD', 'E6F0FF': 'EFE8FD', 'E1E9F8': 'ECE6FA', 'DCE7FF': 'EBE2FB', 'D8E4FB': 'E5DAFB', 'D5E2FF': 'E5DAFB',
  'D3DFFB': 'E2D6FA', 'CBD9EE': 'DCD0F5', 'C7D6F2': 'D8CBF4', 'C7D4EA': 'D6CCEE', '9DB8F5': 'C4B1F2',
  // pale cyan used as text on dark panels -> the main site's pale periwinkle
  '8FD8EA': 'B8C3FF',
};

const RGBA = [
  [/rgba\(\s*30\s*,\s*(79|94)\s*,\s*(214|255)\s*,/gi, 'rgba(109, 40, 217,'],
  [/rgba\(\s*34\s*,\s*184\s*,\s*216\s*,/gi, 'rgba(14, 124, 144,'],
  [/rgba\(\s*15\s*,\s*36\s*,\s*64\s*,/gi, 'rgba(22, 17, 43,'],
];

function files(p) {
  const st = fs.statSync(p);
  if (st.isFile()) return /\.(tsx?|css)$/.test(p) ? [p] : [];
  return fs.readdirSync(p).flatMap((f) => files(path.join(p, f)));
}

let changed = 0;
for (const file of ROOTS.flatMap(files)) {
  const before = fs.readFileSync(file, 'utf8');
  let s = before;
  for (const [from, to] of GRADIENTS) s = s.split(from).join(to);
  s = s.replace(/#([0-9a-fA-F]{6})\b/g, (m, h) => {
    const to = HEX[h.toUpperCase()];
    if (!to) return m;
    return '#' + (h === h.toLowerCase() ? to.toLowerCase() : to);
  });
  for (const [re, to] of RGBA) s = s.replace(re, to);
  if (s !== before) { fs.writeFileSync(file, s); changed++; }
}
console.log(`rethemed ${changed} files`);
