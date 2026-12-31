/* One command renders a film: node tools/film3d/make.mjs <exercise> [--still t,t,...] [--theme dark|light] [--out dir]
   It needs the repository served locally (python3 -m http.server 3082 in the repository root), Chrome through Playwright and ffmpeg.
   Result: wideo/3d/<exercise>-<theme>.mp4 and a poster jpg per theme. */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || '/Users/adrian/dev/private/sparring/package.json')('playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const exId = process.argv[2] || 'pompki', URL0 = (process.env.KAL_URL || 'http://localhost:3082/') + 'tools/film3d/render.html?' + Date.now();
const RIG = createRequire(import.meta.url)('./rig.js'), ex = RIG.EXERCISES[exId] || RIG.DEMOS[exId];
const FPS = 30, W = 960, H = 480, SS = 2, SAMPLES = +(arg('samples') || 12), dur = ex.shots[ex.shots.length - 1].to;
const themes = arg('theme') ? [arg('theme')] : ['dark', 'light'];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); p.on('pageerror', e => { console.error('PAGE', e.message); process.exit(1); });
await p.goto(URL0); await p.waitForFunction('window.ready');
/* --eye x,y,z --look x,y,z [--fov n] look at the figure from anywhere, for checking a part of it up close */
const xyz = k => arg(k) ? arg(k).split(',').map(Number) : null;
const view = xyz('eye') ? { eye: xyz('eye'), look: xyz('look'), fov: +(arg('fov') || 30), glow: arg('glow') === 'film' ? 'film' : arg('glow') ? arg('glow').split(',') : [] } : null;
const shot = async (theme, t, file, plain) => { const d = await p.evaluate(([e, th, t, w, h, s, f, pl, v]) => window.frame(e, th, t, w, h, s, f, pl, v), [exId, theme, t, W * SS, H * SS, SAMPLES, FPS, !!plain, view]); fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64')); };
/* --thumb: the small still for lists and previews, from the exercise's own thumb camera, lit like the film at that moment */
if (process.argv.includes('--thumb')) {
  const outDir = (process.env.FILM3D_OUT || path.join(root, 'wideo/3d')), th = ex.thumb, tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film3d-'));
  for (const theme of themes) {
    const png = path.join(tmp, theme + '.png'), jpg = path.join(outDir, `${exId}-${theme}-s.jpg`);
    const d = await p.evaluate(([e, t, tm, w, h, s, f, v]) => window.frame(e, tm, t, w, h, s, f, true, v), [exId, th.t, theme, W * SS, H * SS, SAMPLES, FPS, { eye: th.eye, look: th.look, fov: th.fov, glow: 'film' }]);
    fs.writeFileSync(png, Buffer.from(d.split(',')[1], 'base64'));
    /* the middle 3:2 of the 2:1 picture, at 360 x 240 */
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `crop=${H * SS * 1.5}:${H * SS},scale=360:240:flags=lanczos`, '-q:v', '4', jpg]);
    console.log(jpg, fs.statSync(jpg).size, 'bytes');
  }
  fs.rmSync(tmp, { recursive: true, force: true }); await b.close(); process.exit(0);
}
if (arg('still')) {
  const out = arg('out') || path.join(root, 'tools/film3d/out'); fs.mkdirSync(out, { recursive: true });
  for (const theme of themes) for (const t of arg('still').split(',')) { const f = path.join(out, `${exId}-${theme}-${t}${arg('tag') ? '-' + arg('tag') : ''}.png`); const t0 = Date.now(); await shot(theme, +t, f, process.argv.includes('--plain')); console.log(f, Date.now() - t0, 'ms'); }
  await b.close(); process.exit(0);
}
const outDir = (process.env.FILM3D_OUT || path.join(root, 'wideo/3d')); fs.mkdirSync(outDir, { recursive: true });
for (const theme of themes) {
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film3d-')), n = Math.round(dur * FPS), t0 = Date.now();
  for (let i = 0; i < n; i++) { await shot(theme, i / FPS, path.join(tmp, String(i).padStart(4, '0') + '.png')); if (i % 30 === 0) console.log(theme, 'frame', i, '/', n, Math.round((Date.now() - t0) / 1000) + ' s'); }
  const mp4 = path.join(outDir, `${exId}-${theme}.mp4`), jpg = path.join(outDir, `${exId}-${theme}.jpg`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmp, '%04d.png'), '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', arg('crf') || '25', '-profile:v', 'high', '-movflags', '+faststart', '-an', mp4]);
  /* the poster is the bottom of the first repetition without titles: the still people see with reduced motion */
  const pt = ex.poster != null ? ex.poster : ex.tempo[0] + ex.tempo[1] / 2; await shot(theme, pt, path.join(tmp, 'poster.png'), true);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, 'poster.png'), '-vf', `scale=${W}:${H}:flags=lanczos`, '-q:v', '4', jpg]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(mp4, fs.statSync(mp4).size, 'bytes;', jpg, fs.statSync(jpg).size, 'bytes');
}
await b.close();
