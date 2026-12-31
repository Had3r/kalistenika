/* node tools/film3d/rig.test.cjs — the skeleton keeps its bone lengths, planted points stay planted, the timing follows the tempo */
const R = require('./rig.js'); const assert = require('assert'); let n = 0;
const ok = (c, m) => { n++; assert(c, m); };
const near = (a, b, e, m) => ok(Math.abs(a - b) <= e, m + ' (' + a + ' vs ' + b + ')');
const d = (a, b) => R.len(R.sub(a, b));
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
for (const id of Object.keys(R.EXERCISES)) {
  const ex = R.EXERCISES[id], B = R.B, film = ex.shots[ex.shots.length - 1].to, T = ex.hold ? ex.breath : ex.tempo.reduce((a, b) => a + b, 0), J0 = R.pose(ex, 0);
  let minChest = 9, maxChest = 0, minHead = 9, maxElbowDrift = 0;
  for (let i = 0; i <= 300; i++) {
    const t = T * i / 300, J = R.pose(ex, t), P = R.prims(J), trunk = P.slice(0, P.groups[0].to);
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 1 : -1, H = J['hand' + S], H0 = J0['hand' + S], el = J['elbow' + S], w = J['wrist' + S], sh = J['shoulder' + S];
      near(d(sh, el), B.upper, 1e-9, id + ' upper arm length at ' + t); near(d(el, w), B.fore, 1e-9, id + ' forearm length at ' + t);
      near(d(w, J0['wrist' + S]), 0, 1e-12, id + ' palm stays planted'); near(d(J['ball' + S], J0['ball' + S]), 0, 1e-12, id + ' foot stays planted'); near(d(J['ankle' + S], J0['ankle' + S]), 0, 1e-12, id + ' ankle stays');
      near(d(J['ankle' + S], J['knee' + S]), B.shin, 2e-4, id + ' shin length'); near(d(J['knee' + S], J['hip' + S]), B.thigh, 2e-4, id + ' thigh length');
      // joint limits: the elbow never bends backwards or folds shut, the knee stays straight in these three, the shoulder is not wrenched behind the back
      const elb = angle(sh, el, w); ok(elb > 35 && elb <= 180, id + ' elbow within its range: ' + elb.toFixed(1));
      near(angle(J['hip' + S], J['knee' + S], J['ankle' + S]), 180, 1, id + ' knee straight');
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
      if (id === 'pompki') {
        ok(tilt < 35, id + ' forearm near upright: ' + tilt.toFixed(1)); ok(bend > 80 && bend < 125, id + ' wrist angle sane: ' + bend.toFixed(1));
        ok(el[0] <= sh[0] + 1e-9, id + ' elbow behind the shoulder at ' + t); ok(s * H.fwd[2] >= 0, id + ' hand turned out, not in');
      }
      if (id === 'plank') {
        // the forearm lies on the mat with the hand as its continuation, the elbow rests under the shoulder and hardly moves as the figure breathes
        ok(tilt > 86 && tilt < 92, id + ' forearm lies on the mat: ' + tilt.toFixed(1)); ok(bend > 170, id + ' hand continues the forearm: ' + bend.toFixed(1));
        ok(Math.abs(el[0] - sh[0]) < 0.02 && Math.abs(el[2] - sh[2]) < 0.03, id + ' elbow under the shoulder'); maxElbowDrift = Math.max(maxElbowDrift, d(el, J0['elbow' + S]));
        ok(el[1] - 0.041 > -0.0005 && el[1] - 0.041 < 0.008, id + ' elbow rests on the mat: ' + el[1]);
      }
      if (id === 'pike') {
        ok(bend > 60 && bend < 135, id + ' wrist angle sane: ' + bend.toFixed(1));
        ok(el[0] <= w[0] + 0.02, id + ' elbow does not travel past the hand');
      }
    }
    near(d(J.ankleC, J.kneeC), B.shin, 1e-9, id + ' shin'); near(d(J.kneeC, J.pelvis), B.thigh, 1e-9, id + ' thigh'); near(d(J.pelvis, J.shoulderC), B.spine, 1e-9, id + ' spine');
    for (const q of P) ok(q.every(Number.isFinite) && Math.min(q[1] - q[6], q[4] - q[7]) > -0.0005, id + ' nothing sinks into the mat at ' + t);
    const hip = angle(J.kneeC, J.pelvis, J.shoulderC);
    if (ex.kind !== 'pike') {
      // one line: knees, hips, chest and neck lie on the line from ankles to shoulders
      const ax = R.norm(R.sub(J.shoulderC, J.ankleC));
      for (const p of [J.kneeC, J.pelvis, J.chest, J.neck]) { const r = R.sub(p, J.ankleC), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); near(off, 0, 1e-9, id + ' body line'); }
    } else {
      // an upside-down V: the hips are the highest point and well over the shoulders, the bend at the hips stays within what a hip can do
      ok(hip > 60 && hip < 120, id + ' hip angle: ' + hip.toFixed(1)); ok(J.pelvis[1] > J.shoulderC[1] + 0.3, id + ' hips high over the shoulders'); ok(J.pelvis[1] > J.head[1] + 0.3 && J.pelvis[1] > J.kneeC[1], id + ' hips are the top');
      const top = R.add(J.head, R.mul(J.axis, 0.115)); minHead = Math.min(minHead, R.under(trunk, top[0], 0));
      ok(Math.abs(J.head[2]) < 1e-9 && J.head[0] > J.shoulderC[0], id + ' head in the middle, ahead of the shoulders');
    }
    if (id === 'pompki' && i % 5 === 0) { let chest = 9; for (let x = J.chest[0] - 0.1; x <= J.chest[0] + 0.14; x += 0.04) for (const z of [0, 0.07]) chest = Math.min(chest, R.under(trunk, x, z)); minChest = Math.min(minChest, chest); maxChest = Math.max(maxChest, chest); }
  }
  if (id === 'pompki') {
    for (const S of ['L', 'R']) { const dx = J0['shoulder' + S][0] - (J0['wrist' + S][0] + 0.05); ok(Math.abs(dx) < 0.03, id + ' palms under the shoulders at the top: ' + dx); }
    ok(minChest > 0.02 && minChest < 0.1, id + ' chest low over the floor: ' + minChest); ok(maxChest > 0.3, id + ' top position: ' + maxChest);
    const Jb = R.pose(ex, ex.tempo[0]), u = R.sub(Jb.elbowL, Jb.shoulderL), ang = deg(Math.atan2(Math.abs(u[2]), Math.abs(u[0])));
    ok(ang > 30 && ang < 60, id + ' elbow angle from the trunk at the bottom: ' + ang.toFixed(1));
    console.log(id, 'chest over floor', minChest.toFixed(3), '..', maxChest.toFixed(3), 'elbow angle', ang.toFixed(1));
  }
  if (id === 'plank') {
    ok(maxElbowDrift < 0.003, id + ' elbows stay put while breathing: ' + maxElbowDrift);
    // it is a hold: nothing but the breath moves, and the breath is small
    let move = 0; for (let i = 0; i <= 60; i++) { const J = R.pose(ex, T * i / 60); move = Math.max(move, d(J.pelvis, J0.pelvis), d(J.head, J0.head)); }
    ok(move > 0.0005 && move < 0.006, id + ' breathes, and only that: ' + move); near(film % ex.breath, 0, 1e-9, id + ' whole breaths in the loop');
    console.log(id, 'elbow drift', maxElbowDrift.toFixed(4), 'breathing sway', move.toFixed(4));
  }
  if (id === 'pike') {
    const Jb = R.pose(ex, ex.tempo[0]);
    ok(minHead > 0.005 && minHead < 0.08, id + ' the head comes close to the mat and does not hit it: ' + minHead);
    ok(Jb.head[0] > Jb.wristL[0] - 0.12 && Jb.head[0] < Jb.wristL[0] + 0.17, id + ' head between the hands at the bottom: ' + Jb.head[0]);
    ok(J0.pelvis[1] > 0.8, id + ' hips high at the top: ' + J0.pelvis[1]);
    console.log(id, 'head over mat', minHead.toFixed(3), 'hips', J0.pelvis[1].toFixed(2), '->', Jb.pelvis[1].toFixed(2));
  }
  // the film: the look point is in the middle of the picture, cuts fall where the figure repeats, the loop closes on itself
  const cam = R.camera(ex, 0), p = R.project(cam, cam.look, 2); near(p[0], 0.5, 1e-9, 'look point in the middle x'); near(p[1], 0.5, 1e-9, 'look point in the middle y');
  near(film % T, 0, 1e-9, id + ' the film ends on a whole repetition');
  ex.shots.forEach(s => near(s.from % T, 0, 1e-9, id + ' cuts fall on the start pose'));
  { const a = R.prims(R.pose(ex, 0)), b = R.prims(R.pose(ex, film)); let worst = 0; a.forEach((q, i) => q.forEach((x, j) => { worst = Math.max(worst, Math.abs(x - b[i][j])); })); near(worst, 0, 1e-9, id + ' the last frame meets the first'); }
  // muscles: known region keys, lit only in the shot marked for them, main stronger than helping
  const M = ex.muscles; ok(M && M.main.length > 0 && M.main.concat(M.also).every(k => R.REGIONS.indexOf(k) >= 0), id + ' muscle keys are known regions');
  const ms = ex.shots.filter(s => s.muscles); near(ms.length, 1, 0, id + ' one shot shows the muscles');
  { const mid = (ms[0].from + ms[0].to) / 2, g = R.glow(ex, mid), other = ex.shots.find(s => !s.muscles), g0 = R.glow(ex, (other.from + other.to) / 2);
    ok(M.main.every(k => g[R.REGIONS.indexOf(k) + 1] > 0.8) && M.also.every(k => { const w = g[R.REGIONS.indexOf(k) + 1]; return w > 0.1 && w < 0.5; }), id + ' main muscles strong, helping ones faint');
    ok(g0.every(w => w === 0) && R.glow(ex, ms[0].from).every(w => w === 0), id + ' no glow outside its shot or on the cut');
    const P = R.prims(R.pose(ex, mid)); M.main.concat(M.also).forEach(k => ok(P.some(q => q[10] === R.REGIONS.indexOf(k) + 1), id + ' the figure has a surface for ' + k));
    ok(R.muscleNames(ex).length >= 1 && ms[0].to - ms[0].from - 1 >= 1.8, id + ' the caption stays long enough to read'); }
}
console.log('ALL OK', n, 'checks');
