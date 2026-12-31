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

  /* Muscle regions of the figure, by the keys the app uses for them (miesnie.js). A film lights its exercise's regions in one shot. */
  const REGIONS = ['klatka', 'barki_przod', 'barki_bok', 'barki_tyl', 'triceps', 'biceps', 'przedramiona', 'grzbiet_gora', 'najszerszy', 'ledzwie',
    'brzuch', 'skosne', 'posladki', 'zginacze_bioder', 'czworoglowe', 'dwuglowe', 'przywodziciele', 'lydki'];
  const REGION_NAMES = { klatka: 'KLATKA', barki_przod: 'BARKI', barki_bok: 'BARKI', barki_tyl: 'BARKI', triceps: 'TRICEPS', biceps: 'BICEPS', przedramiona: 'PRZEDRAMIONA',
    grzbiet_gora: 'GÓRA PLECÓW', najszerszy: 'NAJSZERSZY GRZBIETU', ledzwie: 'LĘDŹWIE', brzuch: 'BRZUCH', skosne: 'SKOŚNE BRZUCHA', posladki: 'POŚLADKI',
    zginacze_bioder: 'ZGINACZE BIODER', czworoglowe: 'CZWOROGŁOWE UDA', dwuglowe: 'DWUGŁOWE UDA', przywodziciele: 'PRZYWODZICIELE', lydki: 'ŁYDKI' };
  const RG = {}; REGIONS.forEach((k, i) => { RG[k] = i + 1; });

  /* Which muscles an exercise works comes from the app's own data (miesnie.js), for the programme, exercise and level the film shows,
     so the film and the app cannot disagree. Regions the figure has no surface for are left out. */
  const MUSCLE_UI = typeof window !== 'undefined' && window.KALISTENIKA_MUSCLE_UI ? window.KALISTENIKA_MUSCLE_UI : (typeof require === 'function' ? require('../../miesnie.js') : null);
  const musclesOf = (key, level) => { const m = MUSCLE_UI.of(key, level); return { key: key, level: level, main: m.main.filter(k => RG[k]), also: (m.also || []).filter(k => RG[k]) }; };

  const EXERCISES = {
    /* Push-up, standard: body in one line from heels to head, chest low over the floor, elbows about 45 degrees from the trunk. */
    pompki: {
      title: 'Pompki',
      tempo: [1.15, 0.35, 1.15, 0.35],
      reps: 3,
      muscles: musclesOf('sila.pompki', 1),
      thumb: { t: 1.3, eye: v(1.75, 0.5, 3.0), look: v(0.87, 0.17, 0), fov: 23 },   // the small still for lists (make.mjs --thumb)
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
        { from: 6, to: 9, eye: [v(2.36, 0.22, 1.3), v(2.1, 0.14, 1.5)], look: [v(1.1, 0.15, 0.08), v(1.08, 0.13, 0.08)], fov: 30, follow: 0.42, focus: v(1.38, 0.03, 0.27), lens: 0.011, cue: 'gap', text: 'KLATKA NISKO NAD PODŁOGĄ', muscles: true }
      ]
    },
    /* Plank on the forearms, standard: elbows under the shoulders, body in one line. A hold: the figure only breathes. */
    plank: {
      title: 'Plank',
      kind: 'line',
      matX: 0.84, poster: 1.5,
      hold: 9, breath: 3,                 // seconds of the loop, seconds of one breath
      tempo: [1.5, 0, 1.5, 0],
      muscles: musclesOf('sila.plank', 1),
      thumb: { t: 1.5, eye: v(1.9, 0.5, 3.0), look: v(0.98, 0.17, 0), fov: 23.5 },
      ankle: v(0.0, 0.135, 0),
      shoulderY: [0.3462, 0.3462], sway: 0.001,
      wrist: v(1.6027, HAND.wristY, 0.155), handYaw: -12,   // forearms on the mat, pointing forward and a little inward
      elbowPole: [v(0, -1, 0.02), v(0, -1, 0.02)],
      shots: [
        { from: 0, to: 3, eye: [v(3.0, 0.95, 2.0), v(2.65, 0.72, 2.4)], look: [v(0.85, 0.2, 0), v(0.85, 0.17, 0)], fov: 22.5, focus: v(1.1, 0.25, 0.1), lens: 0.007, title: 'PLANK' },
        { from: 3, to: 6, eye: [v(0.5, 0.3, 3.5), v(0.95, 0.24, 3.4)], look: [v(0.74, 0.16, 0), v(0.8, 0.14, 0)], fov: 22, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'line', text: 'CIAŁO W JEDNEJ LINII' },
        { from: 6, to: 9, eye: [v(2.5, 0.11, 1.25), v(2.3, 0.08, 1.5)], look: [v(1.05, 0.2, 0.05), v(1.0, 0.19, 0.05)], fov: 30, focus: v(1.45, 0.1, 0.2), lens: 0.009, cue: 'stack', text: 'ŁOKCIE POD BARKAMI', muscles: true }
      ]
    },
    /* Pike push-up, standard: hips high over the shoulders, the head goes down between the hands. */
    pike: {
      title: 'Pompki pike',
      kind: 'pike',
      tempo: [1.15, 0.35, 1.15, 0.35],
      reps: 3,
      muscles: musclesOf('sila.pike', 1),
      thumb: { t: 0.5, eye: v(1.5, 0.6, 3.0), look: v(0.62, 0.4, 0), fov: 24 },
      ankle: v(0.0, 0.135, 0),
      shoulder: [v(0.8, 0.47, 0), v(0.95, 0.27, 0)],        // where the shoulders are at the top and at the bottom; the hips follow from the leg and trunk lengths
      followBase: 0.27,
      wrist: v(1.13, HAND.wristY, 0.27), handYaw: 4,
      elbowPole: [v(-0.3, 0.3, 0.9), v(-0.8, 0.3, 0.6)],
      shots: [
        { from: 0, to: 3, eye: [v(-1.5, 1.0, 2.5), v(-1.15, 0.85, 2.75)], look: [v(0.4, 0.3, 0), v(0.4, 0.27, 0)], fov: 27, focus: v(0.6, 0.4, 0.15), lens: 0.007, title: 'POMPKI PIKE', muscles: true },
        { from: 3, to: 6, eye: [v(0.4, 0.5, 3.7), v(0.8, 0.44, 3.6)], look: [v(0.58, 0.43, 0), v(0.62, 0.41, 0)], fov: 25, focus: v(0.6, 0.4, 0.1), lens: 0.004, cue: 'hips', text: 'BIODRA WYSOKO NAD BARKAMI' },
        { from: 6, to: 9, eye: [v(1.98, 0.12, 1.68), v(1.76, 0.1, 1.9)], look: [v(0.96, 0.31, 0.0), v(0.94, 0.28, 0.0)], fov: 30, follow: 0.3, focus: v(1.1, 0.25, 0.25), lens: 0.009, cue: 'text', text: 'GŁOWA MIĘDZY RĘKAMI' }
      ]
    },
    /* Dead bug with a bent knee, standard: the lower back stays on the mat while one arm and the opposite leg go down. */
    deadbug: {
      title: 'Dead bug',
      kind: 'deadbug',
      tempo: [3.5, 0.5, 1.5, 0.5],          // the plan's own tempo for this level
      reps: 2, poster: 3.7, breath: 4,
      muscles: musclesOf('sila.deadbug', 0),
      thumb: { t: 3.7, eye: v(-0.2, 0.75, 3.1), look: v(0.66, 0.3, 0), fov: 25 },
      pelvis: v(0.45, 0.1172, 0), tilt: 5,
      spine: { lumbar: 8, thoracic: -5, neck: -2.5, head: 0 },
      arm: [90, 166], armElbow: 6,          // the upper arm from pointing at the ceiling to lying back beside the head, just over the mat
      leg: [90, 38.71], knee: [90, 90],    // the thigh from upright down to where the heel touches; the knee stays bent
      shots: [
        { from: 0, to: 4, eye: [v(-1.6, 1.25, 2.3), v(-1.25, 1.05, 2.55)], look: [v(0.62, 0.2, 0), v(0.62, 0.17, 0)], fov: 26, focus: v(0.5, 0.2, 0.1), lens: 0.007, title: 'DEAD BUG', muscles: true },
        { from: 4, to: 8, eye: [v(0.35, 0.34, 3.7), v(0.75, 0.3, 3.6)], look: [v(0.6, 0.23, 0), v(0.62, 0.22, 0)], fov: 25, focus: v(0.6, 0.2, 0.1), lens: 0.004, cue: 'press', text: 'LĘDŹWIE DOCIŚNIĘTE DO PODŁOGI' },
        { from: 8, to: 12, eye: [v(-1.35, 0.22, 1.45), v(-1.1, 0.17, 1.7)], look: [v(0.3, 0.3, 0.0), v(0.3, 0.28, 0.0)], fov: 33, focus: v(0.0, 0.1, 0.1), lens: 0.009, cue: 'text', text: 'PIĘTA TYLKO DOTYKA PODŁOGI' }
      ]
    }
  };

  /* ---- the other levels of the same exercises ----
     One film per level whose movement differs. The id is the figure key of the level; a second film of the same key at another pace
     adds the tempo in tenths of a second (pompki-t30-10-08-05), so the ids of the first films never change.
     Each level lights the muscles the app names for that level and carries the cue lines of that level's own note. */
  const E = EXERCISES, lvl = (base, over) => Object.assign({}, base, over);
  /* Push-up, slow (sila.pompki level 2): three seconds down, a second held at the bottom, fast up. */
  E['pompki-t30-10-08-05'] = lvl(E.pompki, {
    title: 'Pompki wolne', tempo: [3, 1, 0.8, 0.5], reps: 3, muscles: musclesOf('sila.pompki', 2),
    thumb: { t: 3.5, eye: v(1.75, 0.5, 3.0), look: v(0.87, 0.17, 0), fov: 23 },
    shots: [
      { from: 0, to: 5.3, eye: [v(2.95, 1.12, 2.15), v(2.4, 0.76, 2.65)], look: [v(0.8, 0.24, 0), v(0.8, 0.19, 0)], fov: 22.5, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'POMPKI WOLNE' },
      { from: 5.3, to: 10.6, eye: [v(0.45, 0.36, 3.5), v(1.0, 0.27, 3.4)], look: [v(0.7, 0.17, 0), v(0.78, 0.15, 0)], fov: 23, follow: 0.3, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'text', text: '3 SEKUNDY W DÓŁ' },
      { from: 10.6, to: 15.9, eye: [v(2.36, 0.22, 1.3), v(2.02, 0.13, 1.56)], look: [v(1.1, 0.15, 0.08), v(1.08, 0.13, 0.08)], fov: 30, follow: 0.42, focus: v(1.38, 0.03, 0.27), lens: 0.011, cue: 'gap', text: 'SEKUNDA ZATRZYMANIA NA DOLE', muscles: true }
    ]
  });
  /* Push-up on the knees (sila.pompki level 0): knees on the floor, the body straight from the knees to the head. */
  E.pompki_kolana = {
    title: 'Pompki na kolanach', kind: 'kneeline',
    tempo: [1.15, 0.35, 1.15, 0.35], reps: 3,
    muscles: musclesOf('sila.pompki', 0),
    thumb: { t: 1.3, eye: v(1.6, 0.5, 3.0), look: v(0.8, 0.17, 0), fov: 23 },
    knee: v(0.412, 0.0605, 0),            // the knees rest on the mat; the body turns about them
    shoulderY: [0.59, 0.172],
    wrist: v(1.16, HAND.wristY, 0.295),
    elbowPole: [v(-0.6, 0.2, 0.75), v(-0.5, 0.78, 0.62)],
    shots: [
      { from: 0, to: 3, eye: [v(2.9, 1.12, 2.15), v(2.45, 0.8, 2.6)], look: [v(0.75, 0.24, 0), v(0.75, 0.19, 0)], fov: 22.5, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'POMPKI NA KOLANACH' },
      { from: 3, to: 6, eye: [v(-1.3, 0.42, 1.75), v(-1.05, 0.34, 1.95)], look: [v(0.55, 0.2, 0), v(0.55, 0.17, 0)], fov: 30, focus: v(0.4, 0.06, 0.1), lens: 0.008, cue: 'text', text: 'KOLANA NA PODŁODZE' },
      { from: 6, to: 9, eye: [v(0.4, 0.36, 3.5), v(0.85, 0.27, 3.4)], look: [v(0.66, 0.17, 0), v(0.73, 0.15, 0)], fov: 23, follow: 0.3, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'line', lineFrom: 'knee', text: 'CIAŁO PROSTE OD KOLAN DO GŁOWY', muscles: true }
    ]
  };
  /* Push-up on the knees at the pace of the programme after birth (porod.pompki levels 1 and 2): down on the breath in, up on the breath out. */
  E['pompki_kolana-t18-04-18-05'] = lvl(E.pompki_kolana, {
    tempo: [1.8, 0.4, 1.8, 0.5], muscles: musclesOf('porod.pompki', 1),
    thumb: { t: 2.0, eye: v(1.6, 0.5, 3.0), look: v(0.8, 0.17, 0), fov: 23 },
    shots: [
      { from: 0, to: 4.5, eye: [v(2.9, 1.12, 2.15), v(2.4, 0.78, 2.62)], look: [v(0.75, 0.24, 0), v(0.75, 0.19, 0)], fov: 22.5, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'POMPKI NA KOLANACH' },
      { from: 4.5, to: 9, eye: [v(0.4, 0.36, 3.5), v(0.9, 0.27, 3.4)], look: [v(0.66, 0.17, 0), v(0.73, 0.15, 0)], fov: 23, follow: 0.3, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'line', lineFrom: 'knee', text: 'CIAŁO PROSTE OD KOLAN DO GŁOWY' },
      { from: 9, to: 13.5, eye: [v(2.3, 0.22, 1.3), v(2.0, 0.14, 1.52)], look: [v(1.05, 0.15, 0.08), v(1.03, 0.13, 0.08)], fov: 30, follow: 0.42, focus: v(1.32, 0.03, 0.27), lens: 0.011, cue: 'text', text: 'W DÓŁ WDECH, W GÓRĘ WYDECH', muscles: true }
    ]
  });
  /* Dead bug with a straight leg (sila.deadbug level 1): the leg straightens low over the floor and does not touch it. */
  E.deadbug_prosta = lvl(E.deadbug, {
    title: 'Dead bug z prostą nogą', muscles: musclesOf('sila.deadbug', 1),
    matX: 0.6,
    leg: [90, -3.5], knee: [90, 0],          // the thigh goes down and the knee straightens; the heel stays over the mat
    shots: [
      { from: 0, to: 4, eye: [v(-1.6, 1.25, 2.3), v(-1.25, 1.05, 2.55)], look: [v(0.5, 0.2, 0), v(0.5, 0.17, 0)], fov: 28, focus: v(0.5, 0.2, 0.1), lens: 0.007, title: 'DEAD BUG Z PROSTĄ NOGĄ', muscles: true },
      { from: 4, to: 8, eye: [v(0.25, 0.34, 3.9), v(0.65, 0.3, 3.8)], look: [v(0.5, 0.23, 0), v(0.52, 0.22, 0)], fov: 27, focus: v(0.6, 0.2, 0.1), lens: 0.004, cue: 'press', text: 'LĘDŹWIE DOCIŚNIĘTE DO PODŁOGI' },
      { from: 8, to: 12, eye: [v(-1.75, 0.24, 1.6), v(-1.5, 0.19, 1.85)], look: [v(0.1, 0.26, 0.0), v(0.1, 0.24, 0.0)], fov: 33, focus: v(-0.2, 0.1, 0.1), lens: 0.009, cue: 'text', text: 'NOGA PROSTA NISKO NAD PODŁOGĄ' }
    ]
  });
  /* Plank on the knees (sila.plank level 0): on the forearms, knees on the floor. */
  E.plank_kolana = lvl(E.plank, {
    title: 'Plank na kolanach', kind: 'kneeline', muscles: musclesOf('sila.plank', 0),
    knee: v(0.4496, 0.0605, 0),
    shots: [
      { from: 0, to: 3, eye: [v(3.0, 0.95, 2.0), v(2.65, 0.72, 2.4)], look: [v(0.9, 0.2, 0), v(0.9, 0.17, 0)], fov: 22.5, focus: v(1.1, 0.25, 0.1), lens: 0.007, title: 'PLANK NA KOLANACH' },
      { from: 3, to: 6, eye: [v(-1.25, 0.42, 1.75), v(-1.0, 0.34, 1.95)], look: [v(0.6, 0.18, 0), v(0.6, 0.16, 0)], fov: 30, focus: v(0.45, 0.06, 0.1), lens: 0.008, cue: 'text', text: 'KOLANA NA PODŁODZE' },
      { from: 6, to: 9, eye: [v(2.5, 0.11, 1.25), v(2.3, 0.08, 1.5)], look: [v(1.05, 0.2, 0.05), v(1.0, 0.19, 0.05)], fov: 30, focus: v(1.45, 0.1, 0.2), lens: 0.009, cue: 'text', text: 'NA PRZEDRAMIONACH', muscles: true }
    ]
  });
  /* Plank with a leg lift (sila.plank level 2): every few seconds one foot comes off the floor, the hips stay where they are. */
  E.plank_noga = lvl(E.plank, {
    title: 'Plank z unoszeniem nogi', kind: 'legline', hold: 0, breath: 4, effort: 0.8, poster: 2,
    tempo: [1, 2, 1, 2], reps: 2, lift: 10, muscles: musclesOf('sila.plank', 2),
    thumb: { t: 2, eye: v(1.9, 0.5, 3.0), look: v(0.98, 0.17, 0), fov: 23.5 },
    shots: [
      { from: 0, to: 4, eye: [v(3.0, 0.95, 2.0), v(2.6, 0.7, 2.45)], look: [v(0.85, 0.2, 0), v(0.85, 0.17, 0)], fov: 22.5, focus: v(1.1, 0.25, 0.1), lens: 0.007, title: 'PLANK Z UNOSZENIEM NOGI', muscles: true },
      { from: 4, to: 8, eye: [v(0.3, 0.3, 3.5), v(0.8, 0.24, 3.4)], look: [v(0.72, 0.17, 0), v(0.78, 0.15, 0)], fov: 22, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'text', text: 'UNIEŚ JEDNĄ STOPĘ NAD PODŁOGĘ' },
      { from: 8, to: 12, eye: [v(-1.5, 0.5, 1.7), v(-1.2, 0.42, 1.95)], look: [v(0.5, 0.22, 0), v(0.5, 0.2, 0)], fov: 30, focus: v(0.2, 0.2, 0.1), lens: 0.008, cue: 'hips', text: 'BIODRA NIERUCHOMO' }
    ]
  });
  /* Pike push-up, slow (sila.pike level 2): feet closer to the hands, three seconds down. */
  E['pike-t30-04-10-05'] = lvl(E.pike, {
    title: 'Pompki pike wolne', tempo: [3, 0.4, 1, 0.5], reps: 3, muscles: musclesOf('sila.pike', 2),
    ankle: v(0.13, 0.135, 0), shoulder: [v(0.8, 0.47, 0), v(0.95, 0.29, 0)],
    thumb: { t: 0.5, eye: v(1.5, 0.6, 3.0), look: v(0.66, 0.42, 0), fov: 24 },
    shots: [
      { from: 0, to: 4.9, eye: [v(-1.4, 1.0, 2.5), v(-0.95, 0.82, 2.8)], look: [v(0.45, 0.32, 0), v(0.45, 0.29, 0)], fov: 27, focus: v(0.6, 0.4, 0.15), lens: 0.007, title: 'POMPKI PIKE WOLNE', muscles: true },
      { from: 4.9, to: 9.8, eye: [v(0.4, 0.5, 3.7), v(0.95, 0.44, 3.6)], look: [v(0.62, 0.45, 0), v(0.66, 0.43, 0)], fov: 25, focus: v(0.6, 0.4, 0.1), lens: 0.004, cue: 'text', text: 'STOPY BLIŻEJ RĄK' },
      { from: 9.8, to: 14.7, eye: [v(1.98, 0.12, 1.68), v(1.68, 0.1, 1.96)], look: [v(0.96, 0.31, 0.0), v(0.94, 0.28, 0.0)], fov: 30, follow: 0.3, focus: v(1.1, 0.25, 0.25), lens: 0.009, cue: 'text', text: '3 SEKUNDY W DÓŁ' }
    ]
  });
  /* Shoulder taps (sila.pike level 0): held on straight arms, one hand touches the opposite shoulder, the hips do not move. */
  E.klep = {
    title: 'Klepnięcia w ramię', kind: 'taps', effort: 0.75,
    tempo: [1.15, 0.35, 1.15, 0.35], reps: 4, poster: 1.3,
    muscles: musclesOf('sila.pike', 0),
    thumb: { t: 1.3, eye: v(2.6, 0.75, 2.5), look: v(0.87, 0.3, 0), fov: 23 },
    ankle: v(0.0, 0.135, 0), shoulderY: [0.59, 0.59],
    wrist: v(1.225, HAND.wristY, 0.295),
    elbowPole: [v(-0.6, 0.2, 0.75), v(-0.6, 0.2, 0.75)],
    tap: { along: 0.05, front: 0.118, inward: 0.172, point: 0.1, palm: [-0.6, 0.8], pole: v(-0.3, -0.5, 0.8) },   // where the wrist ends, measured from the opposite shoulder
    shots: [
      { from: 0, to: 3, eye: [v(2.95, 1.12, 2.15), v(2.5, 0.8, 2.6)], look: [v(0.8, 0.27, 0), v(0.8, 0.23, 0)], fov: 22.5, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'KLEPNIĘCIA W RAMIĘ', muscles: true },
      { from: 3, to: 6, eye: [v(0.45, 0.4, 3.5), v(0.9, 0.33, 3.4)], look: [v(0.7, 0.27, 0), v(0.77, 0.25, 0)], fov: 23, focus: v(0.75, 0.2, 0.1), lens: 0.004, cue: 'text', text: 'PODPÓR NA PROSTYCH RĘKACH' },
      { from: 6, to: 9, eye: [v(-1.5, 0.6, 1.7), v(-1.2, 0.5, 1.95)], look: [v(0.6, 0.3, 0), v(0.6, 0.28, 0)], fov: 30, focus: v(0.4, 0.3, 0.1), lens: 0.008, cue: 'hips', text: 'BIODRA NIERUCHOMO' },
      { from: 9, to: 12, eye: [v(3.1, 0.3, 0.9), v(2.9, 0.26, 1.2)], look: [v(1.15, 0.38, 0), v(1.15, 0.36, 0)], fov: 28, focus: v(1.25, 0.4, 0.1), lens: 0.008, cue: 'text', text: 'DŁOŃ DOTYKA PRZECIWNEGO BARKU' }
    ]
  };

  /* Poses that show what the general skeleton does outside the films: node tools/film3d/make.mjs stoi --still 0. They are not exercises of the app. */
  const DEMOS = {
    stoi: { kind: 'still', tempo: [1, 0, 1, 0], pitch: 90, at: v(0.7, 0.967, 0), spine: { lumbar: 2, thoracic: 4, neck: -3 },
      arm: { L: { flex: 4, out: 9, elbow: 12 }, R: { flex: 4, out: 9, elbow: 12 } }, leg: { L: { flex: 0, out: 2, knee: 0 }, R: { flex: 0, out: 2, knee: 0 } },
      shots: [{ from: 0, to: 2, eye: [v(3.3, 1.1, 3.2), v(3.3, 1.1, 3.2)], look: [v(0.7, 0.9, 0), v(0.7, 0.9, 0)], fov: 28, lens: 0 }] },
    kleczy: { kind: 'still', tempo: [1, 0, 1, 0], pitch: 90, at: v(0.9, 0.5, 0), spine: { lumbar: 3, thoracic: 5, neck: -4 },
      arm: { L: { flex: 150, out: 12, elbow: 8 }, R: { flex: 10, out: 10, elbow: 20 } }, leg: { L: { flex: 0, knee: 90, foot: { point: 78 } }, R: { ankle: v(1.31, 0.114, -0.095), pole: v(1, 1, 0) } },
      shots: [{ from: 0, to: 2, eye: [v(3.2, 0.9, 2.9), v(3.2, 0.9, 2.9)], look: [v(0.8, 0.6, 0), v(0.8, 0.6, 0)], fov: 28, lens: 0 }] }
  };

  const rad = Math.PI / 180;
  /* a vector turned about an axis (unit) by an angle in degrees */
  function turn(p, axis, deg) {
    const c = Math.cos(deg * rad), s = Math.sin(deg * rad), d = dot(axis, p), x = cross(axis, p);
    return [p[0] * c + x[0] * s + axis[0] * d * (1 - c), p[1] * c + x[1] * s + axis[1] * d * (1 - c), p[2] * c + x[2] * s + axis[2] * d * (1 - c)];
  }
  /* A frame of a body segment: ax along it (to the head or to the end of the limb), bk out of its back, lt to the figure's left.
     frame(pitch, yaw, roll): pitch lifts the head end from lying face down along +x, yaw turns about the vertical, roll about the segment. */
  function frame(pitch, yaw, roll) {
    let ax = [1, 0, 0], bk = [0, 1, 0], lt = [0, 0, 1];
    if (pitch) { ax = turn(ax, lt, pitch); bk = turn(bk, lt, pitch); }
    if (roll) { bk = turn(bk, ax, roll); lt = turn(lt, ax, roll); }
    if (yaw) { ax = turn(ax, [0, 1, 0], yaw); bk = turn(bk, [0, 1, 0], yaw); lt = turn(lt, [0, 1, 0], yaw); }
    return { ax: ax, bk: bk, lt: lt };
  }
  /* the next segment of the spine: bent forward by flex (to the front of the body), to the left by side, twisted to the left by twist; degrees */
  function bend(f, flex, side, twist) {
    let ax = f.ax, bk = f.bk, lt = f.lt;
    if (flex) { ax = turn(ax, lt, -flex); bk = turn(bk, lt, -flex); }
    if (side) { ax = turn(ax, bk, -side); lt = turn(lt, bk, -side); }
    if (twist) { bk = turn(bk, ax, twist); lt = turn(lt, ax, twist); }
    return { ax: ax, bk: bk, lt: lt };
  }

  /* How far each joint may go, in degrees. pose() never corrects a pose silently: the tests measure every frame against this table. */
  const LIMITS = {
    lumbar: [-25, 50], thoracic: [-20, 35], neck: [-45, 50], head: [-25, 30],
    shoulder: [0, 180],          // the upper arm away from hanging straight down beside the trunk
    elbow: [0, 150], knee: [0, 150],
    hip: [-20, 125],             // the thigh forward of the line of the pelvis (negative: behind it)
    hipOut: [-30, 50]            // the thigh away from the midline
  };

  /* The joints of one hand. w is the wrist, s is 1 for the left hand and -1 for the right; fwd is where the fingers point and
     palm where the palm faces. A hand planted on the mat points along the floor with the palm down (fwd may then be its yaw in degrees). */
  function hand(w, s, fwd, palm) {
    if (fwd == null || typeof fwd === 'number') { const a = (fwd == null ? HAND.yaw : fwd) * rad; fwd = [Math.cos(a), 0, s * Math.sin(a)]; palm = [0, -1, 0]; }
    const f = fwd, n = palm, o = mul(cross(f, n), -s), base = add(w, mul(n, HAND.wristY));
    const at = (p, q, h) => add(add(add(base, mul(f, p)), mul(o, q)), mul(n, -h));
    const ray = (deg) => add(mul(f, Math.cos(deg * rad)), mul(o, Math.sin(deg * rad)));
    const hgt = p => -dot(sub(p, base), n);
    const step = (p, d, l, h1) => { const dh = h1 - hgt(p), run = Math.sqrt(l * l - dh * dh); return add(add(p, mul(d, run)), mul(n, -dh)); };
    const H = { fwd: f, out: o, palm: n, wrist: w, fingers: [], heel: [at(0.03, -0.021, 0.0195), at(0.032, 0.022, 0.0175)] };
    HAND.fingers.forEach(F => {
      const d = ray(F.fan), k = at(F.at[0], F.at[1], F.r + 0.0035), hs = [F.r + 0.0015, F.r * 0.9 + 0.0005, F.r * 0.8];
      const pts = [k]; let p = k;
      F.bones.forEach((l, i) => { p = step(p, d, l, hs[i]); pts.push(p); });
      H.fingers.push({ name: F.name, r: F.r, pts: pts, meta: at(0.014, F.at[1] * 0.6, 0.0235) });
    });
    const T = HAND.thumb, hs = [0.0165, 0.0135, 0.011]; let p = at(T.at[0], T.at[1], 0.0205); const tp = [p];
    T.bones.forEach((l, i) => { p = step(p, ray(T.fan + i * 14), l, hs[i]); tp.push(p); });
    H.thumb = { r: T.r, pts: tp };
    return H;
  }

  /* The foot in its shoe, from the ankle: e1 runs from heel to ball, n points out of the sole, toeDir is where the toes point
     (the same as e1 unless they are bent, as they are when the foot stands on them). Measures in metres from the ankle. */
  const FOOT = { heel: [-0.0466, 0.0645], ball: [0.0815, 0.0645], toe: 0.0724 };
  function foot(ankle, e1, n, toeDir) {
    const at = (p, q) => add(add(ankle, mul(e1, p)), mul(n, q)), ball = at(FOOT.ball[0], FOOT.ball[1]);
    toeDir = toeDir || e1;
    /* the sole under the toes faces the way the sole of the foot does, turned with the toes */
    const lt = norm(cross(e1, n)); let tn = norm(cross(lt, toeDir)); if (dot(tn, n) < 0 && dot(tn, [0, -1, 0]) < 0) tn = mul(tn, -1);
    return { ankle: ankle, heel: at(FOOT.heel[0], FOOT.heel[1]), ball: ball, toe: add(ball, mul(toeDir, FOOT.toe)), e1: e1, n: n, toeDir: toeDir, toeN: tn };
  }

  /* ---- solvers: an exercise kind turns its data and the time into a description of the body ----
     The description: root { at: the hip centre, f: the frame of the pelvis }, spine { lumbar, thoracic, neck, head } (each a number or [flex, side, twist]),
     and for each side an arm and a leg. A limb is either placed by its end (planted: wrist or ankle, with a pole that says where the elbow or knee points,
     or with the middle joint given outright) or by its angles (free):
       arm { flex, out, elbow, spin }: the upper arm lifted forward (0 hangs along the trunk, 90 points to the front, 180 overhead), spread out to the side,
         the elbow bent, the arm rolled about itself; hand: the yaw of a hand planted on the mat, or { palm } for a free one.
       leg { flex, out, knee }: the thigh lifted forward of the pelvis line, spread out, the knee bent; foot 'toes' (planted on the ball) or { point } for a free one.
     Mirroring is by side: the same numbers describe the left and the right limb. */
  const SOLVERS = {
    /* a pose that does not move, given outright */
    still(ex) { return { root: { at: ex.at, f: frame(ex.pitch, 0, 0) }, spine: ex.spine, arm: ex.arm, leg: ex.leg }; },
    /* one rigid line that turns about the ankles: push-up, plank */
    line(ex, t, k, breath) {
      const L = B.shin + B.thigh + B.spine, A = ex.ankle;
      const sy = ex.shoulderY[0] + (ex.shoulderY[1] - ex.shoulderY[0]) * k + (ex.sway || 0) * (breath * 2 - 1);
      const th = Math.asin((sy - A[1]) / L), ax = [Math.cos(th), Math.sin(th), 0], f = { ax: ax, bk: [-Math.sin(th), Math.cos(th), 0], lt: [0, 0, 1] };
      return planted(ex, k, add(A, mul(ax, B.shin + B.thigh)), f, ax, f.bk);
    },
    /* feet and hands planted, the shoulders travel between two points; the hips sit where straight legs and the trunk meet */
    pike(ex, t, k) {
      const A = ex.ankle, S = mix(ex.shoulder[0], ex.shoulder[1], k), H = ik2(A, S, B.shin + B.thigh, B.spine, [0, 1, 0]);
      const lax = norm(sub(H, A)), ax = norm(sub(S, H));
      return planted(ex, k, H, { ax: ax, bk: [-ax[1], ax[0], 0], lt: [0, 0, 1] }, lax, [-lax[1], lax[0], 0]);
    },
    /* lying on the back, arms up and knees over the hips: one arm goes overhead while the opposite leg comes down until its heel touches,
       then the sides swap. The pelvis is tilted back and the lumbar spine flattened, so the lower back lies on the mat all the time. */
    deadbug(ex, t) {
      const T = ex.tempo, R = T[0] + T[1] + T[2] + T[3], n = Math.floor(t / R + 1e-9), k = phase(t - n * R, T), first = ((n % 2) + 2) % 2 === 0;
      const D = { k: k, root: { at: ex.pelvis, f: frame(-ex.tilt, 0, 180) }, spine: ex.spine, arm: {}, leg: {} }, lerp = (a, b, q) => a + (b - a) * q;
      ['L', 'R'].forEach(S => {
        const ka = (S === 'R') === first ? k : 0, kl = (S === 'L') === first ? k : 0;
        D.arm[S] = { flex: lerp(ex.arm[0], ex.arm[1], ka), elbow: ex.armElbow };
        D.leg[S] = { flex: lerp(ex.leg[0], ex.leg[1], kl), knee: lerp(ex.knee[0], ex.knee[1], kl) };
      });
      return D;
    }
  };
  /* which side moves in repetition n of a movement done side by side, and how far it is: { k, S (the moving side), o (the other) } */
  function sides(ex, t) {
    const T = ex.tempo, R = T[0] + T[1] + T[2] + T[3], n = Math.floor(t / R + 1e-9), first = ((n % 2) + 2) % 2 === 0;
    return { k: phase(t - n * R, T), S: first ? 'L' : 'R', o: first ? 'R' : 'L', s: first ? 1 : -1 };
  }
  /* the body from the knees up as one rigid line that turns about the knees, which rest on the mat; the shins lie back to the feet on their toes:
     push-up and plank on the knees */
  SOLVERS.kneeline = function (ex, t, k, breath) {
    const L = B.thigh + B.spine, K = ex.knee, ay = 0.135;
    const sy = ex.shoulderY[0] + (ex.shoulderY[1] - ex.shoulderY[0]) * k + (ex.sway || 0) * (breath * 2 - 1);
    const th = Math.asin((sy - K[1]) / L), ax = [Math.cos(th), Math.sin(th), 0], f = { ax: ax, bk: [-Math.sin(th), Math.cos(th), 0], lt: [0, 0, 1] };
    const D = planted(ex, k, add(K, mul(ax, B.thigh)), f, ax, f.bk), axl = K[0] - Math.sqrt(B.shin * B.shin - (ay - K[1]) * (ay - K[1]));
    ['L', 'R'].forEach(S => { const s = S === 'L' ? 1 : -1; D.leg[S] = { ankle: [axl, ay, s * B.footW], knee: [K[0], K[1], s * B.hipW * 0.98], foot: 'toes' }; });
    return D;
  };
  /* the plank with one foot lifted off the mat and put back, then the other: the leg turns at the hip, everything else stays where it is */
  SOLVERS.legline = function (ex, t, k0, breath) {
    const m = sides(ex, t), D = SOLVERS.line(ex, t, 0, breath);
    D.k = m.k; D.leg[m.S].lift = ex.lift * m.k; D.moving = m.S;
    return D;
  };
  /* the top of the push-up held on straight arms while one hand leaves the mat, touches the opposite shoulder and goes back, then the other */
  SOLVERS.taps = function (ex, t) {
    const m = sides(ex, t), D = SOLVERS.line(ex, t, 0, 0), J = build(D), F = J.frames.chest, k = m.k, s = m.s, G = ex.tap;
    D.k = k; D.moving = m.S;
    if (k <= 0) return D;
    const w0 = D.arm[m.S].wrist, osh = J['shoulder' + m.o];
    const goal = add(add(add(osh, mul(F.ax, G.along)), mul(F.bk, -G.front)), mul(F.lt, s * G.inward));
    /* the hand first comes straight up off the mat, then travels; it turns palm inward on the way and palm to the chest at the shoulder */
    const up = Math.min(1, k / 0.18), q = Math.max(0, (k - 0.1) / 0.9), e = q * q * (3 - 2 * q);
    const wr = add(mix(w0, goal, e), [0, 0.05 * up * (1 - e), 0]);
    const yaw = (ex.handYaw == null ? HAND.yaw : ex.handYaw) * rad, f0 = [Math.cos(yaw), 0, s * Math.sin(yaw)], f1 = norm(add(mul(F.ax, G.point), mul(F.lt, -s)));
    const fwd = norm(mix(f0, f1, e)), pm = [0, 0, -s], p1 = norm(add(mul(F.bk, G.palm[1]), mul(F.ax, G.palm[0])));
    let palm = add(add(mul([0, -1, 0], (1 - e) * (1 - e)), mul(pm, 2 * e * (1 - e))), mul(p1, e * e));
    palm = norm(sub(palm, mul(fwd, dot(palm, fwd))));
    D.arm[m.S] = { wrist: wr, pole: mix(D.arm[m.S].pole, [G.pole[0], G.pole[1], s * G.pole[2]], e), hand: { fwd: fwd, palm: palm }, free: true };
    return D;
  };
  /* hands on the mat and feet on their toes, legs straight: what the push-up, the plank and the pike share */
  function planted(ex, k, pelvis, f, lax, lbk) {
    const D = { root: { at: pelvis, f: f }, spine: {}, arm: {}, leg: {} }, A = ex.ankle || [0, 0, 0], p0 = ex.elbowPole[0], p1 = ex.elbowPole[1];
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1;
      D.arm[S] = { wrist: [ex.wrist[0], ex.wrist[1], s * ex.wrist[2]], pole: [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, s * (p0[2] + (p1[2] - p0[2]) * k)], hand: ex.handYaw == null ? HAND.yaw : ex.handYaw };
      D.leg[S] = { ankle: [A[0], A[1], s * B.footW], knee: add(add(A, mul(lax, B.shin)), [0, 0, s * B.hipW * 0.98]), back: lbk, foot: 'toes' };
    });
    return D;
  }

  /* every joint of the figure at time t */
  function pose(ex, t) {
    const k = ex.hold ? 0 : phase(t, ex.tempo);
    /* breathing: 0 breathed out, 1 breathed in */
    const breath = ex.breath ? (1 - Math.cos(2 * Math.PI * t / ex.breath)) / 2 : 0;
    const D = SOLVERS[ex.kind || 'line'](ex, t, k, breath);
    const J = build(D); J.k = D.k == null ? k : D.k; J.breath = breath; J.spec = D;
    return J;
  }

  /* the skeleton from a description: spine, then each limb by its end or by its angles */
  function build(D) {
    const J = {}, sp = D.spine || {}, b3 = x => Array.isArray(x) ? x : [x || 0, 0, 0];
    const f0 = D.root.f, f1 = bend(f0, ...b3(sp.lumbar)), f2 = bend(f1, ...b3(sp.thoracic)), f3 = bend(f2, ...b3(sp.neck)), f4 = bend(f3, ...b3(sp.head));
    J.frames = { pelvis: f0, waist: f1, chest: f2, neck: f3, head: f4 };
    J.pelvis = D.root.at; J.waist = add(J.pelvis, mul(f0.ax, 0.17)); J.chest = add(J.waist, mul(f1.ax, 0.19)); J.shoulderC = add(J.chest, mul(f2.ax, 0.14));
    J.neck = add(J.shoulderC, mul(f3.ax, 0.045));
    /* the head sits on the neck, the face a little ahead of the line of the spine */
    J.head = add(add(add(J.shoulderC, mul(f3.ax, B.neck)), mul(f4.ax, 0.085)), mul(f4.bk, -0.012));
    J.axis = f2.ax; J.back = f2.bk;
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, hip = add(J.pelvis, mul(f0.lt, s * B.hipW)), sh = add(J.shoulderC, mul(f2.lt, s * B.shW)), lg = D.leg[S], ar = D.arm[S];
      J['hip' + S] = hip; J['shoulder' + S] = sh;
      /* the leg */
      /* front: the side of the thigh the knee points to, known from how the leg is described and not from how far it is bent,
         so it does not jump when the knee passes through straight */
      let knee, ank, front = null, hingeK = null;
      const perpTo = (d, along) => { const a = norm(along), q = sub(d, mul(a, dot(d, a))); return len(q) < 1e-6 ? null : norm(q); };
      if (lg.ankle) { ank = lg.ankle; const pole = lg.pole || mul(f0.bk, -1); knee = lg.knee && lg.knee.length ? lg.knee : ik2(hip, ank, B.thigh, B.shin, pole);
        front = perpTo(lg.knee && lg.knee.length ? mul(lg.back || f0.bk, -1) : pole, sub(knee, hip)); }
      else {
        /* thigh: straight down the pelvis line, lifted forward by flex, spread by out; the shin folds back by knee */
        let td = turn(mul(f0.ax, -1), f0.lt, lg.flex || 0), hinge = f0.lt;
        if (lg.out) { td = turn(td, f0.bk, s * lg.out); hinge = turn(hinge, f0.bk, s * lg.out); }
        knee = add(hip, mul(td, B.thigh)); ank = add(knee, mul(turn(td, hinge, -(lg.knee || 0)), B.shin));
        front = cross(hinge, td); hingeK = hinge;
      }
      J['knee' + S] = knee; J['ankle' + S] = ank;
      const shin = norm(sub(knee, ank)), th = sub(hip, knee), across = sub(th, mul(shin, dot(th, shin)));
      /* the calf side of the shin: where the thigh is when the knee is bent, else the back the description names or the back of the pelvis */
      const lbk = hingeK ? mul(turn(front, hingeK, -(lg.knee || 0)), -1) : len(across) > 0.04 ? norm(across) : (lg.back || f0.bk);
      /* a planted knee that is clearly bent (kneeling) shows its own front: away from the shin */
      if (!hingeK && len(across) > 0.04) { const w = sub(ank, knee), tdn = norm(sub(knee, hip)), q = sub(w, mul(tdn, dot(w, tdn))); if (len(q) > 0.02) front = mul(norm(q), -1); }
      J['legFront' + S] = front || mul(lbk, -1);
      J['legAxis' + S] = shin; J['legBack' + S] = lbk;
      let F;
      if (lg.foot === 'toes') {
        /* planted on the ball: the sole faces back, the toes lie bent on the mat and point to the head, the heel is up */
        F = foot(ank, norm([0.032, -0.124, 0]), norm([-0.124, -0.032, 0]), norm([0.072, -0.008, 0]));
        F.ball = [ank[0] - 0.042, 0.04, ank[2]]; F.toe = [ank[0] + 0.03, 0.032, ank[2]]; F.heel = [ank[0] - 0.074, 0.164, ank[2]]; F.toeN = [0, -1, 0];
        if (lg.lift) {
          /* the whole straight leg, foot and all, turned up about the hip by lift degrees */
          const rp = q => add(hip, turn(sub(q, hip), f0.lt, -lg.lift)), rd = q => turn(q, f0.lt, -lg.lift);
          knee = rp(knee); ank = rp(ank); J['knee' + S] = knee; J['ankle' + S] = ank; J['legAxis' + S] = rd(shin); J['legBack' + S] = rd(lbk); J['legFront' + S] = rd(J['legFront' + S]);
          ['ankle', 'heel', 'ball', 'toe'].forEach(n => { F[n] = rp(F[n]); }); ['e1', 'n', 'toeDir', 'toeN'].forEach(n => { F[n] = rd(F[n]); });
        }
      } else {
        /* a free foot: at a right angle to the shin unless told otherwise (point: degrees the toes are pointed away), the sole away from the knee */
        const lt = norm(cross(lbk, shin)), e1 = turn(mul(lbk, -1), lt, (lg.foot && lg.foot.point) || 0);
        let n = norm(cross(lt, e1)); if (dot(n, shin) > 0) n = mul(n, -1);
        F = foot(ank, e1, n); F.toeN = n;
      }
      J['foot' + S] = F; J['ball' + S] = F.ball; J['toe' + S] = F.toe; J['heel' + S] = F.heel;
      /* the arm */
      /* armBack: the side of the upper arm the elbow points to (where the triceps lies), from the description, for the same reason */
      let el, wr, hd, aback;
      if (ar.wrist) { wr = ar.wrist; el = ar.elbowAt || ik2(sh, wr, B.upper, B.fore, ar.pole || f2.bk); aback = perpTo(ar.pole || f2.bk, sub(el, sh)) || f2.bk; hd = ar.hand && ar.hand.fwd ? hand(wr, s, ar.hand.fwd, ar.hand.palm) : hand(wr, s, ar.hand); }
      else {
        let ud = turn(mul(f2.ax, -1), f2.lt, ar.flex || 0), hinge = f2.lt;
        if (ar.out) { ud = turn(ud, f2.bk, s * ar.out); hinge = turn(hinge, f2.bk, s * ar.out); }
        /* the elbow folds the forearm to the front of the body; spin rolls that fold about the upper arm (positive: inward) */
        if (ar.spin) hinge = turn(hinge, ud, -s * ar.spin);
        el = add(sh, mul(ud, B.upper)); const fd = turn(ud, hinge, ar.elbow || 0); wr = add(el, mul(fd, B.fore)); aback = mul(cross(hinge, ud), -1);
        /* a free hand continues the forearm, the palm facing the midline unless the description turns it */
        const inw = mul(f2.lt, -s), palm = ar.hand && ar.hand.palm ? ar.hand.palm : norm(sub(inw, mul(fd, dot(inw, fd))));
        hd = hand(wr, s, fd, palm);
      }
      J['elbow' + S] = el; J['wrist' + S] = wr; J['hand' + S] = hd; J['armBack' + S] = aback;
    });
    J.ankleC = mix(J.ankleL, J.ankleR, 0.5); J.kneeC = mix(J.kneeL, J.kneeR, 0.5);
    J.legAxis = norm(sub(J.kneeC, J.ankleC)); J.legBack = J.legBackL;
    return J;
  }

  /* the angles the joints are at, measured from the skeleton itself (so planted limbs are measured too); degrees, same names as LIMITS */
  function angles(J) {
    const deg = x => x / rad, ang = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, dot(norm(a), norm(b)))))), F = J.frames, A = {};
    const flexOf = (fa, fb) => deg(Math.atan2(-dot(fb.ax, fa.bk), dot(fb.ax, fa.ax)));
    A.lumbar = flexOf(F.pelvis, F.waist); A.thoracic = flexOf(F.waist, F.chest); A.neck = flexOf(F.chest, F.neck); A.head = flexOf(F.neck, F.head);
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, td = norm(sub(J['knee' + S], J['hip' + S])), f0 = F.pelvis;
      A['elbow' + S] = 180 - ang(sub(J['shoulder' + S], J['elbow' + S]), sub(J['wrist' + S], J['elbow' + S]));
      A['knee' + S] = 180 - ang(sub(J['hip' + S], J['knee' + S]), sub(J['ankle' + S], J['knee' + S]));
      A['shoulder' + S] = ang(sub(J['elbow' + S], J['shoulder' + S]), mul(F.chest.ax, -1));
      /* the thigh is lifted forward first and spread second, so the spread is read from its share along the pelvis and to the side */
      const along = -dot(td, f0.ax), side = s * dot(td, f0.lt), flat = Math.abs(along) < 1e-6;
      A['hip' + S] = deg(Math.atan2(-dot(td, f0.bk), flat ? 0 : (along < 0 ? -1 : 1) * Math.hypot(along, side)));
      A['hipOut' + S] = flat ? 0 : deg(Math.atan(side / along));
    });
    return A;
  }

  /* The body as rounded cones [ax,ay,az, bx,by,bz, ra, rb, material, blend, region]:
     materials 0 body, 1 shorts, 2 shoe, 5 sole, 6 joint; blend is how softly the part melts into what is already there (metres);
     region is the muscle the surface belongs to (index into REGIONS plus one, 0 for none).
     The list comes in groups (P.groups): the trunk and limbs first, then each hand and each foot with a sphere around it,
     so the renderer can skip the fine parts when it is far from them. */
  function prims(J) {
    /* A part that carries a muscle region also says how the fibres of that muscle run, in the part's own space, so the drawn fibres move with it:
       fb = { U: along the fibres, V: across them on the surface, kind: 0 parallel, 1 a fan that converges at (ox, oy) metres along U and V from the
       start of the part, 2 parallel with tendon lines across every sp metres }. Without fb the fibres run along the part. P.fib holds these, the
       last number of a part is its index there (-1 for none). */
    const P = [], fibs = [], c = (a, b, ra, rb, m, k, g, fb) => {
      let fi = -1;
      if (g) {
        const f = fb || {}, U = norm(f.U || sub(b, a)); let V = f.V || cross(U, J.back); V = sub(V, mul(U, dot(V, U))); if (len(V) < 1e-4) V = cross(U, [0, 0, 1]); V = norm(V);
        fi = fibs.length; fibs.push([U[0], U[1], U[2], f.kind || 0, V[0], V[1], V[2], 0, f.ox || 0, f.oy || 0, f.R || 0.1, f.sp || 0.06]);
      }
      P.push([a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, m || 0, k == null ? 0.02 : k, g ? RG[g] : 0, fi]);
    };
    P.fib = fibs;
    const F = J.frames, bk = J.back, br = 1 + 0.022 * (J.breath || 0);
    /* a point given from one of the joints of the spine: along that segment, out of its back, to its left */
    const anchors = [[J.pelvis, F.pelvis], [J.waist, F.waist], [J.chest, F.chest], [J.shoulderC, F.chest], [J.head, F.head]];
    const off = (p, along, out, z) => { const f = (anchors.find(a => a[0] === p) || anchors[3])[1]; return add(add(add(p, mul(f.ax, along)), mul(f.bk, out)), mul(f.lt, z || 0)); };
    const both = fn => { fn(1); fn(-1); };
    /* the direction across a limb a-b that points away from c: the side on which the muscle that straightens the joint lies */
    const away = (a, b, c2, fallback) => { const d = norm(sub(b, a)), w = sub(c2, b), q = sub(w, mul(d, dot(w, d))); return len(q) < 0.02 ? fallback : mul(norm(q), -1); };
    /* the trunk is wider than deep: every part of it is a pair of cones side by side */
    const pair = (p, q, w1, w2, r1, r2, m, k, g) => both(s => c(off(p[0], p[1], p[2], s * w1), off(q[0], q[1], q[2], s * w2), r1, r2, m, k, g));
    /* pelvis and seat in the shorts */
    pair([J.pelvis, -0.03, 0.006], [J.waist, -0.045, 0.003], 0.052, 0.05, 0.092, 0.087, 1);
    c(J.hipL, J.hipR, 0.084, 0.084, 1);
    both(s => c(off(J.pelvis, -0.01, 0.034, s * 0.056), off(J.pelvis, -0.045, 0.03, s * 0.06), 0.082, 0.078, 1, 0.03, 'posladki'));
    both(s => c(off(J.pelvis, 0.0, -0.036, s * 0.07), off(J.pelvis, 0.05, -0.034, s * 0.062), 0.056, 0.05, 1, 0.03, 'zginacze_bioder'));
    /* waist, rib cage, chest and shoulder blades */
    pair([J.waist, -0.045, 0.003], [J.waist, 0.07, 0.002], 0.048, 0.052, 0.086, 0.088, 0);
    pair([J.waist, 0.07, 0.002], [J.chest, 0.0, -0.002], 0.052, 0.072, 0.088, 0.1 * br, 0);
    pair([J.chest, 0.0, -0.002], [J.shoulderC, -0.06, 0.004], 0.072, 0.082, 0.1 * br, 0.09 * br, 0);
    /* the obliques sit on the flanks only, so their fill never reaches round to the lower back */
    both(s => c(off(J.waist, -0.03, -0.02, s * 0.078), off(J.chest, -0.03, -0.022, s * 0.098), 0.05, 0.056, 0, 0.03, 'skosne', { U: add(mul(F.waist.ax, 0.75), mul(F.waist.bk, 0.66)), V: add(mul(F.waist.ax, -0.66), mul(F.waist.bk, 0.75)) }));
    both(s => c(off(J.waist, -0.03, -0.034, s * 0.044), off(J.chest, -0.02, -0.04 * br, s * 0.05), 0.057, 0.063, 0, 0.03));
    /* the region of the belly starts above the waistband, so its lower end is the rounded end of the muscle and not the edge of the shorts */
    both(s => c(off(J.waist, 0.035, -0.034, s * 0.044), off(J.chest, -0.02, -0.04 * br, s * 0.05), 0.055, 0.061, 0, 0.004, 'brzuch', { U: F.waist.ax, V: F.waist.lt, kind: 2, ox: -0.02, sp: 0.078 }));
    /* the middle of the belly is shape only: the two sides meet over it, and where they meet the centre line is drawn */
    c(off(J.waist, -0.03, -0.046, 0), off(J.chest, -0.02, -0.052 * br, 0), 0.05, 0.055, 0, 0.03);
    both(s => c(off(J.waist, -0.05, 0.034, s * 0.03), off(J.waist, 0.06, 0.036, s * 0.034), 0.056, 0.058, 0, 0.03, 'ledzwie', { U: F.waist.ax, V: F.waist.lt }));
    both(s => c(off(J.waist, 0.09, 0.03, s * 0.075), off(J.shoulderC, -0.12, 0.03, s * 0.105), 0.058, 0.066, 0, 0.035, 'najszerszy', { U: add(mul(F.chest.ax, 0.8), mul(F.chest.lt, s * 0.6)), V: add(mul(F.chest.ax, -0.6), mul(F.chest.lt, s * 0.8)) }));
    both(s => c(off(J.shoulderC, -0.125, -0.042 * br, s * 0.074), off(J.shoulderC, -0.105, -0.04 * br, s * 0.096), 0.06, 0.054, 0, 0.04, 'klatka', { U: mul(F.chest.lt, s), V: F.chest.ax, kind: 1, ox: 0.13, oy: 0.06, R: 0.13 }));
    both(s => c(off(J.shoulderC, -0.15, 0.034, s * 0.078), off(J.shoulderC, -0.075, 0.038, s * 0.098), 0.046, 0.05, 0, 0.045, 'grzbiet_gora', { U: mul(F.chest.lt, s), V: F.chest.ax }));
    c(off(J.shoulderC, 0, 0.006, 0.135), off(J.shoulderC, 0, 0.006, -0.135), 0.062, 0.062, 0);
    both(s => c(off(J.shoulderC, 0.028, 0.03, s * 0.03), off(J.shoulderC, -0.004, 0.022, s * 0.135), 0.046, 0.04, 0, 0.04, 'grzbiet_gora', { U: add(mul(F.chest.lt, s), mul(F.chest.ax, -0.35)), V: add(mul(F.chest.ax, 1), mul(F.chest.lt, s * 0.35)) }));
    /* neck and head: skull, a face that narrows to the chin, ears */
    const hd = J.head;
    c(off(J.shoulderC, 0.0, 0.016), off(hd, -0.05, 0.024), 0.05, 0.043, 0, 0.02);
    c(off(hd, 0.02, 0.022), off(hd, 0.034, 0.004), 0.08, 0.078, 0, 0.02);
    c(off(hd, 0.014, -0.026), off(hd, -0.082, -0.05), 0.066, 0.034, 0, 0.018);
    both(s => c(off(hd, -0.03, -0.004, s * 0.066), off(hd, 0.006, 0.004, s * 0.069), 0.012, 0.017, 0, 0.012));
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, hip = J['hip' + S], knee = J['knee' + S], ank = J['ankle' + S], lbk = J['legBack' + S], inner = mul(F.pelvis.lt, -s);
      c(hip, mix(hip, knee, 0.38), 0.082, 0.076, 1);
      c(mix(hip, knee, 0.38), knee, 0.0735, 0.049, 0);
      /* front, back and inner side of the thigh, the calf */
      const kf = J['legFront' + S];
      c(add(mix(hip, knee, 0.42), mul(kf, 0.014)), add(mix(hip, knee, 0.85), mul(kf, 0.01)), 0.066, 0.051, 0, 0.03, 'czworoglowe', { V: cross(sub(knee, hip), kf) });
      c(add(mix(hip, knee, 0.42), mul(kf, -0.014)), add(mix(hip, knee, 0.85), mul(kf, -0.01)), 0.064, 0.049, 0, 0.03, 'dwuglowe', { V: cross(sub(knee, hip), kf) });
      c(add(mix(hip, knee, 0.42), mul(inner, 0.014)), add(mix(hip, knee, 0.68), mul(inner, 0.01)), 0.064, 0.054, 0, 0.03, 'przywodziciele', { V: cross(sub(knee, hip), inner) });
      c(add(knee, mul(lbk, 0.004)), add(mix(knee, ank, 0.32), mul(lbk, 0.012)), 0.047, 0.056, 0, null, 'lydki', { V: cross(sub(ank, knee), lbk) });
      c(add(mix(knee, ank, 0.32), mul(lbk, 0.012)), ank, 0.056, 0.035, 0);
      const sh = J['shoulder' + S], el = J['elbow' + S], wr = J['wrist' + S];
      /* the shoulder muscle: its front, its side and its back */
      const cap = mix(sh, el, 0.3);
      c(sh, cap, 0.066, 0.055, 0);
      c(add(sh, mul(bk, -0.022)), add(cap, mul(bk, -0.016)), 0.062, 0.05, 0, 0.03);
      c(add(sh, mul(bk, 0.022)), add(cap, mul(bk, 0.016)), 0.062, 0.05, 0, 0.03);
      /* its three heads are small parts inside the rounded cap of the joint, so each lights its own share of the cap and none runs down the arm */
      const ua = norm(sub(el, sh)), sd = mul(F.chest.lt, s), tf0 = J['armBack' + S], at3 = (o, k, a) => add(add(sh, mul(o, k)), mul(ua, a));
      c(at3(bk, -0.036, -0.012), at3(bk, -0.032, 0.022), 0.042, 0.038, 0, 0.004, 'barki_przod', { U: ua, V: cross(ua, tf0), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      c(at3(sd, 0.024, -0.008), at3(sd, 0.02, 0.03), 0.04, 0.035, 0, 0.004, 'barki_bok', { U: ua, V: cross(ua, sd), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      c(at3(bk, 0.036, -0.012), at3(bk, 0.032, 0.022), 0.042, 0.038, 0, 0.004, 'barki_tyl', { U: ua, V: cross(ua, tf0), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      c(sh, mix(sh, el, 0.5), 0.054, 0.051, 0);
      c(mix(sh, el, 0.5), el, 0.051, 0.037, 0);
      /* the muscle that straightens the elbow lies on the side away from the forearm, the one that bends it on the other */
      const tf = J['armBack' + S];
      c(add(mix(sh, el, 0.36), mul(tf, 0.012)), add(mix(sh, el, 0.85), mul(tf, 0.009)), 0.0545, 0.042, 0, 0.03);
      /* The parts that carry the triceps region lie inside that bulge, so only the back of the upper arm is lit, not its sides.
         Two heads side by side, full at the top and tapering to the elbow; where they meet a thin line is drawn. */
      const hg = norm(cross(ua, tf)), inArm = (k, back, side) => add(add(mix(sh, el, k), mul(tf, back)), mul(hg, side));
      [-1, 1].forEach(h => c(inArm(0.4, 0.03, h * 0.015), inArm(0.84, 0.026, h * 0.007), 0.031, 0.017, 0, 0.004, 'triceps', { U: ua, V: hg }));
      c(add(mix(sh, el, 0.36), mul(tf, -0.011)), add(mix(sh, el, 0.82), mul(tf, -0.008)), 0.05, 0.038, 0, 0.03);
      /* biceps and forearm the same way: a tapering part inside the limb carries the region, so the fill has the outline of a muscle and is not a band round the limb */
      c(inArm(0.4, -0.028, 0), inArm(0.84, -0.02, 0), 0.031, 0.02, 0, 0.004, 'biceps', { U: ua, V: hg });
      c(el, mix(el, wr, 0.33), 0.036, 0.044, 0, null);
      c(mix(el, wr, 0.33), wr, 0.044, 0.0255, 0, null);
      c(mix(el, wr, 0.1), mix(el, wr, 0.6), 0.03, 0.016, 0, 0.004, 'przedramiona', { V: hg });
    });
    /* elbows and knees are ball joints in their own colour; they come last so they stay crisp */
    ['L', 'R'].forEach(S => {
      const el = J['elbow' + S], kn = J['knee' + S], lbk = J['legBack' + S];
      c(el, add(el, [0, 1e-4, 0]), 0.041, 0.041, 6, 0.004);
      c(add(kn, mul(lbk, -0.004)), add(kn, mul(lbk, -0.0039)), 0.056, 0.056, 6, 0.004);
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
      const Ft = J['foot' + S], heel = Ft.heel, ball = Ft.ball, toe = Ft.toe, ank = Ft.ankle, lax = J['legAxis' + S];
      group(mix(heel, toe, 0.5), 0.17, () => {
        const n = Ft.n, tn = Ft.toeN, td = Ft.toeDir;   // n: out of the sole; tn: out of the sole under the toes
        /* the shoe: heel to ball, the toes, the instep and the collar round the ankle */
        c(heel, ball, 0.036, 0.038, 2, 0.02);
        c(ball, toe, 0.038, 0.032, 2, 0.03);
        c(add(ank, mul(lax, -0.006)), add(mix(ball, toe, 0.45), mul(tn, -0.014)), 0.037, 0.03, 2, 0.035);
        c(add(ank, mul(lax, 0.014)), add(ank, mul(lax, 0.036)), 0.0395, 0.0385, 2, 0.005);
        /* the sole: along the bottom of the foot and under the toes */
        c(add(heel, mul(n, 0.0095)), add(ball, mul(n, 0.0095)), 0.031, 0.034, 5, 0.002);
        c(add(ball, mul(n, 0.0095)), add(add(ball, mul(td, 0.006)), mul(tn, 0.0105)), 0.034, 0.0285, 5, 0.002);
        c(add(add(ball, mul(td, 0.006)), mul(tn, 0.0105)), add(add(toe, mul(td, 0.004)), mul(tn, 0.0095)), 0.0285, 0.0205, 5, 0.002);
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
    if (s.follow) look[1] += s.follow * (pose(ex, t).shoulderC[1] - (ex.followBase == null ? ex.shoulderY[1] : ex.followBase));
    const f = norm(sub(look, eye));
    return { eye: eye, look: look, fov: s.fov, lens: s.lens || 0, focus: s.focus ? dot(sub(s.focus, eye), f) : len(sub(look, eye)), index: ex.shots.indexOf(s), count: ex.shots.length, shot: s, u: u, k: (u - s.from) / (s.to - s.from) };
  }

  /* How strongly each muscle region is lit at time t: the exercise's main muscles fully and the helping ones faintly, in every shot.
     The light follows the effort: dim at the easy end of the repetition, full at the hard end (in a held position it swells with the breath).
     view (--glow) lights regions outright for a close look. */
  function glow(ex, t) {
    const w = new Array(REGIONS.length + 1).fill(0), M = ex.muscles;
    if (!M) return w;
    const J = pose(ex, t), base = ex.effort == null ? 0.55 : ex.effort, effort = ex.hold ? 0.8 + 0.2 * J.breath : base + (1 - base) * J.k;
    (M.also || []).forEach(k => { w[RG[k]] = 0.46 * effort; }); (M.main || []).forEach(k => { w[RG[k]] = effort; });
    return w;
  }
  /* the caption for the lit muscles: the main ones, each name once */
  function muscleNames(ex) { const out = []; ((ex.muscles || {}).main || []).forEach(k => { const n = REGION_NAMES[k]; if (out.indexOf(n) < 0) out.push(n); }); return out; }

  /* a world point on the picture: x and y in 0..1 from the top left corner, as the renderer draws it */
  function project(cam, p, aspect) {
    const f = norm(sub(cam.look, cam.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const d = sub(p, cam.eye), z = dot(d, f), tn = Math.tan(cam.fov * Math.PI / 360);
    return [0.5 + dot(d, r) / (z * tn * aspect) / 2, 0.5 - dot(d, u) / (z * tn) / 2, z];
  }

  return { ik2: ik2, phase: phase, pose: pose, prims: prims, camera: camera, project: project, B: B, HAND: HAND, hand: hand, LIMITS: LIMITS, angles: angles, frame: frame, bend: bend, turn: turn, build: build, SOLVERS: SOLVERS, DEMOS: DEMOS, FOOT: FOOT, cross: cross, REGIONS: REGIONS, glow: glow, muscleNames: muscleNames, dist: dist, under: under, EXERCISES: EXERCISES, len: len, sub: sub, add: add, mul: mul, dot: dot, norm: norm, mix: mix };
});
