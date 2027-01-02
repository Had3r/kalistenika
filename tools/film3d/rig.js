/* The figure of the exercise films: a skeleton in metres, posed for a time t.
   x runs along the body (toes at 0, head forward), y is up, z runs to the side called L (for a person watching that is the figure's right side, see shownSide).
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
  /* The films of the programme "Po porodzie" show a woman (woman.js): an exercise with woman: true is posed with her measures. */
  const WOMAN = typeof window !== 'undefined' && window.WOMAN ? window.WOMAN : (typeof require === 'function' ? require('./woman.js') : null), MAN = Object.assign({}, B);
  const measures = woman => Object.assign(B, MAN, woman ? WOMAN.BODY : {});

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

  /* the fist: how far each joint of a finger bends, and where the joints of the thumb lie (forward, to the little finger, out of the back of the hand) */
  const FIST = { bend: [84, 104, 24], thumb: [[0.046, -0.051, -0.01], [0.067, -0.039, -0.045], [0.076, -0.003, -0.047]] };

  /* Muscle regions of the figure, by the keys the app uses for them (miesnie.js). A film lights its exercise's regions in one shot. */
  const REGIONS = ['klatka', 'barki_przod', 'barki_bok', 'barki_tyl', 'triceps', 'biceps', 'przedramiona', 'grzbiet_gora', 'najszerszy', 'ledzwie',
    'brzuch', 'skosne', 'posladki', 'zginacze_bioder', 'czworoglowe', 'dwuglowe', 'przywodziciele', 'lydki', 'szyja', 'przepona', 'brzuch_gleboki', 'dno_miednicy'];   // the last three lie deep and only the woman has them
  const REGION_NAMES = { klatka: 'KLATKA', barki_przod: 'BARKI', barki_bok: 'BARKI', barki_tyl: 'BARKI', triceps: 'TRICEPS', biceps: 'BICEPS', przedramiona: 'PRZEDRAMIONA',
    grzbiet_gora: 'GÓRA PLECÓW', najszerszy: 'NAJSZERSZY GRZBIETU', ledzwie: 'LĘDŹWIE', brzuch: 'BRZUCH', skosne: 'SKOŚNE BRZUCHA', posladki: 'POŚLADKI',
    zginacze_bioder: 'ZGINACZE BIODER', czworoglowe: 'CZWOROGŁOWE UDA', dwuglowe: 'DWUGŁOWE UDA', przywodziciele: 'PRZYWODZICIELE', lydki: 'ŁYDKI', szyja: 'SZYJA', przepona: 'PRZEPONA', brzuch_gleboki: 'GŁĘBOKI BRZUCH', dno_miednicy: 'DNO MIEDNICY' };
  const RG = {}; REGIONS.forEach((k, i) => { RG[k] = i + 1; });

  /* Which muscles an exercise works comes from the app's own data (miesnie.js), for the programme, exercise and level the film shows,
     so the film and the app cannot disagree. Regions the figure has no surface for are left out. */
  const MUSCLE_UI = typeof window !== 'undefined' && window.KALISTENIKA_MUSCLE_UI ? window.KALISTENIKA_MUSCLE_UI : (typeof require === 'function' ? require('../../miesnie.js') : null);
  const musclesOf = (key, level) => { const m = MUSCLE_UI.of(key, level); return { key: key, level: level, mode: m.mode || '', main: m.main.filter(k => RG[k]), also: (m.also || []).filter(k => RG[k]) }; };
  /* a helper that is large on the figure, or faces the camera while the main muscle does not, is drawn faintly (see glow) */
  const faintly = (m, keys) => Object.assign(m, { faint: keys });
  /* the same for a stretch of one side: only that side lights up */
  const musclesSide = (key, level, side) => Object.assign(musclesOf(key, level), { side: side });
  /* an exercise on one leg: only the leg that works is lit; the lower back and the belly work on both sides */
  const musclesLeg = (key, level, side) => Object.assign(musclesSide(key, level, side), { both: ['ledzwie', 'brzuch'] });
  /* one side works: its limbs are lit, the other side's are not; the trunk muscles named in both stay lit on both sides */
  const musclesOne = (key, level, side, both) => Object.assign(musclesSide(key, level, side), { both: both || [] });

  /* helpers that stay unlit: on the figure they would be larger than the muscle the caption names */
  const unlit = (m, keys) => Object.assign(m, { unlit: keys || m.also.filter(k => !m.main.some(q => REGION_NAMES[q] === REGION_NAMES[k])) });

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
        { from: 0, to: 3, eye: [v(0.3, 0.1, 2.1), v(0.6, 0.09, 2.15)], look: [v(0.62, 0.3, 0.05), v(0.66, 0.28, 0.05)], fov: 34, focus: v(0.9, 0.3, 0.2), lens: 0.005, title: 'POMPKI PIKE', muscles: true },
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
      { from: 10.6, to: 15.9, eye: [v(2.36, 0.22, 1.3), v(2.02, 0.13, 1.56)], look: [v(1.1, 0.15, 0.08), v(1.08, 0.13, 0.08)], fov: 30, follow: 0.42, focus: v(1.38, 0.03, 0.27), lens: 0.011, cue: 'gap', text: 'NA DOLE ZATRZYMAJ SEKUNDĘ', muscles: true }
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
  /* Triceps push-up (sila.triceps level 1): from the support on the forearms the arms press to straight and go back down; the hands stay where they are. */
  E.triceps = lvl(E.plank, {
    title: 'Pompki tricepsowe', hold: 0, breath: 0, sway: 0, poster: 1.3,
    tempo: [1.15, 0.35, 1.15, 0.35], reps: 3, muscles: musclesOf('sila.triceps', 1),
    thumb: { t: 1.3, eye: v(1.9, 0.55, 3.0), look: v(0.98, 0.24, 0), fov: 24.5 },
    shoulderY: [0.3462, 0.515],             // the repetition starts on the forearms and ends on arms that are almost straight
    elbowPole: [v(-0.5, -1, 0.02), v(-0.5, -1, 0.02)],   // the elbows point down and back, so the back of the upper arm is known when it stands upright
    shots: [
      { from: 0, to: 3, eye: [v(3.0, 1.0, 2.0), v(2.65, 0.78, 2.4)], look: [v(0.85, 0.25, 0), v(0.85, 0.22, 0)], fov: 23.5, focus: v(1.1, 0.3, 0.1), lens: 0.007, title: 'POMPKI TRICEPSOWE' },
      { from: 3, to: 6, eye: [v(0.5, 0.34, 3.5), v(0.95, 0.28, 3.4)], look: [v(0.74, 0.22, 0), v(0.8, 0.2, 0)], fov: 23, focus: v(0.75, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'Z PODPORU NA PRZEDRAMIONACH' },
      { from: 6, to: 9, eye: [v(2.55, 0.16, 1.3), v(2.35, 0.12, 1.55)], look: [v(1.05, 0.28, 0.05), v(1.0, 0.27, 0.05)], fov: 31, focus: v(1.45, 0.15, 0.2), lens: 0.009, cue: 'text', text: 'DO PROSTYCH RĄK', muscles: true }
    ]
  });
  /* Triceps push-up on the knees (sila.triceps level 0): the same press with the knees on the floor. */
  E.triceps_kolana = lvl(E.triceps, {
    title: 'Pompki tricepsowe na kolanach', kind: 'kneeline', muscles: musclesOf('sila.triceps', 0),
    knee: v(0.4496, 0.0605, 0), shoulderY: [0.3462, 0.497],
    shots: [
      { from: 0, to: 3, eye: [v(3.0, 1.0, 2.0), v(2.65, 0.78, 2.4)], look: [v(0.9, 0.25, 0), v(0.9, 0.22, 0)], fov: 23.5, focus: v(1.1, 0.3, 0.1), lens: 0.007, title: 'POMPKI TRICEPSOWE NA KOLANACH' },
      { from: 3, to: 6, eye: [v(-1.25, 0.46, 1.75), v(-1.0, 0.38, 1.95)], look: [v(0.6, 0.22, 0), v(0.6, 0.2, 0)], fov: 31, focus: v(0.45, 0.06, 0.1), lens: 0.008, cue: 'text', text: 'KOLANA NA PODŁODZE' },
      { from: 6, to: 9, eye: [v(2.55, 0.16, 1.3), v(2.35, 0.12, 1.55)], look: [v(1.05, 0.28, 0.05), v(1.0, 0.27, 0.05)], fov: 31, focus: v(1.45, 0.15, 0.2), lens: 0.009, cue: 'text', text: 'Z PRZEDRAMION DO PROSTYCH RĄK', muscles: true }
    ]
  });
  /* Crunch with the knees in the air (sila.brzuszki level 0): shins level with the floor, only the shoulder blades come up, a short stop at the top. */
  E.brzuszki = {
    title: 'Brzuszki', kind: 'crunch', matX: 0.6,
    tempo: [1.1, 0.7, 1.1, 0.3], reps: 3, poster: 1.4, muscles: musclesOf('sila.brzuszki', 0),
    thumb: { t: 1.4, eye: v(-0.2, 0.75, 3.1), look: v(0.66, 0.3, 0), fov: 25 },
    pelvis: v(0.45, 0.1172, 0), tilt: 5, leg: 90, knee: 90,
    spine: [{ lumbar: 8, thoracic: -5, neck: 9, head: 0 }, { lumbar: 9, thoracic: 32, neck: 10, head: 2 }],   // the head is held just off the mat between repetitions
    hands: { up: 0.1, front: -0.85, crown: 0.15, back: 0, medial: 1, gap: 0.006, reach: 0.07, lift: 0.35, curl: 24 },   // where on the skull the palm lies, how the fingers run, how far the elbows come forward
    shots: [
      { from: 0, to: 3.2, eye: [v(-1.6, 1.25, 2.3), v(-1.3, 1.08, 2.5)], look: [v(0.62, 0.2, 0), v(0.62, 0.18, 0)], fov: 26, focus: v(0.5, 0.2, 0.1), lens: 0.007, title: 'BRZUSZKI', muscles: true },
      { from: 3.2, to: 6.4, eye: [v(0.35, 0.34, 3.7), v(0.7, 0.3, 3.6)], look: [v(0.6, 0.25, 0), v(0.62, 0.24, 0)], fov: 25, focus: v(0.6, 0.2, 0.1), lens: 0.004, cue: 'text', text: 'ŁYDKI RÓWNOLEGLE DO PODŁOGI' },
      { from: 6.4, to: 9.6, eye: [v(2.3, 0.55, 1.5), v(2.1, 0.45, 1.7)], look: [v(0.85, 0.2, 0.0), v(0.85, 0.19, 0.0)], fov: 30, focus: v(1.0, 0.15, 0.1), lens: 0.009, cue: 'text', text: 'UNOSISZ TYLKO ŁOPATKI' }
    ]
  };
  /* Crunch with straight arms (sila.brzuszki level 1): the same curl, slower, with both arms stretched out past the head. Arms, head and trunk come up as one piece:
     the arms keep their angle to the chest and never swing forward. Between repetitions the hands hover just over the mat. */
  E.brzuszki_dlugie = lvl(E.brzuszki, {
    title: 'Brzuszki z prostymi rękami', matX: 0.86, tempo: [1.5, 1, 2, 0.5], poster: 2, muscles: musclesOf('sila.brzuszki', 1), hands: null,
    overhead: { flex: 176, out: 7, elbow: 3 },
    thumb: { t: 2, eye: v(-0.1, 0.85, 3.5), look: v(0.82, 0.32, 0), fov: 27 },
    shots: [
      { from: 0, to: 5, eye: [v(-1.5, 1.35, 2.7), v(-1.2, 1.18, 2.9)], look: [v(0.78, 0.2, 0), v(0.78, 0.18, 0)], fov: 28, focus: v(0.7, 0.2, 0.1), lens: 0.007, title: 'BRZUSZKI Z PROSTYMI RĘKAMI', muscles: true },
      { from: 5, to: 10, eye: [v(0.45, 2.1, 1.6), v(0.62, 2.05, 1.7)], look: [v(0.95, 0.12, 0), v(0.95, 0.12, 0)], fov: 32, focus: v(1.1, 0.25, 0), lens: 0.007, cue: 'text', text: 'RAMIONA PRZY USZACH' },
      { from: 10, to: 15, eye: [v(0.5, 0.36, 3.9), v(0.85, 0.32, 3.85)], look: [v(0.82, 0.25, 0), v(0.84, 0.24, 0)], fov: 27, focus: v(0.9, 0.2, 0.1), lens: 0.004, cue: 'text', text: 'NIE ZAMACHUJ SIĘ RĘKAMI' }
    ]
  });
  /* The side plank works the obliques; the straight belly only helps, and its eight segments are the largest region on the figure, so it is drawn faintly. */
  const sidePlankMuscles = level => Object.assign(musclesOne('sila.boczna', level, 'R', ['skosne', 'brzuch', 'posladki']), { faint: ['brzuch'] });   // of the shoulders only the one that carries the body
  /* Side plank (sila.boczna level 1): on the forearm, feet one on the other, elbow under the shoulder, hips high, the body in one line, the free hand on the hip. */
  E.boczna = {
    title: 'Deska boczna', kind: 'sideplank', matX: 0.75, poster: 1.5,
    hold: 9, breath: 3, tempo: [1.5, 0, 1.5, 0], muscles: sidePlankMuscles(1),
    thumb: { t: 1.5, eye: v(0.9, 0.55, 3.2), look: v(0.8, 0.3, 0), fov: 25 },
    support: v(0.0, 0.057, 0), stack: 6.5,       // the lower ankle over the mat, how far the upper leg leans onto the lower one
    forearm: [0.1, 0.995],
    hand: { up: 0.112, along: 0.04, front: 0.02, back: 0.6, turn: 0.2, tilt: 0.2, curl: 12 },
    shots: [
      { from: 0, to: 3, eye: [v(2.7, 1.0, 2.4), v(2.4, 0.85, 2.7)], look: [v(0.75, 0.25, 0), v(0.75, 0.22, 0)], fov: 24, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'DESKA BOCZNA' },
      { from: 3, to: 6, eye: [v(0.45, 0.4, 3.7), v(0.85, 0.34, 3.6)], look: [v(0.7, 0.26, 0), v(0.74, 0.24, 0)], fov: 23, focus: v(0.7, 0.3, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA WYSOKO, CIAŁO W JEDNEJ LINII', muscles: true },
      { from: 6, to: 9, eye: [v(2.6, 0.3, 1.6), v(2.4, 0.24, 1.8)], look: [v(1.1, 0.25, 0.1), v(1.08, 0.24, 0.1)], fov: 30, focus: v(1.35, 0.1, 0.15), lens: 0.009, cue: 'text', text: 'ŁOKIEĆ POD BARKIEM' }
    ]
  };
  /* Side plank on the knees (sila.boczna level 0): knees bent on the floor, hips lifted to the line from the shoulder to the knee. */
  E.boczna_kolana = lvl(E.boczna, {
    title: 'Deska boczna na kolanach', muscles: sidePlankMuscles(0), matX: 0.75,
    knees: true, kneeBend: 90, support: v(0.42, 0.0605, 0), stack: 10.5,
    thumb: { t: 1.5, eye: v(1.1, 0.55, 3.2), look: v(1.0, 0.3, 0), fov: 25 },
    shots: [
      { from: 0, to: 3, eye: [v(2.9, 1.0, 2.4), v(2.6, 0.85, 2.7)], look: [v(0.95, 0.25, 0), v(0.95, 0.22, 0)], fov: 24, focus: v(1.1, 0.3, 0.1), lens: 0.007, title: 'DESKA BOCZNA NA KOLANACH' },
      { from: 3, to: 6, eye: [v(0.65, 0.4, 3.7), v(1.05, 0.34, 3.6)], look: [v(0.9, 0.26, 0), v(0.94, 0.24, 0)], fov: 23, focus: v(0.9, 0.3, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA W LINII OD BARKU DO KOLANA', muscles: true },
      { from: 6, to: 9, eye: [v(-0.7, 0.5, 1.9), v(-0.5, 0.42, 2.1)], look: [v(0.75, 0.22, 0), v(0.75, 0.2, 0)], fov: 30, focus: v(0.45, 0.08, 0.0), lens: 0.008, cue: 'text', text: 'KOLANA ZGIĘTE NA PODŁODZE' }
    ]
  });
  /* Side plank with the upper leg lifted (sila.boczna level 2). */
  E.boczna_noga = lvl(E.boczna, {
    title: 'Deska boczna z uniesioną nogą', muscles: sidePlankMuscles(2), lift: 24,
    hand: { up: 0.117, along: 0.16, front: 0.02, back: 0.6, turn: 0.4, tilt: 0.4, curl: 12 },   // the hand sits on the waist, clear of the lifted thigh
    shots: [
      { from: 0, to: 3, eye: [v(2.7, 1.05, 2.4), v(2.4, 0.9, 2.7)], look: [v(0.75, 0.32, 0), v(0.75, 0.29, 0)], fov: 26, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'DESKA BOCZNA Z UNIESIONĄ NOGĄ' },
      { from: 3, to: 6, eye: [v(0.45, 0.42, 3.8), v(0.85, 0.36, 3.7)], look: [v(0.68, 0.33, 0), v(0.72, 0.31, 0)], fov: 24, focus: v(0.7, 0.3, 0.1), lens: 0.004, cue: 'text', text: 'GÓRNA NOGA UNIESIONA', muscles: true },
      { from: 6, to: 9, eye: [v(2.6, 0.3, 1.6), v(2.4, 0.24, 1.8)], look: [v(1.1, 0.27, 0.1), v(1.08, 0.26, 0.1)], fov: 31, focus: v(1.35, 0.1, 0.15), lens: 0.009, cue: 'text', text: 'ŁOKIEĆ POD BARKIEM' }
    ]
  });
  /* Glute bridge on both legs (sila.bridge level 0): feet under the knees, hip width apart; one second at the top, the seat only brushes the mat at the bottom. */
  E.bridge2 = {
    title: 'Glute bridge obunóż', kind: 'bridge', matX: 0.55, poster: 1.6,
    tempo: [1.1, 1, 1.1, 0.3], reps: 3, muscles: musclesOf('sila.bridge', 0),
    thumb: { t: 1.6, eye: v(0.2, 0.6, 3.1), look: v(0.5, 0.25, 0), fov: 25 },
    shoulder: v(0.95, 0.107, 0), ankle: v(0.1, 0.108, 0.095), seatY: 0.121,    // the shoulder line resting on the mat, the feet, how high the hip joints are when the seat touches
    neck: 6, neckShare: 0.85, hand: [0.553, 0.27], handOut: 0.12,
    shots: [
      { from: 0, to: 3.5, eye: [v(-1.5, 1.05, 2.4), v(-1.2, 0.9, 2.65)], look: [v(0.55, 0.22, 0), v(0.55, 0.2, 0)], fov: 25, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'GLUTE BRIDGE OBUNÓŻ', muscles: true },
      { from: 3.5, to: 7, eye: [v(0.3, 0.36, 3.6), v(0.7, 0.3, 3.5)], look: [v(0.52, 0.24, 0), v(0.56, 0.22, 0)], fov: 24, focus: v(0.5, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'NA GÓRZE ZATRZYMAJ SEKUNDĘ' },
      { from: 7, to: 10.5, eye: [v(-1.3, 0.3, 1.5), v(-1.05, 0.24, 1.75)], look: [v(0.3, 0.26, 0), v(0.3, 0.24, 0)], fov: 32, focus: v(0.1, 0.1, 0.1), lens: 0.009, cue: 'text', text: 'STOPY POD KOLANAMI' }
    ]
  };
  /* Glute bridge on one leg (sila.bridge level 1): one leg up and straight at the knee, both thighs parallel; the hips rise to the line of trunk and thigh and stay level. */
  E.bridge = lvl(E.bridge2, {
    title: 'Glute bridge na jednej nodze', tempo: [1.1, 0.4, 1.1, 0.4], reps: 3, poster: 1.3, muscles: musclesLeg('sila.bridge', 1, 'R'), single: 'L',
    thumb: { t: 1.3, eye: v(0.2, 0.6, 3.1), look: v(0.45, 0.3, 0), fov: 27 },
    shots: [
      { from: 0, to: 3, eye: [v(-1.6, 1.1, 2.5), v(-1.3, 0.95, 2.75)], look: [v(0.42, 0.44, 0), v(0.42, 0.42, 0)], fov: 32, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'GLUTE BRIDGE NA JEDNEJ NODZE', muscles: true },
      { from: 3, to: 6, eye: [v(0.2, 0.38, 3.7), v(0.6, 0.32, 3.6)], look: [v(0.42, 0.3, 0), v(0.46, 0.28, 0)], fov: 26, focus: v(0.5, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'OBA UDA RÓWNOLEGLE' },
      { from: 6, to: 9, eye: [v(-1.5, 0.34, 1.6), v(-1.25, 0.28, 1.85)], look: [v(0.25, 0.47, 0), v(0.25, 0.45, 0)], fov: 39, focus: v(0.1, 0.1, 0.1), lens: 0.009, cue: 'text', text: 'BIODRA RÓWNO' }
    ]
  });
  /* The same with three seconds held at the top (sila.bridge level 2). */
  E['bridge-t11-30-11-04'] = lvl(E.bridge, {
    title: 'Glute bridge na jednej nodze, 3 sekundy na górze', tempo: [1.1, 3, 1.1, 0.4], reps: 3, poster: 2.5, muscles: musclesLeg('sila.bridge', 2, 'R'),
    thumb: { t: 2.5, eye: v(0.2, 0.6, 3.1), look: v(0.45, 0.3, 0), fov: 27 },
    shots: [
      { from: 0, to: 5.6, eye: [v(-1.6, 1.1, 2.5), v(-1.2, 0.9, 2.8)], look: [v(0.42, 0.44, 0), v(0.42, 0.42, 0)], fov: 32, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'GLUTE BRIDGE NA JEDNEJ NODZE', muscles: true },
      { from: 5.6, to: 11.2, eye: [v(0.2, 0.38, 3.7), v(0.75, 0.32, 3.6)], look: [v(0.42, 0.3, 0), v(0.48, 0.28, 0)], fov: 26, focus: v(0.5, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'NOGA W GÓRZE WYPROSTOWANA W KOLANIE' },
      { from: 11.2, to: 16.8, eye: [v(-1.5, 0.34, 1.6), v(-1.15, 0.26, 1.95)], look: [v(0.25, 0.47, 0), v(0.25, 0.45, 0)], fov: 39, focus: v(0.1, 0.1, 0.1), lens: 0.009, cue: 'text', text: 'BIODRA RÓWNO, POŚLADKI TYLKO MUSKAJĄ PODŁOGĘ' }
    ]
  });
  /* Glute bridge on one leg with a dumbbell (sila.bridge level 3): the dumbbell lies on the hip of the supporting leg, held by the hand; two seconds at the top. */
  E.bridge_hantla = lvl(E.bridge, {
    title: 'Glute bridge na jednej nodze z hantlą', tempo: [1.1, 2, 1.1, 0.4], reps: 3, poster: 2.0, muscles: faintly(musclesLeg('sila.bridge', 3, 'R'), ['brzuch']),
    weight: { along: 0.085, up: 0.128, side: 0.0, turn: 0.15, grip: 0.075, gap: 0.004, curl: 'grip' },
    thumb: { t: 2.0, eye: v(0.2, 0.6, 3.1), look: v(0.45, 0.3, 0), fov: 27 },
    shots: [
      { from: 0, to: 4.6, eye: [v(-1.6, 1.1, 2.5), v(-1.25, 0.92, 2.8)], look: [v(0.42, 0.44, 0), v(0.42, 0.42, 0)], fov: 32, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'GLUTE BRIDGE Z HANTLĄ', muscles: true },
      { from: 4.6, to: 9.2, eye: [v(0.2, 0.38, 3.7), v(0.7, 0.32, 3.6)], look: [v(0.42, 0.3, 0), v(0.47, 0.28, 0)], fov: 26, focus: v(0.5, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'HANTLA NA BIODRZE NOGI PODPOROWEJ' },
      { from: 9.2, to: 13.8, eye: [v(1.95, 0.8, 1.75), v(1.75, 0.7, 2.0)], look: [v(0.42, 0.42, 0.05), v(0.42, 0.4, 0.05)], fov: 35, focus: v(0.5, 0.3, 0.1), lens: 0.008, cue: 'text', text: 'NA GÓRZE ZATRZYMAJ 2 SEKUNDY' }
    ]
  });
  /* Knees to the chest (sila.kolana levels 0 and 1): lying on the back, hands on the mat; the knees come to the chest, then the legs straighten slanting upward, slowly. */
  E.kolana = {
    title: 'Przyciąganie kolan do klatki', kind: 'supine', matX: 0.6, poster: 2.2,
    tempo: [2, 0.4, 2, 0.4], reps: 3, muscles: musclesOf('sila.kolana', 0),
    thumb: { t: 2.2, eye: v(0.0, 0.65, 3.2), look: v(0.45, 0.3, 0), fov: 27 },
    pelvis: v(0.45, 0.1172, 0), tilt: 5, arms: 'floor', hands: { along: -0.05, wide: 0.28, out: 0.1 },
    spine: [{ lumbar: 8, thoracic: -5, neck: -2.5, head: 0 }, { lumbar: 8, thoracic: -5, neck: -2.5, head: 0 }],
    legs: [{ flex: 134, knee: 122 }, { flex: 40, knee: 0 }], limits: { hip: [-20, 138] },   // the thighs come over the belly
    shots: [
      { from: 0, to: 4.8, eye: [v(-1.7, 1.15, 2.5), v(-1.4, 1.0, 2.75)], look: [v(0.4, 0.3, 0), v(0.4, 0.28, 0)], fov: 30, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'PRZYCIĄGANIE KOLAN DO KLATKI', muscles: true },
      { from: 4.8, to: 9.6, eye: [v(0.0, 0.4, 3.9), v(0.4, 0.34, 3.8)], look: [v(0.3, 0.3, 0), v(0.34, 0.28, 0)], fov: 28, focus: v(0.4, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'NOGI PROSTUJ SKOSEM W GÓRĘ' },
      { from: 9.6, to: 14.4, eye: [v(2.3, 0.6, 1.8), v(2.1, 0.5, 2.05)], look: [v(0.48, 0.3, 0), v(0.48, 0.28, 0)], fov: 33, focus: v(0.6, 0.2, 0.1), lens: 0.008, cue: 'text', text: 'WOLNO, BEZ SZARPANIA' }
    ]
  };
  /* Knees to the chest with a hip lift (sila.kolana level 1): from straight legs the knees come to the chest, then the pelvis rolls off the mat from the tailbone,
     a few centimetres, one second there, slowly down, and only when it lies again the legs straighten. ex.curl: how far the lower and the upper back round,
     and the parts of the repetition: [knees to the chest, hips up, hold, hips down, legs out, rest] in seconds, together the tempo of the level. */
  E.kolana_biodra = lvl(E.kolana, {
    title: 'Przyciąganie kolan z unoszeniem bioder', tempo: [2, 1, 3, 0.4], reps: 3, poster: 2.5, muscles: musclesOf('sila.kolana', 1),
    curl: { lumbar: 12, thoracic: 7, hip: -8, parts: [1.15, 0.85, 1, 1.5, 1.5, 0.4] },
    thumb: { t: 2.5, eye: v(0.1, 0.6, 3.2), look: v(0.6, 0.27, 0), fov: 25 },
    legs: [{ flex: 40, knee: 0 }, { flex: 134, knee: 122 }],
    shots: [
      { from: 0, to: 6.4, eye: [v(-1.7, 1.15, 2.5), v(-1.4, 1.0, 2.75)], look: [v(0.4, 0.3, 0), v(0.4, 0.28, 0)], fov: 30, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'PRZYCIĄGANIE KOLAN Z UNOSZENIEM BIODER', muscles: true },
      { from: 6.4, to: 12.8, eye: [v(-1.45, 0.34, 2.15), v(-1.25, 0.32, 2.3)], look: [v(0.38, 0.35, 0), v(0.38, 0.35, 0)], fov: 32, focus: v(0.45, 0.15, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA KILKA CENTYMETRÓW NAD PODŁOGĄ' },
      { from: 12.8, to: 19.2, eye: [v(2.3, 0.75, 2.0), v(2.1, 0.65, 2.25)], look: [v(0.45, 0.3, 0), v(0.45, 0.28, 0)], fov: 33, focus: v(0.6, 0.2, 0.1), lens: 0.008, cue: 'text', text: 'NAJPIERW ODŁÓŻ BIODRA, POTEM PROSTUJ NOGI' }
    ]
  });
  /* The gentler version (sila.kolana level 2): the knees stay bent all the way, only the feet move away and come back. */
  E.kolana_zgiete = lvl(E.kolana, {
    title: 'Przyciąganie kolan na zgiętych nogach', muscles: musclesOf('sila.kolana', 2),
    legs: [{ flex: 134, knee: 122 }, { flex: 52, knee: 64 }],
    shots: [
      { from: 0, to: 4.8, eye: [v(-1.7, 1.15, 2.5), v(-1.4, 1.0, 2.75)], look: [v(0.4, 0.26, 0), v(0.4, 0.24, 0)], fov: 28, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'PRZYCIĄGANIE KOLAN NA ZGIĘTYCH NOGACH', muscles: true },
      { from: 4.8, to: 9.6, eye: [v(0.1, 0.4, 3.8), v(0.5, 0.34, 3.7)], look: [v(0.36, 0.26, 0), v(0.4, 0.24, 0)], fov: 26, focus: v(0.4, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'KOLANA ZOSTAJĄ ZGIĘTE' },
      { from: 9.6, to: 14.4, eye: [v(2.3, 0.6, 1.8), v(2.1, 0.5, 2.05)], look: [v(0.5, 0.22, 0), v(0.5, 0.2, 0)], fov: 29, focus: v(0.6, 0.2, 0.1), lens: 0.008, cue: 'text', text: 'LĘDŹWIE DOCIŚNIĘTE DO PODŁOGI' }
    ]
  });
  /* Reaching for the ankles (sila.kostki): knees bent, shoulder blades off the floor, one hand to its heel, then the other. */
  E.kostki = {
    title: 'Sięganie do kostek', kind: 'supine', matX: 0.55, poster: 0.9, alternate: true,
    tempo: [0.75, 0.25, 0.75, 0.25], reps: 6, muscles: musclesOf('sila.kostki', 0),
    thumb: { t: 0.9, eye: v(0.2, 1.3, 2.6), look: v(0.45, 0.2, 0), fov: 27 },
    pelvis: v(0.45, 0.1172, 0), tilt: 5, arms: 'reach', hands: { along: -0.02, high: 0.1, wide: 0.27, short: 0.15, over: 0.04, beside: 0.075 },
    spine: [{ lumbar: 9, thoracic: 24, neck: 10, head: 2 }, { lumbar: [9, 9, 0], thoracic: [24, 14, 0], neck: [10, 4, 0], head: 2 }],
    legs: [{ ankle: v(0.06, 0.108, 0.12) }, {}],
    shots: [
      { from: 0, to: 4, eye: [v(-1.3, 1.5, 2.0), v(-1.1, 1.4, 2.2)], look: [v(0.5, 0.15, 0), v(0.5, 0.13, 0)], fov: 27, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'SIĘGANIE DO KOSTEK', muscles: true },
      { from: 4, to: 8, eye: [v(0.4, 2.6, 1.3), v(0.5, 2.6, 1.2)], look: [v(0.5, 0.1, 0), v(0.55, 0.1, 0)], fov: 30, focus: v(0.5, 0.2, 0), lens: 0.004, cue: 'text', text: 'RAZ W LEWO, RAZ W PRAWO' },
      { from: 8, to: 12, eye: [v(0.1, 0.4, 3.6), v(0.5, 0.34, 3.5)], look: [v(0.5, 0.22, 0), v(0.54, 0.2, 0)], fov: 25, focus: v(0.5, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'ŁOPATKI NAD PODŁOGĄ' }
    ]
  };
  /* Reaching for the opposite foot (sila.kostki level 1): the legs stand upright and still, the shoulder blades come up, the trunk turns
     and one hand goes toward the foot of the other side; down again, then the other hand. The right hand goes first, to the left foot. */
  E.kostki_gora = lvl(E.kostki, {
    title: 'Sięganie do przeciwnej stopy', matX: 0.6, tempo: [1.5, 0.5, 1.5, 0.5], reps: 4, poster: 1.75, muscles: musclesOf('sila.kostki', 1),
    thumb: { t: 1.75, eye: v(-0.3, 1.1, 3.3), look: v(0.66, 0.5, 0), fov: 27 },
    arms: 'toes', twistLate: true, hands: { lean: -0.2, bend: 0.985, before: 0.07, side: 0.0, wait: [0.12, 0.72, 0.68] },
    spine: [{ lumbar: 8, thoracic: -5, neck: 9, head: 0 }, { lumbar: 9, thoracic: [34.5, 0, 17], neck: [10, 0, 6], head: 2 }],
    legs: [{ flex: 95, knee: 14 }, { flex: 95, knee: 14 }],
    shots: [
      { from: 0, to: 8, eye: [v(-1.5, 1.35, 2.7), v(-1.2, 1.2, 2.95)], look: [v(0.6, 0.38, 0), v(0.6, 0.36, 0)], fov: 32, focus: v(0.5, 0.4, 0.1), lens: 0.007, title: 'SIĘGANIE DO PRZECIWNEJ STOPY', muscles: true },
      { from: 8, to: 12, eye: [v(0.5, 0.6, 4.0), v(0.7, 0.55, 3.95)], look: [v(0.66, 0.42, 0), v(0.68, 0.42, 0)], fov: 30, focus: v(0.5, 0.4, 0.1), lens: 0.004, cue: 'text', text: 'NOGI PIONOWO I NIERUCHOMO' },
      { from: 12, to: 16, eye: [v(3.2, 1.25, 1.15), v(3.1, 1.15, 1.35)], look: [v(0.62, 0.46, 0), v(0.62, 0.46, 0)], fov: 32, focus: v(0.7, 0.4, 0.1), lens: 0.007, cue: 'text', text: 'WAŻNY JEST SKRĘT TUŁOWIA' }
    ]
  });
  /* Bicycle crunch (sila.rowerek level 0): the elbow goes to the opposite knee, slowly; the other leg straightens high, not low over the floor. */
  E.rowerek = {
    title: 'Brzuszki rowerek', kind: 'supine', matX: 0.6, poster: 1.1, alternate: true,
    tempo: [1.0, 0.3, 1.0, 0], reps: 6, muscles: musclesOf('sila.rowerek', 0),
    thumb: { t: 1.1, eye: v(0.1, 0.9, 3.0), look: v(0.5, 0.3, 0), fov: 27 },
    pelvis: v(0.45, 0.1172, 0), tilt: 5, arms: 'head', hands: { up: 0.1, front: -0.85, crown: 0.15, back: 0, medial: 1, gap: 0.006, reach: 0.07, lift: 0.35, curl: 24 },
    spine: [{ lumbar: 9, thoracic: 22, neck: 10, head: 2 }, { lumbar: 9, thoracic: [32, 0, 17], neck: [10, 0, 6], head: 2 }],
    legs: [{ flex: 90, knee: 90 }, { in: { flex: 123, knee: 112 }, out: { flex: 46, knee: 4 } }], elbowIn: 1,
    shots: [
      { from: 0, to: 4.6, eye: [v(-1.6, 1.25, 2.4), v(-1.3, 1.1, 2.65)], look: [v(0.45, 0.3, 0), v(0.45, 0.28, 0)], fov: 30, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'BRZUSZKI ROWEREK', muscles: true },
      { from: 4.6, to: 9.2, eye: [v(0.0, 0.45, 3.9), v(0.4, 0.4, 3.8)], look: [v(0.4, 0.32, 0), v(0.44, 0.3, 0)], fov: 28, focus: v(0.4, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'NOGĘ PROSTUJ WYSOKO' },
      { from: 9.2, to: 13.8, eye: [v(2.3, 0.9, 1.7), v(2.1, 0.8, 1.95)], look: [v(0.52, 0.36, 0), v(0.52, 0.34, 0)], fov: 35, focus: v(0.8, 0.3, 0.1), lens: 0.008, cue: 'text', text: 'ŁOKIEĆ DO PRZECIWNEGO KOLANA, WOLNO' }
    ]
  };
  /* The same with two seconds held on each side (sila.rowerek level 1). One repetition is both sides: the figure goes straight from one side to the other,
     so the four numbers of the tempo are move, hold, move, hold, and the shoulder blades stay up all the time. */
  E['rowerek-t15-20-15-20'] = lvl(E.rowerek, {
    title: 'Rowerek z zatrzymaniem', tempo: [1.5, 2, 1.5, 2], reps: 2, poster: 2.5, muscles: musclesOf('sila.rowerek', 1), sweep: true,
    thumb: { t: 2.5, eye: v(0.1, 0.9, 3.0), look: v(0.5, 0.3, 0), fov: 27 },
    spine: [{ lumbar: 9, thoracic: 32, neck: 10, head: 2 }, { lumbar: 9, thoracic: [32, 0, 17], neck: [10, 0, 6], head: 2 }],
    shots: [
      { from: 0, to: 7, eye: [v(-1.6, 1.25, 2.4), v(-1.3, 1.1, 2.65)], look: [v(0.45, 0.3, 0), v(0.45, 0.28, 0)], fov: 30, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'ROWEREK Z ZATRZYMANIEM', muscles: true },
      { from: 7, to: 10.5, eye: [v(2.3, 0.9, 1.7), v(2.15, 0.83, 1.9)], look: [v(0.52, 0.36, 0), v(0.52, 0.35, 0)], fov: 35, focus: v(0.8, 0.3, 0.1), lens: 0.008, cue: 'text', text: '2 SEKUNDY, ŁOKIEĆ PRZY KOLANIE' },
      { from: 10.5, to: 14, eye: [v(0.0, 0.45, 3.9), v(0.3, 0.41, 3.82)], look: [v(0.4, 0.32, 0), v(0.43, 0.31, 0)], fov: 28, focus: v(0.4, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'ŁOPATKI W GÓRZE, NOGA WYSOKO' }
    ]
  });
  /* The version for the back (sila.rowerek level 2): the knee stays bent, the heel only touches the floor and comes back; the lower back stays pressed down. */
  E.rowerek_lekki = lvl(E.rowerek, {
    title: 'Rowerek na zgiętych kolanach', tempo: [1.4, 0.4, 1.4, 0.4], reps: 4, poster: 1.6, muscles: musclesOf('sila.rowerek', 2), heelTouch: true,
    thumb: { t: 1.6, eye: v(0.1, 0.9, 3.0), look: v(0.5, 0.25, 0), fov: 27 },
    legs: [{ flex: 90, knee: 90 }, { in: { flex: 120, knee: 104 }, out: { flex: 38.71, knee: 90 } }],
    shots: [
      { from: 0, to: 7.2, eye: [v(-1.6, 1.25, 2.4), v(-1.15, 1.02, 2.8)], look: [v(0.45, 0.26, 0), v(0.45, 0.24, 0)], fov: 28, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'ROWEREK NA ZGIĘTYCH KOLANACH', muscles: true },
      { from: 7.2, to: 14.4, eye: [v(0.0, 0.42, 3.8), v(0.65, 0.34, 3.7)], look: [v(0.42, 0.26, 0), v(0.5, 0.24, 0)], fov: 26, focus: v(0.4, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'PIĘTA TYLKO DOTYKA PODŁOGI' }
    ]
  });
  /* Lying face down, from "Y" to "W" (sila.yw): arms forward in a Y, the elbows come back to the ribs into a W and stay there two seconds;
     the hands stay over the floor all the time, the forehead stays low. */
  E.yw = {
    title: 'Z „Y” do „W”', kind: 'keyed', matX: 0.72, poster: 2.0,
    tempo: [1.1, 2, 1.1, 0.4], reps: 2, muscles: musclesOf('sila.yw', 0),
    thumb: { t: 2.0, eye: v(0.9, 1.5, 2.6), look: v(0.85, 0.1, 0), fov: 28 },
    root: { at: v(0.6, 0.0985, 0), pitch: 0 }, prone: true,
    poses: [
      { spine: { lumbar: -4, thoracic: -5, neck: 6, head: 0 }, arm: { flex: 179, out: -32, elbow: 8, palm: [0, -1, 0] }, leg: { flex: 3, knee: 0, point: 66 } },
      { spine: { lumbar: -5, thoracic: -8, neck: 9, head: 0 }, arm: { flex: 194, out: -155, elbow: 118, spin: 90 }, leg: { flex: 3, knee: 0, point: 66 } }
    ],
    shots: [
      { from: 0, to: 4.6, eye: [v(2.9, 1.3, 2.0), v(2.5, 1.1, 2.4)], look: [v(0.9, 0.12, 0), v(0.9, 0.1, 0)], fov: 26, focus: v(1.1, 0.2, 0.1), lens: 0.007, title: 'Z „Y” DO „W”', muscles: true },
      { from: 4.6, to: 9.2, eye: [v(0.9, 3.4, 0.9), v(1.0, 3.4, 0.8)], look: [v(0.9, 0.1, 0.15), v(0.95, 0.1, 0.15)], fov: 33, focus: v(0.9, 0.2, 0), lens: 0.004, cue: 'text', text: 'ŁOKCIE DO ŻEBER, RĘCE NAD PODŁOGĄ' },
      { from: 9.2, to: 13.8, eye: [v(0.6, 0.3, 3.6), v(1.0, 0.26, 3.5)], look: [v(0.85, 0.14, 0), v(0.9, 0.13, 0)], fov: 23, focus: v(0.9, 0.2, 0.1), lens: 0.004, cue: 'text', text: 'CZOŁO NISKO' }
    ]
  };
  /* The same with four seconds held in the W (sila.yw level 1). The plan gives this level no tempo of its own, so the app picks this film by the level (film3d.js). */
  E['yw-t11-40-11-04'] = lvl(E.yw, {
    title: 'Z „Y” do „W”, 4 sekundy w „W”', tempo: [1.1, 4, 1.1, 0.4], reps: 2, poster: 3.0, muscles: musclesOf('sila.yw', 1),
    thumb: { t: 3.0, eye: v(0.9, 1.5, 2.6), look: v(0.85, 0.1, 0), fov: 28 },
    shots: [
      { from: 0, to: 6.6, eye: [v(2.9, 1.3, 2.0), v(2.4, 1.05, 2.5)], look: [v(0.9, 0.12, 0), v(0.9, 0.1, 0)], fov: 26, focus: v(1.1, 0.2, 0.1), lens: 0.007, title: 'Z „Y” DO „W”', muscles: true },
      { from: 6.6, to: 13.2, eye: [v(0.9, 3.4, 0.9), v(1.05, 3.4, 0.75)], look: [v(0.9, 0.1, 0.15), v(0.97, 0.1, 0.15)], fov: 33, focus: v(0.9, 0.2, 0), lens: 0.004, cue: 'text', text: '4 SEKUNDY W „W”, RĘCE NAD PODŁOGĄ' }
    ]
  });
  /* Superman twists (sila.superman level 1): lying face down, hands at the head; the chest comes up and the trunk turns to one side, two seconds there,
     back to the middle and down; the next one to the other side. A small range. */
  E.superman = {
    title: 'Skręty supermana', kind: 'keyed', matX: 0.72, poster: 2.0, alternate: true, prone: true,
    tempo: [1.1, 2, 1.1, 0.4], reps: 2, muscles: faintly(musclesOf('sila.superman', 1), ['skosne', 'grzbiet_gora']),
    thumb: { t: 2.0, eye: v(1.9, 0.6, 2.9), look: v(0.8, 0.18, 0), fov: 25 },
    root: { at: v(0.6, 0.1002, 0), pitch: 0 }, arms: 'head', hands: { up: 0.1, front: -0.85, crown: 0.15, back: 0, medial: 1, gap: 0.006, reach: 0.07, lift: 0.2, curl: 24 },
    poses: [
      { spine: { lumbar: -3, thoracic: -4, neck: 2, head: 0 }, leg: { flex: 3, knee: 0, point: 66 } },
      { spine: { lumbar: -9, thoracic: [-17, 0, 13], neck: [-2, 0, 5], head: 0 }, leg: { flex: 3, knee: 0, point: 66 } }
    ],
    shots: [
      { from: 0, to: 4.6, eye: [v(2.9, 1.2, 2.0), v(2.5, 1.0, 2.4)], look: [v(0.9, 0.16, 0), v(0.9, 0.14, 0)], fov: 25, focus: v(1.1, 0.2, 0.1), lens: 0.007, title: 'SKRĘTY SUPERMANA', muscles: true },
      { from: 4.6, to: 9.2, eye: [v(0.6, 0.34, 3.6), v(1.0, 0.3, 3.5)], look: [v(0.85, 0.17, 0), v(0.9, 0.16, 0)], fov: 23, focus: v(0.9, 0.2, 0.1), lens: 0.004, cue: 'text', text: 'KLATKA W GÓRĘ I SKRĘT W BOK' },
      { from: 9.2, to: 13.8, eye: [v(2.6, 0.45, 0.9), v(2.5, 0.4, 1.2)], look: [v(1.0, 0.2, 0), v(1.0, 0.19, 0)], fov: 28, focus: v(1.2, 0.2, 0), lens: 0.008, cue: 'text', text: 'NA GÓRZE ZATRZYMAJ 2 SEKUNDY' }
    ]
  };
  /* Bird-dog (sila.superman level 0): on hands and knees, one arm and the opposite leg go up level with the back, which does not move; two seconds there. */
  E.birddog = {
    title: 'Bird-dog', kind: 'keyed', matX: 0.6, poster: 2.0, alternate: true,
    tempo: [1.1, 2, 1.1, 0.4], reps: 2, muscles: faintly(musclesOf('sila.superman', 0), ['skosne', 'brzuch']),
    thumb: { t: 2.0, eye: v(0.8, 0.7, 3.4), look: v(0.75, 0.38, 0), fov: 28 },
    root: { at: v(0.5, 0.5005, 0), pitch: 11.5 },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: -9, head: -4 }, arm: { wrist: v(0.99, HAND.wristY, 0.19), pole: v(-1, 0.2, 0), fwd: v(Math.cos(HAND.yaw * Math.PI / 180), 0, Math.sin(HAND.yaw * Math.PI / 180)) }, leg: { flex: 78.5, knee: 90, point: 75 } },
      { spine: { lumbar: 0, thoracic: 0, neck: -9, head: -4 }, arm: { opp: true, in: { wrist: v(1.553, 0.62, 0.19), pole: v(-1, -0.6, 0), fwd: v(1, 0.04, 0), arc: 0.03 }, out: {} }, leg: { in: { flex: -11.5, knee: 0, point: 35 }, out: { flex: 78.5, knee: 90, point: 75 } } }
    ],
    shots: [
      { from: 0, to: 4.6, eye: [v(2.9, 1.8, 2.3), v(2.5, 1.6, 2.7)], look: [v(0.7, 0.38, 0), v(0.7, 0.36, 0)], fov: 28, focus: v(0.8, 0.4, 0.1), lens: 0.007, title: 'BIRD-DOG', muscles: true },
      { from: 4.6, to: 9.2, eye: [v(0.5, 0.5, 4.0), v(0.9, 0.46, 3.9)], look: [v(0.7, 0.36, 0), v(0.74, 0.35, 0)], fov: 27, focus: v(0.7, 0.4, 0.1), lens: 0.004, cue: 'text', text: 'PRZECIWNA RĘKA I NOGA W GÓRĘ' },
      { from: 9.2, to: 13.8, eye: [v(-1.6, 0.9, 2.2), v(-1.3, 0.8, 2.45)], look: [v(0.6, 0.38, 0), v(0.6, 0.36, 0)], fov: 30, focus: v(0.4, 0.4, 0.1), lens: 0.008, cue: 'text', text: 'PLECY NIERUCHOMO, 2 SEKUNDY NA GÓRZE' }
    ]
  };
  /* Squat (sila.przysiady level 1): feet shoulder width apart, heels on the floor, the back straight; down until the thighs are level. */
  E.przysiady = {
    title: 'Przysiady', kind: 'keyed', matX: 0.72, poster: 1.45,
    tempo: [1.3, 0.3, 1.1, 0.3], reps: 3, muscles: musclesOf('sila.przysiady', 1),
    thumb: { t: 1.45, eye: v(1.4, 0.9, 4.2), look: v(0.7, 0.72, 0), fov: 27 },
    root: { at: [v(0.75, 0.958, 0), v(0.492, 0.5, 0)], pitch: [90, 58] }, standing: true, depth: 'level',
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 6, out: 7, elbow: 10 }, leg: { ankle: v(0.75, 0.108, 0.15), pole: v(1, 0, 0.1), foot: { flat: v(0.99, 0, 0.14) } } },
      { spine: { lumbar: 3, thoracic: 2, neck: -22, head: -6 }, arm: { flex: 120, out: 4, elbow: 6 }, leg: {} }
    ],
    shots: [
      { from: 0, to: 3, eye: [v(3.6, 1.5, 3.1), v(3.3, 1.35, 3.4)], look: [v(0.72, 0.86, 0), v(0.72, 0.84, 0)], fov: 28, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'PRZYSIADY', muscles: true },
      { from: 3, to: 6, eye: [v(0.5, 0.85, 5.0), v(0.9, 0.8, 4.9)], look: [v(0.72, 0.84, 0), v(0.76, 0.82, 0)], fov: 22.5, focus: v(0.7, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'PLECY PROSTE' },
      { from: 6, to: 9, eye: [v(3.4, 0.5, 2.3), v(3.2, 0.42, 2.55)], look: [v(0.75, 0.7, 0), v(0.75, 0.68, 0)], fov: 37, focus: v(0.9, 0.3, 0.1), lens: 0.008, cue: 'text', text: 'PIĘTY NA PODŁODZE' }
    ]
  };
  /* Slow squat (sila.przysiady level 2): three seconds down, two seconds held at the bottom. */
  E['przysiady-t30-20-11-05'] = lvl(E.przysiady, {
    title: 'Przysiady wolne', tempo: [3, 2, 1.1, 0.5], reps: 2, poster: 4, muscles: musclesOf('sila.przysiady', 2),
    thumb: { t: 4, eye: v(1.4, 0.9, 4.2), look: v(0.7, 0.72, 0), fov: 27 },
    shots: [
      { from: 0, to: 6.6, eye: [v(3.6, 1.5, 3.1), v(3.1, 1.25, 3.6)], look: [v(0.72, 0.86, 0), v(0.72, 0.84, 0)], fov: 28, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'PRZYSIADY WOLNE', muscles: true },
      { from: 6.6, to: 13.2, eye: [v(0.5, 0.85, 5.0), v(1.1, 0.8, 4.9)], look: [v(0.72, 0.84, 0), v(0.78, 0.82, 0)], fov: 22.5, focus: v(0.7, 0.7, 0.1), lens: 0.004, cue: 'text', text: '3 SEKUNDY W DÓŁ, NA DOLE ZATRZYMAJ 2 SEKUNDY' }
    ]
  });
  /* Squat with dumbbells held at the shoulders (sila.przysiady level 4): three seconds down, a second held at the bottom. */
  const rackArm = { flex: 27, out: 24, elbow: 140, curl: 'grip' };
  E.przysiady_hantle = lvl(E.przysiady, {
    title: 'Przysiady z hantlami', tempo: [3, 1, 1.1, 0.5], reps: 2, poster: 3.5, muscles: musclesOf('sila.przysiady', 4), holds: [{ type: 'dumbbell', hand: 'L' }, { type: 'dumbbell', hand: 'R' }], rack: true,
    thumb: { t: 3.5, eye: v(1.4, 0.9, 4.2), look: v(0.7, 0.72, 0), fov: 27 },
    poses: [
      { spine: E.przysiady.poses[0].spine, arm: rackArm, leg: E.przysiady.poses[0].leg },
      { spine: { lumbar: 3, thoracic: 2, neck: -22, head: -6 }, arm: rackArm, leg: {} }
    ],
    shots: [
      { from: 0, to: 5.6, eye: [v(3.6, 1.5, 3.1), v(3.1, 1.25, 3.6)], look: [v(0.72, 0.86, 0), v(0.72, 0.84, 0)], fov: 28, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'Z HANTLAMI', muscles: true },
      { from: 5.6, to: 11.2, eye: [v(0.5, 0.85, 5.0), v(1.1, 0.8, 4.9)], look: [v(0.72, 0.84, 0), v(0.78, 0.82, 0)], fov: 22.5, focus: v(0.7, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'HANTLE PRZY BARKACH, NA DOLE ZATRZYMAJ SEKUNDĘ' }
    ]
  });
  /* Half squat (sila.przysiady level 0): down to half the range, the back straight. */
  E.polprzysiad = lvl(E.przysiady, {
    title: 'Półprzysiady', muscles: musclesOf('sila.przysiady', 0), depth: 'half', poster: 1.45,
    root: { at: [v(0.75, 0.958, 0), v(0.615, 0.745, 0)], pitch: [90, 72] },
    poses: [
      E.przysiady.poses[0],
      { spine: { lumbar: 2, thoracic: 2, neck: -12, head: -4 }, arm: { flex: 102, out: 4, elbow: 6 }, leg: {} }
    ],
    shots: [
      { from: 0, to: 3, eye: [v(3.6, 1.5, 3.1), v(3.3, 1.35, 3.4)], look: [v(0.72, 0.86, 0), v(0.72, 0.84, 0)], fov: 28, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'PÓŁPRZYSIADY', muscles: true },
      { from: 3, to: 6, eye: [v(0.5, 0.85, 5.0), v(0.9, 0.8, 4.9)], look: [v(0.72, 0.86, 0), v(0.76, 0.84, 0)], fov: 22.5, focus: v(0.7, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'DO POŁOWY ZAKRESU' },
      { from: 6, to: 9, eye: [v(-1.9, 1.2, 3.0), v(-1.6, 1.1, 3.25)], look: [v(0.7, 0.85, 0), v(0.7, 0.83, 0)], fov: 30, focus: v(0.6, 0.9, 0.1), lens: 0.008, cue: 'text', text: 'PLECY PROSTE' }
    ]
  });
  /* Reverse lunges (sila.wykroki level 0): a step back, down until the back knee is just over the floor, and back up. All repetitions on one leg, then the other. */
  const lungeArm = { flex: 4, out: 8, elbow: 14 };
  E.wykroki = {
    title: 'Wykroki w tył', kind: 'keyed', matX: 0.42, poster: 1.45, standing: true, lunge: 'L',
    tempo: [1.3, 0.3, 1.1, 0.3], reps: 3, muscles: musclesOf('sila.wykroki', 0),
    thumb: { t: 1.45, eye: v(0.5, 0.8, 4.3), look: v(0.42, 0.66, 0), fov: 27 },
    root: { at: [v(0.75, 0.966, 0), v(0.4, 0.552, 0)], pitch: [90, 86] },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: lungeArm,
        leg: { L: { ankle: v(0.75, 0.108, 0.1), pole: v(1, 0.2, 0.04), foot: { flat: v(1, 0, 0.05) } }, R: { ball: v(0.8315, 0, 0.1), raise: 0, pole: v(1, 0, 0.02) } } },
      { spine: { lumbar: 2, thoracic: 2, neck: -6, head: 0 }, arm: lungeArm,
        leg: { L: {}, R: { ball: v(-0.075, 0, 0.1), raise: 68, arc: 0.07, pole: v(0.5, -1, 0.02) } } }
    ],
    shots: [
      { from: 0, to: 3, eye: [v(3.4, 1.4, 3.3), v(3.1, 1.25, 3.6)], look: [v(0.3, 0.8, 0), v(0.3, 0.78, 0)], fov: 30, focus: v(0.6, 0.7, 0.1), lens: 0.007, title: 'WYKROKI W TYŁ', muscles: true },
      { from: 3, to: 6, eye: [v(0.2, 0.8, 5.0), v(0.6, 0.75, 4.9)], look: [v(0.4, 0.84, 0), v(0.44, 0.82, 0)], fov: 24, focus: v(0.5, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'TUŁÓW PROSTO' },
      { from: 6, to: 9, eye: [v(-2.0, 0.6, 2.6), v(-1.75, 0.52, 2.8)], look: [v(0.35, 0.6, 0), v(0.35, 0.58, 0)], fov: 33, focus: v(0.2, 0.4, 0.1), lens: 0.008, cue: 'text', text: 'KOLANO TUŻ NAD PODŁOGĄ' }
    ]
  };
  /* The same with two seconds held at the bottom (sila.wykroki level 1). */
  E['wykroki-t12-20-12-04'] = lvl(E.wykroki, {
    title: 'Wykroki w tył, 2 sekundy na dole', tempo: [1.2, 2, 1.2, 0.4], reps: 2, poster: 2.2, muscles: musclesOf('sila.wykroki', 1),
    thumb: { t: 2.2, eye: v(0.5, 0.8, 4.3), look: v(0.42, 0.66, 0), fov: 27 },
    shots: [
      { from: 0, to: 4.8, eye: [v(3.4, 1.4, 3.3), v(3.0, 1.2, 3.7)], look: [v(0.3, 0.8, 0), v(0.3, 0.78, 0)], fov: 30, focus: v(0.6, 0.7, 0.1), lens: 0.007, title: 'WYKROKI W TYŁ', muscles: true },
      { from: 4.8, to: 9.6, eye: [v(-2.0, 0.6, 2.6), v(-1.65, 0.5, 2.85)], look: [v(0.35, 0.6, 0), v(0.35, 0.58, 0)], fov: 33, focus: v(0.2, 0.4, 0.1), lens: 0.008, cue: 'text', text: 'NA DOLE ZATRZYMAJ 2 SEKUNDY' }
    ]
  });
  /* With dumbbells in the lowered hands (sila.wykroki level 2): the trunk upright, a second held at the bottom. */
  const hangArm = { flex: 2, out: 9, elbow: 6, curl: 'grip' };
  E.wykroki_hantle = lvl(E.wykroki, {
    title: 'Wykroki w tył z hantlami', tempo: [1.5, 1, 1.2, 0.4], reps: 2, poster: 2, muscles: musclesOf('sila.wykroki', 2), holds: [{ type: 'dumbbell', hand: 'L' }, { type: 'dumbbell', hand: 'R' }],
    thumb: { t: 2, eye: v(0.5, 0.8, 4.3), look: v(0.42, 0.66, 0), fov: 27 },
    poses: [
      { spine: E.wykroki.poses[0].spine, arm: hangArm, leg: E.wykroki.poses[0].leg },
      { spine: E.wykroki.poses[1].spine, arm: hangArm, leg: E.wykroki.poses[1].leg }
    ],
    shots: [
      { from: 0, to: 4.1, eye: [v(3.4, 1.4, 3.3), v(3.0, 1.2, 3.7)], look: [v(0.3, 0.8, 0), v(0.3, 0.78, 0)], fov: 30, focus: v(0.6, 0.7, 0.1), lens: 0.007, title: 'WYKROKI Z HANTLAMI', muscles: true },
      { from: 4.1, to: 8.2, eye: [v(0.2, 0.8, 5.0), v(0.7, 0.75, 4.9)], look: [v(0.4, 0.84, 0), v(0.45, 0.82, 0)], fov: 24, focus: v(0.5, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'HANTLE W OPUSZCZONYCH RĘKACH, TUŁÓW PROSTO' },
      { from: 8.2, to: 12.3, eye: [v(-2.0, 0.6, 2.6), v(-1.7, 0.5, 2.85)], look: [v(0.35, 0.6, 0), v(0.35, 0.58, 0)], fov: 33, focus: v(0.2, 0.4, 0.1), lens: 0.008, cue: 'text', text: 'NA DOLE ZATRZYMAJ SEKUNDĘ' }
    ]
  });
  /* Bulgarian split squat (sila.bulgarski level 0): the back foot lies on a chair, down on the front leg until the back knee comes near the floor;
     the back straight, the trunk leaning a little, the front heel on the floor. */
  const CHAIR = (x, top) => [
    { c: v(x, top - 0.02, 0), h: v(0.215, 0.02, 0.215), r: 0.012 }, { c: v(x - 0.2, top + 0.235, 0), h: v(0.015, 0.215, 0.2), r: 0.012 },
    { c: v(x - 0.19, (top - 0.04) / 2, 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(x - 0.19, (top - 0.04) / 2, -0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 },
    { c: v(x + 0.19, (top - 0.04) / 2, 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(x + 0.19, (top - 0.04) / 2, -0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }
  ];
  const splitLeg = { L: { ankle: v(0.75, 0.108, 0.1), pole: v(1, 0.2, 0.04), foot: { flat: v(1, 0, 0.05) } }, R: { ankle: v(-0.105, 0.486, 0.1), pole: v(0.4, -1, 0.02), foot: { set: { e1: v(-0.809, -0.588, 0), n: v(-0.588, 0.809, 0), toe: v(-1, 0, 0) } } } };   /* the back foot lies on its instep */
  E.bulgarski = {
    title: 'Przysiad bułgarski bez obciążenia', kind: 'keyed', matX: 1.0, poster: 2.2, standing: true, split: 'L', boxes: CHAIR(-0.34, 0.45), seat: 0.45,
    tempo: [2, 0.4, 1.2, 0.5], reps: 2, muscles: musclesLeg('sila.bulgarski', 0, 'L'),
    thumb: { t: 2.2, eye: v(0.4, 0.8, 4.4), look: v(0.35, 0.62, 0), fov: 27 },
    root: { at: [v(0.47, 0.9, 0), v(0.43, 0.514, 0)], pitch: [84, 71.5] },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -6, head: 0 }, arm: lungeArm, leg: splitLeg },
      { spine: { lumbar: 2, thoracic: 2, neck: -16, head: -2 }, arm: { flex: 14, out: 8, elbow: 14 }, leg: { L: {}, R: {} } }
    ],
    shots: [
      { from: 0, to: 4.1, eye: [v(3.5, 1.4, 3.5), v(3.1, 1.2, 3.9)], look: [v(0.25, 0.78, 0), v(0.25, 0.76, 0)], fov: 30, focus: v(0.6, 0.7, 0.1), lens: 0.007, title: 'PRZYSIAD BUŁGARSKI', muscles: true },
      { from: 4.1, to: 8.2, eye: [v(0.1, 0.8, 5.2), v(0.6, 0.75, 5.1)], look: [v(0.33, 0.82, 0), v(0.38, 0.8, 0)], fov: 24, focus: v(0.5, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'TYLNA STOPA NA KRZEŚLE, PLECY PROSTE' },
      { from: 8.2, to: 12.3, eye: [v(3.0, 0.5, 2.3), v(2.8, 0.42, 2.55)], look: [v(0.5, 0.5, 0), v(0.5, 0.48, 0)], fov: 34, focus: v(0.8, 0.3, 0.1), lens: 0.008, cue: 'text', text: 'PIĘTA PRZEDNIEJ NOGI NA PODŁODZE' }
    ]
  };
  /* With dumbbells in the lowered hands (sila.bulgarski level 1): three seconds down, a second held at the bottom. */
  E.bulgarski_hantle = lvl(E.bulgarski, {
    title: 'Przysiad bułgarski z hantlami', tempo: [3, 1, 1.2, 0.5], reps: 2, poster: 3.5, muscles: musclesLeg('sila.bulgarski', 1, 'L'), holds: [{ type: 'dumbbell', hand: 'L' }, { type: 'dumbbell', hand: 'R' }],
    thumb: { t: 3.5, eye: v(0.4, 0.8, 4.4), look: v(0.35, 0.62, 0), fov: 27 },
    poses: [
      { spine: E.bulgarski.poses[0].spine, arm: hangArm, leg: splitLeg },
      { spine: E.bulgarski.poses[1].spine, arm: { flex: 14, out: 9, elbow: 6, curl: 'grip' }, leg: { L: {}, R: {} } }
    ],
    shots: [
      { from: 0, to: 5.7, eye: [v(3.5, 1.4, 3.5), v(3.0, 1.15, 4.0)], look: [v(0.25, 0.78, 0), v(0.25, 0.76, 0)], fov: 30, focus: v(0.6, 0.7, 0.1), lens: 0.007, title: 'BUŁGARSKI Z HANTLAMI', muscles: true },
      { from: 5.7, to: 11.4, eye: [v(0.1, 0.8, 5.2), v(0.8, 0.75, 5.1)], look: [v(0.33, 0.82, 0), v(0.4, 0.8, 0)], fov: 24, focus: v(0.5, 0.7, 0.1), lens: 0.004, cue: 'text', text: '3 SEKUNDY W DÓŁ, NA DOLE ZATRZYMAJ SEKUNDĘ' }
    ]
  });
  /* The slow one (sila.bulgarski level 2): four seconds down, two seconds held at the bottom. */
  E['bulgarski_hantle-t40-20-12-05'] = lvl(E.bulgarski_hantle, {
    title: 'Przysiad bułgarski wolny', tempo: [4, 2, 1.2, 0.5], reps: 2, poster: 5, muscles: musclesLeg('sila.bulgarski', 2, 'L'),
    thumb: { t: 5, eye: v(0.4, 0.8, 4.4), look: v(0.35, 0.62, 0), fov: 27 },
    shots: [
      { from: 0, to: 7.7, eye: [v(3.5, 1.4, 3.5), v(2.9, 1.1, 4.1)], look: [v(0.25, 0.78, 0), v(0.25, 0.76, 0)], fov: 30, focus: v(0.6, 0.7, 0.1), lens: 0.007, title: 'BUŁGARSKI WOLNY', muscles: true },
      { from: 7.7, to: 15.4, eye: [v(0.1, 0.8, 5.2), v(0.9, 0.75, 5.1)], look: [v(0.33, 0.82, 0), v(0.42, 0.8, 0)], fov: 24, focus: v(0.5, 0.7, 0.1), lens: 0.004, cue: 'text', text: '4 SEKUNDY W DÓŁ, NA DOLE ZATRZYMAJ 2 SEKUNDY' }
    ]
  });
  /* One-leg deadlift with a support (sila.rdl level 0): no weight, one hand on the back of a chair. The bend is in the hip only,
     the free leg goes back as the continuation of the back, the back stays straight as a board. */
  const CHAIR_SIDE = (x, zb, top) => [   /* a chair standing beside the figure, its back (the nearest part, at z = zb) along the figure's way */
    { c: v(x, top - 0.02, zb - 0.2), h: v(0.215, 0.02, 0.215), r: 0.012 }, { c: v(x, top + 0.235, zb), h: v(0.2, 0.215, 0.015), r: 0.012 },
    { c: v(x - 0.19, (top - 0.04) / 2, zb - 0.01), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(x + 0.19, (top - 0.04) / 2, zb - 0.01), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 },
    { c: v(x - 0.19, (top - 0.04) / 2, zb - 0.39), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(x + 0.19, (top - 0.04) / 2, zb - 0.39), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }
  ];
  const hingeLeg = [{ L: { ankle: v(0.75, 0.108, 0.1), pole: v(1, 0.1, 0.03), foot: { flat: v(1, 0, 0.04) } }, R: { flex: 16, knee: 36, point: -18 } }, { L: {}, R: { flex: -2, knee: 4, point: 28 } }];
  E.rdl = {
    title: 'Martwy ciąg na jednej nodze z podporą', kind: 'keyed', matX: 0.72, poster: 2.2, standing: true, hinge: 'L', boxes: CHAIR_SIDE(0.95, -0.4, 0.48), rail: 0.93,
    tempo: [2, 0.5, 1.5, 0.5], reps: 2, muscles: musclesLeg('sila.rdl', 0, 'L'),
    thumb: { t: 2.2, eye: v(0.7, 0.9, 4.6), look: v(0.6, 0.8, 0), fov: 27 },
    root: { at: [v(0.752, 0.955, 0), v(0.69, 0.945, 0)], pitch: [90, 20] },
    poses: [
      { spine: { lumbar: 1, thoracic: 1, neck: -3, head: 0 }, arm: { L: { flex: 3, out: 7, elbow: 10 }, R: { wrist: v(0.9, 0.972, 0.385), pole: v(-0.4, 0.3, 1), fwd: v(1, 0, 0.1), palm: v(0, -1, 0) } }, leg: hingeLeg[0] },
      { spine: { lumbar: 1, thoracic: 1, neck: -14, head: -6 }, arm: { L: { flex: 70, out: 5, elbow: 8 }, R: {} }, leg: hingeLeg[1] }
    ],
    shots: [
      { from: 0, to: 4.5, eye: [v(-2.5, 1.4, 3.6), v(-2.1, 1.25, 3.9)], look: [v(0.55, 0.85, 0), v(0.55, 0.83, 0)], fov: 31, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'MARTWY CIĄG NA JEDNEJ NODZE', muscles: true },
      { from: 4.5, to: 9, eye: [v(0.3, 0.9, 5.4), v(0.8, 0.85, 5.3)], look: [v(0.55, 0.85, 0), v(0.6, 0.83, 0)], fov: 25, focus: v(0.6, 0.8, 0.1), lens: 0.004, cue: 'text', text: 'PLECY PROSTE, NOGA W TYŁ' }
    ]
  };
  /* With one dumbbell in the hand opposite the standing leg (sila.rdl level 1): three seconds down, the weight hangs under the shoulder. */
  const hangA = { flex: 2, out: 9, elbow: 6, curl: 'grip' }, hangB = { flex: 70, out: 6, elbow: 6, curl: 'grip' };
  E.rdl_hantla = lvl(E.rdl, {
    title: 'Martwy ciąg na jednej nodze z hantlą', tempo: [3, 0.5, 1.5, 0.5], reps: 2, poster: 3.2, muscles: musclesLeg('sila.rdl', 1, 'L'), boxes: null, rail: null, holds: [{ type: 'dumbbell', hand: 'R' }],
    thumb: { t: 3.2, eye: v(0.7, 0.9, 4.6), look: v(0.6, 0.8, 0), fov: 27 },
    poses: [
      { spine: E.rdl.poses[0].spine, arm: { L: { flex: 3, out: 7, elbow: 10 }, R: hangA }, leg: hingeLeg[0] },
      { spine: E.rdl.poses[1].spine, arm: { L: { flex: 70, out: 5, elbow: 8 }, R: hangB }, leg: hingeLeg[1] }
    ],
    shots: [
      { from: 0, to: 5.5, eye: [v(-2.5, 1.4, 3.6), v(-2.0, 1.2, 4.0)], look: [v(0.55, 0.85, 0), v(0.55, 0.83, 0)], fov: 31, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'MARTWY CIĄG Z HANTLĄ', muscles: true },
      { from: 5.5, to: 11, eye: [v(2.2, 0.9, 5.0), v(2.8, 0.85, 4.7)], look: [v(0.55, 0.85, 0), v(0.6, 0.83, 0)], fov: 25, focus: v(0.6, 0.8, 0.1), lens: 0.004, cue: 'text', text: 'HANTLA PO PRZECIWNEJ STRONIE NIŻ NOGA' }
    ]
  });
  /* With a dumbbell in each hand and a second held at the bottom (sila.rdl level 2). */
  E.rdl_hantle = lvl(E.rdl_hantla, {
    title: 'Martwy ciąg na jednej nodze z dwiema hantlami', tempo: [3, 1, 1.5, 0.5], reps: 2, poster: 3.4, muscles: musclesLeg('sila.rdl', 2, 'L'), holds: [{ type: 'dumbbell', hand: 'L' }, { type: 'dumbbell', hand: 'R' }],
    thumb: { t: 3.4, eye: v(0.7, 0.9, 4.6), look: v(0.6, 0.8, 0), fov: 27 },
    poses: [
      { spine: E.rdl.poses[0].spine, arm: hangA, leg: hingeLeg[0] },
      { spine: E.rdl.poses[1].spine, arm: hangB, leg: hingeLeg[1] }
    ],
    shots: [
      { from: 0, to: 6, eye: [v(-2.5, 1.4, 3.6), v(-2.0, 1.2, 4.0)], look: [v(0.55, 0.85, 0), v(0.55, 0.83, 0)], fov: 31, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'Z DWIEMA HANTLAMI', muscles: true },
      { from: 6, to: 12, eye: [v(0.3, 0.9, 5.4), v(1.0, 0.85, 5.3)], look: [v(0.55, 0.85, 0), v(0.62, 0.83, 0)], fov: 25, focus: v(0.6, 0.8, 0.1), lens: 0.004, cue: 'text', text: 'NA DOLE ZATRZYMAJ SEKUNDĘ, PLECY PROSTE' }
    ]
  });
  /* Dumbbell press overhead (sila.pike level 3): standing, dumbbells at the shoulders, up to straight arms, three seconds down. */
  const standLeg = { ankle: v(0.75, 0.108, 0.13), pole: v(1, 0, 0.06), foot: { flat: v(1, 0, 0.1) } }, standSpine = { lumbar: 1, thoracic: 2, neck: -3, head: 0 };
  E.wyciskanie = {
    title: 'Wyciskanie hantli nad głowę', kind: 'keyed', matX: 0.72, poster: 1.7, standing: true, press: true, girdle: [0.005, 0.045], rise: true, holds: [{ type: 'dumbbell', hand: 'L' }, { type: 'dumbbell', hand: 'R' }],
    tempo: [1.2, 1, 3, 0.4], reps: 2, muscles: unlit(musclesOf('sila.pike', 3)),
    thumb: { t: 1.7, eye: v(4.6, 1.2, 1.2), look: v(0.75, 1.1, 0), fov: 34 },
    root: { at: v(0.75, 0.966, 0), pitch: 90 },
    poses: [
      { spine: standSpine, arm: { flex: 186, out: -128, elbow: 118, spin: 90, palm: v(1, 0, 0), curl: 'grip' }, leg: standLeg },
      { spine: standSpine, arm: { flex: 180, out: -10, elbow: 6, spin: 90, palm: v(1, 0, 0), curl: 'grip' }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5.6, eye: [v(4.3, 1.5, 2.6), v(4.0, 1.4, 3.0)], look: [v(0.75, 1.12, 0.97), v(0.75, 1.1, 0.97)], fov: 38.5, focus: v(0.8, 1.3, 0.1), lens: 0.007, title: 'WYCISKANIE HANTLI', muscles: true },
      { from: 5.6, to: 11.2, eye: [v(4.9, 1.3, -0.5), v(4.9, 1.25, 0.5)], look: [v(0.75, 1.27, 0), v(0.75, 1.24, 0)], fov: 31, focus: v(0.8, 1.4, 0), lens: 0.005, cue: 'text', text: 'DO PROSTYCH RĄK, 3 SEKUNDY W DÓŁ' }
    ]
  };
  /* Curls with dumbbells (sila.biceps level 2): elbows at the trunk, up at a normal pace, a second of tension at the top, three seconds down. */
  E.biceps_hantle = {
    title: 'Uginanie rąk z hantlami', kind: 'keyed', matX: 0.72, poster: 1.7, standing: true, curl: true, holds: [{ type: 'dumbbell', hand: 'L' }, { type: 'dumbbell', hand: 'R' }],
    tempo: [1.2, 1, 3, 0.4], reps: 2, muscles: unlit(musclesOf('sila.biceps', 2)),
    thumb: { t: 1.7, eye: v(3.6, 1.1, 3.0), look: v(0.8, 1.0, 0), fov: 28 },
    root: { at: v(0.75, 0.966, 0), pitch: 90 },
    poses: [
      { spine: standSpine, arm: { flex: 2, out: 9, elbow: 8, curl: 'grip', supine: 0 }, leg: standLeg },
      { spine: standSpine, arm: { flex: 6, out: 9, elbow: 138, curl: 'grip', supine: 1 }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5.6, eye: [v(3.4, 1.3, 2.6), v(3.1, 1.25, 2.95)], look: [v(0.75, 1.0, 0.8), v(0.75, 0.99, 0.8)], fov: 30, focus: v(0.8, 1.1, 0.1), lens: 0.007, title: 'Z HANTLAMI', muscles: true },
      { from: 5.6, to: 11.2, eye: [v(0.6, 1.1, 4.6), v(1.2, 1.05, 4.5)], look: [v(0.8, 1.12, 0), v(0.84, 1.1, 0)], fov: 24, focus: v(0.8, 1.1, 0.1), lens: 0.004, cue: 'text', text: 'ŁOKCIE PRZY TUŁOWIU, 3 SEKUNDY W DÓŁ' }
    ]
  };
  /* Band pull-apart (sila.guma level 0): the band held shoulder width apart on straight arms in front; open it to the sides until it touches the chest. */
  E.guma = {
    title: 'Rozciąganie taśmy przed klatką', kind: 'keyed', matX: 0.72, poster: 1.45, standing: true, apart: true,
    tempo: [1.3, 0.3, 1.1, 0.3], reps: 3, muscles: musclesOf('sila.guma', 0),
    thumb: { t: 1.45, eye: v(4.4, 1.3, 1.6), look: v(0.8, 1.15, 0), fov: 28 },
    root: { at: v(0.75, 0.966, 0), pitch: 90 },
    poses: [
      { spine: standSpine, arm: { flex: 88, yaw: 0, elbow: 4, palm: v(0, -1, 0), curl: 'grip' }, leg: standLeg },
      { spine: standSpine, arm: { flex: 84, yaw: 86.5, elbow: 4, palm: v(0, -1, 0), curl: 'grip' }, leg: {} }
    ],
    band: { rest: 0.31, ends: true, run: [{ hand: 'L', from: 'thumb', face: () => [0.9, 0.43, 0] }, { hand: 'R', from: 'thumb' }] }, fists: true,
    shots: [
      { from: 0, to: 3, eye: [v(4.2, 1.6, 2.4), v(3.9, 1.5, 2.8)], look: [v(0.75, 1.02, 0.9), v(0.75, 1.0, 0.9)], fov: 33, focus: v(0.9, 1.3, 0.1), lens: 0.007, title: 'ROZCIĄGANIE TAŚMY' },
      { from: 3, to: 6, eye: [v(2.6, 4.3, 0.25), v(2.6, 4.3, -0.25)], look: [v(0.95, 1.2, 0), v(0.95, 1.2, 0)], fov: 30, focus: v(0.9, 1.4, 0), lens: 0.004, cue: 'text', text: 'RĘCE PROSTE, TAŚMA DO KLATKI' },
      { from: 6, to: 9, eye: [v(-0.15, 3.95, 1.6), v(0.05, 3.9, 2.0)], look: [v(0.8, 1.15, 0), v(0.8, 1.15, 0)], fov: 29, focus: v(0.7, 1.4, 0.1), lens: 0.005, cue: 'text', text: 'ŚCIĄGNIJ ŁOPATKI', muscles: true }
    ]
  };
  /* The same with two seconds held at the chest (sila.guma level 1). */
  E['guma-t11-20-11-04'] = lvl(E.guma, {
    title: 'Rozciąganie taśmy, 2 sekundy zatrzymania', tempo: [1.1, 2, 1.1, 0.4], reps: 2, poster: 2, muscles: musclesOf('sila.guma', 1),
    thumb: { t: 2, eye: v(4.4, 1.3, 1.6), look: v(0.8, 1.15, 0), fov: 28 },
    shots: [
      { from: 0, to: 4.6, eye: [v(4.2, 1.6, 2.4), v(3.8, 1.45, 2.9)], look: [v(0.75, 1.02, 0.9), v(0.75, 1.0, 0.9)], fov: 33, focus: v(0.9, 1.3, 0.1), lens: 0.007, title: 'ROZCIĄGANIE TAŚMY' },
      { from: 4.6, to: 9.2, eye: [v(-0.15, 3.95, 1.6), v(0.05, 3.9, 2.0)], look: [v(0.8, 0.94, 0), v(0.8, 0.94, 0)], fov: 32, focus: v(0.7, 1.4, 0.1), lens: 0.005, cue: 'text', text: 'PRZY KLATCE ZATRZYMAJ 2 SEKUNDY', muscles: true }
    ]
  });
  /* Band pulldown from overhead (sila.sciaganie levels 0 and 1): the band over the head, the grip a little wider than the shoulders;
     elbows down and out until the band touches the top of the chest, slowly back. */
  E.sciaganie = {
    title: 'Ściąganie taśmy znad głowy', kind: 'keyed', matX: 0.72, poster: 1.3, standing: true, pulldown: true, girdle: [0.045, -0.025], rise: true, via: { spin: 21 },
    tempo: [1.1, 0.4, 2, 0.4], reps: 2, muscles: unlit(musclesOf('sila.sciaganie', 1)),
    thumb: { t: 1.3, eye: v(4.6, 1.2, 1.2), look: v(0.75, 1.1, 0), fov: 30 },
    root: { at: v(0.75, 0.966, 0), pitch: 90 },
    poses: [
      { spine: standSpine, arm: { flex: 176, out: -16, elbow: 6, spin: 90, palm: v(1, 0, 0), curl: 'grip' }, leg: standLeg },
      { spine: standSpine, arm: { flex: 193, out: -159.4, elbow: 120.9, spin: 104.5, palm: v(1, 0, 0), curl: 'grip' }, leg: {} }
    ],
    band: { rest: 0.59, ends: true, run: [{ hand: 'L', from: 'thumb', flip: true, face: () => [0.93, 0.37, 0] }, { hand: 'R', from: 'thumb', flip: true }], strip: { rest: 0.55, run: [{ hand: 'L', from: 'thumb', flip: true, at: 0.4, face: () => [1, 0, 0] }, { hand: 'R', from: 'thumb', flip: true, at: 0.4 }] } }, fists: true,
    shots: [
      { from: 0, to: 3.9, eye: [v(4.3, 1.5, 2.6), v(4.0, 1.4, 3.0)], look: [v(0.75, 1.08, 0.9), v(0.75, 1.06, 0.9)], fov: 35, focus: v(0.8, 1.3, 0.1), lens: 0.007, title: 'ŚCIĄGANIE TAŚMY' },
      { from: 3.9, to: 7.8, eye: [v(-2.9, 1.6, 2.0), v(-2.7, 1.55, 2.3)], look: [v(0.75, 1.3, 0), v(0.75, 1.28, 0)], fov: 30, focus: v(0.7, 1.3, 0.1), lens: 0.007, cue: 'text', text: 'ŁOKCIE W DÓŁ I NA BOKI', muscles: true },
      { from: 7.8, to: 11.7, eye: [v(4.9, 1.3, -0.4), v(4.9, 1.25, 0.4)], look: [v(0.75, 1.3, 0), v(0.75, 1.28, 0)], fov: 27, focus: v(0.8, 1.4, 0), lens: 0.005, cue: 'text', text: 'TAŚMA DO GÓRY KLATKI, WRACAJ WOLNO' }
    ]
  };
  /* The same with two seconds held at the chest (sila.sciaganie level 2). */
  E['sciaganie-t11-20-11-04'] = lvl(E.sciaganie, {
    title: 'Ściąganie taśmy, 2 sekundy na dole', tempo: [1.1, 2, 1.1, 0.4], reps: 2, poster: 2, muscles: unlit(musclesOf('sila.sciaganie', 2)),
    thumb: { t: 2, eye: v(4.6, 1.2, 1.2), look: v(0.75, 1.1, 0), fov: 30 },
    shots: [
      { from: 0, to: 4.6, eye: [v(4.3, 1.5, 2.6), v(3.9, 1.35, 3.1)], look: [v(0.75, 1.08, 0.9), v(0.75, 1.06, 0.9)], fov: 35, focus: v(0.8, 1.3, 0.1), lens: 0.007, title: 'ŚCIĄGANIE TAŚMY' },
      { from: 4.6, to: 9.2, eye: [v(-2.9, 1.6, 2.0), v(-2.6, 1.55, 2.4)], look: [v(0.75, 1.3, 0), v(0.75, 1.28, 0)], fov: 30, focus: v(0.7, 1.3, 0.1), lens: 0.007, cue: 'text', text: 'NA DOLE ZATRZYMAJ 2 SEKUNDY', muscles: true }
    ]
  });
  /* a band the figure stands on: from one hand down under both feet and up to the other hand */
  /* rowing: the loop lies under both feet and each fist holds one end of it, so two strands run up to every hand, the one at the thumb in front of the other */
  const twoStrands = (rest, lo, hi) => ({ rest: rest, cycle: true, run: [{ hand: 'L', from: 'thumb', through: true }, { foot: 'L', along: lo }, { foot: 'R', along: lo }, { hand: 'R', from: 'little', through: true }, { foot: 'R', along: hi }, { foot: 'L', along: hi }] });
  const underFeet = { rest: 1.58, run: [{ hand: 'L', from: 'little' }, { foot: 'L', along: 0.052 }, { foot: 'R', along: 0.052 }, { hand: 'R', from: 'little' }] };
  /* Curls with a band (sila.biceps levels 0 and 1): standing on the middle of the band, its ends in the hands, elbows at the trunk, slowly back. */
  E.biceps = lvl(E.biceps_hantle, {
    title: 'Uginanie rąk z taśmą', 
    poses: E.biceps_hantle.poses.map(q => Object.assign({}, q, { arm: Object.assign({}, q.arm, { supine: 0 }) })),   /* the band is held with the palms facing each other */
    tempo: [1.1, 0.4, 2, 0.4], reps: 2, poster: 1.3, muscles: unlit(musclesOf('sila.biceps', 0)), holds: null, band: { rest: 1.9, cycle: true, run: [{ hand: 'L', from: 'little', through: true, guide: J => mul(J.frames.pelvis.lt, 0.12) }, underFeet.run[1], { foot: 'R', along: 0.052, guide: J => mul(J.frames.pelvis.lt, -0.12) }, { hand: 'R', from: 'thumb', through: true }], strip: underFeet }, fists: true, stoodOn: true,
    thumb: { t: 1.3, eye: v(3.6, 1.1, 3.0), look: v(0.8, 1.0, 0), fov: 28 },
    shots: [
      { from: 0, to: 3.9, eye: [v(3.4, 1.3, 2.6), v(3.1, 1.25, 2.95)], look: [v(0.75, 1.0, 0.8), v(0.75, 0.99, 0.8)], fov: 30, focus: v(0.8, 1.1, 0.1), lens: 0.007, title: 'UGINANIE RĄK Z TAŚMĄ', muscles: true },
      { from: 3.9, to: 7.8, eye: [v(0.6, 1.1, 4.6), v(1.1, 1.05, 4.5)], look: [v(0.8, 0.86, 0), v(0.84, 0.85, 0)], fov: 26, focus: v(0.8, 1.1, 0.1), lens: 0.004, cue: 'text', text: 'ŁOKCIE PRZY TUŁOWIU, WRACAJ WOLNO' }
    ]
  });
  /* Squat with a band (sila.przysiady level 3): standing on the band, the other end of the loop in the hands at the shoulders, elbows down. */
  const bandRack = { flex: -2, out: 27, elbow: 134, curl: 82 }, bandRackLow = { flex: 18, out: 27, elbow: 141, curl: 82 };   /* the fists in front of the shoulders, the band between them across the top of the chest */
  E.przysiady_guma = lvl(E.przysiady_hantle, {
    title: 'Przysiady z gumą', tempo: [1.3, 0.3, 1.1, 0.3], reps: 3, poster: 1.45, muscles: musclesOf('sila.przysiady', 3), holds: null, rack: false, band: Object.assign({}, underFeet, { rest: 2.08, joined: true, strip: underFeet }), fists: true, blackBand: true, stoodOn: true,
    thumb: { t: 1.45, eye: v(1.4, 0.9, 4.2), look: v(0.7, 0.72, 0), fov: 27 },
    poses: [
      { spine: E.przysiady.poses[0].spine, arm: bandRack, leg: E.przysiady.poses[0].leg },
      { spine: { lumbar: 3, thoracic: 2, neck: -22, head: -6 }, arm: bandRackLow, leg: {} }
    ],
    shots: [
      { from: 0, to: 3, eye: [v(3.6, 1.5, 3.1), v(3.3, 1.35, 3.4)], look: [v(0.72, 0.86, 0), v(0.72, 0.84, 0)], fov: 28, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'Z GUMĄ', muscles: true },
      { from: 3, to: 6, eye: [v(0.5, 0.85, 5.0), v(0.9, 0.8, 4.9)], look: [v(0.72, 0.84, 0), v(0.76, 0.82, 0)], fov: 22.5, focus: v(0.7, 0.7, 0.1), lens: 0.004, cue: 'text', text: 'STOPY NA GUMIE, DŁONIE PRZY BARKACH' },
      { from: 6, to: 9, eye: [v(4.6, 1.0, 0.6), v(4.6, 0.95, -0.2)], look: [v(0.75, 0.8, 0), v(0.75, 0.78, 0)], fov: 27, focus: v(0.9, 0.8, 0), lens: 0.005, cue: 'text', text: 'ŁOKCIE W DÓŁ, GUMA NIE LEŻY NA SZYI' }
    ]
  });
  /* Bent-over row with a band (sila.wioslo2 level 1): standing on the middle of the band, hips back, back straight, trunk leaning; elbows pull to the hips. */
  const bentSpine = { lumbar: 1, thoracic: 1, neck: -22, head: -8 };
  E.wioslo2 = {
    title: 'Wiosłowanie taśmą w opadzie', kind: 'keyed', matX: 0.72, poster: 1.45, standing: true, bentRow: true, band: Object.assign(twoStrands(2.08, 0.05, 0.093), { strip: underFeet }), fists: true, blackBand: true, stoodOn: true,
    tempo: [1.3, 0.3, 1.1, 0.3], reps: 3, muscles: unlit(musclesOf('sila.wioslo2', 1)),
    thumb: { t: 1.45, eye: v(1.2, 0.9, 4.2), look: v(0.85, 0.75, 0), fov: 27 },
    root: { at: v(0.62, 0.9, 0), pitch: 42 },
    poses: [
      { spine: bentSpine, arm: { flex: 48, out: 4, elbow: 6, curl: 'grip' }, leg: standLeg },
      { spine: bentSpine, arm: { flex: -22, out: 10, elbow: 104, curl: 'grip' }, leg: {} }
    ],
    shots: [
      { from: 0, to: 3, eye: [v(3.7, 1.4, 3.1), v(3.4, 1.3, 3.4)], look: [v(0.8, 0.75, 0.6), v(0.8, 0.73, 0.6)], fov: 30, focus: v(0.9, 0.8, 0.1), lens: 0.007, title: 'WIOSŁOWANIE W OPADZIE' },
      { from: 3, to: 6, eye: [v(0.6, 0.85, 5.0), v(1.0, 0.8, 4.9)], look: [v(0.85, 0.78, 0), v(0.88, 0.76, 0)], fov: 23, focus: v(0.8, 0.8, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA W TYŁ, PLECY PROSTE' },
      { from: 6, to: 9, eye: [v(-2.2, 1.5, 2.4), v(-2.0, 1.4, 2.7)], look: [v(0.8, 0.85, 0), v(0.8, 0.83, 0)], fov: 30, focus: v(0.6, 0.9, 0.1), lens: 0.007, cue: 'text', text: 'ŁOKCIE CIĄGNIJ DO BIODER', muscles: true }
    ]
  };
  /* The same with two seconds held at the top (sila.wioslo2 level 2). */
  E['wioslo2-t11-20-11-04'] = lvl(E.wioslo2, {
    title: 'Wiosłowanie w opadzie, 2 sekundy na górze', tempo: [1.1, 2, 1.1, 0.4], reps: 2, poster: 2, muscles: unlit(musclesOf('sila.wioslo2', 2)),
    thumb: { t: 2, eye: v(1.2, 0.9, 4.2), look: v(0.85, 0.75, 0), fov: 27 },
    shots: [
      { from: 0, to: 4.6, eye: [v(3.7, 1.4, 3.1), v(3.3, 1.25, 3.5)], look: [v(0.8, 0.75, 0.6), v(0.8, 0.73, 0.6)], fov: 30, focus: v(0.9, 0.8, 0.1), lens: 0.007, title: 'WIOSŁOWANIE W OPADZIE' },
      { from: 4.6, to: 9.2, eye: [v(-2.2, 1.5, 2.4), v(-1.9, 1.4, 2.8)], look: [v(0.8, 0.85, 0), v(0.8, 0.83, 0)], fov: 30, focus: v(0.6, 0.9, 0.1), lens: 0.007, cue: 'text', text: 'NA GÓRZE ZATRZYMAJ 2 SEKUNDY', muscles: true }
    ]
  });
  /* Seated row with a band (sila.wioslo levels 0 and 1): sitting with the legs out and the knees a little bent, the band round the middle of the feet,
     its ends in the hands; elbows travel back along the trunk, which stays straight and leans back a little. */
  const seatFoot = { set: { e1: v(0.2588, 0.9659, 0), n: v(0.9659, -0.2588, 0), toe: v(0.2588, 0.9659, 0) } };
  E.wioslo = {
    title: 'Wiosłowanie gumą siedząc', kind: 'keyed', matX: 0.85, poster: 1.45, seatedRow: true,
    tempo: [1.3, 0.3, 1.1, 0.3], reps: 3, muscles: unlit(musclesOf('sila.wioslo', 1)),
    thumb: { t: 1.45, eye: v(0.9, 0.7, 3.6), look: v(0.85, 0.42, 0), fov: 27 },
    root: { at: v(0.45, 0.127, 0), pitch: 98 },
    poses: [
      { spine: { lumbar: 1, thoracic: 1, neck: -4, head: 0 }, arm: { flex: 62, out: 4, elbow: 8, curl: 'grip' }, leg: { ankle: v(1.262, 0.098, 0.1), pole: v(0, 1, 0.05), foot: seatFoot } },
      { spine: { lumbar: 1, thoracic: 1, neck: -4, head: 0 }, arm: { flex: -24, out: 10, elbow: 100, curl: 'grip' }, leg: {} }
    ],
    band: Object.assign(twoStrands(2.08, 0.02, 0.063), { strip: { rest: 1.25, run: [{ hand: 'L', from: 'little' }, { foot: 'L', along: 0.035 }, { foot: 'R', along: 0.035 }, { hand: 'R', from: 'little' }] } }), fists: true,
    shots: [
      { from: 0, to: 3, eye: [v(3.3, 1.2, 2.6), v(3.0, 1.05, 2.9)], look: [v(0.85, 0.42, 0.3), v(0.85, 0.4, 0.3)], fov: 28, focus: v(0.9, 0.5, 0.1), lens: 0.007, title: 'WIOSŁOWANIE SIEDZĄC' },
      { from: 3, to: 6, eye: [v(0.6, 0.6, 4.2), v(1.0, 0.55, 4.1)], look: [v(0.85, 0.5, 0), v(0.88, 0.48, 0)], fov: 23, focus: v(0.8, 0.5, 0.1), lens: 0.004, cue: 'text', text: 'TUŁÓW PROSTY, LEKKO ODCHYLONY' },
      { from: 6, to: 9, eye: [v(-1.6, 1.3, 2.0), v(-1.4, 1.2, 2.3)], look: [v(0.6, 0.5, 0), v(0.6, 0.48, 0)], fov: 30, focus: v(0.4, 0.6, 0.1), lens: 0.007, cue: 'text', text: 'ŁOKCIE PRZY TUŁOWIU, ŚCIĄGNIJ ŁOPATKI', muscles: true }
    ]
  };
  /* The same with two seconds held at the trunk (sila.wioslo level 2). */
  /* blackBand: the only level with this film names the black band; the standard film is shared by a level with a blue one, so it keeps the neutral colour */
  E['wioslo-t11-20-11-04'] = lvl(E.wioslo, { blackBand: true,
    title: 'Wiosłowanie siedząc, 2 sekundy przy tułowiu', tempo: [1.1, 2, 1.1, 0.4], reps: 2, poster: 2, muscles: unlit(musclesOf('sila.wioslo', 2)),
    thumb: { t: 2, eye: v(0.9, 0.7, 3.6), look: v(0.85, 0.42, 0), fov: 27 },
    shots: [
      { from: 0, to: 4.6, eye: [v(3.3, 1.2, 2.6), v(2.9, 1.0, 3.0)], look: [v(0.85, 0.42, 0.3), v(0.85, 0.4, 0.3)], fov: 28, focus: v(0.9, 0.5, 0.1), lens: 0.007, title: 'WIOSŁOWANIE SIEDZĄC' },
      { from: 4.6, to: 9.2, eye: [v(-1.6, 1.3, 2.0), v(-1.3, 1.2, 2.4)], look: [v(0.6, 0.5, 0), v(0.6, 0.48, 0)], fov: 30, focus: v(0.4, 0.6, 0.1), lens: 0.007, cue: 'text', text: 'PRZY TUŁOWIU ZATRZYMAJ 2 SEKUNDY', muscles: true }
    ]
  });
  /* Push-up with a band (sila.pompki level 3): the band lies across the back at the shoulder blades, its ends pressed to the floor under the palms. */
  /* one strip: over the shoulder blades, under the armpits between the arm and the trunk, down to the hands; each end runs under the palm and comes out at the little finger */
  const overBack = { rest: 0.84, slung: [{ down: 0.125, from: [0.004, -0.014], edge: [-0.032, -0.016], behind: true }], tail: 0.07 };
  E.pompki_guma = lvl(E.pompki, {
    title: 'Pompki z gumą na plecach', muscles: musclesOf('sila.pompki', 3), band: { rest: 1.7, slung: [{ down: -0.005, from: [0.084, 0.036], edge: [0.088, 0.054] }, { down: 0.125, from: [0, -0.014], edge: [-0.032, -0.016], behind: true }], strip: overBack }, bandBack: true,
    shots: [
      { from: 0, to: 3, eye: [v(2.95, 1.12, 2.15), v(2.5, 0.8, 2.6)], look: [v(0.8, 0.24, 0), v(0.8, 0.19, 0)], fov: 22.5, focus: v(1.0, 0.3, 0.1), lens: 0.007, title: 'POMPKI Z GUMĄ', muscles: true },
      { from: 3, to: 6, eye: [v(-0.35, 1.95, 2.1), v(-0.05, 1.85, 2.3)], look: [v(1.05, 0.25, 0.08), v(1.05, 0.25, 0.08)], fov: 23.5, focus: v(1.15, 0.45, 0.1), lens: 0.005, cue: 'text', text: 'GUMA NA WYSOKOŚCI ŁOPATEK' },
      { from: 6, to: 9, eye: [v(2.05, 0.62, 1.15), v(1.9, 0.55, 1.3)], look: [v(1.22, 0.055, 0.24), v(1.21, 0.05, 0.24)], fov: 22, focus: v(1.3, 0.04, 0.33), lens: 0.006, cue: 'text', text: 'KOŃCE DOCIŚNIJ DŁOŃMI DO PODŁOGI' }
    ]
  });
  /* One-arm row with a dumbbell (sila.wioslo2 level 3): one hand and the knee of the same side rest on a bed or bench, the back is flat;
     the other elbow travels along the trunk to the hip, two seconds held at the top, slowly down. */
  const BENCH = [{ c: v(0.72, 0.225, -0.36), h: v(0.62, 0.225, 0.26), r: 0.03 }];
  E.wioslo_hantla = {
    title: 'Wiosłowanie hantlą w opadzie', kind: 'keyed', matX: 0.72, matZ: 0.22, poster: 2, standing: true, benchRow: 'L', boxes: BENCH, seat: 0.45,
    tempo: [1.1, 2, 2, 0.4], reps: 2, muscles: unlit(musclesOne('sila.wioslo2', 3, 'L', ['grzbiet_gora', 'ledzwie'])), holds: [{ type: 'dumbbell', hand: 'L' }],
    thumb: { t: 2, eye: v(1.0, 0.9, 4.2), look: v(0.72, 0.7, 0), fov: 27 },
    root: { at: v(0.5, 0.93, 0), pitch: 12 },
    poses: [
      { spine: { lumbar: 1, thoracic: 1, neck: -10, head: -4 },
        arm: { L: { flex: 78, out: 3, elbow: 5, curl: 'grip' }, R: { wrist: v(1.13, 0.45 + HAND.wristY, 0.24), pole: v(-0.3, 0.2, 1), fwd: v(1, 0, 0.05), palm: v(0, -1, 0) } },
        leg: { L: { ankle: v(0.3, 0.108, 0.18), pole: v(1, 0, 0.06), foot: { flat: v(1, 0, 0.1) } }, R: { ankle: v(0.2, 0.505, 0.2), pole: v(1, -0.3, 0), foot: { set: { e1: v(-0.809, -0.588, 0), n: v(-0.588, 0.809, 0), toe: v(-1, 0, 0) } } } } },
      { spine: { lumbar: 1, thoracic: 1, neck: -10, head: -4 }, arm: { L: { flex: -10, out: 12, elbow: 95, curl: 'grip' }, R: {} }, leg: { L: {}, R: {} } }
    ],
    shots: [
      { from: 0, to: 5.5, eye: [v(3.2, 1.4, 3.2), v(2.8, 1.25, 3.6)], look: [v(0.72, 0.72, 0), v(0.72, 0.7, 0)], fov: 28, focus: v(0.8, 0.8, 0.1), lens: 0.007, title: 'WIOSŁOWANIE HANTLĄ' },
      { from: 5.5, to: 11, eye: [v(-1.7, 1.45, 2.5), v(-1.3, 1.35, 2.8)], look: [v(0.7, 0.75, 0), v(0.72, 0.73, 0)], fov: 28, focus: v(0.6, 0.9, 0.1), lens: 0.006, cue: 'text', text: 'PLECY PŁASKO, ŁOKIEĆ DO BIODRA', muscles: true }
    ]
  };
  /* Pull-up (sila.sciaganie level 3): a bar in a door frame, the grip a little wider than the shoulders; the elbows pull down until the chin is over the bar,
     then three seconds down. No swinging: the legs stay as they are. */
  const BAR_Y = 2.2, BAR_X = 0.75, BAR_R = 0.014;
  const DOORBAR = [{ c: v(BAR_X, BAR_Y, 0), h: v(BAR_R, BAR_R, 0.6), r: BAR_R }, { c: v(BAR_X, 1.2, 0.62), h: v(0.045, 1.2, 0.03), r: 0.008 }, { c: v(BAR_X, 1.2, -0.62), h: v(0.045, 1.2, 0.03), r: 0.008 }, { c: v(BAR_X, 2.43, 0), h: v(0.045, 0.03, 0.65), r: 0.008 }];
  const barHand = { wrist: v(BAR_X - (HAND.wristY + 0.0135 + 0.004), BAR_Y - 0.075, 0.31), fwd: v(0, 1, 0), palm: v(1, 0, 0), curl: 'grip' };
  const hangLeg = { flex: -6, knee: 62, point: 28 };
  E.podciaganie = {
    title: 'Podciąganie na drążku', kind: 'keyed', matX: 0.75, poster: 1.8, pullUp: true, girdle: [0.045, -0.01], rise: true, boxes: DOORBAR, bar: BAR_Y,
    tempo: [1.5, 0.5, 3, 0.5], reps: 2, muscles: unlit(musclesOf('sila.sciaganie', 3)),
    thumb: { t: 1.8, eye: v(4.2, 1.5, 1.9), look: v(0.7, 1.35, 0), fov: 36 },
    root: { at: [v(0.72, 1.034, 0), v(0.57, 1.655, 0)], pitch: [90, 96] },
    poses: [
      { spine: { lumbar: 2, thoracic: 2, neck: -3, head: 0 }, arm: Object.assign({ pole: v(0.2, -0.3, 1) }, barHand), leg: hangLeg },
      { spine: { lumbar: 3, thoracic: 3, neck: -8, head: -2 }, arm: { pole: v(-0.15, -1, 0.5), curl: 'grip' }, leg: hangLeg }
    ],
    shots: [
      { from: 0, to: 5.5, eye: [v(4.3, 1.55, 1.6), v(4.1, 1.5, 2.1)], look: [v(0.7, 1.28, 0), v(0.7, 1.26, 0)], fov: 38, focus: v(0.8, 1.5, 0.1), lens: 0.006, title: 'PODCIĄGANIE NA DRĄŻKU' },
      { from: 5.5, to: 11, eye: [v(-2.9, 1.7, 1.5), v(-2.7, 1.65, 2.0)], look: [v(0.7, 1.3, 0), v(0.7, 1.28, 0)], fov: 38, focus: v(0.6, 1.6, 0.1), lens: 0.006, cue: 'text', text: 'ŁOKCIE W DÓŁ, OPUSZCZAJ SIĘ 3 SEKUNDY', muscles: true }
    ]
  };
  /* Calf raises (sila.lydki level 0): standing straight, high onto the toes, a second there, heels slowly down. */
  const WALL = { c: v(1.345, 1.0, 0), h: v(0.03, 1.0, 0.55), r: 0.012 };
  E.lydki = {
    title: 'Wspięcia na palce', kind: 'keyed', matX: 0.72, poster: 1.5, standing: true, calf: 'both',
    tempo: [1, 1, 2, 0.4], reps: 2, muscles: musclesOf('sila.lydki', 0),
    thumb: { t: 1.5, eye: v(-0.9, 0.9, 3.9), look: v(0.78, 0.82, 0), fov: 27 },
    root: { at: v(0.75, 0.966, 0), pitch: 90, onBall: 'L', ankle: v(0.75, 0.108, 0) },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 5, out: 7, elbow: 12 }, leg: { ball: v(0.8315, 0, 0.105), raise: 0, pole: v(1, 0, 0.05) } },
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 5, out: 7, elbow: 12 }, leg: { raise: 40 } }
    ],
    shots: [
      { from: 0, to: 4.4, eye: [v(-1.9, 1.1, 3.3), v(-1.6, 1.0, 3.55)], look: [v(0.1, 0.9, -0.55), v(0.2, 0.88, -0.5)], fov: 29, focus: v(0.7, 0.8, 0.1), lens: 0.007, title: 'WSPIĘCIA NA PALCE', muscles: true },
      { from: 4.4, to: 8.8, eye: [v(-0.75, 0.45, 1.75), v(-0.5, 0.41, 1.9)], look: [v(0.78, 0.3, 0), v(0.8, 0.29, 0)], fov: 30, focus: v(0.8, 0.2, 0.1), lens: 0.008, cue: 'text', text: 'WYSOKO NA PALCE, WOLNO W DÓŁ' }
    ]
  };
  /* On one leg (sila.lydki level 1): the other foot over the floor, a hand on the wall for balance. Same key and pace as the level before:
     the app picks this film by the level (film3d.js). */
  const calfLeg = { L: { ball: v(0.8315, 0, 0.06), raise: 0, pole: v(1, 0, 0.03) }, R: { flex: 8, knee: 78, point: 30 } };
  const wallArm = { wrist: v(1.274, 1.33, 0.2), pole: v(0, -1, 0.35), fwd: v(0, 1, -0.12), palm: v(1, 0, 0) };
  E.lydki_jedna = lvl(E.lydki, {
    title: 'Wspięcia na palce na jednej nodze', muscles: musclesLeg('sila.lydki', 1, 'L'), calf: 'L', boxes: [WALL],
    root: { at: v(0.75, 0.966, 0), pitch: 90, onBall: 'L', ankle: v(0.75, 0.108, 0) },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 5, out: 7, elbow: 12 }, R: wallArm }, leg: calfLeg },
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 5, out: 7, elbow: 12 }, R: wallArm }, leg: { L: { raise: 40 }, R: { flex: 8, knee: 78, point: 30 } } }
    ],
    shots: [
      { from: 0, to: 4.4, eye: [v(-1.9, 1.1, 3.3), v(-1.6, 1.0, 3.55)], look: [v(0.1, 0.9, -0.55), v(0.2, 0.88, -0.5)], fov: 29, focus: v(0.7, 0.8, 0.1), lens: 0.007, title: 'NA JEDNEJ NODZE', muscles: true },
      { from: 4.4, to: 8.8, eye: [v(-0.75, 0.45, 1.75), v(-0.5, 0.41, 1.9)], look: [v(0.78, 0.3, 0), v(0.8, 0.29, 0)], fov: 30, focus: v(0.8, 0.2, 0.1), lens: 0.008, cue: 'text', text: 'DRUGA STOPA NAD PODŁOGĄ' }
    ]
  });
  /* The same with a dumbbell in the hand on the side of the working leg (sila.lydki level 2). */
  E.lydki_hantla = lvl(E.lydki_jedna, {
    title: 'Wspięcia na jednej nodze z hantlą', muscles: musclesLeg('sila.lydki', 2, 'L'), holds: [{ type: 'dumbbell', hand: 'L' }],
    poses: [
      { spine: E.lydki.poses[0].spine, arm: { L: { flex: 2, out: 9, elbow: 6, curl: 'grip' }, R: wallArm }, leg: calfLeg },
      { spine: E.lydki.poses[0].spine, arm: { L: { flex: 2, out: 9, elbow: 6, curl: 'grip' }, R: wallArm }, leg: { L: { raise: 40 }, R: { flex: 8, knee: 78, point: 30 } } }
    ],
    shots: [
      { from: 0, to: 4.4, eye: [v(-1.9, 1.1, 3.3), v(-1.6, 1.0, 3.55)], look: [v(0.1, 0.9, -0.55), v(0.2, 0.88, -0.5)], fov: 29, focus: v(0.7, 0.8, 0.1), lens: 0.007, title: 'Z HANTLĄ W RĘCE', muscles: true },
      { from: 4.4, to: 8.8, eye: [v(-0.75, 0.45, 1.75), v(-0.5, 0.41, 1.9)], look: [v(0.78, 0.3, 0), v(0.8, 0.29, 0)], fov: 30, focus: v(0.8, 0.2, 0.1), lens: 0.008, cue: 'text', text: 'NA GÓRZE ZATRZYMAJ SEKUNDĘ, 2 SEKUNDY W DÓŁ' }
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
      { from: 0, to: 4.9, eye: [v(0.25, 0.1, 2.1), v(0.7, 0.09, 2.15)], look: [v(0.62, 0.3, 0.05), v(0.68, 0.28, 0.05)], fov: 34, focus: v(0.9, 0.3, 0.2), lens: 0.005, title: 'POMPKI PIKE WOLNE', muscles: true },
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
  /* ---- Rozciąganie ----
     The ids are the figure keys of plan-rozciaganie.js. A one-sided position is posed once: `sides: true` when the rig poses the side called L
     (left knee down, left leg up, lying on the left side), `sides: 'R'` when it poses R; make.mjs writes the other side as the mirror image and names both by what a person sees (shownSide).
     Each position follows the text of its exercise: which leg, bent or straight, where the roller or the band is. */
  /* Glute bridge (rozciaganie.r_most): pelvis tucked at the top and held three seconds. */
  E.r_most = lvl(E.bridge2, {
    title: 'Mostek biodrowy', tuck: 9, tempo: [1.2, 3, 1.2, 0.5], poster: 16.4, muscles: musclesOf('rozciaganie.r_most', 0),
    thumb: { t: 16.4, eye: v(0.2, 0.6, 3.1), look: v(0.5, 0.25, 0), fov: 25 },
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.5, 1.05, 2.4), v(-1.35, 1.0, 2.55)], look: [v(0.55, 0.18, 0), v(0.55, 0.18, 0)], fov: 27, focus: v(0.4, 0.3, 0.1), lens: 0.005, text: 'STOPY NA PODŁODZE, KOLANA ZGIĘTE' },
      { from: 3.2, to: 6.6, keys: [[0.5, 0], [2.3, 0.75]], eye: [v(0.2, 0.55, 3.1), v(0.3, 0.53, 3.1)], look: [v(0.5, 0.24, 0), v(0.5, 0.24, 0)], fov: 27, focus: v(0.5, 0.25, 0.1), lens: 0.004, lift: { at: [0, -0.1, 0.18], len: 0.28 }, text: 'UNIEŚ BIODRA' },
      { from: 6.6, to: 10.2, keys: [[0.6, 0.75], [2.2, 1]], eye: [v(0.3, 0.55, 2.3), v(0.4, 0.53, 2.3)], look: [v(0.5, 0.28, 0), v(0.5, 0.28, 0)], fov: 26, focus: v(0.5, 0.3, 0.1), lens: 0.003, cue: 'tuck', text: 'NA GÓRZE PODWIŃ MIEDNICĘ' },
      { from: 10.2, to: 13.4, keys: [[0, 1]], eye: [v(1.6, 1.0, 2.0), v(1.5, 0.98, 2.1)], look: [v(0.66, 0.22, 0), v(0.66, 0.22, 0)], fov: 27, focus: v(0.75, 0.25, 0), lens: 0.003, text: 'NIE WYPYCHAJ ŻEBER' },
      { from: 13.4, to: 19.3, eye: [v(-1.5, 1.05, 2.4), v(-1.1, 0.88, 2.7)], look: [v(0.55, 0.18, 0), v(0.55, 0.18, 0)], fov: 27, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'MOSTEK BIODROWY', muscles: true, then: [[1.5, 'ZATRZYMAJ 3 SEKUNDY'], [4.3, 'OPUŚĆ BIODRA']] }
    ]
  });
  /* Bird dog (rozciaganie.r_ptak): arm and opposite leg out, no higher than the trunk, five seconds held; sides in turn. */
  E.r_ptak = lvl(E.birddog, {
    title: 'Bird dog', tempo: [1.2, 5, 1.2, 0.5], poster: 14.6, muscles: faintly(musclesOf('rozciaganie.r_ptak', 0), ['brzuch']),
    thumb: { t: 14.6, eye: v(0.8, 0.7, 3.4), look: v(0.75, 0.38, 0), fov: 28 },
    guided: true, reps: 2,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(0.5, 0.95, 3.4), v(0.6, 0.92, 3.4)], look: [v(0.65, 0.34, 0), v(0.65, 0.34, 0)], fov: 29, focus: v(0.7, 0.5, 0.1), lens: 0.004, cue: 'spine', text: 'PLECY PROSTE JAK STÓŁ' },
      { from: 3.2, to: 7.2, keys: [[0.5, 0], [2.7, 1]], eye: [v(0.5, 1.5, 3.2), v(0.6, 1.45, 3.3)], look: [v(0.62, 0.34, 0), v(0.62, 0.34, 0)], fov: 34, focus: v(0.7, 0.5, 0.1), lens: 0.005, track: ['wristR', 'ankleL'], text: 'WYCIĄGNIJ RĘKĘ I PRZECIWNĄ NOGĘ' },
      { from: 7.2, to: 10.4, keys: [[0, 1]], eye: [v(0.5, 0.62, 3.9), v(0.6, 0.6, 3.9)], look: [v(0.62, 0.38, 0), v(0.62, 0.38, 0)], fov: 30, focus: v(0.7, 0.5, 0.1), lens: 0.004, cue: 'level', between: ['ankleL', 'wristR'], past: 0.02, text: 'NIE WYŻEJ NIŻ TUŁÓW' },
      { from: 10.4, to: 26.2, eye: [v(2.9, 1.8, 2.3), v(2.4, 1.6, 2.8)], look: [v(0.7, 0.34, 0), v(0.7, 0.34, 0)], fov: 30, focus: v(0.8, 0.4, 0.1), lens: 0.007, title: 'BIRD DOG', muscles: true, then: [[1.5, 'ZATRZYMAJ 5 SEKUND'], [7.6, 'TERAZ DRUGA RĘKA I NOGA']] }
    ]
  });
  /* Side support on the knees (rozciaganie.r_bok_l, r_bok_p): knees at a right angle, elbow under the shoulder, hips in line from shoulder to knee, the free hand on the hip.
     The rig lies on its right side. */
  E.r_bok = lvl(E.boczna_kolana, {
    title: 'Podpór bokiem na kolanach', muscles: musclesOne('rozciaganie.r_bok_l', 0, 'R', ['skosne', 'brzuch', 'posladki']), sides: 'R', lowHip: 0.115,
    guided: true, reps: 2,
    shots: [
      { from: 0, to: 3, keys: [[0, 0]], eye: [v(2.75, 1.15, 1.3), v(2.65, 1.15, 1.45)], look: [v(1.12, 0.2, 0.05), v(1.12, 0.2, 0.05)], fov: 29, focus: v(1.3, 0.2, 0.1), lens: 0.003, cue: 'level', between: ['elbowR', 'shoulderR'], past: 0.1, text: 'PRZEDRAMIĘ LEŻY, ŁOKIEĆ POD BARKIEM' },
      { from: 3, to: 6, keys: [[0, 0]], eye: [v(0.5, 2.5, 1.5), v(0.6, 2.5, 1.5)], look: [v(0.6, 0.1, -0.1), v(0.6, 0.1, -0.1)], fov: 28, focus: v(0.4, 0.2, -0.1), lens: 0.004, cue: 'square', knees: ['L'], text: 'KOLANA POD KĄTEM PROSTYM' },
      { from: 6, to: 9, keys: [[0.4, 0], [2.3, 1]], eye: [v(0.75, 0.75, 3.3), v(0.9, 0.72, 3.3)], look: [v(0.88, 0.24, 0), v(0.88, 0.24, 0)], fov: 25, focus: v(0.9, 0.3, 0.1), lens: 0.004, cue: 'level', between: ['kneeL', 'shoulderC'], past: 0.05, lift: { at: [0, -0.26, 0.2], len: 0.2 }, text: 'UNIEŚ BIODRA DO LINII BARKU I KOLANA' },
      { from: 9, to: 12, keys: [[0, 1]], eye: [v(0.5, 1.35, 1.9), v(0.6, 1.33, 1.95)], look: [v(0.82, 0.3, 0), v(0.82, 0.3, 0)], fov: 27, focus: v(0.75, 0.5, 0), lens: 0.003, text: 'WOLNA DŁOŃ NA BIODRZE' },
      { from: 12, to: 18, eye: [v(2.95, 1.35, 2.2), v(2.7, 1.25, 2.5)], look: [v(0.92, 0.2, 0), v(0.92, 0.2, 0)], fov: 27, focus: v(1.1, 0.3, 0.1), lens: 0.006, title: 'PODPÓR BOKIEM NA KOLANACH', muscles: true, then: [3, 'NIE SKRĘCAJ TUŁOWIA'] }
    ]
  });

  /* a held position: the body moves slowly into it, stays and comes a little out; one such cycle per shot */
  const HOLD = [1.6, 2.2, 0.8, 0.4];
  const hipHand = (x, y) => ({ wrist: v(x - 0.02, y + 0.136, 0.172), pole: v(-0.9, 0.1, 1), fwd: v(0.8, -0.35, -0.42), palm: v(0.3, -0.1, -1), curl: 20 })   /* on the waist, clear of the hip flexor in front */;
  /* Hip flexors, half kneeling (rozciaganie.r_klek and s_zginacz): the left knee on the floor, the right foot in front; the pelvis tucks under and the hips move forward,
     the trunk stays upright and the lower back does not arch. The left side is the one stretched. */
  const instep = { set: { e1: v(-0.9903, -0.1392, 0), n: v(-0.1392, 0.9903, 0), toe: v(-1, 0, 0) } };   /* the top of the foot lies on the floor, toes pointing back */
  E.s_zginacz = {
    title: 'Zginacze bioder w klęku', kind: 'keyed', matX: 0.5, poster: 20.12, sides: true, halfKneel: 'L', limits: { hip: [-28, 125] },   // the hip opens a little further once the pelvis is tucked
   
    tempo: HOLD, muscles: faintly(musclesSide('rozciaganie.r_klek', 0, 'L'), ['czworoglowe']),
    thumb: { t: 20.12, eye: v(0.7, 0.75, 4.0), look: v(0.55, 0.5, 0), fov: 27 },
    root: { at: [v(0.42, 0.5, 0), v(0.56, 0.4775, 0)], pitch: 90 },
    /* first the pelvis tucks under (its top goes back, the lower back gets long), only then the hips travel forward */
    after(D) { const sm = (a, b) => { const x = Math.max(0, Math.min(1, (D.k - a) / (b - a))); return x * x * (3 - 2 * x); }, g = sm(0, 0.4), w = sm(0.4, 1), p = 85 + 12 * g, at = v(0.42 + 0.14 * w, 0.5 - 0.0225 * w + 0.0057 * Math.sin(Math.PI * w), 0), go = sub(at, D.root.at);
      D.root.at = at; D.root.f = frame(p, 0, 0); D.spine.lumbar = [p - 89, 0, 0]; ['L', 'R'].forEach(S => { D.arm[S].wrist = add(D.arm[S].wrist, go); }); },
    poses: [
      { spine: { lumbar: 0, thoracic: 1, neck: -3, head: 0 }, arm: hipHand(0.42, 0.5),
        leg: { L: { ankle: v(0.0, 0.04, 0.1), pole: v(1, -0.6, 0), foot: instep }, R: { ankle: v(1.02, 0.108, 0.11), pole: v(0.3, 1, 0.02), foot: { flat: v(1, 0, 0.06) } } } },
      { spine: { lumbar: 2, thoracic: 1, neck: -3, head: 0 }, arm: hipHand(0.56, 0.4775), leg: { L: {}, R: {} } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(2.6, 1.05, 2.2), v(2.4, 1.0, 2.45)], look: [v(0.5, 0.4, 0), v(0.5, 0.4, 0)], fov: 33, focus: v(0.6, 0.5, 0.1), lens: 0.005, text: 'JEDNO KOLANO I GOLEŃ NA PODŁODZE' },
      { from: 3.4, to: 7.2, keys: [[0.9, 0], [2.4, 0.4]], eye: [v(0.3, 0.72, 2.25), v(0.42, 0.7, 2.25)], look: [v(0.45, 0.52, 0), v(0.45, 0.52, 0)], fov: 22, focus: v(0.45, 0.55, 0.1), lens: 0.003, cue: 'tuck', text: 'NAJPIERW PODWIŃ MIEDNICĘ' },
      { from: 7.2, to: 10.2, keys: [[0, 0.4]], eye: [v(-1.9, 0.95, 1.1), v(-1.8, 0.9, 1.3)], look: [v(0.45, 0.45, 0), v(0.45, 0.45, 0)], fov: 30, focus: v(0.4, 0.5, 0.1), lens: 0.003, light: ['posladki'], text: 'NAPNIJ POŚLADEK' },
      { from: 10.2, to: 14, keys: [[0.7, 0.4], [2.6, 1]], eye: [v(0.35, 0.65, 3.0), v(0.5, 0.62, 3.0)], look: [v(0.52, 0.42, 0), v(0.52, 0.42, 0)], fov: 23, focus: v(0.5, 0.5, 0.1), lens: 0.004, track: 'pelvis', text: 'POTEM PRZESUŃ BIODRA W PRZÓD' },
      { from: 14, to: 17.2, keys: [[0, 1]], eye: [v(0.25, 0.85, 2.9), v(0.4, 0.83, 2.9)], look: [v(0.5, 0.68, 0), v(0.5, 0.68, 0)], fov: 27, focus: v(0.55, 0.7, 0.1), lens: 0.003, cue: 'spine', text: 'NIE WYGINAJ KRZYŻA' },
      { from: 17.2, to: 22.2, eye: [v(2.75, 0.85, 1.5), v(2.55, 0.75, 1.85)], look: [v(0.55, 0.43, 0), v(0.55, 0.42, 0)], fov: 39, focus: v(0.6, 0.5, 0.1), lens: 0.007, title: 'ZGINACZE BIODER W KLĘKU', muscles: true }
    ]
  };

  /* Calf at the wall (rozciaganie.s_lydka): both hands on the wall, the left leg behind and straight, its heel pressed into the floor; the body leans in as one line. */
  const wallHands = { wrist: v(1.274, 1.38, 0.2), pole: v(-0.2, -1, 0.5), fwd: v(0, 1, -0.12), palm: v(1, 0, 0) };
  const calfBack = { ankle: v(0.37, 0.108, 0.1), pole: v(1, 0.2, 0.02), foot: { flat: v(1, 0, 0.03) } }, calfFront = { ankle: v(0.9, 0.108, 0.1), pole: v(1, 0.2, 0.04), foot: { flat: v(1, 0, 0.05) } };
  const calfSpine = { lumbar: 0, thoracic: 1, neck: -8, head: -2 };
  E.s_lydka = {
    title: 'Łydka przy ścianie', kind: 'keyed', matX: 0.72, poster: 2.6, sides: true, wallCalf: 'L', boxes: [WALL],
    tempo: HOLD, reps: 2, muscles: musclesSide('rozciaganie.s_lydka', 1, 'L'),
    thumb: { t: 2.6, eye: v(0.8, 1.0, 4.6), look: v(0.8, 0.8, 0), fov: 27 },
    root: { at: [v(0.636, 0.925, 0), v(0.76, 0.8736, 0)], pitch: [78, 70], arc: 0.0026 },
    poses: [
      { spine: calfSpine, arm: wallHands, leg: { L: calfBack, R: calfFront } },
      { spine: calfSpine, arm: {}, leg: { L: {}, R: {} } }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(-1.7, 1.2, 3.5), v(-1.4, 1.1, 3.75)], look: [v(0.75, 0.8, 0), v(0.78, 0.78, 0)], fov: 29, focus: v(0.6, 0.6, 0.1), lens: 0.007, title: 'ŁYDKA PRZY ŚCIANIE', muscles: true },
      { from: 5, to: 10, eye: [v(0.4, 0.75, 4.6), v(0.85, 0.7, 4.5)], look: [v(0.78, 0.74, 0), v(0.82, 0.72, 0)], fov: 26, focus: v(0.6, 0.6, 0.1), lens: 0.004, cue: 'text', text: 'TYLNA NOGA PROSTA, PIĘTA W PODŁOGĘ' }
    ]
  };
  /* The same as the sessions in use do it (rozciaganie.r_lydka_l, r_lydka_p): the first hold with the back knee straight, the second with it bent, the heel down both times. */
  E.r_lydka = lvl(E.s_lydka, {
    title: 'Łydka przy ścianie, kolano proste i ugięte', tempo: [1.2, 2.3, 1.2, 2.3], poster: 0.1, wallCalf: 'L', bentSecond: true, muscles: musclesSide('rozciaganie.r_lydka_l', 0, 'L'),
    thumb: { t: 0.1, eye: v(0.8, 1.0, 4.6), look: v(0.8, 0.8, 0), fov: 27 },
    root: { at: [v(0.76, 0.8736, 0), v(0.72, 0.862, 0)], pitch: [70, 72] },
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.6, 1.35, 3.3), v(-1.4, 1.3, 3.5)], look: [v(0.78, 0.74, 0), v(0.78, 0.74, 0)], fov: 31, focus: v(0.7, 0.8, 0.1), lens: 0.005, text: 'RĘCE NA ŚCIANIE, NOGA Z TYŁU' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(0.1, 0.42, 1.9), v(0.2, 0.4, 1.95)], look: [v(0.45, 0.14, 0.1), v(0.45, 0.14, 0.1)], fov: 27, focus: v(0.42, 0.1, 0.1), lens: 0.003, cue: 'heel', foot: 'L', text: 'WCIŚNIJ PIĘTĘ W PODŁOGĘ' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(0.4, 0.62, 2.9), v(0.5, 0.6, 2.9)], look: [v(0.62, 0.42, 0), v(0.62, 0.42, 0)], fov: 28, focus: v(0.58, 0.47, 0.1), lens: 0.003, cue: 'level', between: ['hipL', 'ankleL'], past: 0.02, text: 'NAJPIERW TRZYMAJ PROSTE KOLANO' },
      { from: 9.6, to: 13.2, keys: [[0.5, 0], [2.7, 1]], eye: [v(0.4, 0.62, 2.5), v(0.5, 0.6, 2.5)], look: [v(0.58, 0.4, 0), v(0.58, 0.4, 0)], fov: 28, focus: v(0.58, 0.47, 0.1), lens: 0.003, track: 'kneeL', trackOff: [0, 0, 0.07], text: 'POTEM UGNIJ KOLANO TEJ NOGI' },
      { from: 13.2, to: 20.2, eye: [v(-1.7, 1.2, 3.5), v(-1.3, 1.05, 3.8)], look: [v(0.76, 0.74, 0), v(0.76, 0.74, 0)], fov: 30, focus: v(0.6, 0.6, 0.1), lens: 0.007, title: 'ŁYDKA PRZY ŚCIANIE', muscles: true, then: [[1.6, 'KOLANO UGIĘTE, PIĘTA W DÓŁ'], [4.9, 'KOLANO PROSTE, PIĘTA W DÓŁ']] }
    ]
  });

  /* Hamstrings with a band, lying (rozciaganie.r_uda_l, r_uda_p): on the back, the band round the middle of the left foot, its ends in the hands.
     The other leg lies straight on the floor, heel and the back of the knee pressed down. The raised knee stays straight; only the hip moves.
     The plan's own tempo: seven seconds pressing the leg down against the band, then two seconds deeper and five held there. */
  const SUPINE = { at: v(0.45, 0.1172, 0), pitch: -5, roll: 180 }, supSpine = { lumbar: 8, thoracic: -5, neck: -2.5, head: 0 };
  const footBand = S => ({ rest: 1.55, ends: true, run: [{ hand: S, from: 'thumb', at: 0.2 }, { foot: S, along: 0.035 }, { hand: S === 'L' ? 'R' : 'L', from: 'thumb', at: 0.2 }] });
  const d = (a, b) => len(sub(a, b));
  const strapHand = (x, y) => ({ wrist: v(x, y, 0.12), pole: v(-0.2, -1, 0.9), fwd: v(-0.5, 0.86, 0), palm: v(0, 0, -1), curl: 82 });
  E.r_uda = {
    title: 'Tylne uda z gumą', kind: 'keyed', matX: 0.45, poster: 30.4, sides: true, hamBand: 'L', band: footBand('L'), fists: true, blackBand: true, cutOnHold: true,
    tempo: [2, 5, 1, 7], reps: 1, effort: 0.8, muscles: musclesSide('rozciaganie.r_uda_l', 0, 'L'),
    thumb: { t: 30.4, eye: v(0.2, 0.9, 3.6), look: v(0.35, 0.42, 0), fov: 28 },
    root: SUPINE,
    poses: [
      { spine: supSpine, arm: strapHand(0.62, 0.36), leg: { L: { flex: 60, knee: 0, point: 0 }, R: { flex: -6.4, knee: 0, point: 10 } } },
      { spine: supSpine, arm: strapHand(0.68, 0.33), leg: { L: { flex: 74, knee: 0, point: 0 }, R: { flex: -6.4, knee: 0, point: 10 } } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.5, 1.35, 2.7), v(-1.3, 1.3, 2.85)], look: [v(0.35, 0.36, 0), v(0.35, 0.36, 0)], fov: 31, focus: v(0.4, 0.4, 0.1), lens: 0.005, text: 'LEŻYSZ NA PLECACH, NOGA NA GUMIE' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(-0.95, 1.35, -1.15), v(-0.85, 1.35, -1.25)], look: [v(0.1, 0.83, -0.1), v(0.1, 0.83, -0.1)], fov: 26, focus: v(0.08, 0.95, -0.1), lens: 0.003, text: 'GUMA NA ŚRÓDSTOPIU' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(-0.6, 0.5, 2.3), v(-0.5, 0.48, 2.3)], look: [v(-0.05, 0.16, 0.1), v(-0.05, 0.16, 0.1)], fov: 27, focus: v(-0.1, 0.1, 0.1), lens: 0.003, cue: 'flat', between: ['ankleR', 'kneeR'], text: 'PIĘTA I TYŁ KOLANA DO PODŁOGI' },
      { from: 9.6, to: 13, keys: [[0, 0]], eye: [v(0.1, 0.62, -3.5), v(0.15, 0.61, -3.5)], look: [v(0.3, 0.45, 0), v(0.3, 0.45, 0)], fov: 29, focus: v(0.3, 0.5, -0.1), lens: 0.004, push: { leg: 'L', len: 0.24 }, text: 'NAPNIJ NOGĘ W DÓŁ PRZECIW GUMIE' },
      { from: 13, to: 18.4, keys: [[2, 0], [4.2, 1]], eye: [v(0.15, 0.61, -3.5), v(0.25, 0.59, -3.5)], look: [v(0.3, 0.45, 0), v(0.3, 0.45, 0)], fov: 29, focus: v(0.3, 0.5, -0.1), lens: 0.004, track: 'toeL', trackFrom: 1.9, text: 'ROZLUŹNIJ', then: [1.7, 'WCIĄGNIJ GŁĘBIEJ PROSTĄ NOGĘ'] },
      { from: 18.4, to: 33.4, tense: true, eye: [v(-1.5, 1.35, 2.7), v(-1.0, 1.15, 3.0)], look: [v(0.35, 0.36, 0), v(0.35, 0.36, 0)], fov: 31, focus: v(0.4, 0.4, 0.1), lens: 0.007, title: 'TYLNE UDA Z GUMĄ', muscles: true, then: [[2.6, 'NAPNIJ NA 7 SEKUND'], [7, 'ROZLUŹNIJ'], [8.4, 'WCIĄGNIJ GŁĘBIEJ PROSTĄ NOGĘ'], [10.9, 'PRZYTRZYMAJ 5 SEKUND']] }
    ]
  };

  /* Hip flexors on the roller (rozciaganie.r_walek_lezac): on the back with the sacrum on the roller, the left knee held at the chest;
     the right leg sinks freely, straight in front of its hip. The leg that sinks is the one stretched. */
  const ROLLER = (x, z, half) => ({ c: v(x, 0.075, z || 0), h: v(0.075, 0.075, half || 0.22), r: 0.012, cyl: true });
  const shinHold = { L: { wrist: v(0.8, 0.565, 0.21), pole: v(0, -1, 0.4), fwd: v(-0.1, 0.5, -0.86), palm: v(0, -0.86, -0.5), curl: 50 }, R: { wrist: v(0.71, 0.572, 0.0), pole: v(0, -1, 0.4), fwd: v(-0.1, 0.5, -0.86), palm: v(0, -0.86, -0.5), curl: 50 } };
  E.r_walek_lezac = {
    title: 'Zginacze bioder na wałku', kind: 'keyed', matX: 0.5, poster: 16.12, sides: true, shortsLit: 0.66, rollerHip: 'L', boxes: [ROLLER(0.47)],
    tempo: HOLD, muscles: musclesSide('rozciaganie.r_walek_lezac', 0, 'R'),
    thumb: { t: 16.12, eye: v(0.2, 0.8, 3.6), look: v(0.4, 0.3, 0), fov: 27 },
    root: { at: v(0.47, 0.254, 0), pitch: -17.9, roll: 180 },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: 14, head: 3 }, arm: shinHold, leg: { L: { flex: 125, knee: 138, point: 20 }, R: { flex: 0, knee: 25, point: 20 } } },
      { spine: { lumbar: 0, thoracic: 0, neck: 14, head: 3 }, arm: { L: {}, R: {} }, leg: { L: { flex: 125, knee: 138, point: 20 }, R: { flex: -16, knee: 12, point: 20 } } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(0.1, 0.55, 2.3), v(0.2, 0.53, 2.3)], look: [v(0.45, 0.2, 0), v(0.45, 0.2, 0)], fov: 28, focus: v(0.47, 0.2, 0.1), lens: 0.003, text: 'KOŚĆ KRZYŻOWA NA WAŁKU' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(-0.5, 1.15, -2.3), v(-0.4, 1.12, -2.4)], look: [v(0.6, 0.3, 0), v(0.6, 0.3, 0)], fov: 28, focus: v(0.7, 0.5, -0.1), lens: 0.003, text: 'JEDNO KOLANO TRZYMAJ PRZY KLATCE' },
      { from: 6.4, to: 10, keys: [[0.5, 0], [2.7, 1]], eye: [v(-0.1, 0.5, 3.1), v(0, 0.48, 3.1)], look: [v(0.15, 0.24, 0), v(0.15, 0.24, 0)], fov: 28, focus: v(0, 0.3, 0.1), lens: 0.003, track: 'kneeR', trackOff: [0, 0, 0.09], text: 'DRUGA NOGA OPADA SWOBODNIE' },
      { from: 10, to: 13.2, keys: [[0, 1]], eye: [v(-1.8, 2.3, 0.35), v(-1.75, 2.3, 0.2)], look: [v(0.25, 0.1, 0), v(0.25, 0.1, 0)], fov: 31, focus: v(0, 0.3, 0.1), lens: 0.004, cue: 'level', between: ['hipR', 'ankleR'], past: 0.05, text: 'OPADA PROSTO PRZED BIODREM' },
      { from: 13.2, to: 18.2, eye: [v(-1.25, 1.8, 1.95), v(-0.95, 1.7, 2.15)], look: [v(0.4, 0.04, 0), v(0.4, 0.04, 0)], fov: 32, focus: v(0.4, 0.3, 0.1), lens: 0.007, title: 'ZGINACZE BIODER NA WAŁKU', muscles: true, then: [2.5, 'ZOSTAŃ W TEJ POZYCJI'] }
    ]
  };

  /* Dead bug with a bent knee, legs only (rozciaganie.r_robak): the arms stay pointing at the ceiling; one whole leg goes down slowly with its knee bent, then the other. */
  E.r_robak = lvl(E.deadbug, {
    title: 'Dead bug ze zgiętym kolanem', tempo: [3.5, 0.3, 1.5, 0.5], poster: 17.88, breath: 5.8, armsStill: true, muscles: musclesOf('rozciaganie.r_robak', 0),
    thumb: { t: 17.88, eye: v(-0.2, 0.75, 3.1), look: v(0.66, 0.3, 0), fov: 25 },
    arm: [90, 90], leg: [90, 43.5], above: true,   // the foot stops over the floor: how low the leg may go is decided by the hip, not by the floor
    guided: true, reps: 2,
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(-1.6, 1.25, 2.3), v(-1.45, 1.2, 2.45)], look: [v(0.62, 0.22, 0), v(0.62, 0.22, 0)], fov: 28, focus: v(0.5, 0.4, 0.1), lens: 0.005, text: 'KOLANA NAD BIODRAMI, RĘCE W GÓRZE' },
      { from: 3.4, to: 6.6, keys: [[0, 0]], eye: [v(0.5, 0.45, 2.3), v(0.6, 0.43, 2.3)], look: [v(0.62, 0.18, 0), v(0.62, 0.18, 0)], fov: 28, focus: v(0.6, 0.15, 0.1), lens: 0.003, cue: 'press', text: 'DOCIŚNIJ LĘDŹWIE DO PODŁOGI' },
      { from: 6.6, to: 11, keys: [[0.5, 0], [3.9, 1]], eye: [v(0.3, 0.55, -3.3), v(0.4, 0.53, -3.3)], look: [v(0.4, 0.3, 0), v(0.4, 0.3, 0)], fov: 29, focus: v(0.3, 0.4, -0.1), lens: 0.004, track: 'kneeL', trackOff: [0, 0, -0.07], text: 'OPUSZCZAJ WOLNO ZGIĘTĄ NOGĘ' },
      { from: 11, to: 14.2, keys: [[0, 1]], eye: [v(-1.2, 0.5, -1.4), v(-1.1, 0.48, -1.5)], look: [v(-0.08, 0.17, -0.05), v(-0.08, 0.17, -0.05)], fov: 27, focus: v(-0.16, 0.1, -0.1), lens: 0.003, text: 'GDY COŚ KLIKA, SKRÓĆ RUCH' },
      { from: 14.2, to: 25.8, eye: [v(-1.6, 1.25, 2.3), v(-1.25, 1.05, 2.55)], look: [v(0.62, 0.18, 0), v(0.62, 0.18, 0)], fov: 27, focus: v(0.5, 0.2, 0.1), lens: 0.007, title: 'DEAD BUG ZE ZGIĘTYM KOLANEM', muscles: true, then: [5.6, 'NOGI PRACUJĄ NA ZMIANĘ'] }
    ]
  });

  /* Psoas march with a mini band (rozciaganie.r_psoas): on the back, a short loop of band round both feet, knees over the hips.
     One leg straightens slowly downwards against the band while the other holds its place; then the other leg. */
  /* The loop is a soft band lying round the middle of both feet: the outline of each shoe is cut across (every round part gives a circle), and the band runs along
     the outer line of the two outlines, a little over half its own thickness away (the shoe widens toward the toes). So it bends round the shoes and is straight in between, also when one leg straightens away. */
  const loopBand = { rest: 0.71, loop: 0.075 };
  E.r_psoas = {
    title: 'Psoas march z gumą', kind: 'supine', matX: 0.55, poster: 20.38, alternate: true, band: loopBand, shortsLit: 0.66, miniBand: true,
    tempo: [3, 0.3, 1.5, 0.5], muscles: faintly(musclesOf('rozciaganie.r_psoas', 0), ['brzuch']),
    thumb: { t: 20.38, eye: v(-0.1, 0.8, 3.3), look: v(0.4, 0.32, 0), fov: 27 },
    pelvis: v(0.45, 0.1172, 0), tilt: 5, arms: 'floor', hands: { along: -0.05, wide: 0.28, out: 0.1 },
    spine: [{ lumbar: 8, thoracic: -5, neck: -2.5, head: 0 }, { lumbar: 8, thoracic: -5, neck: -2.5, head: 0 }],
    legs: [{ flex: 90, knee: 90, point: 0 }, { in: { flex: 8, knee: 0, point: 0 }, out: { flex: 90, knee: 90, point: 0 } }],
    guided: true, reps: 2,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.5, 1.15, 0.9), v(-1.4, 1.12, 1.05)], look: [v(0.05, 0.52, 0), v(0.05, 0.52, 0)], fov: 26, focus: v(0, 0.6, 0), lens: 0.003, text: 'KRÓTKA GUMA NA STOPACH' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(0.2, 0.6, 3.1), v(0.3, 0.58, 3.1)], look: [v(0.45, 0.3, 0), v(0.45, 0.3, 0)], fov: 28, focus: v(0.4, 0.4, 0.1), lens: 0.004, cue: 'level', between: ['hipR', 'kneeR'], past: 0.15, text: 'KOLANA NAD BIODRAMI' },
      { from: 6.4, to: 10.4, keys: [[0.5, 0], [3.5, 1]], eye: [v(0.1, 0.62, -3.5), v(0.2, 0.6, -3.5)], look: [v(0.25, 0.3, 0), v(0.25, 0.3, 0)], fov: 29, focus: v(0.1, 0.4, -0.1), lens: 0.004, track: 'ankleL', trackOff: [0, 0, -0.06], text: 'PROSTUJ JEDNĄ NOGĘ PRZECIW GUMIE' },
      { from: 10.4, to: 13.6, keys: [[0, 1]], eye: [v(-1.4, 1.3, 2.1), v(-1.3, 1.28, 2.2)], look: [v(0.15, 0.32, 0), v(0.15, 0.32, 0)], fov: 29, focus: v(0.3, 0.5, 0.1), lens: 0.004, text: 'DRUGA NOGA TRZYMA POZYCJĘ' },
      { from: 13.6, to: 17.2, keys: [[0.4, 1], [2.6, 0.1]], eye: [v(0.45, 0.4, 2.2), v(0.52, 0.39, 2.2)], look: [v(0.55, 0.17, 0), v(0.55, 0.17, 0)], fov: 27, focus: v(0.6, 0.12, 0.1), lens: 0.003, cue: 'back', near: 1, text: 'KRZYŻ NIE ZMIENIA POŁOŻENIA' },
      { from: 17.2, to: 27.8, eye: [v(0.75, 1.85, -2.05), v(0.5, 1.8, -2.15)], look: [v(0.27, 0.04, 0), v(0.27, 0.04, 0)], fov: 34, focus: v(0.3, 0.3, 0.1), lens: 0.007, title: 'PSOAS MARCH Z GUMĄ', muscles: true, then: [[3.6, 'NOGI PRACUJĄ NA ZMIANĘ'], [7.2, 'GDY COŚ KLIKA, SKRÓĆ RUCH']] }
    ]
  };

  /* Hip hinge with a stick (rozciaganie.r_hinge): a broomstick held along the back so that it touches the back of the head, the shoulder blades and the sacrum.
     The hips go back, the knees bend a little, and the trunk tips forward only as far as the stick keeps its three points: the back does not change shape. */
  const hingeSpine = { lumbar: -10, thoracic: 16, neck: -10.5, head: 0 };
  const stickOf = J => { const f = J.frames.pelvis, G = E.r_hinge.stick, a = add(add(J.pelvis, mul(f.ax, G.from)), mul(f.bk, G.back0)), top = add(add(J.pelvis, mul(f.ax, G.to)), mul(f.bk, G.back1)); return { a: a, b: top, u: norm(sub(top, a)), f: f }; };
  E.r_hinge = {
    title: 'Zgięcie z bioder z kijem', kind: 'keyed', matX: 0.72, poster: 18.9, standing: true, stickHinge: true,
    stick: { from: -0.12, to: 0.86, back0: 0.1188, back1: 0.14, r: 0.012, hi: 0.58, lo: 0.1 },   // measured on the figure's back: it rests on the sacrum and between the shoulder blades, and the head just touches it
    tempo: [2, 0.5, 1.5, 0.5], muscles: musclesOf('rozciaganie.r_hinge', 0),
    thumb: { t: 18.9, eye: v(0.7, 0.95, 4.6), look: v(0.7, 0.85, 0), fov: 27 },
    root: { at: [v(0.72, 0.966, 0), v(0.56, 0.93, 0)], pitch: [90, 42] },
    poses: [
      { spine: hingeSpine, arm: { flex: 5, out: 8, elbow: 10 }, leg: { ankle: v(0.72, 0.108, 0.1), pole: v(1, 0.2, 0.03), foot: { flat: v(1, 0, 0.06) } } },
      { spine: hingeSpine, arm: {}, leg: {} }
    ],
    /* the right hand holds the stick in the hollow of the neck, the left one in the hollow of the lower back; both reach it from behind, fingers round it */
    after(D, J) { const S = stickOf(J), G = E.r_hinge.stick, f = S.f, off = HAND.wristY + G.r + 0.004, at = h => add(S.a, mul(S.u, (h - G.from) / (G.to - G.from) * len(sub(S.b, S.a))));
      D.props = [{ type: 'stick', a: S.a, b: S.b, r: G.r }]; const palm = mul(f.bk, -1);
      D.arm.R = { wrist: add(add(at(G.hi), mul(f.lt, -0.075)), mul(f.bk, off)), pole: add(mul(f.lt, -1), mul(f.ax, 0.7)), hand: { fwd: f.lt, palm: palm, curl: 'grip' }, free: true };
      D.arm.L = { wrist: add(add(at(G.lo), mul(f.lt, 0.075)), mul(f.bk, off)), pole: add(add(mul(f.lt, 1), mul(f.bk, 0.6)), mul(f.ax, -0.2)), hand: { fwd: mul(f.lt, -1), palm: palm, curl: 'grip' }, free: true }; },
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.0, 1.72, 2.0), v(-0.9, 1.7, 2.1)], look: [v(0.64, 1.44, 0), v(0.64, 1.44, 0)], fov: 20, focus: v(0.58, 1.5, 0), lens: 0.003, text: 'KIJ DOTYKA GŁOWY I ŁOPATEK' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(-1.15, 1.25, 1.8), v(-1.05, 1.23, 1.9)], look: [v(0.64, 1.02, 0), v(0.64, 1.02, 0)], fov: 20, focus: v(0.55, 1.0, 0), lens: 0.003, text: 'DOTYKA TEŻ KOŚCI KRZYŻOWEJ' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(2.0, 0.8, 2.3), v(1.9, 0.78, 2.4)], look: [v(0.74, 0.46, 0), v(0.74, 0.46, 0)], fov: 25, focus: v(0.74, 0.53, 0.1), lens: 0.003, text: 'KOLANA LEKKO UGIĘTE' },
      { from: 9.6, to: 13.4, keys: [[0.5, 0], [2.7, 1]], eye: [v(0.45, 1.0, 4.0), v(0.6, 0.97, 4.0)], look: [v(0.74, 0.76, 0), v(0.74, 0.76, 0)], fov: 29, focus: v(0.6, 0.95, 0.1), lens: 0.004, track: 'pelvis', trackOff: [-0.16, 0.02, 0], text: 'SCHODŹ W DÓŁ Z BIODER' },
      { from: 13.4, to: 16.6, keys: [[0, 1]], eye: [v(0.5, 1.3, 2.9), v(0.6, 1.28, 2.9)], look: [v(0.78, 1.08, 0), v(0.78, 1.08, 0)], fov: 29, focus: v(0.8, 1.2, 0), lens: 0.003, cue: 'stick3', text: 'KIJ TRZYMA WSZYSTKIE TRZY PUNKTY' },
      { from: 16.6, to: 21.1, eye: [v(-1.5, 1.45, 2.7), v(-1.15, 1.35, 2.95)], look: [v(0.72, 0.72, 0), v(0.72, 0.72, 0)], fov: 36, focus: v(0.6, 1.0, 0.1), lens: 0.007, title: 'ZGIĘCIE Z BIODER Z KIJEM', muscles: true, then: [2.5, 'WRÓĆ DO STANIA'] }
    ]
  };

  /* Side leg raise, lying (rozciaganie.r_noga_l, r_noga_p; k_odwodzenie level 0): on the right side with the head on the lower arm, the lower leg bent, the upper leg straight in line with the trunk.
     The upper leg goes up slowly to 30 to 40 degrees, toes a little down, and the hip does not roll back. */
  const sideLie = { at: v(0.5, 0.193, 0), pitch: 7.2, roll: -90 };
  const sideSpine = { lumbar: 0, thoracic: 0, neck: [0, -16, 0], head: [0, -8, 0] };
  const sideArms = { L: { wrist: v(0.86, 0.04, -0.3), pole: v(0, 1, -0.3), fwd: v(0.25, 0, -1), palm: v(0, -1, 0) }, R: { flex: 178, out: -10, elbow: 4 } };
  E.r_nogabok = {
    title: 'Unoszenie nogi bokiem', kind: 'keyed', matX: 0.55, poster: 18.08, sides: true, sideRaise: 'L',
    tempo: [1.5, 0.3, 1.5, 0.3], muscles: musclesSide('rozciaganie.r_noga_l', 0, 'L'),
    thumb: { t: 18.08, eye: v(0.4, 0.7, 3.4), look: v(0.4, 0.28, 0), fov: 28 },
    root: sideLie,
    poses: [
      { spine: sideSpine, arm: sideArms, leg: { L: { flex: 0, out: 7, knee: 0, point: 28, turn: 18 }, R: { flex: 48, out: -3, knee: 85, point: 20 } } },
      { spine: sideSpine, arm: sideArms, leg: { L: { flex: 0, out: 42, knee: 0, point: 28, turn: 18 }, R: { flex: 48, out: -3, knee: 85, point: 20 } } }
    ],
    guided: true, reps: 2,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.5, 1.35, 2.7), v(-1.35, 1.3, 2.85)], look: [v(0.35, 0.22, 0), v(0.35, 0.22, 0)], fov: 32, focus: v(0.3, 0.3, 0.1), lens: 0.005, text: 'LEŻYSZ NA BOKU, DOLNA NOGA UGIĘTA' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(0.35, 2.9, 1.7), v(0.4, 2.9, 1.7)], look: [v(0.42, 0.16, 0), v(0.42, 0.16, 0)], fov: 31, focus: v(0.4, 0.3, 0), lens: 0.004, cue: 'level', between: ['shoulderC', 'ankleL'], past: 0.03, text: 'GÓRNA NOGA W LINII TUŁOWIA' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(-1.69, 0.75, 1.34), v(-1.59, 0.73, 1.44)], look: [v(-0.49, 0.24, -0.13), v(-0.49, 0.24, -0.13)], fov: 25, focus: v(-0.4, 0.28, 0), lens: 0.003, cue: 'toes', foot: 'L', text: 'PALCE LEKKO W DÓŁ' },
      { from: 9.6, to: 13.2, keys: [[0.5, 0], [2.7, 1]], eye: [v(0.3, 0.62, 3.3), v(0.35, 0.6, 3.3)], look: [v(0.35, 0.36, 0), v(0.35, 0.36, 0)], fov: 29, focus: v(0.1, 0.4, 0), lens: 0.004, track: 'ankleL', text: 'UNIEŚ NOGĘ DO 40 STOPNI' },
      { from: 13.2, to: 16.4, keys: [[0, 1]], eye: [v(-2.5, 0.8, 0.35), v(-2.45, 0.78, 0.25)], look: [v(0.4, 0.28, 0), v(0.4, 0.28, 0)], fov: 25, focus: v(0.4, 0.3, 0), lens: 0.003, cue: 'stacked', text: 'BIODRO NIE UCIEKA W TYŁ' },
      { from: 16.4, to: 23.6, eye: [v(-1.3, 1.25, -2.9), v(-0.9, 1.1, -3.15)], look: [v(0.33, 0.22, 0), v(0.33, 0.22, 0)], fov: 29, focus: v(0.3, 0.3, 0), lens: 0.005, title: 'UNOSZENIE NOGI BOKIEM', muscles: true, then: [3.6, 'NIC SIĘ NIE BUJA'] }
    ]
  };

  /* The same raise with a two-second stop at the top (rozciaganie.k_odwodzenie level 0). */
  E['r_nogabok-t15-20-15-03'] = lvl(E.r_nogabok, {
    title: 'Unoszenie nogi bokiem z zatrzymaniem', tempo: [1.5, 2, 1.5, 0.3], poster: 19.1, muscles: musclesSide('rozciaganie.k_odwodzenie', 0, 'L'),
    thumb: { t: 19.1, eye: v(0.4, 0.7, 3.4), look: v(0.4, 0.28, 0), fov: 28 },
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-1.5, 1.35, 2.7), v(-1.35, 1.3, 2.85)], look: [v(0.35, 0.22, 0), v(0.35, 0.22, 0)], fov: 32, focus: v(0.3, 0.3, 0.1), lens: 0.005, text: 'LEŻYSZ NA BOKU, DOLNA NOGA UGIĘTA' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(0.35, 2.9, 1.7), v(0.4, 2.9, 1.7)], look: [v(0.42, 0.16, 0), v(0.42, 0.16, 0)], fov: 31, focus: v(0.4, 0.3, 0), lens: 0.004, cue: 'level', between: ['shoulderC', 'ankleL'], past: 0.03, text: 'GÓRNA NOGA W LINII TUŁOWIA' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(-1.69, 0.75, 1.34), v(-1.59, 0.73, 1.44)], look: [v(-0.49, 0.24, -0.13), v(-0.49, 0.24, -0.13)], fov: 25, focus: v(-0.4, 0.28, 0), lens: 0.003, cue: 'toes', foot: 'L', text: 'PALCE LEKKO W DÓŁ' },
      { from: 9.6, to: 13.2, keys: [[0.5, 0], [2.7, 1]], eye: [v(0.3, 0.62, 3.3), v(0.35, 0.6, 3.3)], look: [v(0.35, 0.36, 0), v(0.35, 0.36, 0)], fov: 29, focus: v(0.1, 0.4, 0), lens: 0.004, track: 'ankleL', text: 'UNIEŚ PROSTĄ GÓRNĄ NOGĘ' },
      { from: 13.2, to: 16.4, keys: [[0, 1]], eye: [v(-2.5, 0.8, 0.35), v(-2.45, 0.78, 0.25)], look: [v(0.4, 0.28, 0), v(0.4, 0.28, 0)], fov: 25, focus: v(0.4, 0.3, 0), lens: 0.003, cue: 'stacked', text: 'BIODRA JEDNO NAD DRUGIM' },
      { from: 16.4, to: 21.7, eye: [v(-1.3, 1.25, -2.9), v(-0.9, 1.1, -3.15)], look: [v(0.33, 0.22, 0), v(0.33, 0.22, 0)], fov: 29, focus: v(0.3, 0.3, 0), lens: 0.005, title: 'UNOSZENIE NOGI BOKIEM', muscles: true, then: [[1.5, 'ZATRZYMAJ 2 SEKUNDY'], [3.5, 'WOLNO OPUŚĆ NOGĘ']] }
    ]
  });

  /* Leg lowering, lying (rozciaganie.k_opuszczanie): one leg is held up on the band, the other goes down slowly toward the floor and comes back.
     Level 0 lowers it with the knee bent, level 1 with the knee straight. The pelvis and the lower back do not move. */
  const heldUp = { flex: 72, knee: 0, point: 0 }, heldHands = strapHand(0.67, 0.335);
  E.k_opuszczanie_zgieta = {
    title: 'Opuszczanie zgiętej nogi na leżąco', kind: 'keyed', matX: 0.45, poster: 17.18, legLower: 'R', band: footBand('L'), fists: true, blackBand: true,
    tempo: [3, 0.3, 2, 0.5], muscles: musclesOne('rozciaganie.k_opuszczanie', 0, 'R', ['brzuch']),
    thumb: { t: 17.18, eye: v(0.2, 0.9, 3.6), look: v(0.35, 0.42, 0), fov: 28 },
    root: SUPINE,
    poses: [
      { spine: supSpine, arm: heldHands, leg: { L: heldUp, R: { flex: 90, knee: 90, point: 10 } } },
      { spine: supSpine, arm: heldHands, leg: { L: heldUp, R: { flex: 42, knee: 90, point: 10 } } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(-1.2, 1.35, 2.9), v(-1.0, 1.3, 3.0)], look: [v(0.35, 0.36, 0), v(0.35, 0.36, 0)], fov: 32, focus: v(0.4, 0.4, 0.1), lens: 0.005, text: 'JEDNA NOGA W GÓRZE NA GUMIE' },
      { from: 3.4, to: 7.4, keys: [[0.4, 0], [3.4, 1]], eye: [v(0.3, 0.6, -3.7), v(0.4, 0.58, -3.7)], look: [v(0.4, 0.36, 0), v(0.4, 0.36, 0)], fov: 28, focus: v(0.4, 0.3, -0.1), lens: 0.004, track: 'kneeR', text: 'OPUSZCZAJ WOLNO ZGIĘTĄ NOGĘ' },
      { from: 7.4, to: 11, keys: [[0.3, 1], [2.3, 0], [3.5, 0.6]], eye: [v(0.1, 0.42, -2.2), v(0.18, 0.41, -2.2)], look: [v(0.16, 0.17, 0), v(0.16, 0.17, 0)], fov: 30, focus: v(0, 0.12, -0.1), lens: 0.003, cue: 'back', text: 'KRZYŻ NIE ZMIENIA POŁOŻENIA' },
      { from: 11, to: 14, keys: [[0, 0]], eye: [v(1.0, 1.15, -1.5), v(0.9, 1.15, -1.55)], look: [v(0.26, 0.08, 0), v(0.26, 0.08, 0)], fov: 31, focus: v(0.3, 0.2, 0), lens: 0.003, text: 'TRZYMAJ ŻEBRA W DOLE' },
      { from: 14, to: 19.8, eye: [v(-1.5, 1.35, 2.7), v(-1.1, 1.2, 2.95)], look: [v(0.35, 0.36, 0), v(0.35, 0.34, 0)], fov: 31, focus: v(0.4, 0.4, 0.1), lens: 0.007, title: 'OPUSZCZANIE ZGIĘTEJ NOGI', muscles: true, then: [3.3, 'UNIEŚ NOGĘ Z POWROTEM'] }
    ]
  };
  E.k_opuszczanie = lvl(E.k_opuszczanie_zgieta, {
    title: 'Opuszczanie nogi na leżąco', muscles: musclesOne('rozciaganie.k_opuszczanie', 1, 'R', ['brzuch']),
    poses: [
      { spine: supSpine, arm: heldHands, leg: { L: heldUp, R: { flex: 72, knee: 0, point: 10 } } },
      { spine: supSpine, arm: heldHands, leg: { L: heldUp, R: { flex: -2, knee: 0, point: 10 } } }
    ],
    guided: true, poster: 17.18, reps: 1,
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(-1.2, 1.35, 2.9), v(-1.0, 1.3, 3.0)], look: [v(0.35, 0.36, 0), v(0.35, 0.36, 0)], fov: 32, focus: v(0.4, 0.4, 0.1), lens: 0.005, text: 'JEDNA NOGA W GÓRZE NA GUMIE' },
      { from: 3.4, to: 7.4, keys: [[0.4, 0], [3.4, 1]], eye: [v(0.3, 0.6, -3.7), v(0.4, 0.58, -3.7)], look: [v(0.4, 0.36, 0), v(0.4, 0.36, 0)], fov: 28, focus: v(0.4, 0.3, -0.1), lens: 0.004, track: 'ankleR', text: 'OPUSZCZAJ WOLNO PROSTĄ NOGĘ' },
      { from: 7.4, to: 11, keys: [[0.3, 1], [2.3, 0], [3.5, 0.6]], eye: [v(0.1, 0.42, -2.2), v(0.18, 0.41, -2.2)], look: [v(0.16, 0.17, 0), v(0.16, 0.17, 0)], fov: 30, focus: v(0, 0.12, -0.1), lens: 0.003, cue: 'back', text: 'KRZYŻ NIE ZMIENIA POŁOŻENIA' },
      { from: 11, to: 14, keys: [[0, 0]], eye: [v(1.0, 1.15, -1.5), v(0.9, 1.15, -1.55)], look: [v(0.26, 0.08, 0), v(0.26, 0.08, 0)], fov: 31, focus: v(0.3, 0.2, 0), lens: 0.003, text: 'TRZYMAJ ŻEBRA W DOLE' },
      { from: 14, to: 19.8, eye: [v(-1.5, 1.35, 2.7), v(-1.1, 1.2, 2.95)], look: [v(0.35, 0.36, 0), v(0.35, 0.34, 0)], fov: 31, focus: v(0.4, 0.4, 0.1), lens: 0.007, title: 'OPUSZCZANIE PROSTEJ NOGI', muscles: true, then: [3.3, 'UNIEŚ NOGĘ Z POWROTEM'] }
    ]
  });

  /* Roller under the front of the thigh (rozciaganie.r_walek): face down on the elbows, the roller under the left thigh just above the knee,
     the right leg bent and set down with its knee out to the side, off the roller. The body travels slowly back until the roller is at the groin, stops there, and comes back.
     A roller that rolls goes half as far as the body that lies on it, so the body moves twice the way the roller covers on the thigh. */
  const ROLL = { x0: 0.59, travel: -0.25, hipX: 0.95, y: [0.2177, 0.2283], z: 0.15 };   // where the roller starts, how far it rolls, where the hips start and how high they are at each end
  const PRONE = 0.262, proneReach = Math.sqrt(B.upper * B.upper - (PRONE - 0.0465) * (PRONE - 0.0465));   // the chest hangs low: the elbows rest on the floor a little ahead of the shoulders, so the lower back stays flat
  const pronePitch = y => Math.asin((PRONE - y) / B.spine) * 180 / Math.PI;
  const proneArm = x => ({ wrist: v(x + 0.498 + proneReach + 0.2618, 0.0412, 0.14), pole: v(0, -1, 0), fwd: v(1, 0, -0.2), palm: v(0, -1, 0) });
  const proneLegs = y => ({ L: { flex: -pronePitch(y), knee: 4, point: 50 }, R: { flex: 27, out: 112, knee: 90, point: 40, turn: -74.8 } });
  E.r_walek = {
    title: 'Wałek pod przód uda', kind: 'keyed', matX: 0.62, poster: 20, sides: true, rollerThigh: 'L',
    /* the knee set down beside the body: a bent hip opens further to the side than a straight one, and a thigh that points sideways and a little toward the head
       reads as a large forward angle in the general measure, which counts forward lift first */
    limits: { hipOut: [-30, 60], hip: [-20, 160] },
    boxes: J => [ROLLER(ROLL.x0 + ROLL.travel * J.k, ROLL.z, 0.2)],
    /* the thigh is not a straight tube: the hips rise and sink by a few millimetres so that it stays on the roller all the way */
    after(D, J) { J.props = []; const P = prims(J), g = under(P.slice(0, P.groups[0].to), ROLL.x0 + ROLL.travel * D.k, J.hipL[2]) - 0.15; if (Math.abs(g) < 0.03) { D.root.at = add(D.root.at, [0, -g, 0]); const p = pronePitch(D.root.at[1]); D.root.f = frame(p, 0, 0); D.leg.L.flex = -p; }
      /* the knee set down to the side stays on the floor: its hip gives as the hips rise and sink */
      if (E.r_walek.noKneeFit) return;
      let lo = 15, hi = 45; for (let i = 0; i < 12; i++) { D.leg.R.flex = (lo + hi) / 2; const J2 = build(D); J2.props = []; const P2 = prims(J2), kn = under(P2.slice(0, P2.groups[0].to), J2.kneeR[0], J2.kneeR[2]); if (kn > 0.002) lo = D.leg.R.flex; else hi = D.leg.R.flex; } },
    tempo: [6, 2, 6, 0.5], reps: 1, muscles: musclesSide('rozciaganie.r_walek', 0, 'L'),
    thumb: { t: 20, eye: v(0.6, 0.8, 3.8), look: v(0.6, 0.25, 0), fov: 28 },
    root: { at: [v(ROLL.hipX, ROLL.y[0], 0), v(ROLL.hipX + 2 * ROLL.travel, ROLL.y[1], 0)], pitch: [pronePitch(ROLL.y[0]), pronePitch(ROLL.y[1])] },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: -4, head: -4 }, arm: proneArm(ROLL.hipX), leg: proneLegs(ROLL.y[0]) },
      { spine: { lumbar: 0, thoracic: 0, neck: -4, head: -4 }, arm: proneArm(ROLL.hipX + 2 * ROLL.travel), leg: proneLegs(ROLL.y[1]) }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(2.9, 1.1, 2.2), v(2.75, 1.05, 2.35)], look: [v(1.05, 0.1, 0), v(1.05, 0.1, 0)], fov: 34, focus: v(1.3, 0.2, 0.1), lens: 0.005, text: 'LEŻYSZ PRZODEM NA ŁOKCIACH' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(-0.06, 0.75, 1.9), v(0.04, 0.72, 1.95)], look: [v(0.34, 0.14, 0.1), v(0.34, 0.14, 0.1)], fov: 28, focus: v(0.55, 0.2, 0.1), lens: 0.003, text: 'WAŁEK TUŻ NAD KOLANEM' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(0.3, 2.4, -2.1), v(0.4, 2.4, -2.1)], look: [v(0.85, 0.05, -0.15), v(0.85, 0.05, -0.15)], fov: 30, focus: v(1.0, 0.1, -0.4), lens: 0.004, cue: 'square', knees: ['R'], text: 'DRUGIE KOLANO ODSTAW W BOK' },
      { from: 9.6, to: 12.8, keys: [[0, 0]], eye: [v(-1.9, 0.65, 0.25), v(-1.85, 0.63, 0.1)], look: [v(0.9, 0.2, -0.05), v(0.9, 0.2, -0.05)], fov: 24, focus: v(0.95, 0.25, 0), lens: 0.003, cue: 'level', between: ['hipL', 'hipR'], past: 0.5, text: 'BIODRA RÓWNO, TWARZ DO PODŁOGI' },
      { from: 12.8, to: 27.3, eye: [v(0.05, 0.5, 3.2), v(0.35, 0.45, 3.2)], look: [v(0.6, 0.1, 0), v(0.6, 0.1, 0)], fov: 34, focus: v(0.5, 0.2, 0.1), lens: 0.004, title: 'WAŁEK POD PRZÓD UDA', muscles: true, then: [[2.6, 'WOLNO AŻ DO PACHWINY'], [6, 'ZATRZYMAJ POD PACHWINĄ'], [8.2, 'WOLNO Z POWROTEM']] }
    ]
  };

  /* Adductors on all fours (rozciaganie.k_rock): one leg straight out to the side with its foot on the floor; the hips go slowly back toward the heels and return, the back stays flat.
     The hips turn about the knee that is on the floor, so that knee does not slide. */
  const ROCK = { knee: v(0.5, 0.0605, 0), back: 36, pitch: [11.5, 10.5] };
  const rockRoot = k => { const a = ROCK.back * k * Math.PI / 180; return v(ROCK.knee[0] - B.thigh * Math.sin(a), ROCK.knee[1] + B.thigh * Math.cos(a), 0); };
  const palmsDown = { wrist: v(0.99, HAND.wristY, 0.19), pole: v(-1, 0.2, 0), fwd: v(Math.cos(HAND.yaw * Math.PI / 180), 0, Math.sin(HAND.yaw * Math.PI / 180)) };
  E.k_rock = {
    title: 'Przywodziciele w klęku podpartym', kind: 'keyed', matX: 0.55, poster: 19.6, rockBack: 'L', sides: true,
    /* the leg out to the side is opened wide at the hip, and the general measure reads a thigh that points sideways and a little toward the head as a large forward angle */
    limits: { hipOut: [-30, 70], hip: [-20, 165] },
    tempo: [3, 4, 3, 1], reps: 1, muscles: musclesSide('rozciaganie.k_rock', 0, 'L'),
    thumb: { t: 19.6, eye: v(1.6, 1.0, 3.3), look: v(0.5, 0.3, 0.2), fov: 30 },
    root: { at: [rockRoot(0), rockRoot(1)], pitch: ROCK.pitch },
    after(D) { D.root.at = rockRoot(D.k); },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: -9, head: -4 }, arm: palmsDown, leg: { L: { ankle: v(0.478, 0.108, 0.858), pole: v(0, 1, 0.2), foot: { flat: v(1, 0, 0) } }, R: { ankle: v(0.0805, 0.04, 0.095), pole: v(1, -0.6, 0), foot: instep } } },
      { spine: { lumbar: 0, thoracic: 0, neck: -9, head: -4 }, arm: {}, leg: { L: {}, R: {} } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(3.1, 1.35, 1.7), v(2.95, 1.3, 1.9)], look: [v(0.5, 0.2, 0.2), v(0.5, 0.2, 0.2)], fov: 32, focus: v(0.6, 0.3, 0.3), lens: 0.005, text: 'JEDNA NOGA PROSTO W BOK' },
      { from: 3.4, to: 6.6, keys: [[0, 0]], eye: [v(1.7, 0.6, 2.2), v(1.6, 0.58, 2.3)], look: [v(0.5, 0.1, 0.75), v(0.5, 0.1, 0.75)], fov: 27, focus: v(0.5, 0.08, 0.85), lens: 0.003, cue: 'heel', foot: 'L', text: 'CAŁA STOPA NA PODŁODZE' },
      { from: 6.6, to: 11, keys: [[0.5, 0], [3.5, 1]], eye: [v(0.6, 0.62, -3.1), v(0.5, 0.6, -3.1)], look: [v(0.45, 0.28, 0), v(0.45, 0.28, 0)], fov: 30, focus: v(0.4, 0.4, 0), lens: 0.004, track: 'pelvis', trackOff: [0, 0.02, -0.16], text: 'COFAJ BIODRA W STRONĘ PIĘT' },
      { from: 11, to: 14.2, keys: [[0, 1]], eye: [v(0.25, 0.75, -2.6), v(0.35, 0.73, -2.6)], look: [v(0.45, 0.32, 0), v(0.45, 0.32, 0)], fov: 30, focus: v(0.4, 0.45, 0), lens: 0.004, cue: 'spine', text: 'PLECY SĄ CAŁY CZAS PŁASKIE' },
      { from: 14.2, to: 31.2, eye: [v(2.95, 0.5, 1.5), v(2.8, 0.45, 1.8)], look: [v(0.5, 0.22, 0.25), v(0.5, 0.21, 0.25)], fov: 29, focus: v(0.6, 0.3, 0.3), lens: 0.006, title: 'PRZYWODZICIELE W KLĘKU PODPARTYM', muscles: true, stay: 6, then: [[7.1, 'WRÓĆ TĄ SAMĄ DROGĄ'], [11, 'NA KOŃCU ZOSTAŃ Z TYŁU']] }
    ]
  };

  /* The frog (rozciaganie.k_rock level 1): both knees wide apart on the floor, shins parallel, forearms on the floor; the hips go slowly back and return, the back stays flat.
     The knees, the feet and the elbows stay where they are: the hips ride on the thighs and the shoulders on the upper arms. */
  const FROG = { kneeX: 0.5, kneeY: 0.0605, kneeZ: 0.42, back: 0.2, elbow: v(1.0, 0.0465, B.shW) };
  const frogRoot = k => { const b = FROG.back * k, w = FROG.kneeZ - B.hipW; return v(FROG.kneeX - b, FROG.kneeY + Math.sqrt(B.thigh * B.thigh - w * w - b * b), 0); };
  const frogPitch = at => { let lo = -25, hi = 40; for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2, a = p * Math.PI / 180, sy = at[1] + B.spine * Math.sin(a), sx = at[0] + B.spine * Math.cos(a);
      /* the shoulder ends one upper arm away from the elbow: a steeper trunk carries it higher and further back */
      if (Math.hypot(sx - FROG.elbow[0], sy - FROG.elbow[1]) < B.upper) lo = p; else hi = p; } return (lo + hi) / 2; };
  const frogLeg = { ankle: v(FROG.kneeX - 0.4195, 0.04, FROG.kneeZ), pole: v(0, -0.7, 1), foot: instep };
  const frogArm = { wrist: v(FROG.elbow[0] + B.fore, 0.04, B.shW), pole: v(0, -1, 0), fwd: v(1, 0, 0), palm: v(0, -1, 0) };
  E.k_zaba = {
    title: 'Żaba', kind: 'keyed', matX: 0.6, poster: 19.8, frog: true,
    /* both hips are opened wide; the general measure reads a thigh that points sideways as a large forward angle */
    limits: { hip: [-20, 155] },
    tempo: [3, 4, 3, 1], reps: 1, muscles: musclesOf('rozciaganie.k_rock', 1),
    thumb: { t: 19.8, eye: v(1.9, 1.0, 3.0), look: v(0.6, 0.25, 0), fov: 30 },
    root: { at: [frogRoot(0), frogRoot(1)], pitch: [frogPitch(frogRoot(0)), frogPitch(frogRoot(1))] },
    after(D, J) { D.root.at = frogRoot(D.k); D.root.f = frame(frogPitch(D.root.at), 0, 0);
      for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1, hip = add(D.root.at, [0, 0, s * B.hipW]); D.leg[S].pole = sub([FROG.kneeX, FROG.kneeY, s * FROG.kneeZ], hip); } },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: -10, head: -4 }, arm: frogArm, leg: frogLeg },
      { spine: { lumbar: 0, thoracic: 0, neck: -10, head: -4 }, arm: {}, leg: {} }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(-1.5, 1.7, 1.9), v(-1.4, 1.65, 2.1)], look: [v(0.5, 0.14, 0), v(0.5, 0.14, 0)], fov: 33, focus: v(0.4, 0.3, 0.2), lens: 0.005, text: 'KOLANA SZEROKO NA BOKI' },
      { from: 3.4, to: 6.8, keys: [[0, 0]], eye: [v(-2.2, 1.7, 0.15), v(-2.15, 1.7, 0)], look: [v(0.3, 0.06, 0), v(0.3, 0.06, 0)], fov: 30, focus: v(0.2, 0.05, 0), lens: 0.003, cue: 'shins', text: 'GOLENIE RÓWNOLEGLE DO SIEBIE' },
      { from: 6.8, to: 10, keys: [[0, 0]], eye: [v(2.8, 0.75, 1.3), v(2.7, 0.72, 1.45)], look: [v(0.95, 0.16, 0), v(0.95, 0.16, 0)], fov: 28, focus: v(1.0, 0.1, 0.1), lens: 0.003, text: 'OPRZYJ PRZEDRAMIONA NA PODŁODZE' },
      { from: 10, to: 14.4, keys: [[0.5, 0], [3.5, 1]], eye: [v(0.7, 0.6, 3.1), v(0.6, 0.57, 3.1)], look: [v(0.55, 0.2, 0), v(0.55, 0.2, 0)], fov: 28, focus: v(0.5, 0.3, 0.3), lens: 0.004, track: 'pelvis', trackOff: [0, 0.16, 0.1], text: 'COFAJ BIODRA Z PŁASKIMI PLECAMI' },
      { from: 14.4, to: 25.4, eye: [v(2.95, 0.5, 0.8), v(2.8, 0.45, 1.1)], look: [v(0.55, 0.17, 0), v(0.55, 0.16, 0)], fov: 29, focus: v(0.6, 0.3, 0.3), lens: 0.006, title: 'ŻABA', muscles: true, then: [7.1, 'WRÓĆ TĄ SAMĄ DROGĄ'] }
    ]
  };

  /* Horse stance (rozciaganie.k_kon level 1): feet very wide and turned a little out; the hips sink low, the knees go out over the feet, the back stays straight. Then a hold. */
  const wideFoot = z => ({ ankle: v(0.75, 0.108, z), pole: v(0.55, 0, 1), foot: { flat: v(0.94, 0, 0.34) } });
  E.k_kon = {
    title: 'Pozycja jeźdźca', kind: 'keyed', matX: 0.72, poster: 16.32, standing: true, horse: true,
    tempo: HOLD, muscles: musclesOf('rozciaganie.k_kon', 1),
    thumb: { t: 16.32, eye: v(4.6, 1.0, 1.2), look: v(0.7, 0.62, 0), fov: 27 },
    root: { at: [v(0.75, 0.89, 0), v(0.66, 0.56, 0)], pitch: [90, 80] },
    limits: { hipOut: [-30, 63] },   // a very wide stance: the knees stay out over the feet only if the hips open this far
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 8, out: 9, elbow: 10 }, leg: wideFoot(0.45) },
      { spine: { lumbar: 2, thoracic: 2, neck: -10, head: -2 }, arm: { flex: 84, out: 4, elbow: 12 }, leg: {} }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(4.4, 1.35, 1.9), v(4.2, 1.3, 2.2)], look: [v(0.7, 0.66, 0), v(0.7, 0.66, 0)], fov: 32, focus: v(0.8, 0.8, 0.1), lens: 0.005, text: 'STAŃ BARDZO SZEROKO' },
      { from: 3.2, to: 6.6, keys: [[0, 0]], eye: [v(3.0, 2.2, 0.1), v(2.95, 2.2, 0)], look: [v(1.12, 0, 0), v(1.12, 0, 0)], fov: 35, focus: v(0.85, 0.05, 0), lens: 0.003, cue: 'toeout', text: 'STOPY LEKKO NA ZEWNĄTRZ' },
      { from: 6.6, to: 10.2, keys: [[0.5, 0], [2.6, 1]], eye: [v(4.5, 0.95, 0.5), v(4.4, 0.9, 0.3)], look: [v(0.7, 0.42, 0), v(0.7, 0.42, 0)], fov: 29, focus: v(0.8, 0.5, 0.1), lens: 0.004, track: ['kneeL', 'kneeR'], text: 'ZEJDŹ NISKO, KOLANA NAD STOPY' },
      { from: 10.2, to: 13.4, keys: [[0, 1]], eye: [v(-2.0, 0.95, 2.6), v(-1.8, 0.92, 2.75)], look: [v(0.66, 0.6, 0), v(0.66, 0.6, 0)], fov: 31, focus: v(0.66, 0.8, 0), lens: 0.004, cue: 'spine', text: 'PLECY ZOSTAJĄ PROSTE' },
      { from: 13.4, to: 18.4, eye: [v(4.3, 1.35, 2.4), v(4.0, 1.2, 2.8)], look: [v(0.7, 0.58, 0), v(0.7, 0.56, 0)], fov: 31, focus: v(0.8, 0.7, 0.1), lens: 0.006, title: 'POZYCJA JEŹDŹCA', muscles: true, then: [2.6, 'ODDYCHAJ SPOKOJNIE'] }
    ]
  };

  /* Shallow side lunge with support (rozciaganie.k_kon level 0): a wide stance, one hand on the back of a chair in front; the weight goes onto the left leg,
     which bends a little with its heel down, while the right leg stays straight. The back stays straight. */
  const CHAIR_FRONT = (xb, top) => [   /* a chair in front of the figure, its back toward it at x = xb */
    { c: v(xb + 0.2, top - 0.02, 0), h: v(0.215, 0.02, 0.215), r: 0.012 }, { c: v(xb, top + 0.235, 0), h: v(0.015, 0.215, 0.2), r: 0.012 },
    { c: v(xb + 0.01, (top - 0.04) / 2, -0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(xb + 0.01, (top - 0.04) / 2, 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 },
    { c: v(xb + 0.39, (top - 0.04) / 2, -0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(xb + 0.39, (top - 0.04) / 2, 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }
  ];
  const lungeFoot = { ankle: v(0.75, 0.108, 0.36), pole: v(0.8, 0, 1), foot: { flat: v(0.97, 0, 0.24) } };
  E.k_wykrok = {
    title: 'Płytki wykrok w bok z podporą', kind: 'keyed', matX: 0.72, poster: 16.12, standing: true, sideLunge: 'L', sides: true, boxes: CHAIR_FRONT(1.04, 0.48), railTop: 0.93,
    tempo: HOLD, muscles: musclesOne('rozciaganie.k_kon', 0, 'L'),
    thumb: { t: 16.12, eye: v(4.4, 1.1, 1.6), look: v(0.8, 0.75, 0), fov: 28 },
    root: { at: [v(0.75, 0.9225, 0), v(0.72, 0.8745, 0.12)], pitch: [90, 86] },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 6, out: 8, elbow: 10 }, R: { wrist: v(1.0, 0.972, 0.04), pole: v(-0.3, -1, 0.6), fwd: v(1, 0, 0), palm: v(0, -1, 0) } }, leg: lungeFoot },
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 6, out: 8, elbow: 10 }, R: {} }, leg: {} }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(-2.3, 1.45, 2.6), v(-2.45, 1.4, 2.4)], look: [v(0.8, 0.66, 0), v(0.8, 0.66, 0)], fov: 33, focus: v(0.8, 0.9, 0), lens: 0.005, text: 'STAŃ SZEROKO, DŁOŃ NA OPARCIU' },
      { from: 3.2, to: 6.8, keys: [[0.5, 0], [2.5, 1]], eye: [v(-3.6, 1.0, 0.3), v(-3.6, 0.95, 0.1)], look: [v(0.8, 0.52, 0.05), v(0.8, 0.52, 0.05)], fov: 27, focus: v(0.7, 0.7, 0.1), lens: 0.004, track: 'pelvis', trackOff: [-0.15, 0.03, 0], text: 'PRZENIEŚ CIĘŻAR NA JEDNĄ NOGĘ' },
      { from: 6.8, to: 10, keys: [[0, 1]], eye: [v(-1.1, 0.5, 1.7), v(-1.0, 0.48, 1.8)], look: [v(0.72, 0.2, 0.34), v(0.72, 0.2, 0.34)], fov: 27, focus: v(0.72, 0.1, 0.38), lens: 0.003, cue: 'heel', foot: 'L', text: 'PIĘTA UGIĘTEJ NOGI NA PODŁODZE' },
      { from: 10, to: 13.2, keys: [[0, 1]], eye: [v(-3.0, 0.8, -0.9), v(-2.95, 0.78, -1.05)], look: [v(0.75, 0.4, -0.05), v(0.75, 0.4, -0.05)], fov: 26, focus: v(0.75, 0.5, -0.2), lens: 0.003, cue: 'level', between: ['hipR', 'ankleR'], past: 0.02, text: 'DRUGA NOGA ZOSTAJE PROSTA' },
      { from: 13.2, to: 18.2, eye: [v(-2.8, 1.25, 2.4), v(-3.0, 1.15, 1.9)], look: [v(0.8, 0.7, 0.05), v(0.8, 0.68, 0.05)], fov: 33, focus: v(0.8, 0.8, 0.1), lens: 0.005, title: 'PŁYTKI WYKROK W BOK Z PODPORĄ', muscles: true, then: [2.6, 'PLECY ZOSTAJĄ PROSTE'] }
    ]
  };

  /* Cossack squat (rozciaganie.k_kon level 2): from a very wide stance the body goes slowly down onto one leg, heel on the floor; the other leg stays straight
     and turns on its heel until the toes point up. Then the same to the other side. The back stays straight. */
  const KOZ = { z: 0.55, top: v(0.75, 0.835, 0), low: v(0.52, 0.47, 0.26), heelY: 0.11, pitch: [90, 64] };
  const kozFoot = { ankle: v(0.75, 0.108, KOZ.z), pole: v(1.6, 0, 1), foot: { flat: v(0.94, 0, 0.34) } };
  E.k_kozak = {
    title: 'Przysiad kozacki', kind: 'keyed', matX: 0.72, poster: 17.4, standing: true, alternate: true, cossack: true,
    limits: { hipOut: [-30, 69], hip: [-20, 135] },   // the straight leg lies far out to the side; the hip of the bent leg folds as far as a deep squat needs
    tempo: [2.5, 1.5, 2, 0.5], muscles: musclesOf('rozciaganie.k_kon', 2),
    thumb: { t: 17.4, eye: v(4.6, 1.0, 0.8), look: v(0.7, 0.5, 0), fov: 28 },
    root: { at: [KOZ.top, KOZ.low], pitch: KOZ.pitch },
    after(D, J) { const s = D.moving === 'L' ? 1 : -1, O = D.moving === 'L' ? 'R' : 'L', k = D.k, e = k * k * (3 - 2 * k), reach = 0.858;
      /* the straight leg: its heel stays where it was, the sole ends square to the leg and the toes point up */
      const a0 = [0.75, 0.108, -s * KOZ.z], a1 = [0.75 - 0.03, KOZ.heelY, -s * (KOZ.z + 0.035)]; let an = mix(a0, a1, e);
      /* the hips go down as far as that leg, kept straight, lets them */
      const place = () => { const x = KOZ.top[0] + (KOZ.low[0] - KOZ.top[0]) * k, z = s * KOZ.low[2] * k, dx = x - an[0], dz = z - s * B.hipW - an[2]; D.root.at = [x, an[1] + Math.sqrt(reach * reach - dx * dx - dz * dz), z]; };
      place(); const hip = add(D.root.at, [0, 0, -s * B.hipW]), ax = norm(sub(an, hip));
      const f0 = [0.94, 0, -s * 0.34], up = [0, 1, 0], e1 = norm(mix(f0, norm(sub(up, mul(ax, dot(up, ax)))), e)), n0 = norm(mix([0, -1, 0], ax, e)), n = norm(sub(n0, mul(e1, dot(n0, e1))));
      /* the turned foot is set down exactly: whatever part of the heel is lowest touches the floor */
      for (let i = 0; i < 3; i++) { D.leg[O] = { ankle: an, pole: mix([1.6, 0, -s], [0.3, 1, 0], e), foot: { set: { e1: e1, n: n, toe: e1 } } }; const J2 = build(D); J2.props = []; const P2 = prims(J2), g = P2.groups[O === 'L' ? 3 : 4], low = Math.min(...P2.slice(g.from, g.to).map(q => Math.min(q[1] - q[6], q[4] - q[7])));
        an = add(an, [0, 0.0005 - low, 0]); place(); }
      D.leg[O].ankle = an; },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 8, out: 9, elbow: 10 }, leg: kozFoot },
      { spine: { lumbar: 2, thoracic: 2, neck: -20, head: -6 }, arm: { flex: 100, out: 4, elbow: 12 }, leg: {} }
    ],
    guided: true, reps: 2,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(4.5, 1.3, 1.9), v(4.3, 1.25, 2.2)], look: [v(0.7, 0.66, 0), v(0.7, 0.66, 0)], fov: 32, focus: v(0.8, 0.8, 0.1), lens: 0.005, text: 'STAŃ W SZEROKIM ROZKROKU' },
      { from: 3.2, to: 7.2, keys: [[0.5, 0], [3.2, 1]], eye: [v(4.6, 1.0, 0.5), v(4.5, 0.95, 0.3)], look: [v(0.7, 0.5, 0.05), v(0.7, 0.5, 0.05)], fov: 29, focus: v(0.8, 0.6, 0.1), lens: 0.004, track: 'pelvis', trackOff: [0.13, 0, 0], text: 'SCHODŹ WOLNO NA JEDNĄ NOGĘ' },
      { from: 7.2, to: 10.4, keys: [[0, 1]], eye: [v(2.2, 0.5, 1.9), v(2.1, 0.48, 2.0)], look: [v(0.72, 0.14, 0.5), v(0.72, 0.14, 0.5)], fov: 28, focus: v(0.75, 0.1, 0.55), lens: 0.003, cue: 'heel', foot: 'L', text: 'PIĘTA UGIĘTEJ NOGI NA PODŁODZE' },
      { from: 10.4, to: 14, keys: [[0.3, 0.35], [2.5, 1]], eye: [v(2.3, 0.55, -1.5), v(2.25, 0.55, -1.6)], look: [v(0.72, 0.16, -0.48), v(0.72, 0.16, -0.48)], fov: 27, focus: v(0.75, 0.2, -0.55), lens: 0.003, track: 'toeR', text: 'PROSTA NOGA Z PALCAMI W GÓRĘ' },
      { from: 14, to: 27, eye: [v(4.4, 1.3, 2.2), v(4.1, 1.15, 2.6)], look: [v(0.7, 0.5, 0), v(0.7, 0.48, 0)], fov: 31, focus: v(0.8, 0.6, 0.1), lens: 0.006, title: 'PRZYSIAD KOZACKI', muscles: true, then: [6.5, 'PRZECHODŹ Z NOGI NA NOGĘ'] }
    ]
  };

  /* 90/90 sit with transitions (rozciaganie.k_9090): sitting with both knees bent at right angles and dropped to one side, one leg in front and one to the side.
     The feet stay where they are and turn on their heels; both knees go slowly over to the other side and back. The trunk stays tall: the hips do the moving.
     Level 0 leans on the hands behind the body, level 1 does it without them. */
  const NN = { hip: v(0.4, 0.1248, 0), foot: v(0.94, 0.07, 0.435), drop: 95 };   // where the hips sit, where a heel rests, how far from upright the knees swing
  const nnAfter = (D, J) => { const th = (2 * D.k - 1) * NN.drop * Math.PI / 180;   // from all the way to the left to all the way to the right
    for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1, hip = add(D.root.at, [0, 0, s * B.hipW]); let an = [NN.foot[0], NN.foot[1], s * NN.foot[2]];
      const ax = norm(sub(an, hip)), side = norm(cross(ax, [0, 1, 0])), upp = cross(side, ax), pole = add(mul(upp, Math.cos(th)), mul(side, Math.sin(th)));
      for (let i = 0; i < 3; i++) { const knee = ik2(hip, an, B.thigh, B.shin, pole), sh = norm(sub(an, knee)), t = norm(sub(knee, hip)), h = norm(cross(t, sh)); let e1 = norm(cross(h, sh)); if (dot(e1, t) < 0) e1 = mul(e1, -1);
        D.leg[S] = { ankle: an, pole: pole, foot: { set: { e1: e1, n: sh, toe: e1 } } };
        /* each foot is set down exactly: whatever part of it is lowest touches the floor */
        const J2 = build(D); J2.props = []; const P2 = prims(J2), g = P2.groups[S === 'L' ? 3 : 4], low = Math.min(...P2.slice(g.from, g.to).map(q => Math.min(q[1] - q[6], q[4] - q[7]))); an = add(an, [0, 0.0005 - low, 0]); }
      D.leg[S].ankle = an; } };
  E.k_9090 = {
    title: 'Siad 90/90 z przejściami', kind: 'keyed', matX: 0.6, poster: 0.1, sit9090: true,
    /* each thigh swings from lying out to one side, over the top, to lying across the front: the general measure, made for a thigh that lifts forward first, reads those places as large angles */
    limits: { hip: [-20, 165], hipOut: [-55, 75] },
    tempo: [2.5, 0.5, 2.5, 0.5], muscles: faintly(musclesOf('rozciaganie.k_9090', 1), ['przywodziciele']),
    thumb: { t: 0.1, eye: v(3.4, 1.3, 2.2), look: v(0.6, 0.35, 0), fov: 28 },
    root: { at: NN.hip, pitch: 93 }, after: nnAfter,
    poses: [
      { spine: { lumbar: 2, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 62, out: 6, elbow: 24 }, leg: { ankle: NN.foot, pole: v(0, 1, 0), foot: { flat: v(1, 0, 0) } } },
      { spine: { lumbar: 2, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 62, out: 6, elbow: 24 }, leg: {} }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 6.2, keys: [[0, 0]], eye: [v(1.75, 3.0, 0.5), v(1.7, 3.0, 0.65)], look: [v(0.76, 0.05, 0), v(0.76, 0.05, 0)], fov: 30, focus: v(0.7, 0.15, 0.1), lens: 0.004, text: 'JEDNA NOGA Z PRZODU, DRUGA Z BOKU', then: [2.7, 'OBA KOLANA POD KĄTEM PROSTYM'], cue: 'square', cueFrom: 2.7 },
      { from: 6.2, to: 10.4, keys: [[0.7, 0], [3.4, 1]], eye: [v(2.9, 1.9, 0.35), v(2.8, 1.9, 0.1)], look: [v(0.72, 0.1, 0), v(0.72, 0.1, 0)], fov: 32, focus: v(0.8, 0.3, 0), lens: 0.004, track: ['kneeL', 'kneeR'], text: 'PRZENIEŚ OBA KOLANA NA DRUGĄ STRONĘ' },
      { from: 10.4, to: 14.2, keys: [[0.3, 1], [3.3, 0]], eye: [v(0.25, 0.75, 3.1), v(0.45, 0.72, 3.1)], look: [v(0.52, 0.36, 0), v(0.52, 0.36, 0)], fov: 28, focus: v(0.45, 0.5, 0), lens: 0.004, cue: 'spine', text: 'SIEDŹ WYSOKO BEZ PODPIERANIA RĘKAMI' },
      { from: 14.2, to: 20.2, eye: [v(-2.95, 1.25, 0.35), v(-2.85, 1.15, 0.85)], look: [v(0.6, 0.18, 0), v(0.6, 0.17, 0)], fov: 29.5, focus: v(0.4, 0.3, 0), lens: 0.005, title: 'SIAD 90/90 Z PRZEJŚCIAMI', muscles: true, then: [3.1, 'WRÓĆ TĄ SAMĄ DROGĄ'] }
    ]
  };

  /* Level 0: the same with the hands on the floor behind the body, the trunk leaning back on them a little. */
  E.k_9090_rece = lvl(E.k_9090, {
    title: 'Siad 90/90 z dłońmi na podłodze', muscles: faintly(musclesOf('rozciaganie.k_9090', 0), ['przywodziciele']), handsBehind: true,
    root: { at: v(NN.hip[0], NN.hip[1] + 0.0066, 0), pitch: 112 },
    poses: [
      { spine: { lumbar: 2, thoracic: 2, neck: 14, head: 6 }, arm: { wrist: v(0.19, HAND.wristY, 0.23), pole: v(-1, 0.3, 0.4), fwd: v(-0.5, 0, 0.87), palm: v(0, -1, 0) }, leg: { ankle: NN.foot, pole: v(0, 1, 0), foot: { flat: v(1, 0, 0) } } },
      { spine: { lumbar: 2, thoracic: 2, neck: 14, head: 6 }, arm: {}, leg: {} }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 6.2, keys: [[0, 0]], eye: [v(1.75, 3.0, 0.5), v(1.7, 3.0, 0.65)], look: [v(0.76, 0.05, 0), v(0.76, 0.05, 0)], fov: 30, focus: v(0.7, 0.15, 0.1), lens: 0.004, text: 'JEDNA NOGA Z PRZODU, DRUGA Z BOKU', then: [2.7, 'OBA KOLANA POD KĄTEM PROSTYM'], cue: 'square', cueFrom: 2.7 },
      { from: 6.2, to: 9.3, keys: [[0, 0]], eye: [v(-1.35, 0.85, 1.05), v(-1.25, 0.82, 1.2)], look: [v(0.25, 0.1, 0), v(0.25, 0.1, 0)], fov: 30, focus: v(0.2, 0.1, 0.1), lens: 0.004, text: 'OPRZYJ DŁONIE ZA SOBĄ' },
      { from: 9.3, to: 13.5, keys: [[0.7, 0], [3.4, 1]], eye: [v(2.9, 1.9, 0.35), v(2.8, 1.9, 0.1)], look: [v(0.72, 0.1, 0), v(0.72, 0.1, 0)], fov: 32, focus: v(0.8, 0.3, 0), lens: 0.004, track: ['kneeL', 'kneeR'], text: 'PRZENIEŚ OBA KOLANA NA DRUGĄ STRONĘ' },
      { from: 13.5, to: 17.3, keys: [[0.3, 1], [3.3, 0]], eye: [v(0.25, 0.75, 3.1), v(0.45, 0.72, 3.1)], look: [v(0.52, 0.36, 0), v(0.52, 0.36, 0)], fov: 28, focus: v(0.45, 0.5, 0), lens: 0.004, cue: 'spine', text: 'SIEDŹ WYSOKO Z PROSTYMI PLECAMI' },
      { from: 17.3, to: 23.3, eye: [v(-2.95, 1.25, 0.35), v(-2.85, 1.15, 0.85)], look: [v(0.6, 0.18, 0), v(0.6, 0.17, 0)], fov: 29.5, focus: v(0.4, 0.3, 0), lens: 0.005, title: 'SIAD 90/90 Z DŁOŃMI NA PODŁODZE', muscles: true, then: [3.1, 'WRÓĆ TĄ SAMĄ DROGĄ'] }
    ]
  });

  /* Side knee raise at a wall (rozciaganie.k_odwodzenie level 1): standing side-on to a wall with the near hand on it; the far knee rises out to the side
     to hip height, as before a kick, and stays there for 5 seconds. The standing leg is tall, the trunk stays upright and the lower back does not arch. */
  const WALL_SIDE = { c: v(0.75, 1.0, -0.55), h: v(0.6, 1.0, 0.03), r: 0.012 };   // a wall along the figure's right side
  const wallHand = { wrist: v(0.86, 1.12, 0.479), pole: v(-0.6, -1, -0.4), fwd: v(0.26, 0.966, 0), palm: v(0, 0, 1) };   // right-side specs give z outward
  E.k_komora = {
    title: 'Kolano w bok przy ścianie', kind: 'keyed', matX: 0.72, poster: 17.7, standing: true, sides: true, chamber: 'L', boxes: [WALL_SIDE],
    limits: { hipOut: [-30, 90] },   // the knee comes out to the side as high as the hip
    tempo: [1.5, 5, 1.5, 1], muscles: faintly(musclesOne('rozciaganie.k_odwodzenie', 1, 'L'), ['zginacze_bioder']),
    thumb: { t: 17.7, eye: v(4.6, 1.1, 0.9), look: v(0.75, 0.85, 0.1), fov: 28 },
    root: { at: [v(0.75, 0.958, -0.02), v(0.75, 0.958, -0.07)], pitch: 90 },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 8, out: 14, elbow: 70, spin: 30 }, R: wallHand },
        leg: { L: { flex: 8.75, out: 2, knee: 17.5, point: -9, turn: 0 }, R: { ankle: v(0.75, 0.108, 0.1), pole: v(1, 0, 0.2), foot: { flat: v(0.98, 0, 0.2) } } } },
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 8, out: 14, elbow: 70, spin: 30 }, R: {} },
        leg: { L: { flex: 10, out: 86, knee: 100, point: 10, turn: -45 }, R: {} } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(4.3, 1.15, 1.5), v(4.1, 1.1, 1.8)], look: [v(0.75, 0.84, -0.02), v(0.75, 0.84, -0.02)], fov: 32, focus: v(0.8, 0.9, 0), lens: 0.005, text: 'STAŃ BOKIEM, DŁOŃ NA ŚCIANIE' },
      { from: 3.2, to: 6.8, keys: [[0.6, 0], [2.7, 1]], eye: [v(3.5, 1.1, 1.2), v(3.35, 1.05, 1.45)], look: [v(0.78, 0.66, 0.15), v(0.78, 0.66, 0.15)], fov: 32, focus: v(0.8, 0.8, 0.2), lens: 0.005, track: 'kneeL', text: 'UNIEŚ ZGIĘTE KOLANO W BOK' },
      { from: 6.8, to: 10, keys: [[0, 1]], eye: [v(2.7, 0.98, 0.5), v(2.6, 0.98, 0.65)], look: [v(0.78, 0.82, 0.2), v(0.78, 0.82, 0.2)], fov: 30, focus: v(0.8, 0.95, 0.2), lens: 0.003, cue: 'level', between: ['hipR', 'kneeL'], past: 0.12, text: 'KOLANO NA WYSOKOŚĆ BIODRA' },
      { from: 10, to: 13.2, keys: [[0, 1]], eye: [v(-3.2, 1.15, 0.9), v(-3.1, 1.1, 1.15)], look: [v(0.75, 0.74, 0.08), v(0.75, 0.74, 0.08)], fov: 31, focus: v(0.75, 1, 0), lens: 0.004, cue: 'spine', text: 'STÓJ WYSOKO NA DRUGIEJ NODZE' },
      { from: 13.2, to: 22.2, eye: [v(-3.3, 1.2, 1.3), v(-3.1, 1.1, 1.8)], look: [v(0.75, 0.74, 0.1), v(0.75, 0.73, 0.1)], fov: 34, focus: v(0.8, 0.9, 0.1), lens: 0.005, title: 'KOLANO W BOK PRZY ŚCIANIE', muscles: true, then: [[1.5, 'ZATRZYMAJ 5 SEKUND'], [6.5, 'OPUŚĆ KOLANO']] }
    ]
  };

  /* Slow roundhouse kick at a wall (rozciaganie.k_kopniecia): side-on to a wall with the near hand on it, the target straight ahead. First the bent knee comes up in
     front. Then the pelvis and the standing foot turn together by the same angle, so the standing knee does not twist: the foot pivots on its ball, its toes go round to
     the wall and the heel away from it, and the kicking hip comes over. The thigh points at the target all the time; once the body has turned it lies out to the
     side with the shin level. Then only the knee straightens, the leg stays out for 2 seconds and comes back the same way. The trunk stays upright, so the kick stays
     under the height of the hip. How far to turn on a slow kick no source says: 90 degrees is our choice. The numbers below are degrees. */
  const KICK = { foot0: 8, turn: 90, tilt: 6, ball: [0.8307, -0.1113], low: 24, fold: 100, up: [0, 0.31], round: [0.31, 0.67], out: [0.67, 1] };
  const kickPose = (D, k) => {
    const sm = (a, b) => { const x = Math.max(0, Math.min(1, (k - a) / (b - a))); return x * x * (3 - 2 * x); }, u = sm(...KICK.up), g = sm(...KICK.round), w = sm(...KICK.out);
    const yaw = KICK.turn * g, a = (KICK.foot0 + yaw) * Math.PI / 180, dir = [Math.cos(a), 0, -Math.sin(a)], raise = 7 * Math.sin(Math.PI * g) * Math.PI / 180;
    /* the standing foot: its ball stays where it is, the heel comes a little off the floor while it travels */
    const e1 = norm(add(mul(dir, Math.cos(raise)), [0, -Math.sin(raise), 0])), n = norm(add(mul(dir, -Math.sin(raise)), [0, -Math.cos(raise), 0]));
    const ank = add(add([KICK.ball[0], 0.0435 - 0.0048 * Math.pow(Math.sin(raise), 1.7), KICK.ball[1]], mul(e1, -FOOT.ball[0])), mul(n, -FOOT.ball[1]));
    const f0 = frame(90, yaw, 0), f = bend(f0, 0, -KICK.tilt * g, 0), fwd = mul(f0.bk, -1);
    D.root.f = f; D.spine.lumbar = [1, KICK.tilt * g, 0]; D.spine.neck = [-3, 0, -yaw * 0.6];   /* the eyes stay on the target */
    D.root.at = add([ank[0], 0.958 + 0.008 * g, ank[2]], add(mul(f0.lt, 0.08 - 0.055 * u), mul(fwd, 0.005 + 0.03 * g)));
    D.leg.R = { ankle: ank, pole: norm(add(dir, fwd)), foot: { set: { e1: e1, n: n, toe: dir } } };
    /* the kicking leg: the thigh points ahead, `el` degrees under the level of the hip; the back of the knee faces down while the knee is in front and goes round with the pelvis */
    const el = (81 - (81 - KICK.low) * u) * Math.PI / 180, td = [Math.cos(el), -Math.sin(el), 0], roll = yaw * Math.PI / 180, under = [-Math.sin(el), -Math.cos(el), 0];
    const back = add(mul(under, Math.cos(roll)), [0, 0, Math.sin(roll)]), front = norm(mul(back, -1)), knee = 17 + (KICK.fold - 17) * u - (KICK.fold - 7) * w;
    /* the same, as the joint angles of the hip */
    const fw = -dot(td, f.bk), lt = dot(td, f.lt), dn = -dot(td, f.ax), flex = Math.asin(Math.max(-1, Math.min(1, fw))) * 180 / Math.PI, out = Math.atan2(lt, dn) * 180 / Math.PI;
    const h0 = turn(f.lt, f.bk, out), h = cross(td, front), tw = Math.atan2(dot(cross(h0, h), td), dot(h0, h)) * 180 / Math.PI;
    D.leg.L = { flex: flex, out: out, knee: knee, turn: -tw, foot: { point: -9 + 21 * u + 20 * w } };
  };
  const KICK_GOAL = v(2.05, 0.62, 0.07);   // where the kick goes: a sign in the air straight ahead
  E.k_kopniecie = {
    title: 'Wolne kopnięcie okrężne', kind: 'keyed', matX: 0.72, poster: 26.9, standing: true, sides: true, roundKick: 'L', guided: true, boxes: [WALL_SIDE],
    limits: { hipOut: [-30, 75] },
    tempo: [2.5, 2, 2, 0.8], reps: 1, muscles: faintly(musclesOne('rozciaganie.k_kopniecia', 0, 'L', ['skosne']), ['czworoglowe', 'skosne']),
    thumb: { t: 26.9, eye: v(1.6, 1.15, 4.6), look: v(1.1, 0.82, 0), fov: 30 },
    root: { at: v(0.75, 0.958, -0.02), pitch: 90 },
    after(D) { kickPose(D, D.k); },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 20, out: 12, elbow: 95, spin: 30 }, R: { wrist: v(0.78, 1.25, 0.479), pole: v(-0.6, -1, -0.4), fwd: v(0.1, 0.995, 0), palm: v(0, 0, 1) } },
        leg: { L: { flex: 9, knee: 17 }, R: { ankle: v(0.75, 0.108, 0.1), pole: v(1, 0, 0.2), foot: { flat: v(0.98, 0, 0.2) } } } },
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { flex: 20, out: 12, elbow: 95, spin: 30 }, R: {} }, leg: { L: { flex: 9, knee: 17 }, R: {} } }
    ],
    shots: [
      { from: 0, to: 3.4, keys: [[0, 0]], eye: [v(4.3, 1.15, 1.9), v(4.1, 1.1, 2.2)], look: [v(0.85, 0.84, -0.02), v(0.85, 0.84, -0.02)], fov: 33, focus: v(0.8, 0.9, 0), lens: 0.005, text: 'STAŃ BOKIEM, DŁOŃ NA ŚCIANIE' },
      { from: 3.4, to: 6.5, keys: [[0.5, 0], [2.2, 0.31]], eye: [v(2.9, 1.15, 3.6), v(2.7, 1.1, 3.75)], look: [v(1.1, 0.76, 0), v(1.1, 0.76, 0)], fov: 34, focus: v(0.9, 0.8, 0.05), lens: 0.005, goal: KICK_GOAL, text: 'UNIEŚ ZGIĘTE KOLANO' },
      { from: 6.5, to: 10.7, keys: [[0.9, 0.31], [2.8, 0.67]], eye: [v(-0.55, 1.1, 0.72), v(-0.5, 1.09, 0.78)], look: [v(0.84, -0.03, -0.15), v(0.84, -0.03, -0.15)], fov: 26, focus: v(0.85, 0.05, -0.1), lens: 0.003, cue: 'pivot', text: 'OBRÓĆ STOPĘ PALCAMI DO ŚCIANY' },
      { from: 10.7, to: 14.9, keys: [[1, 0.31], [3.2, 0.67]], eye: [v(-0.35, 2.75, 0.75), v(-0.28, 2.75, 0.85)], look: [v(0.95, 0.66, 0.02), v(0.95, 0.66, 0.02)], fov: 29, focus: v(0.85, 0.95, 0), lens: 0.003, cue: 'hipturn', text: 'RAZEM ZE STOPĄ OBRÓĆ BIODRO' },
      { from: 14.9, to: 20, keys: [[0, 0.67], [2.1, 0.67], [4.4, 1]], eye: [v(2.3, 1.25, 3.9), v(2.1, 1.2, 4.0)], look: [v(1.2, 0.74, 0), v(1.2, 0.74, 0)], fov: 31, focus: v(1, 0.8, 0.1), lens: 0.004, goal: KICK_GOAL, text: 'KOLANO WSKAZUJE CEL', then: [2, 'WYPROSTUJ TYLKO KOLANO'] },
      { from: 20, to: 23.4, keys: [[0, 1]], eye: [v(0.5, 1.3, 3.0), v(0.65, 1.28, 3.0)], look: [v(1.0, 0.94, 0), v(1.0, 0.94, 0)], fov: 34, focus: v(0.85, 1.1, 0), lens: 0.003, cue: 'spine', text: 'ZATRZYMAJ 2 SEKUNDY, PLECY PROSTO' },
      { from: 23.4, to: 30.7, eye: [v(3.0, 1.2, 3.8), v(2.7, 1.15, 4.0)], look: [v(1.0, 0.64, 0), v(1.0, 0.64, 0)], fov: 34, focus: v(0.9, 0.9, 0.1), lens: 0.006, title: 'WOLNE KOPNIĘCIE OKRĘŻNE', muscles: true, then: [4.5, 'WRÓĆ TĄ SAMĄ DROGĄ'] }
    ]
  };

  /* Copenhagen plank on the knee (rozciaganie.k_kopenhaga): lying on the side on the forearm, the upper knee rests on the seat of a chair, its shin lying along the seat;
     the hips rise to the line from the shoulder to the knee. Level 1: the lower leg hangs under the seat and does not help. Level 0: the lower foot stands on the floor
     and takes a part of the weight. The rig lies on its right side. */
  const KOP = { sh: v(1.125, 0.346, 0), el: 0.046, pitch: [23, 7.6], seat: 0.45, kneeY: 0.509, kneeX: 0.1549 };   // the lower shoulder stays over its elbow; the upper knee lies on the seat
  const CHAIR_FACING = (xf, top, cz) => [   /* a chair facing +x: front edge of the seat at x = xf, the back at the far side */
    { c: v(xf - 0.215, top - 0.02, cz), h: v(0.215, 0.02, 0.215), r: 0.012 }, { c: v(xf - 0.43, top + 0.235, cz), h: v(0.015, 0.215, 0.2), r: 0.012 },
    { c: v(xf - 0.02, (top - 0.04) / 2, cz - 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(xf - 0.02, (top - 0.04) / 2, cz + 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 },
    { c: v(xf - 0.41, (top - 0.04) / 2, cz - 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }, { c: v(xf - 0.41, (top - 0.04) / 2, cz + 0.19), h: v(0.016, (top - 0.04) / 2, 0.016), r: 0.006 }
  ];
  const kopRoot = k => { const p = (KOP.pitch[0] + (KOP.pitch[1] - KOP.pitch[0]) * k) * Math.PI / 180; return v(KOP.sh[0] - B.spine * Math.cos(p), KOP.sh[1] - B.spine * Math.sin(p), 0); };
  /* The body turns about the lower shoulder, which stays over its elbow. The upper knee rests on the seat and shifts a little along it as the hips rise;
     its shin lies along the seat. */
  /* the knee and the elbow keep their places; while the hips are low the shoulder leans a little forward from over the elbow, as far as the lengths of the body ask */
  const kopFit = (D, pitch, footDown) => { const ky = KOP.kneeY + 0.0062 * (pitch - KOP.pitch[1]) / (KOP.pitch[0] - KOP.pitch[1]), arm = Object.assign({}, D.arm.R), at = (p, lean) => { const a = lean * Math.PI / 180, h = KOP.sh[1] - KOP.el; D.root.f = frame(p, 0, -90); D.root.at = [0, 0, 0]; D.arm.R = { flex: 0, elbow: 0 }; D.root.at = sub(v(KOP.sh[0] - h * Math.sin(a), KOP.el + h * Math.cos(a), 0), build(D).shoulderR); const hip = build(D).hipL, dy = ky - hip[1]; return { hip: hip, x: hip[0] - Math.sqrt(B.thigh * B.thigh - dy * dy) }; };
    const kx = KOP.kneeX; let lo = -25, hi = 25; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (at(pitch, m).x > kx) lo = m; else hi = m; }
    const hip = at(pitch, pitch === KOP.pitch[1] ? 0 : (lo + hi) / 2).hip, knee = [kx, ky, 0], an = add(knee, [0, -0.006, -Math.sqrt(B.shin * B.shin - 0.006 * 0.006)]); D.arm.R = Object.assign(arm, { elbowAt: v(KOP.sh[0], KOP.el, 0) });
    D.leg.L = Object.assign({}, D.leg.L, { ankle: an, pole: sub(knee, mix(hip, an, 0.5)) });
    /* the free hand lies on the upper hip, as in the side plank */
    const f = D.root.f, G = E.boczna.hand; D.arm.L = { wrist: add(add(add(hip, mul(f.lt, G.up)), mul(f.ax, G.along)), mul(f.bk, -G.front)), pole: add(mul(f.lt, 1), mul(f.bk, G.back)), hand: { fwd: norm(add(mul(f.ax, -1), mul(f.bk, -G.turn))), palm: norm(add(mul(f.lt, -1), mul(f.bk, G.tilt))), curl: G.curl }, free: true };
    /* level 1: the lower leg keeps its slope, so it stays under the seat and off the floor while the hips are low */
    if (!footDown) D.leg.R = Object.assign({}, D.leg.R, { out: KOP.pitch[1] - pitch });
    /* level 0: the lower leg is bent forward and its foot stands flat on the floor in front of the chair; it is set down exactly */
    if (footDown) { let a = [0.34, 0.108, 0.13]; for (let i = 0; i < 3; i++) { D.leg.R = { ankle: a, pole: [-0.35, 0.5, 1], foot: { flat: [-0.25, 0, 1] } };
      const J2 = build(D); J2.props = []; const P2 = prims(J2), g = P2.groups[4], low = Math.min(...P2.slice(g.from, g.to).map(q => Math.min(q[1] - q[6], q[4] - q[7]))); a = add(a, [0, 0.0005 - low, 0]); } D.leg.R.ankle = a; } };
  E.k_kopenhaga = {
    title: 'Deska kopenhaska na kolanie', kind: 'keyed', matX: 0.75, poster: 16.12, sides: 'R', copenhagen: 'hang', boxes: CHAIR_FACING(0.222, KOP.seat, -0.08),
    tempo: HOLD, muscles: faintly(musclesSide('rozciaganie.k_kopenhaga', 1, 'L'), ['skosne']),
    thumb: { t: 16.12, eye: v(0.7, 0.8, 3.6), look: v(0.6, 0.4, 0), fov: 28 },
    root: { at: [kopRoot(0), kopRoot(1)], pitch: KOP.pitch, roll: -90 },
    after(D) { kopFit(D, KOP.pitch[0] + (KOP.pitch[1] - KOP.pitch[0]) * D.k); },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: [0, -8, 0], head: [0, -4, 0] },
        arm: { L: { flex: 10, out: 6, elbow: 100, spin: 20 }, R: { wrist: v(1.125, 0.04, Math.sqrt(0.265 * 0.265 - 0.006 * 0.006)), pole: v(0, -1, 0.3), fwd: v(0, 0, 1), palm: v(0, -1, 0) } },
        leg: { L: { ankle: v(0.164, 0.497, 0.42), pole: v(-1, 0, -0.4), foot: { flat: v(0, 0, 1) } }, R: { flex: 0, out: 0, knee: 4, point: 20 } } },
      { spine: { lumbar: 0, thoracic: 0, neck: [0, -8, 0], head: [0, -4, 0] }, arm: { L: { flex: 10, out: 6, elbow: 100, spin: 20 }, R: {} }, leg: { L: {}, R: { flex: 0, out: 0, knee: 4, point: 20 } } }
    ],
    guided: true, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(2.55, 1.15, 1.0), v(2.45, 1.15, 1.15)], look: [v(1.0, 0.14, 0.08), v(1.0, 0.14, 0.08)], fov: 29, focus: v(1.1, 0.2, 0.1), lens: 0.003, cue: 'level', between: ['elbowR', 'shoulderR'], past: 0.1, text: 'PRZEDRAMIĘ LEŻY, ŁOKIEĆ POD BARKIEM' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(1.15, 1.15, 1.6), v(1.0, 1.1, 1.7)], look: [v(0.2, 0.36, 0.12), v(0.2, 0.36, 0.12)], fov: 30, focus: v(0.2, 0.45, 0.2), lens: 0.003, text: 'GÓRNE KOLANO NA SIEDZISKU' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(1.15, 0.3, 1.9), v(1.0, 0.28, 2.0)], look: [v(0.3, 0.13, 0), v(0.3, 0.13, 0)], fov: 30, focus: v(0.3, 0.2, 0), lens: 0.003, text: 'DOLNA NOGA WISI POD SIEDZISKIEM' },
      { from: 9.6, to: 13.2, keys: [[0.7, 0], [2.3, 1]], eye: [v(0.95, 1.15, 2.9), v(0.85, 1.12, 2.95)], look: [v(0.62, 0.24, 0), v(0.62, 0.24, 0)], fov: 26, focus: v(0.6, 0.35, 0.1), lens: 0.004, cue: 'level', between: ['shoulderC', 'kneeL'], past: 0.06, lift: { at: [0, -0.24, 0.2], len: 0.2 }, text: 'UNIEŚ BIODRA DO LINII BARKU I KOLANA' },
      { from: 13.2, to: 18.2, eye: [v(3.0, 1.75, 2.2), v(2.8, 1.7, 2.5)], look: [v(0.66, 0.24, 0), v(0.66, 0.23, 0)], fov: 29, focus: v(0.6, 0.4, 0.1), lens: 0.006, title: 'DESKA KOPENHASKA NA KOLANIE', muscles: true }
    ]
  };

  E.k_kopenhaga_stopa = lvl(E.k_kopenhaga, {
    title: 'Deska kopenhaska z dolną stopą na podłodze', muscles: faintly(musclesSide('rozciaganie.k_kopenhaga', 0, 'L'), ['skosne']), copenhagen: 'foot',
    after(D) { kopFit(D, KOP.pitch[0] + (KOP.pitch[1] - KOP.pitch[0]) * D.k, true); },
    guided: true, poster: 16.12, reps: 1,
    shots: [
      { from: 0, to: 3.2, keys: [[0, 0]], eye: [v(2.55, 1.15, 1.0), v(2.45, 1.15, 1.15)], look: [v(1.0, 0.14, 0.08), v(1.0, 0.14, 0.08)], fov: 29, focus: v(1.1, 0.2, 0.1), lens: 0.003, cue: 'level', between: ['elbowR', 'shoulderR'], past: 0.1, text: 'PRZEDRAMIĘ LEŻY, ŁOKIEĆ POD BARKIEM' },
      { from: 3.2, to: 6.4, keys: [[0, 0]], eye: [v(1.15, 1.15, 1.6), v(1.0, 1.1, 1.7)], look: [v(0.2, 0.36, 0.12), v(0.2, 0.36, 0.12)], fov: 30, focus: v(0.2, 0.45, 0.2), lens: 0.003, text: 'GÓRNE KOLANO NA SIEDZISKU' },
      { from: 6.4, to: 9.6, keys: [[0, 0]], eye: [v(1.25, 0.4, 1.9), v(1.1, 0.38, 2.0)], look: [v(0.42, 0.1, 0), v(0.42, 0.1, 0)], fov: 30, focus: v(0.4, 0.1, 0), lens: 0.003, text: 'DOLNA STOPA STOI NA PODŁODZE' },
      { from: 9.6, to: 13.2, keys: [[0.7, 0], [2.3, 1]], eye: [v(0.95, 1.15, 2.9), v(0.85, 1.12, 2.95)], look: [v(0.62, 0.24, 0), v(0.62, 0.24, 0)], fov: 26, focus: v(0.6, 0.35, 0.1), lens: 0.004, cue: 'level', between: ['shoulderC', 'kneeL'], past: 0.06, lift: { at: [0, -0.24, 0.2], len: 0.2 }, text: 'UNIEŚ BIODRA DO LINII BARKU I KOLANA' },
      { from: 13.2, to: 18.2, eye: [v(3.0, 1.75, 2.2), v(2.8, 1.7, 2.5)], look: [v(0.66, 0.24, 0), v(0.66, 0.23, 0)], fov: 29, focus: v(0.6, 0.4, 0.1), lens: 0.006, title: 'DESKA KOPENHASKA ZE STOPĄ NA PODŁODZE', muscles: true }
    ]
  });

  /* Child's pose (rozciaganie.s_dziecko): kneeling with the hands far in front; the hips go back to sit on the heels, the arms stay long and the forehead comes toward the floor.
     The knees, the feet and the hands stay where they are. */
  const CHILD = { knee: v(0.5, 0.0605, 0.1), back: [24, 56], pitch: [9, 1], wristX: 1.14 };
  const childRoot = k => { const a = (CHILD.back[0] + (CHILD.back[1] - CHILD.back[0]) * k) * Math.PI / 180; return v(CHILD.knee[0] - B.thigh * Math.sin(a), CHILD.knee[1] + B.thigh * Math.cos(a), 0); };
  E.s_dziecko = {
    title: 'Pozycja dziecka', kind: 'keyed', matX: 0.6, poster: 2.6, child: true,
    limits: { hip: [-20, 150] },   // the trunk folds right down onto the thighs
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_dziecko', 1),
    thumb: { t: 2.6, eye: v(0.6, 0.7, 3.3), look: v(0.6, 0.2, 0), fov: 28 },
    root: { at: [childRoot(0), childRoot(1)], pitch: CHILD.pitch },
    after(D) { D.root.at = childRoot(D.k); for (const S of ['L', 'R']) { const z = S === 'L' ? 1 : -1; D.leg[S].pole = sub([CHILD.knee[0], CHILD.knee[1], z * CHILD.knee[2]], add(D.root.at, [0, 0, z * B.hipW])); } },
    poses: [
      { spine: { lumbar: 6, thoracic: 8, neck: 4, head: 0 }, arm: { wrist: v(CHILD.wristX, HAND.wristY, 0.17), pole: v(-0.3, 1, 0.5), fwd: v(1, 0, 0), palm: v(0, -1, 0) },
        leg: { ankle: v(CHILD.knee[0] - 0.4195, 0.04, 0.1), pole: v(1, -0.6, 0), foot: instep } },
      { spine: { lumbar: 8, thoracic: 10, neck: 14, head: 4 }, arm: {}, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(2.6, 1.2, 2.8), v(2.2, 1.05, 3.1)], look: [v(0.6, 0.2, 0), v(0.6, 0.18, 0)], fov: 30, focus: v(0.6, 0.25, 0.1), lens: 0.006, title: 'POZYCJA DZIECKA', muscles: true },
      { from: 5, to: 10, eye: [v(0.3, 0.45, 3.9), v(0.8, 0.4, 3.85)], look: [v(0.55, 0.2, 0), v(0.6, 0.18, 0)], fov: 27, focus: v(0.6, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA NA PIĘTY, RĘCE DALEKO W PRZÓD' }
    ]
  };

  /* Cobra (rozciaganie.s_kobra): lying face down with the hands under the shoulders; the arms push the chest up while the hips stay on the floor,
     the shoulders stay far from the ears. */
  E.s_kobra = {
    title: 'Kobra', kind: 'keyed', matX: 0.72, poster: 2.6, cobra: true,
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_kobra', 1),
    thumb: { t: 2.6, eye: v(1.0, 0.6, 3.2), look: v(0.75, 0.22, 0), fov: 27 },
    root: { at: [v(0.6, 0.1002, 0), v(0.6, 0.0932, 0)], pitch: [0, 12] },
    poses: [
      { spine: { lumbar: -3, thoracic: -4, neck: 2, head: 0 }, arm: { wrist: v(0.93, HAND.wristY, 0.26), pole: v(-1, 1, 0), fwd: v(1, 0, 0), palm: v(0, -1, 0) }, leg: { flex: 3, knee: 0, point: 66 } },
      { spine: { lumbar: -22, thoracic: -17, neck: -8, head: -4 }, arm: {}, leg: { flex: -9, knee: 0, point: 66 } }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(2.8, 1.1, 2.4), v(2.4, 0.95, 2.7)], look: [v(0.8, 0.22, 0), v(0.8, 0.2, 0)], fov: 28, focus: v(0.9, 0.25, 0.1), lens: 0.006, title: 'KOBRA', muscles: true },
      { from: 5, to: 10, eye: [v(0.45, 0.4, 3.8), v(0.95, 0.36, 3.75)], look: [v(0.7, 0.22, 0), v(0.75, 0.2, 0)], fov: 26, focus: v(0.8, 0.25, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA NA PODŁODZE, BARKI DALEKO OD USZU' }
    ]
  };

  /* Standing forward fold (rozciaganie.s_sklon): feet hip-width apart, knees a little bent; the trunk goes down and the head and the arms hang freely. */
  const foldFoot = { ankle: v(0.75, 0.108, 0.11), pole: v(1, 0, 0.1), foot: { flat: v(1, 0, 0.1) } };
  E.s_sklon = {
    title: 'Skłon w staniu', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, fold: true,
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_sklon', 1),
    thumb: { t: 2.6, eye: v(1.0, 0.9, 3.6), look: v(0.85, 0.6, 0), fov: 28 },
    root: { at: [v(0.75, 0.955, 0), v(0.69, 0.945, 0)], pitch: [90, 0] },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { flex: 4, out: 6, elbow: 8 }, leg: foldFoot },
      { spine: { lumbar: 24, thoracic: 20, neck: 22, head: 10 }, arm: { flex: 130, out: 3, elbow: 16 }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(3.6, 1.2, 3.0), v(3.2, 1.05, 3.3)], look: [v(0.85, 0.6, 0), v(0.85, 0.58, 0)], fov: 30, focus: v(0.9, 0.6, 0.1), lens: 0.006, title: 'SKŁON W STANIU', muscles: true },
      { from: 5, to: 10, eye: [v(0.5, 0.8, 4.2), v(1.0, 0.75, 4.15)], look: [v(0.82, 0.6, 0), v(0.86, 0.58, 0)], fov: 28, focus: v(0.9, 0.6, 0.1), lens: 0.004, cue: 'text', text: 'KOLANA LEKKO UGIĘTE, GŁOWA I RĘCE WISZĄ' }
    ]
  };

  /* Butterfly (rozciaganie.s_motyl): sitting with the soles of the feet together; the knees fall out to the sides, the back stays straight. The hands hold the feet. */
  const MOT = { foot: v(0.78, 0.05, 0.108), up: [48, 22] };   // where an ankle rests (the soles meet in the middle), how far above the floor the knees are held, in degrees
  E.s_motyl = {
    title: 'Motyl', kind: 'keyed', matX: 0.6, poster: 2.6, butterfly: true,
    /* both thighs lie far out to the sides; the general measure, made for a thigh that lifts forward first, reads that as large angles */
    limits: { hip: [-20, 165], hipOut: [-55, 80] },
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_motyl', 1),
    thumb: { t: 2.6, eye: v(3.6, 1.2, 1.4), look: v(0.6, 0.35, 0), fov: 28 },
    root: { at: v(NN.hip[0], NN.hip[1], 0), pitch: 90 },
    after(D) { const a = (MOT.up[0] + (MOT.up[1] - MOT.up[0]) * D.k) * Math.PI / 180;
      for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1, hip = add(D.root.at, [0, 0, s * B.hipW]); let an = [MOT.foot[0], MOT.foot[1], s * MOT.foot[2]];
        const ax = norm(sub(an, hip)), side = norm(cross(ax, [0, 1, 0])), upp = cross(side, ax), pole = add(mul(upp, Math.sin(a)), mul(side, s * Math.cos(a)));
        /* each foot lies on its outer edge, its sole toward the other foot, and is set down exactly */
        for (let i = 0; i < 3; i++) { D.leg[S] = { ankle: an, pole: pole, foot: { set: { e1: [1, 0, 0], n: [0, 0, -s], toe: [1, 0, 0] } } };
          const J2 = build(D); J2.props = []; const P2 = prims(J2), g = P2.groups[S === 'L' ? 3 : 4], low = Math.min(...P2.slice(g.from, g.to).map(q => Math.min(q[1] - q[6], q[4] - q[7]))); an = add(an, [0, 0.0005 - low, 0]); }
        D.leg[S].ankle = an; } },
    poses: [
      { spine: { lumbar: 2, thoracic: 2, neck: -3, head: 0 }, arm: { wrist: v(0.7, 0.228, 0.1), pole: v(-0.3, -0.3, 1), fwd: v(0.85, -0.5, -0.1), palm: v(0.3, -0.95, 0) }, leg: { ankle: MOT.foot, pole: v(0, 1, 1), foot: { flat: v(1, 0, 0) } } },
      { spine: { lumbar: 2, thoracic: 2, neck: -3, head: 0 }, arm: {}, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(3.6, 1.5, 1.9), v(3.4, 1.35, 2.3)], look: [v(0.6, 0.36, 0), v(0.6, 0.34, 0)], fov: 30, focus: v(0.7, 0.4, 0.1), lens: 0.006, title: 'MOTYL', muscles: true },
      { from: 5, to: 10, eye: [v(4.3, 0.75, 0.3), v(4.3, 0.7, -0.3)], look: [v(0.6, 0.36, 0), v(0.6, 0.34, 0)], fov: 28, focus: v(0.7, 0.4, 0.1), lens: 0.004, cue: 'text', text: 'STOPY RAZEM, KOLANA OPADAJĄ NA BOKI, PLECY PROSTE' }
    ]
  };

  /* Deep squat (rozciaganie.s_przysiad): the hips go low between the feet, the heels stay on the floor; the palms meet in front of the chest and the elbows
     push the knees apart; the back stays long. */
  const sqFoot = { ankle: v(0.75, 0.108, 0.26), pole: v(1, 0, 1.3), foot: { flat: v(0.7, 0, 0.71) } };
  E.s_przysiad = {
    title: 'Głęboki przysiad', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, deepSquat: true,
    limits: { hip: [-20, 168], hipOut: [-60, 60] },   // the thighs fold up beside the trunk, knees wide: the general measure reads that as large angles
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_przysiad', 1),
    thumb: { t: 2.6, eye: v(4.3, 0.9, 1.5), look: v(0.72, 0.5, 0), fov: 28 },
    root: { at: [v(0.64, 0.5, 0), v(0.58, 0.3, 0)], pitch: [68, 66] },
    after(D, J) { const F = J.frames.chest; for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1;
      /* the palms meet in front of the chest; each elbow goes to the inside of its knee */
      const wrist = add(add(add(J.shoulderC, mul(F.ax, -0.17)), mul(F.bk, -0.25)), mul(F.lt, s * 0.042)), knee = J['knee' + S], inside = add(knee, [0.02, -0.02, -s * 0.14]);
      D.arm[S] = Object.assign({}, D.arm[S], { wrist: wrist, pole: sub(inside, mix(J['shoulder' + S], wrist, 0.5)), fwd: add(mul(F.ax, 0.8), mul(F.bk, -0.6)), palm: mul(F.lt, -s) }); } },
    poses: [
      { spine: { lumbar: 4, thoracic: 4, neck: -12, head: -6 }, arm: { wrist: v(0.9, 0.7, 0.028), pole: v(0.2, -0.5, 1), fwd: v(0.6, 0.8, 0), palm: v(0, 0, -1) }, leg: sqFoot },
      { spine: { lumbar: 6, thoracic: 4, neck: -14, head: -8 }, arm: {}, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(4.0, 1.2, 2.3), v(3.7, 1.05, 2.7)], look: [v(0.72, 0.48, 0), v(0.72, 0.46, 0)], fov: 30, focus: v(0.8, 0.5, 0.1), lens: 0.006, title: 'GŁĘBOKI PRZYSIAD', muscles: true },
      { from: 5, to: 10, eye: [v(0.6, 0.7, 4.1), v(1.1, 0.65, 4.05)], look: [v(0.7, 0.46, 0), v(0.74, 0.44, 0)], fov: 28, focus: v(0.8, 0.5, 0.1), lens: 0.004, cue: 'text', text: 'PIĘTY NA PODŁODZE, ŁOKCIE ROZPYCHAJĄ KOLANA' }
    ]
  };

  /* Fold with support (rozciaganie.s_oparcie): hands on the back of a chair; the hips go back and the chest sinks between the arms. Feet and hands stay where they are. */
  E.s_oparcie = {
    title: 'Skłon z oparciem', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, chairFold: true, boxes: CHAIR_FRONT(1.51, 0.48), railTop: 0.93,
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_oparcie', 1),
    thumb: { t: 2.6, eye: v(1.0, 1.0, 3.9), look: v(1.0, 0.75, 0), fov: 28 },
    root: { at: [v(0.6, 0.957, 0), v(0.44, 0.95, 0)], pitch: [36, -9] },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: -6, head: 0 }, arm: { wrist: v(1.49, 0.972, 0.15), pole: v(0, -1, 0.5), fwd: v(1, 0, 0), palm: v(0, -1, 0) }, leg: { ankle: v(0.56, 0.108, 0.11), pole: v(1, 0, 0.1), foot: { flat: v(1, 0, 0.1) } } },
      { spine: { lumbar: -5, thoracic: -9, neck: 4, head: 0 }, arm: {}, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(3.4, 1.4, 3.3), v(3.0, 1.25, 3.6)], look: [v(1.0, 0.75, 0), v(1.0, 0.73, 0)], fov: 31, focus: v(1.0, 0.9, 0.1), lens: 0.006, title: 'SKŁON Z OPARCIEM', muscles: true },
      { from: 5, to: 10, eye: [v(0.7, 0.95, 4.4), v(1.2, 0.9, 4.35)], look: [v(0.98, 0.75, 0), v(1.02, 0.73, 0)], fov: 29, focus: v(1.0, 0.9, 0.1), lens: 0.004, cue: 'text', text: 'BIODRA W TYŁ, KLATKA MIĘDZY RĘCE' }
    ]
  };

  /* Forearms and wrists (rozciaganie.s_przedramie): on all fours with the hands turned round, fingers pointing to the knees; the hips go slowly back
     while the palms stay flat on the floor. The arms stay long, so the shoulders follow the hips. */
  const FARM = { knee: v(0.5, 0.0605, 0.1), back: [0, 15], wrist: v(0.99, HAND.wristY, 0.19), arm: 0.5635 };
  const farmRoot = k => { const a = (FARM.back[0] + (FARM.back[1] - FARM.back[0]) * k) * Math.PI / 180; return v(FARM.knee[0] - B.thigh * Math.sin(a), FARM.knee[1] + B.thigh * Math.cos(a), 0); };
  const farmPitch = at => { let lo = -30, hi = 30; for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2, a = p * Math.PI / 180, sx = at[0] + B.spine * Math.cos(a), sy = at[1] + B.spine * Math.sin(a);
      /* a steeper trunk carries the shoulder higher and further back, away from the hand */
      if (Math.hypot(sx - FARM.wrist[0], sy - FARM.wrist[1]) < FARM.arm) lo = p; else hi = p; } return (lo + hi) / 2; };
  E.s_przedramie = {
    title: 'Przedramiona i nadgarstki', kind: 'keyed', matX: 0.6, poster: 2.6, wristsBack: true,
    tempo: HOLD, reps: 2, muscles: musclesOf('rozciaganie.s_przedramie', 1),
    thumb: { t: 2.6, eye: v(2.4, 0.8, 2.6), look: v(0.8, 0.25, 0), fov: 28 },
    root: { at: [farmRoot(0), farmRoot(1)], pitch: [farmPitch(farmRoot(0)), farmPitch(farmRoot(1))] },
    after(D) { D.root.at = farmRoot(D.k); D.root.f = frame(farmPitch(D.root.at), 0, 0);
      for (const S of ['L', 'R']) { const z = S === 'L' ? 1 : -1; D.leg[S].pole = sub([FARM.knee[0], FARM.knee[1], z * FARM.knee[2]], add(D.root.at, [0, 0, z * B.hipW])); } },
    poses: [
      { spine: { lumbar: 0, thoracic: 0, neck: -9, head: -4 }, arm: { wrist: FARM.wrist, pole: v(-1, 0.2, 0), fwd: v(-1, 0, 0), palm: v(0, -1, 0) }, leg: { ankle: v(FARM.knee[0] - 0.4195, 0.04, 0.1), pole: v(1, -0.6, 0), foot: instep } },
      { spine: { lumbar: 0, thoracic: 0, neck: -9, head: -4 }, arm: {}, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(2.9, 1.0, 2.2), v(2.6, 0.85, 2.5)], look: [v(0.8, 0.25, 0.1), v(0.8, 0.23, 0.1)], fov: 28, focus: v(1.0, 0.1, 0.2), lens: 0.006, title: 'PRZEDRAMIONA I NADGARSTKI', muscles: true },
      { from: 5, to: 10, eye: [v(1.9, 0.55, 1.9), v(1.6, 0.5, 2.1)], look: [v(0.9, 0.12, 0.15), v(0.9, 0.1, 0.15)], fov: 26, focus: v(0.95, 0.05, 0.2), lens: 0.006, cue: 'text', text: 'PALCE DO KOLAN, BIODRA POWOLI W TYŁ' }
    ]
  };

  /* Hamstring, seated (rozciaganie.s_tyl_uda): one leg straight in front, the other bent with its sole against the straight leg's thigh;
     the trunk leans from the hips over the straight leg with a long back. The hands rest on the straight leg and slide down it. The left leg is the straight one. */
  const TYL = { pitch: [84, 63], hand: [0.8, 1.0] };
  E.s_tyl_uda = {
    title: 'Tył uda w siadzie', kind: 'keyed', matX: 0.75, poster: 2.6, sides: true, seatedHam: 'L',
    limits: { hip: [-20, 165], hipOut: [-55, 80] },   // the bent leg lies out to the side, as in the butterfly
    tempo: HOLD, reps: 2, muscles: musclesSide('rozciaganie.s_tyl_uda', 1, 'L'),
    thumb: { t: 2.6, eye: v(1.0, 0.8, 3.6), look: v(0.8, 0.35, 0), fov: 28 },
    root: { at: v(NN.hip[0], NN.hip[1], 0), pitch: TYL.pitch },
    after(D) { const k = D.k, hx = TYL.hand[0] + (TYL.hand[1] - TYL.hand[0]) * k;
      /* a foot is set down exactly: whatever part of it is lowest touches the floor */
      const setDown = (S, mk, y) => { for (let i = 0; i < 3; i++) { D.leg[S] = mk(y); const J2 = build(D); J2.props = []; const P2 = prims(J2), g = P2.groups[S === 'L' ? 3 : 4]; y += 0.0005 - Math.min(...P2.slice(g.from, g.to).map(q => Math.min(q[1] - q[6], q[4] - q[7]))); } D.leg[S] = mk(y); };
      /* the straight leg rests on its heel, toes up; the bent leg lies on its outer edge with the sole against the other thigh */
      setDown('L', y => ({ ankle: [NN.hip[0] + 0.857, y, B.hipW], pole: [0, 1, 0], foot: { set: { e1: [0, 1, 0], n: [1, 0, 0], toe: [0, 1, 0] } } }), 0.075);
      setDown('R', y => ({ ankle: [NN.hip[0] + 0.36, y, -0.034], pole: [0.3, 0.35, -1], foot: { set: { e1: [1, 0, 0], n: [0, 0, 1], toe: [1, 0, 0] } } }), 0.05);
      for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1; D.arm[S] = Object.assign({}, D.arm[S], { wrist: [hx, 0.232 - 0.036 * k, B.hipW + s * 0.05], pole: [-0.2, 0.4, s], fwd: [1, -0.08, 0], palm: [0, -1, 0] }); } },
    poses: [
      { spine: { lumbar: 2, thoracic: 2, neck: -3, head: 0 }, arm: { wrist: v(0.8, 0.178, 0.14), pole: v(-0.2, 0.4, 1), fwd: v(1, -0.08, 0), palm: v(0, -1, 0) },
        leg: { L: { ankle: v(1.25, 0.075, 0.095), pole: v(0, 1, 0), foot: { flat: v(1, 0, 0) } }, R: { ankle: v(0.76, 0.05, 0.085), pole: v(0.3, 0.35, 1), foot: { flat: v(1, 0, 0) } } } },
      { spine: { lumbar: 4, thoracic: 3, neck: -8, head: -2 }, arm: {}, leg: { L: {}, R: {} } }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(2.9, 1.3, 2.8), v(2.5, 1.15, 3.1)], look: [v(0.8, 0.33, 0), v(0.8, 0.31, 0)], fov: 30, focus: v(0.8, 0.35, 0.1), lens: 0.006, title: 'TYŁ UDA W SIADZIE', muscles: true },
      { from: 5, to: 10, eye: [v(0.5, 0.6, 4.0), v(1.0, 0.55, 3.95)], look: [v(0.78, 0.33, 0), v(0.82, 0.31, 0)], fov: 28, focus: v(0.8, 0.35, 0.1), lens: 0.004, cue: 'text', text: 'POCHYL SIĘ OD BIODER, PLECY DŁUGIE' }
    ]
  };

  /* Neck to the side (rozciaganie.s_szyja): standing tall; the ear goes toward one shoulder while the opposite arm reaches straight down. Nothing presses on the head.
     The left side of the neck is the one stretched: the head tilts to the right, the left arm reaches down. */
  const standFoot = { ankle: v(0.75, 0.108, 0.1), pole: v(1, 0, 0.1), foot: { flat: v(1, 0, 0.12) } };
  E.s_szyja = {
    title: 'Szyja na bok', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, sides: true, neckSide: 'L',
    tempo: HOLD, reps: 2, muscles: musclesSide('rozciaganie.s_szyja', 1, 'L'),
    thumb: { t: 2.6, eye: v(3.4, 1.5, 0.5), look: v(0.75, 1.4, 0), fov: 24 },
    root: { at: v(0.75, 0.96, 0), pitch: 90 },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: [-3, 0, 0], head: [0, 0, 0] }, arm: { L: { flex: 3, out: 7, elbow: 10 }, R: { flex: 3, out: 7, elbow: 10 } }, leg: standFoot },
      { spine: { lumbar: 1, thoracic: 2, neck: [-3, -22, 0], head: [0, -15, 0] }, arm: { L: { flex: 0, out: 16, elbow: 1 }, R: { flex: 3, out: 7, elbow: 10 } }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(3.5, 1.45, 0.9), v(3.4, 1.4, 0.4)], look: [v(0.75, 1.3, 0.02), v(0.75, 1.3, 0.02)], fov: 24, focus: v(0.8, 1.45, 0), lens: 0.006, title: 'SZYJA NA BOK', muscles: true },
      { from: 5, to: 10, eye: [v(3.9, 1.2, 1.9), v(3.7, 1.15, 2.3)], look: [v(0.75, 1.05, 0.05), v(0.75, 1.03, 0.05)], fov: 30, focus: v(0.8, 1.3, 0.1), lens: 0.004, cue: 'text', text: 'UCHO DO BARKU, PRZECIWNA RĘKA W DÓŁ' }
    ]
  };

  /* Shoulder across the chest (rozciaganie.s_bark): standing tall; one arm goes across the chest at shoulder height and the other hand draws it in at the elbow.
     The shoulder stays low. The left shoulder is the one stretched. */
  const BARK = { w0: v(1.03, 1.4, -0.22), w1: v(1.0, 1.41, -0.3) };   // the left wrist: in front of the chest, then across it
  E.s_bark = {
    title: 'Bark w poprzek klatki', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, sides: true, crossArm: 'L',
    tempo: HOLD, reps: 2, muscles: musclesSide('rozciaganie.s_bark', 1, 'L'),
    thumb: { t: 2.6, eye: v(3.4, 1.45, 0.6), look: v(0.8, 1.3, 0), fov: 26 },
    root: { at: v(0.75, 0.96, 0), pitch: 90 },
    after(D) { const e = D.k * D.k * (3 - 2 * D.k), w = mix(BARK.w0, BARK.w1, e);
      D.arm.L = { wrist: w, pole: [1, -0.25, 0.2], hand: { fwd: norm([0.25 - 0.45 * e, 0, -1]), palm: [-1, 0, 0], curl: 10 } };
      const EL = build(D).elbowL;   /* the other hand holds the arm just above the elbow, from the front, and draws it to the chest */
      D.arm.R = { wrist: add(EL, [0.09, -0.085, 0.035]), pole: [0.2, -1, -0.5], hand: { fwd: norm([-0.12, 1, 0]), palm: [-1, 0, 0], curl: 18 } }; },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { wrist: BARK.w0, pole: v(1, -0.25, 0.2), fwd: v(0.25, 0, -1), palm: v(-1, 0, 0) }, R: { wrist: v(1.0, 1.3, 0.0), pole: v(0.2, -1, 0.5), fwd: v(0, 1, 0), palm: v(-1, 0, 0) } }, leg: standFoot },
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: {}, R: {} }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(3.6, 1.5, 1.0), v(3.5, 1.45, 0.5)], look: [v(0.8, 1.28, 0), v(0.8, 1.28, 0)], fov: 26, focus: v(0.9, 1.4, 0), lens: 0.006, title: 'BARK W POPRZEK KLATKI' },   // the back of the shoulder shows from behind, so the second shot lights it
      { from: 5, to: 10, eye: [v(-1.6, 1.6, 1.7), v(-1.3, 1.55, 2.0)], look: [v(0.8, 1.3, 0), v(0.8, 1.28, 0)], fov: 28, focus: v(0.8, 1.4, 0.1), lens: 0.004, cue: 'text', text: 'PROSTA RĘKA DO KLATKI, BARK NISKO', muscles: true }
    ]
  };

  /* Triceps behind the head (rozciaganie.s_triceps): standing tall; one elbow points up above the head with its hand between the shoulder blades,
     the other hand presses that elbow lightly. The left arm is the one stretched. */
  const TRI = { w0: v(0.578, 1.48, 0.1), w1: v(0.585, 1.44, 0.035), p0: v(0.7, 1, 0.45), p1: v(0.3, 1, 0.25) };   // the left wrist and the way its elbow points, before and at the end
  E.s_triceps = {
    title: 'Triceps za głową', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, sides: true, overhead: 'L',
    tempo: HOLD, reps: 2, muscles: musclesSide('rozciaganie.s_triceps', 1, 'L'),
    thumb: { t: 2.6, eye: v(-1.9, 1.7, 1.6), look: v(0.75, 1.45, 0), fov: 26 },
    root: { at: v(0.75, 0.96, 0), pitch: 90 },
    after(D) { const e = D.k * D.k * (3 - 2 * D.k);
      D.arm.L = { wrist: mix(TRI.w0, TRI.w1, e), pole: mix(TRI.p0, TRI.p1, e), hand: { fwd: norm([0.1, -1, -0.25]), palm: [1, 0, 0], curl: 12 } };
      const EL = build(D).elbowL;   /* the other hand lies on the elbow from above */
      D.arm.R = { wrist: add(EL, [0.0, 0.098, -0.095]), pole: [0.3, 1, -0.6], hand: { fwd: norm([0, -0.25, 1]), palm: [0, -1, 0], curl: 16 } }; },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: 8, head: 4 }, arm: { L: { wrist: TRI.w0, pole: TRI.p0, fwd: v(0.1, -1, -0.25), palm: v(1, 0, 0) }, R: { wrist: v(0.8, 1.8, 0.0), pole: v(0.3, 1, 0.6), fwd: v(0, -0.25, -1), palm: v(0, -1, 0) } }, leg: standFoot },
      { spine: { lumbar: 1, thoracic: 2, neck: 8, head: 4 }, arm: { L: {}, R: {} }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(-1.8, 1.75, 1.9), v(-1.5, 1.7, 2.2)], look: [v(0.75, 1.42, 0), v(0.75, 1.4, 0)], fov: 27, focus: v(0.7, 1.6, 0.1), lens: 0.006, title: 'TRICEPS ZA GŁOWĄ', muscles: true },
      { from: 5, to: 10, eye: [v(3.5, 1.55, 1.2), v(3.4, 1.5, 0.7)], look: [v(0.78, 1.4, 0), v(0.78, 1.4, 0)], fov: 27, focus: v(0.8, 1.6, 0.1), lens: 0.004, cue: 'text', text: 'ŁOKIEĆ NAD GŁOWĄ, DRUGA RĘKA LEKKO DOCISKA' }
    ]
  };

  /* Biceps at a wall (rozciaganie.s_biceps): standing beside a wall; one straight arm reaches back at shoulder height with its palm on the wall, thumb up;
     the trunk turns away from that arm. The left arm is the one stretched. */
  const WALL_LEFT = { c: v(0.5, 1.0, 0.33), h: v(0.6, 1.0, 0.03), r: 0.012 };   // a wall along the figure's left side, its face at z = 0.3
  E.s_biceps = {
    title: 'Biceps przy ścianie', kind: 'keyed', matX: 0.72, poster: 2.6, standing: true, sides: true, wallBiceps: 'L', boxes: [WALL_LEFT],
    tempo: HOLD, reps: 2, muscles: musclesSide('rozciaganie.s_biceps', 1, 'L'),
    thumb: { t: 2.6, eye: v(-1.5, 2.0, -2.3), look: v(0.5, 1.2, 0.1), fov: 28 },
    root: { at: v(0.75, 0.96, 0), pitch: 90 },
    poses: [
      { spine: { lumbar: 1, thoracic: 2, neck: -3, head: 0 }, arm: { L: { wrist: v(0.29, 1.43, 0.259), pole: v(0, -1, -0.2), fwd: v(-1, 0, 0), palm: v(0, 0, 1) }, R: { flex: 3, out: 7, elbow: 10 } }, leg: standFoot },
      { spine: { lumbar: [1, 0, 8], thoracic: [2, 0, 18], neck: [-3, 0, 0], head: 0 }, arm: { L: {}, R: { flex: 3, out: 7, elbow: 10 } }, leg: {} }
    ],
    shots: [
      { from: 0, to: 5, eye: [v(-1.5, 2.0, -2.3), v(-1.1, 1.9, -2.5)], look: [v(0.5, 1.2, 0.1), v(0.5, 1.18, 0.1)], fov: 30, focus: v(0.5, 1.4, 0.1), lens: 0.006, title: 'BICEPS PRZY ŚCIANIE' },   // the biceps faces up here: the view from above lights it
      { from: 5, to: 10, eye: [v(0.6, 3.6, -0.9), v(0.75, 3.6, -0.6)], look: [v(0.6, 1.3, 0.05), v(0.62, 1.3, 0.05)], fov: 30, focus: v(0.6, 1.5, 0.1), lens: 0.004, cue: 'text', text: 'DŁOŃ NA ŚCIANIE ZA SOBĄ, TUŁÓW OD RĘKI', muscles: true }
    ]
  };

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

  /* A hand closed round a handle or a bar: where the middle of the handle lies (forward of the wrist, out of the palm) and how thick it is,
     and the joints of the thumb (forward, to the little finger, out of the palm), which goes round the other side and lies over the fingers. */
  const GRIP = { f: 0.075, n: 0.0175, r: 0.0135, gap: 0.0006, thumb: [[0.0448, -0.045, 0.0152], [0.058, -0.0506, 0.0482], [0.0747, -0.0242, 0.0661]] };
  /* a hand that holds nothing and rests on nothing: the fingers a little bent, more so towards the little finger, the thumb loose beside them */
  const REST = { bend: { index: [14, 22, 14], middle: [20, 26, 16], ring: [25, 30, 18], little: [28, 32, 18] }, thumb: [[0.053, -0.05, -0.006], [0.08, -0.056, 0.008], [0.103, -0.052, 0.02]] };

  /* The joints of one hand. w is the wrist, s is 1 for the left hand and -1 for the right; fwd is where the fingers point and
     palm where the palm faces. A hand planted on the mat points along the floor with the palm down (fwd may then be its yaw in degrees). */
  /* supine: the palm turns from facing the body to facing the shoulder (1) early in the lift, done before the forearm is level */
  const supineAt = (a, b, k) => { const u = Math.max(0, Math.min(1, (k - 0.04) / 0.38)); return (a || 0) + ((b || 0) - (a || 0)) * u * u * (3 - 2 * u); };
  const curlAt = (a, b, k) => typeof a === 'string' ? a : (a || 0) + (b - (a || 0)) * k;
  function hand(w, s, fwd, palm, curl) {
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
      if (curl === 'fist') {
        /* a closed fist round a band: the first bone stands straight off the palm, the second runs back along it, the third presses the tip on the band; the fingers stay side by side */
        let a = 0; F.bones.forEach((l, i) => { a += (FIST.bend[i] - (i === 2 && F.name === 'little' ? 28 : 0)) * rad; const fan = F.fan * (1 - i * 0.5) * 0.12 * rad; p = add(p, mul(add(mul(add(mul(f, Math.cos(fan)), mul(o, Math.sin(fan))), Math.cos(a)), mul(n, Math.sin(a))), l)); pts.push(p); });
      } else if (curl === 'grip') {
        /* each bone bends until it lies on the handle; the fingers stay side by side */
        let a = 0; F.bones.forEach((l, i) => {
          const fan = F.fan * (1 - i * 0.5) * 0.12 * rad, R = GRIP.r + F.r * (1 - 0.06 * i) + GRIP.gap;
          const dir = b => add(mul(add(mul(f, Math.cos(fan)), mul(o, Math.sin(fan))), Math.cos(b)), mul(n, Math.sin(b)));
          const px = dot(sub(p, base), f) - GRIP.f, pn = dot(sub(p, base), n) - GRIP.n;
          const near = b => { const ux = Math.cos(b) * Math.cos(fan), un = Math.sin(b), q = ux * ux + un * un, u = Math.max(0, Math.min(l, -(px * ux + pn * un) / q)); return Math.hypot(px + ux * u, pn + un * u); };
          const from = a; while (a < from + 1.95 && near(a + 0.004) >= R) a += 0.004;
          p = add(p, mul(dir(a), l)); pts.push(p);
        });
      } else if (curl && curl.lay) {
        /* laid on the body by restHand: every bone at the angle at which it touches what is under it */
        const q = curl.lay[F.name], fan = F.fan * 0.3 * rad; let a = 0; F.bones.forEach((l, i) => { a += q[i]; p = add(p, mul(add(mul(add(mul(f, Math.cos(fan)), mul(o, Math.sin(fan))), Math.cos(a)), mul(n, Math.sin(a))), l)); pts.push(p); });
      } else if (curl === 'lay') {
        /* a hand laid on the body (woman.js): the fingers close together, bent a little over its roundness */
        let a = 0; F.bones.forEach((l, i) => { a += [7, 9, 7][i] * rad; const fan = F.fan * 0.3 * rad; p = add(p, mul(add(mul(add(mul(f, Math.cos(fan)), mul(o, Math.sin(fan))), Math.cos(a)), mul(n, Math.sin(a))), l)); pts.push(p); });
      } else if (curl === 'rest') {
        let a = 0; F.bones.forEach((l, i) => { a += REST.bend[F.name][i] * rad; const fan = F.fan * 0.4 * rad; p = add(p, mul(add(mul(add(mul(f, Math.cos(fan)), mul(o, Math.sin(fan))), Math.cos(a)), mul(n, Math.sin(a))), l)); pts.push(p); });
      } else if (curl) {
        /* a free hand that holds something round: every joint of the finger bends toward the palm by curl degrees */
        let dir = d, nn = n; F.bones.forEach((l, i) => { const a = curl * rad * (i ? 1 : 0.6), d2 = add(mul(dir, Math.cos(a)), mul(nn, Math.sin(a))); nn = sub(mul(nn, Math.cos(a)), mul(dir, Math.sin(a))); dir = d2; p = add(p, mul(dir, l)); pts.push(p); });
      } else F.bones.forEach((l, i) => { p = step(p, d, l, hs[i]); pts.push(p); });
      H.fingers.push({ name: F.name, r: F.r + (curl === 'fist' ? 0.0008 : 0), pts: pts, meta: at(0.014, F.at[1] * 0.6, 0.0235) });
    });
    const T = HAND.thumb, hs = [0.0165, 0.0135, 0.011]; let p = at(T.at[0], T.at[1], 0.0205); const tp = [p];
    if (curl === 'fist') FIST.thumb.forEach(q => tp.push(at(q[0], q[1], q[2])));   /* the thumb lies over the bent fingers */
    else if (curl === 'lay' || (curl && curl.lay)) [[0.056, -0.046, 0.016], [0.084, -0.05, 0.014], [0.106, -0.048, 0.009]].forEach(q => tp.push(at(q[0], q[1], q[2])));   /* the thumb lies along the index finger */
    else if (curl === 'grip' || curl === 'rest') (curl === 'grip' ? GRIP : REST).thumb.forEach(q => tp.push(at(q[0], q[1], -q[2])));
    else T.bones.forEach((l, i) => { p = step(p, ray(T.fan + i * 14), l, hs[i]); tp.push(p); });
    H.thumb = { r: T.r, pts: tp }; H.fist = curl === 'fist'; H.grip = curl === 'grip';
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
      const m = sides(ex, t), k = m.k, first = m.S === 'L';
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
    /* ex.sweep: from one side straight to the other, p from the right side (0) to the left (1) */
    if (ex.sweep) { const p = phase(t, ex.tempo), c = 2 * p - 1, L = c >= 0; return { k: Math.abs(c), p: p, S: L ? 'L' : 'R', o: L ? 'R' : 'L', s: L ? 1 : -1 }; }
    if (ex.guided) { /* the parts are shown on the first side, the repetitions at the end go side by side */
      const end = ex.shots[ex.shots.length - 1], u = ((t % end.to) + end.to) % end.to; if (u < end.from) return { k: taught(ex, u), S: 'L', o: 'R', s: 1 }; t = u - end.from; }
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
    /* the shins lifted off the mat, by so many degrees, the toes pointing away: only the knees carry the body */
    if (ex.shinUp) ['L', 'R'].forEach(S => { const a = ex.shinUp * rad, L1 = D.leg[S]; L1.ankle = [K[0] - Math.cos(a) * B.shin, K[1] + Math.sin(a) * B.shin, L1.ankle[2]]; L1.foot = { point: 50 }; });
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
  /* the crunch: lying on the back, thighs upright and shins level, the fingertips at the temples and the elbows out to the sides;
     the upper back curls off the mat and goes back down, the pelvis and the legs stay where they are. The hands are placed from the head,
     so they travel with it and never pull it. */
  SOLVERS.crunch = function (ex, t, k) {
    const lerp = (a, b) => a + (b - a) * k, sp = {}; ['lumbar', 'thoracic', 'neck', 'head'].forEach(n => { sp[n] = lerp(ex.spine[0][n], ex.spine[1][n]); });
    const D = { k: k, root: { at: ex.pelvis, f: frame(-ex.tilt, 0, 180) }, spine: sp, arm: { L: { flex: 0 }, R: { flex: 0 } }, leg: {} };
    ['L', 'R'].forEach(S => { D.leg[S] = { flex: ex.leg, knee: ex.knee }; });
    if (ex.overhead) { const F = build(D).frames.chest; ['L', 'R'].forEach(S => { D.arm[S] = Object.assign({ palm: mul(F.lt, S === 'L' ? -1 : 1) }, ex.overhead); }); }   // straight arms past the head, at one angle to the chest, palms facing each other
    else headHands(D, ex.hands);
    return D;
  };
  /* both hands behind the head, the elbows out to the sides: placed from the head, so they travel with it and never pull it */
  function headHands(D, G, fwdOf) {
    const J = build(D), F = J.frames.head, C = add(add(J.head, mul(F.ax, 0.027)), mul(F.bk, 0.013));   // the middle of the skull
    ['L', 'R'].forEach(S => {
      /* the hand holds the back of the skull behind the ear: u is where on the skull the palm lies, the fingers run along it toward the middle */
      const s = S === 'L' ? 1 : -1, u = norm(add(add(mul(F.lt, s), mul(F.ax, G.up)), mul(F.bk, -G.front)));
      const t0 = add(add(mul(F.ax, G.crown), mul(F.bk, G.back)), mul(F.lt, -s * G.medial)), fwd = norm(sub(t0, mul(u, dot(t0, u)))), wr = sub(add(C, mul(u, 0.082 + HAND.wristY + G.gap)), mul(fwd, G.reach));
      const q = fwdOf ? fwdOf(S) : 0;   // how far this elbow swings to the front and inward, 0 to 1
      D.arm[S] = { wrist: wr, pole: add(mul(J.frames.chest.lt, s * (1 - 1.5 * q)), mul(J.frames.chest.bk, -G.lift - 1.6 * q)), hand: { fwd: fwd, palm: mul(u, -1), curl: G.curl }, free: true };
    });
  }
  /* Lying on the back, the pelvis resting on the mat: the spine and the legs go from a first pose to a second one and back.
     ex.spine = [first, second], each { lumbar, thoracic, neck, head } with a number or [flex, side, twist] per joint;
     ex.legs = [first, second], each { flex, knee } for both legs, or with ex.alternate { in: the leg of the side that works, out: the other leg };
     a leg given as { ankle } stands on the mat with a flat foot.
     ex.alternate: the repetitions go side by side, and the side bend and twist of the second pose change sign with the side.
     ex.arms: 'floor' (palms on the mat beside the body), 'head' (ex.hands, as in the crunch) or 'reach' (the hand of the working side goes to its heel). */
  SOLVERS.supine = function (ex, t, k0) {
    const m = ex.alternate ? sides(ex, t) : { k: k0, s: 1, S: 'L', o: 'R' }, k = m.k, lerp = (a, b, q) => a + (b - a) * q, b3 = x => Array.isArray(x) ? x : [x || 0, 0, 0];
    /* sg: the sign of sideways things, so that the figure bends and turns toward the side that works */
    const sg = m.s, sp = {}; ['lumbar', 'thoracic', 'neck', 'head'].forEach(n => { const a = b3(ex.spine[0][n]), b = b3(ex.spine[1][n]); sp[n] = [lerp(a[0], b[0], k), lerp(a[1], b[1] * sg, k), lerp(a[2], -b[2] * sg, ex.twistLate ? k * k : k)]; });   // twistLate: first up, then round
    const f = frame(-ex.tilt, 0, 180), D = { k: k, root: { at: ex.pelvis, f: f }, spine: sp, arm: { L: { flex: 0 }, R: { flex: 0 } }, leg: {} };
    /* ex.curl: the pelvis rolls up from the tailbone: the spine below the chest rounds, the chest and the head stay where they lie */
    const cu = ex.curl ? hipCurl(ex, t) : null;
    if (cu) { D.k = (cu.legs + cu.hips) / 2; D.leg = { L: { flex: 0, knee: 0 }, R: { flex: 0, knee: 0 } }; const at = build(D).chest; sp.lumbar[0] += ex.curl.lumbar * cu.hips; sp.thoracic[0] += ex.curl.thoracic * cu.hips; D.root = { at: ex.pelvis, f: frame(-ex.tilt - (ex.curl.lumbar + ex.curl.thoracic) * cu.hips, 0, 180) }; D.root.at = add(ex.pelvis, sub(at, build(D).chest)); }
    const legOf = (a, b, q) => a.ankle ? null : { flex: lerp(a.flex, b.flex, q), knee: lerp(a.knee, b.knee, q), out: lerp(a.out || 0, b.out || 0, q), foot: { point: lerp(a.point == null ? 20 : a.point, b.point == null ? 20 : b.point, q) } };
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, A = ex.legs[0], Bq = ex.legs[1], second = ex.alternate && Bq.in ? (S === m.S ? Bq.in : Bq.out) : Bq;
      if (ex.sweep) D.leg[S] = legOf(Bq.out, Bq.in, S === 'L' ? m.p : 1 - m.p); else if (ex.curl) D.leg[S] = legOf(A, Bq, cu.legs);
      else D.leg[S] = A.ankle ? { ankle: [A.ankle[0], A.ankle[1], f.lt[2] * s * A.ankle[2]], pole: [0, 1, 0], foot: { flat: [-1, 0, 0] } } : legOf(A, second, k);
    });
    if (cu) ['L', 'R'].forEach(S => { D.leg[S].flex += ex.curl.hip * cu.hips; });
    if (ex.alternate) D.moving = m.S;
    /* in a movement done side by side the elbow opposite the working leg swings forward, toward that knee */
    if (ex.arms === 'head') headHands(D, ex.hands, ex.alternate && ex.elbowIn ? S => S === m.o ? ex.elbowIn * (ex.sweep ? k * k * (3 - 2 * k) : k) : 0 : null);
    else {
      const J = build(D), G = ex.hands;
      ['L', 'R'].forEach(S => {
        const s = S === 'L' ? 1 : -1, z = f.lt[2] * s, sh = J['shoulder' + S];
        if (ex.arms === 'floor') D.arm[S] = { wrist: [ex.pelvis[0] + G.along, HAND.wristY, z * G.wide], pole: [0.2, -0.25, z], hand: { fwd: norm([-1, 0, z * G.out]), palm: [0, -1, 0] } };
        else if (ex.arms === 'toes') {
          /* toes: both arms point up and a little toward the legs; the hand opposite the working foot goes toward that foot, on the side of its toes, as far as the straight arm allows;
             the other one opens out to its own side meanwhile (G.wait), so the two do not meet */
          const foot = J['foot' + m.S].ball, goal = [foot[0] + G.before, foot[1], foot[2] + z * G.side], d0 = norm([G.lean, 1, 0]), dir = S === m.o ? norm(mix(d0, norm(sub(goal, sh)), k)) : norm(mix(d0, norm([G.wait[0], G.wait[1], z * G.wait[2]]), k)), pm = [0, 0, -z];
          D.arm[S] = { wrist: add(sh, mul(dir, (B.upper + B.fore) * G.bend)), pole: [0.4, 0, z], hand: { fwd: dir, palm: norm(sub(pm, mul(dir, dot(pm, dir)))) }, free: true };
        }
        else {
          /* reach: the hands hover beside the hips; the hand of the working side goes on to its heel, as far as the arm allows */
          const rest = [ex.pelvis[0] + G.along, G.high, z * G.wide], heel = J['heel' + S], goal = [heel[0] + G.short, heel[1] + G.over, heel[2] + z * G.beside];
          let w = S === m.S ? mix(rest, goal, k) : rest; const dv = sub(w, sh), far = (B.upper + B.fore) * 0.995; if (len(dv) > far) w = add(sh, mul(norm(dv), far));
          D.arm[S] = { wrist: w, pole: [0.1, -0.3, z], hand: { fwd: norm(sub(w, sh)), palm: norm([0, -0.3, -z]) }, free: true };
        }
      });
    }
    return D;
  };
  /* the parts of a repetition with ex.curl: how far the legs (0 straight, 1 at the chest) and the hips (0 on the mat, 1 rolled up) are */
  function hipCurl(ex, t) {
    const P = ex.curl.parts, T = P.reduce((a, b) => a + b, 0), e = x => { x = Math.max(0, Math.min(1, x)); return (1 - Math.cos(Math.PI * x)) / 2; }, u = ((t % T) + T) % T, h = P[0] + P[1] + P[2];
    return u < h ? { legs: e(u / P[0]), hips: e((u - P[0]) / P[1]) } : { legs: 1 - e((u - h - P[3]) / P[4]), hips: 1 - e((u - h) / P[3]) };
  }
  /* the side plank: the figure lies on its right side with the chest to the camera, held up by the right forearm (elbow under the shoulder, forearm
     pointing forward) and by the outer edge of the lower foot, or by the lower knee when ex.knees is set; the upper hand rests on the hip, or the upper arm points at the ceiling when ex.armUp is set.
     The body is one line from the support to the head; the upper leg lies on the lower one, or is held lifted by ex.lift degrees. A hold: it only breathes. */
  SOLVERS.sideplank = function (ex, t, k, breath) {
    const reach = (ex.knees ? 0 : B.shin) + B.thigh + B.spine, P0 = ex.support, elY = 0.0455, sy = elY + B.upper;   // the upper arm stands upright on the elbow
    /* the angle of the body: the lower shoulder ends at the height the upright upper arm gives it */
    let th = 0.2; for (let i = 0; i < 30; i++) th = Math.asin((sy - P0[1] + (B.shW - B.hipW) * Math.cos(th)) / reach);
    const f = frame(th / rad, 0, -90), hipR = add(P0, mul(f.ax, reach - B.spine)), pelvis = add(hipR, mul(f.lt, B.hipW));
    const D = { root: { at: pelvis, f: f }, spine: ex.spine || {}, arm: {}, leg: {} }, shR = add(add(pelvis, mul(f.ax, B.spine)), mul(f.lt, -B.shW));
    /* the supporting arm: the elbow on the mat under the shoulder, the forearm and the flat hand pointing the way the chest faces */
    const el = [shR[0], elY, shR[2]], fl = Math.sqrt(B.fore * B.fore - (elY - HAND.wristY) * (elY - HAND.wristY)) / Math.hypot(ex.forearm[0], ex.forearm[1]), wr = [el[0] + ex.forearm[0] * fl, HAND.wristY, el[2] + ex.forearm[1] * fl];
    D.arm.R = { wrist: wr, elbowAt: el, pole: [0, -1, 0.3], hand: -Math.atan2(ex.forearm[1], ex.forearm[0]) / rad };
    /* the free hand on the upper hip, the elbow pointing up and a little back */
    const hipL = add(pelvis, mul(f.lt, B.hipW)), G = ex.hand;
    if (ex.armUp) D.arm.L = { flex: 0, out: ex.armUp, elbow: 6 }; else
    D.arm.L = { wrist: add(add(add(hipL, mul(f.lt, G.up)), mul(f.ax, G.along)), mul(f.bk, -G.front)), pole: add(mul(f.lt, 1), mul(f.bk, G.back)), hand: { fwd: norm(add(mul(f.ax, -1), mul(f.bk, -G.turn))), palm: norm(add(mul(f.lt, -1), mul(f.bk, G.tilt))), curl: G.curl }, free: true };
    if (ex.knees) { D.leg.R = { flex: 0, knee: ex.kneeBend, foot: { point: 70 } }; D.leg.L = { flex: 0, out: -ex.stack, knee: ex.kneeBend, foot: { point: 70 } }; }
    else { D.leg.R = { flex: 0, knee: 0 }; D.leg.L = { flex: 0, out: ex.lift ? ex.lift : -ex.stack, knee: 0 }; }
    if (!ex.guided || ex.lowHip == null) return D;
    /* a taught film shows the way up: k 0 is lying on the hip, k 1 the hold. The lower knee and the elbow stay where they are; the thigh and the trunk make an angle
       at the hip that opens until they are one line, the spine bends sideways by what the pelvis does not take */
    D.k = k; const y = ex.lowHip + (hipR[1] - ex.lowHip) * k, a1 = Math.asin((y - P0[1]) / B.thigh) / rad, free = D.arm.L;
    const place = a2 => { const a0 = (a1 + a2) / 2, g = frame(a0, 0, -90); D.root = { at: pelvis, f: g }; D.spine = Object.assign({}, ex.spine, { lumbar: [0, (a2 - a0) / 2, 0], thoracic: [0, (a2 - a0) / 2, 0] }); D.leg.R.out = a1 - a0; D.leg.L.out = -ex.stack - a1 + a0;
      delete D.arm.R; D.arm.R = { flex: 0, elbow: 0 }; const J = build(D), go = sub(P0, J.kneeR); D.root.at = add(D.root.at, go); return add(J.shoulderR, go); };
    let lo = th / rad, hi = lo + 45; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2, s = place(mid); if (s[1] < elY + Math.sqrt(Math.max(0, B.upper * B.upper - (s[0] - el[0]) * (s[0] - el[0])))) lo = mid; else hi = mid; }
    const s1 = place((lo + hi) / 2), g = D.root.f, h1 = add(D.root.at, mul(g.lt, B.hipW)); D.arm.R = { wrist: wr, elbowAt: el, pole: [0, -1, 0.3], hand: -Math.atan2(ex.forearm[1], ex.forearm[0]) / rad };
    D.arm.L = Object.assign({}, free, { wrist: add(add(add(h1, mul(g.lt, G.up)), mul(g.ax, G.along)), mul(g.bk, -G.front)), pole: add(mul(g.lt, 1), mul(g.bk, G.back)), hand: { fwd: norm(add(mul(g.ax, -1), mul(g.bk, -G.turn))), palm: norm(add(mul(g.lt, -1), mul(g.bk, G.tilt))), curl: G.curl } });
    return D;
  };
  /* A movement between two poses given outright. The hips stay where they are (ex.root { at, pitch, yaw, roll }) or travel between two places
     (at: [first, second], pitch: [first, second]), or go up with the ankle of a leg that stands on the ball of its foot (onBall: 'L', ankle: where that ankle starts).
     ex.poses = [first, second]; a pose is { spine, arm, leg }. An arm or a leg is one description for both sides, or { L, R }, or, in a movement
     done side by side (ex.alternate), { in: the limb of the side that works, out: the other one, opp: true when the arm of the opposite side works }.
     A limb is free ({ flex, out, elbow, spin } or { flex, out, knee, point }) or placed by its end ({ wrist, pole, palm } or { ankle, pole }; z is given
     for the left side and mirrored); an end that moves travels on an arc lifted by `arc` metres. A leg { ball, raise } stands on the ball of its foot
     with the heel lifted by raise degrees; a second ball with an arc is a step to that place. ex.arms 'head' puts both hands behind the head instead. ex.holds lists what the hands hold
     ({ type: 'dumbbell', hand: 'L' | 'R' }): the thing follows the palm.
     The sideways bend and the twist of the second pose change sign with the side. */
  SOLVERS.keyed = function (ex, t, k0) {
    const m = ex.alternate ? sides(ex, t) : { k: k0, s: 1, S: 'L', o: 'R' }, k = m.k, lerp = (a, b, q) => a + (b - a) * q, b3 = x => Array.isArray(x) ? x : [x || 0, 0, 0];
    const P0 = ex.poses[0], P1 = ex.poses[1], R0 = ex.root, pitch = Array.isArray(R0.pitch) ? lerp(R0.pitch[0], R0.pitch[1], k) : R0.pitch || 0, rootAt = Array.isArray(R0.at[0]) ? add(mix(R0.at[0], R0.at[1], k), [0, (R0.arc || 0) * Math.sin(Math.PI * k), 0]) : R0.at;   /* arc: the hips travel on a curve lifted by that much half way */
    const f = frame(pitch, R0.yaw || 0, R0.roll || 0), zl = R0.roll ? -1 : 1, sp = {};
    ['lumbar', 'thoracic', 'neck', 'head'].forEach(n => { const a = b3((P0.spine || {})[n]), b = b3((P1.spine || {})[n]); sp[n] = [lerp(a[0], b[0], k), lerp(a[1], b[1] * m.s, k), lerp(a[2], b[2] * m.s * (ex.twistSign || 1), k)]; });
    const D = { k: k, root: { at: rootAt, f: f }, spine: sp, arm: {}, leg: {} };
    const pick = (o, S, arm) => !o ? {} : o.in ? (S === (arm && o.opp ? m.o : m.S) ? o.in : o.out) : o[S] || o;
    const NUM = ['flex', 'out', 'yaw', 'elbow', 'spin', 'knee', 'point', 'turn'];
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, z = zl * s, mir = q => [q[0], q[1], z * q[2]];
      [['arm', 'wrist'], ['leg', 'ankle']].forEach(([kind, end]) => {
        const a = pick(P0[kind], S, kind === 'arm'), b = pick(P1[kind], S, kind === 'arm'), o = {};
        if (a.ball) {
          /* on the ball of the foot: the ball and the toes stay on the floor, the heel comes up and takes the ankle with it */
          const r = lerp(a.raise || 0, b.raise == null ? a.raise || 0 : b.raise, k) * rad, bl = add(mix(mir(a.ball), mir(b.ball || a.ball), k), [0, (b.arc || 0) * Math.sin(Math.PI * k), 0]), e1 = [Math.cos(r), -Math.sin(r), 0], n = [-Math.sin(r), -Math.cos(r), 0];
          /* (the rounded sole would leave the floor by a few millimetres as the foot tips: the ball is set that much lower) */
          o.ankle = add(add([bl[0], 0.0435 + bl[1] - 0.0048 * Math.pow(Math.sin(r), 1.7), bl[2]], mul(e1, -FOOT.ball[0])), mul(n, -FOOT.ball[1])); o.pole = mir(mix(a.pole || [1, 0, 0], b.pole || a.pole || [1, 0, 0], k)); o.foot = { set: { e1: e1, n: n, toe: [1, 0, 0] } };
        } else if (a[end]) {
          const e0 = mir(a[end]), e1 = mir(b[end] || a[end]), moves = len(sub(e0, e1)) > 1e-9, e = add(mix(e0, e1, k), [0, (b.arc || 0) * Math.sin(Math.PI * k), 0]);
          o[end] = e; o.pole = mir(mix(a.pole || [0, 1, 0], b.pole || a.pole || [0, 1, 0], k));
          if (kind === 'arm') { if (moves || a.palm) { const f0 = mir(a.fwd || [1, 0, 0]), f1 = mir(b.fwd || a.fwd || [1, 0, 0]), p0 = mir(a.palm || [0, -1, 0]), p1 = mir(b.palm || a.palm || [0, -1, 0]), fw = norm(mix(f0, f1, k)); let pm = mix(p0, p1, k); pm = norm(sub(pm, mul(fw, dot(pm, fw)))); o.hand = { fwd: fw, palm: pm, curl: curlAt(a.curl, b.curl || 0, k) || undefined }; o.free = true; } else o.hand = a.yaw == null ? HAND.yaw : a.yaw; }
          else o.foot = a.foot && a.foot.flat ? { flat: mir(a.foot.flat) } : a.foot || { flat: [-1, 0, 0] };   /* the direction of a flat foot is given for the left side, like its place */
        } else {
          NUM.forEach(n => { if (a[n] != null || b[n] != null) o[n] = lerp(a[n] == null ? (b[n] || 0) : a[n], b[n] == null ? (a[n] || 0) : b[n], k); });
          /* ex.via: degrees added half way, so the arms travel round something that lies on the straight path (a band round the face) */
          if (kind === 'arm' && ex.via) Object.keys(ex.via).forEach(n => { o[n] += ex.via[n] * Math.sin(Math.PI * k); });
          if (kind === 'leg') o.foot = { point: o.point == null ? 20 : o.point }; else if (a.palm || a.curl) o.hand = { palm: a.palm ? mir(a.palm) : null, curl: curlAt(a.curl, b.curl == null ? a.curl || 0 : b.curl, k), supine: supineAt(a.supine, b.supine, k) };
          else if (ex.standing) o.hand = { curl: 'rest' };
        }
        if (kind === 'arm' && ex.fists && o.hand) o.hand.curl = 'fist';
        D[kind][S] = o;
      });
    });
    /* standing on the balls of the feet the hips go up with the ankles, so the legs stay as they were */
    if (R0.onBall) { const g = D.leg[R0.onBall].ankle; D.root.at = add(R0.at, [(g[0] - R0.ankle[0]) * 0.8, g[1] - R0.ankle[1], 0]); }
    if (ex.alternate) D.moving = m.S;
    /* ex.girdle: how far the shoulders are lifted (or, minus, drawn down by the shoulder blades) in the first and the second pose */
    if (ex.rise) D.rise = true;
    if (ex.girdle) D.girdle = lerp(ex.girdle[0], ex.girdle[1], k);
    if (ex.arms === 'head') headHands(D, ex.hands);
    /* ex.after(D, J): the last word on the pose, for things that hang on the body itself (a stick held along the back) */
    if (ex.after) ex.after(D, build(D));
    if (ex.holds) { const J = build(D); D.props = ex.holds.map(h => { const H = J['hand' + h.hand]; return { type: h.type, at: add(add(H.wrist, mul(H.fwd, h.grip == null ? 0.075 : h.grip)), mul(H.palm, HAND.wristY + 0.0135 + (h.gap || 0.004))), axis: H.out }; }); }
    return D;
  };
  /* the glute bridge: lying on the back with the feet flat on the mat; the hips go up until the trunk and the thigh are one line and the knees stand
     over the feet, then down until the seat just brushes the mat. The shoulders stay where they are, the arms lie beside the body, the head rests.
     With ex.single one leg is held off the mat, straight at the knee, its thigh beside the other thigh all the way. */
  SOLVERS.bridge = function (ex, t, k) {
    const S = ex.shoulder, A = ex.ankle, reach = B.spine + B.thigh, lt = [0, 0, -1];
    /* the top: the knee is where a straight line of trunk and thigh from the shoulders meets the shin */
    const K = ik2(S, [A[0], A[1], 0], reach, B.shin, [0, 1, 0]), top = Math.asin((K[1] - S[1]) / reach) / rad, low = Math.asin((ex.seatY - S[1]) / B.spine) / rad;
    const a = low + (top - low) * k * (ex.part || 1), f = frame(-a, 0, 180), pelvis = sub(S, mul(f.ax, B.spine));
    const D = { k: k, root: { at: pelvis, f: f }, spine: { lumbar: 0, thoracic: 0, neck: ex.neck + a * ex.neckShare, head: ex.head || 0 }, arm: {}, leg: {} };
    /* tuck: near the top the pelvis turns under the trunk by so many degrees; the lower back gets long, the chest and the shoulders stay where they are */
    if (ex.tuck) { const q = Math.max(0, Math.min(1, (k - 0.75) / 0.25)), b = ex.tuck * q * q * (3 - 2 * q); D.root.f = frame(-a - b, 0, 180); D.spine.lumbar = b; D.root.at = add(pelvis, mul(sub(add(pelvis, mul(f.ax, 0.17)), add(pelvis, mul(D.root.f.ax, 0.17))), 1)); }
    ['L', 'R'].forEach(Sd => {
      const s = Sd === 'L' ? 1 : -1, z = lt[2] * s;
      D.arm[Sd] = { wrist: [S[0] - ex.hand[0], HAND.wristY, z * ex.hand[1]], pole: [0.2, -0.25, z], hand: { fwd: norm([-1, 0, z * ex.handOut]), palm: [0, -1, 0] } };
      D.leg[Sd] = { ankle: [A[0], A[1], z * A[2]], pole: [0, 1, 0], foot: { flat: [-1, 0, 0] } };
    });
    if (ex.single) { const up = ex.single, J = build(D), Ag = angles(J); D.leg[up] = { flex: Ag['hip' + (up === 'L' ? 'R' : 'L')], knee: 0, foot: { point: 12 } }; D.moving = up; }
    if (ex.weight) {
      /* a dumbbell lies across the hip of the supporting leg and that side's hand holds it there by the handle */
      const W = ex.weight, Sd = ex.single === 'L' ? 'R' : 'L', s = Sd === 'L' ? 1 : -1, hip = add(pelvis, mul(f.lt, s * B.hipW));
      const at = add(add(add(hip, mul(f.ax, W.along)), mul(f.bk, -W.up)), mul(f.lt, s * W.side)), fwd = norm(add(mul(f.ax, -1), mul(f.lt, -s * W.turn))), palm = f.bk;
      D.props = [{ type: 'dumbbell', at: at, axis: f.lt }];
      D.arm[Sd] = { wrist: add(add(at, mul(fwd, -W.grip)), mul(palm, -(HAND.wristY + 0.0135 + W.gap))), pole: add(mul(f.lt, s), mul(f.bk, 0.5)), hand: { fwd: fwd, palm: palm, curl: W.curl }, free: true };
    }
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

  /* A taught film (ex.guided): each shot shows one part of the movement. A shot's keys are [seconds from its start, place in the movement 0..1],
     eased from one to the next; a shot without keys is the whole repetition at its own tempo. */
  function taught(ex, t) {
    const T = ex.shots[ex.shots.length - 1].to, u = ((t % T) + T) % T, s = ex.shots.find(q => u >= q.from && u < q.to) || ex.shots[0], a = u - s.from, K = s.keys;
    if (!K && ex.hold) return 1;
    /* stay: after the repetitions the body goes to the hard end once more and stays there until the film ends */
    const R = s.stay ? s.to - s.from - s.stay : 0; if (!K && s.stay && a >= R) return (1 - Math.cos(Math.PI * Math.min(1, (a - R) / ex.tempo[0]))) / 2;
    /* tense: the repetition begins with the long hold at the start pose, in which the leg is tensed, then it lets go, moves and holds the hard end; the film is cut there */
    if (!K && s.tense) { const q = ex.tempo[3] + ex.tempo[2]; return a <= q ? 0 : (1 - Math.cos(Math.PI * Math.min(1, (a - q) / ex.tempo[0]))) / 2; }
    if (!K) return phase(a, ex.tempo);
    let i = 0; while (i < K.length - 1 && a >= K[i + 1][0]) i++;
    if (a <= K[0][0]) return K[0][1]; if (i === K.length - 1) return K[i][1];
    const q = (a - K[i][0]) / (K[i + 1][0] - K[i][0]); return K[i][1] + (K[i + 1][1] - K[i][1]) * (1 - Math.cos(Math.PI * q)) / 2;
  }

  /* Which side of the body a one-sided film really shows, as a person watching sees it. The names L and R in this file are only names of the two sides of the figure:
     L lies on +z. A body that faces +x with its head up has its own left hand on -z, so in the picture every limb called L is a right one.
     Worked out from the pelvis, not assumed; make.mjs names the films by it. */
  function shownSide(ex) { const f = pose(ex, 0).frames.pelvis, left = cross(f.ax, mul(f.bk, -1)), named = ex.sides === 'R' ? 'R' : 'L'; return (dot(left, f.lt) > 0) === (named === 'L') ? 'left' : 'right'; }

  /* every joint of the figure at time t */
  function pose(ex, t) {
    measures(ex.woman);
    const k = ex.guided ? taught(ex, t) : ex.hold ? 0 : phase(t, ex.tempo);
    /* breathing: 0 breathed out, 1 breathed in */
    const breath = ex.breath ? (1 - Math.cos(2 * Math.PI * t / ex.breath)) / 2 : 0;
    const D = SOLVERS[ex.kind || 'line'](ex, t, k, breath);
    const J = build(D); J.k = D.k == null ? k : D.k; J.belly = ex.belly ? ex.belly(J.k, t) : 0; J.breath = breath; J.spec = D; J.props = D.props || []; J.glowSide = (ex.muscles || {}).side || null; J.glowBoth = ((ex.muscles || {}).both || []).map(k => RG[k]);
    /* what a rubber band is fixed to in this pose (see BAND); prims works out the way it runs */
    if (ex.band) J.band = ex.band;
    return J;
  }

  /* the skeleton from a description: spine, then each limb by its end or by its angles */
  function build(D) {
    const J = Object.assign({ woman: B.shW !== MAN.shW }, D.rise ? { rise: true, girdle: D.girdle || 0 } : {}), sp = D.spine || {}, b3 = x => Array.isArray(x) ? x : [x || 0, 0, 0];
    const f0 = D.root.f, f1 = bend(f0, ...b3(sp.lumbar)), f2 = bend(f1, ...b3(sp.thoracic)), f3 = bend(f2, ...b3(sp.neck)), f4 = bend(f3, ...b3(sp.head));
    J.frames = { pelvis: f0, waist: f1, chest: f2, neck: f3, head: f4 };
    J.pelvis = D.root.at; J.waist = add(J.pelvis, mul(f0.ax, 0.17)); J.chest = add(J.waist, mul(f1.ax, 0.19)); J.shoulderC = add(J.chest, mul(f2.ax, 0.14));
    J.neck = add(J.shoulderC, mul(f3.ax, 0.045));
    /* the head sits on the neck, the face a little ahead of the line of the spine */
    J.head = add(add(add(J.shoulderC, mul(f3.ax, B.neck)), mul(f4.ax, 0.085)), mul(f4.bk, -0.012));
    J.axis = f2.ax; J.back = f2.bk;
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, hip = add(J.pelvis, mul(f0.lt, s * B.hipW)), sh = add(add(J.shoulderC, mul(f2.lt, s * (D.girdle ? Math.sqrt(B.shW * B.shW - D.girdle * D.girdle) : B.shW))), mul(f2.ax, D.girdle || 0)), lg = D.leg[S], ar = D.arm[S];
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
        if (lg.turn) hinge = turn(hinge, td, -s * lg.turn);   /* the whole leg turned about its own length: positive brings the toes inward */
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
        /* flat: the whole sole stands on the floor, the toes pointing the given way, whatever the shin does */
        if (lg.foot && lg.foot.flat) { F = foot(ank, lg.foot.flat, [0, -1, 0]); F.toeN = [0, -1, 0]; }
        else if (lg.foot && lg.foot.set) { F = foot(ank, lg.foot.set.e1, lg.foot.set.n, lg.foot.set.toe); F.toeN = [0, -1, 0]; }
        else { F = foot(ank, e1, n); F.toeN = n; }
      }
      J['foot' + S] = F; J['ball' + S] = F.ball; J['toe' + S] = F.toe; J['heel' + S] = F.heel;
      /* the arm */
      /* armBack: the side of the upper arm the elbow points to (where the triceps lies), from the description, for the same reason */
      let el, wr, hd, aback;
      if (ar.wrist) { wr = ar.wrist; el = ar.elbowAt || ik2(sh, wr, B.upper, B.fore, ar.pole || f2.bk); aback = perpTo(ar.pole || f2.bk, sub(el, sh)) || f2.bk; hd = ar.hand && ar.hand.fwd ? hand(wr, s, ar.hand.fwd, ar.hand.palm, ar.hand.curl) : hand(wr, s, ar.hand); }
      else {
        let ud = turn(mul(f2.ax, -1), f2.lt, ar.flex || 0), hinge = f2.lt;
        if (ar.out) { ud = turn(ud, f2.bk, s * ar.out); hinge = turn(hinge, f2.bk, s * ar.out); }
        /* yaw swings the lifted arm round the long axis of the trunk: an arm held out in front opens to the side */
        if (ar.yaw) { ud = turn(ud, f2.ax, -s * ar.yaw); hinge = turn(hinge, f2.ax, -s * ar.yaw); }
        /* the elbow folds the forearm to the front of the body; spin rolls that fold about the upper arm (positive: inward) */
        if (ar.spin) hinge = turn(hinge, ud, -s * ar.spin);
        el = add(sh, mul(ud, B.upper)); const fd = turn(ud, hinge, ar.elbow || 0); wr = add(el, mul(fd, B.fore)); aback = mul(cross(hinge, ud), -1);
        /* a free hand continues the forearm, the palm facing the midline unless the description turns it */
        const inw = mul(f2.lt, -s), palm = ar.hand && ar.hand.palm ? norm(sub(ar.hand.palm, mul(fd, dot(ar.hand.palm, fd)))) : norm(sub(inw, mul(fd, dot(inw, fd))));
        const sup = ar.hand && ar.hand.supine ? ar.hand.supine * Math.PI / 2 : 0;
        hd = hand(wr, s, fd, sup ? norm(add(mul(palm, Math.cos(sup)), mul(turn(fd, hinge, 90), Math.sin(sup)))) : palm, ar.hand && ar.hand.curl);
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
      /* (with the thigh near a right angle to the pelvis that share along it vanishes: there the spread is how far the thigh leaves the plane straight ahead) */
      A['hipOut' + S] = flat ? 0 : Math.abs(along) > 0.5 ? deg(Math.atan(side / along)) : deg(Math.asin(Math.max(-1, Math.min(1, side))));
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
    /* cut: whose edge of the shorts crosses this part (1 the waistband, 2 and 3 the hem of the left and the right leg, 0 none) */
    let cut = 0;
    const P = [], fibs = [], c = (a, b, ra, rb, m, k, g, fb) => {
      let fi = -1;
      if (g) {
        const f = fb || {}, U = norm(f.U || sub(b, a)); let V = f.V || cross(U, J.back); V = sub(V, mul(U, dot(V, U))); if (len(V) < 1e-4) V = cross(U, [0, 0, 1]); V = norm(V);
        fi = fibs.length; fibs.push([U[0], U[1], U[2], f.kind || 0, V[0], V[1], V[2], 0, f.ox || 0, f.oy || 0, f.R || 0.1, f.sp || 0.06]);
      }
      P.push([a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, m || 0, k == null ? 0.02 : k, g ? RG[g] : 0, fi, cut]);
    };
    P.fib = fibs;
    /* a muscle head: it lies inside the limb and only says where the region is, so it never changes the outline of the figure (blend below 0: no surface of its own) */
    const head = (a, b, ra, rb, g, fb) => c(a, b, ra, rb, 0, -1, g, fb);
    const F = J.frames, bk = J.back, br = 1 + 0.022 * (J.breath || 0);
    /* a point given from one of the joints of the spine: along that segment, out of its back, to its left */
    const anchors = [[J.pelvis, F.pelvis], [J.waist, F.waist], [J.chest, F.chest], [J.shoulderC, F.chest], [J.head, F.head]];
    const off = (p, along, out, z) => { const f = (anchors.find(a => a[0] === p) || anchors[3])[1]; return add(add(add(p, mul(f.ax, along)), mul(f.bk, out)), mul(f.lt, z || 0)); };
    const both = fn => { fn(1); fn(-1); };
    /* the direction across a limb a-b that points away from c: the side on which the muscle that straightens the joint lies */
    const away = (a, b, c2, fallback) => { const d = norm(sub(b, a)), w = sub(c2, b), q = sub(w, mul(d, dot(w, d))); return len(q) < 0.02 ? fallback : mul(norm(q), -1); };
    /* the trunk is wider than deep: every part of it is a pair of cones side by side */
    const pair = (p, q, w1, w2, r1, r2, m, k, g) => both(s => c(off(p[0], p[1], p[2], s * w1), off(q[0], q[1], q[2], s * w2), r1, r2, m, k, g));
    /* The shorts end on three planes, one across the waist and one across each thigh, so their edges are even whatever part is on top there. Each plane: a point and the way out of the cloth. */
    P.cloth = [[off(J.waist, -0.03, 0), norm(add(F.pelvis.ax, F.waist.ax))]].concat(['L', 'R'].map(S => [mix(J['hip' + S], J['knee' + S], 0.405), norm(sub(J['knee' + S], J['hip' + S]))]));
    if (J.woman) WOMAN.parts(J, { add, mul, sub, dot, cross, norm, mix }, { c: c, head: head, off: off, both: both, pair: pair, cut: n => { cut = n; }, P: P });
    else {
    /* pelvis and seat in the shorts */
    cut = 1;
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
    /* (with the arm high, ex.rise, its upper end goes along to the armpit and up to the arm, so the muscle lengthens in one piece) */
    const latTop = s => { const top = off(J.shoulderC, -0.12, 0.03, s * 0.105); if (!J.rise) return top; const S = s > 0 ? 'L' : 'R', sh = J['shoulder' + S], el = J['elbow' + S];
      const u = Math.max(0, Math.min(1, (Math.acos(Math.max(-1, Math.min(1, -dot(norm(sub(el, sh)), F.chest.ax)))) / rad - 95) / 60)), w = u * u * (3 - 2 * u); return mix(top, add(sh, mul(bk, 0.03)), 0.8 * w); };
    both(s => c(off(J.waist, 0.09, 0.03, s * 0.075), latTop(s), 0.058, 0.066, 0, 0.035, 'najszerszy', { U: add(mul(F.chest.ax, 0.8), mul(F.chest.lt, s * 0.6)), V: add(mul(F.chest.ax, -0.6), mul(F.chest.lt, s * 0.8)) }));
    both(s => c(off(J.shoulderC, -0.125, -0.042 * br, s * 0.074), off(J.shoulderC, -0.105, -0.04 * br, s * 0.096), 0.06, 0.054, 0, 0.04, 'klatka', { U: mul(F.chest.lt, s), V: F.chest.ax, kind: 1, ox: 0.13, oy: 0.06, R: 0.13 }));
    both(s => c(off(J.shoulderC, -0.15, 0.034, s * 0.078), off(J.shoulderC, -0.075, 0.038, s * 0.098), 0.046, 0.05, 0, 0.045, 'grzbiet_gora', { U: mul(F.chest.lt, s), V: F.chest.ax }));
    c(off(J.shoulderC, 0, 0.006, 0.135), off(J.shoulderC, 0, 0.006, -0.135), 0.062, 0.062, 0);
    both(s => c(off(J.shoulderC, 0.028, 0.03, s * 0.03), off(J.shoulderC, -0.004 + Math.max(0, J.girdle || 0), 0.022, s * 0.135), 0.046, 0.04 + 0.25 * Math.max(0, J.girdle || 0), 0, 0.04, 'grzbiet_gora', { U: add(mul(F.chest.lt, s), mul(F.chest.ax, -0.35)), V: add(mul(F.chest.ax, 1), mul(F.chest.lt, s * 0.35)) }));
    cut = 0;
    /* neck and head: skull, a face that narrows to the chin, ears */
    const hd = J.head;
    c(off(J.shoulderC, 0.0, 0.016), off(hd, -0.05, 0.024), 0.05, 0.043, 0, 0.02);
    /* the side of the neck: from the top of the shoulder girdle up to the base of the skull, so it lengthens when the head tilts away */
    both(s => c(off(J.shoulderC, 0.012, 0.02, s * 0.07), off(hd, -0.05, 0.022, s * 0.03), 0.03, 0.027, 0, 0.02, 'szyja'));
    c(off(hd, 0.02, 0.022), off(hd, 0.034, 0.004), 0.08, 0.078, 0, 0.02);
    c(off(hd, 0.014, -0.026), off(hd, -0.082, -0.05), 0.066, 0.034, 0, 0.018);
    both(s => c(off(hd, -0.03, -0.004, s * 0.066), off(hd, 0.006, 0.004, s * 0.069), 0.012, 0.017, 0, 0.012));
    ['L', 'R'].forEach(S => {
      const s = S === 'L' ? 1 : -1, hip = J['hip' + S], knee = J['knee' + S], ank = J['ankle' + S], lbk = J['legBack' + S], inner = mul(F.pelvis.lt, -s);
      cut = S === 'L' ? 2 : 3;
      c(hip, mix(hip, knee, 0.38), 0.082, 0.076, 1);
      c(mix(hip, knee, 0.38), knee, 0.0735, 0.049, 0);
      /* front, back and inner side of the thigh: these parts give the shape only */
      const kf = J['legFront' + S];
      c(add(mix(hip, knee, 0.42), mul(kf, 0.014)), add(mix(hip, knee, 0.85), mul(kf, 0.01)), 0.066, 0.051, 0, 0.03);
      c(add(mix(hip, knee, 0.42), mul(kf, -0.014)), add(mix(hip, knee, 0.85), mul(kf, -0.01)), 0.064, 0.049, 0, 0.03);
      c(add(mix(hip, knee, 0.42), mul(inner, 0.014)), add(mix(hip, knee, 0.68), mul(inner, 0.01)), 0.064, 0.054, 0, 0.03);
      /* the muscles of the thigh are heads inside that shape: three in front (the inner one a drop low over the knee), two behind, two on the inner side.
         kin points to the inner side of this thigh whatever way the leg is turned. */
      { const ax = norm(sub(knee, hip)), kin = mul(norm(cross(ax, kf)), -s), at = (k, front, ins) => add(add(mix(hip, knee, k), mul(kf, front)), mul(kin, ins)), fb = { U: ax, V: kin };
        head(at(0.42, 0.046, 0), at(0.86, 0.036, 0), 0.034, 0.016, 'czworoglowe', fb);
        head(at(0.42, 0.031, -0.034), at(0.84, 0.021, -0.028), 0.036, 0.017, 'czworoglowe', fb);
        head(at(0.5, 0.033, 0.031), at(0.87, 0.024, 0.026), 0.032, 0.021, 'czworoglowe', fb);
        [-1, 1].forEach(h => head(at(0.42, -0.041, h * 0.021), at(0.86, -0.03, h * 0.022), 0.036, 0.015, 'dwuglowe', fb));
        head(at(0.4, 0.026, 0.037), at(0.74, 0.016, 0.035), 0.035, 0.014, 'przywodziciele', { U: ax, V: kf });
        head(at(0.4, -0.026, 0.037), at(0.82, -0.014, 0.032), 0.035, 0.014, 'przywodziciele', { U: ax, V: kf }); }
      cut = 0;
      /* the lower leg: its shape */
      c(add(knee, mul(lbk, 0.004)), add(mix(knee, ank, 0.32), mul(lbk, 0.012)), 0.047, 0.056, 0);
      c(add(mix(knee, ank, 0.32), mul(lbk, 0.012)), ank, 0.056, 0.035, 0);
      /* and the calf: two heads on its back, widest in the upper third, the inner one a little lower, both running out into the plain tendon above the heel; the shin stays plain */
      { const ax = norm(sub(ank, knee)), cin = mul(norm(cross(ax, lbk)), s), at = (k, back, ins) => add(add(mix(knee, ank, k), mul(lbk, back)), mul(cin, ins)), fb = { U: ax, V: cin };
        head(at(0.23, 0.034, -0.022), at(0.5, 0.036, -0.008), 0.034, 0.01, 'lydki', fb);
        head(at(0.26, 0.034, 0.022), at(0.57, 0.034, 0.008), 0.034, 0.01, 'lydki', fb); }
      const sh = J['shoulder' + S], el = J['elbow' + S], wr = J['wrist' + S];
      /* the shoulder muscle: its front, its side and its back */
      const cap = mix(sh, el, 0.3);
      c(sh, cap, 0.066, 0.055, 0);
      c(add(sh, mul(bk, -0.022)), add(cap, mul(bk, -0.016)), 0.062, 0.05, 0, 0.03);
      c(add(sh, mul(bk, 0.022)), add(cap, mul(bk, 0.016)), 0.062, 0.05, 0, 0.03);
      /* (the side head takes its cross direction from the back of the arm too: the arm may point straight out to the side, where the trunk gives none) */
      /* its three heads are small parts inside the rounded cap of the joint, so each lights its own share of the cap and none runs down the arm */
      const ua = norm(sub(el, sh)), tf0 = J['armBack' + S], at3 = (o, k, a) => add(add(sh, mul(o, k)), mul(ua, a));
      /* where the arm is lifted high (ex.rise) the side head turns with it, from the outside of the shoulder over its top, and both heads stretch up the arm */
      let sd = mul(F.chest.lt, s), up = 0;
      if (J.rise) { const dn = mul(F.chest.ax, -1), h = add(dn, ua), g = 1 + dot(dn, ua); up = Math.max(0, Math.min(1, (1 - g) * 0.8 + 0.3));
        if (g > 0.01) sd = add(sub(sd, mul(h, dot(sd, h) / g)), mul(ua, 2 * dot(sd, dn))); }
      c(at3(bk, -0.036, -0.012), at3(bk, -0.032, 0.022 + 0.034 * up), 0.042, 0.038, 0, 0.004, 'barki_przod', { U: ua, V: cross(ua, tf0), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      c(at3(sd, 0.024 - 0.008 * up, -0.008), at3(sd, 0.02 - 0.004 * up, 0.03 + 0.04 * up), 0.04, 0.035 - 0.008 * up, 0, 0.004 + 0.036 * up, 'barki_bok', { U: ua, V: tf0, kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      c(at3(bk, 0.036, -0.012), at3(bk, 0.032, 0.022), 0.042, 0.038, 0, 0.004, 'barki_tyl', { U: ua, V: cross(ua, tf0), kind: 1, ox: 0.17, oy: 0, R: 0.15 });
      /* an arm lifted over the head (ex.rise): the joint comes up with it, and the side of the chest and the back of the armpit follow, so the shoulder does not hang under the arm as a ball */
      if (J.rise) { const e = Math.acos(Math.max(-1, Math.min(1, -dot(ua, F.chest.ax)))) / rad, u = Math.max(0, Math.min(1, (e - 95) / 60)), w = u * u * (3 - 2 * u);
        if (w > 0.02) [[-0.03, 0.062], [0.035, 0.052]].forEach(([b, rr]) => c(add(mix(sh, el, 0.1), mul(bk, b * 0.6)), add(add(add(J.shoulderC, mul(F.chest.lt, s * 0.115)), mul(F.chest.ax, -0.13)), mul(bk, b)), rr * (0.55 + 0.35 * w), rr * (0.6 + 0.3 * w), 0, 0.05)); }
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
      /* the forearm: one head on the side it bends to and one on the other, full below the elbow and running out into the tendons before the wrist */
      { const ax = norm(sub(wr, el)), pm = norm(cross(ax, hg)), sdw = cross(ax, pm);   /* (from the hinge of the elbow, which turns smoothly, and not from the hand, which may twist fast) */
        [-1, 1].forEach(h => head(add(mix(el, wr, 0.27), mul(pm, h * 0.024)), add(mix(el, wr, 0.68), mul(pm, h * 0.018)), 0.026, 0.009, 'przedramiona', { U: ax, V: sdw })); }
    });
    /* elbows and knees are ball joints in their own colour; they come last so they stay crisp */
    ['L', 'R'].forEach(S => {
      const el = J['elbow' + S], kn = J['knee' + S], lbk = J['legBack' + S];
      c(el, add(el, [0, 1e-4, 0]), 0.041, 0.041, 6, 0.004);
      c(add(kn, mul(lbk, -0.004)), add(kn, mul(lbk, -0.0039)), 0.056, 0.056, 6, 0.004);
    });
    }
    cut = 0;
    const groups = [{ from: 0, to: P.length }];
    const group = (centre, radius, fill) => { const from = P.length; fill(); groups.push({ from: from, to: P.length, centre: centre, radius: radius }); };
    ['L', 'R'].forEach(S => {
      const H = J['hand' + S], w = H.wrist;
      group(add(w, mul(H.fwd, 0.085)), 0.125, () => {
        c(w, add(w, [0, 1e-4, 0]), J.woman ? 0.0225 : 0.0265, J.woman ? 0.0225 : 0.0265, 0, 0.016);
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
        if (J.woman) {
          /* her shoe is slimmer, with a clear heel and toe; its sole lies exactly as deep as his, so the feet stand the same way */
          c(add(heel, mul(n, 0.004)), ball, 0.0315, 0.0325, 2, 0.008);
          c(ball, toe, 0.0325, 0.025, 2, 0.01);
          c(add(ank, mul(lax, -0.012)), add(mix(ball, toe, 0.25), mul(tn, -0.008)), 0.032, 0.024, 2, 0.02);
          c(add(ank, mul(lax, 0.01)), add(ank, mul(lax, 0.03)), 0.0355, 0.0345, 2, 0.006);
          c(add(heel, mul(n, 0.0145)), add(ball, mul(n, 0.0145)), 0.026, 0.029, 5, 0.002);
          c(add(ball, mul(n, 0.0145)), add(add(ball, mul(td, 0.006)), mul(tn, 0.0155)), 0.029, 0.0235, 5, 0.002);
          c(add(add(ball, mul(td, 0.006)), mul(tn, 0.0155)), add(add(toe, mul(td, 0.002)), mul(tn, 0.0135)), 0.0235, 0.0165, 5, 0.002);
          return;
        }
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
    /* things the figure holds or leans on (J.props), each a group of its own:
       dumbbell { at: the middle of the handle, axis: along it }, a handle with a weight at each end */
    (J.props || []).forEach(pr => {
      if (pr.type === 'dumbbell') { const u = norm(pr.axis), at = k => add(pr.at, mul(u, k)), r = pr.r || 0.043;
        group(pr.at, 0.17, () => { c(at(-0.075), at(0.075), 0.0135, 0.0135, 7, 0.001); [-1, 1].forEach(e => c(at(e * 0.096), at(e * 0.122), r, r, 7, 0.001)); }); }
      if (pr.type === 'stick') group(mix(pr.a, pr.b, 0.5), len(sub(pr.a, pr.b)) / 2 + pr.r + 0.01, () => c(pr.a, pr.b, pr.r, pr.r, 7, 0.001));   /* a broomstick: one straight round piece */
    });
    /* a stretch of one side lights the muscles of that side only (muscles.side): a part of the other side loses its region.
       A part belongs to the limb it lies along; a part of the trunk to the side of the spine it is on. */
    if (J.glowSide) {
      const seg = (p, a, b) => { const ab = sub(b, a), u = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1))); return len(sub(p, add(a, mul(ab, u)))); };
      const limb = (p, S) => Math.min(seg(p, J['hip' + S], J['knee' + S]), seg(p, J['knee' + S], J['ankle' + S]), seg(p, J['shoulder' + S], J['elbow' + S]), seg(p, J['elbow' + S], J['wrist' + S]));
      P.slice(0, groups[0].to).forEach(q => { if (!q[10] || (J.glowBoth || []).indexOf(q[10]) >= 0) return; const m = mix(q.slice(0, 3), q.slice(3, 6), 0.5), dl = limb(m, 'L'), dr = limb(m, 'R');
        const side = Math.min(dl, dr) < 0.1 && Math.abs(dl - dr) > 0.02 ? (dl < dr ? 'L' : 'R') : dot(sub(m, J.pelvis), F.pelvis.lt) >= 0 ? 'L' : 'R';
        if (side !== J.glowSide) { q[10] = 0; q[11] = -1; } });
    }
    P.groups = groups;
    P.ribbon = J.band ? ribbon(J, P) : [];
    return P;
  }

  /* ---- the rubber band: a flat ribbon, 38 mm wide and 2.6 mm thick ----
     ex.band = { rest: its length with no pull on it, run: what it is fixed to, in order }. The things it can be fixed to:
       { hand: 'L', from: 'little' | 'thumb', at }    a closed fist (or a hand planted on the floor): the band comes in on that side, goes once round the palm and its end hangs out
                                                       (at: the angle it comes in at, where the pull runs along the fingers and not across them);
       { foot: 'L', along }                           under the sole, so many metres ahead of the ankle;
       { pin: J => [point, direction] }               a place on the body where it lies and does not slide: the point is moved along the direction onto the surface.
     joined: true for a closed loop that both hands hold: it runs through each fist and across to the other one, with no loose ends.
     Between them the band is a string pulled tight: straight in the air, and where the body is in the way it runs over the skin.
     { guide: J => vector } on an item pushes the first guess of the span after it to one side, so it passes that side of the knee.
     A band is a long closed loop. Besides joined there are these ways to hold it:
     ends: true       the loop is gripped flat, both strands on top of each other, and its rounded end stands out of each fist;
     cycle: true      the run is closed: it begins and ends at the first item; { hand, through: true } lets one strand pass through the closed fist;
     slung: [{...}]   (push-up) the loop ends lie under the palms and the arms stand between the two strands: the first runs over the shoulders and down in front of the arm, the other
                      (behind) over the shoulder blades and down between the arm and the trunk. down: how far below the shoulders it crosses the back; from, edge: where it comes
                      out from under the hand (forward of the wrist, to the little finger).
     strip: {...}     the same exercise with a cut strip of rubber, one layer with two ends that hang out of the fists or lie under the palms. The long bands are such strips,
                      so BAND.kind is 'strip' and every film of a long band uses it; 'loop' would bring the closed loops back. The short loop of r_psoas (spec.loop) is always closed.
     The result is a list of points { p, n: the flat side, away from what the band lies on, hw: half the width, on: what it touches there }. */
  const BAND = { kind: 'strip' }, bandOf = b => BAND.kind === 'strip' && b ? Object.assign({}, b.strip || b, b.strip ? {} : { ends: false }) : b;
  const RIB = { hw: 0.019, ht: 0.0013, lie: 0.0019 };
  /* A cross-section of a hand or a shoe is a set of circles; hull.at(a) is the point of their common outline whose outward side has the angle a (0 along X, 90 degrees along Y). */
  function hull(parts, o, X, Y, half) {
    X = norm(X); Y = norm(Y); const N = norm(cross(X, Y)), cs = [];
    for (const q of parts) for (let i = 0; i <= 12; i++) { const c = sub(mix(q.slice(0, 3), q.slice(3, 6), i / 12), o), r = q[6] + (q[7] - q[6]) * i / 12, off = Math.max(0, Math.abs(dot(c, N)) - half); if (off < r) cs.push([dot(c, X), dot(c, Y), Math.sqrt(r * r - off * off)]); }
    const u = a => add(mul(X, Math.cos(a)), mul(Y, Math.sin(a)));
    return { o: o, N: N, u: u, at: (a, lift, shift) => { const ca = Math.cos(a), sa = Math.sin(a); let m = -9, b = null; for (const c of cs) { const v = c[0] * ca + c[1] * sa + c[2]; if (v > m) { m = v; b = c; } }
      return add(add(o, mul(N, shift || 0)), add(mul(X, b[0] + ca * (b[2] + lift)), mul(Y, b[1] + sa * (b[2] + lift)))); } };
  }
  /* the angle between lo and hi at which a tight line from the target touches the outline (the side faces neither toward the target nor away from it) */
  function touch(h, target, lo, hi, lift) {
    const g = a => dot(sub(target, h.at(a, lift)), h.u(a)); let best = lo, bv = 1e9, prev = g(lo);
    for (let i = 1; i <= 48; i++) { const a = lo + (hi - lo) * i / 48, v = g(a); if (prev <= 0 !== v <= 0) { let x = a - (hi - lo) / 48, y = a, gx = prev; for (let k = 0; k < 24; k++) { const m = (x + y) / 2, gm = g(m); if (gx <= 0 === gm <= 0) { x = m; gx = gm; } else y = m; } const c = (x + y) / 2, far = len(sub(h.at(c, lift), target)); if (far < bv) { bv = far; best = c; } } prev = v; }
    if (bv < 1e9) return best;
    return Math.abs(g(lo)) < Math.abs(g(hi)) ? lo : hi;
  }
  /* the body near a point: the same surface as dist, but parts that are far away are left out first */
  function nearBody(parts) {
    const B = parts.filter(q => q[9] >= 0).map(q => ({ q: q, m: [(q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2], R: Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) / 2 + Math.max(q[6], q[7]) + 0.05 }));
    const at = p => { let d = 1; for (const b of B) { const x = p[0] - b.m[0], y = p[1] - b.m[1], z = p[2] - b.m[2]; if (x * x + y * y + z * z > b.R * b.R) continue; const di = rcone(p, b.q), k = b.q[9], h = k ? Math.max(k - Math.abs(d - di), 0) / k : 0; d = Math.min(d, di) - h * h * k * 0.25; } return d; };
    at.up = p => { const e = 0.001, g = [0, 1, 2].map(i => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return at(a) - at(b); }); return len(g) < 1e-9 ? [0, 1, 0] : norm(g); };
    return at;
  }
  /* the parts of a hand or a shoe melt into each other, so their common surface lies a little outside the circles: a point is moved out along n until it lies on it */
  const settle = (skin, p, n, lie) => { for (let i = 0; i < 5; i++) { const c = skin(p); if (c >= lie - 1e-5) break; p = add(p, mul(n, lie - c)); } return p; };
  const wide = (skin, N, hw) => p => Math.min(skin(p), skin(add(p, mul(N, hw))), skin(add(p, mul(N, -hw))));
  const around = (v, axis, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c))); };
  const flat = (n, t) => { const q = sub(n, mul(t, dot(n, t))); return len(q) < 1e-5 ? null : norm(q); };
  function ribbon(J, P) {
    const spec = bandOf(J.band), run = spec.run, body = nearBody(P.slice(0, P.groups[4].to)), groupOf = { handL: P.groups[1], handR: P.groups[2], footL: P.groups[3], footR: P.groups[4] };
    const PI = Math.PI, floor = RIB.ht + 0.0004, low = p => p[1] < floor ? [p[0], floor, p[2]] : p;
    if (spec.loop) return closed(J, P, spec);
    if (spec.slung) return slung(J, P, spec, body);
    /* every item with its outline and its middle */
    const it = run.map(r => {
      if (r.hand) { const H = J['hand' + r.hand], g = groupOf['hand' + r.hand], planted = !J['hand' + r.hand].fist, sg = r.from === 'thumb' ? -1 : 1, mid = planted ? 0.068 : 0.063, parts = P.slice(g.from + 1, g.from + 7);
        const o = add(add(H.wrist, mul(H.palm, HAND.wristY - 0.02)), mul(H.fwd, mid)); return { r: r, kind: 'hand', skin: nearBody(parts), h: hull(parts, o, mul(H.out, sg), mul(H.palm, -1), 0.014), sg: sg, H: H, planted: planted, c: o }; }
      if (r.foot) { const F = J['foot' + r.foot], g = groupOf['foot' + r.foot], lt = norm(cross(F.e1, F.n)), o = add(add(J['ankle' + r.foot], mul(F.e1, r.along)), mul(F.n, 0.055)); return { r: r, kind: 'foot', F: F, lt: lt, c: o, parts: P.slice(g.from, g.to) }; }
      const q = r.pin(J); let p = q[0]; for (let i = 0; i < 12; i++) p = add(p, mul(q[1], RIB.lie - body(p))); return { r: r, kind: 'pin', c: p, n: body.up(p) };
    });
    const out = [], put = (p, n, hw, on) => out.push({ p: p, n: n, hw: hw, on: on });
    const ends = [];   // for each item: where the band arrives and where it leaves
    it.forEach((q, i) => {
      const before = it[i - 1] || spec.cycle && it[it.length - 1], after = it[i + 1] || spec.cycle && it[0], list = []; q.list = list; const add1 = (p, n, hw) => list.push({ p: p, n: n, hw: hw, on: q.r.hand ? 'hand' + q.r.hand : q.r.foot ? 'foot' + q.r.foot : 'body' });
      if (q.kind === 'pin') return add1(q.c, q.n, RIB.hw);
      if (q.kind === 'foot') {
        /* across the sole: X to the side the band comes from, Y out of the sole */
        const from = before.c, to = after.c, sx = dot(sub(from, to), q.lt) >= 0 ? 1 : -1; const shoe = wide(nearBody(q.parts), norm(q.F.e1), RIB.hw * 0.85); q.h = hull(q.parts, q.c, mul(q.lt, sx), q.F.n, 0.012);
        const a0 = Math.min(PI / 2, touch(q.h, from, -PI / 2, PI / 2, RIB.lie)), a1 = Math.max(PI / 2, touch(q.h, to, PI / 2, 3 * PI / 2, RIB.lie)), n = Math.max(2, Math.ceil((a1 - a0) / 0.22));
        for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; add1(low(settle(shoe, q.h.at(a, RIB.lie), q.h.u(a), RIB.lie)), q.h.u(a), RIB.hw); }
        return;
      }
      if (q.r.through || spec.ends) {
        /* straight through the closed fist: the band lies on the inside of the fingers that pull on it, its width across the hollow of the fist */
        const sg = (q.r.through ? 1 : before ? 1 : -1) * (q.r.from === 'thumb' ? -1 : 1), H = q.H, at = (o, f, n) => add(add(add(H.wrist, mul(H.palm, HAND.wristY + n)), mul(H.fwd, f)), mul(H.out, o)), depth = 0.006;
        /* where it leaves the fist it turns round the root of the outer finger (the index finger on one side, the little one on the other) toward the next thing that holds it */
        const side = (o, T) => { const C = o > 0 ? [0.031, 0.082, 0.0108] : [0.031, 0.092, 0.0122], rel = T && sub(T, at(0, 0, depth)), sgn = o > 0 ? 1 : -1, P = a => [C[0] + C[2] * Math.sin(a), C[1] - C[2] * Math.cos(a)]; let a = 0;
          if (T) { const x = dot(rel, H.out) * sgn, y = dot(rel, H.fwd); for (let k = 0; k < 12; k++) { const p = P(a); a = Math.max(-0.5, Math.min(2.4, Math.atan2(y - p[1], x - p[0]))); } }
          const l = [], m = Math.ceil(Math.abs(a) / 0.3 - 1e-6); for (let k = 0; k <= m; k++) { const b = m ? a * k / m : 0, p = P(b); l.push({ p: at(sgn * p[0], p[1], depth), n: norm(add(mul(H.fwd, -Math.cos(b)), mul(H.out, sgn * Math.sin(b)))), hw: 0.011 }); } return l; };
        const inT = before && before.c, outT = after && after.c, a1 = side(sg, inT).reverse(), a2 = side(-sg, outT); a1.concat(a2).forEach(x => add1(x.p, x.n, x.hw));
        if (spec.ends) {
          /* the rounded end of the loop: out of the fist, round and back in; it sinks a little under its own weight */
          const out = mul(H.out, sg * (before ? -1 : 1)), e = before ? a2[a2.length - 1].p : a1[0].p, tear = [], m = 22, L = 0.085, W = 0.03;
          for (let k = 1; k < m; k++) { const u = k / m, l = L * Math.sin(PI * u), w = W * Math.sin(2 * PI * u) * Math.sin(PI * u); let p = low(add(add(add(e, mul(out, l)), mul(H.fwd, w)), [0, -2.2 * l * l, 0])); const c = body(p); if (c < RIB.lie + 0.002 && l > 0.012) p = low(add(p, mul(body.up(p), RIB.lie + 0.002 - c))); tear.push(p); }
          const all = [e].concat(tear), pts = tear.map((p, k) => { const t = norm(sub(all[k + 2] || e, all[k])); const n = norm(cross(H.palm, t)); return { p: p, n: n, hw: 0.0105, on: 'tail' }; });
          if (before) pts.forEach(x => list.push(x)); else { pts.reverse().forEach((x, k) => list.splice(k, 0, x)); }
        }
        if (q.r.flip) list.forEach(x => { x.n = mul(x.n, -1); });
        return;
      }
      /* round the hand: in on one side, across the palm under the fingers, up the other side, over the back of the hand and under itself; X is the side it comes in on, Y the back of the hand */
      const other = before || after, mate = spec.joined && it.find(x => x.h && x !== q), turnTo = mate ? touch(q.h, mate.c, -PI - 1.3, -PI / 2, RIB.lie) : q.planted ? -2 * PI + 0.5 : -2 * PI - PI + 0.15, a0 = q.r.at != null ? q.r.at : touch(q.h, other.c, -0.9, 1.5, RIB.lie + 0.003), n = Math.ceil((a0 - turnTo) / 0.3), w = [];
      for (let k = 0; k <= n; k++) { const a = a0 + (turnTo - a0) * k / n, u = k / n, sh = (q.planted ? [-0.008, 0.008] : [-0.005, 0.009]);
        const up = RIB.lie + 0.003 * Math.max(0, 1 - u * 1.5), p = settle(q.skin, q.h.at(a, up, (sh[0] + (sh[1] - sh[0]) * u) * (dot(q.h.N, q.H.fwd) > 0 ? 1 : -1)), q.h.u(a), up); w.push({ p: q.planted ? low(p) : p, n: q.h.u(a), hw: q.planted || mate ? 0.013 : 0.0125 - 0.003 * u, on: 'hand' + q.r.hand }); }
      /* the loose end: it leaves the hand straight on and falls (a loop has none: it runs on to the other hand) */
      if (!mate) { const L = w[w.length - 1], M = w[w.length - 2]; let dir = norm(sub(L.p, M.p)); if (dir[1] > 0) dir = norm([dir[0], -0.25, dir[2]]);   /* the loose end hangs: it never leaves the fist upwards */
        let p = L.p, nn = L.n; const m = 7, l = (spec.tail || 0.07) / m;
        if (q.planted) { dir = mul(q.H.out, q.sg); dir = norm([dir[0], -0.5, dir[2]]); }
        for (let k = 1; k <= m; k++) { const d2 = norm(add(dir, [0, -0.42, 0])); p = low(add(p, mul(d2, l))); const c = body(p); if (!q.planted && c < RIB.lie) p = add(p, mul(body.up(p), RIB.lie - c)); if (len(sub(p, w[w.length - 1].p)) < 1e-4) continue; const t = norm(sub(p, w[w.length - 1].p)); dir = q.planted && p[1] <= floor + 1e-6 ? norm([dir[0], 0, dir[2]]) : d2; nn = flat(nn, t) || nn; w.push({ p: p, n: nn, hw: 0.009, on: 'tail' }); } }
      if (q.r.flip) w.forEach(x => { x.n = mul(x.n, -1); });   /* (both sides of the band look the same: the one that needs the smaller twist) */
      if (!before) w.reverse(); w.forEach(x => list.push(x));
    });
    if (spec.joined || spec.cycle) it.push({ r: {}, list: [it[0].list[0]] });   /* a loop held in both hands: from the last hand straight back to the first */
    /* the spans between them, pulled tight over whatever is in the way */
    it.forEach((q, i) => {
      q.list.forEach(x => out.push(x)); const nx = it[i + 1]; if (!nx) return;
      const A = q.list[q.list.length - 1], Bq = nx.list[0], D = len(sub(Bq.p, A.p)), n = Math.max(8, Math.min(BAND.kind === 'strip' ? 44 : 84, Math.round(D / 0.018))), g = q.r.guide ? q.r.guide(J) : [0, 0, 0], pts = [];
      for (let k = 0; k <= n; k++) pts.push(add(mix(A.p, Bq.p, k / n), mul(g, Math.sin(PI * k / n))));
      for (let step = 0; step < (n > 44 ? 900 : 400); step++) { let moved = 0; for (let k = 1; k < n; k++) { const o = pts[k], m = mix(pts[k - 1], pts[k + 1], 0.5), w = step < (n > 44 ? 780 : 320) ? (n > 44 ? 1.88 : 1.75) : 1; let p = add(o, mul(sub(m, o), w)); const c = body(p); if (c < RIB.lie) p = add(p, mul(body.up(p), RIB.lie - c)); p = low(p); moved = Math.max(moved, Math.abs(p[0] - o[0]) + Math.abs(p[1] - o[1]) + Math.abs(p[2] - o[2])); pts[k] = p; } if (moved < 2e-6) break; }
      /* which points touch; the others lie exactly on the line between their touching neighbours */
      const on = pts.map((p, k) => k === 0 || k === n || body(p) < RIB.lie + 0.0006 || p[1] < floor + 1e-5), ground = pts.map(p => p[1] < floor + 1e-5), nn = pts.map((p, k) => k === 0 ? A.n : k === n ? Bq.n : ground[k] ? [0, A.n[1] < 0 ? -1 : 1, 0] : on[k] ? body.up(p) : null);
      let a = 0; for (let k = 1; k <= n; k++) if (on[k]) { for (let j = a + 1; j < k; j++) pts[j] = mix(pts[a], pts[k], (j - a) / (k - a)); a = k; }
      const face = q.r.face ? q.r.face(J) : null; if (face) { const k = Math.round(n / 2); if (!on[k]) nn[k] = face; }
      const held = (k) => A.on.slice(0, 4) === 'hand' && k * D / n < 0.07 || Bq.on.slice(0, 4) === 'hand' && (n - k) * D / n < 0.07; for (let k = 1; k < n; k++) if (held(k)) nn[k] = null;   /* beside the fist it only turns from the hand into its free run */
      const dir = k => norm(sub(pts[Math.min(n, k + 1)], pts[Math.max(0, k - 1)]));
      for (let k = 1; k < n; k++) if (nn[k]) nn[k] = flat(nn[k], dir(k));
      /* both sides of the band look the same, so its next stretch is taken the way round that needs the smaller turn */
      if (BAND.kind !== 'strip') { a = 0; for (let k = 1; k <= n; k++) if (nn[k]) { const t = norm(sub(pts[k], pts[a])), n0 = flat(nn[a], t), n1 = flat(nn[k], t); if (n0 && n1 && dot(n0, n1) < 0) { if (k === n) { nx.list.forEach(x => { x.n = mul(x.n, -1); }); nn[n] = Bq.n; } else nn[k] = mul(nn[k], -1); } a = k; } }
      /* the flat side turns evenly along a free span */
      a = 0; for (let k = 1; k <= n; k++) if (nn[k]) { const t = norm(sub(pts[k], pts[a])), n0 = flat(nn[a], t) || nn[k], n1 = flat(nn[k], t) || n0; let an = Math.atan2(dot(cross(n0, n1), t), dot(n0, n1)); for (let j = a + 1; j < k; j++) nn[j] = around(n0, t, an * (j - a) / (k - a)); a = k; }
      for (let k = 1; k < n; k++) { if (!on[k] && on[k - 1] !== true && on[k + 1] !== true && k % 3 && nn[k] !== face && body(pts[k]) > 0.035) continue;   /* (a straight piece needs few points) */
        const u = Math.min(1, Math.min(A.hw < RIB.hw ? k * D / n / 0.11 : 1, Bq.hw < RIB.hw ? (n - k) * D / n / 0.11 : 1)), e = u * u * (3 - 2 * u), hw = Math.min(A.hw, Bq.hw) * (1 - e) + RIB.hw * e; out.push({ p: pts[k], n: nn[k], hw: u < 1 ? hw : RIB.hw, on: ground[k] ? 'floor' : BAND.kind !== 'strip' && held(k) ? 'fist' : !on[k] ? '' : held(k) ? 'fist' : 'body' }); }
    });
    return finish(out, spec, body);
  }
  /* The loop across the back in a push-up. Each strand is a string pulled tight round the body in one plane, the plane through both hands and a line across the back: it follows the
     outline of the trunk and the arms there, runs straight over every hollow and straight from the last point it touches down to the hand. */
  function slung(J, P, spec, body) {
    const floor = RIB.ht + 0.0004, all = P.slice(0, P.groups[0].to), PI = Math.PI, H = { L: J.handL, R: J.handR };
    const spot = (S, f, o) => { const h = H[S], p = add(add(h.wrist, mul(h.fwd, f)), mul(h.out, o)); return [p[0], floor, p[2]]; };
    /* the trunk without the arms, for the strand that runs down behind them */
    const near = (p, S) => Math.min(...[['shoulder', 'elbow'], ['elbow', 'wrist']].map(([a, b]) => { const A = J[a + S], ab = sub(J[b + S], A), u = Math.max(0, Math.min(1, dot(sub(p, A), ab) / dot(ab, ab))); return len(sub(p, add(A, mul(ab, u)))); }));
    const bare = all.filter(q => { const m = mix(q.slice(0, 3), q.slice(3, 6), 0.5); return Math.min(near(m, 'L'), near(m, 'R')) > 0.055; }), bareSkin = nearBody(bare);
    const strand = ({ down: al, edge: [f, o], behind }) => {
      const trunk = behind ? bare : all, skin = behind ? bareSkin : body, hl = spot('L', f, o), hr = spot('R', f, o), mid = mix(hl, hr, 0.5), A = add(sub(J.shoulderC, mul(J.axis, al)), mul(J.back, 0.12)), X = norm(sub(hl, hr)), N = norm(cross(X, sub(A, mid))), Y = cross(N, X);
      const fine = []; trunk.forEach(q => { const a = q.slice(0, 3), b = q.slice(3, 6), m = Math.max(1, Math.ceil(len(sub(b, a)) / 0.2)); for (let i = 0; i < m; i++) fine.push(mix(a, b, i / m).concat(mix(a, b, (i + 1) / m), q[6] + (q[7] - q[6]) * i / m, q[6] + (q[7] - q[6]) * (i + 1) / m)); });
      const h = hull(fine, sub(A, mul(Y, 0.15)), X, Y, RIB.hw * 0.8), a0 = touch(h, hl, -0.9, PI / 2, RIB.lie), a1 = touch(h, hr, PI / 2, PI + 0.9, RIB.lie), m = Math.ceil((a1 - a0) / 0.06), pts = [];
      /* the tight line over the real skin: its points are moved out of the body and the outer line round them is taken again, a few times */
      const co = p => { const q = sub(p, mid); return [dot(q, X), dot(q, Y)]; }, lift = wide(skin, N, RIB.hw * 0.7); let line = [hl];
      for (let k = 0; k <= m; k++) line.push(h.at(a0 + (a1 - a0) * k / m, RIB.lie)); line.push(hr);
      for (let round = 0; round < 6; round++) {
        const den = []; for (let i = 1; i < line.length; i++) { const l = len(sub(line[i], line[i - 1])), c = Math.max(1, Math.ceil(l / 0.012)), t = norm(sub(line[i], line[i - 1])), n = cross(t, N); for (let k = i === 1 ? 0 : 1; k <= c; k++) { let p = mix(line[i - 1], line[i], k / c); if (!(i === 1 && k === 0) && !(i === line.length - 1 && k === c)) for (let g = 0; g < 4; g++) { const d = lift(p); if (d >= RIB.lie - 2e-5) break; p = add(p, mul(n, (dot(n, sub(p, add(mid, mul(Y, 0)))) < 0 ? -1 : 1) * (RIB.lie - d))); } den.push(p); } }
        const o = []; for (const p of den) { const c = co(p); while (o.length > 1) { const a = co(o[o.length - 2]), b = co(o[o.length - 1]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-9) o.pop(); else break; } o.push(p); }
        line = o;
      }
      line.slice(1, -1).forEach((p, k) => { if (pts.length && len(sub(p, pts[pts.length - 1].p)) < 0.007 && k < line.length - 3) return; const t = norm(sub(line[k + 2], line[k])), n = cross(t, N); pts.push({ p: p, n: mul(n, dot(n, sub(p, mid)) < 0 ? -1 : 1), hw: RIB.hw, on: 'body' }); });
      return pts;
    };
    /* one end of the loop under a palm: in along one side, round and out along the other; at the edge of the hand it bends up into its strand */
    const edge = (S, q, to) => { const k0 = spot(S, q.from[0], q.from[1]), K = spot(S, q.edge[0], q.edge[1]), d = norm(sub(to.p, K)), K2 = add(K, mul(d, 0.02)), pts = []; for (let i = 1; i <= 6; i++) { const u = i / 6, p = add(add(mul(k0, (1 - u) * (1 - u)), mul(K, 2 * u * (1 - u))), mul(K2, u * u)), t = norm(mix(sub(K, k0), sub(K2, K), u)), up = flat([0, -1, 0], t) || to.n, n1 = flat(to.n, t) || up; pts.push({ p: p[1] < floor ? [p[0], floor, p[2]] : p, n: norm(mix(up, dot(up, n1) < 0 ? mul(n1, -1) : n1, u)), hw: 0.0125 + 0.002 * u, on: 'hand' + S }); } return pts; };
    const [up, lo] = spec.slung, s1 = strand(up), out = [];
    /* a cut strip has one strand; its end goes on under the palm and lies on the floor beside the hand */
    if (!lo) {
      const end = S => { const A = up.from, Bq = [0.05, 0.004], C = [0.066, 0.052], r = []; for (let i = 0; i <= 10; i++) { const u = i / 10, w = [(1 - u) * (1 - u), 2 * u * (1 - u), u * u]; r.push({ p: spot(S, A[0] * w[0] + Bq[0] * w[1] + C[0] * w[2], A[1] * w[0] + Bq[1] * w[1] + C[1] * w[2]), n: [0, -1, 0], hw: 0.0125, on: 'hand' + S }); }
        for (let i = 1; i <= 6; i++) r.push({ p: spot(S, C[0] + 0.05 * spec.tail * i / 6, C[1] + spec.tail * i / 6), n: [0, -1, 0], hw: 0.0125, on: 'tail' }); return r; };
      const eL = edge('L', up, s1[0]), eR = edge('R', up, s1[s1.length - 1]), free1 = (a, b) => { const l = len(sub(b.p, a.p)), m = Math.max(3, Math.round(l / 0.035)), t = norm(sub(b.p, a.p)), n0 = flat(a.n, t) || b.n, n2 = flat(b.n, t) || n0, n1 = dot(n0, n2) < 0 ? mul(n2, -1) : n2, an = Math.atan2(dot(cross(n0, n1), t), dot(n0, n1)), r = []; for (let k = 1; k < m; k++) { const u = k / m, e = Math.min(1, u * l / 0.11); r.push({ p: mix(a.p, b.p, u), n: around(n0, t, an * u), hw: a.hw + (b.hw - a.hw) * e * e * (3 - 2 * e), on: '' }); } return r; };
      [end('L').reverse(), eL, free1(eL[5], s1[0]), s1, free1(eR[5], s1[s1.length - 1]).reverse(), eR.reverse(), end('R')].forEach(l => l.forEach(q => out.push(Object.assign({}, q))));
      for (let i = 1; i < out.length; i++) if (dot(out[i].n, out[i - 1].n) < 0) out[i].n = mul(out[i].n, -1);
      return finish(out, spec, body);
    }
    const s2 = strand(lo);
    /* under the palm from the one strand to the other */
    const turn = (S, a, b) => { const r = []; for (let i = 0; i <= 10; i++) { const u = i / 10, w = [(1 - u) * (1 - u), 2 * u * (1 - u), u * u], c = [0.075, -0.012]; r.push({ p: spot(S, a.from[0] * w[0] + c[0] * w[1] + b.from[0] * w[2], a.from[1] * w[0] + c[1] * w[1] + b.from[1] * w[2]), n: [0, -1, 0], hw: 0.0125, on: 'hand' + S }); } return r; };
    const free = (a, b) => { const l = len(sub(b.p, a.p)), m = Math.max(3, Math.round(l / 0.035)), t = norm(sub(b.p, a.p)), n0 = flat(a.n, t) || b.n, n2 = flat(b.n, t) || n0, n1 = dot(n0, n2) < 0 ? mul(n2, -1) : n2, an = Math.atan2(dot(cross(n0, n1), t), dot(n0, n1)), r = []; for (let k = 1; k < m; k++) { const u = k / m, e = Math.min(1, u * l / 0.11); r.push({ p: mix(a.p, b.p, u), n: around(n0, t, an * u), hw: a.hw + (b.hw - a.hw) * e * e * (3 - 2 * e), on: '' }); } return r; };
    const put = list => list.forEach(q => out.push(q)), back = list => list.slice().reverse();
    const eL1 = edge('L', up, s1[0]), eR1 = edge('R', up, s1[s1.length - 1]), eL2 = edge('L', lo, s2[0]), eR2 = edge('R', lo, s2[s2.length - 1]);
    put(turn('L', lo, up)); put(eL1); put(free(eL1[5], s1[0])); put(s1); put(back(free(eR1[5], s1[s1.length - 1]))); put(back(eR1));
    put(turn('R', up, lo)); put(eR2); put(free(eR2[5], s2[s2.length - 1])); put(back(s2)); put(back(free(eL2[5], s2[0]))); put(back(eL2));
    out.push(Object.assign({}, out[0])); for (let i = 1; i < out.length; i++) if (dot(out[i].n, out[i - 1].n) < 0) out[i].n = mul(out[i].n, -1);   /* both sides of the band look the same */
    return finish(out, spec, body);
  }
  /* a closed loop round both feet: the outline of each shoe is cut across (every round part gives a circle) and the band runs along the outer line of the two outlines,
     so it bends round the shoes and is straight in between, also when one leg straightens away */
  function closed(J, P, spec) {
    const F0 = J.footL, lt0 = norm(cross(F0.e1, F0.n)), pts = [], d = (a, b) => len(sub(a, b));
    for (const S of ['L', 'R']) { const F = J['foot' + S], a = add(J['ankle' + S], mul(F.e1, spec.loop)), lt = norm(cross(F.e1, F.n)), g = P.groups[S === 'L' ? 3 : 4];
      for (const q of P.slice(g.from, g.to)) for (let u = 0; u <= 1.001; u += 0.1) { const c = mix(q.slice(0, 3), q.slice(3, 6), u), r = q[6] + (q[7] - q[6]) * u, off = dot(sub(c, a), F.e1), o2 = Math.max(0, Math.abs(off) - 0.01); if (o2 >= r) continue;
        const rr = Math.sqrt(r * r - o2 * o2) + RIB.lie, m = sub(c, mul(F.e1, off)); for (let k = 0; k < 32; k++) { const w = k * Math.PI / 16, n = add(mul(F.n, Math.cos(w)), mul(lt, Math.sin(w))), p = add(m, mul(n, rr)); pts.push({ p: p, n: n, x: dot(p, F0.n), y: dot(p, lt0), hw: RIB.hw, on: 'foot' + S }); } } }
    pts.sort((a, b) => a.x - b.x || a.y - b.y); const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], up = [];
    for (const q of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-9) lo.pop(); lo.push(q); }
    for (const q of pts.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-9) up.pop(); up.push(q); }
    const h = lo.slice(0, -1).concat(up.slice(0, -1));
    while (h.length > 44) { let bi = 0, bd = 9; h.forEach((q, k) => { const A = h[(k + h.length - 1) % h.length].p, C = h[(k + 1) % h.length].p, ac = sub(C, A), v = len(sub(sub(q.p, A), mul(ac, dot(sub(q.p, A), ac) / (dot(ac, ac) || 1)))); if (v < bd) { bd = v; bi = k; } }); h.splice(bi, 1); }
    const shoes = { footL: wide(nearBody(P.slice(P.groups[3].from, P.groups[3].to)), J.footL.e1, RIB.hw * 0.9), footR: wide(nearBody(P.slice(P.groups[4].from, P.groups[4].to)), J.footR.e1, RIB.hw * 0.9) };
    h.forEach(q => { q.p = settle(shoes[q.on], q.p, q.n, RIB.lie); });
    { let b = 0; h.forEach((q, i) => { if (q.on === 'footL' && dot(q.n, F0.n) + (h[b].on === 'footL' ? 0 : 9) > dot(h[b].n, F0.n)) b = i; }); h.push(...h.splice(0, b)); }   /* it always begins under the left sole */
    h.push(Object.assign({}, h[0])); return finish(h, spec, () => 1);
  }
  /* The length between the hands decides how far the band is stretched: a stretched one is a little narrower. Its edges must not cut into the skin: where they would, it is lifted and tilted. */
  function finish(out, spec, body) {
    const held = q => q.on === 'tail' || q.on.slice(0, 4) === 'hand'; let L = 0; for (let i = 1; i < out.length; i++) if (!(held(out[i]) && held(out[i - 1]))) L += len(sub(out[i].p, out[i - 1].p));
    out.span = L; const thin = spec.rest ? Math.max(0.85, Math.pow(Math.max(1, L / spec.rest), -0.5)) : 1; out.forEach(q => { if (q.hw > 0.0131) q.hw = Math.max(0.0131, q.hw * thin); });
    const dir = i => norm(sub(out[Math.min(out.length - 1, i + 1)].p, out[Math.max(0, i - 1)].p)), skin = q => q.on === 'body';
    /* where two spans meet on the skin the band turns in a soft curve */
    for (let pass = 0; pass < (spec.slung ? 0 : 14); pass++) { const was = out.map(q => q.p); for (let i = 2; i < out.length - 2; i++) if (skin(out[i]) && !held(out[i - 1]) && !held(out[i + 1])) { let p = mix(was[i], mix(was[i - 1], was[i + 1], 0.5), 0.6); const c = body(p); if (c < 0.005) p = add(p, mul(body.up(p), RIB.lie - c)); out[i].p = p; } }
    out.forEach((q, i) => { if (!skin(q)) return; const sd = cross(dir(i), q.n), a = body(add(q.p, mul(sd, q.hw))), b = body(add(q.p, mul(sd, -q.hw))), tilt = (dot(q.n, body.up(q.p)) < 0 ? -1 : 1) * Math.max(-0.4, Math.min(0.4, (Math.min(b, 0.006) - Math.min(a, 0.006)) / (2 * q.hw))); q.n = norm(add(q.n, mul(sd, -tilt))); });
    const turned = out.map(q => q.n);
    out.forEach((q, i) => { if (q.on !== '') return; const c = body(q.p); if (c > RIB.hw) return; const sd = mul(cross(dir(i), q.n), q.hw); const deep = -Math.min(body(add(q.p, sd)), body(sub(q.p, sd))); if (deep > 0) { const up = flat(body.up(q.p), dir(i)); q.on = 'body'; if (up) q.n = norm(mix(q.n, dot(up, q.n) < 0 ? mul(up, -1) : up, Math.min(1, deep / 0.006))); } });   /* only an edge touches */
    for (let pass = 0; pass < 6; pass++) for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i]; if (!skin(a) && !skin(b)) continue; const t = norm(sub(b.p, a.p));
      let deep = 0; for (const u of [0, 0.5, 1]) { const m = mix(a.p, b.p, u), nn = norm(mix(a.n, b.n, u)), sd = cross(t, nn), hw = a.hw + (b.hw - a.hw) * u; for (const e of [-1, 0, 1]) deep = Math.max(deep, (e ? 0.0003 : 0.0015) - body(add(m, mul(sd, e * hw)))); }
      if (deep > 0) [a, b].forEach(q => { if (skin(q)) q.p = add(q.p, mul(q.n, (dot(q.n, body.up(q.p)) < 0 ? -1 : 1) * Math.min(0.002, deep * 0.6))); }); }
    out.forEach((q, i) => { if (!skin(q)) return; const sd = mul(cross(dir(i), q.n), q.hw); if (Math.min(body(q.p), body(add(q.p, sd)), body(sub(q.p, sd))) > 0.004) q.on = ''; });   /* the curve lifted it off the skin: it hangs free there */
    out.forEach((q, i) => { if (q.on !== '' && (q.on !== 'fist' || BAND.kind !== 'strip')) return;   /* (a loop comes out of the fist already turned the right way) */
      const t = dir(i), by = [q.p].concat([i - 1, i + 1].filter(j => out[j]).map(j => mix(q.p, out[j].p, 0.5))), side = v => Math.min(...by.map(p => body(add(p, v)))); for (let k = 0; k < 24; k++) { const sd = cross(t, q.n), a = side(mul(sd, q.hw)), b = side(mul(sd, -q.hw)); if (Math.min(a, b) > 0.0008) break; q.n = norm(add(q.n, mul(sd, (BAND.kind !== 'strip' && dot(q.n, body.up(q.p)) < 0 ? -1 : 1) * Math.max(-0.35, Math.min(0.35, (a - b) / q.hw / 1.6))))); } });
    /* such a turn is spread over the free piece around it, so the band twists slowly and shows no fold */
    { const at = [0]; for (let i = 1; i < out.length; i++) at.push(at[i - 1] + len(sub(out[i].p, out[i - 1].p))); const free = q => q.on === '' || q.on === 'fist';
      const ang = out.map((q, i) => { if (!free(q)) return 0; const t = dir(i), n = turned[i]; return Math.atan2(dot(cross(n, q.n), t), dot(n, q.n)); });
      out.forEach((q, i) => { if (!free(q)) return; let best = ang[i]; for (const step of [-1, 1]) for (let j = i + step; j >= 0 && j < out.length && free(out[j]); j += step) { const u = Math.abs(at[j] - at[i]) / 0.16; if (u >= 1) break; const v = ang[j] * (1 - u * u * (3 - 2 * u)); if (Math.abs(v) > Math.abs(best)) best = v; } if (best === ang[i]) return; const n = around(turned[i], dir(i), best), sd = mul(cross(dir(i), n), q.hw); if (Math.min(body(add(q.p, sd)), body(sub(q.p, sd))) > 0.0008) q.n = n; }); }
    /* in the air it is a straight line from one touching point to the next */
    if (!spec.slung) for (let a = 0, b = 1; b < out.length; b++) { if (!out[b].on) continue; if (b > a + 1) { const at = [0]; for (let k = a + 1; k <= b; k++) at.push(at[at.length - 1] + len(sub(out[k].p, out[k - 1].p))); for (let k = a + 1; k < b; k++) out[k].p = mix(out[a].p, out[b].p, at[k - a] / at[b - a]); } a = b; }
    return out;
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
    for (const q of P) { if (q[9] < 0) continue; const di = rcone(p, q), k = q[9], h = Math.max(k - Math.abs(d - di), 0) / k; d = Math.min(d, di) - h * h * k * 0.25; }
    return d;
  }
  /* how high over the floor the underside of the figure is above the point (x, z) */
  function under(P, x, z) { let y = 0; for (let i = 0; i < 80; i++) { const d = dist(P, [x, y, z]); if (d < 0.0005) break; y += d; if (y > 2) return Infinity; } return y; }

  /* In a standing exercise the feet are part of the instruction, so the caption must not lie over them. These shots look a little lower and, where needed, wider than
     they were first drawn: film: { shot: [how much lower the camera looks, picture angle, and if needed how much higher the camera stands] }. */
  /* (a minus looks higher: the close shots of the same table whose top edge cut the head or the hips at the high end of the movement; in the pike and the push-ups
     the wider view also keeps the edge of the mat from running through the small line with the muscles) */
  const FEET_FREE = {
    lydki: { 0: [0.18, 31.3] },
    lydki_jedna: { 0: [0.04, 29] },
    lydki_hantla: { 0: [0.04, 29] },
    biceps: { 0: [0.22, 35.4], 1: [0.12, 27.6] },
    biceps_hantle: { 0: [0.04, 30] },
    bulgarski: { 0: [0.1, 30], 1: [0.08, 24], 2: [-0.16, 35.8] },
    bulgarski_hantle: { 0: [0.1, 30], 1: [0.08, 24] },
    'bulgarski_hantle-t40-20-12-05': { 0: [0.1, 30], 1: [0.08, 24] },
    guma: { 0: [0.2, 33] },
    'guma-t11-20-11-04': { 0: [0.2, 33] },
    k_komora: { 0: [0.2, 34], 1: [0.1, 31] },
    k_kon: { 0: [0.14, 34.2], 1: [-0.12, 27.8] },
    k_kopniecie: { 0: [0.12, 41], 1: [0.06, 30] },
    k_kozak: { 0: [0.04, 33.5], 1: [-0.16, 28.6] },
    k_wykrok: { 0: [0.2, 35] },
    polprzysiad: { 0: [0.16, 32], 1: [0.1, 25.4] },
    przysiady_guma: { 1: [0.1, 25.2], 2: [0.06, 32.4] },
    przysiady_hantle: { 1: [0.1, 25.2] },
    'przysiady-t30-20-11-05': { 0: [0.28, 33.6], 1: [0.1, 25.2] },
    r_hinge: { 0: [0.02, 37.8], 1: [-0.06, 30.5, -0.02] },
    r_lydka: { 0: [0.17, 31], 1: [0.05, 28] },
    rdl: { 0: [0.1, 31], 1: [0.06, 25] },
    rdl_hantla: { 0: [0.1, 31], 1: [0.1, 25] },
    rdl_hantle: { 0: [0.1, 31], 1: [0.06, 25] },
    sciaganie: { 0: [0.12, 35.7] },
    'sciaganie-t11-20-11-04': { 0: [0.12, 35.7] },
    wioslo: { 2: [0.16, 30] },   /* the small line with the muscles lay over the dark shorts */
    'wioslo-t11-20-11-04': { 1: [0.18, 30.5] },
    wioslo_hantla: { 0: [0.04, 28], 1: [0.4, 29.7] },
    wioslo2: { 1: [0.1, 23], 2: [0.32, 30] },
    'wioslo2-t11-20-11-04': { 0: [0.16, 30], 1: [0.32, 30] },
    wyciskanie: { 0: [0.1, 40] },
    pike: { 0: [0.02, 40, -0.02], 2: [-0.02, 32, -0.02] },
    'pike-t30-04-10-05': { 0: [0, 41.5, -0.02], 2: [-0.04, 33.5, -0.02] },
    pompki: { 2: [0.08, 38.5, -0.06] },
    'pompki-t30-10-08-05': { 2: [0.08, 39, -0.02] },
    wykroki: { 0: [0.14, 30.6], 2: [-0.1, 33.2] },
    wykroki_hantle: { 0: [0.14, 30.6], 1: [0.08, 25.4], 2: [-0.1, 33.2] },
    'wykroki-t12-20-12-04': { 0: [0.14, 30.6], 1: [-0.1, 33.4] }
  };
  /* These films light only the muscles their caption names. (The others were made with the helping muscles in a fainter tint; the bridges keep them, so that the four look alike.) */
  const NAMED_ONLY = `yw yw-t11-40-11-04 wykroki wykroki-t12-20-12-04 wykroki_hantle bulgarski bulgarski_hantle bulgarski_hantle-t40-20-12-05 rdl rdl_hantla rdl_hantle przysiady przysiady-t30-20-11-05 polprzysiad przysiady_hantle
    lydki lydki_jedna lydki_hantla pike pike-t30-04-10-05 kolana kolana_zgiete rowerek pompki guma guma-t11-20-11-04 r_uda k_opuszczanie_zgieta k_opuszczanie r_psoas r_walek r_walek_lezac r_bok r_robak r_hinge r_most
    k_zaba k_wykrok k_kon k_kozak k_rock r_lydka r_ptak r_nogabok r_nogabok-t15-20-15-03`.split(/\s+/);
  NAMED_ONLY.forEach(id => { EXERCISES[id].muscles = unlit(Object.assign({}, EXERCISES[id].muscles)); });

  for (const id in FEET_FREE) EXERCISES[id].shots = EXERCISES[id].shots.map((s, i) => { const c = FEET_FREE[id][i]; return c ? Object.assign({}, s, { eye: s.eye.map(q => [q[0], q[1] + (c[2] || 0), q[2]]), look: s.look.map(q => [q[0], q[1] - c[0], q[2]]), fov: c[1] }) : s; });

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
    /* a helper named in muscles.faint is large on the figure and would outweigh the main muscle in the picture: it gets a much lighter tint (the shader dims a helper below 0.25) */
    (M.also || []).forEach(k => { w[RG[k]] = (M.unlit || []).indexOf(k) >= 0 ? 0 : ((M.faint || []).indexOf(k) >= 0 ? 0.13 : 0.46) * effort; }); (M.main || []).forEach(k => { w[RG[k]] = effort; });
    /* shot.light: a helping muscle that this shot's caption names, lit for that shot alone; it comes up and goes out with the shot */
    const sh = ex.guided && camera(ex, t).shot; if (sh && sh.light) { const T = ex.shots[ex.shots.length - 1].to, u = ((t % T) + T) % T, q = Math.max(0, Math.min(1, (u - sh.from) / 0.8)); sh.light.forEach(k => { w[RG[k]] = q * q * (3 - 2 * q); }); }
    return w;
  }
  /* the caption for the lit muscles: the main ones, each name once */
  /* the word before the names, as the app writes it: muscles that work, that are stretched (mode "s") or rolled on a foam roller (mode "r") */
  const SINGULAR = ['PRZEPONA', 'GŁĘBOKI BRZUCH', 'DNO MIEDNICY', 'KLATKA', 'TRICEPS', 'BICEPS', 'GÓRA PLECÓW', 'NAJSZERSZY GRZBIETU', 'BRZUCH'];   /* the other names are plural: ŁYDKI, POŚLADKI, BARKI... */
  function muscleVerb(ex) { const m = ex.muscles || {}; const n = muscleNames(ex), one = n.length === 1 && SINGULAR.indexOf(n[0]) >= 0; return m.mode === 's' ? (one ? 'ROZCIĄGA SIĘ:' : 'ROZCIĄGAJĄ SIĘ:') : m.mode === 'r' ? 'ROZLUŹNIASZ:' : one ? 'PRACUJE:' : 'PRACUJĄ:'; }
  function muscleNames(ex) { const out = []; ((ex.muscles || {}).main || []).forEach(k => { const n = REGION_NAMES[k]; if (out.indexOf(n) < 0) out.push(n); }); return out; }

  /* a world point on the picture: x and y in 0..1 from the top left corner, as the renderer draws it */
  function project(cam, p, aspect) {
    const f = norm(sub(cam.look, cam.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const d = sub(p, cam.eye), z = dot(d, f), tn = Math.tan(cam.fov * Math.PI / 360);
    return [0.5 + dot(d, r) / (z * tn * aspect) / 2, 0.5 - dot(d, u) / (z * tn) / 2, z];
  }

  /* A hand laid on the trunk. Its direction over the body is given; how far it leans with the curve of the body and how high it lies is worked out: of all leanings the one in
     which palm and fingers lie closest to the clothes, then down until it almost touches. The leaning is found once, half way through the breath, and kept, so the hand does not rock. */
  const LEAN = {};
  function restHand(D, S, key) {
    const ar = D.arm[S], w0 = ar.wrist, f0 = norm([ar.hand.fwd[0], 0, ar.hand.fwd[2]]), ax = norm(cross(f0, [0, 1, 0])), SAFE = 0.003;   /* (a few millimetres away: closer, and the renderer would melt the fingers into the cloth) */
    const J = build(D); J.belly = D.k || 0; J.props = []; const P = prims(J), body = nearBody(P.slice(0, P.trunk));
    const palmOf = (a, b) => { const f = turn(f0, ax, a); return { fwd: f, palm: turn(turn([0, -1, 0], ax, a), f, b) }; }, side = S === 'L' ? 1 : -1;
    /* the palm alone: lower it until its first point touches; what counts is how far its other points are then */
    const lay = (a, b) => { const q = palmOf(a, b), H = hand(w0, side, q.fwd, q.palm, 'lay'), T = [[H.heel[0], 0.0195], [H.heel[1], 0.0175]]; H.fingers.forEach(F => { T.push([F.meta, 0.0165], [F.pts[0], F.r]); });
      const gap = y => T.map(t => body([t[0][0], t[0][1] + y, t[0][2]]) - t[1]); let lo = -0.14, hi = 0.14; for (let i = 0; i < 16; i++) { const y = (lo + hi) / 2; if (Math.min(...gap(y)) < SAFE) lo = y; else hi = y; }
      return { q: q, y: hi, c: gap(hi).reduce((x, y) => x + y * y, 0) }; };
    if (LEAN[key + S] == null) { let best = 1e9; for (let a = -50; a <= 50; a += 2.5) for (let b = -30; b <= 30; b += 2.5) { const c = lay(a, b).c; if (c < best) { best = c; LEAN[key + S] = [a, b]; } } }
    const L = lay(LEAN[key + S][0], LEAN[key + S][1]), w = add(w0, [0, L.y, 0]), set = {}, names = HAND.fingers.map(F => F.name); names.forEach(n => { set[n] = [0, 0, 0]; });
    /* then the fingers, bone by bone: each bends until it touches */
    for (let i = 0; i < 3; i++) names.forEach((n, k) => { const clear = x => { set[n][i] = x; const F = hand(w, side, L.q.fwd, L.q.palm, { lay: set }).fingers[k], A = F.pts[i], C = F.pts[i + 1]; return Math.min(...[0.35, 0.7, 1].map(u => body(mix(A, C, u)) - F.r)) > SAFE; };
      let lo = -0.45, hi = 0.75; for (let m = 0; m < 12; m++) { const x = (lo + hi) / 2; if (clear(x)) lo = x; else hi = x; } set[n][i] = lo; });
    ar.wrist = w; ar.hand = Object.assign({}, ar.hand, { fwd: L.q.fwd, palm: L.q.palm, curl: { lay: set } });
  }
  const lowest = qs => Math.min(...qs.map(q => Math.min(q[1] - q[6], q[4] - q[7])));
  const POSING = { frame: frame,
    WALL: WALL, CHAIR: (xf, top) => CHAIR_FACING(xf, top, 0), CHAIR_SIDE: CHAIR_SIDE,
    /* the straight body leans forward about the ankles by so many degrees */
    lean: (D, deg) => { const J = build(D), a = J.ankleL, L = B.thigh + B.shin - 0.0015, q = deg * rad; D.root = { at: [a[0] + L * Math.sin(q), a[1] + L * Math.cos(q), 0], f: frame(90 - deg, 0, 0) }; },
    /* the foot of a lifted leg turns from flat on the mat to a right angle with the shin, by so many degrees */
    footUp: (D, S, deg) => { const a = deg * rad, e1 = [-Math.cos(a), Math.sin(a), 0]; D.leg[S].foot = { set: { e1: e1, n: [-Math.sin(a), -Math.cos(a), 0], toe: e1 } }; },
    /* lying on the right side: the lower hip and the lower shoulder both rest on the mat */
    sideLie: D => { const at = D.root.at; let y = at[1], p = 5; for (let i = 0; i < 12; i++) { D.root = { at: [at[0], y, at[2]], f: frame(p, 0, -90) }; const J = build(D); J.props = []; const P = prims(J), body = P.slice(0, P.trunk), mid = (J.pelvis[0] + J.shoulderC[0]) / 2;
      const hip = lowest(body.filter(q => q[9] >= 0 && q[0] < mid)), sh = lowest(body.filter(q => q[9] >= 0 && q[0] >= mid).concat(P.slice(P.trunk, P.groups[0].to).filter(q => q[9] >= 0 && len(sub(q, J.shoulderR)) < 0.06))); y -= hip - 0.0005; p -= (sh - hip) / B.spine / rad; } },
    /* how high the seat is over the mat */
    seat: D => { const J = build(D); J.props = []; return lowest(prims(J).slice(0, 9)); },
    /* the heel slides over the mat from x0 to x1 while the foot turns from flat to toes up; the shoe keeps touching the mat all the way */
    heelSlide: (D, S, x0, x1) => { const k = D.k, a = 88 * k * k * (3 - 2 * k) * rad, e1 = [-Math.cos(a), Math.sin(a), 0], n = [-Math.sin(a), -Math.cos(a), 0], z = (S === 'L' ? -1 : 1) * 0.1; let y = 0.108;
      for (let i = 0; i < 4; i++) { D.leg[S] = { ankle: [x0 + (x1 - x0) * k, y, z], pole: [0, 1, 0], foot: { set: { e1: e1, n: n, toe: e1 } } }; const J = build(D); J.props = []; const P = prims(J), g = P.groups[S === 'L' ? 3 : 4]; y += 0.0005 - lowest(P.slice(g.from, g.to)); } } };
  measures(true); Object.assign(E, WOMAN.exercises(E, lvl, v, HAND, musclesOf, restHand, POSING)); measures(false);

  return { WOMAN: WOMAN, shownSide: shownSide, ik2: ik2, phase: phase, pose: pose, prims: prims, camera: camera, project: project, B: B, HAND: HAND, hand: hand, LIMITS: LIMITS, angles: angles, frame: frame, BAND: BAND, bandOf: bandOf, GRIP: GRIP, bend: bend, turn: turn, build: build, SOLVERS: SOLVERS, DEMOS: DEMOS, FOOT: FOOT, cross: cross, REGIONS: REGIONS, glow: glow, muscleNames: muscleNames, muscleVerb: muscleVerb, dist: dist, under: under, EXERCISES: EXERCISES, RIB: RIB, len: len, sub: sub, add: add, mul: mul, dot: dot, norm: norm, mix: mix };
});
