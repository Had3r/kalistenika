/* node tools/film3d/film3d.test.cjs
   Which side a film shows: by the side the app names (`sides`), or by the set that is on (`turns`). film3d.js runs here against a small stand-in for the page. */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
class El {
  constructor(tag, cls) { this.tag = tag; this.cls = new Set((cls || '').split(' ').filter(Boolean)); this.children = []; this.parentElement = null; this.style = {}; this.isConnected = true;
    this.classList = { contains: c => this.cls.has(c), add: c => this.cls.add(c) }; }
  set className(v) { this.cls = new Set(v.split(' ').filter(Boolean)); }
  setAttribute() {} addEventListener() {} play() { this.plays = (this.plays || 0) + 1; } pause() {}
  append(...a) { for (const e of a) { e.parentElement = this; this.children.push(e); } }
  querySelector(s) { for (const c of this.children) { if (c.cls.has(s.slice(1))) return c; const q = c.querySelector(s); if (q) return q; } return null; }
}
const root = new El('html'), document = { documentElement: root, createElement: t => new El(t), addEventListener() {}, hidden: false }, window = {};
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../../film3d.js'), 'utf8'), { window, document, matchMedia: () => ({ matches: false }), Promise, Object, Array });
const F = window.FORMA_FILM3D;
F.films.t_turns = [{ base: 'x/turns', rep: 5, turns: true }]; F.films.t_sides = [{ base: 'x/sides', rep: 5, sides: true }]; F.films.t_plain = [{ base: 'x/plain', rep: 5 }];
/* the exercise screen: the picture first, the row of sets after it, as app.js builds it */
const screen = async (key, sets, at, mirror) => {
  const card = new El('div'), main = new El('div'), body = new El('div'), box = F.build(key, null, { label: key, mirror, on: () => true, set() {} });
  main.append(box); card.append(main);
  if (sets) { const row = new El('div', 'sets'); for (let i = 0; i < sets; i++) row.append(new El('i', i < at ? 'on' : i === at ? 'cur' : '')); body.append(row); card.append(body); }
  await null; await null; return box.children[0];
};
(async () => {
  for (const sets of [2, 4]) for (let s = 0; s < sets; s++) { const v = await screen('t_turns', sets, s); ok(v.src === 'x/turns' + (s % 2 ? '-m' : '') + '-light.mp4', `set ${s + 1} of ${sets}: ${v.src}`); ok(v.poster === v.src.replace('.mp4', '.jpg'), 'poster and film show one side'); ok(v.plays === 1, 'the film starts once'); }
  ok((await screen('t_turns', 0, 0)).src === 'x/turns-light.mp4', 'a preview without sets shows the left side');
  for (const m of [false, true]) ok((await screen('t_sides', 4, 1, m)).src === 'x/sides' + (m ? '-m' : '') + '-light.mp4', 'a side named by the app does not follow the set');
  for (let s = 0; s < 2; s++) ok((await screen('t_plain', 2, s, true)).src === 'x/plain-light.mp4', 'a film without sides never changes');
  console.log('ALL OK ' + n + ' checks');
})().catch(e => { console.error(e.message); process.exit(1); });
