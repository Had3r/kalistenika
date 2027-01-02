/*
  The programme registry. One line per programme: the file that defines it and, optionally, the
  extra files it needs offline (photographs, sounds). The page loads the files in this order and
  the service worker caches them, so a new programme is one new file plus one line here.

  Rules: add new lines at the end, never rename a programme's id, and keep plan.js first because
  the other files reuse its drawing helpers. See "Adding a programme" in the README.
*/
(function (g) {
  g.KALISTENIKA_REGISTRY = [
    { file: "plan.js", assets: ["wideo/pompki-koniec.jpg", "wideo/pompki-koniec-pion.jpg", "zdjecia/sila-a.jpg", "zdjecia/sila-b.jpg", "zdjecia/sila-c.jpg"] },
    { file: "plan-po-porodzie.js", assets: ["wideo/porod-koniec.jpg", "wideo/porod-koniec-pion.jpg", "dzwiek/miau.mp3"] },
    { file: "plan-rozciaganie.js", assets: ["wideo/rozciaganie-koniec.jpg", "wideo/rozciaganie-koniec-pion.jpg", "zdjecia/rozciaganie-a.jpg", "zdjecia/rozciaganie-b.jpg", "zdjecia/rozciaganie-c.jpg", "zdjecia/rozciaganie-gora.jpg"] }
  ];

  /*
    Roughly how long one workout takes, in seconds, worked out from the plan itself:
    the warm-up, then for every exercise its sets (the work of a set plus the rest the app gives after it),
    then the stretching at the end when the workout has one.
    - work of a set: the plan's own time of a set when it gives one; otherwise the middle of the range,
      as seconds of a hold or as repetitions at the tempo of the level (3 s when the level has none),
      twice when the dose is counted per side;
    - rest: what the app applies after a set (the exercise's own, else 60 s, or the lead-in of a guided
      programme), plus 30 s when the user asked for longer rests;
    - an exercise marked as optional is counted apart.
    o.level(id) gives the chosen level of an exercise; without it the standard level is used.
  */
  /* A timed exercise whose dose is "per side" is run one countdown per side: left, right, left, right. The plan keeps
     its plain "sets" (rounds of both sides) and its label; the app doubles the countdowns, as with the "sides" flag. */
  g.KALISTENIKA_PER_SIDE = function (x, l) {
    return !x.sides && x.unit === "s" && /^na (stronę|nogę)$/.test((l && l.side != null ? l.side : x.side) || "");
  };
  /* The number a set starts with. One set by hand in this workout wins; otherwise the last result, but never under
     the lower bound of the level: a result saved before the plan changed must not pull today's goal down. */
  g.KALISTENIKA_PREFILL = function (unit, lo, past, kept) {
    if (typeof kept === "number" && kept > 0) return kept;
    if (typeof past !== "number") return lo;
    return Math.max(past, lo);
  };
  /* Which value of an earlier result belongs to set s. Results of a per-side timed exercise used to hold one value
     per round; such an entry gives the same number to both sides of its round. */
  g.KALISTENIKA_PAST_AT = function (v, s, sets, pairs) {
    if (!v || !v.length) return null;
    var i = pairs && v.length <= sets / 2 ? Math.floor(s / 2) : s;
    return typeof v[i] === "number" ? v[i] : v[v.length - 1];
  };
  var MIN = function (t, d) { var m = /(\d+(?:[.,]\d+)?)/.exec(t || ""); return m ? parseFloat(m[1].replace(",", ".")) * 60 : d; };
  g.KALISTENIKA_ESTIMATE = function (plan, w, o) {
    o = o || {};
    var guided = !!plan.guided, lead = plan.lead_in || 10, out = { warm: MIN(w.warmTime, 180), core: 0, optional: 0, stretch: 0 };
    (w.ex || []).forEach(function (id) {
      var x = plan.exercises[id]; if (!x) return;
      var lv = o.level ? o.level(id) : x.std, l = x.levels[lv] || x.levels[x.std] || x.levels[0];
      var mid = (l.lo + l.hi) / 2, side = !x.sides && (l.side != null ? l.side : x.side) ? 2 : 1;
      var rep = l.tempo && l.tempo.length === 4 ? l.tempo[0] + l.tempo[1] + l.tempo[2] + l.tempo[3] : 3;
      var work = x.time ? x.time : (x.unit === "s" ? mid : mid * rep) * side;
      var rest = guided ? (x.rest || lead) : (x.rest || 60) + (o.longer ? 30 : 0);
      /* a timed dose per side is held side by side, with a short pause to change sides */
      if (!x.time && g.KALISTENIKA_PER_SIDE(x, l)) work += guided ? lead : 10;
      var all = l.sets * (work + rest);
      if (/^opcjonaln/i.test(x.opt || "")) out.optional += all; else out.core += all;
    });
    if (w.stretch && w.stretch.length) out.stretch = MIN(w.stretchTime, 600);
    out.total = out.warm + out.core + out.stretch;
    return out;
  };
  /* the same as a phrase: rounded to 5 minutes, the stretching and the optional exercises named when they add time */
  g.KALISTENIKA_ESTIMATE_TEXT = function (e) {
    var r5 = function (s) { return Math.max(5, Math.round(s / 300) * 5); }, t = r5(e.total), txt = "około " + t + " minut";
    if (e.stretch) txt += " razem z rozciąganiem na końcu";
    if (e.optional && r5(e.total + e.optional) > t) txt += ", z ćwiczeniami opcjonalnymi około " + r5(e.total + e.optional);
    return txt;
  };
})(typeof self !== "undefined" ? self : this);
