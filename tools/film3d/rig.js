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

  const EXERCISES = {
    /* Push-up, standard: body in one line from heels to head, chest low over the floor, elbows about 45 degrees from the trunk. */
    pompki: {
      title: 'Pompki',
      tempo: [1.15, 0.35, 1.15, 0.35],
      reps: 3,
      ankle: v(0.0, 0.135, 0),            // the feet stay on their toes; the body turns about the ankles
      shoulderY: [0.6, 0.2],            // height of the shoulder joints at the top and at the bottom
      wrist: v(1.215, 0.052, 0.27),       // planted palms, a little wider than the shoulders (z mirrored for the other hand)
      elbowPole: [v(-0.6, 0.2, 0.75), v(-0.42, 0.86, 0.3)], // elbows go back and out, never straight to the sides
      shots: [
        { from: 0, to: 3, eye: [v(2.75, 1.0, 2.3), v(2.45, 0.9, 2.55)], look: [v(0.76, 0.26, 0), v(0.76, 0.22, 0)], fov: 24.5, title: 'POMPKI' },
        { from: 3, to: 6, eye: [v(0.62, 0.3, 3.5), v(0.76, 0.3, 3.5)], look: [v(0.68, 0.2, 0), v(0.74, 0.2, 0)], fov: 27, cue: 'line', text: 'CIAŁO W JEDNEJ LINII' },
        { from: 6, to: 9, eye: [v(2.05, 0.2, 2.75), v(1.85, 0.16, 2.85)], look: [v(0.95, 0.2, 0), v(0.98, 0.18, 0)], fov: 22, cue: 'gap', text: 'KLATKA NISKO NAD PODŁOGĄ' }
      ]
    }
  };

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
      /* the foot stands on the ball: toes forward on the floor, the heel up */
      J['ball' + S] = [ex.ankle[0] + 0.045, 0.04, s * B.footW];
      J['toe' + S] = [ex.ankle[0] + 0.105, 0.03, s * B.footW];
      J['heel' + S] = [ex.ankle[0] - 0.04, 0.2, s * B.footW];
      const w = [ex.wrist[0], ex.wrist[1], s * ex.wrist[2]];
      J['wrist' + S] = w;
      const p0 = ex.elbowPole[0], p1 = ex.elbowPole[1];
      const pole = [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, s * (p0[2] + (p1[2] - p0[2]) * k)];
      J['elbow' + S] = ik2(J['shoulder' + S], w, B.upper, B.fore, pole);
      J['knuckle' + S] = [w[0] + 0.095, 0.031, s * (ex.wrist[2] + 0.006)];
      J['finger' + S] = [w[0] + B.hand, 0.02, s * (ex.wrist[2] + 0.004)];
    });
    return J;
  }

  /* The body as rounded cones [ax,ay,az, bx,by,bz, ra, rb, material]: 0 body, 1 shorts, 2 shoes. The renderer blends neighbours smoothly. */
  function prims(J) {
    const P = [], c = (a, b, ra, rb, m) => P.push([a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, m || 0]);
    const ax = J.axis, bk = J.back;
    const off = (p, along, out) => add(add(p, mul(ax, along)), mul(bk, out));
    /* the trunk is wider than deep: every part of it is a pair of cones side by side */
    const pair = (p, q, w1, w2, r1, r2, m) => { c(add(p, [0, 0, w1]), add(q, [0, 0, w2]), r1, r2, m); c(add(p, [0, 0, -w1]), add(q, [0, 0, -w2]), r1, r2, m); };
    pair(off(J.pelvis, -0.02, 0.004), off(J.waist, -0.02, 0), 0.05, 0.05, 0.098, 0.09, 1);
    c(J.hipL, J.hipR, 0.088, 0.088, 1);
    pair(off(J.waist, -0.02, 0), off(J.chest, 0, -0.008), 0.05, 0.066, 0.09, 0.104, 0);
    pair(off(J.chest, 0, -0.008), off(J.shoulderC, -0.05, 0.0), 0.066, 0.07, 0.104, 0.09, 0);
    c(add(J.shoulderC, [0, 0, 0.13]), add(J.shoulderC, [0, 0, -0.13]), 0.066, 0.066, 0);
    c(off(J.shoulderC, 0.0, 0.01), off(J.neck, 0.03, 0.006), 0.054, 0.046, 0);
    c(off(J.head, -0.03, 0.004), off(J.head, 0.04, -0.006), 0.094, 0.086, 0);
    ['L', 'R'].forEach(S => {
      const hip = J['hip' + S], knee = J['knee' + S], ank = J['ankle' + S];
      c(hip, mix(hip, knee, 0.42), 0.082, 0.073, 1);
      c(mix(hip, knee, 0.42), knee, 0.071, 0.05, 0);
      c(knee, mix(knee, ank, 0.34), 0.049, 0.054, 0);
      c(mix(knee, ank, 0.34), ank, 0.054, 0.034, 0);
      c(J['heel' + S], J['ball' + S], 0.035, 0.04, 2);
      c(J['ball' + S], J['toe' + S], 0.04, 0.03, 2);
      const sh = J['shoulder' + S], el = J['elbow' + S], wr = J['wrist' + S];
      c(sh, sh, 0.062, 0.062, 0);
      c(sh, mix(sh, el, 0.5), 0.054, 0.05, 0);
      c(mix(sh, el, 0.5), el, 0.05, 0.04, 0);
      c(el, mix(el, wr, 0.35), 0.04, 0.043, 0);
      c(mix(el, wr, 0.35), wr, 0.043, 0.03, 0);
      c(wr, J['knuckle' + S], 0.033, 0.03, 0);
      c(J['knuckle' + S], J['finger' + S], 0.03, 0.019, 0);
    });
    return P;
  }

  /* the camera of the film at time t: shots cut on the beat, inside a shot the camera drifts slowly */
  function camera(ex, t) {
    const T = ex.shots[ex.shots.length - 1].to; const u = ((t % T) + T) % T;
    const s = ex.shots.find(q => u >= q.from && u < q.to) || ex.shots[0];
    let k = (u - s.from) / (s.to - s.from); k = k * k * (3 - 2 * k);
    return { eye: mix(s.eye[0], s.eye[1], k), look: mix(s.look[0], s.look[1], k), fov: s.fov, shot: s, u: u, k: (u - s.from) / (s.to - s.from) };
  }

  /* a world point on the picture: x and y in 0..1 from the top left corner, as the renderer draws it */
  function project(cam, p, aspect) {
    const f = norm(sub(cam.look, cam.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const d = sub(p, cam.eye), z = dot(d, f), tn = Math.tan(cam.fov * Math.PI / 360);
    return [0.5 + dot(d, r) / (z * tn * aspect) / 2, 0.5 - dot(d, u) / (z * tn) / 2, z];
  }

  return { ik2: ik2, phase: phase, pose: pose, prims: prims, camera: camera, project: project, B: B, EXERCISES: EXERCISES, len: len, sub: sub, add: add, mul: mul, dot: dot, norm: norm, mix: mix };
});
