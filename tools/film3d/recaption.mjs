/* New captions on a finished film, without rendering the figure again: node tools/film3d/recaption.mjs <exercise> <folder with the rendered films> <folder for the result>
   For a change of the caption layer only. The words and their timing must be the ones the film was made with. Always start from the rendered film, never
   from one that already went through here, so nothing is encoded more than twice. Posters and small stills carry no captions and stay as they are. */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || '/Users/adrian/dev/private/sparring/package.json')('playwright');
const [id, from, to] = process.argv.slice(2), FPS = 30, W = 960, H = 480, SS = 2, ff = a => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
const probe = f => execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration', '-of', 'csv=p=0', f]).toString().trim();
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage(); p.on('pageerror', e => { console.error('PAGE', e.message); process.exit(1); });
await p.goto((process.env.KAL_URL || 'http://localhost:3082/') + 'tools/film3d/render.html?' + Date.now()); await p.waitForFunction('window.ready');
fs.mkdirSync(to, { recursive: true });
for (const theme of ['dark', 'light']) {
  const d = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'recap-')), src = path.join(from, `${id}-${theme}.mp4`), dst = path.join(to, `${id}-${theme}.mp4`), no = i => String(i).padStart(4, '0');
  ff(['-i', src, '-start_number', '0', d + '/a%04d.png']);
  for (let i = 0; fs.existsSync(`${d}/a${no(i)}.png`); i++) {
    const r = await p.evaluate(a => window.recaption(...a), [id, theme, i / FPS, 'data:image/png;base64,' + fs.readFileSync(`${d}/a${no(i)}.png`).toString('base64'), W * SS, H * SS, FPS]);
    fs.writeFileSync(`${d}/b${no(i)}.png`, Buffer.from(r.split(',')[1], 'base64'));
  }
  ff(['-framerate', String(FPS), '-i', d + '/b%04d.png', '-vf', `scale=${W}:${H}:flags=area,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '22', '-profile:v', 'high', '-movflags', '+faststart', '-an', dst]);
  fs.rmSync(d, { recursive: true });
  const a = probe(src), c = probe(dst); console.log(id, theme, a === c ? 'same format' : `FORMAT DIFFERS ${a} / ${c}`, c, fs.statSync(src).size, '->', fs.statSync(dst).size, 'bytes');
}
await b.close();
