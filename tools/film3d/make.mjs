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
/* ex.leftFirst: one film for both sides, whose text starts with the left one: when the rig poses the other side, the film is the mirror image */
const flip = !!ex.leftFirst && RIG.shownSide(ex) === 'right';
if (process.argv.includes('--thumb')) {
  const outDir = (process.env.FILM3D_OUT || path.join(root, 'wideo/3d')), th = ex.thumb, tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film3d-'));
  for (const theme of themes) {
    const png = path.join(tmp, theme + '.png'), jpg = path.join(outDir, `${exId}-${theme}-s.jpg`);
    const d = await p.evaluate(([e, t, tm, w, h, s, f, v]) => window.frame(e, tm, t, w, h, s, f, true, v), [exId, th.t, theme, W * SS, H * SS, SAMPLES, FPS, { eye: th.eye, look: th.look, fov: th.fov, glow: 'film' }]);
    fs.writeFileSync(png, Buffer.from(d.split(',')[1], 'base64'));
    /* the middle 3:2 of the 2:1 picture, at 360 x 240 */
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `${flip ? 'hflip,' : ''}crop=${H * SS * 1.5}:${H * SS},scale=360:240:flags=lanczos`, '-q:v', '4', jpg]);
    console.log(jpg, fs.statSync(jpg).size, 'bytes');
    if (ex.sides) { const m = path.join(outDir, `${exId}-m-${theme}-s.jpg`);
      if (RIG.shownSide(ex) === 'right') { fs.renameSync(jpg, m); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', m, '-vf', 'hflip', '-q:v', '3', jpg]); }
      else execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', jpg, '-vf', 'hflip', '-q:v', '3', m]); }
  }
  fs.rmSync(tmp, { recursive: true, force: true }); await b.close(); process.exit(0);
}
if (arg('still')) {
  const out = arg('out') || path.join(root, 'tools/film3d/out'); fs.mkdirSync(out, { recursive: true });
  for (const theme of themes) for (const t of arg('still').split(',')) { const f = path.join(out, `${exId}-${theme}-${t}${arg('tag') ? '-' + arg('tag') : ''}.png`); const t0 = Date.now(); if (process.argv.includes('--mirror')) { const d = await p.evaluate(([e, t, tm, w, h, s, f]) => window.frame(e, tm, t, w, h, s, f, false, null, true), [exId, +t, theme, W * SS, H * SS, SAMPLES, FPS]); fs.writeFileSync(f, Buffer.from(d[1].split(',')[1], 'base64')); } else await shot(theme, +t, f, process.argv.includes('--plain')); console.log(f, Date.now() - t0, 'ms'); }
  await b.close(); process.exit(0);
}
const outDir = (process.env.FILM3D_OUT || path.join(root, 'wideo/3d')); fs.mkdirSync(outDir, { recursive: true });
/* ex.sides: a one-sided exercise. <exercise> is always the left side of the person in the picture and <exercise>-m the right one.
   RIG.shownSide says which of the two the rig poses; the other is its mirror image.
   The film shows the posed side; every frame is also written as its mirror image with the captions the right way round,
   which gives <exercise>-m, the film of the right side, from the same render. Its poster and small still are the plain ones flipped. */
const encode = (dir, mp4) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%04d.png'), '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', arg('crf') || '25', '-profile:v', 'high', '-movflags', '+faststart', '-an', mp4]);
if (ex.sides) {
  for (const theme of themes) {
    const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film3d-')), tmpM = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film3d-m-')), n = Math.round(dur * FPS), t0 = Date.now(), png = d => Buffer.from(d.split(',')[1], 'base64');
    for (let i = 0; i < n; i++) { const name = String(i).padStart(4, '0') + '.png', d = await p.evaluate(([e, th, t, w, h, s, f]) => window.frame(e, th, t, w, h, s, f, false, null, true), [exId, theme, i / FPS, W * SS, H * SS, SAMPLES, FPS]);
      fs.writeFileSync(path.join(tmp, name), png(d[0])); fs.writeFileSync(path.join(tmpM, name), png(d[1])); if (i % 30 === 0) console.log(theme, 'frame', i, '/', n, Math.round((Date.now() - t0) / 1000) + ' s'); }
    const sw = RIG.shownSide(ex) === 'right', base = path.join(outDir, `${exId}${sw ? '-m' : ''}-${theme}`), baseM = path.join(outDir, `${exId}${sw ? '' : '-m'}-${theme}`);   /* base: the picture as posed, baseM: its mirror image */
    encode(tmp, base + '.mp4'); encode(tmpM, baseM + '.mp4');
    const pt = ex.poster != null ? ex.poster : ex.tempo[0] + ex.tempo[1] / 2; await shot(theme, pt, path.join(tmp, 'poster.png'), true);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, 'poster.png'), '-vf', `scale=${W}:${H}:flags=lanczos`, '-q:v', '4', base + '.jpg']);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, 'poster.png'), '-vf', `hflip,scale=${W}:${H}:flags=lanczos`, '-q:v', '4', baseM + '.jpg']);
    fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(tmpM, { recursive: true, force: true });
    console.log(base + '.mp4', fs.statSync(base + '.mp4').size, 'bytes;', baseM + '.mp4', fs.statSync(baseM + '.mp4').size, 'bytes');
  }
  await b.close(); process.exit(0);
}
for (const theme of themes) {
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film3d-')), n = Math.round(dur * FPS), t0 = Date.now();
  for (let i = 0; i < n; i++) { const name = path.join(tmp, String(i).padStart(4, '0') + '.png');
    if (flip) { const d = await p.evaluate(([e, th, t, w, h, s, f]) => window.frame(e, th, t, w, h, s, f, false, null, true), [exId, theme, i / FPS, W * SS, H * SS, SAMPLES, FPS]); fs.writeFileSync(name, Buffer.from(d[1].split(',')[1], 'base64')); } else await shot(theme, i / FPS, name); if (i % 30 === 0) console.log(theme, 'frame', i, '/', n, Math.round((Date.now() - t0) / 1000) + ' s'); }
  const mp4 = path.join(outDir, `${exId}-${theme}.mp4`), jpg = path.join(outDir, `${exId}-${theme}.jpg`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmp, '%04d.png'), '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', arg('crf') || '25', '-profile:v', 'high', '-movflags', '+faststart', '-an', mp4]);
  /* the poster is the bottom of the first repetition without titles: the still people see with reduced motion */
  const pt = ex.poster != null ? ex.poster : ex.tempo[0] + ex.tempo[1] / 2; await shot(theme, pt, path.join(tmp, 'poster.png'), true);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, 'poster.png'), '-vf', `${flip ? 'hflip,' : ''}scale=${W}:${H}:flags=lanczos`, '-q:v', '4', jpg]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(mp4, fs.statSync(mp4).size, 'bytes;', jpg, fs.statSync(jpg).size, 'bytes');
}
await b.close();
