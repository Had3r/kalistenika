/*
  Logic of the features around the workouts: the first run, the starter programmes, sharing a plan by link,
  the card of a finished session, the weekly goal and the plan editor. Nothing here touches the page: these are
  plain functions over plain data, so they run in tests without a browser. The screens live in ext-ui.js.

  Everything stays on the device. The only thing that ever leaves it is what the user sends on purpose:
  a link with a plan inside (the plan sits in the part of the address after "#", which browsers do not send
  to the server) or the picture of a finished session.
*/
(function (g) {
  "use strict";
  var C = function () { return g.KALISTENIKA_CUSTOM; };
  var KEYS = {
    START: "kalistenika-start-v1",        // true once the first-run page was passed
    GOAL: "kalistenika-cel-v1",           // { n: sessions a week, since: ts }
    HINT: "kalistenika-cel-podpowiedz-v1", // day number on which the goal hint was closed
    DRAFT: "kalistenika-szkic-v1"         // the plan editor's unsaved work
  };
  var DAY = 86400000;
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var plural = function (n, one, few, many) { return n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many; };

  /* ---------- a stranger or a returning user ---------- */
  /* A device counts as new when it holds nothing of the app except the look. Anyone with a chosen programme,
     results, an own programme or a passed first run is a returning user and never sees the first-run page. */
  function isNew(storage) {
    try {
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (k && k.indexOf("kalistenika-") === 0 && k !== "kalistenika-wyglad-v1") return false;
      }
      return true;
    } catch (e) { return false; }
  }

  /* ---------- starter programmes and the three questions ---------- */
  var STARTERS = [
    { id: "bez", name: "Start bez sprzętu", eyebrow: "Sama podłoga", text: "Trzy treningi w tygodniu po około 30 minut. Pompki, przysiady, mostki i brzuch, bez żadnego sprzętu.", cover: "sila.pompki", wiz: { goal: "sila", band: false, dumbbells: false, days: 3, time: 30, level: 0 } },
    { id: "gumy", name: "Start z gumami", eyebrow: "Taśma oporowa", text: "Trzy treningi po około 30 minut. Taśma dokłada wiosłowanie i ściąganie, czyli porządną pracę pleców.", cover: "sila.wioslo", wiz: { goal: "sila", band: true, dumbbells: false, days: 3, time: 30, level: 0 } },
    { id: "hantle", name: "Start z hantlami", eyebrow: "Para hantli", text: "Trzy treningi po około 45 minut. Hantle obciążają nogi i barki, a brzuch ćwiczysz na podłodze.", cover: "sila.przysiady", wiz: { goal: "sila", band: false, dumbbells: true, days: 3, time: 45, level: 1 } },
    { id: "rozciaganie", name: "Rozciąganie", eyebrow: "Mata i chwila spokoju", text: "Trzy sesje pozycji na biodra, tył nóg i plecy. Aplikacja odlicza każde przytrzymanie.", cover: "", plan: "rozciaganie" }
  ];
  function starter(id) {
    var s = STARTERS.filter(function (x) { return x.id === id; })[0];
    if (!s) return null;
    if (s.plan) return { plan: s.plan };
    var r = C().wizard(s.wiz); if (!r.spec) return null;
    r.spec.name = s.name;
    return { spec: r.spec, hints: r.hints || [], consult: false };
  }
  /* the answers of the first run: goal "sila" | "sprawnosc" | "plecy" | "ruch", gear, minutes; days and level are tuned on the result */
  function match(a) {
    if (a.goal === "ruch") return { plan: "rozciaganie" };
    var r = C().wizard({ goal: a.goal === "sprawnosc" || a.goal === "plecy" ? a.goal : "sila", band: !!a.band, dumbbells: !!a.dumbbells, days: a.days || 3, time: a.time || 30, level: a.level == null ? 0 : a.level });
    if (!r.spec) return { plan: null };
    return { spec: r.spec, hints: r.hints || [], consult: !!r.consult };
  }

  /* ---------- a plan in a link ---------- */
  /* The fragment is "plan=1d.<data>" or "plan=1u.<data>": format 1, deflated or plain, then base64url of a compact
     JSON. Keys and history fields never travel, the receiver gets a fresh programme. What comes back from a link is
     treated like any pasted text: size limits first, then the same clean() the import uses. */
  var PRE = { sila: "", porod: "p.", rozciaganie: "r." }, MAX_LINK = 16000, MAX_JSON = 60000;
  function pack(spec) {
    var o = { n: spec.name, w: [] };
    if (spec.note) o.o = spec.note;
    if (spec.style) o.s = 1;
    if (spec.time) o.t = spec.time;
    spec.workouts.forEach(function (w) {
      if (w.gone) return;
      var es = w.exercises.map(function (e) {
        var dot = e.id.indexOf("."), pid = e.id.slice(0, dot), a = [(PRE[pid] != null ? PRE[pid] : pid + ".") + e.id.slice(dot + 1), e.level, e.sets, e.from, e.to, e.rest].map(function (v) { return v == null ? 0 : v; });
        // levels start at 0, so a level travels as level + 1 and 0 means "the plan's own"
        if (e.level != null) a[1] = e.level + 1;
        while (a.length > 1 && a[a.length - 1] === 0) a.pop();
        return a.length === 1 ? a[0] : a;
      });
      var row = [w.name, es]; if (w.note) row.push(w.note);
      o.w.push(row);
    });
    return JSON.stringify(o);
  }
  function unpack(json) {
    var o = JSON.parse(json);
    if (!o || typeof o !== "object" || !Array.isArray(o.w)) throw new Error("shape");
    var spec = { name: o.n, note: o.o, workouts: [] };
    if (o.s === 1) spec.style = "pozycje";
    if (o.t) spec.time = o.t;
    o.w.slice(0, 20).forEach(function (row) {
      if (!Array.isArray(row) || !Array.isArray(row[1])) return;
      spec.workouts.push({ name: row[0], note: row[2], exercises: row[1].slice(0, 40).map(function (a) {
        if (typeof a === "string") a = [a];
        if (!Array.isArray(a) || typeof a[0] !== "string") return null;
        var id = a[0], e = { id: /^p\./.test(id) ? "porod." + id.slice(2) : /^r\./.test(id) ? "rozciaganie." + id.slice(2) : "sila." + id };
        if (a[1]) e.level = a[1] - 1; if (a[2]) e.sets = a[2]; if (a[3]) e.from = a[3]; if (a[4]) e.to = a[4]; if (a[5]) e.rest = a[5];
        return e;
      }) });
    });
    return spec;
  }
  var b64 = {
    enc: function (bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); },
    dec: function (str) { var s = atob(str.replace(/-/g, "+").replace(/_/g, "/")), out = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
  };
  /* runs bytes through a (de)compression stream and stops when the output grows past the limit */
  function pump(stream, bytes, limit) {
    var w = stream.writable.getWriter(); w.write(bytes).catch(function () {}); w.close().catch(function () {});
    var r = stream.readable.getReader(), parts = [], size = 0;
    var step = function () {
      return r.read().then(function (x) {
        if (x.done) { var out = new Uint8Array(size), at = 0; parts.forEach(function (p) { out.set(p, at); at += p.length; }); return out; }
        size += x.value.length; if (size > limit) { try { r.cancel(); } catch (e) {} throw new Error("too big"); }
        parts.push(x.value); return step();
      });
    };
    return step();
  }
  function encodeLink(spec) {
    var c = C().clean(spec); if (!c.ok) return Promise.resolve(null);
    var bytes = new TextEncoder().encode(pack(c.spec)), plain = "1u." + b64.enc(bytes);
    if (typeof CompressionStream === "undefined") return Promise.resolve(plain);
    return pump(new CompressionStream("deflate-raw"), bytes, MAX_JSON).then(function (z) { var d = "1d." + b64.enc(z); return d.length < plain.length ? d : plain; }, function () { return plain; });
  }
  var BAD_LINK = "Tego linku nie da się odczytać. Poproś o przesłanie go jeszcze raz w całości.";
  function decodeLink(data) {
    var fail = function (t) { return { ok: false, errors: [t || BAD_LINK], notes: [], spec: null }; };
    if (typeof data !== "string" || data.length > MAX_LINK || !/^1[ud]\.[A-Za-z0-9_-]+$/.test(data)) return Promise.resolve(fail(typeof data === "string" && /^[2-9]\d*[a-z]\./.test(data) ? "Ten link pochodzi z nowszej wersji aplikacji. Odśwież aplikację i otwórz go ponownie." : ""));
    var bytes; try { bytes = b64.dec(data.slice(3)); } catch (e) { return Promise.resolve(fail()); }
    var read = function (raw) {
      try {
        if (raw.length > MAX_JSON) return fail();
        var res = C().clean(unpack(new TextDecoder("utf-8", { fatal: true }).decode(raw)));
        return res.ok ? res : fail(res.errors[0] ? "W linku jest plan, którego ta wersja aplikacji nie umie wczytać. " + res.errors[0] : "");
      } catch (e) { return fail(); }
    };
    if (data.charAt(1) === "u") return Promise.resolve(read(bytes));
    if (typeof DecompressionStream === "undefined") return Promise.resolve(fail("Ta przeglądarka nie umie otworzyć tego linku. Otwórz go w aktualnej wersji Chrome, Safari albo Firefoksa."));
    return pump(new DecompressionStream("deflate-raw"), bytes, MAX_JSON).then(read, function () { return fail(); });
  }
  /* the plan data of an address, or null when the address carries none */
  function linkData(hash) { var m = /^#?plan=(.+)$/.exec(hash || ""); return m ? m[1] : null; }

  /* ---------- the weekly goal ---------- */
  function weekStart(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  /* the time of every saved session of every programme on the device */
  function allSessions(storage) {
    var out = [];
    try {
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (!k || !/^kalistenika-(?:[a-z0-9]+-)?historia-v1$/.test(k)) continue;
        var rows = JSON.parse(storage.getItem(k));
        if (Array.isArray(rows)) rows.forEach(function (r) { if (r && typeof r.ts === "number") out.push(r.ts); });
      }
    } catch (e) {}
    return out;
  }
  function readGoal(storage) {
    try { var v = JSON.parse(storage.getItem(KEYS.GOAL)); if (v && Number.isInteger(v.n) && v.n >= 1 && v.n <= 7) return { n: v.n, since: typeof v.since === "number" ? v.since : 0 }; } catch (e) {}
    return null;
  }
  /* week: sessions since Monday; streak: weeks in a row with the goal met, counting this week once it is met and
     never breaking on a week that is still running; left: sessions missing this week */
  function goalStats(times, goal, now) {
    var w0 = weekStart(now), per = {};
    times.forEach(function (ts) { var w = weekStart(ts); per[w] = (per[w] || 0) + 1; });
    var week = per[w0] || 0, met = week >= goal, streak = met ? 1 : 0, w = weekStart(w0 - DAY);
    while ((per[w] || 0) >= goal) { streak++; w = weekStart(w - DAY); }
    return { week: week, goal: goal, met: met, left: Math.max(0, goal - week), streak: streak, daysLeft: 7 - Math.round((new Date(now).setHours(0, 0, 0, 0) - w0) / DAY) };
  }
  /* One calm sentence, or nothing. It speaks only when the goal can still be met and the days are running out,
     and it is silent on a day when a session is already saved. */
  function goalHint(st, trainedToday) {
    if (st.met) return st.streak > 1 ? "Cel tygodnia zrobiony. To " + st.streak + ". tydzień z rzędu." : "Cel tygodnia zrobiony.";
    if (trainedToday || st.left > st.daysLeft) return "";
    if (st.left === st.daysLeft) return st.left === 1 ? "Do celu tygodnia brakuje jednego treningu, a dziś jest ostatni dzień tygodnia." : "Do celu tygodnia " + plural(st.left, "brakuje", "brakują", "brakuje") + " " + st.left + " " + plural(st.left, "treningu", "treningów", "treningów") + ". Zmieścisz je, jeśli zaczniesz dziś.";
    if (st.daysLeft <= 3 && st.week > 0) return "Do celu tygodnia " + (st.left === 1 ? "brakuje jednego treningu" : plural(st.left, "brakuje", "brakują", "brakuje") + " " + st.left + " " + plural(st.left, "treningu", "treningów", "treningów")) + ".";
    return "";
  }
  /* a calendar file with one repeating reminder per chosen day; the user's own calendar does the reminding */
  var ICS_DAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
  function ics(days, hour, minute, now) {
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var list = days.filter(function (d, i, a) { return Number.isInteger(d) && d >= 0 && d <= 6 && a.indexOf(d) === i; }).sort();
    if (!list.length) return "";
    hour = Math.min(23, Math.max(0, hour | 0)); minute = Math.min(59, Math.max(0, minute | 0));
    var start = new Date(now), first = (start.getDay() + 6) % 7, add = 0;
    while (list.indexOf((first + add) % 7) < 0) add++;
    start.setDate(start.getDate() + add);
    var stamp = start.getFullYear() + pad(start.getMonth() + 1) + pad(start.getDate()) + "T" + pad(hour) + pad(minute) + "00";
    var utc = new Date(now), ustamp = utc.getUTCFullYear() + pad(utc.getUTCMonth() + 1) + pad(utc.getUTCDate()) + "T" + pad(utc.getUTCHours()) + pad(utc.getUTCMinutes()) + pad(utc.getUTCSeconds()) + "Z";
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Forma//Trening w domu//PL", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      "UID:forma-trening-" + now + "@forma", "DTSTAMP:" + ustamp, "DTSTART:" + stamp, "DURATION:PT45M",
      "RRULE:FREQ=WEEKLY;BYDAY=" + list.map(function (d) { return ICS_DAYS[d]; }).join(","),
      "SUMMARY:Trening w Formie", "DESCRIPTION:Czas na trening. Otwórz aplikację Forma.",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Czas na trening", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n") + "\r\n";
  }

  /* ---------- the card of a finished session ---------- */
  /* what the picture says: a head line, the big name, four tiles at most and a foot line */
  function cardData(o) {
    var tiles = [[String(Math.max(1, o.mins | 0)), "min"], [String(o.sets | 0), plural(o.sets | 0, "seria", "serie", "serii")]];
    if (o.records > 0) tiles.push([String(o.records), plural(o.records, "rekord", "rekordy", "rekordów")]);
    if (o.streak > 1) tiles.push([String(o.streak), plural(o.streak, "tydzień z rzędu", "tygodnie z rzędu", "tygodni z rzędu")]);
    var d = new Date(o.date), date = d.getDate() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
    return { eyebrow: String(o.title || "").slice(0, 40), name: String(o.session || "Trening").slice(0, 30), done: "zrobione", tiles: tiles.slice(0, 4), foot: date, brand: "FORMA", file: "forma-" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + ".png", text: (o.session || "Trening") + " zrobiony: " + Math.max(1, o.mins | 0) + " min, " + (o.sets | 0) + " " + plural(o.sets | 0, "seria", "serie", "serii") + "." };
  }

  /* ---------- the plan editor ---------- */
  var GROUPS = [["push", "Klatka i barki"], ["pull", "Plecy i ręce"], ["legs", "Nogi i pośladki"], ["core", "Brzuch i tułów"], ["stretch", "Rozciąganie"]];
  var GEARS = [["none", "Bez sprzętu"], ["band", "Guma"], ["dumb", "Hantle"], ["other", "Inny sprzęt"]];
  var BY = {
    push: ["sila.pompki", "sila.pike", "sila.triceps", "porod.sciana", "porod.pompki"],
    pull: ["sila.wioslo", "sila.wioslo2", "sila.sciaganie", "sila.biceps", "sila.yw", "sila.guma", "porod.wioslo"],
    legs: ["sila.przysiady", "sila.wykroki", "sila.bridge", "sila.bridge2", "sila.lydki", "sila.bulgarski", "sila.rdl", "porod.most", "porod.nogabok", "porod.krzeslo", "porod.przysiad", "porod.wykrok"]
  };
  function groupOf(id) {
    if (id.indexOf("rozciaganie.") === 0) return "stretch";
    for (var k in BY) if (BY[k].indexOf(id) >= 0) return k;
    return "core";
  }
  /* what a level needs: "none", "band", "dumb" or "other" (a bar, a roller, a stick), with the plan's own words for it */
  function gearOf(x, lv) {
    var l = x.levels[lv == null ? x.std : lv] || x.levels[x.std] || x.levels[0];
    if (l.gear) return /hantl/i.test(l.gear) ? "dumb" : /gum|taśm/i.test(l.gear) ? "band" : "other";
    if (l.band || x.band) return "band";
    if (/wałek|wałk|kij/i.test(x.name + " " + (l.what || ""))) return "other";
    return "none";
  }
  function gearText(x, lv) {
    var l = x.levels[lv == null ? x.std : lv] || x.levels[x.std] || x.levels[0], kind = gearOf(x, lv);
    if (l.gear) return l.gear.charAt(0).toUpperCase() + l.gear.slice(1);
    return kind === "band" ? "Guma oporowa" : kind === "other" ? (/wałek|wałk/i.test(x.name) ? "Wałek" : /kij/i.test(x.name) ? "Kij" : "Sprzęt") : "Bez sprzętu";
  }
  var live = function (spec) { return spec.workouts.filter(function (w) { return !w.gone; }); };
  var lib = function () { return C().library(); };
  /* a fresh key for a new set: the first free letter, then a letter with a digit */
  function freeKey(spec) {
    var used = {}; spec.workouts.forEach(function (w) { if (w.k) used[w.k] = 1; });
    for (var n = 0; n < 26 * 9; n++) { var k = String.fromCharCode(97 + (n % 26)) + (n >= 26 ? Math.floor(n / 26) : ""); if (!used[k]) return k; }
    return null;
  }
  var setName = function (spec, pos) { return (spec.style === "pozycje" ? "Sesja " : "Trening ") + String.fromCharCode(65 + pos); };
  /* the numbers an entry runs with: its own where set, the library's otherwise */
  function effective(e) {
    var x = lib()[e.id].x, lv = e.level != null && e.level < x.levels.length ? e.level : x.std, l = x.levels[lv];
    return { level: lv, sets: e.sets != null ? e.sets : l.sets, from: e.from != null ? e.from : l.lo, to: e.to != null ? e.to : (l.hi != null ? l.hi : l.lo), rest: e.rest != null ? e.rest : (x.rest || 60), unit: x.unit === "s" ? "s" : "p", sides: !!x.sides, name: l.what || x.name, tag: l.tag || "", side: l.side != null ? l.side : (x.side || "") };
  }
  /* an editor works on a spec whose sets and exercises all carry their keys */
  function open(spec) { var c = C().clean(spec); return c.ok ? C().keyed(c.spec) : null; }
  /* a spec for a programme started from nothing */
  function blank(style) {
    var spec = { name: "Mój plan", note: "", workouts: [{ name: style === "pozycje" ? "Sesja A" : "Trening A", note: "", k: "a", exercises: [] }] };
    if (style === "pozycje") spec.style = "pozycje";
    return spec;
  }
  /* every operation returns a new spec, or the same object when it cannot be done; used: { sets: {key:1}, ex: {key:1} } with results */
  var OPS = {
    rename: function (spec, name) { var s = clone(spec); s.name = String(name).replace(/[<>]/g, " ").slice(0, 40); return s; },
    addSet: function (spec) {
      if (live(spec).length >= C().MAX_W) return spec;
      var s = clone(spec), k = freeKey(s), at = live(s).length;
      s.workouts.splice(at, 0, { name: setName(s, at), note: "", k: k, exercises: [] });
      return s;
    },
    dupSet: function (spec, wi) {
      if (live(spec).length >= C().MAX_W) return spec;
      var s = clone(spec), from = live(s)[wi], k = freeKey(s), at = live(s).length;
      var copy = { name: setName(s, at), note: from.note, k: k, exercises: from.exercises.map(function (e) { var n = clone(e); delete n.k; return n; }) };
      s.workouts.splice(at, 0, copy);
      return C().keyed(s);
    },
    renameSet: function (spec, wi, name) { var s = clone(spec); live(s)[wi].name = String(name).replace(/[<>]/g, " ").slice(0, 30); return s; },
    noteSet: function (spec, wi, note) { var s = clone(spec); live(s)[wi].note = String(note).replace(/[<>]/g, " ").slice(0, 80); return s; },
    moveSet: function (spec, wi, dir) {
      var n = live(spec).length, to = wi + dir; if (to < 0 || to >= n) return spec;
      var s = clone(spec), w = s.workouts.splice(wi, 1)[0]; s.workouts.splice(to, 0, w); return s;
    },
    removeSet: function (spec, wi, used) {
      if (live(spec).length <= 1) return spec;
      var s = clone(spec), w = s.workouts.splice(wi, 1)[0];
      // a set with saved results is kept behind the others, so its history stays readable
      if (used && used.sets && used.sets[w.k]) { w.gone = true; s.workouts.push(w); }
      else keepPast(s, w.exercises, used);
      return s;
    },
    addEx: function (spec, wi, id) {
      var w = live(spec)[wi]; if (!lib()[id] || w.exercises.length >= C().MAX_EX || w.exercises.some(function (e) { return e.id === id; })) return spec;
      var s = clone(spec); live(s)[wi].exercises.push({ id: id }); return C().keyed(s);
    },
    removeEx: function (spec, wi, ei, used) {
      var s = clone(spec), e = live(s)[wi].exercises.splice(ei, 1)[0];
      keepPast(s, [e], used); return s;
    },
    moveEx: function (spec, wi, ei, dir) {
      var n = live(spec)[wi].exercises.length, to = ei + dir; if (to < 0 || to >= n) return spec;
      var s = clone(spec), list = live(s)[wi].exercises, e = list.splice(ei, 1)[0]; list.splice(to, 0, e); return s;
    },
    swapEx: function (spec, wi, ei, id, used) {
      var w = live(spec)[wi]; if (!lib()[id] || w.exercises.some(function (e, k) { return e.id === id && k !== ei; })) return spec;
      if (w.exercises[ei].id === id) return spec;
      var s = clone(spec), list = live(s)[wi].exercises, old = list[ei], n = { id: id };
      // the number of sets and the rest carry over; the repetitions belong to the exercise and start from its own
      if (old.sets != null) n.sets = old.sets; if (old.rest != null) n.rest = old.rest;
      list[ei] = n; keepPast(s, [old], used); return C().keyed(s);
    },
    /* change: { level, sets, from, to, rest }, any subset */
    setEx: function (spec, wi, ei, change) {
      var s = clone(spec), w = live(s)[wi], e = w.exercises[ei], x = lib()[e.id].x, secs = x.unit === "s";
      var cl = function (v, lo, hi) { return Math.min(hi, Math.max(lo, Math.round(v))); };
      if (change.level != null && change.level >= 0 && change.level < x.levels.length && change.level !== effective(e).level) { e.level = change.level; delete e.from; delete e.to; if (e.level === x.std) delete e.level; }
      var now = effective(e);
      if (change.sets != null) e.sets = cl(change.sets, x.sides ? 2 : 1, 6);
      if (change.from != null || change.to != null) {
        var lo = change.from != null ? cl(change.from, secs ? 5 : 1, secs ? 300 : 100) : now.from, hi = change.to != null ? cl(change.to, secs ? 5 : 1, secs ? 300 : 100) : now.to;
        if (change.from != null && hi < lo) hi = lo; if (change.to != null && lo > hi) lo = hi;
        e.from = lo; e.to = hi;
      }
      if (change.rest != null) e.rest = cl(change.rest, 10, 300);
      // other sets that shared this entry's key keep their numbers and their results; this one goes its own way
      var shared = s.workouts.some(function (o) { return o !== w && o.exercises.some(function (q) { return q.k === e.k; }); });
      if (shared && JSON.stringify(live(spec)[wi].exercises[ei]) !== JSON.stringify(e)) e.k = e.id + "~" + w.k;
      return C().keyed(s);
    }
  };
  function keepPast(spec, entries, used) {
    if (!used || !used.ex) return;
    entries.forEach(function (e) {
      if (!e.k || !used.ex[e.k]) return;
      var still = spec.workouts.some(function (w) { return w.exercises.some(function (q) { return q.k === e.k; }); });
      if (!still) { spec.past = spec.past || []; if (spec.past.indexOf(e.k) < 0) spec.past.push(e.k); }
    });
  }
  /* which sets and exercises of a programme already have saved results */
  function usage(rows) {
    var u = { sets: {}, ex: {} };
    (Array.isArray(rows) ? rows : []).forEach(function (r) { if (!r || typeof r !== "object") return; if (typeof r.t === "string") u.sets[r.t] = 1; if (r.reps && typeof r.reps === "object") Object.keys(r.reps).forEach(function (k) { u.ex[k] = 1; }); });
    return u;
  }
  /* what stops a save: these are facts about a plan that cannot run, not opinions about its balance */
  function problems(spec) {
    var out = [];
    if (!String(spec.name || "").replace(/[<>\s]/g, "")) out.push("Program nie ma nazwy. Wpisz ją u góry.");
    live(spec).forEach(function (w) { if (!w.exercises.length) out.push("„" + w.name + "” nie ma jeszcze żadnego ćwiczenia. Dodaj ćwiczenie albo usuń ten zestaw."); });
    return out;
  }
  /* minutes of every live set, from the programme built out of the spec, by the app's own estimate */
  function minutes(spec) {
    var full = clone(spec); full.workouts = full.workouts.filter(function (w) { return !w.gone && w.exercises.length; });
    var P = null; try { if (full.workouts.length) P = C().build({ id: "wpreview0", src: "edytor", made: 0, spec: full }); } catch (e) {}
    var built = P ? P.workouts.filter(function (o) { return !o.retired; }) : [], at = 0;
    return live(spec).map(function (w) {
      // a set without exercises is not in the built programme, so the built sets are walked in step
      if (!P || !w.exercises.length) return 0;
      var bw = built[at++];
      if (!bw || !g.KALISTENIKA_ESTIMATE) return 0;
      var e = g.KALISTENIKA_ESTIMATE(P, bw, {});
      return Math.max(1, Math.round((e.warm + e.core) / 60));
    });
  }
  /* Gentle remarks, never a stop. A strength plan is looked at as a whole week: something to push, something to
     pull, legs and trunk. Every set is compared with the time the plan was made for. */
  function hints(spec, mins) {
    var out = [], sets = live(spec), cnt = { push: 0, pull: 0, legs: 0, core: 0, stretch: 0 };
    sets.forEach(function (w) { w.exercises.forEach(function (e) { cnt[groupOf(e.id)]++; }); });
    var strength = cnt.push + cnt.pull + cnt.legs;
    if (spec.style !== "pozycje" && strength >= 2) {
      if (cnt.push && !cnt.pull) out.push("W planie jest pchanie, a nie ma żadnego ciągnięcia. Dla barków i postawy dodaj wiosłowanie albo ściąganie, na przykład z gumą.");
      if (cnt.pull && !cnt.push) out.push("W planie jest ciągnięcie, a nie ma żadnego pchania. Pompki w dowolnej wersji uzupełnią górę ciała.");
      if (!cnt.legs) out.push("W planie nie ma ćwiczeń na nogi. Przysiady, wykroki albo mostek zajmą kilka minut.");
      if (!cnt.core) out.push("W planie nie ma ćwiczeń na brzuch i tułów. Plank albo dead bug wystarczą na początek.");
    }
    var target = spec.time || 0;
    (mins || []).forEach(function (m, i) {
      if (!m) return;
      if (target && m > target * 1.25 + 2) out.push("„" + sets[i].name + "” zajmie około " + m + " minut, a plan był układany na " + target + ". Możesz zmniejszyć liczbę serii albo przenieść ćwiczenie do innego zestawu.");
      else if (!target && m > 75) out.push("„" + sets[i].name + "” zajmie około " + m + " minut. Długi trening trudniej utrzymać co tydzień.");
      else if (m < 8 && sets[i].exercises.length) out.push("„" + sets[i].name + "” zajmie tylko około " + m + " minut.");
    });
    return out;
  }
  /* the picker's list: every library exercise with its group and gear, filtered by words, group and gear */
  function pick(filter) {
    var L = lib(), q = String((filter && filter.q) || "").toLowerCase().trim(), out = [];
    Object.keys(L).forEach(function (id) {
      var x = L[id].x, grp = groupOf(id), gear = gearOf(x);
      var gears = x.levels.map(function (l, k) { return gearOf(x, k); });
      if (filter && filter.group && filter.group !== grp) return;
      if (filter && filter.gear && gears.indexOf(filter.gear) < 0) return;
      if (q && (x.name + " " + x.levels.map(function (l) { return l.what || ""; }).join(" ")).toLowerCase().indexOf(q) < 0) return;
      out.push({ id: id, name: x.name, group: grp, gear: gear, gearText: gearText(x), soft: id.indexOf("porod.") === 0, fig: x.fig, plan: L[id].plan });
    });
    return out;
  }
  /* the draft: { target, src, spec, undo: [spec…], at, back, tab } */
  function readDraft(storage) {
    try {
      var d = JSON.parse(storage.getItem(KEYS.DRAFT));
      if (!d || typeof d !== "object" || !d.spec) return null;
      var spec = open(d.spec) || (d.spec.workouts && d.spec.workouts.length ? d.spec : null);
      if (!spec) return null;
      return { target: typeof d.target === "string" && /^w[a-z0-9]{4,14}$/.test(d.target) ? d.target : null, src: typeof d.src === "string" ? d.src : "edytor", spec: spec, undo: [], dirty: !!d.dirty, tab: d.tab | 0, at: typeof d.at === "number" ? d.at : 0 };
    } catch (e) { return null; }
  }

  g.FORMA = {
    KEYS: KEYS, plural: plural, isNew: isNew, STARTERS: STARTERS, starter: starter, match: match,
    pack: pack, unpack: unpack, encodeLink: encodeLink, decodeLink: decodeLink, linkData: linkData,
    weekStart: weekStart, allSessions: allSessions, readGoal: readGoal, goalStats: goalStats, goalHint: goalHint, ics: ics,
    cardData: cardData,
    GROUPS: GROUPS, GEARS: GEARS, groupOf: groupOf, gearOf: gearOf, gearText: gearText, effective: effective, open: open, blank: blank,
    OPS: OPS, usage: usage, problems: problems, minutes: minutes, hints: hints, pick: pick, readDraft: readDraft, live: live
  };
})(typeof self !== "undefined" ? self : this);
