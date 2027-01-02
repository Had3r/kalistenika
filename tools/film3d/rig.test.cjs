/* node tools/film3d/rig.test.cjs — the skeleton keeps its bone lengths, planted points stay planted, joints stay within their limits,
   nothing goes through the mat, the timing follows the tempo */
const R = require('./rig.js'); const assert = require('assert'); let n = 0;
const ok = (c, m) => { n++; assert(c, m); };
const near = (a, b, e, m) => ok(Math.abs(a - b) <= e, m + ' (' + a + ' vs ' + b + ')');
const d = (a, b) => R.len(R.sub(a, b));
// what is left of a over whole multiples of b, safe for tempos such as 4.9 s
const rest = (a, b) => Math.abs(a / b - Math.round(a / b)) * b;
// two-bone IK: both bones keep their length, the joint bends to the pole's side, an over-long reach is clamped
{ const a = [0, 0, 0], c = [0.3, 0.1, 0.05], b = R.ik2(a, c, 0.3, 0.265, [0, 1, 0]);
  near(d(a, b), 0.3, 1e-9, 'ik upper'); near(d(b, c), 0.265, 1e-9, 'ik fore'); ok(b[1] > 0.1, 'ik bends to the pole');
  const far = R.ik2(a, [2, 0, 0], 0.3, 0.265, [0, 1, 0]); near(d(a, far), 0.3, 1e-9, 'ik clamp keeps the first bone'); ok(far.every(Number.isFinite), 'ik clamp finite'); }
// phase: start pose, second pose, holds, loop
{ const T = [1.15, 0.35, 1.15, 0.35];
  near(R.phase(0, T), 0, 1e-12, 'starts at the start pose'); near(R.phase(1.15, T), 1, 1e-12, 'second pose after the first span');
  near(R.phase(1.3, T), 1, 1e-12, 'hold at the second pose'); near(R.phase(2.65, T), 0, 1e-12, 'back at the start'); near(R.phase(2.9, T), 0, 1e-12, 'hold at the start');
  near(R.phase(3, T), R.phase(0, T), 1e-12, 'loops'); near(R.phase(0.575, T), 0.5, 1e-12, 'eased midpoint');
  near(R.phase(0.01, T) - R.phase(0, T), 0, 1e-3, 'eases in'); }
const deg = x => x * 180 / Math.PI;
const angle = (a, b, c) => deg(Math.acos(Math.max(-1, Math.min(1, R.dot(R.norm(R.sub(a, b)), R.norm(R.sub(c, b)))))));   // the angle at b
// every frame of every exercise: bones keep their lengths and every joint stays within the table of limits
// an exercise may widen one range and say why (ex.limits): the general ranges are cautious ones
let CUR = {};
const limits = (J, m) => { const A = R.angles(J); for (const k in A) { const n = k.replace(/[LR]$/, ''), L = (CUR.limits || {})[n] || R.LIMITS[n]; ok(A[k] >= L[0] - 1e-6 && A[k] <= L[1] + 1e-6, m + ' ' + k + ' within ' + L + ': ' + A[k].toFixed(1)); } return A; };
const bones = (J, m) => { const B = R.B; for (const S of ['L', 'R']) { near(d(J['shoulder' + S], J['elbow' + S]), B.upper, 1e-9, m + ' upper arm'); near(d(J['elbow' + S], J['wrist' + S]), B.fore, 1e-9, m + ' forearm'); near(d(J['hip' + S], J['knee' + S]), B.thigh, 2e-4, m + ' thigh'); near(d(J['knee' + S], J['ankle' + S]), B.shin, 2e-4, m + ' shin'); near(d(J['hip' + S], J.pelvis), B.hipW, 1e-9, m + ' hip width'); near(d(J['shoulder' + S], J.shoulderC), B.shW, 1e-9, m + ' shoulder width'); }
  near(d(J.pelvis, J.waist) + d(J.waist, J.chest) + d(J.chest, J.shoulderC), B.spine, 1e-9, m + ' spine'); for (const k in J.frames) { const f = J.frames[k]; near(R.dot(f.ax, f.bk), 0, 1e-9, m + ' frame square'); near(R.len(R.cross(f.ax, f.bk)), 1, 1e-9, m + ' frame unit'); near(d(R.cross(f.ax, f.bk), f.lt), 0, 1e-9, m + ' frame handed'); } };
// the left side of a pose is the mirror image of the right side of the mirrored description
const mirrored = (a, b, m) => { for (const [p, q] of [['hip', 'hip'], ['knee', 'knee'], ['ankle', 'ankle'], ['shoulder', 'shoulder'], ['elbow', 'elbow'], ['wrist', 'wrist'], ['heel', 'heel'], ['toe', 'toe']]) for (const [S, O] of [['L', 'R'], ['R', 'L']]) { const x = a[p + S], y = b[q + O]; near(d(x, [y[0], y[1], -y[2]]), 0, 1e-9, m + ' ' + p + S + ' mirrors'); }
  for (const [S, O] of [['L', 'R'], ['R', 'L']]) a['hand' + S].fingers.forEach((F, i) => F.pts.forEach((q, j) => { const y = b['hand' + O].fingers[i].pts[j]; near(d(q, [y[0], y[1], -y[2]]), 0, 1e-9, m + ' finger mirrors'); })); };
// the true surface over the mat: the least distance from the plane of the mat to the body, over a patch
const overMat = (P, x0, x1, z0, z1, st) => { let m = 9; for (let x = x0; x <= x1 + 1e-9; x += st) for (let z = z0; z <= z1 + 1e-9; z += st) m = Math.min(m, R.dist(P, [x, 0, z])); return m; };

// the general rig away from the films: a standing figure and a kneeling one, built from angles alone
{ const up = R.frame(90, 0, 0), arm = { flex: 0, out: 8, elbow: 10 };
  const stand = R.build({ root: { at: [0, 1, 0], f: up }, spine: { lumbar: 2, thoracic: 4, neck: -3 }, arm: { L: arm, R: arm }, leg: { L: { flex: 0, knee: 0 }, R: { flex: 0, knee: 0 } } });
  bones(stand, 'standing'); limits(stand, 'standing');
  ok(stand.head[1] > stand.shoulderC[1] && stand.shoulderC[1] > stand.pelvis[1] && stand.pelvis[1] > stand.kneeL[1] && stand.kneeL[1] > stand.ankleL[1], 'standing: head over shoulders over hips over knees over ankles');
  ok(stand.wristL[1] < stand.shoulderL[1] - 0.4 && stand.wristL[2] > stand.shoulderL[2], 'standing: the arm hangs a little out from the side'); ok(stand.toeL[0] > stand.heelL[0] + 0.1 && Math.abs(stand.toeL[1] - stand.heelL[1]) < 0.02, 'standing: the foot is flat and points to the front of the body');
  near(stand.footL.n[1], -1, 1e-9, 'standing: the sole faces the floor'); mirrored(stand, stand, 'standing');
  const sole = Math.min(...R.prims(stand).slice(-14).map(q => Math.min(q[1] - q[6], q[4] - q[7])));
  near(1 - sole, R.B.thigh + R.B.shin + 0.105, 0.004, 'standing: the hips are a leg and a shoe above the soles');
  const kneel = R.build({ root: { at: [0, 0.5, 0], f: up }, spine: {}, arm: { L: { flex: 90, elbow: 0 }, R: { flex: 0 } }, leg: { L: { flex: 0, knee: 90 }, R: { flex: 90, knee: 90 } } });
  bones(kneel, 'kneeling'); limits(kneel, 'kneeling');
  near(kneel.kneeL[1], 0.5 - R.B.thigh, 1e-9, 'kneeling: the knee is under the hip'); near(kneel.ankleL[1], kneel.kneeL[1], 1e-9, 'kneeling: the shin lies level'); ok(kneel.ankleL[0] < kneel.kneeL[0] - 0.4, 'kneeling: the shin runs back');
  ok(kneel.kneeR[0] > kneel.hipR[0] + 0.4 && Math.abs(kneel.kneeR[1] - kneel.hipR[1]) < 1e-9 && kneel.ankleR[1] < kneel.kneeR[1] - 0.4, 'half kneeling: the front thigh is level, its shin upright');
  ok(kneel.wristL[0] > kneel.shoulderL[0] + 0.5 && Math.abs(kneel.wristL[1] - kneel.shoulderL[1]) < 1e-9, 'an arm lifted to the front points to the front');
  // mirroring by side: swapping the two sides of a description gives the mirror image
  const flip = R.build({ root: { at: [0, 0.5, 0], f: up }, spine: {}, arm: { R: { flex: 90, elbow: 0 }, L: { flex: 0 } }, leg: { R: { flex: 0, knee: 90 }, L: { flex: 90, knee: 90 } } }); mirrored(kneel, flip, 'swapped sides');
  // a twisted and bent spine keeps its lengths; a planted limb with a pole bends to the pole
  const twd = (armL, legL) => ({ root: { at: [0, 1, 0], f: R.frame(90, 30, 0) }, spine: { lumbar: [20, 10, 15], thoracic: [10, -5, 20], neck: [10, 0, 30], head: 5 }, arm: { L: armL, R: { flex: 120, out: 30, elbow: 90, spin: 40 } }, leg: { L: legL, R: { flex: 30, out: 20, knee: 45 } } });
  const tw0 = R.build(twd({}, {})), wr = R.add(tw0.shoulderL, [0.25, -0.3, 0.1]), an = R.add(tw0.hipL, [0.2, -0.6, 0.05]), tw = R.build(twd({ wrist: wr, pole: [0, -1, 0] }, { ankle: an, pole: [1, 0, 0] }));
  bones(tw, 'twisted'); limits(tw, 'twisted'); near(d(tw.wristL, wr), 0, 1e-12, 'a planted wrist is where it was put'); near(d(tw.ankleL, an), 0, 1e-12, 'a planted ankle is where it was put');
  ok(tw.elbowL[1] < (tw.shoulderL[1] + tw.wristL[1]) / 2 - 0.02, 'the elbow bends to its pole'); ok(tw.kneeL[0] > (tw.hipL[0] + tw.ankleL[0]) / 2 + 0.02, 'the knee bends to its pole');
  // out of reach: the limb stretches toward the target and keeps its bone lengths; the test of each film is what catches a target that is not met
  const far = R.build(twd({ wrist: R.add(tw0.shoulderL, [2, 0, 0]), pole: [0, -1, 0] }, {})); near(d(far.shoulderL, far.elbowL), R.B.upper, 1e-9, 'out of reach: the upper arm keeps its length');
  const A = R.angles(tw); near(A.kneeR, 45, 1e-6, 'a free knee is at the angle asked for'); near(A.elbowR, 90, 1e-6, 'a free elbow is at the angle asked for'); near(A.hipOutR, 20, 1e-6, 'a free thigh is spread as asked');
  // a limit that is broken is reported, not corrected
  const bad = R.angles(R.build({ root: { at: [0, 1, 0], f: up }, spine: { lumbar: 80 }, arm: { L: {}, R: {} }, leg: { L: { knee: 170 }, R: {} } })); ok(bad.lumbar > R.LIMITS.lumbar[1] && bad.kneeL > R.LIMITS.knee[1], 'angles past the limits are measured as they are'); }

/* The films of the programme after a birth (the female figure) have rules of their own: small and slow ranges, calm captions, and no camera that looks from the feet. */
const womanFilm = (id, ex) => {
  const F = Math.round(ex.shots[ex.shots.length - 1].to * 30), film = F / 30, T = ex.hold ? ex.breath : ex.tempo.reduce((a, b) => a + b, 0), J0 = R.pose(ex, 0), M = ex.muscles, W = k => R.REGIONS.indexOf(k) + 1; let was = null, low = 9, rise = 0, top = 0, boxGap = 9; const legs = {};
  near(rest(ex.shots[ex.shots.length - 1].to, ex.alternate ? 2 * T : T), 0, 1e-9, id + ' whole repetitions, both sides of an alternating film');
  for (let i = 0; i <= F; i++) { const t = i / 30, J = R.pose(ex, t), P = R.prims(J), m = id + ' at ' + t.toFixed(2); bones(J, m); const A = limits(J, m);
    for (const q of P) { ok(q.every(Number.isFinite), m + ' finite'); if (q[9] >= 0) low = Math.min(low, q[1] - q[6], q[4] - q[7]); } ok(low > -0.0008, m + ' nothing sinks into the mat: ' + low);
    if (was) for (const n of ['ankleL', 'ankleR', 'kneeL', 'kneeR', 'wristL', 'wristR', 'pelvis', 'head']) ok(d(J[n], was[n]) < 0.045, m + ' nothing moves fast: ' + n); was = J;
    const g = R.glow(ex, t), lit = M.main.concat(M.also).filter(k => (M.unlit || []).indexOf(k) < 0).map(W); ok(g.every((w, r) => w === 0 || lit.indexOf(r) >= 0), m + ' only what the caption names is lit');
    rise = Math.max(rise, J.pelvis[1] - J0.pelvis[1]);
    if (ex.kind === 'bridge') { near(J.hipL[1], J.hipR[1], 1e-9, m + ' hips level'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, m + ' shoulders stay'); if (J.k > 1 - 1e-6 && ex.part == null) ok(Math.abs(A[ex.single === 'L' ? 'hipR' : 'hipL']) < 1.5, m + ' trunk and thigh in one line at the top'); }
    if (ex.alternate && J.k > 1 - 1e-6) legs[J.spec.moving] = 1;
    if (ex.footUp && J.k > 1 - 1e-6) { const S = J.spec.moving; near(J['knee' + S][0], J['hip' + S][0], 0.03, m + ' the knee is over the hip'); near(A['knee' + S], 90, 4, m + ' the knee is bent at a right angle'); near(d(J.pelvis, J0.pelvis), 0, 1e-6, m + ' the pelvis does not rock'); }
    if (ex.lunge && J.k > 1 - 1e-6) { const S = ex.lunge === 'L' ? 'R' : 'L'; ok(J['knee' + S][1] > 0.07 && J['knee' + S][1] < (ex.rail ? 0.34 : 0.13), m + ' the back knee stays over the floor: ' + J['knee' + S][1]); }
    if (ex.rail) near(d(J.wristR, J0.wristR), 0, 1e-6, m + ' the hand stays on the back of the chair');
    if (ex.deadBug) { near(d(J.pelvis, J0.pelvis), 0, 1e-6, m + ' the lower back stays down'); if (J.k > 1 - 1e-6) { const S = J.spec.moving, o = S === 'L' ? 'R' : 'L'; ok(J['heel' + S][1] > 0.06 && J['heel' + S][1] < 0.24, m + ' the straight leg is low over the mat: ' + J['heel' + S][1]); ok(J['wrist' + o][0] > J.head[0], m + ' the opposite arm is over the head'); } }
    if (ex.sideRaise) { near(d(J.pelvis, J0.pelvis), 0, 1e-6, m + ' the hip does not roll back'); if (J.k > 1 - 1e-6) { const S = ex.sideRaise; ok(J['ankle' + S][1] > J['hip' + S][1] - 0.02 && J['ankle' + S][1] < J['hip' + S][1] + 0.14, m + ' the leg stops at the height of the hip: ' + (J['ankle' + S][1] - J['hip' + S][1])); } }
    if (ex.boxes) { const body = P.slice(0, P.groups[2].to).filter(q => q[9] >= 0), gap = (q, b) => { let g = 9; for (let j = 0; j <= 4; j++) { const c = R.mix(q.slice(0, 3), q.slice(3, 6), j / 4), e = [0, 1, 2].map(n => Math.abs(c[n] - b.c[n]) - b.h[n]), o = Math.hypot(...e.map(x => Math.max(x, 0))) + Math.min(Math.max(...e), 0); g = Math.min(g, o - (q[6] + (q[7] - q[6]) * j / 4)); } return g; };
      const near1 = Math.min(...(ex.wallPush ? body.slice(0, P.groups[0].to) : body).map(q => Math.min(...ex.boxes.map(b => gap(q, b))))); ok(near1 > -0.006, m + ' nothing goes into the chair or the wall: ' + near1); boxGap = Math.min(boxGap, near1); }
    if (ex.standing) for (const S of ex.lunge ? [ex.lunge] : ['L', 'R']) { near(d(J['ankle' + S], J0['ankle' + S]), 0, 1e-6, m + ' the feet stay'); near(d(J['toe' + S], J0['toe' + S]), 0, 1e-6, m + ' the toes stay'); }
    if (ex.wallPush) { ok(angle(J.shoulderC, J.pelvis, R.mul(R.add(J.ankleL, J.ankleR), 0.5)) > 176, m + ' one line from the ankles to the shoulders'); ok(A.kneeL < 9, m + ' the knees are straight'); near(d(J.wristL, J0.wristL), 0, 1e-6, m + ' the hands stay on the wall'); }
    if (ex.root && ex.root.at && !Array.isArray(ex.root.at[0]) && (ex.alternate || /^w_ptak/.test(id))) near(d(J.pelvis, J0.pelvis), 0, 1e-6, m + ' the back does not move');
    if (J.k > 1 - 1e-6) top++; }
  ok(ex.hold || top > 0, id + ' reaches its second pose'); if (ex.chairSquat) ok(boxGap < 0.006, id + ' the seat of the chair is touched: ' + boxGap); if (ex.alternate) ok(legs.L && legs.R, id + ' both legs in turn'); if (ex.kind === 'bridge') ok(ex.part != null ? rise > 0.03 && rise < 0.1 : rise > 0.18, id + ' the height of the lift: ' + rise);
  { const a = R.prims(J0), b = R.prims(R.pose(ex, ex.shots[ex.shots.length - 1].to)); let worst = 0; a.forEach((q, i) => q.forEach((x, j) => { worst = Math.max(worst, Math.abs(x - b[i][j])); })); near(worst, 0, 1e-9, id + ' the last frame meets the first'); }
  const app = require('../../miesnie.js').of(M.key, M.level); ok(JSON.stringify(app.main) === JSON.stringify(M.main) && JSON.stringify(app.also) === JSON.stringify(M.also), id + ' the film lights what the app names for ' + M.key);
  near(ex.shots.filter(s => s.muscles).length, 1, 0, id + ' one shot carries the muscle caption');
  const up = Math.abs(J0.frames.chest.ax[1]) > 0.6;
  ex.shots.forEach((s, i) => { const c = s.text || s.title; ok(c && c.length <= 38 && !/[:\u2013\u2014-]/.test(c), id + ' one short line: ' + c); ok(s.to - s.from > 2.999 && (i ? s.from === ex.shots[i - 1].to : s.from === 0), id + ' long enough to read, and no gap: ' + c);
    for (let t = s.from + 0.05; t < s.to; t += 0.25) { const J = R.pose(ex, t), cam = R.camera(ex, t);
      /* lying down: never from the foot end, the direction to the camera stays well away from the direction to the feet */
      if (!up) { const feet = R.sub(J0.pelvis, J0.chest), eye = R.sub(cam.eye, J0.pelvis), fl = q => R.norm([q[0], 0, q[2]]); ok(R.dot(fl(feet), fl(eye)) < 0.5, id + ' no camera from the feet in "' + c + '"'); }
      /* with the knot of hair, which stands above the head */
      const top = Math.min(...[...R.prims(J)].filter(q => q.length > 7).map(q => { const a = R.project(cam, [q[3], q[4], q[5]], 2); return a[1] - q[7] / (a[2] * Math.tan(cam.fov * Math.PI / 360) * 2); })); ok(top > 0.02, id + ' room above the figure in "' + c + '": ' + top.toFixed(3));
      for (const n of ['head', 'heelL', 'toeL', 'heelR', 'toeR', 'kneeL', 'kneeR', 'wristL', 'wristR']) { const q = R.project(cam, J[n], 2); ok(q[0] > 0.01 && q[0] < 0.99 && q[1] > 0.015, id + ' the whole figure is in the picture in "' + c + '": ' + n + ' ' + q.slice(0, 2).map(x => x.toFixed(2))); } } });
  console.log(id, 'woman', film.toFixed(1) + ' s', 'lowest', low.toFixed(4), 'rise', rise.toFixed(3), ex.boxes ? 'nearest to the chair or wall ' + boxGap.toFixed(3) : '');
};

/* The edge of the picture never goes through the head: it is all in the picture, or the shot is a close-up of something else and all of it is outside.
   The shots named here were finished or approved before the rule; a new one is not added to them. */
const HEADCUT = { k_kopniecie: [4], k_rock: [2], k_kon: [3], pompki_guma: [3], k_9090_rece: [1, 3], s_zginacz: [1, 3], k_wykrok: [1, 2], k_9090: [2], 'pompki_kolana-t18-04-18-05': [3],
  s_przedramie: [2], s_sklon: [1, 2], r_walek: [2], k_kopenhaga: [3], k_kopenhaga_stopa: [3], r_nogabok: [3], 'r_nogabok-t15-20-15-03': [3] };
const headInFrame = (id, ex) => ex.shots.forEach((s, i) => {
  let cut = null;
  for (let t = s.from + 0.05; t < s.to; t += 0.2) {
    const J = R.pose(ex, t), cam = R.camera(ex, t), tn = Math.tan(cam.fov * Math.PI / 360) * 2, near = p => R.len(R.sub(p, J.head)) < 0.13;
    const head = [...R.prims(J)].filter(q => q.length > 7 && q[9] >= 0 && q[6] > 0.05 && near(q.slice(0, 3)) && near(q.slice(3, 6))); ok(head.length, id + ' has a head');
    const b = head.flatMap(q => [[q.slice(0, 3), q[6]], [q.slice(3, 6), q[7]]]).map(([p, r]) => { const a = R.project(cam, p, 2), k = r / (a[2] * tn); return a[2] < 0.05 ? null : [a[0] - k / 2, a[0] + k / 2, a[1] - k, a[1] + k]; }); if (b.includes(null)) continue;
    const l = Math.min(...b.map(q => q[0])), r = Math.max(...b.map(q => q[1])), u = Math.min(...b.map(q => q[2])), d = Math.max(...b.map(q => q[3]));
    if (d > 0 && u < 1 && r > 0 && l < 1 && (u < 0 || l < 0 || r > 1)) cut = t;
  }
  const known = (HEADCUT[id] || []).includes(i + 1); ok(known ? cut !== null : cut === null, id + ' shot ' + (i + 1) + (known ? ' is in the list of cut heads without need' : ' the edge of the picture goes through the head at ' + cut));
});

for (const id of Object.keys(R.EXERCISES)) {
  CUR = R.EXERCISES[id]; if (id === 'w_stoi') continue;   /* a pose for looking at the figure, not a film */
  if (CUR.woman) { womanFilm(id, CUR); continue; }
  headInFrame(id, CUR);
  /* fam: the exercise the level belongs to (a second film of a key adds its tempo after a hyphen); knees: the body turns about knees that rest on the mat;
     sided: one limb at a time leaves the mat, a different side in every repetition */
  /* a film of another programme that shows the same movement at another pace is checked as that movement */
  const SAME = { r_ptak: 'birddog' };
  const fam = SAME[id.split('-')[0]] || id.split('-')[0], knees = R.EXERCISES[id].kind === 'kneeline', sided = ['legline', 'taps'].includes(R.EXERCISES[id].kind), push = fam === 'pompki' || fam === 'pompki_kolana', plankish = /^plank/.test(fam), tri = /^triceps/.test(fam);
  CUR = R.EXERCISES[id];
  /* a taught film shows parts of the movement first and the whole repetition in its last shot: the rules below are for that last shot, the whole film is checked after them */
  const whole = R.EXERCISES[id], lastShot = whole.shots[whole.shots.length - 1];
  const ex = !whole.guided ? whole : Object.assign({}, whole, { guided: false, shots: [Object.assign({}, lastShot, { from: 0, to: lastShot.to - lastShot.from - (lastShot.stay || 0) })] }), B = R.B, lying = ex.kind === 'deadbug', film = ex.shots[ex.shots.length - 1].to, T = ex.hold ? ex.breath : ex.tempo.reduce((a, b) => a + b, 0), J0 = R.pose(ex, 0);
  let lumbarMin = 9, lumbarMax = -9, bodyMin = 9, bandWas = null;
  const keySide = {}; let kickMid = 0, keyTop = 0, supTop = 0, supLow = 9, bridgeTop = 0, bridgeRise = 0, sideMove = 0, crunchTop = 0, minChest = 9, maxChest = 0, minHead = 9, maxElbowDrift = 0, liftTop = 0, tapClear = 9, tapReach = 9;
  for (let i = 0; i <= 300; i++) {
    const t = (lying || sided || ex.alternate ? film : T) * i / 300, J = R.pose(ex, t), P = R.prims(J), trunk = P.slice(0, P.groups[0].to).filter(q => q[9] >= 0);   /* without the muscle heads, which have no surface of their own */
    bones(J, id + ' at ' + t); const A = limits(J, id + ' at ' + t);
    for (const q of P) ok(q.every(Number.isFinite) && (q[9] < 0 || Math.min(q[1] - q[6], q[4] - q[7]) > -0.0005), id + ' nothing sinks into the mat at ' + t);
    if (ex.band) {
      /* the rubber band, the same rules in every film: a flat ribbon that bends only where it touches something, lies on the skin and not in it, and is held at both ends */
      const rb = P.ribbon, whole = P.slice(0, P.groups[4].to), n = rb.length, tt = R.RIB.ht, inHand = q => q.on === 'tail' || q.on.startsWith('hand'), spec = R.bandOf(ex.band), loops = R.BAND.kind !== 'strip', run = spec.run || [];
      ok(n > 20 && n <= (loops ? 352 : 210) && rb.every(q => q.p.concat(q.n, q.hw).every(Number.isFinite)), id + ' a ribbon: ' + n);
      rb.forEach((q, i) => {
        near(R.len(q.n), 1, 1e-6, id + ' ribbon side'); ok(q.hw > 0.0085 && q.hw < 0.0201 && (inHand(q) || q.on === 'fist' || q.hw > 0.0125), id + ' ribbon width'); ok(q.p[1] > tt - 1e-9, id + ' ribbon above the mat: ' + q.p[1]);
        const c = R.dist(whole, q.p) - tt; ok(c > (loops && /fist|hand/.test(q.on) ? -0.0065 : -0.005), id + ' ribbon not in the body: ' + c + ' at ' + i + q.on); if (q.on === 'body') { const sd = R.cross(R.norm(R.sub(rb[i + 1].p, rb[i - 1].p)), q.n), cc = Math.min(c, ...[-1, 1].map(e => R.dist(whole, R.add(q.p, R.mul(sd, e * q.hw))))); ok(cc < 0.005, id + ' ribbon on the skin: ' + cc); }
        if (i && !inHand(q) && !inHand(rb[i - 1])) { const a = rb[i - 1], m = R.mix(a.p, q.p, 0.5), nn = R.norm(R.mix(a.n, q.n, 0.5)), sd = R.cross(R.norm(R.sub(q.p, a.p)), nn); for (const e of [-1, 0, 1]) { const x = R.dist(whole, R.add(m, R.mul(sd, e * q.hw))) - (e ? 0 : tt); ok(x > (loops && /fist/.test(q.on + a.on) ? -0.012 : q.p[1] < 0.004 ? -0.005 : -0.0035), id + ' ribbon edge not in the body: ' + x + ' at ' + i + q.on); } }
        if (i && !inHand(q) && !inHand(rb[i - 1]) && !/foot/.test(q.on + rb[i - 1].on) && R.len(R.sub(q.p, rb[i - 1].p)) > 0.004) ok(R.dot(q.n, rb[i - 1].n) > (loops ? 0.55 : 0.7), id + ' ribbon twists slowly, no fold: ' + R.dot(q.n, rb[i - 1].n) + ' at ' + i);
        if (i && i < n - 1 && !q.on) { const u = R.norm(R.sub(q.p, rb[i - 1].p)), w = R.norm(R.sub(rb[i + 1].p, q.p)); ok(R.dot(u, w) > 1 - 1e-6, id + ' ribbon straight in the air at ' + i); }
      });
      ok(rb.span >= spec.rest - 1e-3, id + ' never shorter than at rest: ' + rb.span); ok(rb.span < spec.rest * (ex.apart ? 5.4 : 2.2), id + ' not stretched beyond what rubber takes: ' + rb.span / spec.rest);
      /* nowhere on the body a corner: from one piece to the next it turns by a small angle */
      if (loops) for (let i = 2; i < n; i++) { const a = rb[i - 2], b = rb[i - 1], c = rb[i]; if (/hand|tail|fist/.test(a.on + b.on + c.on) || d(a.p, b.p) < 0.003 || d(b.p, c.p) < 0.003) continue; const q = deg(Math.acos(Math.min(1, R.dot(R.norm(R.sub(b.p, a.p)), R.norm(R.sub(c.p, b.p)))))); ok(q < (/foot/.test(a.on + b.on + c.on) ? 46 : ex.bandBack ? 22 : 18), id + ' ribbon without a corner: ' + q + ' at ' + i + b.on); }
      /* each end goes round a hand: across the palm and over its back, inside a closed fist or between the palm and the floor */
      /* a band is a closed loop: either the whole of it is one closed line, or its two strands lie together and its rounded ends stand out of the fists */
      if (loops) {
        if (spec.ends) for (const e of [rb.filter((q, i) => q.on === 'tail' && i < n / 2), rb.filter((q, i) => q.on === 'tail' && i > n / 2)]) { ok(e.length > 15, id + ' the rounded end of the loop outside the fist'); ok(d(e[0].p, e[e.length - 1].p) < 0.03 && Math.max(...e.map(q => d(q.p, e[0].p))) > 0.055, id + ' that end is a closed loop, not a cut strip'); e.forEach(q => ok(R.dist(whole, q.p) > -0.006, id + ' the end clear of the body: ' + R.dist(whole, q.p))); }
        else ok(d(rb[0].p, rb[n - 1].p) < 1e-9 && !rb.some(q => q.on === 'tail'), id + ' one closed loop');
        for (const Sd of ex.miniBand ? [] : ['L', 'R']) { const H = J['hand' + Sd], w = rb.filter(q => q.on === 'hand' + Sd), loc = w.map(q => { const v = R.sub(q.p, H.wrist); return [R.dot(v, H.fwd), R.dot(v, H.out), R.dot(v, H.palm)]; }); ok(w.length >= 2, id + ' held by the hand ' + Sd);
          if (!H.fist) { ok(w.filter(q => q.p[1] < 0.003).length >= 8 && loc.some(x => x[1] < 0.02), id + ' the loop end lies under the palm'); continue; }
          if (!spec.joined) { ok(loc.every(x => x[0] > 0.06 && x[0] < 0.115 && Math.abs(x[1]) < 0.06 && x[2] > 0.035 && x[2] < 0.06), id + ' through the hollow of the fist'); ok(loc.some(x => x[1] > 0.02) && loc.some(x => x[1] < -0.02), id + ' in on one side of the fist and out on the other'); }
          for (const Fg of H.fingers) ok(R.dot(R.sub(Fg.pts[3], Fg.pts[0]), H.fwd) < 0, id + ' the fingers are closed'); }
      }
      if (!loops && !spec.loop) { ok(d(rb[0].p, rb[n - 1].p) > 0.2 && rb[0].on === 'tail' && rb[n - 1].on === 'tail', id + ' a strip with two free ends'); ok(!spec.joined && !spec.cycle && !spec.ends, id + ' not a loop'); }
      if (spec.loop) ok(d(rb[0].p, rb[n - 1].p) < 1e-9, id + ' the short loop is closed');
      if (!loops) run.forEach((r, k) => { if (!r.hand) return; const H = J['hand' + r.hand], w = rb.filter(q => q.on === 'hand' + r.hand), rel = w.map(q => R.dot(R.sub(q.p, H.wrist), H.palm)), planted = !H.fist; if (spec.joined) ok(w.length > 6 && !rb.some(q => q.on === 'tail') && R.len(R.sub(rb[0].p, rb[n - 1].p)) < 1e-9, id + ' a closed loop runs through both fists'); else ok(w.length > 12 && (k ? rb[n - 1] : rb[0]).on === 'tail', id + ' the end goes round the hand and hangs out');
        ok(Math.max(...rel) > 0.026 && (spec.joined || Math.min(...rel) < 0.01), id + ' round the palm and the back of the hand'); w.forEach(q => { const f = R.dot(R.sub(q.p, H.wrist), H.fwd); ok(f > 0.04 && f < 0.085, id + ' round the middle of the hand: ' + f); });
        if (planted) { ok(w.filter(q => q.p[1] < 0.003).length >= 3, id + ' pressed to the floor by the palm'); return; }
        for (const Fg of H.fingers) { const u = R.norm(R.sub(Fg.pts[3], Fg.pts[2])); ok(R.dot(R.sub(Fg.pts[3], Fg.pts[0]), H.fwd) < 0 && R.len(R.sub(Fg.pts[3], Fg.pts[0])) < 0.06, id + ' the fingers are closed'); ok(R.dot(u, H.fwd) < 0, id + ' finger tips turned back'); }
        ok(Math.min(...[1, 2].map(j => R.len(R.sub(H.thumb.pts[3], R.mix(H.fingers[j - 1].pts[1], H.fingers[j - 1].pts[2], 0.5))))) < 0.035, id + ' the thumb lies over the fingers'); });
      run.forEach(r => { if (!r.foot) return; const F = J['foot' + r.foot], w = rb.filter(q => q.on === 'foot' + r.foot), sole = w.filter(q => Math.abs(R.dot(q.n, F.n)) > 0.97), al = w.map(q => R.dot(R.sub(q.p, J['heel' + r.foot]), F.e1) / R.len(R.sub(J['toe' + r.foot], J['heel' + r.foot]))); ok(sole.length > 0 && al.every(x => x > 0.3 && x < 0.75), id + ' under the middle of the sole: ' + al); ok(w.some(q => Math.abs(R.dot(q.n, F.n)) < 0.75), id + ' round the edge of the shoe'); });
      if (ex.bandBack) { const mid = rb.filter(q => Math.abs(q.p[2]) < 0.15 && !inHand(q)); ok(mid.length > 4 && (loops ? rb.filter(q => Math.abs(q.p[2]) < 0.24 && q.on === 'body') : mid.filter(q => q.on === 'body')).length >= 4, id + ' ribbon lies on the back'); mid.forEach(q => { const al = R.dot(R.sub(J.shoulderC, q.p), J.axis); ok(al > -0.02 && al < 0.19 && Math.abs(R.dot(q.n, J.back)) > 0.6, id + ' flat across the shoulder blades: ' + al); });
        if (loops) { const cross = []; for (let i = 1; i < n; i++) if (rb[i - 1].p[2] * rb[i].p[2] <= 0 && !inHand(rb[i])) cross.push(R.dot(R.sub(J.shoulderC, rb[i].p), J.axis)); ok(cross.length === 2 && Math.abs(cross[0] - cross[1]) > 0.05 && Math.abs(cross[0] - cross[1]) < 0.16, id + ' two strands over the back, a few centimetres apart: ' + cross); }
        else { let c = 0; for (let i = 1; i < n; i++) if (rb[i - 1].p[2] * rb[i].p[2] <= 0) c++; ok(c === 1, id + ' one layer over the back: ' + c); }
        if (!loops) for (const S of ['L', 'R']) { const H = J['hand' + S], s = S === 'L' ? 1 : -1, w = rb.filter(q => q.on === 'hand' + S), under = w.filter(q => q.p[1] < 0.003), tail = rb.filter(q => q.on === 'tail' && q.p[2] * s > 0), loc = under.map(q => R.sub(q.p, H.wrist)).map(x => [R.dot(x, H.fwd), R.dot(x, H.out)]);
          ok(under.length >= 8 && loc.some(x => x[0] > 0.02 && x[0] < 0.07 && Math.abs(x[1]) < 0.03), id + ' the end lies under the palm ' + S); ok(tail.length >= 5 && tail.every(q => q.p[1] < 0.003), id + ' and comes out flat beside the hand');
          /* one strand under each armpit: level with the shoulder joint and below it, it runs between the arm and the trunk, never outside the arm */
          const side = rb.filter(q => q.p[2] * s > 0.05 && !inHand(q)), sh = J['shoulder' + S], el = J['elbow' + S]; ok(side.length > 6, id + ' the side span'); side.forEach(q => { const u = (q.p[1] - sh[1]) / (el[1] - sh[1] || 1e-9); if (u > 0.15 && u < 0.85) { const a = R.mix(sh, el, u); ok((a[2] - q.p[2]) * s > 0 || R.dot(R.sub(q.p, a), J.axis) < -0.03, id + ' under the armpit, not over the arm ' + S); } }); }
        if (loops) for (const S of ['L', 'R']) { const ua = R.sub(J['elbow' + S], J['shoulder' + S]), on = rb.filter(q => q.on === 'body' && R.dot(R.sub(q.p, J['shoulder' + S]), ua) / R.dot(ua, ua) > 0.1 && Math.abs(q.p[2]) > 0.19); ok(on.length > 0, id + ' ribbon on the upper arm ' + S); } }
      /* it moves with the body and never jumps from one place to another */
      { const at = [0]; for (let k = 1; k < n; k++) at.push(at[k - 1] + R.len(R.sub(rb[k].p, rb[k - 1].p))); const q40 = []; for (let m = 0, k = 1; m <= 40; m++) { const L = at[n - 1] * m / 40; while (k < n - 1 && at[k] < L) k++; q40.push(R.mix(rb[k - 1].p, rb[k].p, (L - at[k - 1]) / (at[k] - at[k - 1]))); }
        if (bandWas) { const jump = Math.max(...q40.map((q, k) => R.len(R.sub(q, bandWas[k])))); ok(jump < 0.045, id + ' ribbon moves smoothly: ' + jump + ' at ' + t); } bandWas = q40; }
    }
    for (const Sd of ['L', 'R']) { const H = J['hand' + Sd]; if (!H.grip) continue;
      /* a hand round a handle or a bar: every finger lies on it and ends on the far side, none goes through it, the thumb closes the ring over the fingers */
      const G = R.GRIP, c = R.add(H.wrist, R.add(R.mul(H.fwd, G.f), R.mul(H.palm, R.HAND.wristY + G.n))), off = p => { const v = R.sub(p, c), a = R.dot(v, H.out); return R.len(R.sub(v, R.mul(H.out, a))); };
      const bone = (a, b) => Math.min(...[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(u => off(R.mix(a, b, u))));
      for (const Fg of H.fingers) { const gaps = [0, 1, 2].map(i => bone(Fg.pts[i], Fg.pts[i + 1]) - G.r - Fg.r * (1 - 0.06 * i)); ok(gaps.every(g => g > -0.001), id + ' no finger through the handle: ' + gaps); ok(gaps.filter(g => g < 0.0025).length >= 2, id + ' the finger lies on the handle: ' + gaps); const tip = R.sub(Fg.pts[3], c); ok(R.dot(tip, H.palm) > 0.008 && R.dot(R.sub(Fg.pts[3], Fg.pts[1]), H.fwd) < -0.012, id + ' the fingertip closes round the handle'); }
      const T = H.thumb; for (let i = 0; i < 3; i++) ok(bone(T.pts[i], T.pts[i + 1]) - G.r - T.r * 0.85 > -0.001 || i === 0 && off(T.pts[1]) - G.r - T.r * 0.85 > -0.001, id + ' the thumb not through the handle'); ok(R.dot(R.sub(T.pts[3], c), H.palm) > G.r + 0.02, id + ' the thumb comes round the other side'); ok(Math.min(...H.fingers.slice(0, 2).map(Fg => d(T.pts[3], R.mix(Fg.pts[1], Fg.pts[2], 0.5)))) < 0.04, id + ' the thumb lies over the fingers'); }
    if (lying) {
      // the back lies on the mat and stays there: pelvis, spine and head do not move; the lower back touches in every frame; nothing goes through the mat
      for (const k of ['pelvis', 'waist', 'chest', 'shoulderC', 'head']) near(d(J[k], J0[k]), 0, 1e-12, id + ' ' + k + ' stays put');
      const lum = overMat(P, J.pelvis[0] + 0.04, J.waist[0] + 0.1, -0.1, 0.1, 0.02); lumbarMin = Math.min(lumbarMin, lum); lumbarMax = Math.max(lumbarMax, lum);
      if (i % 10 === 0) bodyMin = Math.min(bodyMin, overMat(P, -0.4, 1.8, -0.4, 0.4, 0.02));
      // the knee stays bent at a right angle, the arms stay almost straight, the still side stays still
      const first0 = t % (2 * T) < T - 1e-9;
      for (const S of ['L', 'R']) { near(A['knee' + S], (S === 'L') === first0 ? ex.knee[0] + (ex.knee[1] - ex.knee[0]) * J.k : ex.knee[0], 1e-4, id + ' knee is where the level says'); near(A['elbow' + S], ex.armElbow, 1e-6, id + ' arm stays long'); ok(J['wrist' + S][1] > 0.12, id + ' the hand does not rest on the mat: ' + J['wrist' + S][1]); }
      const first = t % (2 * T) < T - 1e-9;
      near(A[first ? 'shoulderL' : 'shoulderR'], ex.arm[0], 1e-6, id + ' the other arm stays up'); near(A[first ? 'hipR' : 'hipL'], ex.leg[0], 1e-6, id + ' the other knee stays over the hip');
      // opposite arm and leg move together
      const ka = (A[first ? 'shoulderR' : 'shoulderL'] - ex.arm[0]) / (ex.arm[1] - ex.arm[0]), kl = (A[first ? 'hipL' : 'hipR'] - ex.leg[0]) / (ex.leg[1] - ex.leg[0]);
      if (ex.armsStill) near(A[first ? 'shoulderR' : 'shoulderL'], ex.arm[0], 1e-6, id + ' both arms stay up: only the legs work'); else near(ka, J.k, 1e-6, id + ' the arm follows the tempo'); near(kl, J.k, 1e-6, id + ' the opposite leg follows the tempo');
      // the second repetition is the mirror image of the first
      if (t < T) mirrored(J, R.pose(ex, t + T), id + ' sides swap');
      continue;
    }
    if (ex.kind === 'crunch') {
      // the crunch: pelvis and legs do not move, shins level, the lower back stays on the mat; only the upper back comes up; the hands hold the head and travel with it
      near(d(J.pelvis, J0.pelvis), 0, 1e-12, id + ' pelvis stays put'); near(d(J.waist, J0.waist), 0, 1e-12, id + ' waist stays put');
      const lum = overMat(P, J.pelvis[0] + 0.04, J.waist[0] + 0.08, -0.1, 0.1, 0.02); ok(lum > -0.0005 && lum < 0.004, id + ' the lower back lies on the mat: ' + lum);
      near(J.k, R.phase(t % T, ex.tempo), 1e-9, id + ' follows the tempo'); crunchTop = Math.max(crunchTop, J.shoulderC[1] - J0.shoulderC[1]); ok(J.chest[1] - J0.chest[1] < 0.03, id + ' the middle of the back hardly leaves the mat: ' + (J.chest[1] - J0.chest[1]));
      ok(J.head[1] >= J0.head[1] - 1e-9, id + ' the head never drops below where it started');
      for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1, H = J['hand' + S], body = P.slice(0, P.groups[0].to);
        near(A['knee' + S], 90, 1e-6, id + ' knee at a right angle'); near(A['hip' + S], 90, 1e-6, id + ' thigh upright'); near(d(J['ankle' + S], J0['ankle' + S]), 0, 1e-12, id + ' legs still');
        ok(Math.abs(J['ankle' + S][1] - J['knee' + S][1]) < 0.045, id + ' shins level with the floor: ' + (J['ankle' + S][1] - J['knee' + S][1]));
        near(d(J['shoulder' + S], J['elbow' + S]), B.upper, 1e-9, id + ' upper arm length'); near(d(J['elbow' + S], J['wrist' + S]), B.fore, 1e-9, id + ' forearm length');
        if (ex.overhead) {
          // straight arms past the head: one piece with the chest, upper arms beside the ears, the hands over the mat and never on it
          const inChest = Q => { const r = R.sub(Q['wrist' + S], Q['shoulder' + S]), f = Q.frames.chest; return [R.dot(r, f.ax), R.dot(r, f.bk), R.dot(r, f.lt)]; }, a = inChest(J), b = inChest(J0);
          near(d(a, b), 0, 1e-9, id + ' the arm keeps its angle to the trunk'); ok(A['elbow' + S] < 6, id + ' arms straight: ' + A['elbow' + S]); ok(a[0] > 0.99 * Math.hypot(...a), id + ' stretched out past the head: ' + a);
          const ear = Math.abs(R.dot(R.sub(R.mul(R.add(J['shoulder' + S], J['elbow' + S]), 0.5), J.head), J.frames.chest.lt)); ok(ear < 0.2, id + ' upper arm beside the ear: ' + ear);
          const g = S === 'L' ? 1 : 2, lo = Math.min(...P.slice(P.groups[g].from, P.groups[g].to).map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lo > 0.006, id + ' nothing of the arm rests on the mat: ' + lo); if (J.k < 1e-9) ok(lo < 0.035, id + ' the hands hover just over the mat: ' + lo);
          ok(Math.abs(H.fingers[1].pts[H.fingers[1].pts.length - 1][0] - ex.matX) < 1, id + ' the hands are over the mat'); continue;
        }
        near(d(J['wrist' + S], J.head), d(J0['wrist' + S], J0.head), 1e-9, id + ' the hand travels with the head'); ok(A['elbow' + S] < 150, id + ' elbow within its range: ' + A['elbow' + S]);
        ok(Math.abs(J['elbow' + S][2]) > Math.abs(J['shoulder' + S][2]) + 0.12, id + ' elbows out to the sides'); ok(J['elbow' + S][1] > 0.06, id + ' elbows off the mat');
        H.fingers.forEach(F => F.pts.forEach(q => { const g = R.dist(body, q) - F.r; ok(g > -0.004 && g < 0.04, id + ' fingers lie on the head, not in it: ' + g); })); }
      continue;
    }
    if (ex.kind === 'bridge') {
      // the glute bridge: shoulders and feet stay, the hips travel from the mat to the line of trunk and thigh
      const body = P.slice(0, P.groups[0].to), up = ex.single, sup = up === 'L' ? 'R' : up ? 'L' : null;
      near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' shoulders stay'); ok(Math.abs(J.head[1] - J0.head[1]) < 0.02 && Math.abs(J.head[0] - J0.head[0]) < 0.02, id + ' head rests');
      for (const S of ['L', 'R']) { const fixed = S !== up;
        if (!(ex.weight && S === sup)) near(d(J['wrist' + S], J0['wrist' + S]), 0, 1e-9, id + ' hands stay'); near(d(J['shoulder' + S], J['elbow' + S]), B.upper, 1e-9, id + ' upper arm'); near(d(J['elbow' + S], J['wrist' + S]), B.fore, 1e-6, id + ' forearm');
        near(d(J['hip' + S], J['knee' + S]), B.thigh, 1e-6, id + ' thigh'); near(d(J['knee' + S], J['ankle' + S]), B.shin, 1e-6, id + ' shin');
        if (fixed) { near(d(J['ankle' + S], J0['ankle' + S]), 0, 1e-9, id + ' foot stays'); const foot = P.slice(P.groups[S === 'L' ? 3 : 4].from, P.groups[S === 'L' ? 3 : 4].to), low = Math.min(...foot.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(low > -0.0005 && low < 0.004, id + ' foot flat on the mat: ' + low); ok(J['knee' + S][1] > J['hip' + S][1], id + ' knee over the hip line'); }
        else { near(A['knee' + S], 0, 1e-4, id + ' lifted leg straight at the knee'); const ta = R.norm(R.sub(J['knee' + S], J['hip' + S])), tb = R.norm(R.sub(J['knee' + sup], J['hip' + sup])); ok(R.dot(ta, tb) > 0.9999, id + ' thighs parallel'); ok(J['ankle' + S][1] > J['knee' + S][1] - 0.02, id + ' lifted foot stays up'); }
      }
      ok(Math.abs(J.hipL[1] - J.hipR[1]) < 1e-9, id + ' hips level'); const low = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(low > -0.0008, id + ' nothing sinks into the mat: ' + low);
      const seat = R.under(body, J.pelvis[0] - 0.03, 0.06);
      if (J.k < 1e-6) ok(seat < 0.006, id + ' the seat only brushes the mat at the bottom: ' + seat);
      if (J.k > 1 - 1e-6) { const S = sup || 'L'; ok(ex.tuck ? A['hip' + S] < -8 && A['hip' + S] > -ex.tuck - 5 && A.lumbar > ex.tuck - 1 : Math.abs(A['hip' + S]) < 1.5, id + (ex.tuck ? ' the pelvis is tucked at the top: ' : ' trunk and thigh in one line at the top: ') + A['hip' + S]); ok(Math.abs(J['knee' + S][0] - J['ankle' + S][0]) < 0.03, id + ' feet under the knees: ' + (J['knee' + S][0] - J['ankle' + S][0])); ok(J.pelvis[1] > 0.28, id + ' hips high'); bridgeTop++; }
      if (ex.weight) { const pr = J.props[0], g = R.dist(body, pr.at) - 0.043, H = J['hand' + sup], tips = H.fingers.map(Fg => Math.min(...Fg.pts.map(q => d(q, pr.at))));
        ok(J.props.length === 1 && pr.type === 'dumbbell', id + ' one dumbbell'); ok(g > -0.012 && g < 0.012, id + ' the dumbbell lies on the hip: ' + g); ok(d(pr.at, J['hip' + sup]) < 0.16, id + ' on the hip of the supporting leg');
        ok(Math.max(...tips) < 0.06, id + ' the fingers hold the handle: ' + Math.max(...tips)); ok(A['elbow' + sup] < 150, id + ' holding elbow within its range'); }
      else ok(!J.props.length, id + ' no props');
      bridgeRise = Math.max(bridgeRise, J.pelvis[1] - J0.pelvis[1]);
      continue;
    }
    if (ex.kind === 'supine') {
      // lying on the back: the pelvis rests, the lower back stays on the mat, the legs and the spine go between the two poses of the level
      const body = P.slice(0, P.groups[0].to), planted = !!ex.legs[0].ankle, S = J.spec.moving || 'L', s = S === 'L' ? 1 : -1;
      const lb = overMat(P, J.pelvis[0] + 0.04, J.waist[0] + 0.08, -0.1, 0.1, 0.02);
      if (ex.curl) {
        // the hip lift: legs to the chest, then the pelvis rolls up from the tailbone, a hold, down, and only then the legs straighten; the chest and the head lie still
        const Q = ex.curl.parts, u = t % T, h = Q[0] + Q[1] + Q[2], low = overMat(P, J.pelvis[0] - 0.14, J.pelvis[0] + 0.05, -0.16, 0.16, 0.02), lift = J.pelvis[1] - J0.pelvis[1], turned = deg(Math.acos(Math.min(1, R.dot(J.frames.pelvis.ax, J0.frames.pelvis.ax))));
        near(Q[0] + Q[1], ex.tempo[0], 1e-9, id + ' parts make up the tempo'); near(Q[2], ex.tempo[1], 1e-9, id + ' hold as in the tempo'); near(Q[3] + Q[4], ex.tempo[2], 1e-9, id + ' way down as in the tempo'); near(Q[5], ex.tempo[3], 1e-9, id + ' rest as in the tempo');
        for (const q of ['chest', 'shoulderC', 'head']) near(d(J[q], J0[q]), 0, 1e-9, id + ' ' + q + ' stays on the mat');
        ok(low > -0.0005, id + ' the hips do not go into the mat: ' + low); ok(lift > -1e-9 && lift < 0.09, id + ' a few centimetres: ' + lift);
        if (u <= Q[0] || u >= h + Q[3]) { near(lift, 0, 1e-9, id + ' hips down while the legs move'); ok(lb > -0.0005 && lb < 0.004, id + ' lower back on the mat: ' + lb); } else near(A.kneeL, ex.legs[1].knee, 1e-6, id + ' knees at the chest while the hips are up');
        if (u > Q[0] + Q[1] && u < h) { supTop++; ok(low > 0.03 && low < 0.08, id + ' a gap under the pelvis: ' + low); ok(turned > 12 && turned < 30, id + ' the pelvis rolls, it is not pushed up: ' + turned); ok(J.pelvis[1] > J.waist[1] + 0.02 && J.waist[1] > J0.waist[1], id + ' rounded from the tailbone: pelvis highest, then the waist'); }
        if (u < 1e-9 || u > T - Q[5]) { near(A.kneeL, 0, 1e-6, id + ' legs straight'); const up = deg(Math.asin(R.norm(R.sub(J.ankleL, J.hipL))[1])); ok(up > 25 && up < 50, id + ' legs slant upward: ' + up); }
      } else { near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' pelvis rests'); ok(lb > -0.0005 && lb < 0.004, id + ' lower back on the mat: ' + lb); }
      if (ex.arms === 'toes') {
        // toward the opposite foot: the legs stand upright and still, the shoulder blades come up, the trunk turns, the straight arm goes to the other side of the body
        const o = S === 'L' ? 'R' : 'L', far = Sd => Math.min(...J['hand' + Sd].fingers.map(Fg => d(Fg.pts[3], J['toe' + (Sd === 'L' ? 'R' : 'L')])));
        for (const Sd of ['L', 'R']) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' legs still'); ok(J['ankle' + Sd][1] - J['hip' + Sd][1] > 0.84, id + ' legs upright'); ok(A['knee' + Sd] < 20 && A['knee' + Sd] > 5, id + ' knees a little soft'); ok(A['elbow' + Sd] < 25, id + ' arms long: ' + A['elbow' + Sd]);
          const legs = P.slice(P.groups[3].from, P.groups[4].to); J['hand' + Sd].fingers.forEach(Fg => Fg.pts.forEach(q => { const g = R.dist(legs, q) - Fg.r; ok(g > 0.005, id + ' the hand does not go through a leg: ' + g); })); }
        if (J.k < 1e-9) ok(J.shoulderC[1] < 0.115, id + ' the shoulder blades come down in between');
        if (J.k > 1 - 1e-6) { supTop++; ok(J.shoulderC[1] > 0.18, id + ' shoulder blades up: ' + J.shoulderC[1]); ok(far(o) < 0.28, id + ' toward the opposite foot: ' + far(o)); ok(far(o) < far(S) - 0.05, id + ' one hand goes, the other waits'); ok(J['shoulder' + o][1] > J['shoulder' + S][1] + 0.05, id + ' the trunk turns: the reaching shoulder is higher'); }
      }
      for (const Sd of ['L', 'R']) {
        if (planted) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const foot = P.slice(P.groups[Sd === 'L' ? 3 : 4].from, P.groups[Sd === 'L' ? 3 : 4].to), low = Math.min(...foot.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(low > -0.0005 && low < 0.004, id + ' foot flat on the mat: ' + low); }
        else { const foot = P.slice(P.groups[Sd === 'L' ? 3 : 4].from, P.groups[Sd === 'L' ? 3 : 4].to), low = Math.min(...foot.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); if (!ex.heelTouch) ok(low > 0.1, id + ' feet stay in the air: ' + low); supLow = Math.min(supLow, low);
          const kn = R.dist(body.filter(q => q[8] === 0 && q[10] !== 0 || q[8] === 1).slice(0, 12), J['knee' + Sd]); }
        near(d(J['shoulder' + Sd], J['elbow' + Sd]), B.upper, 1e-9, id + ' upper arm'); near(d(J['elbow' + Sd], J['wrist' + Sd]), B.fore, 1e-6, id + ' forearm');
        if (ex.arms === 'floor') near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay on the mat');
      }
      if (ex.miniBand) {
        // a short loop of band round both feet: it stretches as one leg straightens down while the other knee stays over its hip
        const pts = P.ribbon.map(q => q.p), o = S === 'L' ? 'R' : 'L', A1 = R.angles(J), loop = P.ribbon.span, whole = P.slice(0, P.groups[4].to); ok(d(pts[0], pts[pts.length - 1]) < 1e-6, id + ' a closed loop of band');
        for (const Sd of ['L', 'R']) { const w = P.ribbon.filter(q => q.on === 'foot' + Sd); ok(w.length > 5, id + ' the loop holds both feet'); w.forEach(q => { const c = Math.min(...[-1, 0, 1].map(e => R.dist(whole, R.add(q.p, R.mul(J['foot' + Sd].e1, e * q.hw))))), al = R.dot(R.sub(q.p, J['heel' + Sd]), R.norm(R.sub(J['toe' + Sd], J['heel' + Sd]))) / d(J['toe' + Sd], J['heel' + Sd]); ok(c < 0.005, id + ' band lies on the foot: ' + c); ok(al > 0.3 && al < 0.75, id + ' band round the middle of the foot: ' + al); }); }
        near(A1['hip' + o], 90, 1e-6, id + ' the other knee stays over its hip'); near(A1['knee' + o], 90, 1e-6, id + ' the other knee stays bent');
        if (J.k < 1e-9) ok(loop < 0.9, id + ' a short loop at the start: ' + loop);
        if (J.k > 1 - 1e-6) { supTop++; ok(A1['knee' + S] < 3 && A1['hip' + S] < 15, id + ' the working leg is straight and low'); ok(loop > 1.2, id + ' band stretched: ' + loop); const far = pts.filter(q => d(q, J['ankle' + S]) < d(q, J['ankle' + o])); ok(far.filter(q => R.dot(R.sub(q, J['ankle' + S]), J['foot' + S].n) > 0.08).length >= 2, id + ' under the sole of the leg that straightens'); ok(J['heel' + S][1] > 0.12 && J['heel' + S][1] < 0.35, id + ' heel low over the floor, not on it: ' + J['heel' + S][1]); }
      }
      if (ex.arms === 'reach') { ok(J.shoulderC[1] > 0.17, id + ' shoulder blades off the mat: ' + J.shoulderC[1]);
        if (J.k > 1 - 1e-6) { const H = J['hand' + S], tip = Math.min(...H.fingers.map(Fg => d(Fg.pts[3], J['heel' + S]))); ok(tip < 0.09, id + ' the hand reaches its heel: ' + tip); ok(-s * J.head[2] > 0.08, id + ' the trunk bends to the side that reaches'); supTop++; } }
      if (ex.sweep) { // both sides in one repetition, held on each, straight from one to the other, the shoulder blades up all the time
        const [m1, h1, m2, h2] = ex.tempo, u = t % T; near(m1, m2, 1e-9, id + ' both ways at one pace'); near(h1, h2, 1e-9, id + ' both sides held as long'); mirrored(J, R.pose(ex, t + T / 2), id + ' half a repetition later the other side');
        if (u >= m1 && u <= m1 + h1) { near(J.k, 1, 1e-9, id + ' held still'); ok(S === 'L', id + ' first the left knee'); } if (u >= m1 + h1 + m2) { near(J.k, 1, 1e-9, id + ' held still'); ok(S === 'R', id + ' then the right'); } }
      if (ex.arms === 'head') { const o = S === 'L' ? 'R' : 'L', C = R.add(R.add(J.head, R.mul(J.frames.head.ax, 0.027)), R.mul(J.frames.head.bk, 0.013));
        ok(J.shoulderC[1] > 0.17, id + ' shoulder blades off the mat');
        for (const Sd of ['L', 'R']) J['hand' + Sd].fingers.forEach(Fg => { const g = d(Fg.pts[3], C) - 0.082 - Fg.r; ok(g > -0.02 && g < 0.05, id + ' fingers on the head: ' + g); });
        ok(A.kneeL <= 150 && A.hipL <= 125 && A.hipR <= 125, id + ' legs within their range');
        if (J.k > 1 - 1e-6) { supTop++; const reach = d(J['elbow' + o], J['knee' + S]), foot = P.slice(P.groups[o === 'L' ? 3 : 4].from, P.groups[o === 'L' ? 3 : 4].to), low = Math.min(...foot.map(q => Math.min(q[1] - q[6], q[4] - q[7])));
          ok(reach < 0.24 && reach < d(J['elbow' + S], J['knee' + S]) - 0.2, id + ' the elbow goes to the opposite knee: ' + reach);
          if (ex.heelTouch) { ok(low > -0.0005 && low < 0.004, id + ' the heel only touches the floor: ' + low); ok(A['knee' + o] > 80, id + ' the knee stays bent'); }
          else { ok(A['knee' + o] < 8, id + ' the other leg straightens'); ok(J['ankle' + o][1] > 0.3, id + ' and it straightens high: ' + J['ankle' + o][1]); } }
        if (ex.heelTouch) ok(A.kneeL > 80 && A.kneeR > 80, id + ' knees bent all the way'); }
      if (ex.arms === 'floor' && !ex.miniBand && !ex.curl) { if (J.k < 1e-6) ok(A.hipL > 100 && A.kneeL > 90, id + ' knees at the chest'); if (J.k > 1 - 1e-6) { supTop++; const up = Math.asin(R.norm(R.sub(J.ankleL, J.hipL))[1]) / Math.PI * 180;
        if (ex.legs[1].knee === 0) { near(A.kneeL, 0, 1e-6, id + ' legs straight'); ok(up > 25 && up < 50, id + ' legs slant upward, not low over the floor: ' + up); } else ok(A.kneeL > 55, id + ' knees still bent'); }
        ok(A.kneeL >= ex.legs[1].knee - 1e-6, id + ' knee between the two poses'); near(A.kneeL, A.kneeR, 1e-6, id + ' both legs together'); }
      continue;
    }
    if (ex.kind === 'keyed') {
      // two poses given outright: the hips stay, every bone keeps its length, and each exercise is held to its own text
      const body = P.slice(0, P.groups[0].to), S = J.spec.moving || 'L', o = S === 'L' ? 'R' : 'L', top = J.k > 1 - 1e-6, start = J.k < 1e-6;
      const lowOf = g => Math.min(...P.slice(P.groups[g].from, P.groups[g].to).map(q => Math.min(q[1] - q[6], q[4] - q[7])));
      if (!Array.isArray(ex.root.at[0]) && !ex.root.onBall) { const go = d(J.pelvis, J0.pelvis); if (ex.roundKick) { const S1 = ex.roundKick === 'L' ? 'R' : 'L', F1 = J['foot' + S1], mid = R.mul(R.add(J['ankle' + S1], F1.ball), 0.5), off = Math.hypot(J.pelvis[0] - mid[0], J.pelvis[2] - mid[2]); ok(Math.abs(J.pelvis[1] - J0.pelvis[1]) < 0.025, id + ' the hips keep their height'); if (J.k > 0.31) ok(off < 0.08, id + ' the hips stay over the middle of the standing foot: ' + off); ok(go < d(J['ankle' + S1], J0['ankle' + S1]) + 0.06, id + ' they travel with the heel, plus the shift onto that foot: ' + go); } else near(go, 0, 1e-9, id + ' hips stay'); }
      const weightsHeld = () => ex.holds.forEach((h, n) => { const g = P.groups[5 + n], hd = P[g.from], Sd = h.hand, mid = R.mix(hd.slice(0, 3), hd.slice(3, 6), 0.5);
        ok(P[g.from][8] === 7 && g.to - g.from === 3, id + ' a dumbbell'); ok(d(mid, J['wrist' + Sd]) < 0.11, id + ' dumbbell in the hand');
        J['hand' + Sd].fingers.forEach(Fg => { const q = Fg.pts[3], ax = R.norm(R.sub(hd.slice(3, 6), hd.slice(0, 3))), r = R.sub(q, mid), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); ok(off < 0.04, id + ' fingers closed on the handle: ' + off); });
        P.slice(g.from + 1, g.to).forEach(q => { const c = R.dist(body, q.slice(0, 3)) - q[6]; ok(c > -0.004, id + ' weight clear of the body: ' + c); ok(Math.min(q[1], q[4]) - q[6] > 0.02, id + ' weight off the floor'); }); });
      if (ex.standing && ex.depth) {
        // a squat: both feet flat and still, heels down, knees over the toes, the back straight, down to the depth the level names
        for (const Sd of ['L', 'R']) { const g = Sd === 'L' ? 3 : 4, s = Sd === 'L' ? 1 : -1; near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const low = lowOf(g); ok(low > -0.0005 && low < 0.004, id + ' whole foot on the floor: ' + low);
          ok(J['heel' + Sd][1] < 0.05, id + ' heels on the floor'); ok(s * (J['knee' + Sd][2] - J['hip' + Sd][2]) > -0.01, id + ' knees do not fall inward'); ok(J['knee' + Sd][0] < J['toe' + Sd][0] + 0.09, id + ' knees stay near the toes'); }
        ok(Math.abs(A.lumbar) < 8 && Math.abs(A.thoracic) < 8, id + ' back straight'); near(A.kneeL, A.kneeR, 1e-6, id + ' both legs together'); ok(J.head[1] > J.shoulderC[1] + 0.1, id + ' head up');
        const drop = J.hipL[1] - J.kneeL[1];
        if (start) ok(A.kneeL < 20 && J.frames.pelvis.ax[1] > 0.99, id + ' stands upright at the top');
        if (top) { keyTop++; if (ex.depth === 'level') ok(Math.abs(drop) < 0.06, id + ' thighs level at the bottom: ' + drop); else ok(drop > 0.14 && drop < 0.3, id + ' half way down: ' + drop); }
        if (ex.holds) { weightsHeld(); if (ex.rack) ex.holds.forEach((h, n) => { const hd = P[P.groups[5 + n].from], mid = R.mix(hd.slice(0, 3), hd.slice(3, 6), 0.5); ok(d(mid, J['shoulder' + h.hand]) < 0.24 && mid[1] > J['shoulder' + h.hand][1] - 0.16, id + ' dumbbell at the shoulder: ' + d(mid, J['shoulder' + h.hand])); }); }
        /* a rough centre of mass: trunk, thighs and the arms held out in front */
        const cx = J.shoulderC[0] * 0.35 + J.pelvis[0] * 0.3 + J.kneeL[0] * 0.25 + J.wristL[0] * 0.1; ok(cx > J.heelL[0] - 0.02 && cx < J.toeL[0] + 0.02, id + ' weight over the feet: ' + cx);
      }
      if (ex.lunge) {
        // a reverse lunge: the front foot stays flat, the other steps back onto its toes, down until the back knee is just over the floor, trunk upright
        const Fr = ex.lunge, Bk = Fr === 'L' ? 'R' : 'L', gF = Fr === 'L' ? 3 : 4, gB = Fr === 'L' ? 4 : 3;
        near(d(J['ankle' + Fr], J0['ankle' + Fr]), 0, 1e-9, id + ' front foot stays'); { const low = lowOf(gF); ok(low > -0.0005 && low < 0.004, id + ' front foot flat: ' + low); } ok(J['heel' + Fr][1] < 0.05, id + ' front heel on the floor');
        ok(lowOf(gB) > -0.0005, id + ' back foot not in the floor'); ok(J.frames.pelvis.ax[1] > 0.99 && J.frames.chest.ax[1] > 0.98, id + ' trunk upright'); ok(J['knee' + Fr][0] < J['toe' + Fr][0] + 0.03, id + ' front knee not past the toes: ' + (J['knee' + Fr][0] - J['toe' + Fr][0]));
        ok(A['knee' + Fr] < 125 && A['knee' + Bk] < 125 && A['hip' + Bk] > -25, id + ' joints within their range');
        if (start) { ok(A.kneeL < 12 && A.kneeR < 12 && Math.abs(J.ankleL[0] - J.ankleR[0]) < 1e-6, id + ' stands with the feet together at the start'); const low = lowOf(gB); ok(low < 0.004, id + ' back foot flat at the start'); }
        if (top) { keyTop++; const kc = R.under(body, J['knee' + Bk][0], J['knee' + Bk][2]); ok(kc > 0.02 && kc < 0.09, id + ' back knee just over the floor: ' + kc); ok(lowOf(gB) < 0.004 && J['heel' + Bk][1] > 0.1, id + ' back foot on its toes');
          ok(A['knee' + Fr] > 80 && A['knee' + Fr] < 110, id + ' front knee near a right angle: ' + A['knee' + Fr]); ok(J['ankle' + Bk][0] < J['ankle' + Fr][0] - 0.6, id + ' a long step back'); ok(Math.abs(J['hip' + Fr][1] - J['knee' + Fr][1]) < 0.08, id + ' front thigh about level'); }
        if (ex.holds) { weightsHeld(); ex.holds.forEach((h, n) => { const hd = P[P.groups[5 + n].from]; ok(hd[1] < J.pelvis[1] + 0.02, id + ' weights hang at the sides'); }); }
      }
      if (ex.split) {
        // a split squat with the back foot on a chair: both feet stay, the front one flat on the floor, the back one lying on the seat
        const Fr = ex.split, Bk = Fr === 'L' ? 'R' : 'L', gF = Fr === 'L' ? 3 : 4, gB = Fr === 'L' ? 4 : 3, seat = ex.boxes[0];
        near(d(J['ankle' + Fr], J0['ankle' + Fr]), 0, 1e-9, id + ' front foot stays'); near(d(J['ankle' + Bk], J0['ankle' + Bk]), 0, 1e-9, id + ' back foot stays');
        { const low = lowOf(gF); ok(low > -0.0005 && low < 0.004, id + ' front foot flat: ' + low); } ok(J['heel' + Fr][1] < 0.05, id + ' front heel on the floor');
        { const edge = seat.c[0] + seat.h[0], g = P.groups[gB], on = P.slice(g.from, g.to).filter(q => Math.max(q[0], q[3]) < edge), low = Math.min(...on.map(q => Math.min(q[1] - q[6], q[4] - q[7]))) - ex.seat; ok(on.length > 2 && low > -0.003 && low < 0.006, id + ' back foot lies on the seat: ' + low);
          P.slice(g.from, g.to).filter(q => Math.max(q[0], q[3]) >= edge).forEach(q => ok(Math.min(q[0] - q[6], q[3] - q[7]) > edge - 0.012 || Math.min(q[1] - q[6], q[4] - q[7]) > ex.seat - 0.004, id + ' the ankle hangs in front of the seat, not in it')); ok(J['toe' + Bk][0] < seat.c[0] + seat.h[0] && J['toe' + Bk][0] > seat.c[0] - seat.h[0] && Math.abs(J['toe' + Bk][2]) < seat.h[2], id + ' back foot over the seat'); }
        body.forEach((q, n) => { for (const u of [0, 0.5, 1]) { const c = R.mix(q.slice(0, 3), q.slice(3, 6), u), r = q[6] + (q[7] - q[6]) * u; ok(!(c[0] < seat.c[0] + seat.h[0] - 0.01 && c[0] > seat.c[0] - seat.h[0] && Math.abs(c[2]) < seat.h[2] && c[1] - r < ex.seat - 0.012), id + ' the leg does not pass through the seat (part ' + n + ')'); } });
        ok(J['knee' + Fr][0] < J['toe' + Fr][0] + 0.03, id + ' front knee not past the toes'); ok(Math.abs(A.lumbar) < 8 && Math.abs(A.thoracic) < 8, id + ' back straight'); ok(J.frames.pelvis.ax[1] > 0.94, id + ' trunk leans only a little');
        if (start) ok(A['knee' + Fr] < 35, id + ' front leg nearly straight at the top: ' + A['knee' + Fr]);
        if (top) { keyTop++; const kc = R.under(body, J['knee' + Bk][0], J['knee' + Bk][2]); ok(kc > 0.04 && kc < 0.12, id + ' back knee near the floor: ' + kc); ok(A['knee' + Fr] > 85 && A['knee' + Fr] < 115, id + ' front knee about a right angle: ' + A['knee' + Fr]); }
        if (ex.holds) weightsHeld();
      }
      if (ex.hinge) {
        // a one-leg deadlift: the standing foot stays flat, the bend is in the hip, the back stays straight and the free leg continues it
        const St = ex.hinge, Fr = St === 'L' ? 'R' : 'L', gS = St === 'L' ? 3 : 4, gF = St === 'L' ? 4 : 3;
        near(d(J['ankle' + St], J0['ankle' + St]), 0, 1e-9, id + ' standing foot stays'); { const low = lowOf(gS); ok(low > -0.0005 && low < 0.004, id + ' standing foot flat: ' + low); }
        ok(lowOf(gF) > -0.0005, id + ' free foot not in the floor'); ok(Math.abs(A.lumbar) < 6 && Math.abs(A.thoracic) < 6, id + ' back straight'); ok(A['knee' + St] > 8 && A['knee' + St] < 30, id + ' standing knee a little bent: ' + A['knee' + St]);
        ok(Math.abs(J.pelvis[0] - J['ankle' + St][0]) < 0.12, id + ' hips over the standing foot'); ok(Math.abs(J.frames.pelvis.lt[1]) < 1e-6, id + ' hips level');
        if (start) ok(J.frames.pelvis.ax[1] > 0.99, id + ' upright at the start');
        if (top) { keyTop++; const tr = R.norm(R.sub(J.shoulderC, J.pelvis)), lg = R.norm(R.sub(J['hip' + Fr], J['ankle' + Fr])), lean = deg(Math.asin(tr[1])), off = deg(Math.acos(Math.min(1, R.dot(tr, lg))));
          ok(lean > 8 && lean < 32, id + ' trunk near level at the bottom: ' + lean); ok(off < 12, id + ' free leg continues the back: ' + off); ok(A['knee' + Fr] < 15, id + ' free leg straight'); ok(J['ankle' + Fr][1] > 0.45, id + ' free foot high behind'); }
        if (ex.rail) { const Sd = Fr, W = ex.boxes[1]; near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hand stays on the chair'); const pm = R.add(J['wrist' + Sd], R.mul(J['hand' + Sd].fwd, 0.06)); ok(Math.abs(pm[2] - W.c[2]) < 0.04 && Math.abs(pm[0] - W.c[0]) < W.h[0] && pm[1] - ex.rail > 0.005 && pm[1] - ex.rail < 0.06, id + ' palm on the back of the chair: ' + (pm[1] - ex.rail));
          ok(A['elbow' + Sd] < 125, id + ' supporting elbow within its range: ' + A['elbow' + Sd]);
          body.forEach((q, n) => ex.boxes.forEach(Bx => { for (const u of [0, 0.5, 1]) { const c = R.mix(q.slice(0, 3), q.slice(3, 6), u), r = q[6] + (q[7] - q[6]) * u; ok(!(Math.abs(c[0] - Bx.c[0]) < Bx.h[0] + r - 0.012 && Math.abs(c[1] - Bx.c[1]) < Bx.h[1] + r - 0.012 && Math.abs(c[2] - Bx.c[2]) < Bx.h[2] + r - 0.012), id + ' the body does not pass through the chair (part ' + n + ')'); } })); }
        if (ex.holds) { weightsHeld(); ex.holds.forEach((h, n) => { const hd = P[P.groups[5 + n].from]; ok(Math.abs(J['wrist' + h.hand][0] - J['shoulder' + h.hand][0]) < 0.09, id + ' the weight hangs under the shoulder'); }); }
      }
      if (ex.press || ex.curl) {
        // standing still: feet flat, the trunk upright and unmoved, only the arms work, both together
        for (const Sd of ['L', 'R']) { const low = lowOf(Sd === 'L' ? 3 : 4); ok(low > -0.0005 && low < 0.004, id + ' feet flat: ' + low); ok(A['knee' + Sd] < 12, id + ' legs straight'); }
        near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk does not sway'); ok(J.frames.chest.ax[1] > 0.99, id + ' trunk upright, no leaning back'); near(J.wristL[1], J.wristR[1], 1e-9, id + ' both arms together'); if (ex.holds) weightsHeld();
        if (ex.press) { if (start) ok(Math.abs(J.wristL[1] - J.shoulderL[1]) < 0.16 && J.elbowL[1] < J.shoulderL[1], id + ' dumbbells at the shoulders at the start: ' + (J.wristL[1] - J.shoulderL[1]));
          if (top) { keyTop++; ok(A.elbowL < 12 && J.wristL[1] > J.head[1] + 0.25 && Math.abs(J.wristL[0] - J.shoulderL[0]) < 0.1, id + ' straight arms over the head'); } ok(J.wristL[1] > J.elbowL[1], id + ' forearms point up'); }
        if (ex.curl) { for (const Sd of ['L', 'R']) ok(d(J['elbow' + Sd], J0['elbow' + Sd]) < 0.05, id + ' elbows stay at the trunk: ' + d(J['elbow' + Sd], J0['elbow' + Sd]));
          if (start) ok(A.elbowL < 15, id + ' arms down at the start'); if (top) { keyTop++; ok(A.elbowL > 125 && J.wristL[1] > J.elbowL[1] + 0.15, id + ' hands up at the shoulders'); }
          if (ex.holds && A.elbowL > 75) for (const Sd of ['L', 'R']) ok(Math.abs(J['hand' + Sd].out[2]) > 0.93, id + ' the handle lies across the body, palms up: ' + J['hand' + Sd].out[2]); }
      }
      if (ex.apart || ex.pulldown) {
        // a band between the hands: standing still, both arms together; the band ends at the chest
        const free = P.ribbon.filter(q => !/hand|tail|fist/.test(q.on)), mid = free.reduce((a, q) => Math.abs(q.p[2]) < Math.abs(a[2]) ? q.p : a, [0, 0, 9]), gap = Math.min(...free.filter(q => Math.abs(q.p[2]) < 0.16).map(q => R.dist(body, q.p) - R.RIB.ht)), clear = R.dist(body, mid) - R.RIB.ht;
        for (const Sd of ['L', 'R']) { const low = lowOf(Sd === 'L' ? 3 : 4); ok(low > -0.0005 && low < 0.004, id + ' feet flat: ' + low); }
        near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk does not sway'); near(J.wristL[1], J.wristR[1], 1e-9, id + ' both arms together'); near(J.wristL[2], -J.wristR[2], 1e-9, id + ' both arms alike');
        if (ex.apart) { ok(A.elbowL < 10, id + ' arms straight'); ok(Math.abs(J.wristL[1] - J.shoulderL[1]) < 0.08, id + ' hands at shoulder height');
          if (start) ok(Math.abs(Math.abs(J.wristL[2]) - B.shW) < 0.06 && J.wristL[0] > J.shoulderL[0] + 0.45, id + ' hands shoulder width apart in front'); if (top) { keyTop++; ok(gap < 0.005, id + ' band touches the chest: ' + gap); ok(Math.abs(J.wristL[2]) > 0.6, id + ' arms open to the sides'); } }
        if (ex.pulldown) { if (start) ok(A.elbowL < 12 && J.wristL[1] > J.head[1] + 0.2 && Math.abs(J.wristL[2]) > B.shW + 0.03, id + ' band over the head, grip wider than the shoulders');
          /* the collarbones lie at the height of shoulderC: the band ends just below them, on the chest and not in front of the neck */
          if (top) { keyTop++; const under = J.shoulderC[1] - mid[1]; ok(under > 0.03 && under < 0.1, id + ' band just below the collarbones: ' + under); ok(gap < 0.005 && clear < 0.03, id + ' band touches the top of the chest: ' + gap + ', in the middle ' + clear); ok(mid[0] > J.shoulderC[0] + 0.05, id + ' band in front of the body');
            ok(J.shoulderL[1] < J.shoulderC[1] - 0.02 && J.shoulderL[1] < J0.shoulderL[1] - 0.025, id + ' shoulders drawn down'); ok(J.elbowL[1] < J.shoulderL[1] - 0.24 && Math.abs(J.elbowL[2]) > B.shW + 0.08, id + ' elbows down and out beside the ribs'); } }
      }
      if (ex.stoodOn) { const fl = P.ribbon.filter(q => q.p[1] < 0.003).map(q => q.p); for (const Sd of ['L', 'R']) ok(fl.some(q => Math.abs(q[0] - J['ball' + Sd][0]) < 0.06 && Math.abs(q[2] - J['ball' + Sd][2]) < 0.02), id + ' stands on the band: ' + Sd); ok(fl.some(q => Math.abs(q[2]) < 0.02), id + ' the band lies on the floor between the feet'); }
      if (ex.bentRow) {
        // a bent-over row: the trunk leans and stays, the back straight, both feet flat; the elbows travel back to the hips
        for (const Sd of ['L', 'R']) { const low = lowOf(Sd === 'L' ? 3 : 4); ok(low > -0.0005 && low < 0.004, id + ' feet flat: ' + low); ok(A['knee' + Sd] > 8 && A['knee' + Sd] < 45, id + ' knees a little bent: ' + A['knee' + Sd]); }
        near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk does not swing'); ok(Math.abs(A.lumbar) < 6 && Math.abs(A.thoracic) < 6, id + ' back straight'); near(J.wristL[1], J.wristR[1], 1e-9, id + ' both arms together');
        const lean = deg(Math.asin(R.norm(R.sub(J.shoulderC, J.pelvis))[1])); ok(lean > 25 && lean < 55, id + ' trunk leaning: ' + lean); ok(J.pelvis[0] < J.ankleL[0] - 0.05, id + ' hips back');
        const cx = J.shoulderC[0] * 0.4 + J.pelvis[0] * 0.6; ok(cx > J.heelL[0] - 0.02 && cx < J.toeL[0] + 0.02, id + ' weight over the feet: ' + cx);
        if (start) ok(A.elbowL < 12 && Math.abs(J.wristL[0] - J.shoulderL[0]) < 0.08, id + ' arms hang under the shoulders at the start');
        if (top) { keyTop++; ok(A.elbowL > 85, id + ' elbows bent at the top'); ok(d(J.elbowL, J.hipL) < 0.3 && J.elbowL[1] > J.shoulderL[1] - 0.12, id + ' elbows drawn back to the hips: ' + d(J.elbowL, J.hipL)); ok(Math.abs(J.elbowL[2]) < B.shW + 0.12, id + ' elbows close to the trunk'); }
      }
      if (ex.seatedRow) {
        // a seated row: sitting on the mat with the heels down and the knees a little bent, the trunk straight, leaning back a little and still
        const low = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(low > -0.0005 && low < 0.006, id + ' sits on the mat: ' + low);
        for (const Sd of ['L', 'R']) { const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.006, id + ' heels on the mat: ' + fl); ok(A['knee' + Sd] > 12 && A['knee' + Sd] < 45, id + ' knees a little bent: ' + A['knee' + Sd]); ok(J['toe' + Sd][1] > J['heel' + Sd][1] + 0.1, id + ' toes up'); }
        near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk does not rock'); ok(Math.abs(A.lumbar) < 6 && Math.abs(A.thoracic) < 6, id + ' back straight'); near(J.wristL[1], J.wristR[1], 1e-9, id + ' both arms together');
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)), back = deg(Math.atan2(-tr[0], tr[1])); ok(back > 3 && back < 16, id + ' trunk leans back a little: ' + back);
        if (start) ok(A.elbowL < 15 && J.wristL[0] > J.shoulderL[0] + 0.4, id + ' arms reach forward at the start');
        if (top) { keyTop++; ok(A.elbowL > 85 && J.elbowL[0] < J.shoulderL[0] - 0.03, id + ' elbows behind the trunk at the end'); ok(Math.abs(J.elbowL[2]) < B.shW + 0.1, id + ' elbows close to the trunk'); }
      }
      if (ex.benchRow) {
        // a one-arm row: one hand and the knee of the same side on the bench, the other foot flat on the floor, the back flat and still; the free elbow travels along the trunk to the hip
        const W = ex.benchRow, Sp = W === 'L' ? 'R' : 'L', bx = ex.boxes[0], top0 = bx.c[1] + bx.h[1], over = q => Math.abs(q[0] - bx.c[0]) < bx.h[0] && Math.abs(q[2] - bx.c[2]) < bx.h[2];
        let lowB = 9; for (const q of body) for (const u of [0, 0.25, 0.5, 0.75, 1]) { const c = R.mix(q.slice(0, 3), q.slice(3, 6), u); if (over(c)) lowB = Math.min(lowB, c[1] - (q[6] + (q[7] - q[6]) * u) - top0); }
        ok(lowB > -0.003 && lowB < 0.01, id + ' rests on the bench without sinking in: ' + lowB); ok(over(J['knee' + Sp]) && J['knee' + Sp][1] - top0 < 0.075, id + ' knee on the bench: ' + (J['knee' + Sp][1] - top0)); ok(over(J['wrist' + Sp]) && J['wrist' + Sp][1] - top0 < 0.06, id + ' hand on the bench');
        ok(over(J['ankle' + Sp]) && J['ankle' + Sp][1] - top0 < 0.08, id + ' shin lies on the bench'); ok(A['elbow' + Sp] < 30, id + ' supporting arm nearly straight: ' + A['elbow' + Sp]);
        const fl = lowOf(W === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004 && !over(J['ankle' + W]), id + ' the other foot flat on the floor: ' + fl); ok(A['knee' + W] > 10 && A['knee' + W] < 50, id + ' standing knee a little bent: ' + A['knee' + W]);
        const lean = deg(Math.asin(R.norm(R.sub(J.shoulderC, J.pelvis))[1])); ok(lean > 0 && lean < 22, id + ' back flat: ' + lean); ok(Math.abs(A.lumbar) < 6 && Math.abs(A.thoracic) < 6, id + ' back straight'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk does not turn or swing');
        weightsHeld();
        if (start) ok(A['elbow' + W] < 12 && Math.abs(J['wrist' + W][0] - J['shoulder' + W][0]) < 0.06 && J['wrist' + W][1] < J['shoulder' + W][1] - 0.5, id + ' arm hangs under the shoulder at the start');
        if (top) { keyTop++; const e = J['elbow' + W]; ok(A['elbow' + W] > 85, id + ' elbow bent at the top'); ok(e[1] > J['shoulder' + W][1] - 0.06 && e[0] < J['shoulder' + W][0] - 0.2 && e[0] > J['hip' + W][0], id + ' elbow drawn back along the trunk towards the hip'); ok(Math.abs(e[2]) < B.shW + 0.08, id + ' elbow close to the trunk'); ok(J['wrist' + W][1] > J0['wrist' + W][1] + 0.25, id + ' the weight comes up to the trunk'); }
      }
      if (ex.pullUp) {
        // a pull-up: both hands hold the bar a little wider than the shoulders and stay there, the body hangs free and does not swing; at the top the chin is over the bar and the elbows point down
        const A0 = R.angles(J0), bar = ex.boxes[0], lowAll = Math.min(...P.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowAll > 0.2, id + ' hangs clear of the floor: ' + lowAll);
        for (const Sd of ['L', 'R']) { const H = J['hand' + Sd], g = R.add(R.add(H.wrist, R.mul(H.fwd, 0.075)), R.mul(H.palm, R.HAND.wristY + 0.0135 + 0.004));
          ok(Math.hypot(g[0] - bar.c[0], g[1] - bar.c[1]) < 0.004 && Math.abs(g[2]) < bar.h[2], id + ' hand on the bar'); near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands do not slide');
          const wide = Math.abs(J['wrist' + Sd][2]) - B.shW; ok(wide > 0.05 && wide < 0.2, id + ' grip a little wider than the shoulders: ' + wide); ok(H.palm[0] > 0.9, id + ' overhand grip'); ok(Math.min(...H.fingers.map(f => f.pts[f.pts.length - 1][0])) > H.wrist[0] + 0.02 && Math.max(...H.fingers.map(f => f.pts[f.pts.length - 1][1])) < bar.c[1] + 0.03, id + ' fingers wrap the bar');
          near(A['hip' + Sd], A0['hip' + Sd], 1e-6, id + ' legs do not swing'); near(A['knee' + Sd], A0['knee' + Sd], 1e-6, id + ' knees stay as they are'); ok(J['elbow' + Sd][1] < J['wrist' + Sd][1], id + ' elbows under the hands'); }
        near(J.wristL[1], J.wristR[1], 1e-9, id + ' both arms together'); near(J.elbowL[2], -J.elbowR[2], 1e-9, id + ' elbows the same on both sides');
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.985, id + ' trunk upright: ' + tr[1]); ok(Math.abs(J.shoulderC[0] - bar.c[0]) < 0.25, id + ' stays under the bar');
        ok(Math.hypot(J.head[0] - bar.c[0], J.head[1] - bar.c[1]) > B.head + 0.03, id + ' head clear of the bar'); const lin = ex.boxes[3]; ok(Math.abs(J.head[0] - lin.c[0]) > lin.h[0] + B.head || J.head[1] + B.head < lin.c[1] - lin.h[1], id + ' head clear of the frame');
        if (start) ok(A.elbowL < 18 && J.shoulderC[1] < bar.c[1] - 0.5, id + ' hangs on straight arms at the start');
        if (top) { keyTop++; ok(J.head[1] - 0.105 > bar.c[1] + bar.h[1] + 0.015, id + ' chin over the bar: ' + (J.head[1] - 0.105 - bar.c[1])); ok(A.elbowL > 120, id + ' elbows bent at the top'); ok(J.elbowL[1] < J.shoulderL[1] - 0.15, id + ' elbows point down'); ok(J.shoulderC[1] - J0.shoulderC[1] > 0.45, id + ' the body comes up: ' + (J.shoulderC[1] - J0.shoulderC[1])); }
      }
      if (ex.wallCalf) {
        // calf stretch at the wall: both palms on the wall, both feet flat and pointing at it, the back heel never leaves the floor; the back knee is straight (or, in the second hold of r_lydka, bent)
        const Bk = ex.wallCalf, Fr = Bk === 'L' ? 'R' : 'L', wall = ex.boxes[0], face = wall.c[0] - wall.h[0];
        for (const Sd of ['L', 'R']) { const H = J['hand' + Sd]; ok(Math.abs(H.wrist[0] + R.HAND.wristY - face) < 0.03 && H.palm[0] > 0.9, id + ' palm on the wall'); near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay');
          ok(Math.max(...H.fingers.map(f => Math.max(...f.pts.map(q => q[0] + f.r)))) < face + 0.004, id + ' fingers not inside the wall');
          const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat: ' + fl); ok(J['heel' + Sd][1] < 0.06, id + ' heel down'); ok(J['toe' + Sd][0] > J['heel' + Sd][0] + 0.15, id + ' foot points at the wall'); }
        ok(J['ankle' + Bk][0] < J['ankle' + Fr][0] - 0.5, id + ' one leg well behind'); ok(R.dist(body, [face, J.head[1], 0]) > 0.05 && J.head[0] + B.head < face, id + ' head clear of the wall');
        const shin = R.norm(R.sub(J['knee' + Bk], J['ankle' + Bk])), lean = deg(Math.atan2(shin[0], shin[1]));
        if (!ex.bentSecond) { ok(A['knee' + Bk] < 8, id + ' back knee straight: ' + A['knee' + Bk]); const tr = R.norm(R.sub(J.shoulderC, J.pelvis)), lg = R.norm(R.sub(J['hip' + Bk], J['ankle' + Bk])); ok(R.dot(tr, lg) > 0.985, id + ' body in one line with the back leg'); if (top) { keyTop++; ok(lean > 22 && lean < 38, id + ' back shin leans over the foot: ' + lean); ok(J.pelvis[0] - J0.pelvis[0] > 0.08, id + ' leans in'); } }
        else { if (start) ok(A['knee' + Bk] < 8 && lean > 22, id + ' first hold with a straight knee'); if (top) { keyTop++; ok(A['knee' + Bk] > 25 && A['knee' + Bk] < 50, id + ' second hold with a bent knee: ' + A['knee' + Bk]); ok(lean > 30 && lean < 48, id + ' shin further over the foot: ' + lean); } }
      }
      if (ex.hamBand) {
        // hamstring stretch with a band, lying on the back: the band goes round the middle of the raised foot and its ends are in the hands;
        // the other leg lies straight on the floor; the raised knee stays straight and only the hip moves; the pelvis and the back do not move
        const U = ex.hamBand, Dn = U === 'L' ? 'R' : 'L', gU = U === 'L' ? 3 : 4, gD = U === 'L' ? 4 : 3;
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' pelvis stays'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' back stays'); const lowB = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowB > -0.0005 && lowB < 0.004, id + ' lies on the mat: ' + lowB);
        ok(A['knee' + U] < 3, id + ' raised knee straight: ' + A['knee' + U]); ok(A['knee' + Dn] < 3, id + ' other knee straight'); const heel = lowOf(gD); ok(heel > -0.0005 && heel < 0.006, id + ' other heel on the floor: ' + heel);
        const kb = R.under(body, J['knee' + Dn][0], J['knee' + Dn][2]); ok(kb < 0.06, id + ' back of the other knee near the floor: ' + kb); ok(J['toe' + Dn][1] > J['heel' + Dn][1] + 0.1, id + ' other foot points up');
        const lg = R.norm(R.sub(J['ankle' + U], J['hip' + U])), up = deg(Math.atan2(lg[1], -lg[0])); ok(lowOf(gU) > 0.6, id + ' raised foot high');
        for (const Sd of ['L', 'R']) ok(J['wrist' + Sd][1] > 0.2 && J['elbow' + Sd][1] < J['wrist' + Sd][1], id + ' hands hold the band over the chest, elbows low');
        if (start) ok(up > 55 && up < 75, id + ' leg raised at the start: ' + up);
        if (top) { keyTop++; const l0 = R.norm(R.sub(J0['ankle' + U], J0['hip' + U])), up0 = deg(Math.atan2(l0[1], -l0[0])); ok(up - up0 > 8 && up < 92, id + ' leg comes deeper: ' + up0 + ' -> ' + up); }
      }
      if (ex.rollerHip) {
        // hip flexors on the roller: on the back, the sacrum on the roller, the head and shoulders on the floor; one knee is held at the chest with both hands,
        // the other leg hangs in front of its hip, straight-ish, without touching the floor, and sinks as the hip opens
        const U = ex.rollerHip, Dn = U === 'L' ? 'R' : 'L', ro = ex.boxes[0], top0 = ro.c[1] + ro.h[1];
        ok(ro.cyl && Math.abs(ro.c[1] - ro.h[1]) < 1e-9, id + ' roller lies on the floor'); near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' pelvis stays');
        const trunk = P.slice(0, P.groups[0].to), sac = R.under(trunk, ro.c[0], 0); ok(Math.abs(sac - top0) < 0.008, id + ' sacrum rests on the roller: ' + (sac - top0)); ok(Math.abs(J.pelvis[0] - ro.c[0]) < 0.05, id + ' roller under the pelvis, not the lower back');
        for (let x = ro.c[0] - 0.07; x <= ro.c[0] + 0.071; x += 0.01) { const u = R.under(trunk, x, 0), h = ro.c[1] + Math.sqrt(Math.max(0, ro.h[0] * ro.h[0] - (x - ro.c[0]) * (x - ro.c[0]))); ok(u > h - 0.006, id + ' body not inside the roller: ' + (u - h)); }
        const lowB = Math.min(...trunk.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowB > -0.0005 && lowB < 0.006, id + ' shoulders and head on the floor: ' + lowB); ok(J.head[1] < 0.14 && J.shoulderC[1] < 0.14, id + ' head down');
        ok(A['hip' + U] > 115 && A['knee' + U] > 110, id + ' one knee at the chest'); ok(J['knee' + U][0] > J.pelvis[0] + 0.25, id + ' that knee over the chest');
        for (const Sd of ['L', 'R']) { const w = J['wrist' + Sd], kn = J['knee' + U], an = J['ankle' + U], u = R.dot(R.sub(w, kn), R.norm(R.sub(an, kn))); ok(u > -0.02 && u < 0.2 && d(w, R.add(kn, R.mul(R.norm(R.sub(an, kn)), u))) < 0.14, id + ' hands hold the shin below the knee'); near(d(w, J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay'); }
        ok(lowOf(Dn === 'L' ? 3 : 4) > 0.03, id + ' the other foot hangs, it does not rest'); ok(A['knee' + Dn] < 30, id + ' the other leg nearly straight'); ok(Math.abs(J['ankle' + Dn][2] - J['hip' + Dn][2]) < 0.03 && Math.abs(J['knee' + Dn][2] - J['hip' + Dn][2]) < 0.03, id + ' it hangs straight in front of its hip');
        if (top) { keyTop++; ok(A['hip' + Dn] < -10 && A['hip' + Dn] > -25, id + ' the hanging hip opens: ' + A['hip' + Dn]); ok(J['knee' + Dn][1] < J0['knee' + Dn][1] - 0.08, id + ' the leg sinks'); ok(J['knee' + Dn][1] < J['hip' + Dn][1] + 0.03, id + ' the thigh sinks to hip height or lower'); }
      }
      if (ex.stickHinge) {
        // hip hinge with a stick along the back: the stick touches the back of the head, the upper back and the sacrum in every frame and never cuts into the body;
        // the back keeps its shape, the hips go back, the knees bend a little, both feet stay flat; each hand holds the stick
        const st = J.props.find(q => q.type === 'stick'), u = R.norm(R.sub(st.b, st.a)), L = d(st.a, st.b), fr = J.frames.pelvis, trunk = P.slice(0, P.groups[0].to).filter(q => q[8] < 2);
        const gapAt = (a0, a1) => { let m = 9; for (let a = a0; a <= a1; a += 0.01) { const along = R.dot(R.sub(R.add(J.pelvis, R.mul(fr.ax, a)), st.a), u); m = Math.min(m, R.dist(trunk, R.add(st.a, R.mul(u, along))) - st.r); } return m; };
        const gs = gapAt(-0.08, 0.05), gt = gapAt(0.3, 0.5), gh = gapAt(0.62, 0.8); ok(Math.abs(gs) < 0.003, id + ' stick on the sacrum: ' + gs); ok(Math.abs(gt) < 0.003, id + ' stick on the upper back: ' + gt); ok(Math.abs(gh) < 0.004, id + ' stick on the back of the head: ' + gh);
        ok(gapAt(0.06, 0.28) > 0.004, id + ' a hollow under the stick at the lower back'); ok(Math.abs(u[2]) < 1e-9 && L > 0.9 && L < 1.3, id + ' stick along the spine');
        near(A.lumbar, R.angles(J0).lumbar, 1e-6, id + ' lower back keeps its shape'); near(A.thoracic, R.angles(J0).thoracic, 1e-6, id + ' upper back keeps its shape'); near(A.neck, R.angles(J0).neck, 1e-6, id + ' neck keeps its shape');
        for (const Sd of ['L', 'R']) { const H = J['hand' + Sd], g = R.add(R.add(H.wrist, R.mul(H.fwd, 0.075)), R.mul(H.palm, R.HAND.wristY + st.r + 0.004)), al = R.dot(R.sub(g, st.a), u); near(d(g, R.add(st.a, R.mul(u, al))), 0, 1e-6, id + ' hand on the stick');
          near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat: ' + fl); }
        const hi = R.dot(R.sub(J.wristR, J.pelvis), fr.ax), lo = R.dot(R.sub(J.wristL, J.pelvis), fr.ax); ok(hi > 0.5 && hi < 0.66, id + ' one hand behind the neck: ' + hi); ok(lo > 0.02 && lo < 0.25, id + ' the other behind the lower back: ' + lo);
        if (start) { ok(R.norm(R.sub(J.shoulderC, J.pelvis))[1] > 0.99, id + ' starts upright'); ok(A.kneeL < 8, id + ' starts with straight legs'); }
        if (top) { keyTop++; const tr = R.norm(R.sub(J.shoulderC, J.pelvis)), lean = deg(Math.atan2(tr[0], tr[1])); ok(lean > 40 && lean < 60, id + ' trunk tips forward: ' + lean); ok(J0.pelvis[0] - J.pelvis[0] > 0.1, id + ' hips go back'); ok(A.kneeL > 12 && A.kneeL < 35, id + ' knees bend a little: ' + A.kneeL); ok(A.hipL > 55, id + ' the movement is in the hips: ' + A.hipL); }
      }
      if (ex.sideRaise) {
        // side leg raise, lying: hips stacked one over the other, the trunk and the lower leg rest on the floor and do not move, the head lies on the lower arm;
        // the lower knee is bent, the upper leg is straight, in line with the trunk, and goes up to 30-40 degrees with the toes a little down
        const U = ex.sideRaise, Dn = U === 'L' ? 'R' : 'L', gU = U === 'L' ? 3 : 4, gD = U === 'L' ? 4 : 3, trunk = P.slice(0, P.groups[0].to);
        ok(J['hip' + U][1] > J['hip' + Dn][1] + 0.17 && Math.abs(J['hip' + U][2] - J['hip' + Dn][2]) < 0.02, id + ' hips one over the other'); ok(J['shoulder' + U][1] > J['shoulder' + Dn][1] + 0.3 && Math.abs(J['shoulder' + U][2] - J['shoulder' + Dn][2]) < 0.04, id + ' shoulders one over the other');
        for (const k of ['pelvis', 'shoulderC', 'head', 'knee' + Dn, 'ankle' + Dn, 'wristL', 'wristR']) near(d(J[k], J0[k]), 0, 1e-9, id + ' ' + k + ' stays put');
        const lowB = Math.min(...trunk.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowB > -0.0005 && lowB < 0.004, id + ' lies on the floor: ' + lowB); const fd = lowOf(gD); ok(fd > -0.0005 && fd < 0.02, id + ' lower foot on the floor: ' + fd);
        ok(A['knee' + Dn] > 70 && A['knee' + Dn] < 100, id + ' lower knee bent'); ok(A['knee' + U] < 2, id + ' upper leg straight'); ok(Math.abs(A['hip' + U]) < 4, id + ' upper leg in line with the trunk, not in front of it: ' + A['hip' + U]);
        const arm = trunk.filter(q => Math.min(d(q.slice(0, 3), J['elbow' + Dn]), d(q.slice(3, 6), J['elbow' + Dn])) < 0.02), ha = R.dist(arm, J.head) - 0.095; ok(ha > -0.01 && ha < 0.02, id + ' head on the lower arm: ' + ha);
        ok(J['wrist' + Dn][0] > J.head[0] + 0.25 && J['elbow' + Dn][1] < 0.1, id + ' lower arm stretched along the floor under the head');
        const hd = lowOf(U === 'L' ? 1 : 2); ok(hd > -0.0005 && hd < 0.006, id + ' upper hand rests on the floor in front of the chest: ' + hd); ok(J['wrist' + U][2] > 0.2, id + ' in front of the chest');
        ok(J['toe' + U][1] < J['heel' + U][1] + 0.02, id + ' toes a little down, not up'); const lg = R.norm(R.sub(J['ankle' + U], J['hip' + U])), up = deg(Math.asin(lg[1]));
        if (start) ok(Math.abs(up) < 6 && lowOf(gU) > 0.15, id + ' upper leg level at the start, off the lower one: ' + up);
        if (top) { keyTop++; ok(up > 30 && up < 40, id + ' leg raised to 30-40 degrees: ' + up); }
      }
      if (ex.legLower) {
        // leg lowering, lying: one straight leg is held up on the band and does not move; the other goes down toward the floor and back, bent or straight as the level says;
        // the pelvis and the back stay where they are and the working foot never rests on the floor
        const W = ex.legLower, H = W === 'L' ? 'R' : 'L', gW = W === 'L' ? 3 : 4, A0 = R.angles(J0), bent = ex.poses[0].leg[W].knee > 45;
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' pelvis stays'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' back stays'); near(d(J['ankle' + H], J0['ankle' + H]), 0, 1e-9, id + ' held leg stays'); for (const Sd of ['L', 'R']) near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay');
        ok(A['knee' + H] < 3 && A['hip' + H] > 60, id + ' held leg straight and up'); near(A['knee' + W], bent ? 90 : 0, 1e-4, id + ' working knee as the level says');
        const fl = lowOf(gW); ok(fl > 0.01, id + ' working foot never rests: ' + fl);
        if (start) ok(A['hip' + W] > 65 && lowOf(gW) > 0.45, id + ' working leg starts up');
        if (top) { keyTop++; ok(fl < 0.09, id + ' working foot low over the floor: ' + fl); ok(A0['hip' + W] - A['hip' + W] > 40, id + ' the hip does the lowering'); }
      }
      if (ex.rollerThigh) {
        // roller under the front of one thigh: face down on the elbows; that thigh, and only it, lies on the roller, between the knee and the groin;
        // the other knee is set down out to the side, off the roller; the roller rolls half as far as the body travels; hips level
        const T = ex.rollerThigh, O = T === 'L' ? 'R' : 'L', ro = ex.boxes(J)[0], ro0 = ex.boxes(J0)[0], whole = P.slice(0, P.groups[4].to), trunk = P.slice(0, P.groups[0].to);
        ok(ro.cyl && Math.abs(ro.c[1] - ro.h[1]) < 1e-9 && ro.c[2] === ro0.c[2], id + ' roller lies on the floor and rolls straight'); near(ro.c[0] - ro0.c[0], (J.pelvis[0] - J0.pelvis[0]) / 2, 1e-9, id + ' the roller goes half as far as the body');
        const g = R.under(trunk, ro.c[0], J['hip' + T][2]) - (ro.c[1] + ro.h[1]); ok(Math.abs(g) < 0.002, id + ' thigh rests on the roller: ' + g);
        let cut = 9; for (let a = 0; a < 360; a += 20) for (let z = -ro.h[2]; z <= ro.h[2] + 1e-9; z += 0.05) cut = Math.min(cut, R.dist(whole, [ro.c[0] + ro.h[0] * Math.cos(a * Math.PI / 180), ro.c[1] + ro.h[0] * Math.sin(a * Math.PI / 180), ro.c[2] + z])); ok(cut > -0.002, id + ' nothing is inside the roller: ' + cut);
        const s = J['hip' + T][0] - ro.c[0]; ok(s > 0.09 && s < R.B.thigh - 0.06, id + ' roller between the groin and the knee: ' + s); ok(Math.abs(J['knee' + T][1] - J['hip' + T][1]) < 0.02 && A['knee' + T] < 10, id + ' that leg lies straight back');
        const far = Math.min(...[0, 0.25, 0.5, 0.75, 1].map(u => { const q = R.mix(J['hip' + O], J['knee' + O], u); return u === 0 ? 9 : Math.hypot(q[0] - ro.c[0], 0) > ro.h[0] || Math.abs(q[2] - ro.c[2]) > ro.h[2] ? 9 : 0; })); ok(far > 0 && Math.abs(J['knee' + O][2] - ro.c[2]) > ro.h[2] + 0.1, id + ' the other leg is off the roller');
        const kn = R.under(trunk, J['knee' + O][0], J['knee' + O][2]); ok(kn > -0.0005 && kn < 0.006, id + ' the other knee on the floor: ' + kn); ok(Math.abs(J['knee' + O][2] - J['hip' + O][2]) > 0.3 && A['knee' + O] > 70, id + ' bent, knee out to the side');
        ok(Math.abs(J.hipL[1] - J.hipR[1]) < 1e-9 && Math.abs(J.shoulderL[1] - J.shoulderR[1]) < 1e-9, id + ' hips and shoulders level, no rolling onto the side'); ok(J.frames.head.bk[1] > 0.8, id + ' face to the floor');
        for (const Sd of ['L', 'R']) { ok(J['elbow' + Sd][1] < 0.052 && J['wrist' + Sd][1] < 0.05 && J['elbow' + Sd][0] - J['shoulder' + Sd][0] > -0.03 && J['elbow' + Sd][0] - J['shoulder' + Sd][0] < 0.24, id + ' on the elbows, elbows under the shoulders or a little ahead: ' + J['elbow' + Sd][1]); }
        { const p = Math.atan2(J.shoulderC[1] - J.pelvis[1], J.shoulderC[0] - J.pelvis[0]) * 180 / Math.PI; ok(p < 7, id + ' chest low, the lower back is not arched: ' + p); }
        if (start) ok(R.B.thigh - s < 0.12, id + ' starts just above the knee: ' + (R.B.thigh - s));
        if (top) { keyTop++; ok(s < 0.13, id + ' ends at the groin: ' + s); }
      }
      if (ex.rockBack) {
        // adductor rock-back on all fours: hands and the kneeling knee stay where they are, the other leg is straight out to the side with its whole foot on the floor;
        // the hips go back toward the heels about the kneeling knee, the back stays flat
        const O = ex.rockBack, K = O === 'L' ? 'R' : 'L', gO = O === 'L' ? 3 : 4, A0 = R.angles(J0);
        for (const k of ['wristL', 'wristR', 'knee' + K, 'ankle' + K, 'ankle' + O]) near(d(J[k], J0[k]), 0, 1e-6, id + ' ' + k + ' stays put');
        for (const Sd of ['L', 'R']) { const h = lowOf(Sd === 'L' ? 1 : 2); ok(h > -0.0005 && h < 0.004, id + ' palm on the floor: ' + h); }
        const kn = R.under(body, J['knee' + K][0], J['knee' + K][2]); ok(kn > -0.001 && kn < 0.008, id + ' knee on the floor: ' + kn); const fo = lowOf(gO); ok(fo > -0.0005 && fo < 0.004, id + ' side foot flat on the floor: ' + fo);
        ok(A['knee' + O] < 12, id + ' side leg straight: ' + A['knee' + O]); const lg = R.sub(J['ankle' + O], J['hip' + O]); ok(Math.abs(lg[2]) > 0.7 && Math.abs(lg[0]) < 0.3, id + ' it points to the side');
        ok(Math.abs(A.lumbar) < 3 && Math.abs(A.thoracic) < 3, id + ' back flat'); const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.05 && tr[1] < 0.3, id + ' trunk near level');
        if (start) ok(Math.abs(J['hip' + K][0] - J['knee' + K][0]) < 0.01, id + ' starts with the hips over the knee');
        if (top) { keyTop++; ok(J0.pelvis[0] - J.pelvis[0] > 0.2, id + ' hips go back: ' + (J0.pelvis[0] - J.pelvis[0])); ok(A['knee' + K] > 110, id + ' toward the heels: ' + A['knee' + K]); ok(J.pelvis[0] > J['ankle' + K][0] + 0.1, id + ' not past the heels'); }
      }
      if (ex.frog) {
        // the frog: both knees wide on the floor, shins parallel, forearms on the floor; knees, feet, elbows and hands stay put while the hips go back; the back stays flat
        for (const k of ['kneeL', 'kneeR', 'ankleL', 'ankleR', 'elbowL', 'elbowR', 'wristL', 'wristR']) near(d(J[k], J0[k]), 0, 1e-4, id + ' ' + k + ' stays put');
        for (const Sd of ['L', 'R']) { const kn = R.under(body, J['knee' + Sd][0], J['knee' + Sd][2]); ok(kn > -0.001 && kn < 0.008, id + ' knee on the floor: ' + kn); ok(Math.abs(J['knee' + Sd][2]) > 0.35, id + ' knees wide');
          ok(Math.abs(J['ankle' + Sd][2] - J['knee' + Sd][2]) < 0.01 && J['ankle' + Sd][0] < J['knee' + Sd][0] - 0.38, id + ' shins parallel, pointing back'); ok(J['ankle' + Sd][1] < 0.07, id + ' shin on the floor');
          ok(J['elbow' + Sd][1] < 0.052 && J['wrist' + Sd][1] < 0.05 && J['wrist' + Sd][0] > J['elbow' + Sd][0] + 0.2, id + ' forearm on the floor'); const h = lowOf(Sd === 'L' ? 1 : 2); ok(h > -0.0005 && h < 0.006, id + ' hand on the floor: ' + h); }
        ok(Math.abs(A.lumbar) < 3 && Math.abs(A.thoracic) < 3, id + ' back flat'); const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(Math.abs(tr[1]) < 0.12, id + ' trunk level: ' + tr[1]);
        if (start) ok(Math.abs(J.pelvis[0] - J.kneeL[0]) < 0.01, id + ' starts with the hips between the knees');
        if (top) { keyTop++; ok(J0.pelvis[0] - J.pelvis[0] > 0.15, id + ' hips go back'); ok(J.pelvis[1] < J0.pelvis[1] - 0.04, id + ' and sink'); ok(J.pelvis[0] > J.ankleL[0] + 0.1, id + ' not past the heels'); }
      }
      if (ex.horse) {
        // horse stance: feet very wide, turned a little out and flat; the hips sink low between them, the knees go out over the feet, the back stays straight; both sides alike
        for (const Sd of ['L', 'R']) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat: ' + fl);
          ok(Math.abs(J['ankle' + Sd][2]) > 0.42, id + ' very wide'); const out = Math.abs(J['toe' + Sd][2]) - Math.abs(J['heel' + Sd][2]); ok(out > 0.02 && out < 0.12, id + ' feet a little out: ' + out); }
        near(J.kneeL[1], J.kneeR[1], 1e-9, id + ' both sides alike'); near(J.kneeL[2], -J.kneeR[2], 1e-9, id + ' both sides alike'); ok(Math.abs(J.pelvis[2]) < 1e-9, id + ' hips in the middle');
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.97, id + ' back upright: ' + tr[1]); ok(Math.abs(A.lumbar) < 5, id + ' back straight');
        if (start) ok(A.kneeL < 15, id + ' starts standing wide: ' + A.kneeL);
        if (top) { keyTop++; ok(A.kneeL > 80 && A.kneeL < 105, id + ' sinks low: ' + A.kneeL); ok(J.hipL[1] - J.kneeL[1] < 0.1, id + ' thighs near level'); for (const Sd of ['L', 'R']) { ok(Math.abs(J['knee' + Sd][2] - J['ankle' + Sd][2]) < 0.05, id + ' knee out over the foot: ' + (J['knee' + Sd][2] - J['ankle' + Sd][2])); ok(J['knee' + Sd][0] < J['toe' + Sd][0] + 0.01 && J['knee' + Sd][0] > J['heel' + Sd][0], id + ' knee not past the toes'); } }
      }
      if (ex.sideLunge) {
        // shallow side lunge with support: wide stance, both feet flat and still; the weight goes onto one leg, which bends a little with its heel down, the other leg stays straight;
        // the back stays straight and one hand rests on the chair's back
        const Bn = ex.sideLunge, St = Bn === 'L' ? 'R' : 'L', sg = Bn === 'L' ? 1 : -1, back = ex.boxes[1];
        for (const Sd of ['L', 'R']) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat, heel down: ' + fl); ok(Math.abs(J['ankle' + Sd][2]) > 0.3, id + ' wide stance'); }
        near(d(J['wrist' + St], J0['wrist' + St]), 0, 1e-9, id + ' hand stays on the chair'); const H = J['hand' + St], pm = R.add(H.wrist, R.mul(H.fwd, 0.06)); ok(Math.abs(pm[0] - back.c[0]) < 0.06 && Math.abs(pm[2] - back.c[2]) < back.h[2] && Math.abs(lowOf(St === 'L' ? 1 : 2) - ex.railTop) < 0.012, id + ' palm on the top of the chair back: ' + (lowOf(St === 'L' ? 1 : 2) - ex.railTop));
        ok(A['knee' + St] < (top ? 10 : 13), id + ' the other leg stays straight: ' + A['knee' + St]); const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.99, id + ' back upright'); ok(Math.abs(A.lumbar) < 4, id + ' back straight');
        ok(R.dist(P.slice(0, P.groups[4].to), [back.c[0] - back.h[0], 0.6, 0]) > 0.05, id + ' clear of the chair');
        if (start) ok(Math.abs(J.pelvis[2]) < 1e-9 && A['knee' + Bn] < 15, id + ' starts in the middle on straight legs');
        if (top) { keyTop++; ok(sg * J.pelvis[2] > 0.08, id + ' weight goes onto the bending leg'); ok(A['knee' + Bn] > 35 && A['knee' + Bn] < 60, id + ' a shallow bend: ' + A['knee' + Bn]); ok(J['knee' + Bn][0] < J['toe' + Bn][0] + 0.01, id + ' knee not past the toes'); }
      }
      if (ex.cossack) {
        // cossack squat: a very wide stance; the body goes down onto one leg whose foot stays flat with the heel down, the other leg stays straight and turns on its heel until the toes point up;
        // then the other side; the back stays straight
        const Bn = J.spec.moving, St = Bn === 'L' ? 'R' : 'L', sg = Bn === 'L' ? 1 : -1, gB = Bn === 'L' ? 3 : 4, gS = Bn === 'L' ? 4 : 3;
        near(d(J['ankle' + Bn], J0['ankle' + Bn]), 0, 1e-3, id + ' the foot under the body stays'); const fb = lowOf(gB); ok(fb > -0.0005 && fb < 0.004 && J['heel' + Bn][1] < 0.06, id + ' flat, heel on the floor: ' + fb);
        const fs = lowOf(gS); ok(fs > -0.0005 && fs < 0.004, id + ' the other foot touches the floor: ' + fs); ok(d(J['ankle' + St], J0['ankle' + St]) < 0.06, id + ' and stays in its place');
        ok(A['knee' + St] < (top ? 10 : 13), id + ' the other leg stays straight: ' + A['knee' + St]); ok(Math.abs(A.lumbar) < 5 && Math.abs(A.thoracic) < 5, id + ' back straight'); ok(Math.abs(J0.ankleL[2]) > 0.5, id + ' very wide stance');
        if (start) { ok(Math.abs(J.pelvis[2]) < 1e-9, id + ' starts in the middle'); ok(R.norm(R.sub(J.shoulderC, J.pelvis))[1] > 0.99, id + ' upright'); }
        if (top) { keyTop++; keySide[Bn] = sg; ok(sg * J.pelvis[2] > 0.2, id + ' over the bent leg'); ok(A['knee' + Bn] > 100 && A['knee' + Bn] < 135, id + ' deep: ' + A['knee' + Bn]); ok(J.pelvis[1] < 0.56, id + ' hips low: ' + J.pelvis[1]);
          ok(J['toe' + St][1] > J['heel' + St][1] + 0.1, id + ' toes of the straight leg point up'); ok(J['heel' + St][1] < 0.08, id + ' on its heel'); ok(J['knee' + Bn][0] < J['toe' + Bn][0] + 0.06, id + ' knee over the foot: ' + (J['knee' + Bn][0] - J['toe' + Bn][0])); ok(Math.abs(J['knee' + Bn][2] - J['ankle' + Bn][2]) < 0.1, id + ' knee in line with the foot'); }
      }
      if (ex.sit9090) {
        // 90/90 sit with transitions: the pelvis and the heels stay put; both knees swing from the floor on one side, over the top, to the floor on the other side;
        // at each end one thigh points forward with its shin across, the other points to the side; the trunk stays tall
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' sits still'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk still'); const lowB = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowB > -0.0005 && lowB < 0.004, id + ' sits on the floor: ' + lowB);
        for (const Sd of ['L', 'R']) { ok(Math.hypot(J['ankle' + Sd][0] - J0['ankle' + Sd][0], J['ankle' + Sd][2] - J0['ankle' + Sd][2]) < 1e-9, id + ' heels stay in their places'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot touches the floor: ' + fl); ok(A['knee' + Sd] > 75 && A['knee' + Sd] < 100, id + ' knee near a right angle: ' + A['knee' + Sd]); }
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(ex.handsBehind ? tr[1] > 0.9 && tr[0] < -0.1 : tr[1] > 0.995, id + ' trunk tall' + (ex.handsBehind ? ', leaning back on the hands a little' : ''));
        if (ex.handsBehind) for (const Sd of ['L', 'R']) { const h = lowOf(Sd === 'L' ? 1 : 2); ok(h > -0.0005 && h < 0.004, id + ' palm on the floor: ' + h); ok(J['wrist' + Sd][0] < J.pelvis[0] - 0.15, id + ' behind the body'); near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay'); }
        else for (const Sd of ['L', 'R']) ok(lowOf(Sd === 'L' ? 1 : 2) > 0.25, id + ' hands off the floor');
        if (start || top) { const sd = start ? -1 : 1, F = sd > 0 ? 'R' : 'L', Si = sd > 0 ? 'L' : 'R';   // knees to the right at the start, to the left at the top
          for (const Sd of ['L', 'R']) { const kn = R.under(body, J['knee' + Sd][0], J['knee' + Sd][2]); ok(kn > -0.001 && kn < 0.012, id + ' knee down: ' + kn); }
          const tf = R.norm(R.sub(J['knee' + F], J['hip' + F])), ts = R.norm(R.sub(J['knee' + Si], J['hip' + Si])), sf = R.norm(R.sub(J['ankle' + F], J['knee' + F])), ss = R.norm(R.sub(J['ankle' + Si], J['knee' + Si]));
          ok(tf[0] > 0.9, id + ' one thigh points forward: ' + tf[0]); ok(Math.abs(sf[2]) > 0.9, id + ' its shin lies across'); ok(sd * ts[2] > 0.9, id + ' the other thigh points to the side: ' + ts[2]); ok(ss[0] > 0.9, id + ' its shin points forward');
          if (top) keyTop++; }
      }
      if (ex.chamber) {
        // side knee raise at a wall: side-on to the wall with the near hand on it; the far knee rises out to the side to hip height and holds; the standing leg is tall, the trunk upright
        const Up = ex.chamber, St = Up === 'L' ? 'R' : 'L', sg = Up === 'L' ? 1 : -1, wall = ex.boxes[0], face = wall.c[2] + wall.h[2];
        near(d(J['ankle' + St], J0['ankle' + St]), 0, 1e-9, id + ' standing foot stays'); const fl = lowOf(St === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' standing foot flat: ' + fl); ok(A['knee' + St] < 20, id + ' stands tall: ' + A['knee' + St]);
        near(d(J['wrist' + St], J0['wrist' + St]), 0, 1e-9, id + ' hand stays on the wall'); const hp = P.slice(P.groups[St === 'L' ? 1 : 2].from, P.groups[St === 'L' ? 1 : 2].to), gap = Math.min(...hp.map(q => Math.min(q[2] - q[6], q[5] - q[7]))) - face; ok(gap > -0.0005 && gap < 0.012, id + ' palm on the wall: ' + gap);
        ok(J['shoulder' + St][2] - face > 0.12 && J['hip' + St][2] - face > 0.2 && J['elbow' + St][2] - face > 0.05, id + ' trunk and elbow clear of the wall');
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.995, id + ' trunk upright'); ok(Math.abs(A.lumbar) < 4, id + ' lower back does not arch');
        if (start) { const f2 = lowOf(Up === 'L' ? 3 : 4); ok(f2 > -0.0005 && f2 < 0.004, id + ' starts on both feet: ' + f2); }
        if (top) { keyTop++; const kn = J['knee' + Up], hip = J['hip' + Up]; ok(Math.abs(kn[1] - hip[1]) < 0.05, id + ' knee at hip height: ' + (kn[1] - hip[1])); ok(sg * (kn[2] - hip[2]) > 0.35, id + ' knee out to the side: ' + (kn[2] - hip[2])); ok(A['knee' + Up] > 80, id + ' knee bent as before a kick'); }
      }
      if (ex.roundKick) {
        // slow roundhouse kick at a wall: side-on to the wall with the near hand on it, the target straight ahead (+x); the bent knee comes up in front, then the pelvis and the standing foot turn together toward the wall,
        // the foot on its ball, the thigh pointing at the target; then only the knee straightens, the shin swinging level, below the height of the hip, and holds; the trunk stays upright all the way
        const Up = ex.roundKick, St = Up === 'L' ? 'R' : 'L', sg = Up === 'L' ? 1 : -1, wall = ex.boxes[0], face = wall.c[2] + wall.h[2], deg = 180 / Math.PI;
        const head = J => { const e = J['foot' + St].toeDir; return Math.atan2(-sg * e[2], e[0]) * deg; }, pel = J => { const b = J.frames.pelvis.bk; return Math.atan2(sg * b[2], -b[0]) * deg; }, fe = head(J) - head(J0), pe = pel(J) - pel(J0);
        ok(Math.hypot(J['ball' + St][0] - J0['ball' + St][0], J['ball' + St][2] - J0['ball' + St][2]) < 1e-3, id + ' the standing foot turns on its ball'); const fl = lowOf(St === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' standing foot on the floor: ' + fl); ok(A['knee' + St] < 24, id + ' stands tall: ' + A['knee' + St]);
        ok(J['heel' + St][1] - J0['heel' + St][1] < 0.025, id + ' the heel hardly leaves the floor: ' + (J['heel' + St][1] - J0['heel' + St][1]));
        near(d(J['wrist' + St], J0['wrist' + St]), 0, 1e-9, id + ' hand stays on the wall'); const hp = P.slice(P.groups[St === 'L' ? 1 : 2].from, P.groups[St === 'L' ? 1 : 2].to), gap = Math.min(...hp.map(q => Math.min(q[2] - q[6], q[5] - q[7]))) - face; ok(gap > -0.0005 && gap < 0.012, id + ' palm on the wall: ' + gap);
        ok(J['shoulder' + St][2] - face > 0.12 && J['hip' + St][2] - face > 0.2 && J['elbow' + St][2] - face > 0.05, id + ' trunk and elbow clear of the wall');
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.995, id + ' trunk upright: ' + tr[1]); ok(Math.abs(A.lumbar) < 4, id + ' lower back does not arch'); ok(J.frames.chest.ax[1] > 0.995, id + ' chest upright');
        ok(fe > -1e-6 && Math.abs(fe - pe) < 1, id + ' foot, knee and pelvis turn by the same angle: ' + fe + ' ' + pe);
        const kn = J['knee' + Up], hip = J['hip' + Up], an = J['ankle' + Up], th = R.norm(R.sub(kn, hip)), sh = R.norm(R.sub(an, kn)), cap = J.frames.pelvis.bk;
        if (start) { const f2 = lowOf(Up === 'L' ? 3 : 4); ok(f2 > -0.0005 && f2 < 0.004, id + ' starts on both feet: ' + f2); ok(Math.abs(head(J)) < 12, id + ' the standing foot points ahead at the start'); }
        ok(Math.abs(th[2]) < 0.02, id + ' the thigh points at the target, not to a side: ' + th[2]); ok(an[1] < hip[1] + 0.03, id + ' never higher than the hip: ' + (an[1] - hip[1]));
        if (J.k < 0.305) ok(fe < 1e-6, id + ' nothing turns before the knee is up'); if (J.k > 0.31 && J.k < 0.67) ok(A['knee' + Up] > 95 && kn[1] > hip[1] - 0.2, id + ' the knee stays up and bent while the hip turns: ' + (hip[1] - kn[1]));
        if (Math.abs(J.k - 0.31) < 0.02) { kickMid++; ok(kn[0] - hip[0] > 0.35, id + ' the knee comes up in front'); }
        if (J.k >= 0.67) { const K1 = R.pose(ex, T * 0.4); near(d(hip, K1['hip' + Up]), 0, 1e-6, id + ' the hip stays while the knee straightens'); near(d(kn, K1['knee' + Up]), 0, 1e-6, id + ' and the thigh stays'); ok(Math.abs(sh[1]) < 0.42, id + ' the shin swings near the level: ' + sh[1]); ok(sg * sh[2] > -0.02, id + ' on the side away from the wall'); }
        if (Math.abs(J.k - 0.67) < 0.01) ok(Math.abs(sh[1]) < 0.15 && A['knee' + Up] > 90, id + ' at the chamber the shin is level, the heel near the buttock: ' + sh[1]);
        if (top) { keyTop++; near(fe, 90, 1e-6, id + ' the standing foot has turned 90 degrees'); near(pe, 90, 1, id + ' and so has the pelvis'); ok(A['knee' + Up] < 12, id + ' leg straight at the end: ' + A['knee' + Up]); ok(an[0] - hip[0] > 0.7, id + ' toward the target: ' + (an[0] - hip[0])); ok(Math.abs(an[2] - hip[2]) < 0.15, id + ' straight ahead: ' + (an[2] - hip[2]));
          ok(an[1] > 0.5 && an[1] < hip[1] - 0.15, id + ' below hip height, well off the floor: ' + an[1]); ok(J['foot' + St].toeDir[2] * sg < -0.9, id + ' the standing toes point at the wall'); }
      }
      if (ex.copenhagen) {
        // Copenhagen plank on the knee (the rig lies on its right side): the right forearm on the floor with the elbow under the shoulder, the upper (left) knee on the chair seat with its shin along the seat;
        // the hips rise to the line from the shoulder to the knee and do not twist; the lower leg hangs under the seat, or its foot stands on the floor
        const seat = ex.boxes[0], seatTop = seat.c[1] + seat.h[1];
        near(d(J.elbowR, J0.elbowR), 0, 1e-6, id + ' elbow stays'); ok(Math.abs(J.elbowR[0] - J.shoulderR[0]) < (top ? 0.01 : 0.06) && Math.abs(J.elbowR[2] - J.shoulderR[2]) < 0.01, id + ' elbow under the shoulder'); const hl = lowOf(2); ok(hl > -0.0005 && hl < 0.004, id + ' hand on the floor: ' + hl); ok(J.elbowR[1] < 0.06, id + ' forearm on the floor');
        const lg = body.filter(q => q[0] < seat.c[0] + seat.h[0] + 0.05 && q[3] < seat.c[0] + seat.h[0] + 0.05 && q[1] > seatTop - 0.03), gap = Math.min(...lg.map(q => Math.min(q[1] - q[6], q[4] - q[7]))) - seatTop; ok(gap > -0.0005 && gap < 0.006, id + ' knee and shin rest on the seat: ' + gap);
        ok(Math.abs(J.kneeL[0] - seat.c[0]) < seat.h[0] && Math.abs(J.kneeL[2] - seat.c[2]) < seat.h[2], id + ' the knee is over the seat'); ok(Math.abs(J.ankleL[1] - J.kneeL[1]) < 0.02 && J.ankleL[2] < J.kneeL[2] - 0.4, id + ' the shin lies along the seat'); ok(A.kneeL > 75 && A.kneeL < 105, id + ' upper knee bent: ' + A.kneeL);
        ok(Math.abs(J.hipL[2] - J.hipR[2]) < 0.02 && J.hipL[1] > J.hipR[1] + 0.17, id + ' hips stacked, not twisted'); ok(d(J.kneeL, J0.kneeL) < 0.008, id + ' the knee stays on the seat');
        { const low = body.filter(q => { const m = R.mix(q.slice(0, 3), q.slice(3, 6), 0.5), ab = R.sub(J.ankleR, J.kneeR), t = Math.max(0, Math.min(1, R.dot(R.sub(m, J.kneeR), ab) / R.dot(ab, ab))); return R.len(R.sub(m, R.add(J.kneeR, R.mul(ab, t)))) < 0.06; }).concat(P.slice(P.groups[4].from, P.groups[4].to));
          for (const bx of ex.boxes) for (const q of low) for (let u = 0; u <= 1.001; u += 0.125) { const p = R.mix(q.slice(0, 3), q.slice(3, 6), u), e = [0, 1, 2].map(k => Math.abs(p[k] - bx.c[k]) - bx.h[k]), g = Math.hypot(...e.map(x => Math.max(x, 0))) + Math.min(Math.max(...e), 0) - (q[6] + (q[7] - q[6]) * u); ok(g > 0.01, id + ' the lower leg passes clear of the chair: ' + g); } }
        if (ex.copenhagen === 'foot') { const fl = lowOf(4); ok(fl > -0.0005 && fl < 0.004, id + ' lower foot on the floor: ' + fl); ok(Math.hypot(J.ankleR[0] - J0.ankleR[0], J.ankleR[2] - J0.ankleR[2]) < 1e-9, id + ' and stays there'); ok(J.ankleR[0] > seat.c[0] + seat.h[0] + 0.05, id + ' in front of the chair'); }
        else { ok(A.kneeR < 10, id + ' lower leg straight'); if (top) ok(lowOf(4) > 0.12, id + ' lower leg hangs clear of the floor: ' + lowOf(4)); ok(J.ankleR[1] < seatTop - seat.h[1] * 2 - 0.05, id + ' under the seat'); }
        if (start) ok(J.pelvis[1] < R.pose(ex, T * 0.4).pelvis[1] - 0.1, id + ' starts with the hips clearly lower');
        if (top) { keyTop++; const tr = R.norm(R.sub(J.pelvis, J.shoulderC)), th = R.norm(R.sub(J.kneeL, J.hipL)); ok(R.dot(tr, th) > 0.975, id + ' hips in the line from shoulder to knee: ' + R.dot(tr, th)); ok(J.pelvis[1] > 0.42, id + ' hips up: ' + J.pelvis[1]); }
      }
      if (ex.child) {
        // child's pose: knees, feet and hands stay where they are; the hips go back to sit on the heels, the arms end long in front and the forehead comes near the floor
        for (const k of ['kneeL', 'kneeR', 'ankleL', 'ankleR', 'wristL', 'wristR']) near(d(J[k], J0[k]), 0, 1e-4, id + ' ' + k + ' stays put');
        for (const Sd of ['L', 'R']) { const kn = R.under(body, J['knee' + Sd][0], J['knee' + Sd][2]); ok(kn > -0.001 && kn < 0.008, id + ' knee on the floor: ' + kn); ok(J['ankle' + Sd][1] < 0.07, id + ' shin on the floor'); const h = lowOf(Sd === 'L' ? 1 : 2); ok(h > -0.0005 && h < 0.006, id + ' palm on the floor: ' + h); }
        if (top) { keyTop++; ok(Math.abs(J.pelvis[0] - J.ankleL[0]) < 0.09 && J.pelvis[1] < 0.33, id + ' hips sit back over the heels: ' + (J.pelvis[0] - J.ankleL[0])); ok(A.kneeL > 140, id + ' knees folded: ' + A.kneeL); ok(A.elbowL < 25, id + ' arms long: ' + A.elbowL); ok(J.wristL[0] > J.shoulderL[0] + 0.45, id + ' hands far in front');
          const hd = R.under(body, J.head[0] + 0.03, 0); ok(hd < 0.08, id + ' forehead near the floor: ' + hd); ok(J.head[1] < J.pelvis[1] - 0.1, id + ' head below the hips'); }
      }
      if (ex.cobra) {
        // cobra: face down, hands under the shoulders and feet stay put; the arms push the chest up by arching the back while the hips and the legs stay on the floor
        for (const k of ['wristL', 'wristR']) near(d(J[k], J0[k]), 0, 1e-9, id + ' ' + k + ' stays put'); for (const k of ['ankleL', 'ankleR', 'kneeL', 'kneeR']) ok(d(J[k], J0[k]) < 0.012, id + ' ' + k + ' stays on the floor');
        for (const Sd of ['L', 'R']) { const h = lowOf(Sd === 'L' ? 1 : 2); ok(h > -0.0005 && h < 0.006, id + ' palm on the floor: ' + h); const kn = R.under(body, J['knee' + Sd][0], J['knee' + Sd][2]); ok(kn > -0.001 && kn < 0.02, id + ' legs on the floor (the knee itself is slimmer than the thigh): ' + kn); }
        const hipLow = Math.min(...body.filter(q => Math.abs(q[0] - J.pelvis[0]) < 0.12 && Math.abs(q[3] - J.pelvis[0]) < 0.12).map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(hipLow > -0.001 && hipLow < 0.01, id + ' hips stay on the floor: ' + hipLow);
        if (start) ok(J.shoulderC[1] < 0.16, id + ' starts lying flat');
        if (top) { keyTop++; ok(J.shoulderC[1] > J0.shoulderC[1] + 0.18, id + ' chest pushed up: ' + J.shoulderC[1]); ok(A.lumbar < -15 && A.thoracic < -10, id + ' the back arches'); ok(J.head[1] > J.shoulderC[1] + 0.1, id + ' head carried high, neck long'); ok(Math.abs(J.wristL[0] - J0.shoulderL[0]) < 0.2, id + ' hands by the shoulders'); }
      }
      if (ex.fold) {
        // standing forward fold: feet hip-width apart, flat and still; knees a little bent; the trunk goes down with a rounded back and the head and the arms hang freely
        for (const Sd of ['L', 'R']) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat: ' + fl); ok(lowOf(Sd === 'L' ? 1 : 2) > 0.003, id + ' hands hang clear of the floor'); }
        ok(Math.abs(Math.abs(J0.ankleL[2] - J0.ankleR[2]) - 2 * R.B.hipW) < 0.06, id + ' feet hip-width apart');
        if (start) ok(R.norm(R.sub(J.shoulderC, J.pelvis))[1] > 0.99, id + ' starts upright');
        if (top) { keyTop++; ok(A.kneeL > 8 && A.kneeL < 30, id + ' knees a little bent: ' + A.kneeL); ok(J.head[1] < J.pelvis[1] - 0.25, id + ' head hangs below the hips: ' + J.head[1]); ok(A.lumbar > 15 && A.thoracic > 12, id + ' back rounds');
          for (const Sd of ['L', 'R']) { ok(Math.hypot(J['wrist' + Sd][0] - J['shoulder' + Sd][0], J['wrist' + Sd][2] - J['shoulder' + Sd][2]) < 0.07, id + ' arm hangs straight down from the shoulder'); ok(J['wrist' + Sd][1] < J['shoulder' + Sd][1] - 0.45, id + ' arm long'); }
          ok(J.pelvis[0] < J.ankleL[0], id + ' hips go back a little for balance'); }
      }
      if (ex.butterfly) {
        // butterfly: sitting still and tall; the feet lie on their outer edges with the soles together in the middle; the knees fall out to the sides; the hands rest on the feet
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' sits still'); const lowB = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowB > -0.0005 && lowB < 0.004, id + ' sits on the floor: ' + lowB);
        ok(R.norm(R.sub(J.shoulderC, J.pelvis))[1] > 0.995 && Math.abs(A.lumbar) < 4, id + ' back straight and tall');
        const part = g => P.slice(P.groups[g].from, P.groups[g].to), fl = part(3), fr = part(4), feetTop = Math.max(...fl.concat(fr).map(q => Math.max(q[1] + q[6], q[4] + q[7])));
        const inL = Math.min(...fl.map(q => Math.min(q[2] - q[6], q[5] - q[7]))), inR = Math.max(...fr.map(q => Math.max(q[2] + q[6], q[5] + q[7]))); ok(Math.abs(inL) < 0.004 && Math.abs(inR) < 0.004, id + ' soles meet in the middle: ' + inL + ' ' + inR);
        for (const Sd of ['L', 'R']) { const g = Sd === 'L' ? 3 : 4, f = lowOf(g); ok(f > -0.0005 && f < 0.004, id + ' foot on the floor: ' + f); ok(Math.hypot(J['ankle' + Sd][0] - J0['ankle' + Sd][0], J['ankle' + Sd][2] - J0['ankle' + Sd][2]) < 1e-9, id + ' feet stay');
          near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay'); const feet = fl.concat(fr), h = Math.min(...part(Sd === 'L' ? 1 : 2).map(q => Math.min(R.dist(feet, [q[0], q[1], q[2]]) - q[6], R.dist(feet, [q[3], q[4], q[5]]) - q[7]))); ok(h > -0.002 && h < 0.012, id + ' hand rests on the feet: ' + h); ok(J['ankle' + Sd][0] - J.pelvis[0] < 0.45, id + ' heels drawn in'); }
        near(J.kneeL[1], J.kneeR[1], 1e-6, id + ' both knees alike'); ok(J.kneeL[2] > 0.3 && J.kneeR[2] < -0.3, id + ' knees out to the sides');
        if (top) { keyTop++; ok(J.kneeL[1] < J0.kneeL[1] - 0.1, id + ' knees fall: ' + J.kneeL[1]); ok(J.kneeL[1] < 0.26 && J.kneeL[2] > 0.42, id + ' knees low and wide'); ok(R.under(body, J.kneeL[0], J.kneeL[2]) > 0.05, id + ' not forced down to the floor'); }
      }
      if (ex.deepSquat) {
        // deep squat: feet flat and still with the heels down, hips low between them, knees wide; palms together in front of the chest, each elbow against the inside of its knee; the back long
        const seg = (p, a, b) => { const ab = R.sub(b, a), t = Math.max(0, Math.min(1, R.dot(R.sub(p, a), ab) / R.dot(ab, ab))); return R.len(R.sub(p, R.add(a, R.mul(ab, t)))); };
        for (const Sd of ['L', 'R']) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat, heel down: ' + fl); }
        near(J.wristL[2], -J.wristR[2], 1e-9, id + ' hands in the middle'); const hl = P.slice(P.groups[1].from, P.groups[1].to), hr = P.slice(P.groups[2].from, P.groups[2].to), gap = Math.min(...hl.map(q => Math.min(R.dist(hr, [q[0], q[1], q[2]]) - q[6], R.dist(hr, [q[3], q[4], q[5]]) - q[7]))); ok(gap > -0.003 && gap < 0.012, id + ' palms together: ' + gap);
        ok(Math.abs(A.lumbar) < 10 && Math.abs(A.thoracic) < 8, id + ' back long');
        for (const Sd of ['L', 'R']) for (const fr of [0, 0.25, 0.5]) { ok(seg(R.mix(J['elbow' + Sd], J['wrist' + Sd], fr), J['hip' + Sd], J['knee' + Sd]) > 0.085 && seg(R.mix(J['elbow' + Sd], J['shoulder' + Sd], fr), J['hip' + Sd], J['knee' + Sd]) > 0.085, id + ' arm does not pass through the thigh'); ok(seg(R.mix(J['elbow' + Sd], J['wrist' + Sd], fr), J['knee' + Sd], J['ankle' + Sd]) > 0.075, id + ' arm clear of the shin'); }
        if (top) { keyTop++; ok(J.pelvis[1] < 0.34 && J.pelvis[1] < J.kneeL[1] - 0.1, id + ' hips low, below the knees: ' + J.pelvis[1]); ok(A.kneeL > 130, id + ' knees deep: ' + A.kneeL); ok(J.kneeL[2] > 0.33 && J.kneeR[2] < -0.33, id + ' knees wide');
          for (const Sd of ['L', 'R']) { const sg = Sd === 'L' ? 1 : -1, e = seg(J['elbow' + Sd], J['hip' + Sd], J['knee' + Sd]); ok(e < 0.125 && sg * (J['knee' + Sd][2] - J['elbow' + Sd][2]) > 0.05, id + ' elbow against the inside of the knee: ' + e); }
          ok(R.norm(R.sub(J.shoulderC, J.pelvis))[1] > 0.85, id + ' trunk tall'); }
      }
      if (ex.chairFold) {
        // fold with support: feet flat and hands on the chair back stay put; the hips go back, the trunk comes level and the chest sinks between long arms
        const back = ex.boxes[1];
        for (const Sd of ['L', 'R']) { near(d(J['ankle' + Sd], J0['ankle' + Sd]), 0, 1e-9, id + ' feet stay'); const fl = lowOf(Sd === 'L' ? 3 : 4); ok(fl > -0.0005 && fl < 0.004, id + ' foot flat: ' + fl);
          near(d(J['wrist' + Sd], J0['wrist' + Sd]), 0, 1e-9, id + ' hands stay'); const H = J['hand' + Sd], pm = R.add(H.wrist, R.mul(H.fwd, 0.06)); ok(Math.abs(pm[0] - back.c[0]) < 0.06 && Math.abs(pm[2] - back.c[2]) < back.h[2] && Math.abs(lowOf(Sd === 'L' ? 1 : 2) - ex.railTop) < 0.012, id + ' palm on the top of the chair back: ' + (lowOf(Sd === 'L' ? 1 : 2) - ex.railTop)); }
        ok(R.dist(P.slice(0, P.groups[0].to).filter(q => q[1] < 1.5), [back.c[0] - back.h[0], 0.6, 0]) > 0.05, id + ' clear of the chair');
        if (top) { keyTop++; const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(Math.abs(tr[1]) < 0.2, id + ' trunk level: ' + tr[1]); ok(J.pelvis[0] < J.ankleL[0] - 0.08, id + ' hips behind the heels'); ok(A.kneeL < 20, id + ' legs long: ' + A.kneeL); ok(A.elbowL < 25, id + ' arms long: ' + A.elbowL);
          ok(J.shoulderL[1] < J.wristL[1] - 0.03, id + ' chest sinks below the hands: ' + (J.shoulderL[1] - J.wristL[1])); ok(A.thoracic < -5, id + ' upper back opens'); ok(Math.abs(J.head[1] - J.shoulderC[1]) < 0.12, id + ' head between the arms'); }
      }
      if (ex.wristsBack) {
        // forearm stretch on all fours: knees, feet and hands stay put; the hands are turned round with the fingers pointing to the knees and the palms flat; the hips go back and the long arms lean back with them
        for (const k of ['kneeL', 'kneeR', 'ankleL', 'ankleR', 'wristL', 'wristR']) near(d(J[k], J0[k]), 0, 1e-4, id + ' ' + k + ' stays put');
        for (const Sd of ['L', 'R']) { const h = lowOf(Sd === 'L' ? 1 : 2); ok(h > -0.0005 && h < 0.004, id + ' palm flat on the floor: ' + h); ok(J['hand' + Sd].fwd[0] < -0.95, id + ' fingers point to the knees'); ok(A['elbow' + Sd] < 15, id + ' arms long: ' + A['elbow' + Sd]);
          const kn = R.under(body, J['knee' + Sd][0], J['knee' + Sd][2]); ok(kn > -0.001 && kn < 0.008, id + ' knee on the floor: ' + kn); }
        ok(Math.abs(A.lumbar) < 3 && Math.abs(A.thoracic) < 3, id + ' back flat');
        if (start) ok(Math.abs(J.pelvis[0] - J.kneeL[0]) < 0.01 && Math.abs(J.shoulderL[0] - J.wristL[0]) < 0.06, id + ' starts on all fours, shoulders over the hands');
        if (top) { keyTop++; ok(J.pelvis[0] < J0.pelvis[0] - 0.08, id + ' hips go back: ' + (J.pelvis[0] - J0.pelvis[0])); ok(J.shoulderL[0] < J.wristL[0] - 0.07, id + ' the arms lean back over the turned hands: ' + (J.shoulderL[0] - J.wristL[0])); }
      }
      if (ex.seatedHam) {
        // seated hamstring stretch: sitting still; one leg straight in front on its heel with the toes up, the other bent with its sole against the straight leg's thigh and the knee out to the side;
        // the trunk leans from the hips with a long back; the hands rest on the straight leg and slide down it
        const St = ex.seatedHam, Bn = St === 'L' ? 'R' : 'L', sg = St === 'L' ? 1 : -1, part = g => P.slice(P.groups[g].from, P.groups[g].to), gS = St === 'L' ? 3 : 4, gB = St === 'L' ? 4 : 3;
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' sits still'); const lowB = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(lowB > -0.0005 && lowB < 0.008, id + ' sits on the floor: ' + lowB);
        ok(A['knee' + St] < 10, id + ' one leg straight: ' + A['knee' + St]); ok(J['toe' + St][1] > J['heel' + St][1] + 0.15, id + ' its toes point up'); ok(A['knee' + Bn] > 110, id + ' the other leg bent'); ok(-sg * (J['knee' + Bn][2] - J['hip' + Bn][2]) > 0.25, id + ' its knee out to the side');
        for (const g of [3, 4]) { const f = lowOf(g); ok(f > -0.0005 && f < 0.004, id + ' foot on the floor: ' + f); } for (const k of ['ankleL', 'ankleR']) ok(d(J[k], J0[k]) < 1e-3, id + ' ' + k + ' stays');
        const leg = body.filter(q => sg * q[2] > 0.03 && sg * q[5] > 0.03 && q[1] < 0.2 && q[4] < 0.2 && q[0] > J.pelvis[0] + 0.05), gapTo = g => Math.min(...part(g).map(q => Math.min(R.dist(leg, [q[0], q[1], q[2]]) - q[6], R.dist(leg, [q[3], q[4], q[5]]) - q[7])));
        const sole = gapTo(gB); ok(sole > -0.003 && sole < 0.012, id + ' sole against the straight leg: ' + sole); for (const g of [1, 2]) { const h = gapTo(g); ok(h > -0.004 && h < 0.02, id + ' hand rests on the straight leg: ' + h); }
        ok(Math.abs(A.lumbar) < 8 && Math.abs(A.thoracic) < 8, id + ' back long');
        if (top) { keyTop++; const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[0] > 0.4 && tr[1] > 0.8, id + ' leans forward from the hips: ' + tr[0]); ok(J.wristL[0] > J0.wristL[0] + 0.15, id + ' hands slide down the leg'); ok(J.wristL[0] > J['knee' + St][0] + 0.1, id + ' past the knee'); }
      }
      if (ex.neckSide) {
        // neck to the side: standing tall and still; the head tilts away from the stretched side, ear toward the shoulder, and the arm of the stretched side reaches straight down; no hand on the head
        const St = ex.neckSide, Ot = St === 'L' ? 'R' : 'L', sg = St === 'L' ? 1 : -1;
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' stands still'); near(d(J.shoulderL, J0.shoulderL), 0, 1e-9, id + ' shoulders stay level'); near(d(J.shoulderR, J0.shoulderR), 0, 1e-9, id + ' shoulders stay level');
        for (const g of [3, 4]) { const f = lowOf(g); ok(f > -0.0005 && f < 0.004, id + ' foot flat: ' + f); } for (const g of [1, 2]) ok(lowOf(g) < 1.0, id + ' no hand near the head');
        if (start) ok(Math.abs(J.head[2]) < 1e-6, id + ' starts with the head in the middle');
        if (top) { keyTop++; ok(-sg * J.head[2] > 0.07, id + ' head tilts away from the stretched side: ' + J.head[2]); ok(Math.abs(J.head[0] - J0.head[0]) < 0.02, id + ' straight to the side, not forward'); ok(J.head[1] > J.shoulderC[1] + 0.12, id + ' not pressed down');
          ok(A['elbow' + St] < 5 && sg * (J['wrist' + St][2] - J['shoulder' + St][2]) > 0.1, id + ' the arm of the stretched side reaches down and a little out'); ok(d(J['wrist' + Ot], J0['wrist' + Ot]) < 1e-9, id + ' the other arm hangs'); }
      }
      if (ex.crossArm) {
        // shoulder across the chest: standing tall and still; one arm lies across the chest at shoulder height, nearly straight; the other hand holds it at the elbow from the front
        const St = ex.crossArm, Ot = St === 'L' ? 'R' : 'L', sg = St === 'L' ? 1 : -1, part = g => P.slice(P.groups[g].from, P.groups[g].to);
        const seg = (p, a, b) => { const ab = R.sub(b, a), t = Math.max(0, Math.min(1, R.dot(R.sub(p, a), ab) / R.dot(ab, ab))); return R.len(R.sub(p, R.add(a, R.mul(ab, t)))); }, mid = q => R.mix(q.slice(0, 3), q.slice(3, 6), 0.5);
        const arm = body.filter(q => Math.min(seg(mid(q), J['shoulder' + St], J['elbow' + St]), seg(mid(q), J['elbow' + St], J['wrist' + St])) < 0.06 && R.len(R.sub(mid(q), J['shoulder' + St])) > 0.1);
        const hold = Math.min(...part(Ot === 'L' ? 1 : 2).map(q => Math.min(R.dist(arm, [q[0], q[1], q[2]]) - q[6], R.dist(arm, [q[3], q[4], q[5]]) - q[7]))); ok(hold > -0.01 && hold < 0.012, id + ' the hand holds the arm: ' + hold);
        ok(d(J['wrist' + Ot], J['elbow' + St]) < 0.14, id + ' at the elbow'); ok(J['wrist' + Ot][0] > J['elbow' + St][0], id + ' from the front');
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' stands still'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk still, shoulders level'); for (const g of [3, 4]) { const f = lowOf(g); ok(f > -0.0005 && f < 0.004, id + ' foot flat: ' + f); }
        ok(Math.abs(J['wrist' + St][1] - J['shoulder' + St][1]) < 0.09 && Math.abs(J['elbow' + St][1] - J['shoulder' + St][1]) < 0.09, id + ' arm at shoulder height, shoulder not lifted');
        if (top) { keyTop++; ok(-sg * J['wrist' + St][2] > 0.25, id + ' the arm reaches across the chest: ' + J['wrist' + St][2]); ok(A['elbow' + St] < 35, id + ' nearly straight: ' + A['elbow' + St]); ok(J['elbow' + St][0] - J.shoulderC[0] < 0.22, id + ' drawn in to the chest: ' + (J['elbow' + St][0] - J.shoulderC[0])); ok(J['elbow' + St][0] < J0['elbow' + St][0] - 0.03, id + ' closer than at the start'); }
      }
      if (ex.overhead) {
        // triceps behind the head: standing tall and still; one elbow points up above the head, its hand lies on the upper back between the shoulder blades; the other hand lies on that elbow from above
        const St = ex.overhead, Ot = St === 'L' ? 'R' : 'L', sg = St === 'L' ? 1 : -1, part = g => P.slice(P.groups[g].from, P.groups[g].to);
        const seg = (p, a, b) => { const ab = R.sub(b, a), t = Math.max(0, Math.min(1, R.dot(R.sub(p, a), ab) / R.dot(ab, ab))); return R.len(R.sub(p, R.add(a, R.mul(ab, t)))); }, mid = q => R.mix(q.slice(0, 3), q.slice(3, 6), 0.5);
        const onArm = (q, Sd) => Math.min(seg(mid(q), J['shoulder' + Sd], J['elbow' + Sd]), seg(mid(q), J['elbow' + Sd], J['wrist' + Sd])) < 0.06 && R.len(R.sub(mid(q), J['shoulder' + Sd])) > 0.1;
        const arm = body.filter(q => onArm(q, St)), trunk = body.filter(q => !onArm(q, 'L') && !onArm(q, 'R') && Math.min(q[1], q[4]) > J.pelvis[1] && R.len(R.sub(mid(q), J.shoulderL)) > 0.09 && R.len(R.sub(mid(q), J.shoulderR)) > 0.09);
        const gap = (A2, B2) => Math.min(...A2.map(q => Math.min(R.dist(B2, [q[0], q[1], q[2]]) - q[6], R.dist(B2, [q[3], q[4], q[5]]) - q[7])));
        const press = gap(part(Ot === 'L' ? 1 : 2), arm); ok(press > -0.01 && press < 0.012, id + ' the other hand lies on the elbow: ' + press); ok(d(J['wrist' + Ot], J['elbow' + St]) < 0.16 && J['wrist' + Ot][1] > J['elbow' + St][1], id + ' from above');
        const onBack = gap(part(St === 'L' ? 1 : 2), trunk); ok(onBack > -0.012 && onBack < 0.012, id + ' the hand lies on the upper back: ' + onBack);
        ok(Math.abs(J['wrist' + St][2]) < 0.11 && J['wrist' + St][0] < J.shoulderC[0] - 0.1 && Math.abs(J['wrist' + St][1] - J.shoulderC[1]) < 0.12, id + ' between the shoulder blades');
        ok(J['elbow' + St][1] > J.head[1] + 0.03, id + ' elbow above the head: ' + (J['elbow' + St][1] - J.head[1])); ok(A['elbow' + St] > 120, id + ' arm folded');
        for (const Sd of ['L', 'R']) ok(seg(J.head, J['elbow' + Sd], J['wrist' + Sd]) > 0.15 && seg(J.head, J['shoulder' + Sd], J['elbow' + Sd]) > 0.15, id + ' arms clear of the head');
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' stands still'); near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' trunk still'); for (const g of [3, 4]) { const f = lowOf(g); ok(f > -0.0005 && f < 0.004, id + ' foot flat: ' + f); }
        if (top) { keyTop++; ok(sg * J['elbow' + St][2] < sg * J0['elbow' + St][2] - 0.03, id + ' the elbow is drawn toward the head'); ok(J['wrist' + St][1] < J0['wrist' + St][1] - 0.02, id + ' the hand slides down the back'); }
      }
      if (ex.wallBiceps) {
        // biceps at a wall: standing beside the wall; one arm reaches straight back at shoulder height, its palm flat on the wall with the fingers pointing back and the thumb up; the trunk turns away from that arm
        const St = ex.wallBiceps, Ot = St === 'L' ? 'R' : 'L', sg = St === 'L' ? 1 : -1, wall = ex.boxes[0], face = wall.c[2] - sg * wall.h[2], H = J['hand' + St];
        near(d(J['wrist' + St], J0['wrist' + St]), 0, 1e-9, id + ' hand stays on the wall'); const hp = P.slice(P.groups[St === 'L' ? 1 : 2].from, P.groups[St === 'L' ? 1 : 2].to), gap = sg * face - Math.max(...hp.map(q => Math.max(sg * q[2] + q[6], sg * q[5] + q[7]))); ok(gap > -0.0005 && gap < 0.012, id + ' palm on the wall: ' + gap);
        ok(H.fwd[0] < -0.95, id + ' fingers point back'); ok(sg * R.cross(H.fwd, H.palm)[1] > 0.95, id + ' thumb up'); ok(Math.abs(J['wrist' + St][1] - J['shoulder' + St][1]) < 0.08, id + ' at shoulder height'); ok(J['wrist' + St][0] < J.pelvis[0] - 0.35, id + ' behind the body');
        near(d(J.pelvis, J0.pelvis), 0, 1e-9, id + ' stands still'); for (const g of [3, 4]) { const f = lowOf(g); ok(f > -0.0005 && f < 0.004, id + ' foot flat: ' + f); } ok(sg * (face - J['shoulder' + St][2]) > 0.06, id + ' shoulder clear of the wall');
        if (start) ok(Math.abs(J.shoulderL[0] - J.shoulderR[0]) < 1e-6, id + ' starts square');
        if (top) { keyTop++; ok(J['shoulder' + St][0] > J['shoulder' + Ot][0] + 0.1, id + ' the trunk turns away from the arm: ' + (J['shoulder' + St][0] - J['shoulder' + Ot][0])); ok(A['elbow' + St] < 15, id + ' arm straight: ' + A['elbow' + St]); ok(R.norm(R.sub(J.shoulderC, J.pelvis))[1] > 0.99, id + ' stays tall'); }
      }
      if (ex.halfKneel) {
        // half kneeling hip flexor stretch: that knee and shin stay on the floor, the other foot stands flat in front, the trunk is upright; the hips travel forward so that the kneeling hip opens
        const K = ex.halfKneel, Fr = K === 'L' ? 'R' : 'L', gK = K === 'L' ? 3 : 4, gF = K === 'L' ? 4 : 3, A0 = R.angles(J0);
        const kn = R.under(body, J['knee' + K][0], J['knee' + K][2]); ok(kn > -0.001 && kn < 0.008, id + ' knee on the floor: ' + kn); near(d(J['knee' + K], J0['knee' + K]), 0, 0.012, id + ' knee does not slide');
        ok(lowOf(gK) > -0.0005 && lowOf(gK) < 0.006 && J['ankle' + K][0] < J['knee' + K][0] - 0.35, id + ' back foot lies on the floor behind the knee'); ok(lowOf(gF) > -0.0005 && lowOf(gF) < 0.004 && J['ankle' + Fr][0] > J['knee' + K][0] + 0.45, id + ' front foot flat, well in front');
        const tr = R.norm(R.sub(J.shoulderC, J.pelvis)); ok(tr[1] > 0.99, id + ' trunk upright: ' + tr[1]); ok(A.lumbar > -5 && A.lumbar < 9, id + ' lower back does not arch: ' + A.lumbar); if (J.k < 0.4) ok(Math.abs(J.pelvis[0] - J0.pelvis[0]) < 1e-9, id + ' the hips wait until the pelvis is tucked'); if (J.k > 0.4) ok(A.lumbar > 7, id + ' the pelvis stays tucked');
        ok(A['knee' + Fr] > 55 && A['knee' + Fr] < 100 && J['knee' + Fr][0] < J['toe' + Fr][0], id + ' front knee bent, not past the toes: ' + A['knee' + Fr]);
        for (const Sd of ['L', 'R']) { const w = J['wrist' + Sd], h = J['hip' + Sd]; ok(d(w, h) < 0.16 && w[1] > h[1] && Math.abs(w[2]) > Math.abs(h[2]), id + ' hands on the hips: ' + d(w, h)); }
        if (start) ok(Math.abs(A['hip' + K]) < 8, id + ' starts with the thigh upright');
        if (top) { keyTop++; ok(A['hip' + K] < -14 && A['hip' + K] > -30, id + ' kneeling hip opens: ' + A['hip' + K]); ok(J.pelvis[0] - J0.pelvis[0] > 0.1, id + ' hips move forward'); ok(J.pelvis[0] > J['knee' + K][0] + 0.08, id + ' hips in front of the knee'); }
      }
      if (ex.calf) {
        // calf raises: the body stays straight and upright and goes up on the balls of the feet, the toes stay on the floor
        for (const Sd of ex.calf === 'both' ? ['L', 'R'] : [ex.calf]) {
          near(d(J['ball' + Sd], J0['ball' + Sd]), 0, 0.003, id + ' ball of the foot stays'); const low = lowOf(Sd === 'L' ? 3 : 4); ok(low > -0.0005 && low < 0.004, id + ' toes on the floor: ' + low); ok(A['knee' + Sd] < 8, id + ' standing knee straight: ' + A['knee' + Sd]);
          if (start) ok(J['heel' + Sd][1] < 0.05, id + ' heel down at the start'); if (top) ok(J['heel' + Sd][1] - J0['heel' + Sd][1] > 0.06, id + ' heel high at the top: ' + (J['heel' + Sd][1] - J0['heel' + Sd][1]));
          ok(J.pelvis[0] > J['heel' + Sd][0] && J.pelvis[0] < J['toe' + Sd][0], id + ' weight over the foot');
        }
        ok(J.frames.pelvis.ax[1] > 0.99 && Math.abs(A.lumbar) < 8 && Math.abs(A.thoracic) < 8, id + ' stands straight'); if (top) keyTop++;
        if (ex.calf !== 'both') { const O = ex.calf === 'L' ? 'R' : 'L', W = ex.boxes[0]; ok(lowOf(O === 'L' ? 3 : 4) > 0.08, id + ' the other foot over the floor'); near(d(J['wrist' + O], J0['wrist' + O]), 0, 1e-9, id + ' hand stays on the wall');
          J['hand' + O].fingers.forEach(Fg => { const g = W.c[0] - W.h[0] - Fg.pts[3][0] - Fg.r; ok(g > -0.004 && g < 0.03, id + ' fingers on the wall: ' + g); }); ok(A['elbow' + O] > 10 && A['elbow' + O] < 80, id + ' arm to the wall bent easily: ' + A['elbow' + O]);
          P.slice(0, P.groups[4].to).forEach(q => ok(Math.max(q[0] + q[6], q[3] + q[7]) < W.c[0] - W.h[0] + 0.012, id + ' nothing passes through the wall')); }
        if (ex.holds) { const g = P.groups[5], hd = P[g.from], Sd = ex.holds[0].hand, mid = R.mix(hd.slice(0, 3), hd.slice(3, 6), 0.5);
          ok(P[g.from][8] === 7 && g.to - g.from === 3, id + ' a dumbbell'); ok(d(mid, J['wrist' + Sd]) < 0.11, id + ' dumbbell in the hand'); ok(mid[1] < J.pelvis[1] && Math.abs(hd[1] - hd[4]) < 0.03, id + ' it hangs level beside the thigh');
          J['hand' + Sd].fingers.forEach(Fg => { const q = Fg.pts[3], ax = R.norm(R.sub(hd.slice(3, 6), hd.slice(0, 3))), r = R.sub(q, mid), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); ok(off < 0.04, id + ' fingers closed on the handle: ' + off); });
          P.slice(g.from + 1, g.to).forEach(q => { const c = R.dist(body, q.slice(0, 3)) - q[6]; ok(c > -0.004, id + ' weight clear of the body: ' + c); }); }
      }
      for (const Sd of ['L', 'R']) { near(d(J['shoulder' + Sd], J['elbow' + Sd]), B.upper, 1e-6, id + ' upper arm'); near(d(J['elbow' + Sd], J['wrist' + Sd]), B.fore, 1e-6, id + ' forearm'); near(d(J['hip' + Sd], J['knee' + Sd]), B.thigh, 1e-6, id + ' thigh'); near(d(J['knee' + Sd], J['ankle' + Sd]), B.shin, 1e-6, id + ' shin'); }
      if (ex.prone) { const low = Math.min(...body.map(q => Math.min(q[1] - q[6], q[4] - q[7]))); ok(low < 0.004, id + ' lies on the mat: ' + low); ok(lowOf(3) < 0.03 && lowOf(4) < 0.03, id + ' feet lie on the mat'); near(d(J.kneeL, J0.kneeL), 0, 1e-9, id + ' legs stay'); }
      if (fam === 'yw') { ok(lowOf(1) > 0.03 && lowOf(2) > 0.03, id + ' hands stay over the floor'); ok(J.head[1] < 0.2, id + ' forehead low: ' + J.head[1]); near(J.wristL[1], J.wristR[1], 1e-9, id + ' both arms together');
        if (start) { ok(A.elbowL < 10, id + ' arms straight in the Y'); ok(J.wristL[0] > J.shoulderL[0] + 0.35 && Math.abs(J.wristL[2]) > Math.abs(J.shoulderL[2]) + 0.15, id + ' arms forward and apart: a Y'); }
        if (top) { keyTop++; ok(A.elbowL > 100, id + ' elbows bent in the W'); ok(J.elbowL[0] < J.shoulderL[0] - 0.1 && Math.abs(J.elbowL[2]) - B.shW < 0.28, id + ' elbows back at the ribs: ' + (Math.abs(J.elbowL[2]) - B.shW)); ok(J.wristL[0] > J.elbowL[0] + 0.15, id + ' forearms point forward: a W');
          for (const Sd of ['L', 'R']) { const sg = Sd === 'L' ? 1 : -1, ua = Math.acos(R.dot(R.norm(R.sub(J['elbow' + Sd], J['shoulder' + Sd])), R.norm(R.sub(J.pelvis, J.shoulderC)))) / Math.PI * 180, fo = Math.atan2(sg * (J['wrist' + Sd][2] - J['elbow' + Sd][2]), J['wrist' + Sd][0] - J['elbow' + Sd][0]) / Math.PI * 180;
            ok(ua > 20 && ua < 30, id + ' elbows close to the ribs, upper arm to trunk: ' + ua); ok(fo > 25 && fo < 50, id + ' forearms angled out: ' + fo); ok(J['elbow' + Sd][1] > 0.13, id + ' elbows off the floor: ' + J['elbow' + Sd][1]); } } }
      if (fam === 'superman') { const s = S === 'L' ? 1 : -1, dy = (J['shoulder' + S][1] - J['shoulder' + o][1]) * s;
        if (start) ok(Math.abs(J.shoulderL[1] - J.shoulderR[1]) < 1e-9 && J.shoulderC[1] < 0.15, id + ' chest down in the middle');
        if (top) { keyTop++; ok(J.shoulderC[1] - J0.shoulderC[1] > 0.05, id + ' chest up: ' + (J.shoulderC[1] - J0.shoulderC[1])); const tw = Math.abs(J.shoulderL[1] - J.shoulderR[1]); ok(tw > 0.04 && tw < 0.14, id + ' a small twist: ' + tw); keySide[S] = Math.sign(J.shoulderL[1] - J.shoulderR[1]); }
        const C = R.add(R.add(J.head, R.mul(J.frames.head.ax, 0.027)), R.mul(J.frames.head.bk, 0.013)); for (const Sd of ['L', 'R']) J['hand' + Sd].fingers.forEach(Fg => { const g = d(Fg.pts[3], C) - 0.082 - Fg.r; ok(g > -0.02 && g < 0.05, id + ' fingers on the head: ' + g); }); }
      if (fam === 'birddog') { near(d(J.shoulderC, J0.shoulderC), 0, 1e-9, id + ' back does not move'); const sup = o, arm = o, leg = S;   // the leg of the working side and the arm of the other
        near(d(J['wrist' + S], J0['wrist' + S]), 0, 1e-9, id + ' supporting hand stays'); near(d(J['knee' + o], J0['knee' + o]), 0, 1e-9, id + ' supporting knee stays');
        const u = R.under(body, J['knee' + o][0], J['knee' + o][2]); ok(u > -0.0005 && u < 0.004, id + ' supporting knee on the mat: ' + u); ok(Math.abs(J['wrist' + S][0] - J['shoulder' + S][0]) < 0.03, id + ' hand under the shoulder'); ok(Math.abs(J['knee' + o][0] - J['hip' + o][0]) < 0.03, id + ' knee under the hip');
        if (top) { keyTop++; keySide[S] = 1; ok(Math.abs(J['wrist' + arm][1] - J['shoulder' + arm][1]) < 0.08 && J['wrist' + arm][0] > J['shoulder' + arm][0] + 0.5, id + ' arm level with the back, reaching forward'); ok(A['elbow' + arm] < 15, id + ' arm straight');
          ok(Math.abs(J['ankle' + leg][1] - J['hip' + leg][1]) < 0.09 && A['knee' + leg] < 1e-6 && J['ankle' + leg][0] < J['hip' + leg][0] - 0.8, id + ' leg level with the back, straight'); } }
      continue;
    }
    if (ex.kind === 'sideplank') {
      // the side plank: chest to the camera, held by the lower forearm and the lower foot or knee, body straight, free hand on the upper hip
      const F = J.frames, body = P.slice(0, P.groups[0].to), sh = J.shoulderR, el = J.elbowR, w = J.wristR, H = J.handR;
      ok(F.chest.bk[2] < -0.99 && F.chest.lt[1] > 0.9, id + ' lies on the right side, chest forward');
      ok(Math.abs(el[0] - sh[0]) < 0.02 && Math.abs(el[2] - sh[2]) < 0.03, id + ' elbow under the shoulder'); ok(el[1] - 0.041 > -0.0005 && el[1] - 0.041 < 0.008, id + ' elbow rests on the mat: ' + el[1]);
      const fa = R.norm(R.sub(el, w)), tilt = deg(Math.acos(fa[1])); ok(tilt > 86 && tilt < 92, id + ' forearm lies on the mat: ' + tilt.toFixed(1)); ok(H.fwd[2] > 0.97 && Math.abs(H.fwd[1]) < 1e-9, id + ' the supporting hand points the way the chest faces');
      near(d(sh, el), B.upper, 1e-9, id + ' upper arm length'); near(d(el, w), B.fore, 1e-9, id + ' forearm length'); near(d(J.shoulderL, J.elbowL), B.upper, 1e-9, id + ' free upper arm length'); near(d(J.elbowL, J.wristL), B.fore, 1e-9, id + ' free forearm length');
      near(d(J.pelvis, J.shoulderC), B.spine, 1e-9, id + ' spine straight'); ok(A.elbowL < 150 && A.elbowL > 2, id + ' free elbow within its range');
      // one line from the support through the lower hip; the lower shoulder sits only as far off it as the shoulders are wider than the hips
      const sup = ex.knees ? J.kneeR : J.ankleR, ax = R.norm(R.sub(J.hipR, sup)), r = R.sub(J.shoulderR, sup), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); near(off, B.shW - B.hipW, 1e-6, id + ' body in one line');
      ok(J.pelvis[1] > (ex.knees ? 0.22 : 0.3), id + ' hips high: ' + J.pelvis[1]); ok(J.head[1] > J.shoulderC[1], id + ' head up');
      const grp = P.slice(P.groups[4].from, P.groups[4].to), footLow = Math.min(...grp.map(q => Math.min(q[1] - q[6], q[4] - q[7])));
      if (ex.knees) { near(A.kneeR, ex.kneeBend, 1e-6, id + ' lower knee bent'); near(A.kneeL, ex.kneeBend, 1e-6, id + ' upper knee bent'); const u = R.under(body, J.kneeR[0], J.kneeR[2]); ok(u > -0.0005 && u < 0.006, id + ' lower knee rests on the mat: ' + u);
        ok(d(J.kneeL, J.kneeR) < 0.13 && J.kneeL[1] > J.kneeR[1] + 0.07, id + ' knees one on the other'); ok(footLow > 0, id + ' feet over the mat'); }
      else { near(A.kneeR, 0, 1e-6, id + ' lower leg straight'); near(A.kneeL, 0, 1e-6, id + ' upper leg straight'); ok(footLow > -0.0005 && footLow < 0.006, id + ' lower foot rests on the mat: ' + footLow);
        if (ex.lift) { near(A.hipOutL, ex.lift, 1e-6, id + ' upper leg lifted as far as the level says'); ok(J.ankleL[1] > J.ankleR[1] + 0.35, id + ' upper foot clearly over the lower one'); }
        else ok(d(J.ankleL, J.ankleR) < 0.11 && J.ankleL[1] > J.ankleR[1] + 0.07, id + ' feet one on the other: ' + d(J.ankleL, J.ankleR)); }
      if (ex.armUp) ok(J.wristL[1] > J.shoulderL[1] + 0.45 && Math.abs(J.wristL[0] - J.shoulderL[0]) < 0.2, id + ' free arm points at the ceiling'); else { ok(d(J.wristL, J.hipL) < 0.22, id + ' free hand at the hip'); J.handL.fingers.forEach(Fg => Fg.pts.forEach(q => { const g = R.dist(body, q) - Fg.r; ok(g > -0.012 && g < 0.04, id + ' free hand lies on the hip, not in it: ' + g); })); }
      sideMove = Math.max(sideMove, d(J.pelvis, J0.pelvis), d(J.head, J0.head));
      continue;
    }
    // a level done side by side: the hips and shoulders stay where they are, and the second repetition is the mirror image of the first
    if (sided) {
      near(d(J.pelvis, J0.pelvis), 0, 0.003, id + ' hips do not move: ' + d(J.pelvis, J0.pelvis)); near(d(J.shoulderC, J0.shoulderC), 0, 0.003, id + ' shoulders do not move'); near(J.pelvis[2], 0, 1e-12, id + ' hips do not shift sideways');
      if (t < T - 1e-9 && !ex.breath) mirrored(J, R.pose(ex, t + T), id + ' sides swap');
      near(J.k, R.phase(t % T, ex.tempo), 1e-9, id + ' follows the tempo'); ok(J.spec.moving === (t % (2 * T) < T - 1e-9 ? 'L' : 'R'), id + ' one side in each repetition');
    }
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1, H = J['hand' + S], H0 = J0['hand' + S], el = J['elbow' + S], w = J['wrist' + S], sh = J['shoulder' + S];
      const tapping = !!J.spec.arm[S].free, lifted = !!J.spec.leg[S].lift;
      near(d(sh, el), B.upper, 1e-9, id + ' upper arm length at ' + t); near(d(el, w), B.fore, 1e-9, id + ' forearm length at ' + t);
      near(d(J['ankle' + S], J['knee' + S]), B.shin, 2e-4, id + ' shin length'); near(d(J['knee' + S], J['hip' + S]), B.thigh, 2e-4, id + ' thigh length');
      if (lifted) {
        // the lifted leg stays straight and turns at the hip only; its foot is off the mat, the hip is not pushed past what it can do
        near(angle(J['hip' + S], J['knee' + S], J['ankle' + S]), 180, 1, id + ' lifted knee straight'); near(-A['hip' + S], ex.lift * J.k, 0.6, id + ' the leg lifts as far as the level says: ' + A['hip' + S]);
        const foot = P.slice(P.groups[S === 'L' ? 3 : 4].from, P.groups[S === 'L' ? 3 : 4].to), low = Math.min(...foot.map(q => Math.min(q[1] - q[6], q[4] - q[7])));
        ok(low > -0.0005, id + ' lifted foot over the mat'); liftTop = Math.max(liftTop, low);
      } else {
        near(d(J['ball' + S], J0['ball' + S]), 0, 1e-12, id + ' foot stays planted'); near(d(J['ankle' + S], J0['ankle' + S]), 0, 1e-12, id + ' ankle stays');
        if (knees) {
          // the knee rests on the mat and stays there, bent as far as the line of the body asks
          near(d(J['knee' + S], J0['knee' + S]), 0, 1e-12, id + ' knee stays on its spot'); const u = R.under(P, J['knee' + S][0], J['knee' + S][2]); ok(u > -0.0005 && u < 0.004, id + ' knee rests on the mat: ' + u);
          ok(A['knee' + S] > 10 && A['knee' + S] < 60, id + ' knee bend: ' + A['knee' + S].toFixed(1)); ok(J['hip' + S][1] > J['knee' + S][1] + 0.03, id + ' hips over the knees, off the mat');
        } else near(angle(J['hip' + S], J['knee' + S], J['ankle' + S]), 180, 1, id + ' knee straight');
      }
      if (tapping) {
        // the hand that travels: over the mat, never inside the body; at the top its fingers are at the front of the opposite shoulder
        const O = S === 'L' ? 'R' : 'L', body = P.slice(0, P.groups[0].to); let clear = 9;
        H.fingers.forEach(F => F.pts.forEach(q => { clear = Math.min(clear, R.dist(body, q) - F.r); ok(q[1] > 0.004, id + ' travelling fingers not in the mat: ' + q[1]); }));
        tapClear = Math.min(tapClear, clear); if (J.k > 1 - 1e-9) tapReach = Math.min(tapReach, d(H.fingers[2].pts[3], J['shoulder' + O]));
        const elb = angle(sh, el, w); ok(elb > 30 && elb <= 180, id + ' travelling elbow within its range: ' + elb.toFixed(1)); ok(el[1] > 0.1, id + ' travelling elbow clear of the mat');
        continue;
      }
      near(d(w, J0['wrist' + S]), 0, 1e-12, id + ' palm stays planted');
      // joint limits: the elbow never bends backwards or folds shut, the shoulder is not wrenched behind the back
      const elb = angle(sh, el, w); ok(elb > 35 && elb <= 180, id + ' elbow within its range: ' + elb.toFixed(1));
      if (ex.kind === 'taps') ok(elb > 165, id + ' supporting arm straight: ' + elb.toFixed(1));
      ok(el[1] > 0.04, id + ' elbow above the mat');
      ok(s * el[2] >= B.shW - 0.02, id + ' elbow not tucked under the chest');
      near(H.fwd[1], 0, 1e-12, id + ' palm lies in the plane of the floor'); ok(H.fwd[0] > 0.97, id + ' fingers point forward');
      H.fingers.concat([H.thumb]).forEach((F, fi) => {
        const F0 = fi < 4 ? H0.fingers[fi] : H0.thumb, def = fi < 4 ? R.HAND.fingers[fi] : R.HAND.thumb;
        F.pts.forEach((q, j) => {
          near(d(q, F0.pts[j]), 0, 1e-12, id + ' fingers stay planted');
          ok(q[1] > 0.004 && q[1] < 0.022, id + ' finger joint lies on the mat, not in it and not lifted: ' + q[1]);
          if (j) { near(d(q, F.pts[j - 1]), def.bones[j - 1], 1e-9, id + ' finger bone length'); ok(R.dot(R.sub(q, F.pts[j - 1]), H.fwd) > 0, id + ' finger runs forward'); }
        });
      });
      for (let f = 1; f < 4; f++) { const a = H.fingers[f - 1], b = H.fingers[f]; ok(R.dot(R.sub(b.pts[0], a.pts[0]), H.out) > 0.015, id + ' knuckles in order'); ok(d(a.pts[3], b.pts[3]) > a.r + b.r, id + ' fingertips apart'); ok(d(a.pts[1], b.pts[1]) > (a.r + b.r) * 0.95, id + ' fingers do not run into each other'); }
      ok(R.dot(R.sub(H.thumb.pts[3], H.fingers[0].pts[0]), H.out) < -0.02, id + ' thumb on the inner side'); ok(d(H.thumb.pts[3], H.fingers[0].pts[1]) > 0.03, id + ' thumb clear of the index finger');
      const hand = P.slice(P.groups[S === 'L' ? 1 : 2].from, P.groups[S === 'L' ? 1 : 2].to);
      [H.heel[0], H.fingers[1].pts[0], H.fingers[1].pts[3], H.fingers[3].pts[3], H.thumb.pts[3]].forEach(q => { const u = R.under(hand, q[0], q[2]); ok(u < 0.0045, id + ' palm flat on the mat: ' + u); });
      const ball = J['ball' + S], toe = J['toe' + S], heel = J['heel' + S];
      ok(toe[0] > ball[0] + 0.05 && heel[1] > ball[1] + 0.1 && heel[0] < ball[0], id + ' foot on its toes'); near(d(heel, ball), 0.128, 0.004, id + ' foot length');
      // per exercise
      const fa = R.norm(R.sub(el, w)), tilt = deg(Math.acos(fa[1])), bend = deg(Math.acos(R.dot(fa, H.fwd)));
      if (push) {
        ok(tilt < 35, id + ' forearm near upright: ' + tilt.toFixed(1)); ok(bend > 80 && bend < 125, id + ' wrist angle sane: ' + bend.toFixed(1));
        ok(el[0] <= sh[0] + 1e-9, id + ' elbow behind the shoulder at ' + t); ok(s * H.fwd[2] >= 0, id + ' hand turned out, not in');
      }
      if (plankish) {
        // the forearm lies on the mat with the hand as its continuation, the elbow rests under the shoulder and hardly moves as the figure breathes
        ok(tilt > 86 && tilt < 92, id + ' forearm lies on the mat: ' + tilt.toFixed(1)); ok(bend > 170, id + ' hand continues the forearm: ' + bend.toFixed(1));
        ok(Math.abs(el[0] - sh[0]) < 0.02 && Math.abs(el[2] - sh[2]) < 0.03, id + ' elbow under the shoulder'); maxElbowDrift = Math.max(maxElbowDrift, d(el, J0['elbow' + S]));
        ok(el[1] - 0.041 > -0.0005 && el[1] - 0.041 < 0.008, id + ' elbow rests on the mat: ' + el[1]);
      }
      if (fam === 'pike') {
        ok(bend > 60 && bend < 138, id + ' wrist angle sane: ' + bend.toFixed(1));
        ok(el[0] <= w[0] + 0.02, id + ' elbow does not travel past the hand');
      }
    }
    near(d(J.pelvis, J.shoulderC), B.spine, 1e-9, id + ' spine');
    // the centre line of the legs, taken from a leg that stands (a lifted leg is measured above)
    const St = J.spec.leg.L.lift ? 'R' : 'L', flat = q => [q[0], q[1], 0], ankC = flat(J['ankle' + St]), knC = flat(J['knee' + St]);
    near(d(ankC, knC), B.shin, 1e-4, id + ' shin'); near(d(knC, J.pelvis), B.thigh, 1e-4, id + ' thigh');
    const hip = angle(knC, J.pelvis, J.shoulderC);
    if (knees) {
      // one line from the knees: hips, chest and neck lie on the line from knees to shoulders
      const ax = R.norm(R.sub(J.shoulderC, knC));
      for (const p of [J.pelvis, J.chest, J.neck]) { const r = R.sub(p, knC), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); near(off, 0, 1e-9, id + ' body line from the knees'); }
    } else if (ex.kind !== 'pike') {
      // one line: knees, hips, chest and neck lie on the line from ankles to shoulders
      const ax = R.norm(R.sub(J.shoulderC, ankC));
      for (const p of [knC, J.pelvis, J.chest, J.neck]) { const r = R.sub(p, ankC), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); near(off, 0, 1e-9, id + ' body line'); }
    } else {
      // an upside-down V: the hips are the highest point and well over the shoulders, the bend at the hips stays within what a hip can do
      ok(hip > 60 && hip < 120, id + ' hip angle: ' + hip.toFixed(1)); ok(J.pelvis[1] > J.shoulderC[1] + 0.3, id + ' hips high over the shoulders'); ok(J.pelvis[1] > J.head[1] + 0.3 && J.pelvis[1] > J.kneeC[1], id + ' hips are the top');
      const top = R.add(J.head, R.mul(J.axis, 0.115)); minHead = Math.min(minHead, R.under(trunk, top[0], 0));
      ok(Math.abs(J.head[2]) < 1e-9 && J.head[0] > J.shoulderC[0], id + ' head in the middle, ahead of the shoulders');
    }
    if (push && i % 5 === 0) { let chest = 9; for (let x = J.chest[0] - 0.1; x <= J.chest[0] + 0.14; x += 0.04) for (const z of [0, 0.07]) chest = Math.min(chest, R.under(trunk, x, z)); minChest = Math.min(minChest, chest); maxChest = Math.max(maxChest, chest); }
  }
  if (push) {
    for (const S of ['L', 'R']) { const dx = J0['shoulder' + S][0] - (J0['wrist' + S][0] + 0.05); ok(Math.abs(dx) < 0.03, id + ' palms under the shoulders at the top: ' + dx); }
    ok(minChest > 0.02 && minChest < 0.1, id + ' chest low over the floor: ' + minChest); ok(maxChest > 0.3, id + ' top position: ' + maxChest);
    const Jb = R.pose(ex, ex.tempo[0]), u = R.sub(Jb.elbowL, Jb.shoulderL), ang = deg(Math.atan2(Math.abs(u[2]), Math.abs(u[0])));
    ok(ang > 30 && ang < 60, id + ' elbow angle from the trunk at the bottom: ' + ang.toFixed(1));
    console.log(id, 'chest over floor', minChest.toFixed(3), '..', maxChest.toFixed(3), 'elbow angle', ang.toFixed(1));
  }
  if (plankish) ok(maxElbowDrift < 0.003, id + ' elbows stay put: ' + maxElbowDrift);
  if (ex.kind === 'keyed') { ok(keyTop > 0, id + ' reaches its second pose'); if (ex.alternate) ok(keySide.L != null && keySide.R != null && (fam !== 'superman' || keySide.L === -keySide.R), id + ' both sides in turn'); console.log(id, 'second pose frames', keyTop); }
  if (ex.kind === 'supine') { ok(supTop > 0, id + ' reaches its second pose'); console.log(id, 'lowest foot', supLow === 9 ? 'planted' : supLow.toFixed(3)); }
  if (ex.kind === 'bridge') { ok(bridgeTop > 0 && bridgeRise > 0.18, id + ' reaches the top: ' + bridgeRise); const hold = R.pose(ex, ex.tempo[0] + ex.tempo[1] * 0.5); near(hold.k, 1, 1e-9, id + ' holds at the top for the time the level says'); console.log(id, 'hips rise', bridgeRise.toFixed(3)); }
  if (ex.kind === 'sideplank') { const pa = R.prims(R.pose(ex, 0)), pb = R.prims(R.pose(ex, ex.breath / 2)); let ch = 0; pa.forEach((q, i) => q.forEach((x, j) => { ch = Math.max(ch, Math.abs(x - pb[i][j])); }));
    ok(sideMove < 1e-9 && ch > 0.0005 && ch < 0.006, id + ' it is a hold: only the chest breathes: ' + sideMove + ' ' + ch); near(rest(film, ex.breath), 0, 1e-9, id + ' whole breaths in the loop'); console.log(id, 'breathing sway', sideMove.toFixed(4)); }
  if (ex.kind === 'crunch') { ok(crunchTop > 0.07 && crunchTop < 0.14, id + ' the shoulder blades come off the mat, no more: ' + crunchTop); near(R.pose(ex, ex.tempo[0] + ex.tempo[1] / 2).k, 1, 1e-9, id + ' a stop at the top'); console.log(id, 'shoulders rise', crunchTop.toFixed(3)); }
  if (tri) {
    // the triceps push-up: it starts on the forearms with the elbows under the shoulders and ends on arms that are almost straight, hands where they were
    const Jt = R.pose(ex, ex.tempo[0] + ex.tempo[1] / 2), A0 = R.angles(J0), At = R.angles(Jt);
    for (const S of ['L', 'R']) { const fa = R.norm(R.sub(J0['elbow' + S], J0['wrist' + S])), tilt = deg(Math.acos(fa[1]));
      ok(tilt > 86 && tilt < 92, id + ' starts with the forearm on the mat: ' + tilt.toFixed(1)); ok(Math.abs(J0['elbow' + S][0] - J0['shoulder' + S][0]) < 0.02, id + ' starts with the elbow under the shoulder');
      ok(J0['elbow' + S][1] - 0.041 > -0.0005 && J0['elbow' + S][1] - 0.041 < 0.008, id + ' the elbow rests on the mat at the start'); ok(A0['elbow' + S] > 80, id + ' elbows bent at the start');
      ok(At['elbow' + S] > 5 && At['elbow' + S] < 20, id + ' arms almost straight at the top: ' + At['elbow' + S].toFixed(1)); ok(Jt['elbow' + S][1] > 0.2, id + ' the elbows leave the mat'); }
    ok(Jt.shoulderC[1] > J0.shoulderC[1] + 0.12, id + ' the shoulders rise'); console.log(id, 'elbow at the top', At.elbowL.toFixed(1), 'shoulders', J0.shoulderC[1].toFixed(3), '->', Jt.shoulderC[1].toFixed(3));
  }
  if (plankish && ex.hold) {
    ok(maxElbowDrift < 0.003, id + ' elbows stay put while breathing: ' + maxElbowDrift);
    // it is a hold: nothing but the breath moves, and the breath is small
    let move = 0; for (let i = 0; i <= 60; i++) { const J = R.pose(ex, T * i / 60); move = Math.max(move, d(J.pelvis, J0.pelvis), d(J.head, J0.head)); }
    ok(move > 0.0005 && move < 0.006, id + ' breathes, and only that: ' + move); near(rest(film, ex.breath), 0, 1e-9, id + ' whole breaths in the loop');
    console.log(id, 'elbow drift', maxElbowDrift.toFixed(4), 'breathing sway', move.toFixed(4));
  }
  if (fam === 'pike') {
    const Jb = R.pose(ex, ex.tempo[0]);
    ok(minHead > 0.005 && minHead < 0.08, id + ' the head comes close to the mat and does not hit it: ' + minHead);
    ok(Jb.head[0] > Jb.wristL[0] - 0.12 && Jb.head[0] < Jb.wristL[0] + 0.17, id + ' head between the hands at the bottom: ' + Jb.head[0]);
    ok(J0.pelvis[1] > 0.8, id + ' hips high at the top: ' + J0.pelvis[1]);
    console.log(id, 'head over mat', minHead.toFixed(3), 'hips', J0.pelvis[1].toFixed(2), '->', Jb.pelvis[1].toFixed(2));
  }
  // the film: the look point is in the middle of the picture, cuts fall where the figure repeats, the loop closes on itself
  const cam = R.camera(ex, 0), p = R.project(cam, cam.look, 2); near(p[0], 0.5, 1e-9, 'look point in the middle x'); near(p[1], 0.5, 1e-9, 'look point in the middle y');
  near(rest(film, T), 0, 1e-9, id + ' the film ends on a whole repetition');
  if (lying) {
    const Jb = R.pose(ex, ex.tempo[0] + ex.tempo[1] / 2), Pb = R.prims(Jb), Ab = R.angles(Jb), foot = Pb.slice(Pb.groups[3].from, Pb.groups[3].to);
    ok(lumbarMin > -0.0005 && lumbarMax < 0.003, id + ' the lower back lies on the mat in every frame: ' + lumbarMin + ' .. ' + lumbarMax); ok(bodyMin > -0.0005, id + ' the true surface never goes through the mat: ' + bodyMin);
    ok(overMat(R.prims(J0), J0.head[0] - 0.05, J0.head[0] + 0.12, -0.04, 0.04, 0.02) < 0.004, id + ' the head rests on the mat');
    near(J0.kneeL[0], J0.hipL[0], 0.05, id + ' knees over the hips at the start'); ok(J0.wristL[1] > 0.6 && Math.abs(J0.wristL[0] - J0.shoulderL[0]) < 0.06, id + ' arms point at the ceiling at the start');
    const heel = overMat(foot, Jb.heelL[0] - 0.12, Jb.heelL[0] + 0.2, Jb.heelL[2] - 0.05, Jb.heelL[2] + 0.05, 0.005);
    if (ex.above) { ok(heel > 0.025 && heel < 0.09, id + ' the heel stops over the floor: ' + heel); near(Ab.kneeL, 90, 1e-4, id + ' the knee is still bent at the bottom'); }
    else if (ex.knee[1] === 90) { ok(heel > 0.0002 && heel < 0.003, id + ' the heel only touches the mat: ' + heel); near(Ab.kneeL, 90, 1e-4, id + ' the knee is still bent at the bottom'); }
    else {
      // the straight-leg level: the knee is straight at the bottom, the leg low over the mat and never on it
      near(Ab.kneeL, 0, 1e-3, id + ' the leg is straight at the bottom: ' + Ab.kneeL); ok(heel > 0.03 && heel < 0.1, id + ' the straight leg is low over the mat and does not touch it: ' + heel);
      ok(Jb.ankleL[1] < Jb.hipL[1] + 0.06, id + ' the leg is nearly level'); near(R.angles(R.pose(ex, 0)).kneeL, 90, 1e-4, id + ' it starts with the knee bent over the hip');
    }
    ok(Jb.toeL[1] > Jb.heelL[1] + 0.03, id + ' it is the heel that is lowest, the toes stay up');
    if (ex.armsStill) ok(Jb.wristR[1] > 0.6 && Jb.wristL[1] > 0.6, id + ' the hands stay over the shoulders'); else ok(Ab.shoulderR > 150 && Jb.wristR[0] > Jb.head[0] + 0.25 && Jb.wristR[1] < 0.3, id + ' the arm ends beside the head, low: ' + Ab.shoulderR.toFixed(1));
    near(rest(film, 2 * T), 0, 1e-9, id + ' the film shows both sides'); near(R.pose(ex, ex.tempo[0]).k, 1, 1e-9, id + ' down after the first span of the tempo'); near(R.pose(ex, T - ex.tempo[3]).k, 0, 1e-9, id + ' back up after the third');
    ok(R.pose(ex, 1).k < 0.25, id + ' the way down is the slow part');
    console.log(id, 'lower back over the mat', lumbarMin.toFixed(4), '..', lumbarMax.toFixed(4), 'whole body', bodyMin.toFixed(4), 'heel', heel.toFixed(4), 'hip angle', Ab.hipL.toFixed(1));
  } else if (ex.kind === 'legline') {
    // a cut may fall where the figure is still: on the start pose or while the foot is held up
    ex.shots.forEach(s => { const k = R.pose(ex, s.from).k; ok(Math.abs(k) < 1e-9 || Math.abs(k - 1) < 1e-9, id + ' cuts fall on the start pose or on the held one: ' + k); });
    const Jt = R.pose(ex, ex.tempo[0] + ex.tempo[1] / 2);
    ok(liftTop > 0.08 && liftTop < 0.25, id + ' the foot comes clearly off the floor, not high: ' + liftTop); near(rest(film, 2 * T), 0, 1e-9, id + ' the film shows both legs');
    ok(Jt.spec.leg.L.lift > 0 && !Jt.spec.leg.R.lift, id + ' one foot at a time'); near(rest(film, ex.breath), 0, 1e-9, id + ' whole breaths in the loop');
    console.log(id, 'lifted foot over the mat', liftTop.toFixed(3), 'elbow drift', maxElbowDrift.toFixed(4));
  } else if (ex.cutOnHold) {
    // a long cycle with a long hold at the start pose: a cut may fall anywhere in that hold, the figure is still there
    ex.shots.forEach(s => { const J1 = R.pose(ex, s.from); ok(Math.abs(J1.k) < 1e-9 && d(J1.wristL, J0.wristL) < 1e-9 && d(J1.ankleL, J0.ankleL) < 1e-9, id + ' cuts fall on the start pose: ' + J1.k); });
  } else if (ex.sweep) ex.shots.forEach(s => near(R.pose(ex, s.from).k, 1, 1e-9, id + ' cuts fall on a held side')); else ex.shots.forEach(s => near(rest(s.from, T), 0, 1e-9, id + ' cuts fall on the start pose'));
  if (ex.kind === 'taps') {
    ok(tapClear > -0.012, id + ' the travelling hand never goes into the body: ' + tapClear); ok(tapReach < 0.13, id + ' the fingers reach the opposite shoulder: ' + tapReach);
    near(rest(film, 2 * T), 0, 1e-9, id + ' the film shows both hands');
    console.log(id, 'hand to body', tapClear.toFixed(4), 'middle fingertip to the shoulder joint', tapReach.toFixed(3));
  }
  if (whole.sides) {
    // the film is named by the side a person sees: looking at the body from behind, along the way it faces, its right side is on the right of the picture
    const F = J0.frames.pelvis, fwd = R.mul(F.bk, -1), upr = Math.abs(F.ax[1]) > 0.7, ends = S => J0['hip' + S];
    if (upr) { const cam = { eye: R.add(J0.pelvis, R.mul(fwd, -3)), look: J0.pelvis, fov: 30 }, x = S => R.project(cam, ends(S), 2)[0], S = whole.sides === 'R' ? 'R' : 'L', o = S === 'L' ? 'R' : 'L'; ok(R.shownSide(whole) === (x(S) > x(o) ? 'right' : 'left'), id + ' named by the side that is seen'); }
  }
  /* what "lewa" means in the text of each one-sided stretch: the limb the film is named after has to be that one, and on the person's left in the film without -m */
  const LEFT = { s_zginacz: ['the knee on the floor', (J, S) => -J['knee' + S][1]], r_walek_lezac: ['the knee at the chest', (J, S) => -d(J['knee' + S], J.chest)], r_bok: ['lying on that side', (J, S) => -J['shoulder' + S][1]], k_kopenhaga: ['lying on that side', (J, S) => -J['shoulder' + S][1]],
    k_kopenhaga_stopa: ['lying on that side', (J, S) => -J['shoulder' + S][1]], r_nogabok: ['the leg that goes up', (J, S) => J['ankle' + S][1]], 'r_nogabok-t15-20-15-03': ['the leg that goes up', (J, S) => J['ankle' + S][1]], k_wykrok: ['the leg with the weight', (J, S) => -Math.abs(J['hip' + S][2] - J['ankle' + S][2])],
    k_rock: ['the leg out to the side', (J, S) => Math.abs(J['ankle' + S][2])], r_uda: ['the leg on the band', (J, S) => J['ankle' + S][1]], r_lydka: ['the leg at the back', (J, S) => -J['ankle' + S][0]] }[id];
  if (LEFT) { const J = R.pose(whole, whole.poster), named = whole.sides === 'R' ? 'R' : 'L', other = named === 'L' ? 'R' : 'L'; ok(whole.sides, id + ' has a film for each side'); ok(LEFT[1](J, named) > LEFT[1](J, other) + 0.03, id + ' is named after ' + LEFT[0]);
    const up = R.norm(R.sub(J.chest, J.pelvis)), fwd = R.mul(J.frames.pelvis.bk, -1), onLeft = R.dot(R.sub(J['hip' + named], J.pelvis), R.cross(up, fwd)) > 0; ok((R.shownSide(whole) === 'left') === onLeft, id + ' on the side of the person it is named for'); console.log(id, 'left film:', LEFT[0], '| posed as', onLeft ? 'left' : 'right'); }
  if (whole.guided) {
    // the whole taught film: it opens and closes on the start pose, the shots join on without a gap, nothing jumps inside a shot, each one teaches with a short line, and the last shot is the repetition at its own tempo
    const S = whole.shots, L = lastShot; ok(!L.keys && S.slice(0, -1).every(s => s.keys), id + ' parts first, then the repetition'); near(L.to - L.from - (L.stay || 0), whole.tempo.reduce((a, b) => a + b, 0) * whole.reps, 1e-9, id + ' whole repetitions at the end'); ok(S[0].from === 0 && S.every((s, i) => !i || s.from === S[i - 1].to), id + ' shots join on');
    near(R.pose(whole, 0).k, 0, 1e-9, id + ' opens on the start pose'); if (L.stay) ok(L.stay > whole.tempo[0] + 2 && R.pose(whole, L.to - 0.1).k > 0.999, id + ' and stays at the hard end'); if (!whole.sit9090 && !whole.hold && !whole.bentSecond) for (const q of [whole.poster, whole.thumb.t]) ok(R.pose(whole, q).k > 0.99, id + ' the still shows the hard end: ' + q);
    for (const s of S.filter(q => q.light)) for (const k of s.light) ok(R.glow(whole, s.from + 1.5)[R.REGIONS.indexOf(k) + 1] > 0.99 && whole.muscles.main.indexOf(k) < 0, id + ' the named muscle is lit: ' + k); if (L.tense) { for (let i = 0; i <= 80; i++) near(R.pose(whole, L.from + 1e-6 + i * (whole.tempo[3] + whole.tempo[2] - 1e-3) / 80).k, 0, 1e-9, id + ' the leg does not move while it is tensed'); ok(R.pose(whole, L.to - 0.1).k > 0.999, id + ' and the film ends in the deeper hold'); } for (const s of S.filter(q => q.push)) ok(s.keys.length === 1, id + ' nothing moves while the arrow shows the tensing'); if (!L.stay && !L.tense && !whole.hold) near(R.pose(whole, L.to - 1e-9).k, 0, 1e-6, id + ' and closes on it');
    for (const s of S.filter(q => q.then)) { const q = Array.isArray(s.then[0]) ? s.then : [s.then]; q.forEach((x, i) => { ok(x[1].length <= 38 && !/[:–—-]/.test(x[1]), id + ' one short line: ' + x[1]); ok(x[0] - (i ? q[i - 1][0] : 0) >= 1.4 && s.to - s.from - x[0] >= 1.4, id + ' time to read: ' + x[1]); }); }
    for (const s of S) { const c = s.text || s.title; ok(c && c.length <= 38 && !/[:–—-]/.test(c), id + ' one short line: ' + c); ok(s.to - s.from > 2.999, id + ' long enough to read: ' + c); if (s.keys) ok(s.keys.every((q, i) => q[0] <= s.to - s.from && q[1] >= 0 && q[1] <= 1 && (!i || q[0] > s.keys[i - 1][0])), id + ' keys in order');
      let was = null; for (let i = 0; i < Math.round((s.to - s.from) * 30); i++) { const t = s.from + i / 30 + 1e-6, J = R.pose(whole, t); R.prims(J).forEach(q => ok(q.every(Number.isFinite), id + ' finite')); if (was) for (const n of ['ankleL', 'ankleR', 'kneeL', 'kneeR', 'pelvis', 'head']) ok(d(J[n], was[n]) < 0.09, id + ' no jump of ' + n + ' at ' + t.toFixed(2)); was = J; } }
  }
  if (ex.roundKick) ok(kickMid > 0, id + ' the half-way pose was seen');
  if (knees) { const A0 = R.angles(J0); console.log(id, 'knee bend at the start', A0.kneeL.toFixed(1), 'hips over the mat', J0.pelvis[1].toFixed(3)); }
  { const a = R.prims(R.pose(ex, 0)), b = R.prims(R.pose(ex, film)); let worst = 0; a.forEach((q, i) => q.forEach((x, j) => { worst = Math.max(worst, Math.abs(x - b[i][j])); })); near(worst, 0, 1e-9, id + ' the last frame meets the first'); }
  // the fibres drawn on a muscle are fixed to its body part: no fibre frame jumps between two frames of the film, each is a unit pair at right angles
  { let prev = null, worst = 0; for (let i = 0; i <= Math.round(film * 30); i++) { const f = R.prims(R.pose(ex, i / 30)).fib;
      f.forEach((a, j) => { near(Math.hypot(a[0], a[1], a[2]), 1, 1e-9, id + ' fibre direction is a unit'); near(Math.hypot(a[4], a[5], a[6]), 1, 1e-9, id + ' fibre cross direction is a unit'); near(a[0] * a[4] + a[1] * a[5] + a[2] * a[6], 0, 1e-9, id + ' fibre frame square');
        if (prev) worst = Math.max(worst, Math.hypot(a[0] - prev[j][0], a[1] - prev[j][1], a[2] - prev[j][2]), Math.hypot(a[4] - prev[j][4], a[5] - prev[j][5], a[6] - prev[j][6])); }); prev = f; }
    ok(worst < 0.25, id + ' fibre frames turn smoothly with the limbs: ' + worst); }
  // muscles: known region keys, lit in every shot, main stronger than helping, brighter at the hard end of the repetition; one shot carries the caption
  const M = ex.muscles; ok(M && M.main.length > 0 && M.main.concat(M.also).every(k => R.REGIONS.indexOf(k) >= 0), id + ' muscle keys are known regions');
  { const app = require('../../miesnie.js').of(M.key, M.level); ok(JSON.stringify(app.main) === JSON.stringify(M.main) && JSON.stringify(app.also) === JSON.stringify(M.also), id + ' the film lights what the app names for ' + M.key); }
  /* on one leg only that leg is lit: the lifted leg, or the back one resting on a chair, does not do the work */
  const oneSide = ex.benchRow || (ex.kind === 'sideplank' ? 'R' : { k_wykrok: 'L', k_opuszczanie: 'R', k_opuszczanie_zgieta: 'R', k_komora: 'L', k_kopniecie: 'L' }[id]);
  if (oneSide) ok((ex.muscles || {}).side === oneSide, id + ' lights the limbs of the working side only: ' + (ex.muscles || {}).side);
  /* what the caption tells the hands to do has to be seen: the hands stay above the caption for the whole shot */
  for (const s of whole.shots.filter(q => (whole.guided && /DŁOŃ /.test(q.text || '')) || /DŁONIE|DŁOŃMI|RĘCE|RĘKA|RĘKAMI/.test(q.text || ''))) { const x1 = 66.4 + Math.min(s.text.length * 23, 740); let low = 0;
    for (let t = s.from + 0.35; t < s.to - 0.1; t += 0.2) { const J = R.pose(whole, t), cam = R.camera(whole, t);
      for (const S of ['L', 'R']) for (const q of [J['wrist' + S]].concat(J['hand' + S].fingers.map(f => f.pts[3]))) { const c = R.project(cam, q, 2); if (c[0] * 960 < x1 + 4) low = Math.max(low, c[1] * 480); } }
    ok(low < 404, id + ' keeps the hands above "' + s.text + '": ' + low.toFixed(0)); }
  const oneLeg = ex.calf && ex.calf !== 'both' ? ex.calf : ex.split || ex.hinge || (ex.kind === 'bridge' && ex.single ? (ex.single === 'L' ? 'R' : 'L') : null);
  if (oneLeg) ok((ex.muscles || {}).side === oneLeg, id + ' lights the muscles of the working leg only: ' + (ex.muscles || {}).side);
  if (ex.standing && !['s_szyja', 's_bark', 's_triceps'].includes(id)) {   // these three stretch the neck and the arms, and no film is made of them
    // the feet are part of the instruction: at least one shot shows both of them whole, clear of the caption
    const clear = whole.shots.filter(s => { const cap = s.title || s.text || '', z = s.title ? 58 : 40, y = s.title ? 442 : 440, x1 = 40 + z * 0.66 + Math.min(cap.length * 0.575 * z, 766 - z * 0.66), boxes = cap ? [[36, y - z * 0.8, x1, y + z * 0.12]] : [];
      if (s.muscles) boxes.push([36, s.title ? 350 : 368, 40 + (R.muscleVerb(ex) + ' ' + R.muscleNames(ex).join(', ')).length * 12.2, s.title ? 374 : 392]);
      for (let t = s.from + 0.35; t < s.to - 0.1; t += 0.2) { const J = R.pose(whole, t), cam = R.camera(whole, t);
        for (const Sd of ['L', 'R']) for (const n of ['heel', 'ball', 'toe']) for (const dy of [0.02, -0.03]) { const q = J[n + Sd], c = R.project(cam, [q[0], Math.max(0, q[1] + dy), q[2]], 2), x = c[0] * 960, py = c[1] * 480;
          if (x < 4 || x > 956 || py > 476 || boxes.some(b => x > b[0] && x < b[2] && py > b[1] && py < b[3])) return false; } }
      return true; });
    ok(clear.length > 0, id + ' shows its feet clear of the caption in at least one shot');
  }
  const ms = ex.shots.filter(s => s.muscles); near(ms.length, 1, 0, id + ' one shot carries the muscle caption');
  { const mid = (ms[0].from + ms[0].to) / 2, W = k => R.REGIONS.indexOf(k) + 1, lit = M.main.concat(M.also).map(W);
    for (let i = 0; i <= 90; i++) { const t = film * i / 90, g = R.glow(ex, t), top = Math.max(...M.main.map(k => g[W(k)]));
      ok(M.main.every(k => g[W(k)] === top) && top >= 0.39 && top <= 1 + 1e-9, id + ' main muscles lit in every shot: ' + top); ok(M.also.every(k => (M.unlit || []).indexOf(k) >= 0 ? g[W(k)] === 0 : (M.faint || []).indexOf(k) >= 0 ? g[W(k)] > 0.12 * top && g[W(k)] < top * 0.2 : g[W(k)] > 0.1 && g[W(k)] < top * 0.5), id + ' helping muscles fainter'); ok((M.faint || []).every(k => M.also.indexOf(k) >= 0), id + ' only a helper is drawn faintly');
      ok(g.every((w, r) => w === 0 || lit.indexOf(r) >= 0), id + ' nothing else is lit'); }
    if (ex.hold) ok(R.glow(ex, ex.breath / 2)[W(M.main[0])] > R.glow(ex, 0)[W(M.main[0])], id + ' the light swells with the breath');
    else { near(R.glow(ex, ex.tempo[0] + ex.tempo[1] / 2)[W(M.main[0])], 1, 1e-9, id + ' full light at the hard end'); near(R.glow(ex, ex.sweep ? ex.tempo[0] / 2 : 0)[W(M.main[0])], ex.effort == null ? 0.55 : ex.effort, 1e-9, id + ' dim at the easy end'); }
    const P = R.prims(R.pose(ex, mid)); M.main.concat(M.also).forEach(k => ok(P.some(q => q[10] === R.REGIONS.indexOf(k) + 1), id + ' the figure has a surface for ' + k));
    ok(R.muscleNames(ex).length >= 1 && ms[0].to - ms[0].from - 1 >= 1.8, id + ' the caption stays long enough to read'); }
}
console.log('ALL OK', n, 'checks');
