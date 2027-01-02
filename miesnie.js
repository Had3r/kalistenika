/*
  Which muscles an exercise works, for every exercise of the built-in programmes (and so for the whole library that
  own programmes, the creator and the editor draw from). Kept apart from the plan files, which this file never changes.

  KALISTENIKA_MUSCLES["<programme>.<exercise>"] = { main, also, mode, stretch, levels }
    main    - up to three regions that do most of the work (or, with mode "s", that are being stretched)
    also    - up to three regions that clearly help or hold the position
    mode    - absent: a strength or control exercise ("Pracują")
              "s": a held stretch ("Rozciąga się"), "r": rolling on a foam roller ("Rozluźniasz")
    stretch - optional, in a strength entry: regions that are lengthened while others work
    levels  - optional { <level index>: { main, also, ... } } where a level works something else

  Region keys (the rendered exercise films use the same ones):
    klatka, barki_przod, barki_bok, barki_tyl, triceps, biceps, przedramiona, grzbiet_gora, najszerszy, ledzwie,
    brzuch, skosne, posladki, zginacze_bioder, czworoglowe, dwuglowe, przywodziciele, lydki
  Four more exist only here, for the neck stretch and for „Po porodzie":
    szyja, przepona, brzuch_gleboki, dno_miednicy

  KALISTENIKA_MUSCLE_UI draws the small front-and-back body and writes the names; it works in a page and in Node
  (tools/build-pages.mjs uses svg() and text()).
*/
(function (root) {
  var NAMES = {
    klatka: "klatka piersiowa", barki_przod: "przód barków", barki_bok: "boki barków", barki_tyl: "tył barków",
    triceps: "tył ramion (triceps)", biceps: "przód ramion (biceps)", przedramiona: "przedramiona",
    grzbiet_gora: "góra pleców", najszerszy: "boki pleców", ledzwie: "dół pleców",
    brzuch: "brzuch", skosne: "boki brzucha", posladki: "pośladki", zginacze_bioder: "przód bioder",
    czworoglowe: "przód ud", dwuglowe: "tył ud", przywodziciele: "wnętrze ud", lydki: "łydki",
    szyja: "szyja", przepona: "przepona", brzuch_gleboki: "głęboki brzuch", dno_miednicy: "dno miednicy"
  };

  /* shorter names for a row of a list, where the full ones would take three lines */
  var SHORT = { klatka: "klatka", triceps: "triceps", biceps: "biceps" };

  var PUSH = { main: ["klatka", "triceps", "barki_przod"], also: ["brzuch"] };
  var ROW_SIT = { main: ["najszerszy", "grzbiet_gora"], also: ["biceps", "barki_tyl", "przedramiona"] };
  var SQUAT = { main: ["czworoglowe", "posladki"], also: ["przywodziciele", "ledzwie"] };
  var LUNGE = { main: ["czworoglowe", "posladki"], also: ["dwuglowe", "przywodziciele"] };
  var BRIDGE = { main: ["posladki", "dwuglowe"], also: ["ledzwie", "brzuch"] };
  var BIRD = { main: ["ledzwie", "posladki"], also: ["brzuch", "skosne"] };
  var SIDE = { main: ["skosne"], also: ["brzuch", "posladki", "barki_bok"] };
  var BUG = { main: ["brzuch"], also: ["skosne", "zginacze_bioder"] };
  var ABDUCT = { main: ["posladki"] };
  var S = function (main, also) { return { mode: "s", main: main, also: also || [] }; };

  var M = {
    /* ---- Kalistenika ---- */
    "sila.pompki": PUSH,
    "sila.pike": { main: ["barki_przod", "triceps"], also: ["barki_bok", "brzuch"], levels: {
      0: { main: ["brzuch", "skosne", "barki_przod"], also: ["triceps", "klatka"] },
      3: { main: ["barki_przod", "barki_bok", "triceps"], also: ["grzbiet_gora"] } } },
    "sila.wioslo": ROW_SIT,
    "sila.wioslo2": { main: ["najszerszy", "grzbiet_gora"], also: ["biceps", "barki_tyl", "ledzwie"], levels: { 0: ROW_SIT } },
    "sila.sciaganie": { main: ["najszerszy"], also: ["biceps", "grzbiet_gora", "barki_tyl"], levels: {
      3: { main: ["najszerszy", "biceps"], also: ["grzbiet_gora", "przedramiona", "brzuch"] } } },
    "sila.biceps": { main: ["biceps"], also: ["przedramiona"] },
    "sila.yw": { main: ["grzbiet_gora", "barki_tyl"], also: ["ledzwie"] },
    "sila.guma": { main: ["barki_tyl", "grzbiet_gora"] },
    "sila.triceps": { main: ["triceps", "klatka"], also: ["barki_przod", "brzuch"] },
    "sila.plank": { main: ["brzuch"], also: ["skosne", "barki_przod", "posladki"] },
    "sila.przysiady": SQUAT,
    "sila.wykroki": LUNGE,
    "sila.bridge": BRIDGE,
    "sila.bridge2": BRIDGE,
    "sila.lydki": { main: ["lydki"] },
    "sila.superman": { main: ["ledzwie", "posladki"], also: ["grzbiet_gora", "skosne"], levels: { 0: BIRD } },
    "sila.boczna": SIDE,
    "sila.brzuszki": { main: ["brzuch"] },
    "sila.rowerek": { main: ["brzuch", "skosne"], also: ["zginacze_bioder"] },
    "sila.kolana": { main: ["brzuch", "zginacze_bioder"] },
    "sila.kostki": { main: ["skosne", "brzuch"] },
    "sila.deadbug": BUG,
    "sila.bulgarski": LUNGE,
    "sila.rdl": { main: ["dwuglowe", "posladki"], also: ["ledzwie"] },

    /* ---- Po porodzie ---- */
    "porod.oddech": { main: ["przepona"], also: ["brzuch_gleboki", "dno_miednicy"] },
    "porod.dno": { main: ["dno_miednicy"], also: ["brzuch_gleboki"] },
    "porod.brzuch": { main: ["brzuch_gleboki"], also: ["dno_miednicy"] },
    "porod.miednica": { main: ["brzuch_gleboki", "brzuch"], also: ["posladki"] },
    "porod.pieta": { main: ["brzuch_gleboki"], also: ["zginacze_bioder"] },
    "porod.most": { main: ["posladki", "dwuglowe"], also: ["brzuch_gleboki"] },
    "porod.marsz": { main: ["brzuch_gleboki"], also: ["zginacze_bioder"] },
    "porod.nogabok": ABDUCT,
    "porod.ptak": { main: ["ledzwie", "posladki"], also: ["brzuch_gleboki"] },
    "porod.sciana": { main: ["klatka", "triceps"], also: ["barki_przod"] },
    "porod.krzeslo": { main: ["czworoglowe", "posladki"] },
    "porod.przysiad": { main: ["czworoglowe", "posladki"], also: ["przywodziciele"] },
    "porod.wykrok": { main: ["czworoglowe", "posladki"], also: ["dwuglowe"] },
    "porod.pompki": { main: ["klatka", "triceps", "barki_przod"], also: ["brzuch"], levels: { 0: { main: ["klatka", "triceps"], also: ["barki_przod"] } } },
    "porod.wioslo": ROW_SIT,
    "porod.robak": { main: ["brzuch_gleboki", "brzuch"], also: ["zginacze_bioder"], levels: { 0: { main: ["brzuch_gleboki"], also: ["zginacze_bioder"] } } },
    "porod.bokdeska": { main: ["skosne"], also: ["posladki", "barki_bok"] },

    /* ---- Rozciąganie: the sessions in use ---- */
    "rozciaganie.r_walek": { mode: "r", main: ["czworoglowe", "zginacze_bioder"] },
    "rozciaganie.r_klek": S(["zginacze_bioder"], ["czworoglowe"]),
    "rozciaganie.r_walek_lezac": S(["zginacze_bioder"]),
    "rozciaganie.r_uda_l": S(["dwuglowe"], ["lydki"]),
    "rozciaganie.r_uda_p": S(["dwuglowe"], ["lydki"]),
    "rozciaganie.r_lydka_l": S(["lydki"]),
    "rozciaganie.r_lydka_p": S(["lydki"]),
    "rozciaganie.r_robak": BUG,
    "rozciaganie.r_hinge": { main: ["dwuglowe", "posladki"], also: ["ledzwie"] },
    "rozciaganie.r_psoas": { main: ["zginacze_bioder"], also: ["brzuch"] },
    "rozciaganie.r_most": { main: ["posladki", "dwuglowe"], also: ["brzuch"] },
    "rozciaganie.r_ptak": { main: ["ledzwie", "posladki"], also: ["brzuch"] },
    "rozciaganie.r_noga_l": ABDUCT,
    "rozciaganie.r_noga_p": ABDUCT,
    "rozciaganie.r_bok_p": { main: ["skosne"], also: ["posladki", "barki_bok"] },
    "rozciaganie.r_bok_l": { main: ["skosne"], also: ["posladki", "barki_bok"] },
    "rozciaganie.k_rock": S(["przywodziciele"]),
    "rozciaganie.k_9090": S(["posladki"], ["przywodziciele"]),
    "rozciaganie.k_odwodzenie": { main: ["posladki"], levels: { 1: { main: ["posladki"], also: ["zginacze_bioder"] } } },
    "rozciaganie.k_opuszczanie": { main: ["brzuch", "zginacze_bioder"], stretch: ["dwuglowe"] },
    "rozciaganie.k_kon": { main: ["czworoglowe", "posladki"], stretch: ["przywodziciele"] },
    "rozciaganie.k_kopenhaga": { main: ["przywodziciele"], also: ["skosne"] },
    "rozciaganie.k_kopniecia": { main: ["zginacze_bioder", "posladki"], also: ["czworoglowe", "skosne"] },

    /* ---- Rozciąganie: positions of the retired sessions, still shown in old history and in „Góra" ---- */
    "rozciaganie.s_szyja": S(["szyja"], ["grzbiet_gora"]),
    "rozciaganie.s_klatka": S(["klatka"], ["barki_przod"]),
    "rozciaganie.s_bark": S(["barki_tyl"]),
    "rozciaganie.s_triceps": S(["triceps"], ["najszerszy"]),
    "rozciaganie.s_biceps": S(["biceps"], ["barki_przod"]),
    "rozciaganie.s_oparcie": S(["najszerszy"], ["klatka", "dwuglowe"]),
    "rozciaganie.s_przedramie": S(["przedramiona"]),
    "rozciaganie.s_kobra": S(["brzuch"], ["zginacze_bioder"]),
    "rozciaganie.s_dziecko": S(["ledzwie"], ["najszerszy"]),
    "rozciaganie.s_lydka": S(["lydki"]),
    "rozciaganie.s_sklon": S(["dwuglowe"], ["ledzwie", "lydki"]),
    "rozciaganie.s_przysiad": S(["przywodziciele"], ["lydki"]),
    "rozciaganie.s_zginacz": S(["zginacze_bioder"], ["czworoglowe"]),
    "rozciaganie.s_tyl_uda": S(["dwuglowe"], ["lydki"]),
    "rozciaganie.s_motyl": S(["przywodziciele"]),
    "rozciaganie.s_przod_uda": S(["czworoglowe"], ["zginacze_bioder"]),
    "rozciaganie.s_posladek": S(["posladki"]),
    "rozciaganie.s_skret": S(["ledzwie", "skosne"], ["posladki"])
  };

  /* the entry for one exercise at one level: { mode, main, also, stretch } or null */
  function of(key, level) {
    var e = M[String(key).split("~")[0]]; if (!e) return null;
    var l = e.levels && level != null && e.levels[level] ? e.levels[level] : e;
    return { mode: l.mode || e.mode || "", main: (l.main || []).slice(), also: (l.also || []).slice(), stretch: (l.stretch || []).slice() };
  }
  var HEAD = { "": "Pracują", s: "Rozciąga się", r: "Rozluźniasz" };
  var MORE = { "": "Pomagają", s: "Także", r: "Także" };
  function names(keys) { return keys.map(function (k) { return NAMES[k]; }).filter(Boolean); }
  /* the lines written next to the body: [[label, "name, name"], ...] */
  function lines(m) {
    if (!m) return [];
    var out = [[HEAD[m.mode], names(m.main).join(", ")]];
    if (m.also.length) out.push([MORE[m.mode], names(m.also).join(", ")]);
    if (m.stretch.length) out.push(["Rozciąga się", names(m.stretch).join(", ")]);
    return out.filter(function (l) { return l[1]; });
  }
  /* the first line only, with the short names: "Pracują: klatka, triceps, przód barków" */
  function brief(m) { return m && m.main.length ? HEAD[m.mode] + ": " + m.main.map(function (k) { return SHORT[k] || NAMES[k]; }).join(", ") : ""; }
  /* one sentence, for a picker row or a text alternative */
  function text(m) { return lines(m).map(function (l) { return l[0] + ": " + l[1]; }).join(". "); }

  /* ---- the small body: front on the left, back on the right, in the thick rounded lines of the exercise drawings ---- */
  var CF = 30, CB = 90;
  var ln = function (a, b, c, d, w) { return { t: "l", p: [a, b, c, d], w: w }; };
  var rc = function (x, y, w, h, r) { return { t: "r", p: [x, y, w, h], r: r == null ? 2 : r }; };
  var ci = function (x, y, r) { return { t: "c", p: [x, y, r] }; };
  var el2 = function (x, y, rx, ry) { return { t: "e", p: [x, y, rx, ry] }; };
  var pa = function (pts) { return { t: "p", p: pts }; };
  // every shape is given for the left half of a body centred on x = 0 and is mirrored; `one` marks a shape on the midline
  var BODY = [ci(0, 8, 6.2), Object.assign(rc(-3, 12, 6, 7, 2), { one: 1 }),
    Object.assign(pa([-13, 20, -6, 17.5, 6, 17.5, 13, 20, 11.2, 40, 12, 58, -12, 58, -11.2, 40]), { one: 1 }),
    ln(-15, 22.5, -18.6, 40, 7), ln(-18.6, 40, -20.6, 56, 5.8), ln(-6.4, 60, -7, 82, 10), ln(-7, 82, -7, 103, 7.6)];
  BODY[0].one = 1;
  var FRONT = {
    szyja: [Object.assign(rc(-2.6, 13.2, 5.2, 4.6, 1.6), { one: 1 })],
    klatka: [rc(-10.6, 21.4, 9.6, 9.6, 3)],
    barki_przod: [ci(-13.4, 22.6, 3.5)],
    barki_bok: [el2(-17.2, 24.6, 1.9, 3.7)],
    biceps: [ln(-15.6, 28.6, -17.8, 37.4, 5.2)],
    przedramiona: [ln(-19, 43, -20.3, 53.6, 4.4)],
    przepona: [Object.assign(rc(-8.6, 31.6, 17.2, 3.4, 1.7), { one: 1 })],
    brzuch: [Object.assign(rc(-4.9, 33.4, 9.8, 19.6, 3), { one: 1 })],
    skosne: [rc(-10.6, 35, 4.6, 17, 2.2)],
    brzuch_gleboki: [Object.assign(rc(-9.6, 40.4, 19.2, 11.2, 4), { one: 1 })],
    dno_miednicy: [Object.assign(rc(-4.4, 53.6, 8.8, 4, 2), { one: 1 })],
    zginacze_bioder: [ln(-8.8, 54.8, -6.8, 60.4, 4.2)],
    czworoglowe: [ln(-8.3, 66.4, -8.1, 80, 6)],
    przywodziciele: [ln(-3, 63.4, -3.6, 76, 3)]
  };
  var BACK = {
    szyja: [Object.assign(rc(-2.6, 13.2, 5.2, 4.6, 1.6), { one: 1 })],
    grzbiet_gora: [Object.assign(pa([-5.4, 18.6, 5.4, 18.6, 10.6, 22, 6.2, 33, -6.2, 33, -10.6, 22]), { one: 1 })],
    barki_tyl: [ci(-13.6, 22.6, 3.5)],
    barki_bok: [el2(-17.2, 24.6, 1.9, 3.7)],
    triceps: [ln(-15.6, 28.6, -17.8, 37.4, 5.2)],
    przedramiona: [ln(-19, 43, -20.3, 53.6, 4.4)],
    najszerszy: [pa([-10.8, 29.4, -5.6, 34.6, -5.2, 47.6, -10.2, 45.6])],
    ledzwie: [Object.assign(rc(-4.4, 39.6, 8.8, 12, 2.4), { one: 1 })],
    posladki: [rc(-10.6, 52.8, 9.8, 9, 3.6)],
    dwuglowe: [ln(-7.2, 66.4, -7.2, 80, 8)],
    lydki: [ln(-7, 86.4, -7, 98, 6.4)]
  };
  function n1(v) { return Math.round(v * 10) / 10; }
  function shape(s, cx, sign, cls) {
    var p = s.p, X = function (x) { return n1(cx + sign * x); }, c = ' class="' + cls + '"';
    if (s.t === "l") return '<line' + c + ' x1="' + X(p[0]) + '" y1="' + p[1] + '" x2="' + X(p[2]) + '" y2="' + p[3] + '" stroke-width="' + s.w + '" stroke-linecap="round" fill="none"/>';
    if (s.t === "c") return '<circle' + c + ' cx="' + X(p[0]) + '" cy="' + p[1] + '" r="' + p[2] + '"/>';
    if (s.t === "e") return '<ellipse' + c + ' cx="' + X(p[0]) + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + p[3] + '"/>';
    if (s.t === "r") return '<rect' + c + ' x="' + n1(sign > 0 ? cx + p[0] : cx - p[0] - p[2]) + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[3] + '" rx="' + s.r + '"/>';
    var d = ""; for (var i = 0; i < p.length; i += 2) d += (i ? "L" : "M") + X(p[i]) + " " + p[i + 1]; return '<path' + c + ' d="' + d + 'Z" stroke-linejoin="round"/>';
  }
  function draw(list, cx, cls) { return list.map(function (s) { return shape(s, cx, 1, cls) + (s.one ? "" : shape(s, cx, -1, cls)); }).join(""); }
  function view(regions, cx, m) {
    var out = draw(BODY, cx, "mzb"), soft = m.also.concat(m.stretch);
    // lighter regions first, so a main region drawn over a neighbour stays whole
    soft.forEach(function (k) { if (regions[k] && m.main.indexOf(k) < 0) out += draw(regions[k], cx, "mz2"); });
    m.main.forEach(function (k) { if (regions[k]) out += draw(regions[k], cx, "mz1"); });
    return out;
  }
  /* the picture as SVG markup. `alt` becomes its text alternative; without it the picture is decoration. */
  function svg(m, alt) {
    m = m || { main: [], also: [], stretch: [] };
    var a = alt ? ' role="img" aria-label="' + String(alt).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }) + '"' : ' aria-hidden="true"';
    return '<svg class="mzsvg" viewBox="0 0 120 108" xmlns="http://www.w3.org/2000/svg"' + a + '>' + view(FRONT, CF, m) + view(BACK, CB, m) + '</svg>';
  }
  /* the whole block as markup: the body, „przód / tył" under it and the names beside it */
  function html(m, opt) {
    if (!m || !m.main.length) return "";
    var ls = lines(m), t = '<div class="mz' + (opt && opt.cls ? " " + opt.cls : "") + '"><div class="mzpic">' + svg(m, text(m)) + '<div class="mzcap" aria-hidden="true"><span>przód</span><span>tył</span></div></div><div class="mztxt">';
    ls.forEach(function (l, i) { t += '<p class="' + (i ? "mzmore" : "mzmain") + '"><b>' + l[0] + '</b> ' + l[1] + '</p>'; });
    return t + '</div></div>';
  }
  /* the block as an element, for the app */
  function block(m, opt) {
    var h = html(m, opt); if (!h || typeof document === "undefined") return null;
    var t = document.createElement("template"); t.innerHTML = h; return t.content.firstChild;
  }
  /* what a whole session works: every region that is a main one in at least one exercise, strength entries only */
  function union(list) {
    var seen = {}, main = [];
    list.forEach(function (m) { if (m && !m.mode) m.main.forEach(function (k) { if (!seen[k]) { seen[k] = 1; main.push(k); } }); });
    return { mode: "", main: main, also: [], stretch: [] };
  }

  root.KALISTENIKA_MUSCLES = M;
  root.KALISTENIKA_MUSCLE_UI = { NAMES: NAMES, of: of, lines: lines, text: text, brief: brief, svg: svg, html: html, block: block, union: union, FRONT: FRONT, BACK: BACK };
  if (typeof module !== "undefined" && module.exports) module.exports = root.KALISTENIKA_MUSCLE_UI, module.exports.DATA = M;
})(typeof window !== "undefined" ? window : globalThis);
