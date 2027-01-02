/*
  Training data of the first plan. Edit this file to change it; the app code in app.js does not need to change.
  Other plans live in their own files (see plan-po-porodzie.js) and register themselves in KALISTENIKA_PLANS.

  id, title, short, lead, pick, rules, cover - name of the plan (short: on its tab), the line under it, its description on the
               "choose a plan" screen and the list of rules on the home screen,
               key of the figure shown on the "choose a plan" screen

  workouts   - done in rotation, in this order. `ex` lists exercise ids.
  exercises  - one entry per exercise:
      name   - shown when a level has no `what`
      unit   - "p" repetitions, "s" seconds
      side   - optional text after the dose, e.g. "na stronę"
      group  - optional label above the name, e.g. "Brzuch"
      rest   - rest in seconds after a set: 90 after heavy compound moves, 60 after band work,
               30-45 after core work (default 60). The user can add 30 s to all of them in the app.
      opt    - optional hint shown in orange
      fig    - key in `figures`
      videos - [[label, YouTube id], ...]
      band   - optional suggestion which resistance band to use (a level can override it)
      std    - index of the default level
      levels - difficulty steps, easiest first:
               tag (Łatwiej / Standard / Trudniej), sets, lo, hi, note,
               optional what (name of the variant), fig, videos,
               tempo [seconds to the second pose, hold there, seconds back, hold at the start]
  figures    - poses of the animated figure, described next to the FIG table below
*/
(function () {
  /*
    Figures: every exercise has one or two poses and the app moves the figure between them.
    Both poses of one exercise must list the same lines in the same order.
    side()  - view from the side. h head, n neck/shoulder, p pelvis,
              aN / aF near and far arm [elbow x, y, hand x, y] (far defaults to near),
              lN / lF near and far leg [knee x, y, ankle x, y, toe x, y], band optional [x, y, x, y, ...],
              prop optional furniture or wall [x, y, x, y, ...], more optional extra lines [{ k, p }].
    front() - view from the front or from above. sh shoulders [left x, y, right x, y],
              aL / aR arms [elbow x, y, hand x, y], lg legs [left knee, left ankle, right knee, right ankle].
    The box is 120 wide, the floor is at y = 66, y may go down to -6 at the top.
  */
  function side(o) {
    var aF = o.aF || o.aN, lF = o.lF || o.lN;
    // the far arm and leg sit a little up and to the right, which reads as depth
    var back = function (pts) { return pts.map(function (v, i) { return i % 2 ? v - 2.6 : v + 3; }); };
    var l = [
      { k: "far", p: back(o.p.concat(lF)) }, { k: "far", p: back(o.n.concat(aF)) },
      { k: "body", p: o.n.concat(o.p) },
      { k: "near", p: o.p.concat(o.lN) }, { k: "near", p: o.n.concat(o.aN) }
    ];
    if (o.more) l = l.concat(o.more);
    if (o.band) l.push({ k: "band", p: o.band });
    if (o.prop) l.unshift({ k: "prop", p: o.prop });
    return { h: o.h, cap: o.cap || "", l: l };
  }
  function front(o) {
    var sh = o.sh, mid = [(sh[0] + sh[2]) / 2, (sh[1] + sh[3]) / 2], lg = o.lg;
    var l = [
      { k: "body", p: mid.concat(o.p) }, { k: "body", p: sh },
      { k: "near", p: o.p.concat(lg.slice(0, 4)) }, { k: "near", p: o.p.concat(lg.slice(4)) },
      { k: "near", p: sh.slice(0, 2).concat(o.aL) }, { k: "near", p: sh.slice(2).concat(o.aR) }
    ];
    if (o.more) l = l.concat(o.more);
    if (o.band) l.push({ k: "band", p: o.band });
    return { h: o.h, cap: o.cap || "", l: l };
  }
  /* the same poses with dumbbells: `at` lists, per pose, the x and y of every hand that holds one */
  function weights(poses, at, caps) {
    return poses.map(function (f, i) {
      var a = at[i], l = f.l.slice(), j;
      for (j = 0; j < a.length; j += 2) l.push({ k: "band", p: [a[j] - 3.5, a[j + 1], a[j] + 3.5, a[j + 1]] });
      return { h: f.h, cap: (caps && caps[i]) || f.cap, l: l };
    });
  }
  var LEGS = [55, 51, 54, 63, 65, 51, 66, 63];
  var STANDLEG = [60, 49, 60, 63, 67, 65];
  var PU_TOP = { h: [97, 32], n: [86, 36], p: [52, 47], aN: [88, 50, 90, 64], lN: [33, 54, 14, 60, 11, 65] };
  var PU_LOW = { h: [97, 54], n: [86, 56], p: [52, 58], aN: [75, 47, 90, 64], lN: [33, 60, 14, 61, 11, 65] };
  var FOREARM = { h: [95, 43], n: [84, 46], p: [52, 54], aN: [86, 63, 100, 64], lN: [33, 58, 14, 61, 11, 65] };
  var STAND = { h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 25, 61, 36], lN: STANDLEG };

  var FIG = {
    pompki: [side(PU_TOP), side(PU_LOW)],
    pike: [
      side({ h: [86, 53], n: [80, 44], p: [58, 18], aN: [84, 54, 88, 64], lN: [47, 40, 36, 61, 33, 65] }),
      side({ h: [94, 61], n: [86, 54], p: [60, 22], aN: [77, 59, 88, 64], lN: [48, 42, 36, 61, 33, 65] })
    ],
    klep: [
      side({ h: [97, 32], n: [86, 36], p: [52, 47], aN: [88, 50, 90, 64], aF: [90, 50, 92, 64], lN: [33, 54, 14, 60, 11, 65] }),
      side({ h: [97, 32], n: [86, 36], p: [52, 47], aN: [77, 47, 85, 38], aF: [90, 50, 92, 64], lN: [33, 54, 14, 60, 11, 65], cap: "dłoń do barku" })
    ],
    wioslo: [
      side({ cap: "ręce proste", h: [31, 24], n: [32, 32], p: [36, 58], aN: [48, 38, 64, 44], lN: [62, 50, 86, 58, 88, 48], band: [64, 44, 87, 53] }),
      side({ cap: "łokcie do tyłu", h: [31, 24], n: [32, 32], p: [36, 58], aN: [24, 46, 40, 44], lN: [62, 50, 86, 58, 88, 48], band: [40, 44, 87, 53] })
    ],
    wioslo2: [
      side({ cap: "ręce w dół", h: [84, 23], n: [76, 26], p: [50, 36], aN: [77, 38, 78, 49], lN: [62, 49, 60, 63, 67, 65], band: [78, 49, 63, 65] }),
      side({ cap: "łokcie do bioder", h: [84, 23], n: [76, 26], p: [50, 36], aN: [64, 23, 71, 36], lN: [62, 49, 60, 63, 67, 65], band: [71, 36, 63, 65] })
    ],
    sciaganie: [
      front({ cap: "taśma nad głową", h: [60, 6], sh: [51, 15, 69, 15], p: [60, 38], lg: LEGS, aL: [45, 5, 42, -4], aR: [75, 5, 78, -4], band: [42, -4, 78, -4] }),
      front({ cap: "łokcie w dół", h: [60, 6], sh: [51, 15, 69, 15], p: [60, 38], lg: LEGS, aL: [41, 27, 44, 16], aR: [79, 27, 76, 16], band: [44, 16, 76, 16] })
    ],
    biceps: [
      side({ cap: "ręce w dół", h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 26, 63, 38], lN: STANDLEG, band: [63, 38, 63, 65] }),
      side({ cap: "dłonie do barków", h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 26, 68, 16], lN: STANDLEG, band: [68, 16, 63, 65] })
    ],
    yw: [
      side({ cap: "ręce w przód, w „Y”", h: [93, 49], n: [84, 53], p: [50, 60], aN: [98, 51, 111, 48], lN: [30, 60, 12, 59, 6, 61] }),
      side({ cap: "łokcie do żeber, w „W”", h: [93, 46], n: [84, 51], p: [50, 60], aN: [78, 43, 92, 46], lN: [30, 60, 12, 59, 6, 61] })
    ],
    guma: [
      front({ cap: "z przodu, ręce wąsko", h: [60, 6], sh: [51, 15, 69, 15], p: [60, 38], lg: LEGS, aL: [49, 25, 54, 21], aR: [71, 25, 66, 21], band: [54, 21, 66, 21] }),
      front({ cap: "ręce na boki", h: [60, 6], sh: [51, 15, 69, 15], p: [60, 38], lg: LEGS, aL: [40, 17, 28, 18], aR: [80, 17, 92, 18], band: [28, 18, 92, 18] })
    ],
    triceps: [side(FOREARM), side({ h: [97, 32], n: [86, 36], p: [52, 47], aN: [93, 50, 100, 64], lN: [33, 54, 14, 60, 11, 65] })],
    plank: [side(FOREARM)],
    deadbug: [
      side({ cap: "ręce w górze, kolana nad biodrami", h: [16, 59], n: [24, 60], p: [56, 60], aN: [26, 46, 27, 33], lN: [58, 42, 76, 43, 79, 38] }),
      side({ cap: "ręka i przeciwna noga w dół, lędźwie na podłodze", h: [16, 59], n: [24, 60], p: [56, 60], aN: [26, 46, 27, 33], aF: [13, 53, 3, 55], lN: [58, 42, 76, 43, 79, 38], lF: [72, 50, 86, 58, 91, 55] })
    ],
    deadbug_prosta: [
      side({ cap: "ręce w górze, kolana nad biodrami", h: [16, 59], n: [24, 60], p: [56, 60], aN: [26, 46, 27, 33], lN: [58, 42, 76, 43, 79, 38] }),
      side({ cap: "noga prosta nisko nad podłogą", h: [16, 59], n: [24, 60], p: [56, 60], aN: [26, 46, 27, 33], aF: [13, 53, 3, 55], lN: [58, 42, 76, 43, 79, 38], lF: [76, 56, 96, 54, 100, 49] })
    ],
    bulgarski: [
      side({ cap: "tylna stopa na krześle", h: [59, 8], n: [58, 15], p: [56, 37], aN: [57, 27, 58, 39], lN: [62, 51, 62, 63, 69, 65], lF: [47, 51, 30, 47, 26, 49], prop: [18, 66, 18, 50, 36, 50, 36, 66] }),
      side({ cap: "w dół na przedniej nodze, plecy proste", h: [62, 20], n: [60, 27], p: [54, 47], aN: [59, 39, 60, 51], lN: [70, 49, 62, 63, 69, 65], lF: [44, 60, 30, 48, 26, 50], prop: [18, 66, 18, 50, 36, 50, 36, 66] })
    ],
    rdl: [
      side(STAND),
      side({ cap: "zgięcie w biodrze, plecy proste", h: [88, 27], n: [80, 29], p: [58, 36], aN: [80, 41, 80, 52], lN: [60, 50, 60, 63, 67, 65], lF: [42, 35, 25, 34, 21, 38] })
    ],
    podciaganie: [
      front({ cap: "zwis na prostych rękach", h: [60, 16], sh: [51, 25, 69, 25], p: [60, 47], lg: [56, 57, 55, 66, 64, 57, 65, 66], aL: [47, 14, 45, 3], aR: [73, 14, 75, 3], band: [34, 3, 86, 3] }),
      front({ cap: "broda nad drążkiem", h: [60, -1], sh: [51, 8, 69, 8], p: [60, 30], lg: [56, 41, 55, 51, 64, 41, 65, 51], aL: [41, 14, 45, 3], aR: [79, 14, 75, 3], band: [34, 3, 86, 3] })
    ],
    przysiady: [
      side(STAND),
      side({ h: [62, 15], n: [58, 22], p: [47, 44], aN: [70, 25, 82, 25], lN: [66, 47, 60, 63, 67, 65] })
    ],
    wykroki: [
      side({ h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 25, 61, 36], lN: STANDLEG, lF: STANDLEG }),
      side({ h: [50, 14], n: [49, 21], p: [48, 43], aN: [48, 32, 50, 42], lN: [63, 47, 60, 63, 67, 65], lF: [38, 58, 22, 60, 20, 65], cap: "noga w tył, kolano nisko" })
    ],
    bridge: [
      side({ h: [16, 58], n: [24, 59], p: [56, 59], aN: [38, 61, 52, 62], lN: [74, 42, 84, 62, 91, 64], lF: [74, 48, 92, 40, 96, 36] }),
      side({ h: [16, 58], n: [24, 59], p: [56, 44], aN: [38, 61, 52, 62], lN: [76, 38, 84, 62, 91, 64], lF: [74, 32, 92, 20, 96, 16], cap: "biodra w górę" })
    ],
    bridge2: [
      side({ h: [16, 58], n: [24, 59], p: [56, 59], aN: [38, 61, 52, 62], lN: [74, 42, 84, 62, 91, 64], lF: [76, 43, 87, 62, 94, 64] }),
      side({ h: [16, 58], n: [24, 59], p: [56, 44], aN: [38, 61, 52, 62], lN: [76, 38, 84, 62, 91, 64], lF: [78, 39, 87, 62, 94, 64], cap: "biodra w górę" })
    ],
    superman: [
      side({ cap: "leżąc przodem", h: [93, 49], n: [84, 53], p: [50, 60], aN: [97, 56, 91, 47], lN: [30, 60, 12, 59, 6, 61] }),
      side({ cap: "klatka w górę i skręt", h: [93, 41], n: [84, 46], p: [50, 60], aN: [98, 42, 91, 35], aF: [94, 50, 90, 41], lN: [30, 60, 12, 59, 6, 61] })
    ],
    birddog: [
      side({ h: [92, 36], n: [82, 40], p: [48, 42], aN: [83, 52, 84, 64], aF: [83, 52, 84, 64], lN: [48, 63, 28, 63, 22, 65], lF: [48, 63, 28, 63, 22, 65] }),
      side({ h: [92, 36], n: [82, 40], p: [48, 42], aN: [83, 52, 84, 64], aF: [96, 38, 108, 36], lN: [32, 43, 16, 44, 12, 48], lF: [48, 63, 28, 63, 22, 65], cap: "ręka i przeciwna noga" })
    ],
    brzuszki: [
      side({ h: [16, 59], n: [24, 60], p: [56, 60], aN: [20, 50, 14, 55], lN: [66, 38, 92, 38, 94, 32] }),
      side({ h: [24, 44], n: [30, 50], p: [56, 60], aN: [30, 38, 22, 40], lN: [66, 38, 92, 38, 94, 32], cap: "łopatki nad podłogę" })
    ],
    brzuszki_dlugie: [
      side({ h: [16, 59], n: [24, 60], p: [56, 60], aN: [13, 58, 3, 57], lN: [66, 38, 92, 38, 94, 32] }),
      side({ h: [24, 44], n: [30, 50], p: [56, 60], aN: [22, 41, 14, 35], lN: [66, 38, 92, 38, 94, 32], cap: "łopatki w górę, ręce przy uszach" })
    ],
    rowerek: [
      side({ h: [24, 44], n: [30, 50], p: [56, 60], aN: [40, 40, 26, 40], lN: [60, 38, 80, 40, 83, 34], lF: [80, 50, 104, 42, 107, 36] }),
      side({ h: [24, 44], n: [30, 50], p: [56, 60], aN: [36, 37, 26, 40], lN: [80, 50, 104, 42, 107, 36], lF: [60, 38, 80, 40, 83, 34] })
    ],
    rowerek_lekki: [
      side({ cap: "kolana cały czas zgięte", h: [24, 44], n: [30, 50], p: [56, 60], aN: [40, 40, 26, 40], lN: [60, 38, 80, 40, 83, 34], lF: [74, 44, 88, 59, 93, 60] }),
      side({ cap: "pięta tylko dotyka podłogi", h: [24, 44], n: [30, 50], p: [56, 60], aN: [36, 37, 26, 40], lN: [74, 44, 88, 59, 93, 60], lF: [60, 38, 80, 40, 83, 34] })
    ],
    kolana: [
      side({ h: [16, 59], n: [24, 60], p: [56, 60], aN: [38, 62, 50, 63], lN: [50, 38, 72, 34, 75, 28] }),
      side({ h: [16, 59], n: [24, 60], p: [56, 60], aN: [38, 62, 50, 63], lN: [78, 46, 100, 32, 104, 27], cap: "nogi skosem w górę" })
    ],
    kolana_biodra: [
      side({ h: [16, 59], n: [24, 60], p: [56, 60], aN: [38, 62, 50, 63], lN: [78, 46, 100, 32, 104, 27], cap: "nogi skosem w górę" }),
      side({ h: [16, 59], n: [24, 60], p: [53, 51], aN: [38, 62, 50, 63], lN: [41, 33, 62, 25, 65, 19], cap: "biodra nad podłogą" })
    ],
    kolana_zgiete: [
      side({ cap: "kolana do klatki", h: [16, 59], n: [24, 60], p: [56, 60], aN: [38, 62, 50, 63], lN: [50, 38, 72, 34, 75, 28] }),
      side({ cap: "stopy od siebie, kolana dalej zgięte", h: [16, 59], n: [24, 60], p: [56, 60], aN: [38, 62, 50, 63], lN: [74, 42, 94, 48, 98, 43] })
    ],
    kostki: [
      side({ h: [20, 51], n: [28, 55], p: [56, 60], aN: [48, 59, 66, 61], lN: [74, 42, 86, 62, 93, 64] }),
      side({ h: [22, 49], n: [30, 54], p: [56, 60], aN: [58, 58, 80, 60], lN: [74, 42, 86, 62, 93, 64], cap: "dłoń do pięty" })
    ],
    kostki_gora: [
      side({ h: [18, 56], n: [26, 58], p: [56, 60], aN: [33, 42, 40, 27], lN: [60, 37, 63, 15, 68, 14] }),
      side({ h: [26, 41], n: [32, 48], p: [56, 60], aN: [45, 36, 58, 22], lN: [60, 37, 63, 15, 68, 14], cap: "dłoń do przeciwnej stopy" })
    ],
    pompki_kolana: [
      side({ h: [97, 32], n: [86, 36], p: [56, 52], aN: [88, 50, 90, 64], lN: [36, 63, 18, 56, 14, 52], cap: "kolana na podłodze" }),
      side({ h: [97, 54], n: [86, 56], p: [56, 60], aN: [75, 47, 90, 64], lN: [36, 63, 18, 56, 14, 52], cap: "kolana na podłodze" })
    ],
    pompki_guma: [
      side({ h: [97, 32], n: [86, 36], p: [52, 47], aN: [88, 50, 90, 64], lN: [33, 54, 14, 60, 11, 65], band: [90, 64, 82, 33, 74, 37], cap: "guma przez plecy" }),
      side({ h: [97, 54], n: [86, 56], p: [52, 58], aN: [75, 47, 90, 64], lN: [33, 60, 14, 61, 11, 65], band: [90, 64, 82, 53, 74, 54], cap: "guma przez plecy" })
    ],
    triceps_kolana: [
      side({ h: [95, 43], n: [84, 46], p: [56, 56], aN: [86, 63, 100, 64], lN: [36, 63, 18, 56, 14, 52], cap: "kolana na podłodze" }),
      side({ h: [97, 32], n: [86, 36], p: [56, 52], aN: [93, 50, 100, 64], lN: [36, 63, 18, 56, 14, 52], cap: "kolana na podłodze" })
    ],
    plank_kolana: [side({ h: [95, 43], n: [84, 46], p: [56, 56], aN: [86, 63, 100, 64], lN: [36, 63, 18, 56, 14, 52], cap: "kolana na podłodze" })],
    plank_noga: [
      side({ h: [95, 43], n: [84, 46], p: [52, 54], aN: [86, 63, 100, 64], lN: [33, 58, 14, 61, 11, 65], lF: [33, 58, 14, 61, 11, 65] }),
      side({ h: [95, 43], n: [84, 46], p: [52, 54], aN: [86, 63, 100, 64], lN: [33, 58, 14, 61, 11, 65], lF: [33, 53, 14, 50, 10, 53], cap: "jedna stopa w górę" })
    ],
    lydki: [
      side(STAND),
      side({ h: [61, 0], n: [60, 7], p: [60, 29], aN: [60, 19, 61, 30], lN: [60, 43, 60, 57, 67, 65], cap: "pięty w górę" })
    ],
    polprzysiad: [
      side(STAND),
      side({ h: [62, 10], n: [59, 17], p: [53, 38], aN: [68, 24, 78, 26], lN: [64, 48, 60, 63, 67, 65], cap: "do połowy" })
    ],
    przysiady_guma: [
      side({ h: [61, 6], n: [60, 13], p: [60, 35], aN: [63, 23, 65, 14], lN: STANDLEG, band: [63, 65, 65, 14], cap: "guma pod stopami" }),
      side({ h: [62, 15], n: [58, 22], p: [47, 44], aN: [63, 32, 64, 23], lN: [66, 47, 60, 63, 67, 65], band: [63, 65, 64, 23], cap: "guma pod stopami" })
    ],
    /* side planks seen from the front: the shoulder sits one upper arm above the floor, the body is one line down to the knee or the feet */
    boczna_kolana: [side({ cap: "na przedramieniu, kolana na podłodze, dłoń na biodrze", h: [96, 40], n: [86, 45], p: [50, 57], aN: [87, 63, 101, 63], aF: [70, 40, 55, 52], lN: [31, 63, 16, 55, 12, 52] })],
    boczna_noga: [side({ cap: "górna noga uniesiona", h: [96, 40], n: [86, 45], p: [49, 54], aN: [87, 63, 101, 63], aF: [70, 39, 54, 49], lN: [30, 59, 13, 62, 9, 65], lF: [28, 47, 9, 41, 5, 38] })],
    boczna: [side({ cap: "bokiem, na przedramieniu, dłoń na biodrze", h: [96, 40], n: [86, 45], p: [49, 54], aN: [87, 63, 101, 63], aF: [70, 39, 54, 49], lN: [30, 59, 13, 62, 9, 65] })]
  };

  var PRESS = { h: [60, 10], sh: [51, 19, 69, 19], p: [60, 42], lg: [55, 53, 54, 63, 65, 53, 66, 63] };
  FIG.wyciskanie = weights([
    front(Object.assign({ cap: "hantle przy barkach", aL: [43, 29, 45, 17], aR: [77, 29, 75, 17] }, PRESS)),
    front(Object.assign({ cap: "ręce proste nad głową, opuszczaj 3 sekundy", aL: [47, 7, 46, -4], aR: [73, 7, 74, -4] }, PRESS))
  ], [[45, 17, 75, 17], [46, -4, 74, -4]]);
  var BENCH = [42, 66, 42, 50, 98, 50, 98, 66], ROW = { h: [93, 29], n: [84, 32], p: [52, 34], aF: [86, 41, 87, 49], lN: [50, 50, 49, 63, 56, 65], lF: [63, 48, 48, 47, 44, 45], prop: BENCH };
  FIG.wioslo_hantla = weights([
    side(Object.assign({ cap: "ręka i kolano na krześle, hantla w dół", aN: [82, 44, 82, 56] }, ROW)),
    side(Object.assign({ cap: "łokieć do biodra, 2 sekundy na górze", aN: [72, 26, 78, 37] }, ROW))
  ], [[82, 56], [78, 37]]);
  FIG.biceps_hantle = weights([
    side({ cap: "ręce w dół", h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 26, 63, 38], lN: STANDLEG }),
    side({ cap: "dłonie do barków, opuszczaj 3 sekundy", h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 26, 68, 16], lN: STANDLEG })
  ], [[63, 38], [68, 16]]);
  FIG.przysiady_hantle = weights([
    side({ cap: "hantle przy barkach", h: [61, 6], n: [60, 13], p: [60, 35], aN: [63, 23, 65, 14], lN: STANDLEG }),
    side({ cap: "w dół 3 sekundy", h: [62, 15], n: [58, 22], p: [47, 44], aN: [63, 32, 64, 23], lN: [66, 47, 60, 63, 67, 65] })
  ], [[65, 14], [64, 23]]);
  FIG.wykroki_hantle = weights(FIG.wykroki, [[61, 36], [50, 42]], ["hantle w opuszczonych rękach", "noga w tył, kolano nisko"]);
  FIG.bulgarski_hantle = weights(FIG.bulgarski, [[58, 39], [60, 51]]);
  FIG.rdl_hantla = weights(FIG.rdl, [[61, 36], [80, 52]], ["hantla w ręce po przeciwnej stronie", "zgięcie w biodrze, plecy proste"]);
  FIG.rdl_hantle = weights(FIG.rdl, [[61, 36], [80, 52]], ["hantla w każdej ręce", "zgięcie w biodrze, plecy proste"]);
  FIG.bridge_hantla = weights(FIG.bridge, [[56, 55], [56, 40]], ["hantla na biodrze nogi podporowej", "biodra w górę"]);
  FIG.lydki_hantla = weights(FIG.lydki, [[61, 36], [61, 30]], ["hantla w ręce", "pięty w górę"]);

  window.KALISTENIKA = {
    id: "sila",
    cover: "pompki",
    short: "Kalistenika",
    tagline: "Siła całego ciała",
    color: { light: "#0b7a6f", dark: "#3cc4b3" },
    title: "Kalistenika w domu",
    lead: "Podłoga, taśma i hantle. Treningi A i C trwają około 50–55 minut, trening B około 75. Brzuch jest na końcu każdego treningu.",
    // a short film behind the name on the home screen: played once per visit, then its last frame stays
    video: { src: "wideo/pompki.mp4", poster: "wideo/pompki-start.jpg", still: "wideo/pompki-koniec.jpg", at: "72% 50%", tall: { src: "wideo/pompki-pion.mp4", poster: "wideo/pompki-start-pion.jpg", still: "wideo/pompki-koniec-pion.jpg" } },
    pick: "Trzy treningi siłowe całego ciała, robione po kolei: A, B, C. Podłoga, taśma i hantle. Treningi A i C trwają około 50–55 minut, trening B około 75.",
    rules: [
      "Treningi robisz po kolei: A, B, C i znów A.",
      "Między treningami zrób co najmniej dzień przerwy.",
      "Przerwy między seriami ustawia aplikacja: 90 sekund po ciężkich ćwiczeniach, 60 po taśmach, 30–45 po brzuchu. Gdy w kolejnej serii robisz o 3 powtórzenia mniej, wydłuż przerwę.",
      "W ćwiczeniach na stronę robisz obie strony po kolei i dopiero potem odpoczywasz.",
      "Rozciąganie nie jest częścią tych treningów. Robisz je osobno, jako pełne sesje w programie „Rozciąganie”. Możesz to zrobić także w dniu treningu, ale po nim albo później tego dnia, nigdy tuż przed nim, bo długie przytrzymania na pewien czas obniżają siłę.",
      "Gdy we wszystkich seriach robisz górną granicę, przełącz ćwiczenie na poziom „Trudniej”.",
      "Brzuch rób wolno. Lepiej dołożyć trzecią serię niż kolejne powtórzenia.",
      "Większość ćwiczeń na brzuch trzyma kręgosłup nieruchomo (dead bug, deska, deska boczna). To oszczędza krzyż, a brzuch pracuje tak samo mocno.",
      "Treningu B, czyli nóg, nie rób w dniu przed treningiem walki.",
      "Biodro lub krzyż przeskakuje: zmniejsz zakres ruchu.",
      "Z treningu możesz wyjść przyciskiem „Przerwij, wrócę później”. Trening poczeka, aż do niego wrócisz.",
      "Wyniki zapisują się tylko na tym telefonie. Kopię zrobisz w historii."
    ],

    warmup: [
      ["Marsz w miejscu", "1 minuta"],
      ["Krążenia ramion", "10 w przód, 10 w tył"],
      ["Krążenia nadgarstków", "10 w każdą stronę"],
      ["Krążenia bioder", "10 na stronę"],
      ["Półprzysiady", "10, do połowy zakresu"]
    ],

    // Stretching after the workout: [name, how, time]. Shown as its own step before the summary.
    workouts: [
      { id: "a", name: "Trening A", sub: "góra i brzuch", ex: ["pompki", "pike", "wioslo", "sciaganie", "triceps", "deadbug", "boczna", "brzuszki", "plank"] },
      { id: "b", name: "Trening B", sub: "nogi i brzuch", ex: ["bulgarski", "wykroki", "rdl", "bridge", "lydki", "superman", "boczna", "deadbug", "kolana"] },
      { id: "c", name: "Trening C", sub: "całe ciało i brzuch", ex: ["pompki", "przysiady", "wioslo2", "guma", "bridge2", "biceps", "deadbug", "boczna", "brzuszki", "plank"] }
    ],

    exercises: {
      pompki: {
        name: "Pompki", unit: "p", rest: 90, fig: "pompki", std: 1, videos: [["Film (14 s)", "WDIpL0pjun0"]],
        levels: [
          { tag: "Łatwiej", what: "Pompki na kolanach", fig: "pompki_kolana", videos: [["Film (27 s)", "6DFAEphpiE0"]], sets: 4, lo: 10, hi: 15, note: "Kolana na podłodze, ciało proste od kolan do głowy." },
          { tag: "Standard", sets: 4, lo: 10, hi: 15, note: "Ciało w jednej linii, klatka nisko nad podłogą." },
          { tag: "Trudniej", what: "Pompki wolne", sets: 4, lo: 8, hi: 12, tempo: [3, 1, 0.8, 0.5], note: "3 sekundy w dół, 1 sekunda zatrzymania na dole, szybko w górę." },
          { tag: "Z gumą", what: "Pompki z gumą na plecach", fig: "pompki_guma", videos: [["Film: wersja bez gumy (14 s)", "WDIpL0pjun0"]], sets: 4, lo: 8, hi: 12, band: "zielona guma (3/7), potem niebieska (4/7)", note: "Gumę przełóż przez plecy na wysokości łopatek, końce przyciśnij dłońmi do podłogi. Dopiero gdy 15 zwykłych pompek jest łatwe." }
        ]
      },
      pike: {
        name: "Pompki pike", unit: "p", rest: 90, fig: "pike", std: 1, videos: [["Film (17 s)", "XckEEwa1BPI"]],
        levels: [
          { tag: "Łatwiej", what: "Klepnięcia w ramię", sets: 4, lo: 10, hi: 20, side: "na stronę", fig: "klep", videos: [["Film (18 s)", "sNmFn1qmT28"]], note: "Podpór na prostych rękach, biodra nieruchomo." },
          { tag: "Standard", sets: 4, lo: 6, hi: 10, note: "Biodra wysoko nad barkami, głowa między rękami. Kolana możesz ugiąć i unieść pięty. Wysokie biodra są ważniejsze niż proste nogi." },
          { tag: "Trudniej", what: "Pompki pike wolne", sets: 4, lo: 6, hi: 10, tempo: [3, 0.4, 1, 0.5], note: "Stopy bliżej rąk, 3 sekundy w dół." },
          { tag: "Z hantlami", what: "Wyciskanie hantli nad głowę", sets: 4, lo: 10, hi: 15, fig: "wyciskanie", videos: [["Film (26 s)", "Did01dFR3Lk"]], tempo: [1.2, 1, 3, 0.4], gear: "hantle, na przykład 2 × 6 kg", note: "Stojąc albo siedząc, hantle przy barkach. Wyciśnij nad głowę do prostych rąk, opuszczaj 3 sekundy. Brzuch napięty, bez odchylania się w tył." }
        ]
      },
      wioslo: {
        name: "Wiosłowanie gumą siedząc", unit: "p", rest: 60, fig: "wioslo", std: 1, band: "czarna guma (5/7), a gdy jest za lekko, złożona na pół", videos: [["Film (11 s)", "Jy-WCFAofBY"]],
        levels: [
          { tag: "Łatwiej", sets: 4, lo: 12, hi: 15, band: "niebieska guma (4/7)", note: "Miększa taśma albo chwyć ją bliżej końców." },
          { tag: "Standard", sets: 4, lo: 12, hi: 15, note: "Siad prosty, taśma przełożona przez środek stóp, końce owinięte wokół dłoni. Łokcie prowadź przy tułowiu, ściągnij łopatki. Kolana lekko ugnij, tułów prosty i lekko odchylony w tył. Nie bujaj się i nie zaokrąglaj krzyża." },
          { tag: "Trudniej", sets: 4, lo: 10, hi: 12, tempo: [1.1, 2, 1.1, 0.4], note: "Sztywniejsza taśma albo jedno owinięcie wokół dłoni więcej, 2 sekundy zatrzymania przy tułowiu." }
        ]
      },
      wioslo2: {
        name: "Wiosłowanie taśmą w opadzie", unit: "p", rest: 60, fig: "wioslo2", std: 1, band: "czarna guma (5/7), a gdy jest za lekko, złożona na pół", videos: [["Film (34 s)", "YJiwzLHHKp8"]],
        levels: [
          { tag: "Łatwiej", what: "Wiosłowanie gumą siedząc", sets: 4, lo: 12, hi: 15, fig: "wioslo", videos: [["Film (11 s)", "Jy-WCFAofBY"]], note: "Siad prosty, taśma przełożona przez środek stóp. Wybierz to, gdy krzyż męczy się w opadzie." },
          { tag: "Standard", sets: 4, lo: 12, hi: 15, note: "Stań na środku taśmy, końce owiń wokół dłoni. Biodra w tył, plecy proste, tułów pochylony. Łokcie ciągnij do bioder." },
          { tag: "Trudniej", sets: 4, lo: 10, hi: 12, tempo: [1.1, 2, 1.1, 0.4], note: "Sztywniejsza taśma albo krótszy chwyt, 2 sekundy zatrzymania na górze." },
          { tag: "Z hantlą", what: "Wiosłowanie hantlą w opadzie", fig: "wioslo_hantla", videos: [["Film (35 s)", "sGcKxAh1vdw"]], sets: 4, lo: 10, hi: 15, side: "na stronę", tempo: [1.1, 2, 2, 0.4], gear: "jedna hantla, na przykład 6 kg", note: "Jedna ręka i kolano oparte na krześle albo łóżku, plecy płasko. Ciągnij łokieć wzdłuż tułowia do biodra, na górze zatrzymaj 2 sekundy i ściągnij łopatkę. Opuszczaj wolno." }
        ]
      },
      sciaganie: {
        name: "Ściąganie taśmy znad głowy", unit: "p", rest: 60, fig: "sciaganie", std: 1, band: "niebieska guma (4/7), potem czarna (5/7)", videos: [["Film (84 s)", "cLK49tGKtfs"]],
        levels: [
          { tag: "Łatwiej", sets: 4, lo: 12, hi: 15, tempo: [1.1, 0.4, 2, 0.4], band: "zielona guma (3/7)", note: "Miększa taśma albo szerszy chwyt." },
          { tag: "Standard", sets: 4, lo: 12, hi: 15, tempo: [1.1, 0.4, 2, 0.4], note: "Taśma nad głową, chwyt nieco szerszy niż barki, lekko napięta. Ściągnij łokcie w dół i na boki, aż taśma dotknie góry klatki. Wracaj wolno." },
          { tag: "Trudniej", sets: 4, lo: 10, hi: 12, tempo: [1.1, 2, 1.1, 0.4], note: "Sztywniejsza taśma albo węższy chwyt, 2 sekundy zatrzymania na dole." },
          { tag: "Z drążkiem", what: "Podciąganie na drążku", fig: "podciaganie", sets: 4, lo: 3, hi: 8, tempo: [1.5, 0.5, 3, 0.5], gear: "drążek w futrynie", videos: [["Opuszczanie z krzesła (14 s)", "EkpJkHpJXmM"], ["Opuszczanie, dłuższy film (62 s)", "gbPURTSxQLY"]], note: "Wersja dla osób z drążkiem. Daje plecom i bicepsom dużo mocniejszy bodziec niż taśma. Chwyt nieco szerszy niż barki, ciągnij łokcie w dół, aż broda znajdzie się nad drążkiem, i opuszczaj się 3 sekundy. Bez bujania. Gdy nie robisz jeszcze 3 powtórzeń, rób samo opuszczanie: wejdź na krzesło, zacznij z brodą nad drążkiem i opuszczaj się 5 sekund. Po serii odpocznij dłużej, do 2 minut." }
        ]
      },
      biceps: {
        name: "Uginanie rąk z taśmą", unit: "p", rest: 60, fig: "biceps", std: 0, band: "niebieska guma (4/7), potem czarna (5/7)", opt: "Opcjonalnie, gdy zostaje siła.", videos: [["Film (23 s)", "JTw1T9NRl4g"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 12, hi: 15, tempo: [1.1, 0.4, 2, 0.4], note: "Stań na środku taśmy, końce w dłoniach. Łokcie przy tułowiu, uginaj ręce do barków, wracaj wolno." },
          { tag: "Trudniej", sets: 3, lo: 10, hi: 12, tempo: [1.1, 0.4, 2, 0.4], note: "Sztywniejsza taśma albo szerzej rozstawione stopy." },
          { tag: "Z hantlami", what: "Uginanie rąk z hantlami", fig: "biceps_hantle", videos: [["Film: wersja z taśmą (23 s)", "JTw1T9NRl4g"]], sets: 3, lo: 10, hi: 15, tempo: [1.2, 1, 3, 0.4], gear: "hantle, na przykład 2 × 6 kg", note: "Łokcie przy tułowiu, bez bujania. W górę normalnie, sekunda napięcia na górze, opuszczaj 3 sekundy." }
        ]
      },
      yw: {
        name: "Leżąc przodem: z „Y” do „W”", unit: "p", rest: 60, fig: "yw", std: 0, videos: [["Film (90 s)", "CFt3WjCBbpc"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 10, hi: 12, note: "Ręce w „Y”, ściągnij łokcie do żeber w „W”, zatrzymaj 2 s. Czoło nisko, nie zadzieraj głowy." },
          { tag: "Trudniej", sets: 3, lo: 8, hi: 10, note: "Zatrzymaj 4 sekundy w „W”, ręce cały czas nad podłogą." }
        ]
      },
      guma: {
        name: "Rozciąganie taśmy przed klatką", unit: "p", rest: 60, fig: "guma", std: 0, band: "zielona guma (3/7), potem niebieska (4/7)", videos: [["Film (12 s)", "MpyEGXCLS8M"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 15, hi: 15, note: "Chwyć taśmę na szerokość barków, ręce proste przed sobą. Rozchyl ją na boki, aż dotknie klatki, i ściągnij łopatki." },
          { tag: "Trudniej", sets: 3, lo: 12, hi: 15, tempo: [1.1, 2, 1.1, 0.4], note: "Sztywniejsza taśma albo węższy chwyt, 2 sekundy zatrzymania." }
        ]
      },
      triceps: {
        name: "Pompki tricepsowe", unit: "p", rest: 90, fig: "triceps", std: 1, opt: "Opcjonalnie, gdy zostaje siła.", videos: [["Film (48 s)", "ct8t0CrHrmA"]],
        levels: [
          { tag: "Łatwiej", what: "Pompki tricepsowe na kolanach", fig: "triceps_kolana", videos: [["Film (9 s)", "gbBSxDdf2Fc"]], sets: 3, lo: 8, hi: 12, note: "Z podporu na przedramionach do prostych rąk, kolana na podłodze." },
          { tag: "Standard", sets: 3, lo: 8, hi: 12, note: "Z podporu na przedramionach do prostych rąk." }
        ]
      },
      plank: {
        name: "Plank", unit: "s", rest: 45, group: "Brzuch", fig: "plank", std: 1, videos: [["Film (54 s)", "6xWUlLvltvQ"]],
        levels: [
          { tag: "Łatwiej", what: "Plank na kolanach", fig: "plank_kolana", videos: [["Film: wersja na prostych nogach (54 s)", "6xWUlLvltvQ"]], sets: 2, lo: 30, hi: 40, note: "Na przedramionach, kolana na podłodze." },
          { tag: "Standard", sets: 2, lo: 40, hi: 60, note: "Na przedramionach, ciało w jednej linii." },
          { tag: "Trudniej", what: "Plank z unoszeniem nogi", fig: "plank_noga", videos: [["Film: wersja bez unoszenia nogi (54 s)", "6xWUlLvltvQ"]], sets: 2, lo: 40, hi: 60, tempo: [1, 2, 1, 2], note: "Co kilka sekund unieś jedną stopę nad podłogę, biodra nieruchomo." }
        ]
      },
      przysiady: {
        name: "Przysiady", unit: "p", rest: 90, fig: "przysiady", std: 1, videos: [["Film (13 s)", "ZLJBfYF_oO0"]],
        levels: [
          { tag: "Łatwiej", what: "Półprzysiady", fig: "polprzysiad", videos: [["Film: pełny przysiad (13 s)", "ZLJBfYF_oO0"]], sets: 4, lo: 15, hi: 20, note: "Do połowy zakresu, plecy proste." },
          { tag: "Standard", sets: 4, lo: 15, hi: 20, note: "Plecy proste, bez podwijania miednicy na dole." },
          { tag: "Trudniej", what: "Przysiady wolne", sets: 4, lo: 10, hi: 15, tempo: [3, 2, 1.1, 0.5], note: "3 sekundy w dół, 2 sekundy zatrzymania na dole." },
          { tag: "Z gumą", what: "Przysiady z gumą", fig: "przysiady_guma", videos: [["Film: wersja bez gumy (13 s)", "ZLJBfYF_oO0"]], sets: 4, lo: 12, hi: 15, band: "czarna guma (5/7)", note: "Stań na gumie, stopy na szerokość barków. Końce gumy trzymaj w dłoniach przy barkach, łokcie w dół. Guma nie leży na szyi." },
          { tag: "Z hantlami", what: "Przysiady z hantlami", fig: "przysiady_hantle", videos: [["Film: wersja bez hantli (13 s)", "ZLJBfYF_oO0"]], sets: 4, lo: 12, hi: 15, tempo: [3, 1, 1.1, 0.5], gear: "hantle, na przykład 2 × 6 kg", note: "Hantle trzymaj przy barkach albo jedną oburącz przy klatce. Schodź 3 sekundy, na dole zatrzymaj 1 sekundę. Plecy proste, pięty na podłodze. Przy lekkich hantlach to wolne tempo robi robotę." }
        ]
      },
      wykroki: {
        name: "Wykroki w tył", unit: "p", rest: 90, side: "na nogę", fig: "wykroki", std: 0, videos: [["Film: wersja z hantlami (19 s)", "-HjB2x75haE"]],
        levels: [
          { tag: "Standard", sets: 4, lo: 10, hi: 15, note: "W tył są łagodniejsze dla kolan niż w przód." },
          { tag: "Trudniej", sets: 4, lo: 8, hi: 12, tempo: [1.2, 2, 1.2, 0.4], note: "2 sekundy zatrzymania na dole, kolano tuż nad podłogą." },
          { tag: "Z hantlami", what: "Wykroki w tył z hantlami", fig: "wykroki_hantle", videos: [["Film (19 s)", "-HjB2x75haE"]], sets: 4, lo: 8, hi: 12, tempo: [1.5, 1, 1.2, 0.4], gear: "hantle, na przykład 2 × 6 kg", note: "Hantle w opuszczonych rękach, tułów prosto. Krok w tył, kolano tuż nad podłogą, sekunda zatrzymania i powrót. Najpierw wszystkie powtórzenia na jedną nogę, potem na drugą." }
        ]
      },
      bridge: {
        name: "Glute bridge na jednej nodze", unit: "p", rest: 90, side: "na nogę", fig: "bridge", std: 1, videos: [["Film (38 s)", "3NXv0Nany-Q"]],
        levels: [
          { tag: "Łatwiej", what: "Glute bridge obunóż", sets: 4, lo: 20, hi: 25, side: "", fig: "bridge2", videos: [["Film (21 s)", "tqp5XQPpTxY"]], tempo: [1.1, 1, 1.1, 0.3], note: "Stopy pod kolanami, na szerokość bioder. Na górze zatrzymaj 1 s i napnij pośladki. Na dole pośladki tylko muskają podłogę. Nie odkładaj ich i nie odpoczywaj między powtórzeniami." },
          { tag: "Standard", sets: 4, lo: 10, hi: 15, note: "Jedną nogę unieś i wyprostuj w kolanie, tak żeby oba uda były równoległe. Unieś biodra, aż tułów i udo nogi podporowej utworzą linię, i trzymaj biodra równo. Na dole pośladki tylko muskają podłogę. Nie odkładaj ich i nie odpoczywaj między powtórzeniami." },
          { tag: "Trudniej", sets: 4, lo: 8, hi: 12, tempo: [1.1, 3, 1.1, 0.4], note: "3 sekundy zatrzymania na górze. Noga w górze zostaje wyprostowana w kolanie, a na dole pośladki tylko muskają podłogę." },
          { tag: "Z hantlą", what: "Glute bridge na jednej nodze z hantlą", fig: "bridge_hantla", videos: [["Film: wersja bez hantli (38 s)", "3NXv0Nany-Q"]], sets: 4, lo: 8, hi: 12, tempo: [1.1, 2, 1.1, 0.4], gear: "jedna hantla, na przykład 6 kg", note: "Hantlę połóż na biodrze nogi podporowej i przytrzymaj ręką. Na górze zatrzymaj 2 sekundy. Na dole pośladki tylko muskają podłogę." }
        ]
      },
      bridge2: {
        name: "Glute bridge obunóż", unit: "p", rest: 60, fig: "bridge2", std: 0, videos: [["Film (21 s)", "tqp5XQPpTxY"], ["Wersja na jednej nodze (38 s)", "3NXv0Nany-Q"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 20, hi: 25, tempo: [1.1, 1, 1.1, 0.3], note: "Stopy pod kolanami, na szerokość bioder. Na górze zatrzymaj 1 s i napnij pośladki. Na dole pośladki tylko muskają podłogę. Nie odkładaj ich i nie odpoczywaj między powtórzeniami." },
          { tag: "Trudniej", what: "Glute bridge na jednej nodze", sets: 3, lo: 10, hi: 15, side: "na nogę", fig: "bridge", videos: [["Film (38 s)", "3NXv0Nany-Q"]], note: "Jedną nogę unieś i wyprostuj w kolanie, tak żeby oba uda były równoległe. Unieś biodra, aż tułów i udo nogi podporowej utworzą linię, i trzymaj biodra równo. Na dole pośladki tylko muskają podłogę. Nie odkładaj ich i nie odpoczywaj między powtórzeniami." }
        ]
      },
      lydki: {
        name: "Wspięcia na palce", unit: "p", videos: [["Film (9 s)", "FMRSwhrTwg0"]], rest: 60, fig: "lydki", std: 0,
        levels: [
          { tag: "Standard", sets: 4, lo: 15, hi: 20, tempo: [1, 1, 2, 0.4], note: "Stań prosto, dłoń możesz oprzeć o ścianę. Wejdź wysoko na palce, zatrzymaj 1 s i wolno opuść pięty." },
          { tag: "Trudniej", what: "Wspięcia na palce na jednej nodze", videos: [["Film: wersja obunóż (9 s)", "FMRSwhrTwg0"]], sets: 4, lo: 10, hi: 15, side: "na nogę", tempo: [1, 1, 2, 0.4], note: "Druga stopa nad podłogą, dłoń na ścianie dla równowagi. Ten sam pełny zakres i wolne opuszczanie." },
          { tag: "Z hantlami", what: "Wspięcia na jednej nodze z hantlą", fig: "lydki_hantla", videos: [["Film: wersja obunóż, bez hantli (9 s)", "FMRSwhrTwg0"]], sets: 4, lo: 10, hi: 15, side: "na nogę", tempo: [1, 1, 2, 0.4], gear: "jedna hantla, na przykład 6 kg", note: "Hantla w ręce po stronie pracującej nogi, druga ręka na ścianie. Wejdź wysoko na palce, zatrzymaj sekundę, opuszczaj 2 sekundy. Najlepiej na stopniu, z piętą poniżej krawędzi." }
        ]
      },
      superman: {
        name: "Skręty supermana", unit: "p", rest: 45, side: "na stronę", fig: "superman", std: 1, videos: [["Film (46 s)", "GX6npqNRay0"]],
        levels: [
          { tag: "Łatwiej", what: "Bird-dog", sets: 3, lo: 8, hi: 12, fig: "birddog", videos: [["Film (41 s)", "YzPBmDDMWvo"]], tempo: [1.1, 2, 1.1, 0.4], note: "Klęk podparty, przeciwna ręka i noga w górę, plecy nieruchomo. Na górze zatrzymaj 2 sekundy. Wybierz to, gdy krzyż protestuje." },
          { tag: "Standard", sets: 3, lo: 8, hi: 12, tempo: [1.1, 2, 1.1, 0.4], note: "Leżąc przodem, unieś klatkę i skręć tułów w bok. Na górze zatrzymaj 2 sekundy, potem wróć do środka i opuść klatkę. Skręcaj na zmianę, raz w lewo, raz w prawo. Podana liczba dotyczy każdej strony, więc 8 powtórzeń to 16 skrętów w serii. Mały zakres, bez szarpania." }
        ]
      },
      boczna: {
        name: "Deska boczna", unit: "s", rest: 45, side: "na stronę", fig: "boczna", std: 1, videos: [["Film (42 s)", "G9PlIYrjGvk"]],
        levels: [
          { tag: "Łatwiej", what: "Deska boczna na kolanach", fig: "boczna_kolana", videos: [["Film (42 s)", "UurF0EhHFLg"]], sets: 2, lo: 20, hi: 30, note: "Łokieć pod barkiem, kolana zgięte na podłodze. Unieś biodra do linii od barku do kolana, wolną dłoń oprzyj na biodrze." },
          { tag: "Standard", sets: 2, lo: 30, hi: 30, note: "Leżysz bokiem, oparty na przedramieniu, stopy jedna na drugiej. Łokieć pod barkiem, biodra wysoko, ciało w jednej linii. Wolną dłoń oprzyj na biodrze albo unieś rękę w górę." },
          { tag: "Trudniej", sets: 2, lo: 30, hi: 45, fig: "boczna_noga", videos: [["Film: wersja z nogami razem (42 s)", "G9PlIYrjGvk"]], note: "Górna noga uniesiona albo dłuższy czas." }
        ]
      },
      brzuszki: {
        name: "Brzuszki, kolana w powietrzu", unit: "p", group: "Brzuch", rest: 30, fig: "brzuszki", std: 0, videos: [["Film (18 s)", "fNx2sexcgbI"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 25, hi: 25, tempo: [1.1, 0.7, 1.1, 0.3], note: "Łydki równolegle do podłogi, unosisz tylko łopatki, nie ciągnij głowy rękami. Bez szarpania, z krótkim zatrzymaniem na górze." },
          /* since (here and in the three exercises below): the harder level used to be a third set of the same movement, so older results do not count. Set it to the release date. */
          { tag: "Trudniej", what: "Brzuszki z wyprostowanymi rękami", fig: "brzuszki_dlugie", since: Date.UTC(2027, 0, 3), sets: 3, lo: 12, hi: 15, tempo: [1.5, 1, 2, 0.5], videos: [["Film: łatwiejsza wersja, dłonie przy głowie (18 s)", "fNx2sexcgbI"]], note: "Wyciągnij proste ręce za głowę, ramiona trzymaj przy uszach. Unieś łopatki, zatrzymaj 1 sekundę i wolno opuść. Ręce idą razem z tułowiem, nie zamachuj się nimi. Łydki zostają równolegle do podłogi. Gdy lędźwie odrywają się od podłogi, ugnij łokcie." }
        ]
      },
      rowerek: {
        name: "Brzuszki rowerek", unit: "p", side: "na stronę", group: "Brzuch", rest: 30, fig: "rowerek", std: 0, videos: [["Film (28 s)", "VaL7XWK3MVE"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 12, hi: 16, note: "Łokieć do przeciwnego kolana, wolno. Nogę prostuj wysoko, nie nisko nad podłogą." },
          { tag: "Trudniej", what: "Rowerek z zatrzymaniem", since: Date.UTC(2027, 0, 3), sets: 3, lo: 8, hi: 10, tempo: [1.5, 2, 1.5, 2], videos: [["Film: łatwiejsza wersja, bez zatrzymania (28 s)", "VaL7XWK3MVE"]], note: "Ruch jest ten sam co w wersji Standard. Gdy łokieć jest przy kolanie, zatrzymaj się na 2 sekundy i mocno napnij brzuch, potem wolno zmień stronę. Łopatki zostają nad podłogą przez całą serię. Nogę prostuj wysoko, a gdy biodro przeskakuje, prostuj ją jeszcze wyżej." },
          { tag: "Dla pleców", what: "Rowerek na zgiętych kolanach", fig: "rowerek_lekki", sets: 2, lo: 12, hi: 16, tempo: [1.4, 0.4, 1.4, 0.4], note: "Wersja na czas, gdy przy prostowaniu nóg coś strzyka w plecach albo w biodrze. Dociśnij lędźwie do podłogi i trzymaj je tam przez całą serię. Nogi nie prostuj. Kolano zostaje zgięte, a pięta tylko dotyka podłogi i wraca. Łokieć kieruj do przeciwnego kolana, wolno, bez ciągnięcia głowy rękami. Jeśli lędźwie odrywają się od podłogi, skróć ruch nogi." }
        ]
      },
      kolana: {
        name: "Przyciąganie kolan do klatki", unit: "p", group: "Brzuch", rest: 30, fig: "kolana", std: 0, videos: [["Film: wersja ze zgiętymi kolanami (23 s)", "YvGTSF_jdus"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 12, hi: 15, tempo: [2, 0.4, 2, 0.4], note: "Wolno. Nogi prostuj skosem w górę, nie nisko nad podłogą. Gdy biodro przeskakuje, skróć ruch. Film pokazuje łagodniejszą wersję, w której kolana zostają zgięte. Tutaj nogi prostujesz do końca, tak jak na rysunku." },
          { tag: "Trudniej", what: "Przyciąganie kolan z unoszeniem bioder", fig: "kolana_biodra", since: Date.UTC(2027, 0, 3), sets: 3, lo: 8, hi: 12, tempo: [2, 1, 3, 0.4], videos: [["Film: łatwiejsza wersja, kolana zgięte (23 s)", "YvGTSF_jdus"]], note: "Przyciągnij kolana do klatki i siłą brzucha oderwij biodra od podłogi na kilka centymetrów. Zatrzymaj 1 sekundę, wolno odłóż biodra i dopiero wtedy wyprostuj nogi skosem w górę. Nie zamachuj się nogami. Gdy coś strzyka w plecach albo w biodrze, wróć do wersji Standard." },
          { tag: "Jak na filmie", what: "Przyciąganie kolan na zgiętych nogach", fig: "kolana_zgiete", sets: 2, lo: 12, hi: 15, tempo: [2, 0.4, 2, 0.4], note: "Łagodniejsza wersja, taka jak na filmie. Kolana zostają zgięte przez cały ruch, odsuwasz tylko stopy od siebie i przyciągasz je z powrotem. Lędźwie trzymaj dociśnięte do podłogi. Wybierz ją, gdy przy prostowaniu nóg coś strzyka w plecach albo w biodrze." }
        ]
      },
      kostki: {
        name: "Sięganie do kostek", unit: "p", side: "łącznie", group: "Brzuch", rest: 30, fig: "kostki", std: 0, videos: [["Film (25 s)", "RzaD0I3yeKY"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 30, hi: 30, note: "Kolana zgięte, łopatki nad podłogą. Sięgasz raz w lewo, raz w prawo, bez pośpiechu. Liczysz każde sięgnięcie." },
          { tag: "Trudniej", what: "Sięganie do przeciwnej stopy, nogi w górze", fig: "kostki_gora", since: Date.UTC(2027, 0, 3), sets: 3, lo: 20, hi: 24, tempo: [1.5, 0.5, 1.5, 0.5], videos: [["Film: łatwiejsza wersja, stopy na podłodze (25 s)", "RzaD0I3yeKY"]], note: "Nogi trzymaj pionowo w górze, kolana mogą być lekko ugięte. Unieś łopatki i sięgnij prawą dłonią w stronę lewej stopy, potem lewą w stronę prawej. Nie musisz jej dotknąć, ważny jest skręt tułowia. Wracaj wolno i licz każde sięgnięcie." }
        ]
      },
      deadbug: {
        name: "Dead bug", unit: "p", side: "na stronę", group: "Brzuch", rest: 30, fig: "deadbug", std: 0, videos: [["Film: same nogi, kolano zgięte (44 s)", "8edX8dvhpXY"]],
        levels: [
          { tag: "Standard", what: "Dead bug ze zgiętym kolanem", sets: 2, lo: 8, hi: 8, tempo: [3.5, 0.5, 1.5, 0.5], note: "Leżysz na plecach, ręce w górze, kolana nad biodrami. Dociśnij lędźwie do podłogi i trzymaj je tam przez całą serię. Opuszczaj jedną rękę za głowę i przeciwną nogę w dół przez 3–4 sekundy, kolano zostaje zgięte, pięta tylko dotyka podłogi. Wróć i zmień stronę. Brzuch pracuje tu bez zginania kręgosłupa. Gdy biodro przeskakuje, skróć ruch." },
          { tag: "Trudniej", what: "Dead bug z prostą nogą", fig: "deadbug_prosta", sets: 3, lo: 8, hi: 10, tempo: [3.5, 0.5, 1.5, 0.5], videos: [["Film (43 s)", "kt-gcgqucUw"]], note: "Nogę prostujesz nisko nad podłogą, lędźwie dalej dociśnięte. Gdy lędźwie odrywają się od podłogi albo biodro przeskakuje, wróć do zgiętego kolana." }
        ]
      },
      bulgarski: {
        name: "Przysiad bułgarski", unit: "p", side: "na nogę", rest: 90, fig: "bulgarski", std: 1, videos: [["Film (24 s)", "JXhNbz4QCMU"]],
        levels: [
          { tag: "Łatwiej", what: "Przysiad bułgarski bez obciążenia", videos: [["Film: wersja z hantlami (24 s)", "JXhNbz4QCMU"]], sets: 4, lo: 8, hi: 12, tempo: [2, 0.4, 1.2, 0.5], note: "Stań dwa kroki przed krzesłem albo kanapą i połóż na nich tylną stopę. Schodź w dół na przedniej nodze, aż tylne kolano zbliży się do podłogi. Plecy proste, tułów lekko pochylony, pięta przedniej nogi na podłodze. Dla równowagi możesz trzymać się ściany." },
          { tag: "Standard", what: "Przysiad bułgarski z hantlami", fig: "bulgarski_hantle", sets: 4, lo: 8, hi: 12, tempo: [3, 1, 1.2, 0.5], gear: "hantle, na przykład 2 × 6 kg", note: "Tylna stopa na krześle albo kanapie, hantle w opuszczonych rękach. Schodź 3 sekundy, na dole zatrzymaj sekundę i wstań. Plecy proste, pięta przedniej nogi na podłodze. Jedna noga robi tu całą pracę, więc lekkie hantle wystarczą na długo." },
          { tag: "Trudniej", what: "Przysiad bułgarski wolny", fig: "bulgarski_hantle", sets: 4, lo: 6, hi: 10, tempo: [4, 2, 1.2, 0.5], gear: "hantle, na przykład 2 × 6 kg", note: "To samo z hantlami, 4 sekundy w dół i 2 sekundy zatrzymania na dole." }
        ]
      },
      rdl: {
        name: "Martwy ciąg na jednej nodze", unit: "p", side: "na nogę", rest: 60, fig: "rdl", std: 1, videos: [["Film: wersja z dwiema hantlami (19 s)", "pJewPISyHjw"]],
        levels: [
          { tag: "Łatwiej", what: "Martwy ciąg na jednej nodze z podporą", sets: 3, lo: 8, hi: 10, tempo: [2, 0.5, 1.5, 0.5], note: "Bez ciężaru, jedna dłoń na ścianie albo oparciu krzesła. Zginasz się tylko w biodrze, a wolna noga idzie w tył jako przedłużenie pleców. Plecy proste jak deska." },
          { tag: "Standard", what: "Martwy ciąg na jednej nodze z hantlą", fig: "rdl_hantla", sets: 3, lo: 8, hi: 12, tempo: [3, 0.5, 1.5, 0.5], gear: "hantla, na przykład 6 kg", note: "Hantla w ręce po przeciwnej stronie niż noga, na której stoisz. Kolano lekko ugięte. Zginasz się w biodrze, 3 sekundy w dół, wolna noga idzie w tył. Schodź tylko tak nisko, jak długo plecy zostają proste, i wróć napinając pośladek. To ćwiczenie na tył uda i pośladek, bez zaokrąglania pleców." },
          { tag: "Trudniej", what: "Martwy ciąg na jednej nodze z dwiema hantlami", fig: "rdl_hantle", videos: [["Film (19 s)", "pJewPISyHjw"]], sets: 3, lo: 8, hi: 12, tempo: [3, 1, 1.5, 0.5], gear: "hantle, na przykład 2 × 6 kg", note: "Hantla w każdej ręce i sekunda zatrzymania na dole. Plecy proste." }
        ]
      }
    },

    figures: FIG,
    /* drawing helpers, shared with the other plan files */
    draw: { side: side, front: front }
  };
  window.KALISTENIKA_PLANS = [window.KALISTENIKA];
})();
