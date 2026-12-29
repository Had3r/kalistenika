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

  Everything that comes from outside (pasted text, a backup file, storage) goes through clean():
  it copies known fields only, accepts known exercise ids only, clamps every number and cuts every
  text. Nothing from a spec is ever evaluated or used as markup.
*/
(function () {
  "use strict";
  var KEY = "kalistenika-wlasne-v1", MAX_PLANS = 12, MAX_W = 7, MAX_EX = 14, MAX_TEXT = 60000;
  var SOURCES = ["sila", "porod"];
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var plans = function () { return window.KALISTENIKA_PLANS || []; };
  var src = function (id) { return plans().filter(function (p) { return p.id === id && !p.custom; })[0]; };

  /* the library: every exercise of the source programmes under "<programme>.<exercise>" */
  function library() {
    var L = Object.create(null);
    SOURCES.forEach(function (pid) {
      var P = src(pid); if (!P) return;
      Object.keys(P.exercises).forEach(function (id) { L[pid + "." + id] = { plan: P, id: id, x: P.exercises[id] }; });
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
  function clean(raw) {
    var L = library(), errors = [], notes = [], spec = { name: "", note: "", workouts: [] };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, errors: ["Plan musi być jednym obiektem JSON z polami „name” i „workouts”."], notes: notes, spec: null };
    spec.name = text(raw.name, 40) || "Mój plan";
    spec.note = text(raw.note, 140);
    var ws = raw.workouts;
    if (!Array.isArray(ws) || !ws.length) return { ok: false, errors: ["W planie brakuje listy treningów w polu „workouts”."], notes: notes, spec: null };
    if (ws.length > MAX_W) { notes.push("Plan miał " + ws.length + " treningów. Zostało pierwszych " + MAX_W + "."); ws = ws.slice(0, MAX_W); }
    var unknown = [], fixed = 0;
    ws.forEach(function (w, wi) {
      var label = "Trening " + (wi + 1);
      if (!w || typeof w !== "object" || !Array.isArray(w.exercises)) { errors.push(label + " nie ma listy ćwiczeń w polu „exercises”."); return; }
      var out = { name: text(w.name, 30) || "Trening " + String.fromCharCode(65 + wi), note: text(w.note, 80), exercises: [] };
      var list = w.exercises;
      if (list.length > MAX_EX) { notes.push(out.name + " miał " + list.length + " ćwiczeń. Zostało pierwszych " + MAX_EX + "."); list = list.slice(0, MAX_EX); }
      var seen = {};
      list.forEach(function (e) {
        var id = e && typeof e === "object" ? e.id : e;
        if (typeof id !== "string" || !L[id]) { unknown.push(text(String(id), 40) || "puste id"); return; }
        if (seen[id]) return; seen[id] = 1;
        var x = L[id].x, o = { id: id }, secs = x.unit === "s";
        if (e && typeof e === "object") {
          var lv = int(e.level, 0, 99);
          if (lv != null) { if (lv < x.levels.length) o.level = lv; else fixed++; }
          var sets = int(e.sets, 1, 6); if (sets != null) { o.sets = sets; if (sets !== Number(e.sets)) fixed++; }
          var lo = int(e.from, secs ? 5 : 1, secs ? 300 : 100), hi = int(e.to, secs ? 5 : 1, secs ? 300 : 100);
          if (lo != null || hi != null) {
            if (lo == null) lo = hi; if (hi == null) hi = lo; if (hi < lo) { var t = lo; lo = hi; hi = t; }
            o.from = lo; o.to = hi; if (lo !== Number(e.from != null ? e.from : e.to) || hi !== Number(e.to != null ? e.to : e.from)) fixed++;
          }
          var rest = int(e.rest, 10, 300); if (rest != null) { o.rest = rest; if (rest !== Number(e.rest)) fixed++; }
        }
        out.exercises.push(o);
      });
      if (!out.exercises.length) errors.push(out.name + " nie ma żadnego ćwiczenia z listy.");
      else spec.workouts.push(out);
    });
    if (unknown.length) errors.push("Nieznane ćwiczenia: " + unknown.slice(0, 8).join(", ") + (unknown.length > 8 ? " i " + (unknown.length - 8) + " kolejnych" : "") + ". Plan może używać tylko ćwiczeń z listy w poleceniu.");
    if (fixed) notes.push("Liczby spoza rozsądnego zakresu zostały poprawione (" + fixed + ").");
    return { ok: !errors.length && spec.workouts.length > 0, errors: errors, notes: notes, spec: errors.length ? null : spec };
  }

  /* finds the JSON in a pasted answer: a fenced block, or the outermost braces */
  function parse(textIn) {
    if (typeof textIn !== "string" || !textIn.trim()) return { ok: false, errors: ["Wklej odpowiedź z planem."], notes: [], spec: null };
    if (textIn.length > MAX_TEXT) return { ok: false, errors: ["Wklejony tekst jest za długi. Wklej samą odpowiedź z planem."], notes: [], spec: null };
    var tries = [], re = /```(?:json|JSON)?\s*([\s\S]*?)```/g, m;
    while ((m = re.exec(textIn))) tries.push(m[1]);
    var a = textIn.indexOf("{"), b = textIn.lastIndexOf("}");
    if (a >= 0 && b > a) tries.push(textIn.slice(a, b + 1));
    for (var i = 0; i < tries.length; i++) {
      var obj = null;
      try { obj = JSON.parse(tries[i].replace(/[\u201c\u201d\u201e]/g, '"')); } catch (e) { continue; }
      if (obj && typeof obj === "object" && !Array.isArray(obj) && has(obj, "plan") && obj.plan && typeof obj.plan === "object" && !has(obj, "workouts")) obj = obj.plan;
      return clean(obj);
    }
    return { ok: false, errors: [a < 0 ? "W tekście nie ma planu w formacie JSON. Poproś o odpowiedź jednym blokiem JSON i wklej ją w całości." : "Nie udało się odczytać JSON. Blok jest ucięty albo ma błąd składni. Skopiuj go jeszcze raz w całości."], notes: [], spec: null };
  }

  var UPPER = ["pompki", "pike", "wioslo", "wioslo2", "sciaganie", "biceps", "yw", "guma", "triceps"], LEGS = ["przysiady", "wykroki", "bridge", "bridge2", "lydki"];

  /* the full programme object the app runs, built from a stored spec */
  function build(st) {
    var L = library(), S = src("sila");
    if (!S || !st || !st.id || !st.spec) return null;
    var c = clean(st.spec); if (!c.ok) return null;
    var spec = c.spec, EX = {}, FIG = {}, sig = {};
    var fig = function (plan, k) { if (k == null || k === "") return k; var key = plan.id + "." + k; if (plan.figures[k]) FIG[key] = plan.figures[k]; return key; };
    var workouts = spec.workouts.map(function (w, wi) {
      var letter = String.fromCharCode(65 + wi), up = 0, lg = 0, soft = 0;
      var ids = w.exercises.map(function (e) {
        var it = L[e.id], x = it.x, s = JSON.stringify([e.level, e.sets, e.from, e.to, e.rest]);
        var key = e.id; if (EX[key] && sig[key] !== s) key = e.id + "~" + letter.toLowerCase();
        if (it.plan.id !== "sila") soft++; else if (UPPER.indexOf(it.id) >= 0) up++; else if (LEGS.indexOf(it.id) >= 0) lg++;
        if (!EX[key]) {
          sig[key] = s;
          var std = e.level != null ? e.level : x.std, y = {};
          Object.keys(x).forEach(function (k) { if (k !== "levels") y[k] = x[k]; });
          y.fig = fig(it.plan, x.fig); y.std = std; if (e.rest != null) y.rest = e.rest;
          y.levels = x.levels.map(function (l, k) {
            var n = {}; Object.keys(l).forEach(function (q) { n[q] = l[q]; });
            if (l.fig != null) n.fig = fig(it.plan, l.fig);
            if (e.sets != null) n.sets = e.sets;
            if (k === std && e.from != null) { n.lo = e.from; n.hi = e.to; }
            return n;
          });
          EX[key] = y;
        }
        return key;
      });
      var like = S.workouts[up > lg ? 0 : lg > up ? 1 : 2] || {};
      var o = { id: letter.toLowerCase(), name: w.name, mark: letter, sub: w.note || "", ex: ids, start: "Zacznij trening", done: "Trening zrobiony", saved: "trening „" + w.name + "”" };
      if (soft < ids.length && like.stretch) { o.stretch = like.stretch; o.stretchTime = like.stretchTime; }
      return o;
    });
    return {
      id: st.id, custom: true, spec: spec, made: st.made, from: st.src,
      cover: EX[workouts[0].ex[0]].fig, short: spec.name, tagline: st.src === "import" ? "Własny, z czatu" : "Własny, z kreatora",
      color: { light: "#9a5300", dark: "#f0b35e" },
      title: spec.name, lead: spec.note || "Własny program złożony z ćwiczeń z biblioteki. Treningi robisz po kolei.",
      pick: spec.note || "Własny program złożony z ćwiczeń z biblioteki.",
      rules: [
        "Treningi robisz po kolei i między nimi zostawiasz co najmniej dzień przerwy.",
        "Gdy we wszystkich seriach robisz górną granicę, przełącz ćwiczenie na trudniejszy poziom.",
        "Ból w stawie albo w plecach oznacza, że trzeba przerwać ćwiczenie. Przy dolegliwościach skonsultuj plan z lekarzem albo fizjoterapeutą.",
        "Wyniki zapisują się tylko na tym urządzeniu. Kopię zrobisz w historii."
      ],
      warmup: S.warmup, workouts: workouts, exercises: EX, figures: FIG, draw: S.draw
    };
  }

  function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(function (s) { return s && typeof s.id === "string" && /^w[a-z0-9]{4,14}$/.test(s.id) && s.spec; }).slice(0, MAX_PLANS) : []; } catch (e) { return []; } }
  function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  /* saves a cleaned spec as a new programme and returns its id; with keepId a programme restored from a backup keeps its id, so its results fit */
  function add(spec, source, keepId) {
    var c = clean(spec); if (!c.ok) return null;
    var list = read(), id = keepId && /^w[a-z0-9]{4,14}$/.test(keepId) ? keepId : "w" + Date.now().toString(36);
    list = list.filter(function (s) { return s.id !== id; });
    if (list.length >= MAX_PLANS) return null;
    list.push({ id: id, src: source === "import" ? "import" : "kreator", made: Date.now(), spec: c.spec });
    return write(list) ? id : null;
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
  function lvBy(x, want) {
    for (var k = 0; k < x.levels.length; k++) { var l = x.levels[k]; if (want === "gear" ? !!l.gear : l.tag === want) return k; }
    return -1;
  }
  /* a: { goal: "sila" | "sprawnosc" | "plecy" | "porod", band, dumbbells, days: 2..4, time: 20|30|45|60, level: 0|1|2, back, knees, postpartum } */
  function wizard(a) {
    if (a.goal === "porod" || a.postpartum) return { route: "porod" };
    var S = src("sila"); if (!S) return { route: null };
    var X = S.exercises, days = Math.min(4, Math.max(2, a.days | 0)), time = [20, 30, 45, 60].indexOf(a.time) >= 0 ? a.time : 30;
    var back = !!a.back || a.goal === "plecy", knees = !!a.knees;
    var nMain = { 20: 3, 30: 4, 45: 5, 60: 6 }[time], nCore = { 20: 2, 30: 2, 45: 3, 60: 4 }[time];
    if (a.goal === "plecy") { nMain--; nCore++; }
    var push = ["pompki", "pike", "triceps"];
    var pull = a.band ? ["wioslo", "sciaganie", "wioslo2", "guma", "biceps", "yw"] : a.dumbbells ? ["wioslo2", "yw", "biceps"] : ["yw"];
    var legs = knees ? ["bridge", "przysiady", "lydki", "bridge2"] : ["przysiady", "wykroki", "bridge", "lydki", "bridge2"];
    var core = back ? ["plank", "superman", "boczna", "rowerek"] : ["plank", "rowerek", "brzuszki", "boczna", "kolana", "superman", "kostki"];
    var pick = function (id) {
      var x = X[id], o = { id: "sila." + id }, lv = x.std, k;
      if (a.level === 0 && (k = lvBy(x, "Łatwiej")) >= 0) lv = k;
      if (a.level === 2 && (k = lvBy(x, "Trudniej")) >= 0) lv = k;
      if (a.dumbbells && a.level > 0 && (k = lvBy(x, "gear")) >= 0 && (LEGS.indexOf(id) >= 0 || id === "pike" || !a.band)) lv = k;
      // pulling with dumbbells only: the band levels are of no use
      if (!a.band && a.dumbbells && (id === "wioslo2" || id === "biceps") && (k = lvBy(x, "gear")) >= 0) lv = k;
      if (back && id === "rowerek" && (k = lvBy(x, "Dla pleców")) >= 0) lv = k;
      if (back && id === "superman" && (k = lvBy(x, "Łatwiej")) >= 0) lv = k;
      if (knees && id === "przysiady" && (k = lvBy(x, "Łatwiej")) >= 0) lv = k;
      if (knees && id === "bridge" && a.level === 0) lv = lvBy(x, "Łatwiej");
      if (lv !== x.std) o.level = lv;
      var core0 = x.group === "Brzuch" || ["superman", "boczna"].indexOf(id) >= 0;
      if (!core0 && (time <= 30 || a.goal !== "sila")) o.sets = Math.min(3, x.levels[lv].sets);
      if (a.goal === "sprawnosc" && x.rest > 60) o.rest = 60;
      return o;
    };
    var kinds = days === 2 ? ["full", "full"] : days === 3 ? ["upper", "legs", "full"] : ["upper", "legs", "upper", "legs"];
    var names = { upper: "góra i brzuch", legs: "nogi i brzuch", full: "całe ciało i brzuch" };
    var at = { push: 0, pull: 0, legs: 0, core: 0 }, pools = { push: push, pull: pull, legs: legs, core: core };
    var workouts = kinds.map(function (kind, wi) {
      var order = kind === "upper" ? ["push", "pull"] : kind === "legs" ? ["legs"] : ["push", "legs", "pull"], got = [], guard = 0, i = 0;
      while (got.length < nMain && guard++ < 40) {
        var pool = order[i++ % order.length], list = pools[pool], id = list[at[pool]++ % list.length];
        if (got.indexOf(id) < 0) got.push(id); else if (list.every(function (q) { return got.indexOf(q) >= 0; }) && order.every(function (p) { return pools[p].every(function (q) { return got.indexOf(q) >= 0; }); })) break;
      }
      var cs = []; guard = 0;
      while (cs.length < Math.min(nCore, core.length) && guard++ < 20) { var c = core[at.core++ % core.length]; if (cs.indexOf(c) < 0) cs.push(c); }
      return { name: "Trening " + String.fromCharCode(65 + wi), note: names[kind], exercises: got.concat(cs).map(pick) };
    });
    var goalName = { sila: "Sylwetka i siła", sprawnosc: "Ogólna sprawność", plecy: "Zdrowe plecy" }[a.goal] || "Mój plan";
    var gear = a.band && a.dumbbells ? "Taśma i hantle" : a.band ? "Podłoga i taśma" : a.dumbbells ? "Podłoga i hantle" : "Sama podłoga, bez sprzętu";
    return {
      spec: { name: goalName + ", " + days + " dni", note: gear + ", około " + time + " minut, " + days + " razy w tygodniu.", workouts: workouts },
      consult: back || knees
    };
  }

  /* ---- the instruction for a chat assistant, with the list of allowed exercises generated from the library ---- */
  function prompt() {
    var L = library(), lines = [];
    Object.keys(L).forEach(function (id) {
      var x = L[id].x;
      lines.push(id + " | " + x.name + " | " + (x.unit === "s" ? "sekundy" : "powtórzenia") + " | poziomy: " + x.levels.map(function (l, k) { return k + " " + (l.what || l.tag) + (l.gear ? " (hantle)" : l.band || (x.band && !l.gear) ? " (taśma)" : ""); }).join("; "));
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
      "- Poziomy z dopiskiem (hantle) albo (taśma) wybieraj tylko wtedy, gdy mam ten sprzęt.",
      "- Ćwiczenia z przedrostkiem porod. są łagodne i przeznaczone na powrót do ćwiczeń po porodzie.",
      "- Nie dodawaj linków, komentarzy ani pól spoza formatu.",
      "",
      "Lista ćwiczeń (id | nazwa | jednostka | poziomy):"
    ].concat(lines).join("\n");
  }

  window.KALISTENIKA_CUSTOM = { KEY: KEY, MAX_PLANS: MAX_PLANS, library: library, clean: clean, parse: parse, build: build, read: read, add: add, rename: rename, remove: remove, wizard: wizard, prompt: prompt };
  /* the saved programmes join the registered ones */
  read().forEach(function (st) { var p = null; try { p = build(st); } catch (e) {} if (p) window.KALISTENIKA_PLANS.push(p); });
})();
