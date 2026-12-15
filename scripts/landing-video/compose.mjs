// node scripts/landing-video/compose.mjs de|en  (copy the result to public/landing and the
// printed chapter marks into PROCESS_FILM in src/components/landing/media.ts)
// Joins the scene files with 0.4 s cross-fades and prints the chapter marks.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const L = process.argv[2];
const DIR = '.tmp/landing-video/';
const scenes = JSON.parse(fs.readFileSync(`${DIR}j-${L}-scenes.json`, 'utf8'));
const X = 0.4;
const args = ['-y', '-loglevel', 'error'];
for (const s of scenes) args.push('-i', s.out);
let filter = '', last = '[0:v]', t = scenes[0].seconds;
const chapters = [0];
for (let i = 1; i < scenes.length; i++) {
  const off = t - X;
  chapters.push(+(off + X / 2).toFixed(1));
  filter += `${last}[${i}:v]xfade=transition=fade:duration=${X}:offset=${off.toFixed(3)}[v${i}];`;
  last = `[v${i}]`;
  t = off + scenes[i].seconds;
}
filter += `${last}scale=1280:800:flags=lanczos,format=yuv420p[out]`;
args.push('-filter_complex', filter, '-map', '[out]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', '-an', `${DIR}process-${L}.mp4`);
execFileSync('ffmpeg', args, { stdio: 'inherit' });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.0', '-i', `${DIR}process-${L}.mp4`, '-frames:v', '1', '-q:v', '5', `${DIR}process-${L}.jpg`]);
console.log(L, 'total', t.toFixed(2), 'chapters', JSON.stringify(chapters), (fs.statSync(`${DIR}process-${L}.mp4`).size / 1e6).toFixed(2), 'MB');
