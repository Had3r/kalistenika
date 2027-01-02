/* node tools/miesnie.test.cjs
   Every exercise of the built-in programmes, every level of it, every exercise of the library and of the starter
   programmes must have a muscle entry made of known regions that the body picture can draw. */
const fs = require('fs'), path = require('path'), vm = require('vm')
const ROOT = path.join(__dirname, '..')
const store = { getItem: () => null, setItem() {}, removeItem() {} }
const ctx = { console, localStorage: store }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx)
const run = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })
run('plans.js'); ctx.KALISTENIKA_REGISTRY.forEach(r => run(r.file)); run('custom.js'); run('ext.js'); run('miesnie.js')
const M = ctx.KALISTENIKA_MUSCLES, U = ctx.KALISTENIKA_MUSCLE_UI, PLANS = ctx.KALISTENIKA_PLANS
let checks = 0; const bad = []
const ok = (cond, msg) => { checks++; if (!cond) bad.push(msg) }
const entry = (key, level) => {
  const m = U.of(key, level)
  ok(!!m, key + ': no entry'); if (!m) return
  ok(m.main.length >= 1 && m.main.length <= 3, key + '/' + level + ': main must name 1 to 3 regions')
  ok(m.also.length <= 3, key + '/' + level + ': also names more than 3 regions')
  ok(['', 's', 'r'].includes(m.mode), key + ': unknown mode')
  const all = m.main.concat(m.also, m.stretch)
  ok(new Set(all).size === all.length, key + '/' + level + ': a region is listed twice')
  all.forEach(r => { ok(!!U.NAMES[r], key + ': unknown region ' + r); ok(!!(U.FRONT[r] || U.BACK[r]), key + ': region ' + r + ' has no shape') })
  ok(U.text(m).length > 0 && U.brief(m).length > 0, key + ': no text'); ok(U.svg(m, U.text(m)).includes('mz1'), key + '/' + level + ': nothing is lit in the picture')
}
for (const P of PLANS) for (const id of Object.keys(P.exercises)) {
  const key = P.id + '.' + id
  ok(!!M[key], key + ': missing'); if (!M[key]) continue
  P.exercises[id].levels.forEach((l, k) => entry(key, k))
  Object.keys(M[key].levels || {}).forEach(k => ok(!!P.exercises[id].levels[k], key + ': override for level ' + k + ' that the plan does not have'))
}
Object.keys(M).forEach(key => { const [p, id] = key.split('.'), P = PLANS.find(x => x.id === p); ok(!!(P && P.exercises[id]), key + ': entry for an exercise that does not exist') })
const lib = Object.keys(ctx.KALISTENIKA_CUSTOM.library())
ok(lib.length > 0, 'the library is empty'); lib.forEach(id => entry(id, null))
let starters = 0
ctx.FORMA.STARTERS.forEach(s => { const r = ctx.FORMA.starter(s.id); if (!r || !r.spec) return; r.spec.workouts.forEach(w => w.exercises.forEach(e => { starters++; entry(e.id, e.level) })) })
ok(starters > 0, 'no starter exercises were checked')
// an own programme adds "~<set>" to a repeated exercise; the lookup must ignore it
ok(U.text(U.of('sila.pompki~a', 1)) === U.text(U.of('sila.pompki', 1)), 'the key of a repeated exercise is not resolved')
ok(U.union([U.of('sila.pompki'), U.of('sila.przysiady'), U.of('rozciaganie.r_klek')]).main.join() === 'klatka,triceps,barki_przod,czworoglowe,posladki', 'union of a session')
if (bad.length) { console.log(bad.join('\n')); console.log('FAILED', bad.length, 'of', checks); process.exit(1) }
console.log('ALL OK', checks, 'checks,', lib.length, 'library exercises,', starters, 'starter exercises')
