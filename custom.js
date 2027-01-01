/*
  Own programmes. A custom programme is a small description ("spec") that only points at exercises
  of the built-in library and may change their numbers. The spec is what the wizard produces, what
  the import from a chat assistant accepts and what is stored; the full programme object is built
  from it on every start, so drawings, films and descriptions always come from the library.

  Spec format (the same JSON the import accepts):
    { "name": "…", "note": "…",
      "workouts": [ { "name": "…", "note": "…",
        "exercises": [ { "id": "sila.pompki", "level": 1, "sets": 3, "from": 8, "to": 12, "rest": 90 } ] } ] }
  Only "id" is required in an exercise; everything else falls back to the library.

  Optional fields written by the plan editor, all ignored by older versions of the app:
    spec.style  "pozycje" for a programme of timed positions that runs like the stretching programme
    spec.time   minutes one session was planned for (the editor compares its estimate with it)
    spec.past   keys of exercises that were removed after they got results, so old history stays readable
    workout.k   the stable id of a set ("a", "b", "c1"); results are saved under it, so sets can be reordered
    workout.gone  true for a set that was removed after it got results; it is kept only for the history
    exercise.k  the stable key of an exercise in the programme: its id, or id + "~" + the key of its set

  Everything that comes from outside (pasted text, a backup file, storage) goes through clean():
  it copies known fields only, accepts known exercise ids only, clamps every number and cuts every
  text. Nothing from a spec is ever evaluated or used as markup.
*/
(function () {
  "use strict";
  var KEY = "kalistenika-wlasne-v1", MAX_PLANS = 12, MAX_W = 7, MAX_EX = 14, MAX_TEXT = 60000;
  var SOURCES = ["sila", "porod", "rozciaganie"], CHAT = ["sila", "porod"], ORIGINS = ["kreator", "import", "kopia", "link", "edytor"];
  var WKEY = /^[a-z][a-z0-9]{0,2}$/, MAX_PAST = 60;
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var plans = function () { return window.KALISTENIKA_PLANS || []; };
  var src = function (id) { return plans().filter(function (p) { return p.id === id && !p.custom; })[0]; };

  /* the library: every exercise of the source programmes under "<programme>.<exercise>" */
  function library() {
    var L = Object.create(null);
    SOURCES.forEach(function (pid) {
      var P = src(pid); if (!P) return;
      // a programme with retired sessions gives only the exercises of the sessions still in use
      var live = null;
      if (P.workouts.some(function (w) { return w.retired; })) { live = {}; P.workouts.forEach(function (w) { if (!w.retired) w.ex.forEach(function (id) { live[id] = 1; }); }); }
      Object.keys(P.exercises).forEach(function (id) { if (!live || live[id]) L[pid + "." + id] = { plan: P, id: id, x: P.exercises[id] }; });
    });
    return L;
  }

  function text(v, max) {
    if (typeof v !== "string") return "";
    return v.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  }
  function int(v, lo, hi) {
    if (typeof v === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(v)) v = Number(v);
    if (typeof v !== "number" || !isFinite(v)) return null;
    return Math.min(hi, Math.max(lo, Math.round(v)));
  }

  /* Returns { ok, spec, errors, notes }. errors stop the plan, notes say what was corrected. Both are Polish sentences for the user. */
  /* an id written carelessly by a chat: other case, no "sila." prefix, or the Polish name instead of the id. Only an unambiguous match counts. */
  var plain = function (v) { return String(v).toLowerCase().replace(/[\s_\-–.,:;„”"']+/g, " ").trim(); };
  function resolve(id, L) {
    if (typeof id !== "string") return null;
    if (has(L, id)) return id;
    var t = id.trim(), low = t.toLowerCase(), k;
    if (has(L, low)) return low;
    for (k = 0; k < SOURCES.length; k++) if (has(L, SOURCES[k] + "." + low)) return SOURCES[k] + "." + low;
    var want = plain(t); if (!want) return null;
    // the exercise's own name first, then the names of its levels
    var by = function (names) {
      var hit = null, n = 0;
      Object.keys(L).forEach(function (key) { if (L[key].plan.id === SOURCES[0] && names(L[key].x).some(function (nm) { return nm && plain(nm) === want; })) { if (!hit) hit = key; n++; } });
      return n === 1 ? hit : null;
    };
    return by(function (x) { return [x.name]; }) || by(function (x) { return x.levels.map(function (l) { return l.what; }); });
  }
  /* when the chat wrote the name of one level („Podciąganie na drążku”), that level is the one meant */
  function levelNamed(id, x) {
    var want = plain(id), at = -1;
    if (plain(x.name) === want) return -1;
    x.levels.forEach(function (l, k) { if (at < 0 && l.what && plain(l.what) === want) at = k; });
    return at;
  }

  function clean(raw) {
    var L = library(), errors = [], notes = [], spec = { name: "", note: "", workouts: [] };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, errors: ["Plan musi być jednym obiektem JSON z polami „name” i „workouts”."], notes: notes, spec: null };
    spec.name = text(raw.name, 40) || "Mój plan";
    spec.note = text(raw.note, 140);
    if (raw.style === "pozycje") spec.style = "pozycje";
    var mins = int(raw.time, 10, 120); if (mins != null) spec.time = mins;
    var ws = raw.workouts;
    if (!Array.isArray(ws) || !ws.length) return { ok: false, errors: ["W planie brakuje listy treningów w polu „workouts”."], notes: notes, spec: null };
    // sets removed in the editor stay behind the live ones and do not count to the limit
    var gone = ws.filter(function (w) { return w && typeof w === "object" && w.gone === true; }).slice(0, MAX_W);
    ws = ws.filter(function (w) { return !(w && typeof w === "object" && w.gone === true); });
    if (!ws.length) return { ok: false, errors: ["W planie brakuje listy treningów w polu „workouts”."], notes: notes, spec: null };
    if (ws.length > MAX_W) { notes.push("Plan miał " + ws.length + " treningów. Zostało pierwszych " + MAX_W + "."); ws = ws.slice(0, MAX_W); }
    var live = ws.length; ws = ws.concat(gone);
    var unknown = [], fixed = 0, twice = 0, guessed = 0, wkeys = {};
    ws.forEach(function (w, wi) {
      var label = "Trening " + (wi + 1);
      if (!w || typeof w !== "object" || !Array.isArray(w.exercises)) { errors.push(label + " nie ma listy ćwiczeń w polu „exercises”."); return; }
      var out = { name: text(w.name, 30) || "Trening " + String.fromCharCode(65 + wi), note: text(w.note, 80), exercises: [] };
      if (typeof w.k === "string" && WKEY.test(w.k) && !wkeys[w.k]) { out.k = w.k; wkeys[w.k] = 1; }
      if (wi >= live) out.gone = true;
      var list = w.exercises;
      if (list.length > MAX_EX) { notes.push(out.name + " miał " + list.length + " ćwiczeń. Zostało pierwszych " + MAX_EX + "."); list = list.slice(0, MAX_EX); }
      var seen = {};
      list.forEach(function (e) {
        var id = e && typeof e === "object" ? e.id : e;
        var known = resolve(id, L);
        if (!known) { var shown = typeof id === "string" || typeof id === "number" ? text(String(id), 40) : ""; if (unknown.indexOf(shown || "puste id") < 0) unknown.push(shown || "puste id"); return; }
        var named = known !== id ? levelNamed(id, L[known].x) : -1;
        if (known !== id) guessed++; id = known;
        if (seen[id]) { twice++; return; } seen[id] = 1;
        var x = L[id].x, o = { id: id }, secs = x.unit === "s";
        if (e && typeof e === "object") {
          if (typeof e.k === "string" && (e.k === id || (e.k.indexOf(id + "~") === 0 && WKEY.test(e.k.slice(id.length + 1))))) o.k = e.k;
          var lv = int(e.level, 0, 99);
          if (lv != null) { if (lv < x.levels.length) o.level = lv; else fixed++; }
          else if (named >= 0) o.level = named;
          var sets = int(e.sets, 1, 6); if (sets != null) { o.sets = sets; if (sets !== Number(e.sets)) fixed++; }
          var lo = int(e.from, secs ? 5 : 1, secs ? 300 : 100), hi = int(e.to, secs ? 5 : 1, secs ? 300 : 100);
          if (lo != null || hi != null) {
            if (lo == null) lo = hi; if (hi == null) hi = lo; if (hi < lo) { var t = lo; lo = hi; hi = t; }
            o.from = lo; o.to = hi; if (lo !== Number(e.from != null ? e.from : e.to) || hi !== Number(e.to != null ? e.to : e.from)) fixed++;
          }
          var rest = int(e.rest, 10, 300); if (rest != null) { o.rest = rest; if (rest !== Number(e.rest)) fixed++; }
        }
        if (!(e && typeof e === "object") && named >= 0) o.level = named;
        out.exercises.push(o);
      });
      if (!out.exercises.length) errors.push(out.name + " nie ma żadnego ćwiczenia z listy.");
      else spec.workouts.push(out);
    });
    if (Array.isArray(raw.past)) {
      var past = [];
      raw.past.slice(0, MAX_PAST * 2).forEach(function (k) {
        if (typeof k !== "string" || past.indexOf(k) >= 0 || past.length >= MAX_PAST) return;
        var cut = k.indexOf("~"), pid = cut < 0 ? k : k.slice(0, cut);
        if (has(L, pid) && (cut < 0 || WKEY.test(k.slice(cut + 1)))) past.push(k);
      });
      if (past.length) spec.past = past;
    }
    if (unknown.length) errors.push("Nieznane ćwiczenia: " + unknown.slice(0, 8).join(", ") + (unknown.length > 8 ? " i " + (unknown.length - 8) + " kolejnych" : "") + ". Plan może używać tylko ćwiczeń z listy w poleceniu. Napisz w czacie, żeby zamienił je na ćwiczenia z listy, i wklej nową odpowiedź.");
    if (guessed) notes.push("Niektóre ćwiczenia były wpisane inaczej niż na liście i zostały do niej dopasowane (" + guessed + "). Sprawdź je poniżej.");
    if (twice) notes.push("Ćwiczenia powtórzone w tym samym treningu zostały pominięte (" + twice + ").");
    if (fixed) notes.push("Liczby spoza rozsądnego zakresu zostały poprawione (" + fixed + ").");
    var ok = !errors.length && spec.workouts.some(function (w) { return !w.gone; });
    return { ok: ok, errors: errors, notes: notes, spec: errors.length ? null : spec };
  }

  /* finds the JSON in a pasted answer: a fenced block, or the outermost braces */
  function parse(textIn) {
    if (typeof textIn !== "string" || !textIn.trim()) return { ok: false, errors: ["Wklej odpowiedź z planem."], notes: [], spec: null };
    if (textIn.length > MAX_TEXT) return { ok: false, errors: ["Wklejony tekst jest za długi. Wklej samą odpowiedź z planem."], notes: [], spec: null };
    var tries = [], re = /```[a-zA-Z]*\s*([\s\S]*?)```/g, m;
    while ((m = re.exec(textIn))) tries.push(m[1]);
    var a = textIn.indexOf("{"), b = textIn.lastIndexOf("}");
    if (a >= 0 && b > a) tries.push(textIn.slice(a, b + 1));
    var a2 = textIn.indexOf("["), b2 = textIn.lastIndexOf("]");
    if (a2 >= 0 && b2 > a2 && a2 < a) tries.push(textIn.slice(a2, b2 + 1));
    // every balanced top-level object too: a chat sometimes shows an example first and the plan after it
    var depth = 0, from = -1, str = false, esc = false, found = 0;
    for (var p = 0; p < textIn.length && found < 12; p++) {
      var ch = textIn[p];
      if (str) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') str = false; continue; }
      if (ch === '"') { if (depth) str = true; } else if (ch === "{") { if (!depth++) from = p; } else if (ch === "}" && depth && !--depth) { tries.push(textIn.slice(from, p + 1)); found++; }
    }
    var firstBad = null, read = 0;
    for (var i = 0; i < tries.length; i++) {
      var obj = null, src0 = tries[i].replace(/[\u201c\u201d\u201e]/g, '"');
      // as it is, then without the commas a chat likes to leave before a closing bracket
      try { obj = JSON.parse(src0); } catch (e) { try { obj = JSON.parse(src0.replace(/,(\s*[}\]])/g, "$1")); } catch (e2) { continue; } }
      read++;
      if (obj && typeof obj === "object" && !Array.isArray(obj) && has(obj, "plan") && obj.plan && typeof obj.plan === "object" && !has(obj, "workouts")) obj = obj.plan;
      // a bare list of workouts is a plan without a name
      if (Array.isArray(obj) && obj.length && obj.every(function (w) { return w && typeof w === "object" && Array.isArray(w.exercises); })) obj = { workouts: obj };
      var res = clean(obj);
      if (res.ok) return res;
      if (!firstBad || (!has(firstBad.obj || {}, "workouts") && obj && has(obj, "workouts"))) firstBad = { res: res, obj: obj };
    }
    if (firstBad) return firstBad.res;
    return { ok: false, errors: [a < 0 ? "W tekście nie ma planu w formacie JSON. Poproś czat o odpowiedź jednym blokiem JSON i wklej ją w całości." : "Nie udało się odczytać planu. Blok JSON jest ucięty albo ma błąd w zapisie. Skopiuj odpowiedź jeszcze raz w całości albo poproś czat, żeby wysłał plan ponownie."], notes: [], spec: null };
  }

  var UPPER = ["pompki", "pike", "wioslo", "wioslo2", "sciaganie", "biceps", "yw", "guma", "triceps"], LEGS = ["przysiady", "wykroki", "bridge", "bridge2", "lydki", "bulgarski", "rdl"];

  /* Gives every set and every exercise of a clean spec its stable key. A spec that never went through the editor has
     none: its sets are keyed by their letter and an exercise by its id, or by id + "~" + set when the same exercise has
     other numbers in a later set. That is the rule the app always used, so results saved before stay attached. */
  function keyed(spec) {
    var used = {}, sigs = {};
    spec.workouts.forEach(function (w) { if (w.k) used[w.k] = 1; });
    spec.workouts.forEach(function (w, wi) {
      if (w.k) return;
      var k = String.fromCharCode(97 + (wi % 26)), n = 0;
      while (used[k]) k = String.fromCharCode(97 + (n % 26)) + (n >= 26 ? Math.floor(n / 26) : ""), n++;
      w.k = k; used[k] = 1;
    });
    var sig = function (e) { return JSON.stringify([e.level, e.sets, e.from, e.to, e.rest]); };
    // keys given earlier come first, so a new entry never takes the key of one that may have results
    spec.workouts.forEach(function (w) {
      w.exercises.forEach(function (e) {
        if (!e.k) return;
        var s = sig(e);
        if (sigs[e.k] == null) sigs[e.k] = s; else if (sigs[e.k] !== s) delete e.k;
      });
    });
    spec.workouts.forEach(function (w) {
      w.exercises.forEach(function (e) {
        if (e.k) return;
        var s = sig(e), key = e.id, q = 2;
        if (sigs[key] != null && sigs[key] !== s) key = e.id + "~" + w.k;
        while (sigs[key] != null && sigs[key] !== s) key = e.id + "~" + w.k.charAt(0) + q++;
        e.k = key; sigs[key] = s;
      });
    });
    return spec;
  }

  var TAGLINE = { "import": "Własny, z czatu", kreator: "Własny, z kreatora", kopia: "Własna wersja", link: "Własny, z linku", edytor: "Własny, ułożony ręcznie" };
  /* The built-in programmes name bands by the colours of one particular set ("czarna guma (5/7)"). An own programme
     is what a new person gets from the first run, and their set has other colours, so there the same text names the
     resistance instead. A device with results in the built-in strength programme keeps the colours it already knows. */
  var BANDS = ["", "bardzo lekk", "lekk", "średni", "mocn", "bardzo mocn"];
  /* The strengths a person named in the settings ("Moje gumy"): { 1: "żółta", ... }, any word or a number of kilograms.
     Colours and kilograms are not comparable between makers, so a text always names the strength and adds the person's own word.
     A device that trained with the built-in strength programme before this setting existed starts with the colours those texts used. */
  var GKEY = "kalistenika-gumy-v1", OURS = ["", "żółta", "pomarańczowa", "zielona", "niebieska", "czarna"], BEFORE = Date.UTC(2027, 0, 4);
  function bandNames() {
    var m = null, h = null, out = {};
    try { m = JSON.parse(localStorage.getItem(GKEY)); } catch (e) {}
    if (!m || typeof m !== "object" || Array.isArray(m)) {
      m = {};
      try { h = JSON.parse(localStorage.getItem("kalistenika-historia-v1") || "[]"); } catch (e) {}
      if (Array.isArray(h) && h.some(function (r) { return r && r.ts < BEFORE; })) OURS.forEach(function (c, n) { if (c) m[n] = c; });
    }
    for (var n = 1; n <= 5; n++) if (typeof m[n] === "string" && m[n].trim()) out[n] = m[n].trim().slice(0, 20);
    return out;
  }
  function setBandName(n, t) {
    var m = bandNames(); m[n] = String(t || "").trim().slice(0, 20);
    try { localStorage.setItem(GKEY, JSON.stringify(m)); } catch (e) {}
  }
  function knowsColours() { return Object.keys(bandNames()).length > 0; }
  function plainBand(t, names) {
    if (typeof t !== "string" || t.indexOf("/7)") < 0) return t;
    return t.replace(/(żółt|pomarańczow|zielon|niebiesk|czarn)(a|ą|ej)(\s+gum[a-ząęy]+)?\s*\(([1-5])\/7\)/gi, function (m, c, end, noun, n) {
      var w = BANDS[+n] + end; if (/^[ŻPZNC]/.test(c)) w = w.charAt(0).toUpperCase() + w.slice(1);
      return w + (noun || "") + (names && names[n] ? " (u Ciebie " + names[n] + ")" : "");
    });
  }
  /* what the screen shows: the strength, and the person's own band in brackets when they named it */
  function bandText(t) { return typeof t === "string" && t.indexOf("/7)") > 0 ? plainBand(t, bandNames()) : t; }
  /* A level that keeps the name and the drawing of the standard one usually says only what changes ("Miększa taśma
     albo szerszy chwyt."). In the built-in programmes people meet the standard level first. An own programme can
     start on any level, so there such a note is followed by the description it builds on. */
  function fullNote(x, l, k) {
    var base = x.levels[x.std], note = l.note || "";
    if (k === x.std || !base || l.what || l.fig != null || !base.note || base.note === note) return note;
    if (!note) return base.note;
    return note + "\nOpis ruchu z wersji „" + (base.tag || "Standard") + "”, na której opiera się ta wersja. " + base.note;
  }
  /* the pace of the drawing for levels whose text names a pause that the built-in plan leaves to the default pace */
  var PACE = { "sila.yw": [[1.1, 2, 1.1, 0.4], [1.1, 4, 1.1, 0.4]] };

  /* the full programme object the app runs, built from a stored spec */
  function build(st) {
    var L = library(), S = src("sila"), R = src("rozciaganie");
    if (!S || !st || !st.id || !st.spec) return null;
    var c = clean(st.spec); if (!c.ok) return null;
    var spec = keyed(c.spec), EX = {}, FIG = {};
    var pos = spec.style === "pozycje" && !!R;
    var fig = function (plan, k) { if (k == null || k === "") return k; var key = plan.id + "." + k; if (plan.figures[k]) FIG[key] = plan.figures[k]; return key; };
    var make = function (key, e) {
      if (EX[key]) return;
      var it = L[e.id], x = it.x, std = e.level != null ? e.level : x.std, y = {};
      Object.keys(x).forEach(function (k) { if (k !== "levels") y[k] = x[k]; });
      y.fig = fig(it.plan, x.fig); y.std = std; if (e.rest != null) y.rest = e.rest;
      var plain = !knowsColours(); if (plain && y.band) y.band = plainBand(y.band);
      // in an own programme every exercise is part of the plan, so nothing is marked optional and the time shown counts it all
      if (/^opcjonaln/i.test(y.opt || "")) delete y.opt;
      y.levels = x.levels.map(function (l, k) {
        var n = {}; Object.keys(l).forEach(function (q) { n[q] = l[q]; });
        if (l.fig != null) n.fig = fig(it.plan, l.fig);
        n.note = fullNote(x, l, k);
        if (plain) { if (n.band) n.band = plainBand(n.band); n.note = plainBand(n.note); }
        if (!n.tempo && !x.tempo && PACE[e.id] && PACE[e.id][k]) n.tempo = PACE[e.id][k];
        if (e.sets != null) n.sets = e.sets;
        if (k === std && e.from != null) { n.lo = e.from; n.hi = e.to; }
        return n;
      });
      EX[key] = y;
    };
    var at = 0;
    var workouts = spec.workouts.map(function (w) {
      var letter = String.fromCharCode(65 + (w.gone ? 25 : at++)), up = 0, lg = 0, soft = 0;
      var ids = w.exercises.map(function (e) {
        var it = L[e.id];
        if (it.plan.id !== "sila") soft++; else if (UPPER.indexOf(it.id) >= 0) up++; else if (LEGS.indexOf(it.id) >= 0) lg++;
        make(e.k, e);
        return e.k;
      });
      var like = S.workouts[up > lg ? 0 : lg > up ? 1 : 2] || {};
      var o = { id: w.k, name: w.name, mark: w.gone ? "–" : letter, sub: w.note || "", ex: ids, start: pos ? "Zacznij sesję" : "Zacznij trening", done: pos ? "Sesja zrobiona" : "Trening zrobiony", saved: (pos ? "sesję „" : "trening „") + w.name + "”" };
      if (w.gone) o.retired = true;
      if (pos) { var rw = R.workouts[0] || {}; if (rw.warmTime) o.warmTime = rw.warmTime; if (rw.warmTitle) o.warmTitle = rw.warmTitle; }
      else if (soft < ids.length && like.stretch) { o.stretch = like.stretch; o.stretchTime = like.stretchTime; }
      return o;
    });
    // exercises that left the programme stay known, so the results saved with them can still be read
    (spec.past || []).forEach(function (k) { var cut = k.indexOf("~"); make(k, { id: cut < 0 ? k : k.slice(0, cut) }); });
    var first = workouts.filter(function (w) { return !w.retired; })[0];
    var lead = spec.note || (pos ? "Własny program pozycji z biblioteki. Sesje robisz po kolei." : "Własny program złożony z ćwiczeń z biblioteki. Treningi robisz po kolei.");
    var P = {
      id: st.id, custom: true, spec: spec, made: st.made, from: st.src,
      cover: EX[first.ex[0]].fig, short: spec.name, tagline: TAGLINE[st.src] || TAGLINE.kreator,
      color: { light: "#9a5300", dark: "#f0b35e" },
      title: spec.name, lead: lead, pick: spec.note || lead,
      rules: pos ? (R.rules || []).slice(0, 6) : [
        "Treningi robisz po kolei i między nimi zostawiasz co najmniej dzień przerwy.",
        "Gdy we wszystkich seriach robisz górną granicę, przełącz ćwiczenie na trudniejszy poziom.",
        "Ból w stawie albo w plecach oznacza, że trzeba przerwać ćwiczenie. Przy dolegliwościach skonsultuj plan z lekarzem albo fizjoterapeutą.",
        "Wyniki zapisują się tylko na tym urządzeniu. Kopię zrobisz w historii."
      ],
      warmup: pos ? R.warmup : S.warmup, workouts: workouts, exercises: EX, figures: FIG, draw: S.draw
    };
    if (pos) { P.guided = true; if (R.lead_in) P.lead_in = R.lead_in; if (R.safety) P.safety = R.safety; if (R.warn) P.warn = R.warn; if (R.notePh) P.notePh = R.notePh; }
    return P;
  }

  /* A built-in programme as a spec, the starting point of the user's own version of it. levelOf(id) gives the level
     the user has chosen for an exercise; a programme in stages is not a rotation of sets and gives null. */
  function fromPlan(P, levelOf) {
    if (!P || P.custom || P.mode === "stages" || SOURCES.indexOf(P.id) < 0) return null;
    var spec = { name: text((P.short || P.title) + ", moja wersja", 40), note: "", workouts: [] };
    if (P.guided) spec.style = "pozycje";
    P.workouts.forEach(function (w) {
      if (w.retired) return;
      var o = { name: text(w.name, 30), note: text(w.sub || "", 80), exercises: [] };
      if (WKEY.test(w.id)) o.k = w.id;
      w.ex.forEach(function (id) {
        var x = P.exercises[id], e = { id: P.id + "." + id }, lv = levelOf ? levelOf(id) : null;
        if (lv != null && lv !== x.std && lv >= 0 && lv < x.levels.length) e.level = lv;
        o.exercises.push(e);
      });
      spec.workouts.push(o);
    });
    var c = clean(spec);
    return c.ok ? c.spec : null;
  }

  function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(function (s) { return s && typeof s.id === "string" && /^w[a-z0-9]{4,14}$/.test(s.id) && s.spec; }).slice(0, MAX_PLANS) : []; } catch (e) { return []; } }
  function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  /* saves a cleaned spec as a new programme and returns its id; with keepId a programme restored from a backup keeps its id, so its results fit */
  function add(spec, source, keepId) {
    var c = clean(spec); if (!c.ok) return null;
    var list = read(), id = keepId && /^w[a-z0-9]{4,14}$/.test(keepId) ? keepId : "";
    // a new id never equals one in use, also when two programmes are saved in the same millisecond
    if (!id) { var stamp = Date.now(), taken = function (v) { return list.some(function (s) { return s.id === v; }); }; do { id = "w" + (stamp++).toString(36); } while (taken(id)); }
    list = list.filter(function (s) { return s.id !== id; });
    if (list.length >= MAX_PLANS) return null;
    list.push({ id: id, src: ORIGINS.indexOf(source) >= 0 ? source : "kreator", made: Date.now(), spec: c.spec });
    return write(list) ? id : null;
  }
  /* replaces the plan of a saved programme; its id, origin and results stay */
  function update(id, spec) {
    var c = clean(spec); if (!c.ok) return false;
    var list = read(), hit = false;
    list.forEach(function (s) { if (s.id === id) { s.spec = c.spec; hit = true; } });
    return hit && write(list);
  }
  function rename(id, name) { var n = text(name, 40); if (!n) return false; var list = read(); list.forEach(function (s) { if (s.id === id) s.spec.name = n; }); return write(list); }
  /* removes the programme and everything saved under its keys */
  function remove(id) {
    if (!/^w[a-z0-9]{4,14}$/.test(id)) return false;
    write(read().filter(function (s) { return s.id !== id; }));
    try { var pre = "kalistenika-" + id + "-", dead = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0) dead.push(k); } dead.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
    return true;
  }

  /* ---- the wizard: fixed rules, no network ---- */
  /* a: { goal: "sila" | "sprawnosc" | "plecy" | "porod", band, dumbbells, days: 2..4, time: 20|30|45|60, level: 0|1|2, back, knees, postpartum }
     Returns { route } or { spec, consult, hints }. Every session is fitted to the time asked with the app's own estimate. */
  function wizard(a) {
    if (a.goal === "porod" || a.postpartum) return { route: "porod" };
    var S = src("sila"); if (!S) return { route: null };
    var X = S.exercises, days = Math.min(4, Math.max(2, a.days | 0)), time = [20, 30, 45, 60].indexOf(a.time) >= 0 ? a.time : 30;
    var back = !!a.back || a.goal === "plecy", knees = !!a.knees, level = a.level === 0 ? 0 : a.level === 2 ? 2 : 1;
    var dumb = function (l) { return !!l.gear && /hantl/i.test(l.gear); };
    /* a level the person can do with what they have: no dumbbells, bar or band they did not tick */
    var usable = function (x, l) { return !(l.gear && !(dumb(l) && a.dumbbells)) && !((l.band || (x.band && !l.gear)) && !a.band); };
    var tagAt = function (x, tag) { for (var k = 0; k < x.levels.length; k++) if (x.levels[k].tag === tag) return k; return -1; };
    var level4 = function (id) {
      var x = X[id], lv = x.std, k;
      if (level === 0 && (k = tagAt(x, "Łatwiej")) >= 0) lv = k;
      if (level === 2 && (k = tagAt(x, "Trudniej")) >= 0) lv = k;
      // dumbbells go to the legs and the overhead press first; to pulling only when there is no band for it
      if (a.dumbbells && level > 0 && (LEGS.indexOf(id) >= 0 || id === "pike" || !a.band)) { for (k = 0; k < x.levels.length; k++) if (dumb(x.levels[k]) && !(usable(x, x.levels[lv]) && dumb(x.levels[lv]))) { lv = k; break; } }
      if (back && id === "rowerek" && (k = tagAt(x, "Dla pleców")) >= 0) lv = k;
      if (back && id === "superman" && (k = tagAt(x, "Łatwiej")) >= 0) lv = k;
      if (back && id === "deadbug") lv = 0;
      if (knees && id === "przysiady" && (k = tagAt(x, "Łatwiej")) >= 0) lv = k;
      if (knees && id === "bridge" && level === 0 && (k = tagAt(x, "Łatwiej")) >= 0) lv = k;
      if (!usable(x, x.levels[lv])) {
        var order = [x.std, tagAt(x, "Łatwiej")]; for (k = 0; k < x.levels.length; k++) order.push(k);
        lv = -1; for (k = 0; k < order.length; k++) if (order[k] >= 0 && usable(x, x.levels[order[k]])) { lv = order[k]; break; }
      }
      return lv;
    };
    var can = function (id) { return !!X[id] && level4(id) >= 0; };
    var push = ["pompki", "pike", "triceps"].filter(can);
    var pull = (a.band ? ["wioslo", "sciaganie", "wioslo2", "guma", "biceps", "yw"] : a.dumbbells ? ["wioslo2", "yw", "biceps"] : ["yw"]).filter(can);
    // one glute bridge a plan: the two-leg one for a start, the one-leg one otherwise
    var bridge = level === 0 ? "bridge2" : "bridge";
    var legs = (knees ? [bridge, "przysiady", "lydki", "rdl"] : level === 0 ? ["przysiady", "wykroki", bridge, "lydki"] : ["przysiady", "wykroki", bridge, "rdl", "lydki", "bulgarski"]).filter(can);
    if (back) legs = legs.filter(function (id) { return id !== "rdl" && id !== "bulgarski"; });
    var core = (back ? ["deadbug", "plank", "superman", "boczna", "rowerek"] : ["plank", "deadbug", "rowerek", "boczna", "brzuszki", "kolana", "superman", "kostki"]).filter(can);
    var isCore = function (id) { return core.indexOf(id) >= 0; };
    var E = window.KALISTENIKA_ESTIMATE;
    /* seconds one exercise takes with these sets, by the same rules the app shows to the user */
    var cost = function (id, sets) {
      var x = X[id], lv = level4(id), l = x.levels[lv], rest = a.goal === "sprawnosc" && x.rest > 60 ? 60 : x.rest;
      if (E) {
        var y = {}; Object.keys(x).forEach(function (k) { y[k] = x[k]; }); y.std = 0; y.rest = rest; delete y.opt;
        var n = {}; Object.keys(l).forEach(function (k) { n[k] = l[k]; }); n.sets = sets; y.levels = [n];
        var pc = PACE["sila." + id]; if (!n.tempo && !x.tempo && pc && pc[lv]) n.tempo = pc[lv];
        return E({ exercises: { q: y } }, { ex: ["q"] }).core;
      }
      return sets * ((x.unit === "s" ? (l.lo + l.hi) / 2 : (l.lo + l.hi) / 2 * 3) * (x.side ? 2 : 1) + (rest || 60));
    };
    var baseSets = function (id, cut) {
      var l = X[id].levels[level4(id)];
      if (isCore(id)) return l.sets;
      return cut ? 2 : time <= 30 || a.goal !== "sila" ? Math.min(3, l.sets) : l.sets;
    };
    var kinds = days === 2 ? ["full", "full"] : days === 3 ? ["upper", "legs", "full"] : ["upper", "legs", "upper", "legs"];
    var names = { upper: "góra i brzuch", legs: "nogi i brzuch", full: "całe ciało i brzuch" };
    var used = { push: 0, pull: 0, legs: 0, core: 0, full: 0 }, pools = { push: push, pull: pull, legs: legs, core: core };
    /* a pool turned by n: the next session of the week starts from another exercise, so the week covers more of the list */
    var turn = function (list, n) { return list.length ? list.slice(n % list.length).concat(list.slice(0, n % list.length)) : []; };
    var budget = time * 60 - 180, short = [];
    var workouts = kinds.map(function (kind, wi) {
      var order = kind === "upper" ? (a.goal === "plecy" ? ["pull", "push"] : ["push", "pull"]) : kind === "legs" ? ["legs"] : a.goal === "plecy" ? ["pull", "legs", "push"] : ["push", "legs", "pull"];
      // a second whole-body session starts from another part of the body, so two short sessions still cover everything in a week
      if (kind === "full") order = turn(order, used.full++);
      // candidates in the order they would be added: the pools take turns, each turned by the number of sessions that used it before
      var lists = order.map(function (pn) { return turn(pools[pn], used[pn]++); }), mains = [], guard = 0, i = 0;
      while (mains.length < 7 && guard++ < 60 && lists.some(function (l) { return l.length; })) { var l0 = lists[i++ % lists.length]; if (l0.length) mains.push(l0.shift()); }
      var cores = turn(core, used.core).slice(0, 4); used.core += 2;
      // the order of adding: two main exercises and one for the trunk always, then by turns while the time allows
      var seq = a.goal === "plecy" ? ["m", "m", "c", "c", "m", "c", "m", "c", "m", "m", "m"] : ["m", "m", "c", "m", "c", "m", "m", "c", "m", "c", "m"];
      var fit = function (cut) {
        var got = [], sum = 0, mi = 0, ci = 0, nm = 0;
        seq.forEach(function (t, k) {
          var id = t === "m" ? mains[mi++] : cores[ci++]; if (!id) return;
          var sets = baseSets(id, cut), sec = cost(id, sets);
          if (k < 3 || sum + sec <= budget * 1.06) { got.push({ id: id, sets: sets, main: t === "m" }); sum += sec; if (t === "m") nm++; }
        });
        return { got: got, sum: sum, mains: nm };
      };
      var f = fit(false); if (f.mains < 3 && mains.length >= 3) { var g = fit(true); if (g.mains > f.mains) f = g; }
      // too long even at the minimum: fewer sets; clearly too short: one more set where it fits
      guard = 0;
      while (f.sum > budget * 1.12 && guard++ < 12) { var big = null; f.got.forEach(function (q) { if (q.sets > 2 && (!big || q.sets >= big.sets)) big = q; }); if (!big) break; f.sum -= cost(big.id, big.sets) - cost(big.id, big.sets - 1); big.sets--; }
      guard = 0;
      while (f.sum < budget * 0.9 && guard++ < 24) {
        var grown = false;
        f.got.forEach(function (q) { if (grown || q.sets >= (q.main ? 4 : 3)) return; var d = cost(q.id, q.sets + 1) - cost(q.id, q.sets); if (f.sum + d <= budget * 1.06) { q.sets++; f.sum += d; grown = true; } });
        if (!grown) break;
      }
      if (f.sum < budget * 0.8) short.push(Math.max(10, Math.round((f.sum + 180) / 300) * 5));
      var list = f.got.filter(function (q) { return q.main; }).concat(f.got.filter(function (q) { return !q.main; }));
      return { name: "Trening " + String.fromCharCode(65 + wi), note: names[kind], exercises: list.map(function (q) {
        var x = X[q.id], lv = level4(q.id), o = { id: "sila." + q.id };
        if (lv !== x.std) o.level = lv;
        if (q.sets !== x.levels[lv].sets) o.sets = q.sets;
        if (a.goal === "sprawnosc" && x.rest > 60) o.rest = 60;
        return o;
      }) };
    });
    var goalName = { sila: "Sylwetka i siła", sprawnosc: "Ogólna sprawność", plecy: "Zdrowe plecy" }[a.goal] || "Mój plan";
    var gear = a.band && a.dumbbells ? "Taśma i hantle" : a.band ? "Podłoga i taśma" : a.dumbbells ? "Podłoga i hantle" : "Sama podłoga, bez sprzętu";
    var hints = [];
    if (!a.band && !a.dumbbells) hints.push("Bez taśmy i hantli plecy ćwiczy tu tylko jedno ćwiczenie w leżeniu przodem. Taśma oporowa pozwala dodać wiosłowanie i ściąganie.");
    if (short.length) hints.push("Przy tym sprzęcie i poziomie nie wszystkie treningi wypełnią " + time + " minut. Najkrótszy zajmie około " + Math.min.apply(null, short) + " minut.");
    return {
      spec: { name: goalName + ", " + days + " dni", note: gear + ", około " + time + " minut, " + days + " razy w tygodniu.", time: time, workouts: workouts },
      consult: back || knees, hints: hints
    };
  }

  /* ---- the instruction for a chat assistant, with the list of allowed exercises generated from the library ---- */
  function prompt() {
    var L = library(), lines = [];
    Object.keys(L).forEach(function (id) {
      var x = L[id].x;
      // the chat gets the strength and the gentle exercises; the positions of the stretching programme are for the editor
      if (CHAT.indexOf(L[id].plan.id) < 0) return;
      lines.push(id + " | " + x.name + " | " + (x.unit === "s" ? "sekundy" : "powtórzenia") + " | poziomy: " + x.levels.map(function (l, k) { return k + " " + (l.what || l.tag) + (l.gear ? (/hantl/i.test(l.gear) ? " (hantle)" : " (drążek)") : l.band || (x.band && !l.gear) ? " (taśma)" : ""); }).join("; "));
    });
    return [
      "Jesteś trenerem, który układa plan ćwiczeń w domu. Najpierw przeprowadź ze mną krótki wywiad, zadając po jednym pytaniu naraz: cel, doświadczenie, ile dni w tygodniu i ile minut na trening, jaki mam sprzęt (nic, taśma oporowa, hantle), dolegliwości i ograniczenia. Jeśli wspomnę o bólu, ciąży albo okresie po porodzie, przypomnij, że plan trzeba najpierw skonsultować z lekarzem albo fizjoterapeutą.",
      "",
      "Gdy będziesz wiedzieć wystarczająco dużo, odpowiedz JEDNYM blokiem JSON i niczym więcej. Format:",
      "",
      '{ "name": "nazwa planu, do 40 znaków", "note": "jedno zdanie o planie", "workouts": [ { "name": "Trening A", "note": "na przykład góra i brzuch", "exercises": [ { "id": "sila.pompki", "level": 1, "sets": 3, "from": 8, "to": 12, "rest": 90 } ] } ] }',
      "",
      "Zasady:",
      "- Używaj wyłącznie ćwiczeń z listy poniżej i wpisuj ich id dokładnie tak, jak w liście. Nie wymyślaj nowych ćwiczeń.",
      "- level to numer poziomu z listy. sets to liczba serii od 1 do 6. from i to to zakres powtórzeń albo sekund. rest to przerwa w sekundach od 10 do 300.",
      "- Najwyżej 7 treningów i najwyżej 14 ćwiczeń w treningu. Jedno ćwiczenie może wystąpić w treningu tylko raz.",
      "- Poziomy z dopiskiem (hantle), (taśma) albo (drążek) wybieraj tylko wtedy, gdy mam ten sprzęt.",
      "- Ułóż trening tak, żeby zmieścił się w czasie, który podam. Licz około 3 sekund na powtórzenie, przerwę po każdej serii i 3 minuty rozgrzewki.",
      "- Ćwiczenia z przedrostkiem porod. są łagodne i przeznaczone na powrót do ćwiczeń po porodzie.",
      "- Nie dodawaj linków, komentarzy ani pól spoza formatu.",
      "",
      "Lista ćwiczeń (id | nazwa | jednostka | poziomy):"
    ].concat(lines).join("\n");
  }

  window.KALISTENIKA_CUSTOM = { KEY: KEY, MAX_PLANS: MAX_PLANS, library: library, clean: clean, parse: parse, build: build, read: read, add: add, update: update, rename: rename, remove: remove, wizard: wizard, prompt: prompt, keyed: keyed, fromPlan: fromPlan, MAX_W: MAX_W, MAX_EX: MAX_EX, bandText: bandText, bandNames: bandNames, setBandName: setBandName };
  /* the saved programmes join the registered ones */
  read().forEach(function (st) { var p = null; try { p = build(st); } catch (e) {} if (p) window.KALISTENIKA_PLANS.push(p); });
})();
