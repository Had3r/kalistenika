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
const limits = (J, m) => { const A = R.angles(J); for (const k in A) { const L = R.LIMITS[k.replace(/[LR]$/, '')]; ok(A[k] >= L[0] - 1e-6 && A[k] <= L[1] + 1e-6, m + ' ' + k + ' within ' + L + ': ' + A[k].toFixed(1)); } return A; };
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

for (const id of Object.keys(R.EXERCISES)) {
  /* fam: the exercise the level belongs to (a second film of a key adds its tempo after a hyphen); knees: the body turns about knees that rest on the mat;
     sided: one limb at a time leaves the mat, a different side in every repetition */
  const fam = id.split('-')[0], knees = R.EXERCISES[id].kind === 'kneeline', sided = ['legline', 'taps'].includes(R.EXERCISES[id].kind), push = fam === 'pompki' || fam === 'pompki_kolana', plankish = /^plank/.test(fam);
  const ex = R.EXERCISES[id], B = R.B, lying = ex.kind === 'deadbug', film = ex.shots[ex.shots.length - 1].to, T = ex.hold ? ex.breath : ex.tempo.reduce((a, b) => a + b, 0), J0 = R.pose(ex, 0);
  let lumbarMin = 9, lumbarMax = -9, bodyMin = 9;
  let minChest = 9, maxChest = 0, minHead = 9, maxElbowDrift = 0, liftTop = 0, tapClear = 9, tapReach = 9;
  for (let i = 0; i <= 300; i++) {
    const t = (lying || sided ? film : T) * i / 300, J = R.pose(ex, t), P = R.prims(J), trunk = P.slice(0, P.groups[0].to);
    bones(J, id + ' at ' + t); const A = limits(J, id + ' at ' + t);
    for (const q of P) ok(q.every(Number.isFinite) && Math.min(q[1] - q[6], q[4] - q[7]) > -0.0005, id + ' nothing sinks into the mat at ' + t);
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
      near(ka, J.k, 1e-6, id + ' the arm follows the tempo'); near(kl, J.k, 1e-6, id + ' the opposite leg follows the tempo');
      // the second repetition is the mirror image of the first
      if (t < T) mirrored(J, R.pose(ex, t + T), id + ' sides swap');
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
    if (ex.knee[1] === 90) { ok(heel > 0.0002 && heel < 0.003, id + ' the heel only touches the mat: ' + heel); near(Ab.kneeL, 90, 1e-4, id + ' the knee is still bent at the bottom'); }
    else {
      // the straight-leg level: the knee is straight at the bottom, the leg low over the mat and never on it
      near(Ab.kneeL, 0, 1e-3, id + ' the leg is straight at the bottom: ' + Ab.kneeL); ok(heel > 0.03 && heel < 0.1, id + ' the straight leg is low over the mat and does not touch it: ' + heel);
      ok(Jb.ankleL[1] < Jb.hipL[1] + 0.06, id + ' the leg is nearly level'); near(R.angles(R.pose(ex, 0)).kneeL, 90, 1e-4, id + ' it starts with the knee bent over the hip');
    }
    ok(Jb.toeL[1] > Jb.heelL[1] + 0.03, id + ' it is the heel that is lowest, the toes stay up');
    ok(Ab.shoulderR > 150 && Jb.wristR[0] > Jb.head[0] + 0.25 && Jb.wristR[1] < 0.3, id + ' the arm ends beside the head, low: ' + Ab.shoulderR.toFixed(1));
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
  } else ex.shots.forEach(s => near(rest(s.from, T), 0, 1e-9, id + ' cuts fall on the start pose'));
  if (ex.kind === 'taps') {
    ok(tapClear > -0.012, id + ' the travelling hand never goes into the body: ' + tapClear); ok(tapReach < 0.13, id + ' the fingers reach the opposite shoulder: ' + tapReach);
    near(rest(film, 2 * T), 0, 1e-9, id + ' the film shows both hands');
    console.log(id, 'hand to body', tapClear.toFixed(4), 'middle fingertip to the shoulder joint', tapReach.toFixed(3));
  }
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
  const ms = ex.shots.filter(s => s.muscles); near(ms.length, 1, 0, id + ' one shot carries the muscle caption');
  { const mid = (ms[0].from + ms[0].to) / 2, W = k => R.REGIONS.indexOf(k) + 1, lit = M.main.concat(M.also).map(W);
    for (let i = 0; i <= 90; i++) { const t = film * i / 90, g = R.glow(ex, t), top = Math.max(...M.main.map(k => g[W(k)]));
      ok(M.main.every(k => g[W(k)] === top) && top >= 0.39 && top <= 1 + 1e-9, id + ' main muscles lit in every shot: ' + top); ok(M.also.every(k => g[W(k)] > 0.1 && g[W(k)] < top * 0.5), id + ' helping muscles fainter');
      ok(g.every((w, r) => w === 0 || lit.indexOf(r) >= 0), id + ' nothing else is lit'); }
    if (ex.hold) ok(R.glow(ex, ex.breath / 2)[W(M.main[0])] > R.glow(ex, 0)[W(M.main[0])], id + ' the light swells with the breath');
    else { near(R.glow(ex, ex.tempo[0] + ex.tempo[1] / 2)[W(M.main[0])], 1, 1e-9, id + ' full light at the hard end'); near(R.glow(ex, 0)[W(M.main[0])], ex.effort == null ? 0.55 : ex.effort, 1e-9, id + ' dim at the easy end'); }
    const P = R.prims(R.pose(ex, mid)); M.main.concat(M.also).forEach(k => ok(P.some(q => q[10] === R.REGIONS.indexOf(k) + 1), id + ' the figure has a surface for ' + k));
    ok(R.muscleNames(ex).length >= 1 && ms[0].to - ms[0].from - 1 >= 1.8, id + ' the caption stays long enough to read'); }
}
console.log('ALL OK', n, 'checks');
