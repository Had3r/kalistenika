/* The woman of the films for the programme "Po porodzie" (porod): the same skeleton, motion and light as the figure in rig.js, with her own
   proportions and clothes: narrower shoulders, a wider pelvis, softer limbs, hair in a knot on top of the head, a plain sleeveless top and long
   leggings with a high waistband. Her back has the same depth as his, so every pose in which the body lies on its back rests on the mat the same way.
   Three muscles of this programme lie deep inside: the diaphragm, the deep belly and the pelvic floor. They have no outline on the surface, so they are
   shown as a soft glow over the place, on top of the clothes (a region with a negative reach, see render.html). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.WOMAN = make(); })(this, function () {
  /* the measures that differ from B in rig.js */
  const BODY = { shW: 0.166, hipW: 0.1, footW: 0.1 };
  const DEEP = { brzuch_gleboki: 0.055 };   // how far each of them glows past its core, in metres
  /* The pelvic floor would light the seat, which stays loose in its exercises, if it glowed on the clothes. So it is drawn as what it is: a small bowl at the base of the
     pelvis, from the pubic bone to the tailbone, seen through the body; it lifts a little with the squeeze (k) and sinks back. side: -1 to 1 across the body, u: 0 to 1 from front to back. */
  const floorAt = (J, m, side, u, k) => { const F = J.frames.pelvis, q = Math.sin(Math.PI * u), w = 1 - 0.5 * side * side; return m.add(m.add(m.add(J.pelvis, m.mul(F.ax, -0.03 - q * w * (0.05 - 0.026 * k))), m.mul(F.bk, -0.066 + 0.118 * u)), m.mul(F.lt, side * 0.05)); };

  /* The diaphragm the same way: a dome under the lower ribs, which flattens and goes down as she breathes in (k). */
  const domeAt = (J, m, side, u, k) => { const F = J.frames.waist, q = Math.sin(Math.PI * u), w = 1 - 0.55 * side * side; return m.add(m.add(m.add(J.chest, m.mul(F.ax, -0.085 + q * w * (0.075 - 0.045 * k))), m.mul(F.bk, -0.085 + 0.155 * u)), m.mul(F.lt, side * 0.085)); };
  const INNER = { dno_miednicy: floorAt, przepona: domeAt };

  /* m: the vector helpers of rig.js; k: what prims() uses to add parts (c, head, off, both, pair, cut, P) */
  function parts(J, m, k) {
    const { add, mul, sub, dot, cross, norm, mix } = m, { c, head, off, both, pair, cut, P } = k;
    const F = J.frames, bk = J.back, br = 1 + 0.022 * (J.breath || 0), be = J.belly || 0;   // be: how far the belly and the lower ribs are filled with air, 0 to 1
    /* the edges of the clothes, each a point and the way out of the cloth: the waistband, the two ankles, the neckline (a round one: a ball, its middle and radius), the two armholes */
    P.cloth = [[off(J.waist, 0.035, 0), norm(add(F.pelvis.ax, F.waist.ax))]]
      .concat(['L', 'R'].map(S => [mix(J['knee' + S], J['ankle' + S], 0.95), norm(sub(J['ankle' + S], J['knee' + S]))]))
      .concat([[off(J.shoulderC, 0.05, -0.028), [0.088, 0, 0]]])
      .concat([1, -1].map(s => [off(J.shoulderC, 0, 0, s * 0.142), norm(add(mul(F.chest.lt, s), mul(F.chest.ax, 0.1)))]));
    P.woman = true;
    /* pelvis and seat */
    cut(1);
    pair([J.pelvis, -0.03, 0.008], [J.waist, -0.05, 0.008], 0.06, 0.042, 0.092, 0.08, 1, 0.035);
    c(J.hipL, J.hipR, 0.076, 0.076, 1, 0.012);
    both(s => c(off(J.waist, 0.02, 0.006, s * 0.044), off(J.pelvis, -0.07, 0.002, s * 0.102), 0.075, 0.083, 1, 0.02));   // the flank: one even line from the waist to the thigh
    both(s => c(off(J.pelvis, -0.012, 0.032, s * 0.06), off(J.pelvis, -0.045, 0.028, s * 0.064), 0.084, 0.08, 1, 0.04, 'posladki'));
    c(off(J.pelvis, 0.0, 0.03, 0), off(J.pelvis, -0.05, 0.026, 0), 0.083, 0.079, 1, 0.05);   // the cloth spans the seat: one smooth form
    both(s => c(off(J.pelvis, 0.0, -0.032, s * 0.07), off(J.pelvis, 0.05, -0.03, s * 0.06), 0.056, 0.05, 1, 0.035, 'zginacze_bioder'));
    /* waist and rib cage: slimmer than deep; the back keeps its depth */
    pair([J.waist, -0.05, 0.008], [J.waist, 0.05, 0.008], 0.042, 0.042, 0.08, 0.078, 0, 0.035);
    pair([J.waist, 0.05, 0.008], [J.chest, 0.0, 0.006], 0.042, 0.057, 0.078, 0.088 * br, 0, 0.035);
    pair([J.chest, 0.0, 0.006], [J.shoulderC, -0.06, 0.008], 0.057 + 0.005 * be, 0.066, 0.088 * br, 0.08 * br, 0, 0.035);
    both(s => c(off(J.waist, -0.02, -0.012, s * 0.064), off(J.chest, -0.03, -0.014, s * (0.08 + 0.006 * be)), 0.05, 0.053, 0, 0.035, 'skosne', { U: add(mul(F.waist.ax, 0.75), mul(F.waist.bk, 0.66)), V: add(mul(F.waist.ax, -0.66), mul(F.waist.bk, 0.75)) }));
    /* the belly: soft and a little round; it rises with the breath */
    both(s => c(off(J.waist, -0.06, -0.028 - 0.012 * be, s * 0.036), off(J.chest, -0.02, -0.026 - 0.006 * be, s * 0.044), 0.06, 0.056, 0, 0.04));
    both(s => c(off(J.waist, 0.035, -0.026 - 0.012 * be, s * 0.036), off(J.chest, -0.02, -0.024 - 0.006 * be, s * 0.044), 0.055, 0.053, 0, 0.004, 'brzuch', { U: F.waist.ax, V: F.waist.lt, kind: 2, ox: -0.02, sp: 0.078 }));
    c(off(J.waist, -0.075, -0.044 - 0.012 * be, 0), off(J.chest, -0.02, -0.034 - 0.006 * be, 0), 0.062, 0.05, 0, 0.045);
    both(s => c(off(J.waist, -0.05, 0.034, s * 0.03), off(J.waist, 0.06, 0.036, s * 0.032), 0.055, 0.055, 0, 0.03, 'ledzwie', { U: F.waist.ax, V: F.waist.lt }));
    both(s => c(off(J.waist, 0.09, 0.03, s * 0.062), off(J.shoulderC, -0.12, 0.03, s * 0.088), 0.056, 0.06, 0, 0.04, 'najszerszy', { U: add(mul(F.chest.ax, 0.8), mul(F.chest.lt, s * 0.6)), V: add(mul(F.chest.ax, -0.6), mul(F.chest.lt, s * 0.8)) }));
    /* the chest under a sports top: one calm, soft form */
    both(s => c(off(J.shoulderC, -0.12, -0.034 * br, s * 0.06), off(J.shoulderC, -0.1, -0.03 * br, s * 0.082), 0.055, 0.048, 0, 0.045, 'klatka', { U: mul(F.chest.lt, s), V: F.chest.ax, kind: 1, ox: 0.13, oy: 0.06, R: 0.13 }));
    both(s => c(off(J.shoulderC, -0.152, -0.048 * br, s * 0.056), off(J.shoulderC, -0.15, -0.044 * br, s * 0.068), 0.057, 0.055, 0, 0.05));
    c(off(J.shoulderC, -0.155, -0.05 * br, 0), off(J.shoulderC, -0.1, -0.034 * br, 0), 0.054, 0.045, 0, 0.05);   // the cloth runs straight across the middle
    both(s => c(off(J.shoulderC, -0.15, 0.034, s * 0.066), off(J.shoulderC, -0.075, 0.036, s * 0.082), 0.046, 0.046, 0, 0.045, 'grzbiet_gora', { U: mul(F.chest.lt, s), V: F.chest.ax }));
    c(off(J.shoulderC, -0.1, 0.034, 0), off(J.shoulderC, -0.01, 0.022, 0), 0.05, 0.042, 0, 0.05);   // the upper back between the shoulder blades
    P.trunk = P.length;
    /* the shoulder girdle, cut by the neckline and by both armholes */
    cut(7);
    c(off(J.shoulderC, -0.01, 0.008, 0.115), off(J.shoulderC, -0.01, 0.008, -0.115), 0.046, 0.046, 0, 0.03);
    both(s => c(off(J.shoulderC, 0.042, 0.02, s * 0.022), off(J.shoulderC, -0.012, 0.01, s * 0.15), 0.036, 0.031, 0, 0.045));   // the slope from the neck to the shoulder
    both(s => c(off(J.shoulderC, 0.022, 0.026, s * 0.026), off(J.shoulderC, -0.008 + Math.max(0, J.girdle || 0), 0.02, s * 0.118), 0.042, 0.034 + 0.25 * Math.max(0, J.girdle || 0), 0, 0.045, 'grzbiet_gora', { U: add(mul(F.chest.lt, s), mul(F.chest.ax, -0.35)), V: add(mul(F.chest.ax, 1), mul(F.chest.lt, s * 0.35)) }));
    /* neck, head and hair */
    const hd = J.head;
    cut(4);
    c(off(J.shoulderC, 0.0, 0.016), off(hd, -0.05, 0.024), 0.041, 0.036, 0, 0.025);
    both(s => c(off(J.shoulderC, 0.012, 0.02, s * 0.055), off(hd, -0.05, 0.022, s * 0.026), 0.026, 0.024, 0, 0.022, 'szyja'));
    cut(0);
    c(off(hd, 0.018, 0.018), off(hd, 0.03, 0.002), 0.076, 0.074, 0, 0.02);
    c(off(hd, 0.012, -0.026), off(hd, -0.078, -0.05), 0.063, 0.029, 0, 0.02);
    both(s => c(off(hd, -0.03, -0.004, s * 0.062), off(hd, 0.004, 0.004, s * 0.065), 0.01, 0.015, 0, 0.012));
    c(off(hd, 0.026, 0.0255), off(hd, 0.041, 0.012), 0.0775, 0.0745, 9, 0.003);   // the hair lies close to the back and the top of the skull
    c(off(hd, 0.122, 0.03), off(hd, 0.132, 0.03), 0.033, 0.03, 9, 0.012);         // the knot, on top, so the head can lie flat on the mat
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, hip = J['hip' + S], knee = J['knee' + S], ank = J['ankle' + S], lbk = J['legBack' + S], kf = J['legFront' + S];
      const ax = norm(sub(knee, hip)), kin = mul(norm(cross(ax, kf)), -s), at = (q, front, ins) => add(add(mix(hip, knee, q), mul(kf, front)), mul(kin, ins)), fb = { U: ax, V: kin };
      /* the thigh: full at the hip, an even taper to the knee */
      cut(0);
      c(mix(hip, knee, 0.1), knee, 0.083, 0.05, 1, 0.006);
      c(at(0.2, 0.012, 0), at(0.8, 0.006, 0), 0.074, 0.048, 1, 0.02);
      c(at(0.2, -0.014, 0), at(0.8, -0.006, 0), 0.073, 0.047, 1, 0.02);
      c(at(0.15, 0, 0.014), at(0.7, 0, 0.004), 0.073, 0.05, 1, 0.02);
      head(at(0.3, 0.044, 0), at(0.86, 0.034, 0), 0.034, 0.016, 'czworoglowe', fb);
      head(at(0.3, 0.03, -0.034), at(0.84, 0.02, -0.027), 0.036, 0.017, 'czworoglowe', fb);
      head(at(0.45, 0.031, 0.031), at(0.87, 0.023, 0.025), 0.032, 0.021, 'czworoglowe', fb);
      [-1, 1].forEach(h => head(at(0.34, -0.04, h * 0.021), at(0.86, -0.029, h * 0.021), 0.036, 0.015, 'dwuglowe', fb));
      head(at(0.28, 0.026, 0.037), at(0.72, 0.016, 0.034), 0.035, 0.014, 'przywodziciele', { U: ax, V: kf });
      head(at(0.28, -0.026, 0.037), at(0.8, -0.014, 0.031), 0.035, 0.014, 'przywodziciele', { U: ax, V: kf });
      c(add(knee, mul(lbk, -0.003)), add(knee, mul(lbk, -0.0029)), 0.05, 0.05, 1, 0.014);
      /* the lower leg, in the leggings down to the ankle */
      c(add(mix(knee, ank, 0.08), mul(lbk, 0.008)), add(mix(knee, ank, 0.68), mul(lbk, 0.008)), 0.044, 0.029, 1, 0.02);
      c(add(mix(knee, ank, 0.27), mul(lbk, 0.017)), add(mix(knee, ank, 0.34), mul(lbk, 0.016)), 0.04, 0.037, 1, 0.03);
      cut(S === 'L' ? 2 : 3);
      c(knee, ank, 0.048, 0.033, 1, 0.01);
      { const a2 = norm(sub(ank, knee)), cin = mul(norm(cross(a2, lbk)), s), al = (q, back, ins) => add(add(mix(knee, ank, q), mul(lbk, back)), mul(cin, ins)), f2 = { U: a2, V: cin };
        head(al(0.23, 0.031, -0.02), al(0.5, 0.033, -0.008), 0.032, 0.01, 'lydki', f2);
        head(al(0.26, 0.031, 0.02), al(0.57, 0.031, 0.008), 0.032, 0.01, 'lydki', f2); }
      /* the arm: bare, soft, without hard muscle shapes; the armhole cuts the top where it reaches the shoulder */
      const sh = J['shoulder' + S], el = J['elbow' + S], wr = J['wrist' + S], ua = norm(sub(el, sh)), tf = J['armBack' + S], hg = norm(cross(ua, tf));
      const at3 = (o, q, a) => add(add(sh, mul(o, q)), mul(ua, a)), inArm = (q, back, side) => add(add(mix(sh, el, q), mul(tf, back)), mul(hg, side));
      cut(S === 'L' ? 5 : 6);
      c(add(add(sh, mul(F.chest.ax, -0.014)), mul(F.chest.lt, -s * 0.006)), mix(sh, el, 0.5), 0.046, 0.032, 0, 0.03);
      head(at3(bk, -0.024, -0.008), at3(bk, -0.022, 0.03), 0.034, 0.029, 'barki_przod', { U: ua, V: cross(ua, tf), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      head(at3(mul(F.chest.lt, s), 0.016, -0.006), at3(mul(F.chest.lt, s), 0.013, 0.034), 0.034, 0.029, 'barki_bok', { U: ua, V: tf, kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      head(at3(bk, 0.024, -0.008), at3(bk, 0.022, 0.03), 0.034, 0.029, 'barki_tyl', { U: ua, V: cross(ua, tf), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      cut(0);
      c(add(sh, mul(ua, 0.01)), el, 0.043, 0.0335, 0, 0.01);
      c(inArm(0.05, 0.004, 0), inArm(0.85, 0.003, 0), 0.0405, 0.03, 0, 0.015);
      [-1, 1].forEach(h => head(inArm(0.38, 0.022, h * 0.012), inArm(0.84, 0.02, h * 0.006), 0.026, 0.015, 'triceps', { U: ua, V: hg }));
      head(inArm(0.4, -0.02, 0), inArm(0.84, -0.015, 0), 0.026, 0.018, 'biceps', { U: ua, V: hg });
      c(el, add(el, [0, 1e-4, 0]), 0.033, 0.033, 0, 0.004);
      c(el, wr, 0.0345, 0.0245, 0, 0.006);
      c(mix(el, wr, 0.16), mix(el, wr, 0.6), 0.0345, 0.0235, 0, 0.02);
      { const a2 = norm(sub(wr, el)), pm = norm(cross(a2, hg)), sd = cross(a2, pm);
        [-1, 1].forEach(h => head(add(mix(el, wr, 0.27), mul(pm, h * 0.02)), add(mix(el, wr, 0.68), mul(pm, h * 0.016)), 0.023, 0.009, 'przedramiona', { U: a2, V: sd })); }
    });
    /* the deep muscles: only where they are, no surface of their own */
    cut(0);
    both(s => head(off(J.pelvis, 0.07, -0.05, s * 0.012), off(J.waist, -0.035, -0.045, s * 0.018), 0.05, 0.048, 'brzuch_gleboki'));
  }

  /* the exercises: the same kinds of data as EXERCISES in rig.js, every one with woman: true */
  function exercises(E, lvl, v, HAND, musclesOf, rest, tools) {
    const W = {}, hook = { root: { at: v(0.45, 0.121, 0), pitch: -1.6, roll: 180 }, leg: { ankle: v(0.1, 0.108, 0.1), pole: v(0, 1, 0), foot: { flat: v(-1, 0, 0) } } };
    const one = (eye, look, fov) => [{ from: 0, to: 10, eye: [eye, eye], look: [look, look], fov: fov, focus: look, lens: 0.003 }];
    /* standing, only for looking at the figure */
    W.w_stoi = { title: 'Postać', kind: 'keyed', woman: true, standing: true, hold: true, breath: 4, tempo: [1, 1, 1, 1], reps: 1, matX: 0.72, poster: 1,
      root: { at: v(0.75, 0.958, 0), pitch: 90 }, poses: [{ spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 5, out: 13, elbow: 12 }, leg: { ankle: v(0.75, 0.108, 0.11), pole: v(1, 0, 0.1), foot: { flat: v(0.99, 0, 0.12) } } }, {}],
      shots: one(v(3.6, 1.2, 3.4), v(0.75, 0.9, 0), 25) };
    W.w_stoi.poses[1] = W.w_stoi.poses[0];
    /* The cameras for the exercises on the back: from the side, calm, never from the feet. name: [eye, the same a little later, look, field of view] */
    const CAM = {
      side: [v(0.15, 0.85, 3.05), v(0.3, 0.8, 3.1), v(0.5, 0.2, 0), 26],
      head: [v(2.15, 1.15, 2.35), v(2.05, 1.1, 2.45), v(0.52, 0.16, 0), 25],
      near: [v(0.45, 0.55, 2.2), v(0.55, 0.52, 2.2), v(0.58, 0.17, 0), 27],
      sideUp: [v(0.15, 0.9, 3.25), v(0.3, 0.86, 3.3), v(0.36, 0.33, 0), 32],
      headUp: [v(2.2, 1.3, 2.5), v(2.1, 1.25, 2.6), v(0.34, 0.3, 0), 32],
      lowUp: [v(0.0, 0.55, 2.9), v(0.12, 0.53, 2.9), v(0.34, 0.33, 0), 34],
      nearUp: [v(0.45, 0.6, 2.45), v(0.55, 0.57, 2.45), v(0.5, 0.26, 0), 33],
      legs: [v(-0.35, 0.75, 2.9), v(-0.2, 0.72, 2.95), v(0.22, 0.22, 0), 27] };
    const shot = (from, to, cam, over) => { const c = CAM[cam] || cam; return Object.assign({ from: from, to: to, eye: [c[0], c[1]], look: [c[2], c[2]], fov: c[3], focus: v(c[2][0], c[2][1], 0.1), lens: 0.003 }, over); };
    const says = text => ({ cue: 'text', text: text });
    const only = (key, level, keep) => { const m = musclesOf(key, level); return Object.assign(m, { unlit: (m.also || []).filter(k => (keep || []).indexOf(k) < 0) }); };   // only the muscles the caption names are lit
    const thumb = (t, cam) => { const c = CAM[cam || 'side']; return { t: t, eye: c[0], look: c[2], fov: c[3] }; };
    const spineFlat = { lumbar: 0, thoracic: 0, neck: 5, head: 0 }, side = z => ({ wrist: v(0.47, HAND.wristY, 0.26), pole: v(0.2, -0.25, 1), fwd: v(-1, 0, 0.1), palm: v(0, -1, 0) });
    const onBack = { spine: spineFlat, leg: hook.leg, arm: side() };
    /* breathing with the diaphragm, on the back: one hand on the belly, the other on the lower ribs; they rise and sink with the breath */
    const lie = { spine: spineFlat, leg: hook.leg,
      arm: { R: { wrist: v(0.585, 0.25, 0.14), pole: v(-0.5, -0.87, 1), fwd: v(-0.2, 0, -1), palm: v(0, -1, 0), curl: 'lay' }, L: { wrist: v(0.735, 0.25, 0.165), pole: v(0, -0.78, 1), fwd: v(-0.1, 0, -1), palm: v(0, -1, 0), curl: 'lay' } } };
    W.w_oddech = { title: 'Oddech przeponowy', kind: 'keyed', woman: true, belly: k => k, tempo: [4, 0.4, 5, 0.6], reps: 2, matX: 0.55, poster: 4.2, muscles: only('porod.oddech', 0), effort: 0.5, thumb: thumb(4.2),
      root: hook.root, poses: [lie, lie], after: D => ['L', 'R'].forEach(S => rest(D, S, 'oddech')), shots: [
        shot(0, 4.4, 'side', { title: 'ODDECH PRZEPONOWY', muscles: true }),
        shot(4.4, 10, 'head', says('DŁUGI, SPOKOJNY WYDECH USTAMI')),
        shot(10, 20, 'near', says('NA WDECHU ŻEBRA IDĄ NA BOKI')) ] };
    /* the pelvic floor: nothing moves but the breath; the glow comes up with the squeeze on the breath out and goes out completely. While it is held she goes on breathing. */
    const quiet = (k, t) => 0.5 * (1 - k) + k * 0.18 * (1 - Math.cos(2 * Math.PI * t / 4)) / 2;
    W.w_dno_krotko = { title: 'Dno miednicy: krótkie napięcia', kind: 'keyed', woman: true, belly: quiet, tempo: [1.5, 1, 1.5, 2], reps: 3, matX: 0.55, poster: 2, muscles: only('porod.dno', 0), effort: 0, thumb: thumb(2), root: hook.root, poses: [onBack, onBack], shots: [
        shot(0, 6, 'side', { title: 'KRÓTKIE NAPIĘCIA DNA MIEDNICY', muscles: true }),
        shot(6, 12, 'near', says('ZAMKNIJ I LEKKO UNIEŚ Z WYDECHEM')),
        shot(12, 18, 'head', says('PUŚĆ CAŁKOWICIE I ODPOCZNIJ')) ] };
    W.w_dno = lvl(W.w_dno_krotko, { title: 'Dno miednicy: napięcie i rozluźnienie', tempo: [2, 4, 2, 3], reps: 2, poster: 3, muscles: only('porod.dno', 1), thumb: thumb(3), shots: [
        shot(0, 8, 'side', { title: 'NAPIĘCIE DNA MIEDNICY', muscles: true }),
        shot(8, 11, 'head', says('PUŚĆ CAŁKOWICIE')),
        shot(11, 22, 'near', says('POŚLADKI, UDA I BRZUCH SĄ LUŹNE')) ] });
    W.w_dno_dlugo = lvl(W.w_dno_krotko, { title: 'Dno miednicy: długie napięcia', tempo: [2, 8, 2, 4], reps: 2, poster: 4, muscles: only('porod.dno', 2), thumb: thumb(4), shots: [
        shot(0, 12, 'side', { title: 'DŁUGIE NAPIĘCIA DNA MIEDNICY', muscles: true }),
        shot(12, 16, 'head', says('PUŚĆ CAŁKOWICIE')),
        shot(16, 32, 'near', says('TRZYMAJ I ODDYCHAJ SPOKOJNIE')) ] });
    /* the deep belly: on the breath out the lower belly goes a little in, toward the spine; the pelvis and the back stay still */
    const drawn = (k, t) => 0.6 * (1 - k) - 0.5 * k + k * 0.12 * (1 - Math.cos(2 * Math.PI * t / 4)) / 2;
    W.w_brzuch = { title: 'Aktywacja brzucha głębokiego', kind: 'keyed', woman: true, belly: drawn, tempo: [2, 4, 2, 2], reps: 2, matX: 0.55, poster: 3, muscles: only('porod.brzuch', 0), effort: 0.1, thumb: thumb(3), root: hook.root, poses: [onBack, onBack], shots: [
        shot(0, 8, 'side', { title: 'AKTYWACJA BRZUCHA GŁĘBOKIEGO', muscles: true }),
        shot(8, 16, 'near', says('DÓŁ BRZUCHA DO ŚRODKA Z WYDECHEM')),
        shot(16, 20, 'head', says('GDY BLIZNA CIĄGNIE, NAPNIJ LŻEJ')) ] };
    W.w_brzuch_dlugo = lvl(W.w_brzuch, { title: 'Aktywacja brzucha głębokiego, dłużej', tempo: [2, 8, 2, 3], poster: 4, muscles: only('porod.brzuch', 1), thumb: thumb(4), shots: [
        shot(0, 12, 'side', { title: 'DŁUGIE NAPIĘCIE BRZUCHA', muscles: true }),
        shot(12, 25, 'near', says('ODDYCHAJ SPOKOJNIE')),
        shot(25, 30, 'head', says('KLATKA I BARKI SĄ LUŹNE')) ] });
    /* tilts of the pelvis: from the natural arch the lower back goes down to the mat and the tailbone tucks under; the seat and the rib cage stay on the mat */
    const ARCH = 7, TUCK = -6, sin = a => Math.sin(a * Math.PI / 180), asin = x => Math.asin(x) * 180 / Math.PI;
    W.w_miednica = { title: 'Przechylenia miednicy', kind: 'keyed', woman: true, belly: k => 0.5 * (1 - k), tempo: [2, 0.6, 2, 0.6], reps: 3, matX: 0.55, poster: 2.3, muscles: only('porod.miednica', 0), effort: 0.2, thumb: thumb(2.3, 'near'), root: hook.root, poses: [onBack, onBack],
      after: D => { const p = -1.6 + ARCH + (TUCK - ARCH) * D.k, yc = 0.121 + 0.36 * sin(-1.6); let y = 0.121;
        for (let i = 0; i < 4; i++) { const w = asin((yc - y - 0.17 * sin(p)) / 0.19); D.root = { at: v(0.45, y, 0), f: tools.frame(p, 0, 180) }; D.spine = Object.assign({}, spineFlat, { lumbar: w - p, thoracic: -1.6 - w }); y -= tools.seat(D) - 0.0005; } },
      shots: [
        shot(0, 5.2, 'side', { title: 'PRZECHYLENIA MIEDNICY', muscles: true }),
        shot(5.2, 10.4, [v(0.5, 0.3, 2.0), v(0.55, 0.29, 2.0), v(0.58, 0.14, 0), 27], says('NA WYDECHU LĘDŹWIE DO PODŁOGI')),
        shot(10.4, 15.6, 'head', says('RUCH JEST MAŁY I PŁYNNY')) ] };
    /* the heel slides out over the mat until the leg is straight, and back; the other leg stays bent */
    W.w_pieta = { title: 'Wysuwanie pięty', kind: 'keyed', woman: true, sides: 'R', belly: k => 0.3 * (1 - k), tempo: [2, 0.6, 2, 0.6], reps: 3, matX: 0.42, poster: 2.3, muscles: only('porod.pieta', 0), effort: 0.5, thumb: thumb(2.3, 'legs'), root: hook.root, poses: [onBack, onBack],
      after: D => tools.heelSlide(D, 'R', 0.1, -0.402), shots: [
        shot(0, 5.2, 'legs', { title: 'WYSUWANIE PIĘTY', muscles: true }),
        shot(5.2, 10.4, [v(1.3, 1.25, 2.6), v(1.2, 1.2, 2.7), v(0.25, 0.14, 0), 29], says('WYSUŃ PIĘTĘ NA WYDECHU')),
        shot(10.4, 15.6, [v(0.25, 0.45, 2.7), v(0.35, 0.43, 2.7), v(0.3, 0.18, 0), 29], says('MIEDNICA SIĘ NIE KOŁYSZE')) ] };
    /* lifting the hips: a small lift, the whole one with two or three seconds at the top, and on one leg */
    const bridge = (o, shots) => lvl(E.bridge2, Object.assign({ woman: true, ankle: v(0.1, 0.108, 0.1), hand: [0.54, 0.27], thumb: undefined, shots: shots }, o));
    const low = [v(0.0, 0.5, 2.7), v(0.12, 0.48, 2.7), v(0.42, 0.22, 0), 28];
    W.w_most_maly = bridge({ title: 'Unoszenie bioder, mały zakres', tempo: [1.2, 0.6, 1.2, 0.6], part: 0.28, poster: 1.5, thumb: thumb(1.5), muscles: only('porod.most', 0) }, [
      shot(0, 3.6, 'side', { title: 'MAŁE UNOSZENIE BIODER', muscles: true }), shot(3.6, 7.2, low, says('TYLKO KILKA CENTYMETRÓW')), shot(7.2, 10.8, 'head', says('UNOŚ BIODRA NA WYDECHU')) ]);
    W.w_most = bridge({ title: 'Unoszenie bioder', tempo: [1.2, 2, 1.2, 0.6], poster: 2.2, thumb: thumb(2.2), muscles: only('porod.most', 1) }, [
      shot(0, 5, 'side', { title: 'UNOSZENIE BIODER', muscles: true }), shot(5, 10, 'head', says('UNIEŚ BIODRA Z WYDECHEM')), shot(10, 15, low, says('NIE WYPYCHAJ ŻEBER W GÓRĘ')) ]);
    W.w_most_dlugo = bridge({ title: 'Unoszenie bioder z zatrzymaniem', tempo: [1.2, 3, 1.2, 0.6], poster: 2.7, thumb: thumb(2.7), muscles: only('porod.most', 2) }, [
      shot(0, 6, 'side', { title: 'UNOSZENIE BIODER', muscles: true }), shot(6, 12, low, says('ZATRZYMAJ TRZY SEKUNDY NA GÓRZE')), shot(12, 18, 'head', says('UNIEŚ BIODRA Z WYDECHEM')) ]);
    W.w_most_jedna = bridge({ title: 'Unoszenie bioder na jednej nodze', single: 'L', sides: 'R', tempo: E.bridge.tempo, poster: 1.3, thumb: thumb(1.3), muscles: Object.assign(only('porod.most', 3), { side: 'R' }) }, (T => [
      shot(0, T, 'sideUp', { title: 'BIODRA W GÓRĘ NA JEDNEJ NODZE', muscles: true }), shot(T, 2 * T, 'headUp', says('BIODRA SĄ CAŁY CZAS RÓWNO')), shot(2 * T, 3 * T, 'lowUp', says('UNIEŚ BIODRA Z WYDECHEM')) ])(E.bridge.tempo.reduce((a, b) => a + b, 0)));
    /* marching on the back: one foot leaves the mat until the knee is over the hip, and comes back; then the other leg */
    const march = (o, shots) => Object.assign({ kind: 'keyed', woman: true, alternate: true, belly: k => 0.3 * (1 - k), reps: 4, matX: 0.55, effort: 0.5, root: hook.root, footUp: true,
      poses: [onBack, { spine: spineFlat, arm: {}, leg: { in: { ankle: v(0.032, 0.561, 0.1), pole: v(0.35, 1, 0) }, out: {} } }], after: D => tools.footUp(D, D.moving, 90 * D.k), shots: shots }, o);
    W.w_marsz = march({ title: 'Marsz na leżąco', tempo: [2, 0.6, 2, 0.6], poster: 2.3, thumb: thumb(2.3), muscles: only('porod.marsz', 0) }, [
      shot(0, 5.2, 'side', { title: 'MARSZ NA LEŻĄCO', muscles: true }), shot(5.2, 10.4, 'head', says('UNIEŚ STOPĘ NA WYDECHU')), shot(10.4, 20.8, 'nearUp', says('BRZUCH ZOSTAJE PŁASKI')) ]);
    W.w_marsz_dlugo = march({ title: 'Marsz na leżąco z zatrzymaniem', tempo: [2, 2, 2, 0.6], poster: 3, thumb: thumb(3), muscles: only('porod.marsz', 1) }, [
      shot(0, 6.6, 'side', { title: 'MARSZ NA LEŻĄCO', muscles: true }), shot(6.6, 13.2, 'nearUp', says('ZATRZYMAJ KOLANO NAD BIODREM')), shot(13.2, 26.4, 'head', says('MIEDNICA SIĘ NIE KOŁYSZE')) ]);
    /* lying on the side: the upper leg goes up to the height of the hip, the toes point forward, one hip stays over the other */
    const SL = E.r_nogabok, sideLeg = (o, shots) => Object.assign({ kind: 'keyed', woman: true, sides: 'L', sideRaise: 'L', reps: 3, matX: 0.62, root: SL.root, shots: shots,
      poses: [-7, 9].map(out => ({ spine: SL.poses[0].spine, arm: { L: Object.assign({}, SL.poses[0].arm.L, { wrist: v(0.86, 0.04, -0.235) }), R: { wrist: v(1.55, 0.032, 0.0), pole: v(0, 1, 0.3), fwd: v(1, 0, 0), palm: v(0, 1, 0) } }, leg: { L: { flex: 0, out: out, knee: 0, point: 4 }, R: { flex: 40, out: -3, knee: 70, point: 20 } } })), after: D => tools.sideLie(D) }, o);
    const SC = { front: [v(0.1, 0.95, 3.1), v(0.25, 0.9, 3.15), v(0.4, 0.2, 0), 28], back: [v(1.5, 1.7, -2.6), v(1.35, 1.65, -2.7), v(0.52, 0.02, 0), 34], top: [v(1.0, 1.9, 2.2), v(0.9, 1.88, 2.3), v(0.5, 0.06, 0), 35] };
    W.w_nogabok = sideLeg({ title: 'Unoszenie nogi w leżeniu bokiem', tempo: [1.8, 0.4, 1.8, 0.5], poster: 2, thumb: Object.assign(thumb(2), { eye: SC.front[0], look: SC.front[2], fov: 28 }), muscles: Object.assign(only('porod.nogabok', 0), { side: 'L' }) }, [
      shot(0, 4.5, SC.back, { title: 'UNOSZENIE NOGI BOKIEM', muscles: true }), shot(4.5, 9, SC.front, says('NOGA DO WYSOKOŚCI BIODRA')), shot(9, 13.5, SC.top, says('BIODRO NIE UCIEKA W TYŁ')) ]);
    W.w_nogabok_dlugo = sideLeg({ title: 'Unoszenie nogi w leżeniu bokiem z zatrzymaniem', tempo: [1.2, 3, 1.2, 0.6], poster: 2.7, thumb: Object.assign(thumb(2.7), { eye: SC.front[0], look: SC.front[2], fov: 28 }), muscles: Object.assign(only('porod.nogabok', 1), { side: 'L' }) }, [
      shot(0, 6, SC.back, { title: 'UNOSZENIE NOGI BOKIEM', muscles: true }), shot(6, 12, SC.front, says('ZATRZYMAJ NOGĘ TRZY SEKUNDY')), shot(12, 18, SC.top, says('NOGA WRACA POWOLI')) ]);
    /* on hands and knees: the leg alone, then the arm and the opposite leg; the back does not move */
    const BD = E.birddog, Q = BD.poses, hands = { wrist: v(0.99, HAND.wristY, 0.166) };
    const QC = { side: [v(0.55, 0.95, 3.9), v(0.75, 0.9, 3.9), v(0.72, 0.33, 0), 29], head: [v(3.1, 1.55, 2.3), v(2.95, 1.45, 2.5), v(0.72, 0.32, 0), 29], back: [v(-0.3, 1.75, 3.2), v(-0.15, 1.68, 3.3), v(0.66, 0.3, 0), 31] };
    const kneel = { spine: Q[0].spine, arm: Object.assign({}, Q[0].arm, hands), leg: Q[0].leg };
    W.w_ptak_noga = { title: 'Bird-dog, tylko noga', kind: 'keyed', woman: true, sides: true, matX: 0.6, tempo: [1.8, 0.4, 1.8, 0.5], reps: 3, root: BD.root, poster: 2, thumb: { t: 2, eye: QC.side[0], look: QC.side[2], fov: 29 },
      muscles: Object.assign(only('porod.ptak', 0), { side: 'L', both: ['ledzwie'] }), poses: [Object.assign({}, kneel, { leg: { L: Q[0].leg, R: Q[0].leg } }), { spine: Q[1].spine, arm: {}, leg: { L: Q[1].leg.in, R: Q[1].leg.out } }],
      shots: [shot(0, 4.5, QC.back, { title: 'WYSUWANIE NOGI W TYŁ', muscles: true }), shot(4.5, 9, QC.side, says('OBIE DŁONIE ZOSTAJĄ NA PODŁODZE')), shot(9, 13.5, QC.head, says('WYSUŃ NOGĘ Z WYDECHEM'))] };
    const bird = (o, shots) => lvl(BD, Object.assign({ woman: true, muscles: only('porod.ptak', 1), shots: shots,
      poses: [kneel, { spine: Q[1].spine, arm: { opp: true, in: Object.assign({}, Q[1].arm.in, { wrist: v(1.54, 0.6, 0.166) }), out: {} }, leg: Q[1].leg }] }, o));
    W.w_ptak = bird({ tempo: [1.8, 0.4, 1.8, 0.5], reps: 4, poster: 2, thumb: { t: 2, eye: QC.side[0], look: QC.side[2], fov: 29 } }, [
      shot(0, 4.5, QC.back, { title: 'BIRD DOG', muscles: true }), shot(4.5, 9, QC.side, says('RĘKA W PRZÓD, PRZECIWNA NOGA W TYŁ')), shot(9, 18, QC.head, says('BRZUCH NIE OPADA W DÓŁ')) ]);
    W.w_ptak_dlugo = bird({ title: 'Bird-dog z zatrzymaniem', tempo: [1.2, 3, 1.2, 0.6], reps: 4, poster: 2.7, muscles: only('porod.ptak', 2), thumb: { t: 2.7, eye: QC.side[0], look: QC.side[2], fov: 29 } }, [
      shot(0, 6, QC.back, { title: 'BIRD DOG', muscles: true }), shot(6, 12, QC.side, says('ZATRZYMAJ TRZY SEKUNDY')), shot(12, 24, QC.head, says('PLECY SĄ NIERUCHOME')) ]);
    /* push-ups against the wall: the straight body leans about the ankles, the hands stay at the height of the shoulders */
    const wallHand = { wrist: v(1.274, 1.37, 0.2), pole: v(-0.25, -1, 0.75), fwd: v(0, 1, -0.1), palm: v(1, 0, 0) }, stand = { lumbar: 0, thoracic: 1, neck: -5, head: -1 };
    const VC = { side: [v(0.3, 1.0, 5.0), v(0.5, 0.96, 5.0), v(0.75, 0.74, 0), 26.6], front: [v(1.24, 0.95, 4.7), v(1.16, 0.93, 4.75), v(0.8, 0.66, 0), 30], back: [v(-2.5, 1.5, 3.7), v(-2.3, 1.42, 3.9), v(0.72, 0.74, 0), 27], close: [v(0.95, 1.35, 3.0), v(1.05, 1.3, 3.0), v(0.92, 1.12, 0), 28.4] };
    const wall = (o, x, tilt, raise, shots) => Object.assign({ kind: 'keyed', woman: true, standing: true, wallPush: true, boxes: [tools.WALL], matX: 0.5, tempo: [1.8, 0.4, 1.8, 0.5], reps: 3, poster: 2, thumb: { t: 2, eye: VC.side[0], look: VC.side[2], fov: 25 },
      root: { at: v(x + 0.1, 0.95, 0), pitch: 85 }, poses: [0, 1].map(() => ({ spine: stand, arm: wallHand, leg: { ball: v(x + 0.082, 0, 0.1), raise: raise, pole: v(1, 0, 0.02) } })), after: D => tools.lean(D, tilt[0] + (tilt[1] - tilt[0]) * D.k), shots: shots }, o);
    W.w_sciana = wall({ title: 'Pompki przy ścianie', muscles: only('porod.sciana', 0) }, 0.6, [6, 20], 0, [
      shot(0, 4.5, VC.front, { title: 'POMPKI PRZY ŚCIANIE', muscles: true }), shot(4.5, 9, VC.side, says('CIAŁO ZOSTAJE PROSTE')), shot(9, 13.5, VC.close, says('ODEPCHNIJ SIĘ NA WYDECHU')) ]);
    W.w_sciana_dalej = wall({ title: 'Pompki przy ścianie, stopy dalej', muscles: only('porod.sciana', 1) }, 0.36, [15, 29], 14, [
      shot(0, 4.5, VC.front, { title: 'POMPKI PRZY ŚCIANIE', muscles: true }), shot(4.5, 9, VC.side, says('STOPY O PÓŁ KROKU DALEJ')), shot(9, 13.5, VC.close, says('ODEPCHNIJ SIĘ NA WYDECHU')) ]);
    /* to a chair and up again, and the same half way down without one */
    const KC = { side: [v(0.9, 1.0, 5.0), v(1.1, 0.96, 5.0), v(0.62, 0.74, 0), 26.6], front: [v(3.5, 1.45, 3.3), v(3.25, 1.35, 3.55), v(0.62, 0.74, 0), 30], low: [v(4.1, 1.15, 1.6), v(4.0, 1.1, 1.8), v(0.62, 0.68, 0), 36.5] };
    const squatFeet = { ankle: v(0.75, 0.108, 0.11), pole: v(1, 0, 0.1), foot: { flat: v(0.99, 0, 0.12) } };
    const squat = (o, low, shots) => Object.assign({ kind: 'keyed', woman: true, standing: true, matX: 0.6, tempo: [1.8, 0.4, 1.8, 0.5], reps: 3, poster: 2, thumb: { t: 2, eye: KC.side[0], look: KC.side[2], fov: 25 },
      root: { at: [v(0.75, 0.958, 0), low.at], pitch: [90, low.pitch] }, poses: [{ spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 6, out: 13, elbow: 12 }, leg: squatFeet }, { spine: { lumbar: 2, thoracic: 2, neck: -14, head: -5 }, arm: { flex: low.arm, out: 4, elbow: 8 }, leg: {} }], shots: shots }, o);
    W.w_krzeslo = squat({ title: 'Przysiad do krzesła', boxes: tools.CHAIR(0.5, 0.43), chairSquat: true, muscles: only('porod.krzeslo', 0) }, { at: v(0.4, 0.57, 0), pitch: 60, arm: 112 }, [
      shot(0, 4.5, KC.front, { title: 'PRZYSIAD DO KRZESŁA', muscles: true }), shot(4.5, 9, KC.side, says('DOTKNIJ SIEDZISKA I WSTAŃ')), shot(9, 13.5, KC.low, says('KOLANA W STRONĘ PALCÓW STÓP')) ]);
    W.w_polprzysiad = squat({ title: 'Półprzysiady', muscles: only('porod.krzeslo', 1) }, { at: v(0.6, 0.745, 0), pitch: 71, arm: 101 }, [
      shot(0, 4.5, KC.front, { title: 'PÓŁPRZYSIADY', muscles: true }), shot(4.5, 9, KC.side, says('DO POŁOWY ZAKRESU')), shot(9, 13.5, KC.low, says('WSTAŃ NA WYDECHU')) ]);
    /* the whole squat, and the slow one */
    W.w_przysiad = squat({ title: 'Przysiady', muscles: only('porod.przysiad', 1) }, { at: v(0.492, 0.51, 0), pitch: 58, arm: 118 }, [
      shot(0, 4.5, KC.front, { title: 'PRZYSIADY', muscles: true }), shot(4.5, 9, KC.side, says('BIODRA W TYŁ, PLECY PROSTE')), shot(9, 13.5, KC.low, says('W DÓŁ WDECH, W GÓRĘ WYDECH')) ]);
    W.w_przysiad_wolny = squat({ title: 'Przysiady wolne', tempo: [3, 2, 1.1, 0.5], poster: 4, thumb: { t: 4, eye: KC.side[0], look: KC.side[2], fov: 25 }, muscles: only('porod.przysiad', 2) }, { at: v(0.492, 0.51, 0), pitch: 58, arm: 118 }, [
      shot(0, 6.6, KC.front, { title: 'PRZYSIADY WOLNE', muscles: true }), shot(6.6, 13.2, KC.side, says('NA DOLE ZATRZYMAJ DWIE SEKUNDY')), shot(13.2, 19.8, KC.low, says('WSTAŃ NA WYDECHU')) ]);
    /* a step back and down, without weights; with a hand on the back of a chair in the easier level */
    const WK = E.wykroki, LC = { front: [v(3.2, 1.35, 3.6), v(3.0, 1.25, 3.8), v(0.38, 0.72, 0), 30], side: [v(0.3, 0.9, 5.0), v(0.5, 0.87, 5.0), v(0.38, 0.74, 0), 26.6], back: [v(-1.5, 1.3, 4.3), v(-1.3, 1.22, 4.4), v(0.36, 0.72, 0), 28.4] };
    const step = (o, low, arm, shots) => Object.assign({ kind: 'keyed', woman: true, standing: true, lunge: 'L', matX: 0.42, tempo: [1.8, 0.4, 1.8, 0.5], reps: 3, poster: 2, thumb: { t: 2, eye: LC.side[0], look: LC.side[2], fov: 25 },
      root: { at: [v(0.75, 0.958, 0), low.at], pitch: [90, 86] }, poses: [{ spine: WK.poses[0].spine, arm: arm, leg: WK.poses[0].leg }, { spine: WK.poses[1].spine, arm: arm, leg: { L: {}, R: { ball: low.ball, raise: low.raise, arc: 0.05, pole: v(0.5, -1, 0.02) } } }], shots: shots }, o);
    const free = { flex: 4, out: 14, elbow: 14 };
    W.w_wykrok_podpora = step({ title: 'Wykroki w tył z podparciem', boxes: tools.CHAIR_SIDE(0.62, -0.42, 0.48), rail: 0.93, muscles: only('porod.wykrok', 0) }, { at: v(0.47, 0.72, 0), ball: v(0.07, 0, 0.1), raise: 55 },
      { L: free, R: { wrist: v(0.63, 0.972, 0.385), pole: v(-0.5, 0.2, 1), fwd: v(1, 0, 0.1), palm: v(0, -1, 0) } }, [
      shot(0, 4.5, LC.front, { title: 'WYKROKI Z PODPARCIEM', muscles: true }), shot(4.5, 9, LC.side, says('MIEDNICA JEST STABILNA')), shot(9, 13.5, LC.back, says('WSTAŃ NA WYDECHU')) ]);
    W.w_wykrok = step({ title: 'Wykroki w tył', muscles: only('porod.wykrok', 1) }, { at: v(0.4, 0.556, 0), ball: v(-0.075, 0, 0.1), raise: 68 }, free, [
      shot(0, 4.5, LC.front, { title: 'WYKROKI W TYŁ', muscles: true }), shot(4.5, 9, LC.side, says('KOLANO NISKO NAD PODŁOGĘ')), shot(9, 13.5, LC.back, says('WSTAŃ NA WYDECHU, TUŁÓW PROSTO')) ]);
    /* push-ups on the knees */
    const PK = E['pompki_kolana-t18-04-18-05'];
    W.w_pompki = lvl(PK, { woman: true, shinUp: 42, muscles: only('porod.pompki', 1), wrist: v(1.16, HAND.wristY, 0.275), shots: [
      shot(0, 4.5, [v(2.5, 1.05, 2.7), v(2.3, 0.95, 2.85), v(0.7, 0.18, 0), 27], { title: 'POMPKI NA KOLANACH', muscles: true }), shot(4.5, 9, [v(0.55, 0.5, 3.6), v(0.8, 0.45, 3.6), v(0.62, 0.17, 0), 26], says('CIAŁO PROSTE OD KOLAN DO GŁOWY')), shot(9, 13.5, [v(0.5, 0.42, 2.5), v(0.62, 0.4, 2.5), v(0.52, 0.17, 0), 31], says('W DÓŁ WDECH, W GÓRĘ WYDECH')) ] });
    /* the seated row with a band */
    const RW = E.wioslo, RC = { front: [v(3.2, 1.15, 2.9), v(3.0, 1.05, 3.1), v(0.8, 0.34, 0), 27], side: [v(0.7, 0.75, 4.2), v(0.9, 0.7, 4.2), v(0.8, 0.38, 0), 25], back: [v(-1.5, 1.35, 2.5), v(-1.3, 1.25, 2.7), v(0.65, 0.34, 0), 30] };
    const row = (o, shots) => lvl(RW, Object.assign({ woman: true, shots: shots, root: { at: v(0.45, 0.153, 0), pitch: 98 } }, o));
    W.w_wioslo = row({ tempo: [1.8, 0.4, 1.8, 0.5], reps: 3, poster: 2, thumb: { t: 2, eye: RC.side[0], look: RC.side[2], fov: 25 }, muscles: only('porod.wioslo', 0) }, [
      shot(0, 4.5, RC.back, { title: 'WIOSŁOWANIE GUMĄ SIEDZĄC', muscles: true }), shot(4.5, 9, RC.side, says('CIĄGNIJ ŁOKCIE PRZY TUŁOWIU')), shot(9, 13.5, RC.front, says('PRZYCIĄGAJ GUMĘ NA WYDECHU')) ]);
    W.w_wioslo_zielona = row({ tempo: [1.1, 2, 1.1, 0.4], reps: 3, poster: 2, thumb: { t: 2, eye: RC.side[0], look: RC.side[2], fov: 25 }, greenBand: true, muscles: only('porod.wioslo', 1) }, [
      shot(0, 4.6, RC.back, { title: 'WIOSŁOWANIE GUMĄ SIEDZĄC', muscles: true }), shot(4.6, 9.2, RC.side, says('PRZY TUŁOWIU ZATRZYMAJ 2 SEKUNDY')), shot(9.2, 13.8, RC.front, says('TUŁÓW PROSTY, BEZ BUJANIA')) ]);
    /* the dead bug: one arm goes back over the head and the opposite leg straightens low over the mat; the lower back stays down */
    const DC = { side: [v(0.15, 1.0, 3.5), v(0.3, 0.95, 3.55), v(0.6, 0.27, 0), 31], head: [v(2.5, 1.35, 2.5), v(2.4, 1.3, 2.6), v(0.52, 0.2, 0), 31], near: [v(0.5, 0.65, 3.0), v(0.6, 0.62, 3.0), v(0.6, 0.24, 0), 34] };
    const armUp = { flex: 90, out: 2, elbow: 6 }, legUp = { flex: 91, knee: 90, point: 0 };
    const bug = (o, shots) => Object.assign({ kind: 'keyed', woman: true, alternate: true, deadBug: true, belly: k => 0.15 * k, reps: 4, matX: 0.6, effort: 0.5, root: { at: v(0.45, 0.1158, 0), pitch: -1.6, roll: 180 },
      poses: [{ spine: spineFlat, arm: armUp, leg: legUp }, { spine: spineFlat, arm: { opp: true, in: { flex: 167, out: 4, elbow: 6 }, out: armUp }, leg: { in: { flex: 9, knee: 2, point: 0 }, out: legUp } }], shots: shots }, o);
    W.w_robak = bug({ title: 'Dead bug', tempo: [2, 0.6, 2, 0.6], poster: 2.3, thumb: { t: 2.3, eye: DC.side[0], look: DC.side[2], fov: 31 }, muscles: only('porod.robak', 1) }, [
      shot(0, 5.2, DC.side, { title: 'DEAD BUG', muscles: true }), shot(5.2, 10.4, DC.head, says('OPUŚĆ RĘKĘ I NOGĘ NA WYDECHU')), shot(10.4, 20.8, DC.near, says('LĘDŹWIE ZOSTAJĄ PRZY PODŁODZE')) ]);
    W.w_robak_dlugo = bug({ title: 'Dead bug z zatrzymaniem', tempo: [2, 2, 2, 0.6], poster: 3, thumb: { t: 3, eye: DC.side[0], look: DC.side[2], fov: 31 }, muscles: only('porod.robak', 2) }, [
      shot(0, 6.6, DC.side, { title: 'DEAD BUG', muscles: true }), shot(6.6, 13.2, DC.head, says('ZATRZYMAJ DWIE SEKUNDY')), shot(13.2, 26.4, DC.near, says('LĘDŹWIE ZOSTAJĄ PRZY PODŁODZE')) ]);
    /* the side plank, on the knees and on straight legs */
    const bok = (base, o, shots) => lvl(base, Object.assign({ woman: true, hold: 12, shots: shots }, o)), side1 = n => Object.assign(only('porod.bokdeska', n), { side: 'R', both: ['skosne'] });
    W.w_bok_kolana = bok(E.boczna_kolana, { stack: 12.5, muscles: side1(0) }, [
      shot(0, 4, [v(-0.3, 2.05, 2.35), v(-0.15, 2.0, 2.5), v(0.75, -0.02, -0.1), 31], { title: 'DESKA BOCZNA NA KOLANACH', muscles: true }), shot(4, 8, [v(0.3, 1.9, -2.9), v(0.45, 1.85, -2.9), v(0.8, 0.08, 0), 30], says('BIODRA W LINII OD BARKU DO KOLANA')), shot(8, 12, [v(-0.4, 2.6, 2.2), v(-0.3, 2.55, 2.3), v(0.75, 0.02, -0.1), 29], says('ODDYCHAJ SPOKOJNIE')) ]);
    W.w_bok = bok(E.boczna, { stack: 8.5, muscles: side1(2) }, [
      shot(0, 4, [v(2.6, 1.0, 2.9), v(2.4, 0.92, 3.05), v(0.72, 0.2, 0), 28], { title: 'DESKA BOCZNA', muscles: true }), shot(4, 8, [v(0.6, 0.55, 3.9), v(0.8, 0.5, 3.9), v(0.7, 0.24, 0), 26], says('NOGI PROSTE, CIAŁO W JEDNEJ LINII')), shot(8, 12, [v(2.4, 0.5, 2.3), v(2.25, 0.45, 2.45), v(0.85, 0.2, 0), 30], says('ŁOKIEĆ POD BARKIEM')) ]);
    return W;
  }
  return { BODY: BODY, INNER: INNER, DEEP: DEEP, parts: parts, exercises: exercises };
});
