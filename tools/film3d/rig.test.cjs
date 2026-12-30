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
for (const id of Object.keys(R.EXERCISES)) {
  const ex = R.EXERCISES[id], T = ex.tempo.reduce((a, b) => a + b, 0), J0 = R.pose(ex, 0), B = R.B;
  let minChest = 9, maxChest = 0;
  for (let i = 0; i <= 300; i++) {
    const t = T * i / 300, J = R.pose(ex, t);
    for (const S of ['L', 'R']) {
      near(d(J['shoulder' + S], J['elbow' + S]), B.upper, 1e-9, id + ' upper arm length at ' + t);
      near(d(J['elbow' + S], J['wrist' + S]), B.fore, 1e-9, id + ' forearm length at ' + t);
      near(d(J['wrist' + S], J0['wrist' + S]), 0, 1e-12, id + ' palm stays planted');
      near(d(J['ball' + S], J0['ball' + S]), 0, 1e-12, id + ' foot stays planted');
      near(d(J['ankle' + S], J0['ankle' + S]), 0, 1e-12, id + ' ankle stays');
      ok(J['elbow' + S][1] > 0.06, id + ' elbow above the floor');
      // the elbow goes back and out from the shoulder, never forward of the hand and never straight sideways
      ok(J['elbow' + S][0] <= J['shoulder' + S][0] + 1e-9, id + ' elbow behind the shoulder at ' + t);
      const s = S === 'L' ? 1 : -1; ok(s * J['elbow' + S][2] >= B.shW - 0.02, id + ' elbow not tucked under the chest');
    }
    near(d(J.ankleC, J.kneeC), B.shin, 1e-9, id + ' shin'); near(d(J.kneeC, J.pelvis), B.thigh, 1e-9, id + ' thigh'); near(d(J.pelvis, J.shoulderC), B.spine, 1e-9, id + ' spine');
    // one line: the hips and knees lie on the line from ankles to shoulders
    const ax = R.norm(R.sub(J.shoulderC, J.ankleC));
    for (const p of [J.kneeC, J.pelvis, J.chest, J.neck]) { const r = R.sub(p, J.ankleC), off = R.len(R.sub(r, R.mul(ax, R.dot(r, ax)))); near(off, 0, 1e-9, id + ' body line'); }
    const chest = J.chest[1] - 0.132; minChest = Math.min(minChest, chest); maxChest = Math.max(maxChest, chest);
    for (const q of R.prims(J)) ok(q.every(Number.isFinite) && Math.min(q[1] - q[6], q[4] - q[7]) > -0.012, id + ' nothing sinks into the floor at ' + t);
  }
  ok(minChest > 0.02 && minChest < 0.1, id + ' chest low over the floor: ' + minChest); ok(maxChest > 0.3, id + ' top position: ' + maxChest);
  // at the bottom the elbow is about 45 degrees from the trunk, seen from above
  const Jb = R.pose(ex, ex.tempo[0]), u = R.sub(Jb.elbowL, Jb.shoulderL), ang = Math.atan2(Math.abs(u[2]), Math.abs(u[0])) * 180 / Math.PI;
  ok(ang > 30 && ang < 60, id + ' elbow angle from the trunk at the bottom: ' + ang.toFixed(1));
  const cam = R.camera(ex, 0), p = R.project(cam, cam.look, 2); near(p[0], 0.5, 1e-9, 'look point in the middle x'); near(p[1], 0.5, 1e-9, 'look point in the middle y');
  near(ex.shots[ex.shots.length - 1].to % T, 0, 1e-9, id + ' the film ends on a whole repetition');
  ex.shots.forEach(s => near(s.from % T, 0, 1e-9, id + ' cuts fall on the start pose'));
  console.log(id, 'chest over floor', minChest.toFixed(3), '..', maxChest.toFixed(3), 'elbow angle', ang.toFixed(1));
}
console.log('ALL OK', n, 'checks');
