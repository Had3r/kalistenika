/*
  Third programme: stretching as a block of its own. Since December 2026 it is the user's own programme
  for three goals: a snapping hip, bending forward without low-back pain and higher kicks. Three full
  sessions are done in turn, counted by sessions done and never by days of the week: A (hip), B (trunk)
  and C (kicks). The user does not choose; the home screen shows the next one.
  The four generic sessions it replaced are retired, not removed.

  What this file uses on top of the common format (see "Adding a programme" in the README):
    guided: true    - a plan of timed positions. By default every hold waits for a tap on "Start" and, when
                      its time is up, the next position opens and waits again; nothing moves on by a timer.
                      With the choice "Prowadź mnie" (default is "Klikam sam") a hold starts by itself and the app
                      counts down a few seconds for the change of side or position and goes on.
                      Sets counted in repetitions wait for the button in both ways.
    sides: true     - on an exercise: the sets alternate left and right, so "sets: 2" is one hold per side.
    time            - on an exercise: seconds one set takes.
    retired: true   - on a session: it can no longer be chosen, but its saved results stay in the history.
    mark            - on a session: the letter shown in the calendar.
    start, done, saved - on a session: its own wording for the start button, the summary and the saved note.

  Level order is storage: add new levels at the end only. Exercise and session ids never change, and an
  exercise or a session that is no longer used stays defined so that old results remain readable.
*/
(function () {
  "use strict";
  var base = window.KALISTENIKA, side = base.draw.side, front = base.draw.front, F = base.figures;
  var porod = window.KALISTENIKA_PLANS.filter(function (p) { return p.id === "porod"; })[0];
  var PF = (porod && porod.figures) || {};

  /* one hold: three lengths to choose from. "per" is the standard length in seconds. */
  function hold(name, group, fig, note, o) {
    o = o || {};
    var per = o.per || 30, sets = o.sets || (o.sides ? 2 : 1);
    var lv = function (tag, sec) { return { tag: tag, sets: sets, lo: sec, hi: sec, note: note }; };
    return { name: name, unit: "s", rest: o.rest || 10, group: group, fig: fig, std: 1, sides: !!o.sides, videos: o.videos || [],
      levels: [lv("Krócej", Math.round(per * 2 / 3 / 5) * 5), lv("Standard", per), lv("Dłużej", Math.round(per * 1.5 / 5) * 5)] };
  }

  var WALL_R = [104, 66, 104, -6], WALL_L = [26, 66, 26, -6];
  /* the foam roller seen from its end: a small closed shape resting on the floor */
  function roller(cx) { return [cx - 5, 61, cx - 3.5, 57.5, cx, 56, cx + 3.5, 57.5, cx + 5, 61, cx + 3.5, 64.5, cx, 66, cx - 3.5, 64.5, cx - 5, 61]; }
  var BACK = { h: [16, 59], n: [24, 60], p: [56, 60] }, UP = [66, 38, 92, 38, 94, 32];
  function onBack(o) { var r = {}, k; for (k in BACK) r[k] = BACK[k]; for (k in o) r[k] = o[k]; return side(r); }
  var PRONE = { h: [97, 40], n: [89, 46], p: [57, 54], aN: [91, 59, 102, 63], lN: [38, 56, 18, 58, 13, 53], lF: [72, 62, 62, 64, 59, 61] };
  function prone(cx, cap) { var r = { cap: cap, prop: roller(cx) }, k; for (k in PRONE) r[k] = PRONE[k]; return side(r); }
  /* a figure seen from the front with a wall on its left */
  function atWall(f) { f.l.unshift({ k: "prop", p: WALL_L }); return f; }
  var FIG = {
    r_walek: [prone(41, "wałek pod jednym udem, drugie kolano w bok"), prone(53, "zatrzymaj go pod pachwiną")],
    r_walek_lezac: [side({ cap: "kość krzyżowa na wałku, kolano w dłoniach, druga noga opada", h: [16, 61], n: [24, 61], p: [56, 54], aN: [34, 49, 47, 41], lN: [44, 40, 62, 36, 66, 31], lF: [77, 57, 99, 62, 103, 57], prop: roller(56) })],
    r_uda: [
      onBack({ cap: "napnij nogę w dół przeciw gumie, druga leży prosto", aN: [34, 52, 41, 45], lN: [69, 43, 82, 26, 77, 23], lF: [78, 61, 98, 62, 101, 57], band: [81, 25, 41, 45] }),
      onBack({ cap: "rozluźnij i wciągnij głębiej", aN: [33, 51, 38, 43], lN: [66, 41, 75, 22, 70, 20], lF: [78, 61, 98, 62, 101, 57], band: [74, 21, 38, 43] })
    ],
    r_robak: [
      onBack({ cap: "kolana nad biodrami", aN: [26, 47, 27, 35], lN: UP }),
      onBack({ cap: "noga wolno w dół ze zgiętym kolanem", aN: [26, 47, 27, 35], lN: UP, lF: [76, 50, 97, 59, 101, 54] })
    ],
    r_hinge: [
      side({ cap: "kij dotyka potylicy, łopatek i kości krzyżowej", h: [58, 6], n: [58, 13], p: [58, 36], aN: [51, 23, 55, 33], aF: [62, 7, 56, 3], lN: [59, 50, 58, 63, 65, 65], band: [54, -2, 54, 41] }),
      side({ cap: "biodra w tył, plecy proste", h: [80, 18], n: [73, 22], p: [50, 37], aN: [62, 36, 53, 33], aF: [79, 10, 78, 14], lN: [57, 51, 56, 63, 63, 65], band: [87, 9, 44, 37] })
    ],
    r_psoas: [
      onBack({ cap: "guma na stopach, kolana nad biodrami", aN: [38, 62, 52, 63], lN: UP, band: [93, 35, 96, 32.4] }),
      onBack({ cap: "jedna noga wolno w dół przeciw gumie", aN: [38, 62, 52, 63], lN: UP, lF: [77, 49, 98, 54, 101, 48], band: [93, 35, 101, 51.4] })
    ],
    r_most: F.bridge2, r_ptak: F.birddog, r_bok: F.boczna_kolana, r_nogabok: [
      side({ cap: "na boku, głowa na ręce, dolna noga ugięta", h: [15, 50], n: [24, 54], p: [58, 56], aN: [34, 59, 41, 63], aF: [11, 58, 4, 53], lN: [80, 55, 102, 55, 107, 52], lF: [78, 63, 66, 66, 61, 65] }),
      side({ cap: "górna noga do 30–40 stopni, nie wyżej", h: [15, 50], n: [24, 54], p: [58, 56], aN: [34, 59, 41, 63], aF: [11, 58, 4, 53], lN: [76, 43, 94, 31, 100, 31], lF: [78, 63, 66, 66, 61, 65] })
    ],
    /* the block for kicks */
    k_rock: [
      front({ cap: "jedna noga w bok, plecy płaskie", h: [60, 22], sh: [49, 32, 71, 32], p: [60, 42], aL: [48, 49, 48, 64], aR: [72, 49, 72, 64], lg: [53, 62, 50, 65, 82, 56, 104, 64] }),
      front({ cap: "biodra wolno w tył", h: [60, 31], sh: [49, 41, 71, 41], p: [60, 52], aL: [47, 53, 48, 64], aR: [73, 53, 72, 64], lg: [53, 63, 50, 65, 83, 59, 104, 64] })
    ],
    k_zaba: [front({ cap: "kolana szeroko, biodra w tył", h: [60, 31], sh: [49, 41, 71, 41], p: [60, 53], aL: [47, 53, 48, 64], aR: [73, 53, 72, 64], lg: [34, 62, 30, 65, 86, 62, 90, 65] })],
    k_9090: [
      front({ cap: "oba kolana w jedną stronę", h: [60, 14], sh: [50, 24, 70, 24], p: [60, 50], aL: [42, 40, 40, 60], aR: [78, 40, 80, 60], lg: [38, 60, 56, 64, 78, 60, 94, 64] }),
      front({ cap: "i wolno w drugą", h: [60, 14], sh: [50, 24, 70, 24], p: [60, 50], aL: [42, 40, 40, 60], aR: [78, 40, 80, 60], lg: [42, 60, 26, 64, 82, 60, 64, 64] })
    ],
    k_komora: [atWall(front({ cap: "kolano w bok na wysokość biodra", h: [56, 6], sh: [47, 15, 65, 15], p: [56, 38], aL: [37, 19, 27, 16], aR: [71, 25, 63, 35], lg: [55, 51, 54, 64, 80, 37, 73, 50] }))],
    k_kopniecie: [
      atWall(front({ cap: "kolano w górę, biodro się obraca", h: [56, 6], sh: [47, 15, 65, 15], p: [56, 38], aL: [37, 19, 27, 16], aR: [71, 25, 63, 35], lg: [55, 51, 54, 64, 80, 37, 73, 50] })),
      atWall(front({ cap: "wolny wyprost, tułów długi", h: [54, 7], sh: [45, 16, 63, 15], p: [56, 38], aL: [36, 19, 27, 16], aR: [71, 24, 64, 34], lg: [55, 51, 54, 64, 80, 37, 103, 35] }))
    ],
    k_opuszczanie: [
      onBack({ cap: "jedna noga w górze na gumie", aN: [34, 52, 41, 45], lN: [69, 43, 82, 26, 77, 23], lF: [68, 45, 80, 29, 75, 26], band: [81, 25, 41, 45] }),
      onBack({ cap: "druga, prosta, wolno w dół i z powrotem", aN: [34, 52, 41, 45], lN: [69, 43, 82, 26, 77, 23], lF: [76, 57, 98, 59, 102, 54], band: [81, 25, 41, 45] })
    ],
    k_opuszczanie_zgieta: [
      onBack({ cap: "jedna noga w górze na gumie, druga zgięta", aN: [34, 52, 41, 45], lN: [69, 43, 82, 26, 77, 23], lF: [60, 41, 78, 40, 81, 35], band: [81, 25, 41, 45] }),
      onBack({ cap: "zgięta noga wolno w dół i z powrotem", aN: [34, 52, 41, 45], lN: [69, 43, 82, 26, 77, 23], lF: [74, 50, 89, 61, 94, 57], band: [81, 25, 41, 45] })
    ],
    k_kon: [front({ cap: "stopy szeroko, plecy proste", h: [60, 12], sh: [51, 21, 69, 21], p: [60, 43], aL: [51, 32, 57, 31], aR: [69, 32, 63, 31], lg: [38, 49, 35, 64, 82, 49, 85, 64] })],
    k_wykrok: [front({ cap: "ciężar na jedną nogę, druga prosta", h: [50, 12], sh: [41, 21, 59, 21], p: [52, 43], aL: [42, 32, 48, 31], aR: [60, 32, 54, 31], lg: [35, 50, 36, 64, 72, 54, 92, 64] })],
    k_kozak: [
      front({ cap: "ciężar na jedną nogę", h: [50, 12], sh: [41, 21, 59, 21], p: [52, 43], aL: [42, 32, 48, 31], aR: [60, 32, 54, 31], lg: [35, 50, 36, 64, 72, 54, 92, 64] }),
      front({ cap: "nisko, pięta na podłodze, plecy proste", h: [46, 23], sh: [37, 32, 55, 32], p: [48, 54], aL: [40, 43, 47, 42], aR: [58, 43, 51, 42], lg: [33, 50, 37, 64, 72, 59, 95, 62] })
    ],
    k_kopenhaga: [side({ cap: "górne kolano na krześle, dolna noga wisi", h: [97, 40], n: [87, 45], p: [56, 45], aN: [88, 63, 101, 64], aF: [72, 39, 60, 43], lN: [36, 45, 20, 45, 16, 41], lF: [42, 54, 27, 58, 22, 55], prop: [22, 66, 22, 47, 42, 47, 42, 66] })],
    k_kopenhaga_stopa: [side({ cap: "górne kolano na krześle, dolna stopa na podłodze", h: [97, 40], n: [87, 45], p: [56, 45], aN: [88, 63, 101, 64], aF: [72, 39, 60, 43], lN: [36, 45, 20, 45, 16, 41], lF: [44, 55, 47, 62, 53, 64], prop: [22, 66, 22, 47, 42, 47, 42, 66] })],
    s_klatka: [side({ cap: "przedramię na futrynie, krok w przód", h: [61, 6], n: [60, 13], p: [59, 35], aN: [72, 13, 72, 1], aF: [58, 25, 59, 36], lN: [64, 49, 66, 63, 73, 65], lF: [53, 49, 48, 63, 55, 65], prop: [76, 66, 76, -6] })],
    s_bark: [front({ cap: "prosta ręka w poprzek klatki", h: [60, 7], sh: [49, 17, 71, 17], p: [60, 39], aL: [61, 20, 75, 21], aR: [70, 29, 62, 20], lg: [55, 52, 54, 65, 65, 52, 66, 65] })],
    s_triceps: [front({ cap: "łokieć nad głową, druga ręka dociska", h: [60, 9], sh: [49, 19, 71, 19], p: [60, 41], aL: [47, 3, 56, 14], aR: [73, 5, 49, 0], lg: [55, 53, 54, 65, 65, 53, 66, 65] })],
    s_przedramie: [side({ cap: "palce dłoni w stronę kolan, biodra w tył", h: [88, 40], n: [79, 43], p: [46, 46], aN: [81, 54, 80, 64], lN: [48, 63, 28, 63, 22, 65] })],
    s_szyja: [front({ cap: "ucho do barku, druga ręka ciągnie w dół", h: [65, 9], sh: [49, 19, 71, 19], p: [60, 41], aL: [45, 30, 43, 42], aR: [78, 9, 68, 2], lg: [55, 53, 54, 65, 65, 53, 66, 65] })],
    s_oparcie: [side({ cap: "dłonie na oparciu, klatka w dół", h: [71, 38], n: [63, 36], p: [40, 34], aN: [76, 33, 89, 30], lN: [40, 49, 40, 63, 47, 65], prop: [106, 65, 106, 47, 91, 47, 91, 65, 91, 28] })],
    s_dziecko: [side({ cap: "pośladki na piętach, ręce daleko", h: [69, 58], n: [61, 55], p: [36, 51], aN: [78, 60, 93, 63], lN: [56, 63, 36, 64, 29, 65] })],
    s_kobra: [side({ cap: "biodra na podłodze, barki nisko", h: [78, 31], n: [73, 39], p: [50, 60], aN: [76, 52, 73, 64], lN: [32, 61, 16, 62, 9, 64] })],
    s_zginacz: [side({ cap: "miednica podwinięta, biodra w przód", h: [55, 10], n: [54, 17], p: [51, 40], aN: [49, 29, 54, 38], lN: [38, 63, 20, 62, 14, 65], lF: [66, 43, 67, 60, 74, 62] })],
    s_tyl_uda: [side({ cap: "pochylenie od bioder, plecy długie", h: [61, 31], n: [56, 37], p: [40, 58], aN: [65, 46, 76, 54], lN: [58, 59, 76, 60, 78, 53], lF: [50, 59, 40, 60, 38, 60] })],
    s_przod_uda: [side({ cap: "pięta do pośladka, kolano za biodro", h: [14, 55], n: [23, 56], p: [56, 58], aN: [42, 50, 59, 48], aF: [14, 61, 6, 60], lN: [73, 60, 61, 50, 58, 45], lF: [70, 58, 87, 58, 93, 60] })],
    s_posladek: [side({ cap: "kostka na kolanie, nogi do klatki", h: [18, 60], n: [26, 60], p: [56, 60], aN: [40, 52, 55, 46], lN: [70, 47, 57, 42, 54, 38], lF: [55, 45, 71, 42, 75, 38] })],
    s_lydka: [side({ cap: "tylna noga prosta, pięta w podłodze", h: [86, 10], n: [81, 16], p: [66, 36], aN: [92, 22, 103, 19], lN: [56, 50, 46, 63, 53, 65], lF: [73, 46, 73, 60, 80, 62], prop: WALL_R })],
    s_motyl: [front({ cap: "stopy razem, kolana opadają na boki", h: [60, 23], sh: [50, 33, 70, 33], p: [60, 55], aL: [46, 46, 56, 60], aR: [74, 46, 64, 60], lg: [37, 59, 56, 63, 83, 59, 64, 63] })],
    s_skret: [side({ cap: "kolano na drugą stronę, barki na podłodze", h: [18, 60], n: [26, 60], p: [56, 60], aN: [36, 52, 44, 44], lN: [64, 47, 76, 56, 81, 58], lF: [70, 60, 87, 61, 92, 57] })],
    s_biceps: [side({ cap: "prosta ręka na ścianie za sobą", h: [58, 6], n: [57, 13], p: [57, 35], aN: [42, 15, 27, 16], aF: [56, 25, 57, 36], lN: [57, 49, 57, 63, 64, 65], prop: WALL_L })],
    s_przysiad: [side({ cap: "pięty na podłodze, łokcie rozpychają kolana", h: [62, 27], n: [58, 34], p: [50, 55], aN: [64, 44, 70, 50], lN: [66, 47, 60, 63, 67, 65] })],
    s_sklon: [side({ cap: "kolana lekko ugięte, głowa wisi", h: [68, 60], n: [66, 53], p: [55, 35], aN: [72, 58, 68, 65], lN: [57, 50, 54, 63, 61, 65] })]
  };

  var CALM = "Rozciągaj do wyraźnego ciągnięcia, nigdy do bólu, i oddychaj spokojnie.";
  var NO_SNAP = "Tylko w zakresie bez trzasku w biodrze. Trzask w serii oznacza za duży zakres, a nie kolejne powtórzenie.";
  var PL = "po polsku", EN = "po angielsku";
  function film(len, lang, id, what) { return [(what || "Film") + " (" + len + ")", id]; }

  /* one timed position of the own programme: a single length, changed with the stepper when needed */
  function pos(name, group, fig, sec, sets, o) {
    return { name: name, unit: "s", rest: o.rest || 10, group: group, fig: fig, std: 0, sides: !!o.sides, opt: o.opt, videos: o.videos || [],
      levels: [{ tag: "Standard", sets: sets, lo: sec, hi: sec, tempo: o.tempo, note: o.note, gear: o.gear }] };
  }
  /* one strength exercise counted in repetitions; `time` is how long a set takes */
  function reps(name, group, fig, n, o) {
    return { name: name, unit: "p", rest: 20, group: group, fig: fig, std: 0, side: o.side || "", time: o.time, opt: o.opt, videos: o.videos || [],
      levels: [{ tag: "Standard", sets: 2, lo: n, hi: n, tempo: o.tempo, note: o.note }] };
  }

  /* an exercise with easier and harder versions; `l` are its levels, easiest first */
  function steps(name, group, fig, unit, rest, std, l, o) {
    return { name: name, unit: unit, rest: rest, group: group, fig: fig, std: std, side: o.side || "", sides: !!o.sides, time: o.time, opt: o.opt, videos: o.videos || [], levels: l };
  }
  var TALL = "Wysokość tylko taka, przy której tułów zostaje wyprostowany, a krzyż się nie wygina.";

  var STRAP = "Potrzebna czarna guma (5/7), bo rozciąga się najmniej. Może też być pasek albo ręcznik. Leżysz na plecach, gumę załóż na śródstopie. Druga noga leży prosto na podłodze, a jej pięta i tył kolana dociskają się do ziemi. To wersja docelowa, bo trzyma miednicę w miejscu. Gdy przy prostej nodze lędźwie odrywają się od podłogi albo czujesz krzyż, ugnij ją i postaw stopę na podłodze. W pozycji ciągnięcia napnij uniesioną nogę w dół przeciw gumie na 6–8 sekund, rozluźnij i wciągnij ją głębiej. W jednej serii zrób 3–4 takie cykle. Kolano uniesionej nogi zostaje proste przez cały czas, a ruch robi tylko biodro. Gdy plecy się unoszą, ugnij to kolano lekko i trzymaj ugięcie przez całą serię.";
  var STRAP_OPT = "Pod kolanem ma ciągnąć. Nie może palić ani mrowić.";
  var STRAP_FILMS = [film("1:55", EN, "VBLWcb7ate8", "Film: druga noga ugięta"), film("7:10", PL, "9CJ4d0nlqyI", "Technika napnij i rozluźnij")];
  var CALF = "Ręce na ścianie, pięta tylnej nogi wciśnięta w podłogę. Pierwsze trzymanie rób z prostym kolanem, a drugie z ugiętym, bo ugięte kolano rozciąga głębszą część łydki.";
  var CALF_FILMS = [film("0:46", EN, "osYF1clbyMs")];
  var RAISE = "Dolna noga jest ugięta, górna prosta w linii tułowia. Unoś górną nogę wolno do około 30–40 stopni, z palcami lekko w dół. Biodro nie ucieka w tył i nic się nie buja. Leżysz płasko z głową na ręce i kończysz na 30–40 stopniach, bo wyżej ruch przejmuje bok tułowia, a biodro ucieka w tył.";
  var RAISE_FILMS = [film("0:47", EN, "-rDiQXjeXO0")];
  var BRIDGE = "Kolana ugięte pod kątem prostym, łokieć pod barkiem. Unieś biodra do linii od barku do kolana i nie skręcaj tułowia. Wolną dłoń oprzyj na biodrze.";
  var BRIDGE_FILMS = [film("0:42", EN, "UurF0EhHFLg")];

  var WARM = [
    ["Marsz w miejscu", "30 sekund"],
    ["Półprzysiady do połowy zakresu", "10 razy"],
    ["Kot i krowa, tylko w zakresie bez bólu", "10 razy"],
    ["Małe krążenia kolanem przy ścianie, tak małe, żeby biodro nie przeskoczyło", "5 na stronę"]
  ];
  /* the fixed part: done in every full session, before the session's own block */
  var FIXED = ["r_walek", "r_klek", "r_walek_lezac", "r_uda_l", "r_uda_p", "r_lydka_l", "r_lydka_p", "r_robak", "r_hinge"];
  var DAYS = "W dowolny dzień, co 2–3 dni, także w dniu kalisteniki. Wtedy najpierw zrób trening siłowy, a rozciągaj się po nim albo później tego dnia.";
  var OFTEN = "Co najmniej 2 sesje w tygodniu. Przy 3 efekty przychodzą szybciej.";
  var OLD_PREP = [["Mata albo dywan", "żeby kolana miały miękko"], ["Marsz w miejscu", "2 minuty, jeśli zaczynasz na zimno"], ["Krążenia ramion i bioder", "po 10 w każdą stronę"]];

  window.KALISTENIKA_PLANS.push({
    id: "rozciaganie",
    cover: "s_zginacz",
    short: "Rozciąganie",
    tagline: "Trzy pełne sesje po kolei",
    color: { light: "#5546c2", dark: "#aaa0f7" },
    guided: true,
    title: "Rozciąganie",
    video: { src: "wideo/rozciaganie.mp4", poster: "wideo/rozciaganie-start.jpg", still: "wideo/rozciaganie-koniec.jpg", at: "46% 60%", tall: { src: "wideo/rozciaganie-pion.mp4", poster: "wideo/rozciaganie-start-pion.jpg", still: "wideo/rozciaganie-koniec-pion.jpg" } },
    lead: "Trzy pełne sesje robisz po kolei, w dowolny dzień. Aplikacja pokazuje tę, na którą przyszła kolej.",
    pick: "Trzy pełne sesje rozciągania robione po kolei, w dowolny dzień. Każdą pozycję zaczynasz stuknięciem, a aplikacja odlicza jej czas.",
    warn: "Mrowienie oznacza natychmiastowy stop. Ból oznacza, że odstawiasz to ćwiczenie. Ciągnięcie na 6–7 w skali do 10 jest w porządku.",
    notePh: "Np. przy jakim zakresie przeskakuje biodro, czy krzyż bolał następnego dnia",
    safety: {
      title: "Zasady twarde",
      items: [
        "Mrowienie oznacza natychmiastowy stop. To nie jest sygnał rozciągania.",
        "Ból oznacza, że odstawiasz to ćwiczenie. Ciągnięcie na 6–7 w skali do 10 jest w porządku, ból nie.",
        "Żadnych skłonów z zaokrąglonymi plecami pod obciążeniem. Skłon to zgięcie z bioder z prostymi plecami.",
        "Dead bug, psoas march i opuszczanie nogi rób tylko w zakresie bez trzasku. Trzask w serii oznacza za duży zakres, a nie kolejne powtórzenie. Nie przetrzymuj trzasku.",
        "Gdy rano krzyż daje znać, poprzednia sesja była za mocna. Następną zrób lżej.",
        "Nigdy nie rozciągaj statycznie przed treningiem walki.",
        "To nie jest opinia medyczna. Fizjoterapeuta 15 września 2026 nie widział przeciwwskazań do treningu walki i zalecił przerwać ćwiczenia, które powodują ból."
      ]
    },
    rules: [
      "Są trzy pełne sesje. Sesja A to biodro, sesja B to tułów, a sesja C to kopnięcia. Robisz je po kolei, licząc zrobione sesje, a nie dni tygodnia. Aplikacja zawsze pokazuje tę, na którą przyszła kolej. W każdej są tylne uda z gumą.",
      "Każda sesja jest pełna i trwa do 30 minut. Rób ją co drugi albo co trzeci dzień, jak Ci pasuje. Poniżej 2 sesji w tygodniu plan nie działa niezależnie od długości.",
      "Każdy dzień się nadaje, także dzień kalisteniki. W takim dniu najpierw zrób trening siłowy, a rozciągaj się po nim albo później tego dnia. Nigdy tuż przed nim, bo długie przytrzymania na pewien czas obniżają siłę.",
      "Po Treningu B, czyli po nogach, aktywne ćwiczenia sesji, takie jak wolne kopnięcia i unoszenie nogi w końcowym zakresie, będą słabsze. To normalne. Rób je czysto, a nie wysoko.",
      "Zakres do kopnięć buduje się w biodrach. Kopnięcie idzie tak wysoko, jak pozwala biodro przy spokojnym krzyżu. Pierwszy cel to wysokość żeber bez bólu pleców, a wysokość głowy przyjdzie później.",
      "Rozciągaj do wyraźnego ciągnięcia, a nie do granicy. Mrowienie pojawia się u Ciebie wtedy, gdy ciągniesz za mocno, i zawsze oznacza stop.",
      "Wymachy nóg należą do rozgrzewki przed treningiem walki. Długie przytrzymania rób po treningu albo w inne dni.",
      "Pierwszą zmianę, którą da się zmierzyć, widać zwykle po 4–8 tygodniach. Cztery tygodnie przerwy ją cofają.",
      "Potrzebujesz wałka o średnicy 10 cm, mini gumy w pętli, czarnej gumy (5/7) albo paska, kija od szczotki, kawałka ściany i krzesła albo kanapy.",
      "Pozycję na czas zaczynasz przyciskiem „Start”. Gdy czas minie, aplikacja pokazuje następną pozycję i czeka, aż znów stukniesz. Nic nie zmienia się samo, więc opis i film obejrzysz spokojnie. Przy ćwiczeniach na powtórzenia stukasz po zrobionej serii.",
      "Wolisz nie dotykać telefonu? Na ekranie rozgrzewki albo w ustawieniach wybierz „Prowadź mnie”. Pozycje zaczynają się wtedy same po odliczaniu, które trwa 10, 20 albo 30 sekund i które możesz zatrzymać przyciskiem „Poczekaj”.",
      "W pozycjach na stronę zaczynasz od lewej. Dłuższe ćwiczenia robisz najpierw w całości na jedną nogę, a potem na drugą.",
      "Co 2 tygodnie zmierz unoszenie prostej nogi na leżąco, zakres bez trzasku i to, czy krzyż bolał dzień po sesji. Zapisz to w uwagach przy ćwiczeniach.",
      "Wyniki zapisują się tylko na tym telefonie. Kopię zrobisz w historii."
    ],
    warmup: WARM,
    workouts: [
      { id: "a", name: "Sesja A", mark: "A", sub: "biodro", start: "Zacznij sesję A", done: "Sesja A zrobiona", saved: "sesję A",
        when: DAYS, freq: OFTEN, warmTime: "2,5 minuty",
        ex: FIXED.concat(["r_psoas", "r_most"]) },
      { id: "b", name: "Sesja B", mark: "B", sub: "tułów", start: "Zacznij sesję B", done: "Sesja B zrobiona", saved: "sesję B",
        when: DAYS, freq: OFTEN, warmTime: "2,5 minuty",
        ex: FIXED.concat(["r_ptak", "r_noga_l", "r_noga_p", "r_bok_l", "r_bok_p"]) },
      { id: "c", name: "Sesja C", mark: "C", sub: "kopnięcia", start: "Zacznij sesję C", done: "Sesja C zrobiona", saved: "sesję C",
        when: DAYS, freq: OFTEN, warmTime: "2,5 minuty",
        ex: ["r_klek", "r_uda_l", "r_uda_p", "r_hinge", "k_rock", "k_9090", "k_odwodzenie", "k_opuszczanie", "k_kon", "k_kopenhaga", "k_kopniecia"] },
      { id: "gora", name: "Góra", mark: "G", sub: "Dodatek na barki, klatkę i ręce", start: "Zacznij sesję górnej części ciała", done: "Góra ciała rozciągnięta", saved: "rozciąganie górnej części ciała", retired: true,
        warmTitle: "Przygotowanie", warmTime: "2 minuty", warmup: OLD_PREP,
        ex: ["s_szyja", "s_klatka", "s_bark", "s_triceps", "s_biceps", "s_przedramie"] },
      /* The four generic sessions of the first version (three held positions this programme forbids). They are retired: no longer offered, still readable in the history. */
      { id: "cale", name: "Całe ciało", mark: "P", sub: "Pełna sesja", start: "Zacznij pełną sesję", done: "Pełna sesja zrobiona", saved: "pełną sesję rozciągania", retired: true,
        warmTitle: "Przygotowanie", warmTime: "2 minuty", warmup: OLD_PREP,
        ex: ["s_szyja", "s_klatka", "s_bark", "s_triceps", "s_biceps", "s_oparcie", "s_lydka", "s_sklon", "s_przysiad", "s_zginacz", "s_przedramie", "s_kobra", "s_dziecko", "s_tyl_uda", "s_motyl", "s_przod_uda", "s_posladek", "s_skret"] },
      { id: "nogi", name: "Nogi", mark: "N", sub: "Biodra i nogi", start: "Zacznij sesję bioder i nóg", done: "Biodra i nogi rozciągnięte", saved: "rozciąganie bioder i nóg", retired: true,
        warmTitle: "Przygotowanie", warmTime: "2 minuty", warmup: OLD_PREP,
        ex: ["s_lydka", "s_sklon", "s_przysiad", "s_zginacz", "s_tyl_uda", "s_motyl", "s_przod_uda", "s_posladek", "s_skret", "s_dziecko"] },
      { id: "krotka", name: "Krótka", mark: "K", sub: "Krótka sesja", start: "Zacznij krótką sesję", done: "Krótka sesja zrobiona", saved: "krótką sesję rozciągania", retired: true,
        warmTitle: "Przygotowanie", warmTime: "1 minuta", warmup: OLD_PREP,
        ex: ["s_klatka", "s_oparcie", "s_zginacz", "s_tyl_uda", "s_posladek", "s_skret", "s_dziecko"] }
    ],
    exercises: {
      s_szyja: hold("Szyja na bok", "Szyja", "s_szyja", "Ucho w stronę barku, przeciwna ręka ciągnie w dół. Bez dociskania głowy.", { videos: [film("0:58", EN, "Hv_IT8IfkAM", "Film: na krześle, ręka trzyma siedzisko")], sides: true, per: 20 }),
      s_klatka: hold("Klatka przy futrynie", "Klatka i barki", "s_klatka", "Przedramię oprzyj o futrynę, łokieć na wysokości barku. Zrób mały krok w przód i obróć tułów od ręki.", { videos: [film("0:42", EN, "YAtrTy1C2Fs")], sides: true }),
      s_bark: hold("Bark w poprzek klatki", "Klatka i barki", "s_bark", "Prostą rękę przyciągnij drugą ręką do klatki. Bark trzymaj nisko.", { videos: [film("0:54", EN, "q1QZ3h8HVtw")], sides: true }),
      s_triceps: hold("Triceps za głową", "Ramiona", "s_triceps", "Łokieć nad głową, dłoń między łopatkami. Drugą ręką lekko dociśnij łokieć.", { videos: [film("0:40", EN, "Uvk1Y8O1_yM")], sides: true }),
      s_biceps: hold("Biceps przy ścianie", "Ramiona", "s_biceps", "Prostą rękę oprzyj dłonią o ścianę za sobą, kciuk w górę. Obróć tułów od ręki.", { videos: [film("0:33", EN, "lLExu9lFiQw")], sides: true }),
      s_oparcie: hold("Skłon z oparciem", "Plecy i barki", "s_oparcie", "Dłonie na blacie albo oparciu krzesła, cofnij biodra i opuść klatkę między ręce.", { videos: [film("0:36", EN, "jXB-gTLFDp8", "Film: z dłońmi na ścianie")], sets: 2 }),
      s_przedramie: hold("Przedramiona i nadgarstki", "Ramiona", "s_przedramie", "W klęku podpartym ustaw dłonie palcami do kolan i powoli cofnij biodra.", { videos: [film("0:33", EN, "LPw6XB61I24", "Film: kilka ustawień dłoni")], sets: 2, per: 20 }),
      s_kobra: hold("Kobra", "Brzuch i przód bioder", "s_kobra", "Leżąc przodem, wypchnij się na rękach. Biodra zostają na podłodze, barki daleko od uszu.", { videos: [film("0:12", EN, "H6qgSQgY10w")], sets: 2 }),
      s_dziecko: hold("Pozycja dziecka", "Plecy", "s_dziecko", "Usiądź na piętach, ręce wyciągnij daleko przed siebie, czoło w stronę podłogi. Oddychaj spokojnie.", { videos: [film("0:52", EN, "b28CkrCUUj8")], per: 60 }),
      s_lydka: hold("Łydka przy ścianie", "Nogi", "s_lydka", "Dłonie na ścianie, jedna noga z tyłu prosta, pięta dociśnięta do podłogi.", { videos: [film("0:46", EN, "osYF1clbyMs", "Film: z prostym i z ugiętym kolanem")], sides: true }),
      s_sklon: hold("Skłon w staniu", "Tył nóg i plecy", "s_sklon", "Stopy na szerokość bioder, kolana lekko ugięte. Opuść tułów i pozwól głowie i rękom swobodnie wisieć.", { videos: [film("0:26", EN, "0zepzp5kXBo")], per: 45 }),
      s_przysiad: hold("Głęboki przysiad", "Biodra", "s_przysiad", "Zejdź nisko, pięty zostają na podłodze. Łokciami rozepchnij kolana, plecy długie. Gdy pięty się odrywają, złap się futryny.", { videos: [film("0:55", EN, "99RvhuDJOa4")], per: 45 }),
      s_zginacz: hold("Zginacz biodra w klęku", "Biodra", "s_zginacz", "Jedno kolano na podłodze, druga stopa z przodu. Podwiń miednicę i przesuń biodra w przód.", { videos: [film("0:21", EN, "KiTGo4L4Bgg")], sides: true, sets: 4 }),
      s_tyl_uda: hold("Tył uda w siadzie", "Nogi", "s_tyl_uda", "Jedna noga prosta, druga zgięta. Pochyl się od bioder nad prostą nogę, plecy długie.", { videos: [film("1:01", EN, "_Ivm4C53zBQ")], sides: true, sets: 4 }),
      s_motyl: hold("Motyl", "Biodra", "s_motyl", "W siadzie złącz stopy i pozwól kolanom opaść na boki. Plecy proste.", { videos: [film("0:16", EN, "DqkNkG72H_k")], per: 60 }),
      s_przod_uda: hold("Przód uda leżąc bokiem", "Nogi", "s_przod_uda", "Leżąc na boku, złap górną stopę i przyciągnij piętę do pośladka. Kolano cofnij za biodro.", { videos: [film("0:28", EN, "Ql3ZxIgLl4U")], sides: true }),
      s_posladek: hold("Pośladek, czwórka leżąc", "Biodra", "s_posladek", "Leżąc na plecach, kostkę połóż na przeciwnym kolanie i przyciągnij obie nogi do klatki.", { videos: [film("0:16", EN, "Wt24Nxp3x_c"), film("1:41", EN, "eGqbnFII3J8", "Dłuższe omówienie")], sides: true, sets: 4 }),
      s_skret: hold("Skręt leżąc", "Plecy", "s_skret", "Leżąc na plecach, przenieś zgięte kolano na drugą stronę ciała. Oba barki zostają na podłodze.", { videos: [film("0:53", EN, "G28BnPX-tlA")], sides: true }),

      /* the own programme, in the order of a session */
      r_walek: pos("Wałek pod przód uda i zginacze bioder", "Biodro", "r_walek", 60, 2, { sides: true, tempo: [6, 2, 6, 0.5], videos: [film("0:24", EN, "cPpXeolFdV8", "Film: jedno udo"), film("0:50", EN, "HM8mOf8VNB8", "Postój, oba uda")],
        opt: "Nie roluj boku uda ani kolana i nie dociskaj tak, żeby wstrzymywać oddech.",
        note: "Potrzebny wałek. Leżysz przodem na łokciach, wałek pod jednym udem tuż nad kolanem. Drugą nogę zegnij i odstaw kolanem w bok na podłogę, poza wałek. Przez około 40 sekund przetaczaj się wolno w górę aż do pachwiny i z powrotem, jeden przejazd trwa 5–8 sekund. Na ostatnim dojeździe zostaw wałek pod pachwiną na około 20 sekund, zatrzymując go po 10–15 sekund na tkliwym punkcie. Im mocniej oprzesz się na odstawionym kolanie i łokciach, tym lżejszy docisk. Pierwszy film pokazuje jedno udo, tak jak tu. Na drugim oba uda leżą na wałku naraz, co jest lżejszą wersją. Biodra równo, twarzą do podłogi, bez obracania się na bok." }),
      r_klek: pos("Zginacze bioder w klęku", "Biodro", "s_zginacz", 45, 2, { sides: true, videos: [film("0:21", EN, "KiTGo4L4Bgg")],
        opt: "Bez pogłębiania łuku w lędźwiach, bo wtedy rozciągasz krzyż, a nie zginacz.",
        note: "Lewa strona oznacza lewe kolano na podłodze. Najpierw podwiń miednicę i napnij pośladek, dopiero potem przesuń biodro w przód. Jedno przytrzymanie na stronę." }),
      r_walek_lezac: pos("Zginacze bioder na wałku", "Biodro", "r_walek_lezac", 45, 2, { sides: true, videos: [film("0:50", EN, "ClhwXo4oY7Q")],
        note: "Potrzebny wałek. Leżysz na plecach z kością krzyżową na wałku. Lewa strona oznacza lewe kolano przy klatce, a prawa noga opada swobodnie, prosto przed biodrem. Rozciąga się noga, która opada. Zastygasz w pozycji i zmieniasz nogi tylko raz, w połowie. To ćwiczenie zalecił fizjoterapeuta." }),
      r_uda_l: pos("Tylne uda z gumą, lewa noga", "Skłon", "r_uda", 60, 3, { rest: 15, tempo: [2, 5, 1, 7], videos: STRAP_FILMS, opt: STRAP_OPT, note: STRAP }),
      r_uda_p: pos("Tylne uda z gumą, prawa noga", "Skłon", "r_uda", 60, 3, { rest: 15, tempo: [2, 5, 1, 7], videos: STRAP_FILMS, opt: STRAP_OPT, note: STRAP }),
      r_lydka_l: pos("Łydka przy ścianie, lewa noga z tyłu", "Skłon", "s_lydka", 30, 2, { rest: 6, videos: CALF_FILMS, note: CALF }),
      r_lydka_p: pos("Łydka przy ścianie, prawa noga z tyłu", "Skłon", "s_lydka", 30, 2, { rest: 6, videos: CALF_FILMS, note: CALF }),
      r_robak: reps("Dead bug ze zgiętym kolanem", "Biodro i skłon", "r_robak", 8, { side: "na stronę", time: 55, tempo: [3.5, 0.3, 1.5, 0.5], videos: [film("0:44", EN, "8edX8dvhpXY", "Film: same nogi, kolano zgięte")], opt: NO_SNAP,
        note: "Leżysz na plecach, oba kolana ugięte i uniesione nad biodrami, ręce w górze. Lędźwie cały czas dociśnięte do podłogi. Opuszczaj jedną nogę w całości, ze zgiętym kolanem, wolno przez 3–4 sekundy w stronę podłogi, i wróć. Nogi pracują na zmianę, aż będzie po 8 na stronę. Pięta dotyka podłogi tylko wtedy, gdy po drodze nie ma trzasku. Gdy klika krzyż albo lędźwie się odrywają, noga jest za nisko i trzeba skrócić ruch." }),
      r_hinge: reps("Zgięcie z bioder z kijem", "Skłon", "r_hinge", 8, { time: 25, tempo: [2, 0.5, 1.5, 0.5], videos: [film("0:12", PL, "OFBu0cpZdAw")],
        note: "Potrzebny kij od szczotki. Trzymaj go wzdłuż pleców tak, żeby dotykał potylicy, łopatek i kości krzyżowej. Schodź z bioder, z lekko ugiętymi kolanami, tylko dopóki kij trzyma wszystkie trzy punkty. To jedyny skłon w planie." }),

      /* strength block A */
      r_psoas: reps("Psoas march z gumą", "Biodro", "r_psoas", 10, { side: "na nogę", time: 40, tempo: [3, 0.3, 1.5, 0.5], videos: [film("0:44", EN, "Tgx_gowosZg")], opt: NO_SNAP,
        note: "Potrzebna mini guma w pętli. Z zestawu trzech zacznij od najsłabszej, 5 kg. Załóż ją na stopy i unieś kolana nad biodra. Jedną nogę prostuj wolno w dół przeciw gumie przez 3 sekundy, druga trzyma pozycję. Nogi pracują na zmianę, aż będzie po 10 na nogę. Kręgosłup zostaje w pozycji neutralnej, mała naturalna szczelina pod lędźwiami jest w porządku i nie dociskaj krzyża na siłę do podłogi. Szczelina nie może rosnąć, gdy noga idzie w dół. Sprawdzisz to dłonią pod lędźwiami." }),
      r_most: reps("Mostek biodrowy", "Biodro i skłon", "r_most", 10, { time: 35, tempo: [1.2, 3, 1.2, 0.5], videos: [film("1:03", PL, "UCzKSVPYY0Y")],
        note: "Na górze podwiń miednicę i przytrzymaj 3 sekundy. Nie wypychaj żeber. Mają pracować pośladki, a nie krzyż." }),

      /* strength block B */
      r_ptak: reps("Bird dog", "Skłon", "r_ptak", 6, { side: "na stronę", time: 60, tempo: [1.2, 5, 1.2, 0.5], videos: [film("1:07", PL, "0QuPtNr3Vvo")],
        note: "Na czworakach, plecy jak stół i nic się nie kołysze. Wyciągnij rękę i przeciwną nogę, nie wyżej niż tułów, i przytrzymaj 5 sekund. Strony pracują na zmianę, aż będzie po 6 na stronę." }),
      r_noga_l: reps("Unoszenie nogi bokiem, lewa noga", "Biodro", "r_nogabok", 12, { time: 25, tempo: [1.5, 0.3, 1.5, 0.3], videos: RAISE_FILMS, note: "Leżysz na prawym boku i unosisz lewą nogę. " + RAISE }),
      r_noga_p: reps("Unoszenie nogi bokiem, prawa noga", "Biodro", "r_nogabok", 12, { time: 25, tempo: [1.5, 0.3, 1.5, 0.3], videos: RAISE_FILMS, note: "Leżysz na lewym boku i unosisz prawą nogę. " + RAISE }),
      r_bok_p: pos("Podpór bokiem na kolanach, prawy bok", "Skłon", "r_bok", 20, 2, { rest: 10, videos: BRIDGE_FILMS, note: "Leżysz na prawym boku. " + BRIDGE }),
      r_bok_l: pos("Podpór bokiem na kolanach, lewy bok", "Skłon", "r_bok", 20, 2, { rest: 10, videos: BRIDGE_FILMS, note: "Leżysz na lewym boku. " + BRIDGE }),

      /* the block for kicks: range in the hips, strength at the end of the range, then the kick itself */
      k_rock: steps("Przywodziciele w klęku podpartym", "Kopnięcia", "k_rock", "s", 10, 0, [
        { tag: "Standard", sets: 4, lo: 30, hi: 30, side: "na zmianę", tempo: [3, 4, 3, 1], note: "Na czworakach wystaw jedną nogę prosto w bok, ze stopą na podłodze. Najpierw kilka razy wolno cofnij biodra w stronę pięt i wróć, potem zostań z tyłu do końca serii. Plecy są płaskie, a ruch kończy się tam, gdzie krzyż zaczyna się zaokrąglać. Co serię zmieniasz nogę, zaczynając od lewej, więc wychodzą 2 serie na stronę." },
        { tag: "Trudniej", what: "Żaba", fig: "k_zaba", sets: 4, lo: 30, hi: 30, videos: [["Film (0:16)", "orMZYFWo9P0"]], note: "Wersja na później. Oba kolana szeroko na boki, golenie równolegle, przedramiona na podłodze. Cofaj biodra wolno, tylko dopóki plecy zostają płaskie. Podłóż coś miękkiego pod kolana." }
      ], { videos: [["Film (0:16)", "EfoutrDC5tY"]], opt: "Ma ciągnąć po wewnętrznej stronie uda, bez bólu w pachwinie." }),
      k_9090: steps("Siad 90/90 z przejściami", "Kopnięcia", "k_9090", "p", 20, 0, [
        { tag: "Łatwiej", what: "Siad 90/90 z dłońmi na podłodze", sets: 2, lo: 8, hi: 8, tempo: [2.5, 0.5, 2.5, 0.5], note: "Usiądź z kolanami zgiętymi pod kątem prostym, jedna noga z przodu, druga z boku. Dłonie oprzyj na podłodze za sobą. Przenoś wolno oba kolana na drugą stronę i z powrotem, razem 8 przejść. Siedź wysoko i ruszaj biodrami. Gdy trzeba się pochylić albo zaokrąglić plecy, żeby kolana opadły, zakres jest za duży." },
        { tag: "Standard", sets: 2, lo: 8, hi: 8, tempo: [2.5, 0.5, 2.5, 0.5], note: "To samo bez podpierania się rękami. Tułów zostaje wysoko, a ruch robią biodra." }
      ], { time: 45, videos: [["Film (0:31)", "m51AZSXMvEA"], ["Dłuższe omówienie (0:58)", "SXjqfo1_eWQ"]] }),
      k_odwodzenie: steps("Unoszenie nogi bokiem z zatrzymaniem", "Kopnięcia", "r_nogabok", "p", 20, 0, [
        { tag: "Standard", sets: 2, lo: 8, hi: 8, tempo: [1.5, 2, 1.5, 0.3], note: "Leżysz na boku, dolna noga ugięta, górna prosta w linii tułowia. Unieś górną nogę, zatrzymaj ją na 2 sekundy i wolno opuść. W każdej serii zrób 8 powtórzeń lewą nogą, a potem 8 prawą. Biodra jedno nad drugim, palce lekko w dół, nic się nie buja." },
        { tag: "Trudniej", what: "Kolano w bok przy ścianie", fig: "k_komora", sets: 2, lo: 4, hi: 4, tempo: [1.5, 5, 1.5, 1], videos: [film("2:12", EN, "KTPula5K2-I", "Ćwiczenia przy ścianie")], note: "Wersja na później. Stań bokiem do ściany, z dłonią na ścianie. Unieś kolano w bok do wysokości biodra, tak jak przed kopnięciem, i przytrzymaj 5 sekund. W każdej serii 4 przytrzymania lewą nogą i 4 prawą. Stoisz wysoko na nodze podporowej. " + TALL }
      ], { side: "na stronę", time: 60, videos: [["Film (0:47)", "-rDiQXjeXO0"]] }),
      k_opuszczanie: steps("Opuszczanie nogi na leżąco", "Kopnięcia", "k_opuszczanie", "p", 20, 0, [
        { tag: "Łatwiej", what: "Opuszczanie zgiętej nogi na leżąco", fig: "k_opuszczanie_zgieta", sets: 2, lo: 6, hi: 6, tempo: [3, 0.3, 2, 0.5], note: "Potrzebna czarna guma (5/7), ta sama co przy tylnych udach. Może też być pasek albo ręcznik. Leżysz na plecach, jedną nogę trzymasz w górze na gumie. Drugą, z ugiętym kolanem, opuszczaj wolno w stronę podłogi i unoś z powrotem. W każdej serii 6 powtórzeń jedną nogą, potem zamień nogi. Żebra w dół, a krzyż nie zmienia położenia, gdy noga się rusza." },
        { tag: "Standard", sets: 2, lo: 6, hi: 6, tempo: [3, 0.3, 2, 0.5], note: "To samo z prostą nogą. Przejdź na tę wersję dopiero wtedy, gdy zgięta noga schodzi bez trzasku i bez ruchu w krzyżu." }
      ], { side: "na stronę", time: 60, opt: NO_SNAP, videos: [["Film: z prostą nogą (0:34)", "zvJnEuVwTG0"]] }),
      k_kon: steps("Pozycja jeźdźca", "Kopnięcia", "k_kon", "s", 15, 1, [
        { tag: "Łatwiej", what: "Płytki wykrok w bok z podporą", fig: "k_wykrok", sets: 2, lo: 30, hi: 30, side: "na zmianę", videos: [film("2:04", EN, "pC38tzqXdZk", "Wykrok w bok")], note: "Stań szeroko, z dłonią na oparciu krzesła albo futrynie. Przenieś ciężar na jedną nogę i ugnij ją płytko, druga zostaje prosta. Plecy proste, pięta ugiętej nogi na podłodze. Pierwsza seria na lewą nogę, druga na prawą." },
        { tag: "Standard", sets: 2, lo: 30, hi: 30, note: "Stań bardzo szeroko, stopy lekko na zewnątrz. Zejdź nisko, jak na konia, kolana idą nad stopy, a plecy zostają proste. Trzymaj pozycję i oddychaj spokojnie." },
        { tag: "Trudniej", what: "Przysiad kozacki", fig: "k_kozak", sets: 2, lo: 30, hi: 30, videos: [["Film (3:01)", "tpczTeSkHz0"]], note: "Wersja na później. Z szerokiego rozkroku schodź wolno na jedną nogę, druga zostaje prosta, z palcami w górę. Przechodź z nogi na nogę przez całą serię. Pięta ugiętej nogi zostaje na podłodze, plecy proste. Gdy plecy się zaokrąglają, wróć do pozycji jeźdźca." }
      ], { videos: [["Film (0:54)", "mjdMjaYXIcI"]] }),
      k_kopenhaga: steps("Deska kopenhaska na kolanie", "Kopnięcia", "k_kopenhaga", "s", 10, 0, [
        { tag: "Łatwiej", what: "Deska kopenhaska z dolną stopą na podłodze", fig: "k_kopenhaga_stopa", sets: 4, lo: 15, hi: 15, note: "Potrzebne krzesło albo kanapa. Połóż się bokiem, na przedramieniu, i oprzyj górne kolano na siedzisku. Dolna stopa stoi na podłodze i bierze część ciężaru. Unieś biodra do linii od barku do kolana. Lewa strona oznacza, że leżysz na lewym boku." },
        { tag: "Standard", sets: 4, lo: 15, hi: 15, note: "To samo, ale dolna noga wisi pod siedziskiem i nie pomaga. Biodra nie opadają i nie skręcają się. Lewa strona oznacza, że leżysz na lewym boku." }
      ], { sides: true, videos: [["Film (0:30)", "bU8aazv5voo"], ["Dłuższe omówienie różnych wersji (7:19)", "YRRnnZsRs9U"]], opt: "Ma pracować wewnętrzna strona górnego uda. Ból w pachwinie oznacza koniec serii." }),
      k_kopniecia: steps("Wolne kopnięcia przy ścianie", "Kopnięcia", "k_kopniecie", "p", 20, 0, [
        { tag: "Standard", sets: 2, lo: 5, hi: 5, tempo: [2.5, 2, 2, 0.8], note: "Stań bokiem do ściany, z dłonią na ścianie. Unieś kolano, obróć biodro i stopę podporową, a potem wolno wyprostuj nogę. Zatrzymaj ją na 2 sekundy i wróć tą samą drogą. W każdej serii 5 kopnięć lewą nogą i 5 prawą. " + TALL + " Nowy zakres sam nie przechodzi do kopnięcia, dlatego ćwiczysz też sam ruch, wolno i czysto. Niższe czyste kopnięcie daje więcej niż wyższe z wygiętym krzyżem." }
      ], { side: "na stronę", time: 70, videos: [film("0:37", EN, "SxNvrpRPgKY", "Kopnięcie z podporą przy ścianie"), ["Ogólny film o wyższych kopnięciach (8:02)", "IbVjc1Kl0lI"]] })
    },
    figures: FIG
  });
})();
