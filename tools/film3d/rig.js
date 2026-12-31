/* The figure of the exercise films: a skeleton in metres, posed for a time t.
   x runs along the body (toes at 0, head forward), y is up, z is to the figure's left.
   An exercise is data (EXERCISES below): key heights, planted points, tempo, shots and cues.
   The same file runs in the render page and in node (rig.test.cjs). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.RIG = make(); })(this, function () {
  const v = (x, y, z) => [x, y, z];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  /* Two-bone inverse kinematics: the middle joint of a limb whose ends are fixed at a and c.
     l1 and l2 are the bone lengths, pole says to which side the joint bends. A reach longer than the limb is clamped to almost straight. */
  function ik2(a, c, l1, l2, pole) {
    const ac = sub(c, a); let d = len(ac);
    d = Math.min(d, (l1 + l2) * 0.9995); d = Math.max(d, Math.abs(l1 - l2) + 1e-6);
    const dir = norm(ac);
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    let side = sub(pole, mul(dir, dot(pole, dir)));
    side = len(side) < 1e-6 ? norm(cross(dir, [0, 0, 1])) : norm(side);
    return add(add(a, mul(dir, along)), mul(side, h));
  }

  /* Where in the repetition the body is, 0 at the start pose and 1 at the second pose.
     tempo = [seconds to the second pose, hold there, seconds back, hold at the start], the same four numbers the plans use. */
  function phase(t, tempo) {
    const T = tempo[0] + tempo[1] + tempo[2] + tempo[3];
    const u = ((t % T) + T) % T;
    const k = u < tempo[0] ? u / tempo[0] : u < tempo[0] + tempo[1] ? 1 : u < tempo[0] + tempo[1] + tempo[2] ? 1 - (u - tempo[0] - tempo[1]) / tempo[2] : 0;
    return (1 - Math.cos(Math.PI * k)) / 2;
  }

  /* body measures of a 1.78 m figure */
  const B = {
    shin: 0.42, thigh: 0.44, spine: 0.50, neck: 0.10, head: 0.115,
    upper: 0.30, fore: 0.265, hand: 0.17,
    hipW: 0.095, shW: 0.19, footW: 0.095
  };

  /* The hand, flat on the floor. Each finger: where its knuckle sits (metres forward of the wrist and to the little-finger side),
     how far it fans out (degrees), the lengths of its three bones and its thickness. The thumb starts at the heel of the palm. */
  const HAND = {
    yaw: 7,                                  // the whole hand turns a little outward, as it does in a push-up
    wristY: 0.04,
    fingers: [
      { name: 'index', at: [0.092, -0.031], fan: -13, bones: [0.041, 0.024, 0.019], r: 0.0100 },
      { name: 'middle', at: [0.098, -0.010], fan: -3, bones: [0.045, 0.028, 0.020], r: 0.0102 },
      { name: 'ring', at: [0.093, 0.011], fan: 7, bones: [0.041, 0.026, 0.019], r: 0.0096 },
      { name: 'little', at: [0.082, 0.031], fan: 18, bones: [0.031, 0.019, 0.017], r: 0.0086 }
    ],
    thumb: { at: [0.026, -0.03], fan: -52, bones: [0.04, 0.032, 0.026], r: 0.0128 }
  };

  const EXERCISES = {
    /* Push-up, standard: body in one line from heels to head, chest low over the floor, elbows about 45 degrees from the trunk. */
    pompki: {
      title: 'Pompki',
      tempo: [1.15, 0.35, 1.15, 0.35],
      reps: 3,
      ankle: v(0.0, 0.135, 0),            // the feet stay on their toes; the body turns about the ankles
      shoulderY: [0.59, 0.172],            // height of the shoulder joints at the top and at the bottom
      wrist: v(1.225, HAND.wristY, 0.295), // planted palms under the shoulders, a little wider than them (z mirrored for the other hand)
      elbowPole: [v(-0.6, 0.2, 0.75), v(-0.5, 0.78, 0.62)], // elbows go back and out, never straight to the sides
      /* Shots cut on the top position. eye and look move from the first value to the second; focus is the point kept sharp,
         lens the radius of the aperture in metres (0 keeps everything sharp),
         follow how much the camera tilts after the shoulders as they rise (0 not at all, 1 fully). */
      shots: [
        { from: 0, to: 3, eye: [v(2.95, 1.12, 2.15), v(2.5, 0.8, 2.6)], look: [v(0.8, 0.24, 0), v(0.8, 0.19, 0)], fov: 22.5, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'POMPKI' },
        { from: 3, to: 6, eye: [v(0.45, 0.36, 3.5), v(0.9, 0.27, 3.4)], look: [v(0.7, 0.17, 0), v(0.77, 0.15, 0)], fov: 23, follow: 0.3, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'line', text: 'CIAŁO W JEDNEJ LINII' },
        { from: 6, to: 9, eye: [v(2.36, 0.22, 1.3), v(2.1, 0.14, 1.5)], look: [v(1.1, 0.15, 0.08), v(1.08, 0.13, 0.08)], fov: 30, follow: 0.42, focus: v(1.38, 0.03, 0.27), lens: 0.011, cue: 'gap', text: 'KLATKA NISKO NAD PODŁOGĄ' }
      ]
    }
  };

  const rad = Math.PI / 180;
  /* the joints of one planted hand: s is 1 for the left hand, -1 for the right */
  function hand(w, s) {
    const a = HAND.yaw * rad, f = [Math.cos(a), 0, s * Math.sin(a)], o = [-Math.sin(a), 0, s * Math.cos(a)];
    const at = (p, q, y) => [w[0] + f[0] * p + o[0] * q, y, w[2] + f[2] * p + o[2] * q];
    const ray = (deg) => { const b = (HAND.yaw + deg) * rad; return [Math.cos(b), 0, s * Math.sin(b)]; };
    const H = { fwd: f, out: o, wrist: w, fingers: [], heel: [at(0.03, -0.021, 0.0195), at(0.032, 0.022, 0.0175)] };
    HAND.fingers.forEach(F => {
      const d = ray(F.fan), k = at(F.at[0], F.at[1], F.r + 0.0035), ys = [F.r + 0.0015, F.r * 0.9 + 0.0005, F.r * 0.8];
      const pts = [k]; let p = k;
      F.bones.forEach((l, i) => { const dy = ys[i] - p[1], h = Math.sqrt(l * l - dy * dy); p = [p[0] + d[0] * h, ys[i], p[2] + d[2] * h]; pts.push(p); });
      H.fingers.push({ name: F.name, r: F.r, pts: pts, meta: at(0.014, F.at[1] * 0.6, 0.0235) });
    });
    const T = HAND.thumb, d = ray(T.fan), ys = [0.0165, 0.0135, 0.011]; let p = at(T.at[0], T.at[1], 0.0205); const tp = [p];
    T.bones.forEach((l, i) => { const dy = ys[i] - p[1], h = Math.sqrt(l * l - dy * dy), turn = ray(T.fan + i * 14); p = [p[0] + turn[0] * h, ys[i], p[2] + turn[2] * h]; tp.push(p); });
    H.thumb = { r: T.r, pts: tp };
    return H;
  }

  /* every joint of the figure at time t */
  function pose(ex, t) {
    const k = phase(t, ex.tempo);
    const L = B.shin + B.thigh + B.spine;
    const sy = ex.shoulderY[0] + (ex.shoulderY[1] - ex.shoulderY[0]) * k;
    const th = Math.asin((sy - ex.ankle[1]) / L);
    const ax = [Math.cos(th), Math.sin(th), 0];           // the body line
    const up = [-Math.sin(th), Math.cos(th), 0];          // out of the back
    const at = d => add(ex.ankle, mul(ax, d));
    const J = { k: k, th: th, axis: ax, back: up };
    const side = s => [0, 0, s];
    J.ankleC = at(0); J.kneeC = at(B.shin); J.pelvis = at(B.shin + B.thigh); J.waist = at(B.shin + B.thigh + 0.17);
    J.chest = at(B.shin + B.thigh + 0.36); J.shoulderC = at(L);
    J.neck = at(L + 0.045);
    /* the head stays in the line of the spine, the face turned to the floor a hand's width ahead */
    J.head = add(at(L + B.neck + 0.085), mul(up, -0.012));
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1;
      J['ankle' + S] = add(J.ankleC, side(s * B.footW));
      J['knee' + S] = add(J.kneeC, side(s * B.hipW * 0.98));
      J['hip' + S] = add(J.pelvis, side(s * B.hipW));
      J['shoulder' + S] = add(J.shoulderC, side(s * B.shW));
      /* the foot stands on the ball: the sole faces back, the toes lie bent on the floor and point to the head, the heel is up */
      J['ball' + S] = [ex.ankle[0] - 0.042, 0.04, s * B.footW];
      J['toe' + S] = [ex.ankle[0] + 0.03, 0.032, s * B.footW];
      J['heel' + S] = [ex.ankle[0] - 0.074, 0.164, s * B.footW];
      const w = [ex.wrist[0], ex.wrist[1], s * ex.wrist[2]];
      J['wrist' + S] = w;
      const p0 = ex.elbowPole[0], p1 = ex.elbowPole[1];
      const pole = [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, s * (p0[2] + (p1[2] - p0[2]) * k)];
      J['elbow' + S] = ik2(J['shoulder' + S], w, B.upper, B.fore, pole);
      J['hand' + S] = hand(w, s);
    });
    return J;
  }

  /* The body as rounded cones [ax,ay,az, bx,by,bz, ra, rb, material, blend]:
     materials 0 body, 1 shorts, 2 shoe, 5 sole, 6 joint; blend is how softly the part melts into what is already there (metres).
     The list comes in groups (P.groups): the trunk and limbs first, then each hand and each foot with a sphere around it,
     so the renderer can skip the fine parts when it is far from them. */
  function prims(J) {
    const P = [], c = (a, b, ra, rb, m, k) => P.push([a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, m || 0, k == null ? 0.02 : k]);
    const ax = J.axis, bk = J.back;
    const off = (p, along, out, z) => add(add(add(p, mul(ax, along)), mul(bk, out)), [0, 0, z || 0]);
    const both = fn => { fn(1); fn(-1); };
    /* the trunk is wider than deep: every part of it is a pair of cones side by side */
    const pair = (p, q, w1, w2, r1, r2, m, k) => both(s => c(add(p, [0, 0, s * w1]), add(q, [0, 0, s * w2]), r1, r2, m, k));
    /* pelvis and seat in the shorts */
    pair(off(J.pelvis, -0.03, 0.006), off(J.waist, -0.045, 0.003), 0.052, 0.05, 0.092, 0.087, 1);
    c(J.hipL, J.hipR, 0.084, 0.084, 1);
    both(s => c(off(J.pelvis, -0.01, 0.034, s * 0.056), off(J.pelvis, -0.045, 0.03, s * 0.06), 0.082, 0.078, 1, 0.03));
    /* waist, rib cage, chest and shoulder blades */
    pair(off(J.waist, -0.045, 0.003), off(J.waist, 0.07, 0.002), 0.048, 0.052, 0.086, 0.088, 0);
    pair(off(J.waist, 0.07, 0.002), off(J.chest, 0.0, -0.002), 0.052, 0.072, 0.088, 0.1, 0);
    pair(off(J.chest, 0.0, -0.002), off(J.shoulderC, -0.06, 0.004), 0.072, 0.082, 0.1, 0.09, 0);
    both(s => c(off(J.shoulderC, -0.125, -0.042, s * 0.074), off(J.shoulderC, -0.105, -0.04, s * 0.096), 0.06, 0.054, 0, 0.04));
    both(s => c(off(J.shoulderC, -0.15, 0.034, s * 0.078), off(J.shoulderC, -0.075, 0.038, s * 0.098), 0.046, 0.05, 0, 0.045));
    c(off(J.shoulderC, 0, 0.006, 0.135), off(J.shoulderC, 0, 0.006, -0.135), 0.062, 0.062, 0);
    both(s => c(off(J.shoulderC, 0.028, 0.03, s * 0.03), off(J.shoulderC, -0.004, 0.022, s * 0.135), 0.046, 0.04, 0, 0.04));
    /* neck and head: skull, a face that narrows to the chin, ears */
    const hd = J.head;
    c(off(J.shoulderC, 0.0, 0.016), off(hd, -0.05, 0.024), 0.05, 0.043, 0, 0.02);
    c(off(hd, 0.02, 0.022), off(hd, 0.034, 0.004), 0.08, 0.078, 0, 0.02);
    c(off(hd, 0.014, -0.026), off(hd, -0.082, -0.05), 0.066, 0.034, 0, 0.018);
    both(s => c(off(hd, -0.03, -0.004, s * 0.066), off(hd, 0.006, 0.004, s * 0.069), 0.012, 0.017, 0, 0.012));
    ['L', 'R'].forEach(S => {
      const hip = J['hip' + S], knee = J['knee' + S], ank = J['ankle' + S];
      c(hip, mix(hip, knee, 0.38), 0.082, 0.076, 1);
      c(mix(hip, knee, 0.38), knee, 0.0735, 0.049, 0);
      c(add(knee, mul(bk, 0.004)), add(mix(knee, ank, 0.32), mul(bk, 0.012)), 0.047, 0.056, 0);
      c(add(mix(knee, ank, 0.32), mul(bk, 0.012)), ank, 0.056, 0.035, 0);
      const sh = J['shoulder' + S], el = J['elbow' + S], wr = J['wrist' + S];
      c(sh, add(sh, [0, 1e-4, 0]), 0.066, 0.066, 0);
      c(sh, mix(sh, el, 0.5), 0.054, 0.051, 0);
      c(mix(sh, el, 0.5), el, 0.051, 0.037, 0);
      c(el, mix(el, wr, 0.33), 0.036, 0.044, 0);
      c(mix(el, wr, 0.33), wr, 0.044, 0.0255, 0);
    });
    /* elbows and knees are ball joints in their own colour; they come last so they stay crisp */
    ['L', 'R'].forEach(S => {
      const el = J['elbow' + S], kn = J['knee' + S];
      c(el, add(el, [0, 1e-4, 0]), 0.041, 0.041, 6, 0.004);
      c(add(kn, mul(bk, -0.004)), add(kn, mul(bk, -0.0039)), 0.056, 0.056, 6, 0.004);
    });
    const groups = [{ from: 0, to: P.length }];
    const group = (centre, radius, fill) => { const from = P.length; fill(); groups.push({ from: from, to: P.length, centre: centre, radius: radius }); };
    ['L', 'R'].forEach(S => {
      const H = J['hand' + S], w = H.wrist;
      group(add(w, mul(H.fwd, 0.085)), 0.125, () => {
        c(w, add(w, [0, 1e-4, 0]), 0.0265, 0.0265, 0, 0.016);
        /* the palm: a bone to every knuckle and the two pads at its heel */
        H.fingers.forEach(F => c(F.meta, F.pts[0], 0.0145, F.r + 0.0028, 0, 0.009));
        c(H.heel[0], add(H.heel[0], mul(H.fwd, 0.03)), 0.0195, 0.017, 0, 0.012);
        c(H.heel[1], add(H.heel[1], mul(H.fwd, 0.03)), 0.0175, 0.0155, 0, 0.012);
        /* fingers: each bone a little thicker at its near end, so the joints show */
        H.fingers.forEach(F => { for (let i = 0; i < 3; i++) c(F.pts[i], F.pts[i + 1], F.r * (1 - 0.06 * i), F.r * (0.9 - 0.07 * i), 0, i ? 0.003 : 0.006); });
        const T = H.thumb; for (let i = 0; i < 3; i++) c(T.pts[i], T.pts[i + 1], T.r * (1.12 - 0.12 * i), T.r * (0.98 - 0.1 * i), 0, i ? 0.003 : 0.012);
      });
    });
    ['L', 'R'].forEach(S => {
      const heel = J['heel' + S], ball = J['ball' + S], toe = J['toe' + S], ank = J['ankle' + S];
      group(mix(heel, toe, 0.5), 0.17, () => {
        const d = norm(sub(heel, ball)), n = [-d[1], d[0], 0];   // n: out of the sole, to the back
        /* the shoe: a round heel, a narrower waist, a wide front that bends where the toes bend */
        c(heel, ball, 0.036, 0.038, 2, 0.02);
        c(ball, toe, 0.038, 0.032, 2, 0.03);
        c(add(ank, mul(ax, -0.006)), add(mix(ball, toe, 0.45), [0, 0.014, 0]), 0.037, 0.03, 2, 0.035);          // the instep
        c(add(ank, mul(ax, 0.014)), add(ank, mul(ax, 0.036)), 0.0395, 0.0385, 2, 0.005);             // the collar round the ankle
        /* the sole: along the back of the foot and under the toes */
        c(add(heel, mul(n, 0.0095)), add(ball, mul(n, 0.0095)), 0.031, 0.034, 5, 0.002);
        c(add(ball, mul(n, 0.0095)), add(ball, [0.006, -0.0105, 0]), 0.034, 0.0285, 5, 0.002);
        c(add(ball, [0.006, -0.0105, 0]), add(toe, [0.004, -0.0095, 0]), 0.0285, 0.0205, 5, 0.002);
      });
    });
    P.groups = groups;
    return P;
  }

  /* the same surface the renderer draws, for measuring: distance from a point to the figure built from prims */
  function rcone(p, q) {
    const a = [q[0], q[1], q[2]], ba = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], r1 = q[6], r2 = q[7];
    const l2 = dot(ba, ba) || 1e-12, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, pa = sub(p, a), y = dot(pa, ba), z = y - l2;
    const qv = sub(mul(pa, l2), mul(ba, y)), x2 = dot(qv, qv), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
  }
  function dist(P, p) {
    let d = 1e9;
    for (const q of P) { const di = rcone(p, q), k = q[9], h = Math.max(k - Math.abs(d - di), 0) / k; d = Math.min(d, di) - h * h * k * 0.25; }
    return d;
  }
  /* how high over the floor the underside of the figure is above the point (x, z) */
  function under(P, x, z) { let y = 0; for (let i = 0; i < 80; i++) { const d = dist(P, [x, y, z]); if (d < 0.0005) break; y += d; if (y > 2) return Infinity; } return y; }

  /* the camera of the film at time t: shots cut on the beat, inside a shot the camera drifts slowly */
  function camera(ex, t) {
    const T = ex.shots[ex.shots.length - 1].to; const u = ((t % T) + T) % T;
    const s = ex.shots.find(q => u >= q.from && u < q.to) || ex.shots[0];
    /* the camera never stops inside a shot: half a steady drift, half an eased move */
    let k = (u - s.from) / (s.to - s.from); k = 0.5 * k + 0.5 * k * k * (3 - 2 * k);
    const eye = mix(s.eye[0], s.eye[1], k), look = mix(s.look[0], s.look[1], k);
    if (s.follow) look[1] += s.follow * (ex.shoulderY[0] - ex.shoulderY[1]) * (1 - phase(t, ex.tempo));
    const f = norm(sub(look, eye));
    return { eye: eye, look: look, fov: s.fov, lens: s.lens || 0, focus: s.focus ? dot(sub(s.focus, eye), f) : len(sub(look, eye)), index: ex.shots.indexOf(s), count: ex.shots.length, shot: s, u: u, k: (u - s.from) / (s.to - s.from) };
  }

  /* a world point on the picture: x and y in 0..1 from the top left corner, as the renderer draws it */
  function project(cam, p, aspect) {
    const f = norm(sub(cam.look, cam.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const d = sub(p, cam.eye), z = dot(d, f), tn = Math.tan(cam.fov * Math.PI / 360);
    return [0.5 + dot(d, r) / (z * tn * aspect) / 2, 0.5 - dot(d, u) / (z * tn) / 2, z];
  }

  return { ik2: ik2, phase: phase, pose: pose, prims: prims, camera: camera, project: project, B: B, HAND: HAND, hand: hand, dist: dist, under: under, EXERCISES: EXERCISES, len: len, sub: sub, add: add, mul: mul, dot: dot, norm: norm, mix: mix };
});
