/*
  The screens around the workouts: the first run of a new user, the privacy note, a plan opened from a link,
  the plan editor, the weekly goal, the card of a finished session. The logic is in ext.js; this file only draws.
  app.js calls in at fixed places (window.KALISTENIKA_EXT) and hands over its page builders as "A".
  Every text that comes from a plan is written with textContent, never as markup.
*/
(function () {
  "use strict";
  var F = window.FORMA; if (!F) return;
  var K = F.KEYS, A = null;
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var del = function (k) { try { localStorage.removeItem(k); } catch (e) {} };
  var cap = function (t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
  var here = function () { return location.origin + location.pathname; };
  var dropHash = function () { try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {} };
  var closeSheet = function () { var d = document.querySelector("dialog.sheet"); if (d) d.close(); return !!d; };
  var calm = function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  /* ---------- small builders ---------- */
  function thumb(libId, level, cls) {
    var it = A.CUSTOM.library()[libId], box = A.el("span", "fig " + (cls || "edthumb"));
    if (!it) return box;
    var x = it.x, l = x.levels[level == null ? x.std : level] || x.levels[x.std], P = it.plan.figures[l.fig != null ? l.fig : x.fig];
    if (P && cls !== "stfig" && A.filmStill && A.filmStill(box, l.fig != null ? l.fig : x.fig, l.tempo, it.plan.id + "." + it.id + "." + l.tag)) return box;
    if (P) { var f = A.buildFig(P, l.what || x.name); f.draw(P[1] ? 1 : 0); f.svg.setAttribute("aria-hidden", "true"); f.svg.removeAttribute("role"); box.append(f.svg); }
    return box;
  }
  function doseText(e) {
    var v = F.effective(e), n = v.sides ? v.sets / 2 : v.sets;
    return (v.sides ? (n > 1 ? n + " × " : "") : v.sets + " × ") + (v.from === v.to ? v.from : v.from + "–" + v.to) + (v.unit === "s" ? " s" : "") + (v.sides ? " na stronę" : v.side ? " " + v.side : "");
  }
  /* the sets of a plan as folding cards: name, count, minutes, then the exercises */
  function planList(spec, openFirst) {
    var box = A.el("div", "planlist"), mins = F.minutes(spec);
    F.live(spec).forEach(function (w, i) {
      var d = A.el("details", "card fold planset"), sm = A.el("summary"), tx = A.el("span", "pstxt");
      d.open = !!openFirst && i === 0;
      tx.append(A.el("b", "", w.name), A.el("small", "", [w.note ? cap(w.note) : "", A.exCount(w.exercises.length), mins[i] ? "około " + mins[i] + " min" : ""].filter(Boolean).join(" · ")));
      sm.append(A.el("span", "chip", String.fromCharCode(65 + i)), tx); d.append(sm);
      var ol = A.el("ol", "plain steps");
      w.exercises.forEach(function (e) { var li = A.el("li"); li.append(A.el("span", "", F.effective(e).name), A.el("span", "", doseText(e))); ol.append(li); });
      d.append(ol); box.append(d);
    });
    return box;
  }
  function gearLine(spec) {
    var L = A.CUSTOM.library(), need = [];
    F.live(spec).forEach(function (w) { w.exercises.forEach(function (e) { var k = F.gearOf(L[e.id].x, e.level), t = k === "band" ? "gumy oporowej" : k === "dumb" ? "hantli" : k === "other" ? F.gearText(L[e.id].x, e.level).toLowerCase() : ""; if (t && need.indexOf(t) < 0) need.push(t); }); });
    return need.length ? "Potrzebujesz: " + need.join(", ").replace(/^(.*), /, "$1 i ") + "." : "Ten plan nie wymaga żadnego sprzętu.";
  }
  function toast(text, action, fn) {
    var old = document.querySelector(".toast"); if (old) old.remove();
    var t = A.el("div", "toast"); t.setAttribute("role", "status"); t.append(A.el("span", "", text));
    if (action) t.append(A.btn("", action, function () { t.remove(); fn(); }));
    document.body.append(t); setTimeout(function () { if (t.isConnected) t.remove(); }, 7000);
  }
  function header(label, backText, onBack, extra) {
    var top = A.el("div", "wtop exttop"), r = A.el("div", "wrow");
    r.append(A.btn("homebtn", backText, onBack));
    if (extra) r.append(extra); else r.append(A.el("span", "", label));
    top.append(r); return top;
  }
  function saveBlob(text, type, name) {
    var blob = text instanceof Blob ? text : new Blob([text], { type: type }), a = A.el("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  /* after a programme was saved: it becomes the open one and the page starts again with it */
  function openProgramme(id) {
    set(A.PKEY, id); set(K.START, true);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    location.reload();
  }

  /* ---------- first run ---------- */
  var quiz = { step: 0, goal: null, band: false, dumbbells: false, time: 30, days: 3, level: 0, res: null };
  function leaveStart() { set(K.START, true); A.view = "pick"; A.render(); scrollTo(0, 0); }
  function viewStart() {
    var hero = A.el("section", "starthero"), im = A.el("img", "photo"), tx = A.el("div", "starttxt");
    var tall = matchMedia("(max-width:699px) and (orientation:portrait)").matches;
    im.src = tall ? "wideo/pompki-koniec-pion.jpg" : "wideo/pompki-koniec.jpg"; im.alt = ""; im.decoding = "async";
    im.addEventListener("error", function () { im.remove(); });
    var h = A.el("h1", "starth"); h.append(A.el("span", "", "Twój plan"), A.el("span", "", "ćwiczeń"), A.el("em", "", "w domu"));
    tx.append(A.el("span", "eyebrow", "Forma · trening w domu"), h, A.el("p", "startlead", "Odpowiadasz na trzy pytania i dostajesz plan z rysunkami, filmami i stoperem przerw. Bez konta, bez opłat i bez reklam."));
    var cta = A.btn("primary", "Zacznij bez konta", function () { A.tap(); quiz.step = 0; quiz.res = null; A.go("quiz"); });
    tx.append(cta, A.el("small", "startsub", "Pół minuty i masz gotowy plan."));
    hero.append(im, tx);
    var facts = A.el("ol", "startfacts");
    [["Plan z tego, co masz", "Sama podłoga, gumy albo hantle. Plan powstaje ze sprzętu, który stoi w domu."],
     ["Jedno ćwiczenie na ekranie", "Rysunek pokazuje ruch i tempo, stoper pilnuje przerw, a wyniki zapisują się same."],
     ["Wszystko zostaje u Ciebie", "Wyniki są tylko na tym urządzeniu. Aplikacja działa także bez internetu."]].forEach(function (f) {
      var li = A.el("li"); li.append(A.el("b", "", f[0]), A.el("span", "", f[1])); facts.append(li);
    });
    var links = A.el("div", "startlinks");
    links.append(A.btn("ghost quiet", "Wolę sam wybrać program", leaveStart), A.btn("ghost quiet", "Jak dbamy o prywatność", function () { A.go("privacy"); }));
    A.app.append(hero, facts, links);
  }
  function quizBack() {
    if (quiz.step > 0) { quiz.step = quiz.step === 3 && quiz.goal === "ruch" ? 0 : quiz.step - 1; A.render(); scrollTo(0, 0); return; }
    try { history.back(); } catch (e) { A.view = "start"; A.render(); }
  }
  function option(title, sub, on, fn, icon) {
    var b = A.btn("qopt", "", fn), t = A.el("span", "qtxt");
    t.append(A.el("b", "", title)); if (sub) t.append(A.el("small", "", sub));
    if (icon) b.append(icon);
    b.append(t); b.setAttribute("aria-pressed", on ? "true" : "false");
    return b;
  }
  function viewQuiz() {
    var st = quiz.step, n = st === 3 ? 3 : st + 1;
    var top = header(st === 3 ? "Gotowe" : "Pytanie " + n + " z 3", "‹ Wstecz", quizBack), tr = A.el("div", "track"), fl = A.el("div", "fill");
    fl.style.width = (st === 3 ? 100 : (st + 1) / 4 * 100) + "%"; tr.append(fl); top.append(tr); A.app.append(top);
    var next = function (s) { quiz.step = s; A.tap(); A.render(); scrollTo(0, 0); };
    if (st === 0) {
      A.app.append(A.el("div", "exname", "Co chcesz osiągnąć?"));
      var g = A.el("div", "qlist");
      [["sila", "Sylwetka i siła", "Mięśnie i mocniejsze ciało"], ["sprawnosc", "Ogólna sprawność", "Ruch dla zdrowia i kondycji"], ["plecy", "Zdrowe plecy", "Mocny tułów i łagodniejsze warianty ćwiczeń"], ["ruch", "Większy zakres ruchu", "Rozciąganie bioder, nóg i pleców"]].forEach(function (o) {
        g.append(option(o[1], o[2], quiz.goal === o[0], function () { quiz.goal = o[0]; quiz.res = null; next(o[0] === "ruch" ? 3 : 1); }));
      });
      A.app.append(g);
    } else if (st === 1) {
      A.app.append(A.el("div", "exname", "Co masz w domu?"), A.el("p", "lead", "Zaznacz wszystko, co masz. Plan powstanie także bez sprzętu."));
      var g1 = A.el("div", "qlist");
      g1.append(option("Gumy oporowe", "Taśma albo zestaw gum", quiz.band, function () { quiz.band = !quiz.band; quiz.res = null; A.tap(); A.render(); }));
      g1.append(option("Hantle", "Para albo jedna hantla", quiz.dumbbells, function () { quiz.dumbbells = !quiz.dumbbells; quiz.res = null; A.tap(); A.render(); }));
      g1.append(option("Nic z tych rzeczy", "Wystarczy kawałek podłogi", !quiz.band && !quiz.dumbbells, function () { quiz.band = quiz.dumbbells = false; quiz.res = null; A.tap(); A.render(); }));
      A.app.append(g1, A.el("div", "spacer"));
      var dk = A.el("div", "dock"); dk.append(A.btn("primary", "Dalej", function () { next(2); })); A.app.append(dk);
    } else if (st === 2) {
      A.app.append(A.el("div", "exname", "Ile masz czasu na trening?"), A.el("p", "lead", "Razem z rozgrzewką. Liczbę dni w tygodniu ustawisz za chwilę."));
      var g2 = A.el("div", "qlist four");
      [[20, "20 minut", "Krótko i konkretnie"], [30, "30 minut", "Najczęstszy wybór"], [45, "45 minut", "Pełny trening"], [60, "60 minut", "Dużo serii i dłuższe przerwy"]].forEach(function (o) {
        g2.append(option(o[1], o[2], quiz.time === o[0] && !!quiz.res, function () { quiz.time = o[0]; quiz.res = null; next(3); }));
      });
      A.app.append(g2);
    } else viewMatch();
  }
  function viewMatch() {
    if (!quiz.goal) { quiz.step = 0; viewQuiz(); return; }
    var r = quiz.res || (quiz.res = F.match(quiz));
    if (r.plan) {
      var P = A.PLANS.filter(function (p) { return p.id === r.plan; })[0];
      if (!P) { leaveStart(); return; }
      A.app.append(A.el("span", "eyebrow", "Polecany program"), A.el("div", "exname", P.title), A.el("p", "lead", P.pick || P.lead || ""));
      var c = A.el("section", "card"), ul = A.el("ol", "plain steps");
      P.workouts.filter(function (w) { return !w.retired; }).forEach(function (w) { var li = A.el("li"); li.append(A.el("span", "", w.name + (w.sub ? ", " + w.sub : "")), A.el("span", "", A.exCount(w.ex.length))); ul.append(li); });
      c.append(A.el("h2", "", "Co jest w programie"), ul);
      if (P.safety && P.safety.items && P.safety.items[0]) c.append(A.el("p", "note opt", P.safety.items[0]));
      A.app.append(c, A.el("div", "spacer"));
      var dk = A.el("div", "dock");
      dk.append(A.btn("primary", "Zaczynam z tym programem", function () { set(K.START, true); A.choose(P); }), A.btn("ghost quiet", "Zobacz wszystkie programy", leaveStart));
      A.app.append(dk); return;
    }
    if (!r.spec) { leaveStart(); return; }
    var spec = r.spec, mins = F.minutes(spec), avg = Math.round(mins.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, mins.length));
    A.app.append(A.el("span", "eyebrow", "Twój plan"), A.el("div", "exname", spec.name));
    var facts = A.el("div", "tiles matchtiles");
    [[String(spec.workouts.length), "dni w tygodniu"], [String(avg), "minut na trening"], [String(spec.workouts.reduce(function (a, w) { return a + w.exercises.length; }, 0)), "ćwiczeń w planie"]].forEach(function (t) { var d = A.el("div", "tile"); d.append(A.el("b", "", t[0]), A.el("span", "", t[1])); facts.append(d); });
    A.app.append(facts, A.el("p", "muted", gearLine(spec) + " Każde ćwiczenie ma rysunek, opis i łatwiejszą wersję."));
    if (r.consult) A.app.append(A.el("p", "note opt", "Przy bólu pleców najpierw skonsultuj plan z lekarzem albo fizjoterapeutą. Plan dobiera łagodniejsze warianty, ale nie zastępuje ich zaleceń."));
    (r.hints || []).forEach(function (t) { A.app.append(A.el("p", "note opt", t)); });
    var tune = A.el("section", "card tune");
    var seg = function (label, opts, cur, pick) {
      var sg = A.el("div", "seg"); sg.setAttribute("role", "group"); sg.setAttribute("aria-label", label);
      opts.forEach(function (o) { var b = A.btn("", o[1], function () { pick(o[0]); quiz.res = null; A.tap(); A.render(); }); b.setAttribute("aria-pressed", cur === o[0] ? "true" : "false"); sg.append(b); });
      tune.append(A.el("h2", "", label), sg);
    };
    seg("Dni w tygodniu", [[2, "2"], [3, "3"], [4, "4"]], quiz.days, function (v) { quiz.days = v; });
    seg("Twoja forma", [[0, "Zaczynam"], [1, "Ćwiczę"], [2, "Chcę trudniej"]], quiz.level, function (v) { quiz.level = v; });
    A.app.append(tune, planList(spec, true), A.el("div", "spacer"));
    var dock = A.el("div", "dock"), row = A.el("div", "row");
    dock.append(A.btn("primary", "Zaczynam z tym planem", function () {
      spec.name = A.freeName(spec.name);
      var id = A.CUSTOM.add(spec, "kreator");
      if (!id) { toast("Nie udało się zapisać planu. Sprawdź, czy przeglądarka ma wolne miejsce na dane."); return; }
      openProgramme(id);
    }));
    row.append(A.btn("ghost quiet", "Popraw plan", function () { openEditor({ target: null, src: "kreator", spec: spec }); }), A.btn("ghost quiet", "Inne programy", leaveStart));
    dock.append(row); A.app.append(dock);
  }

  /* ---------- privacy ---------- */
  function viewPrivacy() {
    A.app.append(header("Prywatność", A.chosen ? "‹ Ekran główny" : "‹ Wstecz", function () { try { if (history.state && history.state.v) { history.back(); return; } } catch (e) {} A.view = A.chosen ? "home" : "start"; A.render(); }));
    A.app.append(A.el("div", "exname", "Prywatność"), A.el("p", "lead", "Krótko: aplikacja nie ma kont, reklam ani statystyk odwiedzin, a Twoje wyniki nie opuszczają tego urządzenia."));
    var box = A.el("div", "privacy");
    [["Co zapisuje aplikacja", ["Wyniki treningów, wybrane poziomy, Twoje uwagi, własne programy i ustawienia wyglądu.", "Wszystko leży w pamięci tej przeglądarki, na tym urządzeniu. Aplikacja nie ma serwera, który mógłby te dane przyjąć, więc nie widzi ich nikt poza Tobą."]],
     ["Bez konta, reklam i śledzenia", ["Nie zakładasz konta i nie podajesz adresu e-mail.", "Aplikacja nie wyświetla reklam, nie używa ciasteczek reklamowych i nie liczy odwiedzin.", "Pliki aplikacji pobierasz z serwera GitHub Pages. Jak każdy serwer widzi on adres IP urządzenia w chwili pobierania plików."]],
     ["Filmy z ćwiczeniami", ["Filmy pochodzą z YouTube i ładują się dopiero wtedy, gdy stukniesz przycisk filmu. Od tej chwili obowiązują zasady YouTube. Aplikacja używa adresu youtube-nocookie.com, który ogranicza ciasteczka."]],
     ["Kopia zapasowa", ["Kopia to plik, który zapisujesz samodzielnie w historii programu. Zawiera wyniki, poziomy i uwagi, a dla własnego programu także sam plan.", "Plik trafia tam, gdzie go zapiszesz, na przykład do pobranych plików. Aplikacja nigdzie go nie wysyła. Wczytasz go na tym albo na innym urządzeniu."]],
     ["Link z planem i karta treningu", ["Wysyłasz je tylko Ty i tylko wtedy, gdy chcesz. Link zawiera sam plan, czyli nazwy zestawów, ćwiczenia i liczby. Karta treningu to obrazek z czasem i liczbą serii. Wyników ani historii w nich nie ma."]],
     ["Usuwanie danych", ["Wyczyszczenie danych tej strony w ustawieniach przeglądarki usuwa wszystko, co aplikacja zapisała. Z tego samego powodu warto co jakiś czas zapisać kopię."]],
     ["Na przyszłość", ["Jeśli kiedyś pojawi się konto do przenoszenia wyników między urządzeniami, będzie dobrowolne. Korzystanie bez konta zostanie."]]].forEach(function (s) {
      var c = A.el("section", "card"); c.append(A.el("h2", "", s[0])); s[1].forEach(function (t) { c.append(A.el("p", "", t)); }); box.append(c);
    });
    A.app.append(box);
  }

  /* ---------- a plan from a link ---------- */
  var shared = null;
  function leaveShared() { dropHash(); shared = null; A.view = A.chosen ? "home" : F.isNew(localStorage) ? "start" : "pick"; A.render(); scrollTo(0, 0); }
  function viewShared() {
    A.app.append(header("Plan z linku", "‹ Zamknij", leaveShared));
    if (!shared || shared.state === "loading") { A.app.append(A.el("div", "exname", "Otwieram plan"), A.el("p", "lead", "To potrwa chwilę.")); return; }
    if (shared.state === "bad") {
      A.app.append(A.el("div", "exname", "Nie udało się otworzyć planu"));
      var bc = A.el("section", "card"); shared.res.errors.forEach(function (t) { bc.append(A.el("p", "", t)); });
      bc.append(A.btn("primary", A.chosen ? "Przejdź do aplikacji" : "Zobacz aplikację", leaveShared)); A.app.append(bc); return;
    }
    var spec = shared.res.spec, full = A.CUSTOM.read().length >= A.CUSTOM.MAX_PLANS;
    A.app.append(A.el("span", "eyebrow", "Ktoś wysłał Ci plan"), A.el("div", "exname", spec.name));
    if (spec.note) A.app.append(A.el("p", "lead", spec.note));
    var L = A.cols("preview"); A.app.append(L.box);
    var head = A.el("section", "card");
    head.append(A.el("h2", "", "Zanim dodasz"), A.el("p", "muted", gearLine(spec)), A.el("p", "muted", "Plan pochodzi z linku. Aplikacja sprawdziła, że składa się z ćwiczeń, które zna, ale nie ocenia, czy jest dla Ciebie odpowiedni. Przy dolegliwościach skonsultuj go z lekarzem albo fizjoterapeutą."));
    shared.res.notes.forEach(function (t) { head.append(A.el("p", "note opt", t)); });
    if (full) head.append(A.el("p", "note opt", "Masz już " + A.CUSTOM.MAX_PLANS + " własnych programów i to jest komplet. Usuń jeden z nich, a potem otwórz ten link ponownie."));
    else {
      head.append(A.btn("primary", "Dodaj do moich programów", function () {
        spec.name = A.freeName(spec.name);
        var id = A.CUSTOM.add(spec, "link");
        if (!id) { toast("Nie udało się zapisać planu. Sprawdź, czy przeglądarka ma wolne miejsce na dane."); return; }
        openProgramme(id);
      }));
      head.append(A.btn("ghost acc", "Popraw plan przed dodaniem", function () { dropHash(); openEditor({ target: null, src: "link", spec: spec }); }));
    }
    head.append(A.btn("ghost quiet", "Nie dodawaj", leaveShared));
    L.put(L.side, 1, head); L.put(L.main, 2, planList(spec, true));
  }
  function shareSheet() {
    var D = A.D; if (!D.custom) return;
    A.sheet("Udostępnij plan", "sharesheet", function (body) {
      body.append(A.el("p", "muted", "Link zawiera sam plan: nazwy zestawów, ćwiczenia i liczby. Twoje wyniki i historia zostają na tym urządzeniu. Kto otworzy link, zobaczy plan i będzie mógł dodać go do swoich programów."));
      var inp = A.el("input", "field linkfield"); inp.type = "text"; inp.readOnly = true; inp.value = "Przygotowuję link"; inp.setAttribute("aria-label", "Link do planu");
      var say = A.el("p", "muted"); say.setAttribute("role", "status");
      var copy = A.btn("primary", "Skopiuj link", function () {
        var done = function (ok) { say.textContent = ok ? "Link skopiowany. Wklej go w wiadomości." : "Nie udało się skopiować. Zaznacz link i skopiuj go ręcznie."; if (!ok) { inp.focus(); inp.select(); } };
        try { navigator.clipboard.writeText(inp.value).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
      });
      copy.disabled = true; body.append(inp, copy);
      var send = null;
      if (navigator.share) { send = A.btn("ghost acc", "Wyślij przez inną aplikację", function () { try { navigator.share({ title: "Plan ćwiczeń: " + D.title, text: "Plan ćwiczeń „" + D.title + "” w aplikacji Forma", url: inp.value }).catch(function () {}); } catch (e) {} }); send.disabled = true; body.append(send); }
      body.append(say);
      F.encodeLink(D.spec).then(function (data) {
        if (!data) { inp.value = ""; say.textContent = "Nie udało się przygotować linku."; return; }
        inp.value = here() + "#plan=" + data; copy.disabled = false; if (send) send.disabled = false;
      });
    });
  }

  /* ---------- weekly goal ---------- */
  function goalNow() { var g = F.readGoal(localStorage); return g ? F.goalStats(F.allSessions(localStorage), g.n, Date.now()) : null; }
  function goalBlock() {
    var st = goalNow();
    if (!st) { var l = A.linkRow("Ustaw cel tygodnia", "Tyle treningów w tygodniu, ile naprawdę chcesz robić", goalSheet); l.classList.add("inset", "goalask"); return l; }
    var b = A.btn("goal", "", goalSheet), top = A.el("span", "goaltop"), pips = A.el("span", "pips");
    top.append(A.el("b", "", "Cel tygodnia"), A.el("span", "", st.week + " z " + st.goal));
    for (var i = 0; i < st.goal; i++) pips.append(A.el("i", i < st.week ? "on" : ""));
    b.append(top, pips);
    var today = new Date().toDateString(), trained = F.allSessions(localStorage).some(function (ts) { return new Date(ts).toDateString() === today; });
    var hint = F.goalHint(st, trained), line = st.met ? hint : (st.streak > 0 ? "Seria: " + st.streak + " " + F.plural(st.streak, "tydzień", "tygodnie", "tygodni") + " z celem. " : "") + hint;
    if (line.trim()) b.append(A.el("small", st.met ? "met" : "", line.trim()));
    b.setAttribute("aria-label", "Cel tygodnia: " + st.week + " z " + st.goal + ". Zmień cel");
    return b;
  }
  function goalSheet() {
    var g = F.readGoal(localStorage), n = g ? g.n : 3, days = null, time = "18:00";
    var spread = function (k) { return [[2], [1, 4], [0, 2, 4], [0, 1, 3, 5], [0, 1, 2, 3, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]][k - 1]; };
    var fill = function (body) {
      body.textContent = "";
      body.append(A.el("p", "muted", "Wybierz liczbę treningów w tygodniu. Liczą się treningi ze wszystkich programów, a tydzień zaczyna się w poniedziałek."));
      var sg = A.el("div", "seg goalseg"); sg.setAttribute("role", "group"); sg.setAttribute("aria-label", "Treningów w tygodniu");
      [1, 2, 3, 4, 5, 6, 7].forEach(function (v) { var b = A.btn("", String(v), function () { n = v; days = null; set(K.GOAL, { n: v, since: g && g.since ? g.since : Date.now() }); g = F.readGoal(localStorage); A.tap(); fill(body); A.render(); }); b.setAttribute("aria-pressed", g && n === v ? "true" : "false"); sg.append(b); });
      body.append(sg);
      if (g) {
        body.append(A.el("h3", "", "Przypomnienia"), A.el("p", "muted", "Aplikacja nie wysyła powiadomień. Możesz za to dodać powtarzające się przypomnienie do kalendarza w telefonie: wybierz dni i godzinę, a potem otwórz pobrany plik."));
        if (!days) days = spread(n).slice();
        var dg = A.el("div", "seg dayseg"); dg.setAttribute("role", "group"); dg.setAttribute("aria-label", "Dni z przypomnieniem");
        ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"].forEach(function (name, d) { var b = A.btn("", name, function () { var at = days.indexOf(d); if (at >= 0) days.splice(at, 1); else days.push(d); fill(body); }); b.setAttribute("aria-pressed", days.indexOf(d) >= 0 ? "true" : "false"); dg.append(b); });
        var ti = A.el("input", "field timefield"); ti.type = "time"; ti.value = time; ti.setAttribute("aria-label", "Godzina przypomnienia"); ti.addEventListener("input", function () { if (/^\d\d:\d\d$/.test(ti.value)) time = ti.value; });
        var say = A.el("p", "muted"); say.setAttribute("role", "status");
        body.append(dg, ti, A.btn("ghost acc", "Pobierz plik do kalendarza", function () {
          var file = F.ics(days, Number(time.slice(0, 2)), Number(time.slice(3, 5)), Date.now());
          if (!file) { say.textContent = "Zaznacz co najmniej jeden dzień."; return; }
          saveBlob(file, "text/calendar", "forma-przypomnienia.ics"); say.textContent = "Plik pobrany. Otwórz go, a kalendarz zaproponuje dodanie przypomnienia.";
        }), say);
        var armed = false, off = A.btn("ghost quiet", "Wyłącz cel tygodnia", function () { if (!armed) { armed = true; off.textContent = "Na pewno? Stuknij ponownie"; return; } del(K.GOAL); closeSheet(); A.render(); });
        body.append(off);
      }
    };
    A.sheet("Cel tygodnia", "goalsheet", fill);
  }

  /* ---------- the card of a finished session ---------- */
  function drawCard(cv, d, color) {
    var W = 1080, H = 1350, x = cv.getContext("2d"); cv.width = W; cv.height = H;
    var font = function (w, s, stretch) { x.font = w + " " + (stretch || "condensed") + " " + s + "px Archivo, 'Arial Narrow', Arial, sans-serif"; };
    x.fillStyle = "#0b0c11"; x.fillRect(0, 0, W, H);
    // the programme's colour as a slanted field, the cut corner of the app's buttons in large
    x.fillStyle = color; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, 560); x.lineTo(0, 760); x.closePath(); x.fill();
    x.fillStyle = "rgba(11,12,17,.16)"; x.beginPath(); x.moveTo(620, 0); x.lineTo(W, 0); x.lineTo(W, 560); x.lineTo(380, 690); x.closePath(); x.fill();
    var ink = "#0b0c11";
    x.fillStyle = ink; x.textBaseline = "alphabetic";
    font(800, 54); x.fillText(d.brand, 80, 130);
    x.fillRect(80, 152, 64, 10);
    font(700, 44); x.globalAlpha = .82; x.fillText(d.eyebrow.toUpperCase(), 80, 330, W - 160); x.globalAlpha = 1;
    // the name of the session, as large as the width allows
    var size = 210; do { font(850, size, "extra-condensed"); size -= 8; } while (x.measureText(d.name.toUpperCase()).width > W - 160 && size > 80);
    x.fillText(d.name.toUpperCase(), 76, 330 + size * 0.98);
    font(800, 92, "extra-condensed"); x.fillStyle = "#ffffff"; x.fillText(d.done.toUpperCase(), 80, 860);
    x.fillStyle = color; x.fillRect(80, 890, 120, 12);
    var n = d.tiles.length, gap = 28, tw = (W - 160 - gap * (n - 1)) / n;
    d.tiles.forEach(function (t, i) {
      var tx = 80 + i * (tw + gap);
      x.fillStyle = "#ffffff"; font(850, n > 3 ? 132 : 164, "extra-condensed"); x.fillText(t[0], tx, 1100, tw);
      x.fillStyle = "rgba(255,255,255,.66)"; font(650, n > 3 ? 30 : 36);
      var words = t[1].toUpperCase().split(" "), line = "", y = 1150;
      words.forEach(function (w) { var tryLine = line ? line + " " + w : w; if (x.measureText(tryLine).width > tw && line) { x.fillText(line, tx, y); y += 40; line = w; } else line = tryLine; });
      x.fillText(line, tx, y);
    });
    x.fillStyle = "rgba(255,255,255,.5)"; font(600, 34, "normal"); x.fillText(d.foot, 80, H - 70);
    x.textAlign = "right"; x.fillText("trening w domu", W - 80, H - 70); x.textAlign = "left";
  }
  function cardSheet(info) {
    var D = A.D, color = (D.color && D.color.dark) || "#3cc4b3";
    var data = F.cardData({ title: D.short || D.title, session: info.session, mins: info.mins, sets: info.sets, records: info.records, streak: info.streak, date: Date.now() });
    A.sheet("Karta treningu", "cardsheet", function (body) {
      var cv = document.createElement("canvas"); cv.className = "sharecard"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Karta treningu: " + data.text);
      var say = A.el("p", "muted"); say.setAttribute("role", "status");
      var paint = function () { try { drawCard(cv, data, color); } catch (e) { say.textContent = "Nie udało się narysować karty."; } };
      paint();
      try { Promise.all([document.fonts.load("850 extra-condensed 100px Archivo"), document.fonts.load("700 condensed 40px Archivo")]).then(paint, function () {}); } catch (e) {}
      var file = function () { return new Promise(function (res) { try { cv.toBlob(function (b) { res(b); }, "image/png"); } catch (e) { res(null); } }); };
      body.append(cv, A.el("p", "muted", "Obrazek z nazwą treningu, czasem i liczbą serii. Wyślesz go sam, aplikacja nigdzie go nie przesyła."));
      var canFiles = false; try { canFiles = !!(navigator.canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] })); } catch (e) {}
      if (canFiles) body.append(A.btn("primary", "Udostępnij", function () { file().then(function (b) { if (!b) { say.textContent = "Nie udało się przygotować obrazka."; return; } navigator.share({ files: [new File([b], data.file, { type: "image/png" })], text: data.text }).catch(function () {}); }); }));
      body.append(A.btn(canFiles ? "ghost acc" : "primary", "Pobierz obraz", function () { file().then(function (b) { if (!b) { say.textContent = "Nie udało się przygotować obrazka."; return; } saveBlob(b, "image/png", data.file); say.textContent = "Obraz zapisany w pobranych plikach."; }); }), say);
    });
  }

  /* ---------- the plan editor ---------- */
  var ed = null, edNote = "";
  function saveDraft() { set(K.DRAFT, { target: ed.target, src: ed.src, spec: ed.spec, dirty: ed.dirty, tab: ed.tab, at: Date.now() }); }
  function dropDraft() { del(K.DRAFT); ed = null; }
  function usedOf(target) { return target ? F.usage(get("kalistenika-" + target + "-historia-v1")) : { sets: {}, ex: {} }; }
  function startEditor(o) {
    var spec = F.open(o.spec) || o.spec;
    ed = { target: o.target || null, src: o.src || "edytor", spec: spec, undo: [], dirty: !!o.dirty, tab: 0 };
    saveDraft(); edNote = "";
    if (A.view === "edit") { A.render(); scrollTo(0, 0); } else A.go("edit");
  }
  /* opens the editor on a plan; unsaved work on another plan is never thrown away without a word */
  function openEditor(o) {
    if (o.target && A.session && A.D.id === o.target) { toast("Dokończ albo porzuć zaczęty trening, zanim zmienisz plan."); return; }
    var d = F.readDraft(localStorage);
    if (d && d.dirty && !(d.target === (o.target || null) && o.resume)) {
      A.sheet("Niezapisane zmiany", "confirmsheet", function (body) {
        body.append(A.el("p", "", "Masz niezapisane zmiany w planie „" + d.spec.name + "”. Co z nimi zrobić?"));
        body.append(A.btn("primary", "Wróć do tamtych zmian", function () { closeSheet(); resumeDraft(); }), A.btn("ghost quiet", "Odrzuć je i otwórz ten plan", function () { closeSheet(); del(K.DRAFT); startEditor(o); }));
      });
      return;
    }
    startEditor(o);
  }
  function resumeDraft() {
    var d = F.readDraft(localStorage); if (!d) return;
    if (d.target && !A.CUSTOM.read().some(function (s) { return s.id === d.target; })) d.target = null;
    ed = d; edNote = "";
    if (A.view === "edit") A.render(); else A.go("edit");
  }
  function apply(next, note) {
    if (next === ed.spec) return false;
    ed.undo.push(ed.spec); if (ed.undo.length > 30) ed.undo.shift();
    ed.spec = next; ed.dirty = true; edNote = "";
    var n = F.live(next).length; if (ed.tab >= n) ed.tab = n - 1;
    saveDraft(); A.render();
    if (note) toast(note, "Cofnij", undo);
    return true;
  }
  function undo() {
    if (!ed || !ed.undo.length) return;
    ed.spec = ed.undo.pop(); var n = F.live(ed.spec).length; if (ed.tab >= n) ed.tab = n - 1;
    saveDraft(); A.render(); A.tap();
  }
  function leaveEditor() { try { if (history.state && history.state.v === "edit") { history.back(); return; } } catch (e) {} A.view = A.chosen ? "home" : "pick"; A.render(); scrollTo(0, 0); }
  function saveEditor() {
    var probs = F.problems(ed.spec);
    if (probs.length) { edNote = probs.join(" "); A.render(); var n = document.querySelector(".ednote"); if (n) n.scrollIntoView({ block: "center" }); return; }
    var c = A.CUSTOM.clean(ed.spec);
    if (!c.ok) { edNote = c.errors.join(" ") || "Tego planu nie da się zapisać."; A.render(); return; }
    if (ed.target) {
      if (A.session && A.D.id === ed.target) { edNote = "Dokończ albo porzuć zaczęty trening, zanim zapiszesz zmiany w planie."; A.render(); return; }
      // a level changed here wins over a level picked earlier during a workout
      var old = (A.CUSTOM.read().filter(function (s) { return s.id === ed.target; })[0] || {}).spec, was = {}, lk = "kalistenika-" + ed.target + "-poziomy-v1", lv = get(lk);
      if (old) { try { A.CUSTOM.keyed(A.CUSTOM.clean(old).spec).workouts.forEach(function (w) { w.exercises.forEach(function (e) { was[e.k] = e.level == null ? -1 : e.level; }); }); } catch (e) {} }
      if (lv && typeof lv === "object") { var touched = false; ed.spec.workouts.forEach(function (w) { w.exercises.forEach(function (e) { var now = e.level == null ? -1 : e.level; if (e.k in lv && was[e.k] !== now) { delete lv[e.k]; touched = true; } }); }); if (touched) set(lk, lv); }
      if (!A.CUSTOM.update(ed.target, ed.spec)) { edNote = "Nie udało się zapisać zmian. Sprawdź, czy przeglądarka ma wolne miejsce na dane."; A.render(); return; }
      var id = ed.target; dropDraft(); openProgramme(id); return;
    }
    var spec = JSON.parse(JSON.stringify(ed.spec)); spec.name = A.freeName(spec.name);
    var nid = A.CUSTOM.add(spec, ed.src);
    if (!nid) { edNote = A.CUSTOM.read().length >= A.CUSTOM.MAX_PLANS ? "Masz już " + A.CUSTOM.MAX_PLANS + " własnych programów i to jest komplet. Usuń jeden z nich, a zmiany poczekają tutaj." : "Nie udało się zapisać programu. Sprawdź, czy przeglądarka ma wolne miejsce na dane."; A.render(); return; }
    dropDraft(); openProgramme(nid);
  }
  function stepper(label, value, unit, onStep, lo, hi) {
    var r = A.el("div", "edstep"), v = A.el("span", "edval");
    v.append(A.el("b", "", String(value)), A.el("small", "", unit));
    var minus = A.btn("", "−", function () { onStep(-1); }), plus = A.btn("", "+", function () { onStep(1); });
    minus.setAttribute("aria-label", label + ": mniej"); plus.setAttribute("aria-label", label + ": więcej");
    minus.disabled = value <= lo; plus.disabled = value >= hi;
    r.append(A.el("span", "edlbl", label), minus, v, plus);
    return r;
  }
  function exSheet(wi, ei) {
    var title = function () { var e = F.live(ed.spec)[wi].exercises[ei]; return e ? F.effective(e).name : ""; };
    var fill = function (body) {
      var e = F.live(ed.spec)[wi] && F.live(ed.spec)[wi].exercises[ei]; if (!e) { closeSheet(); return; }
      var it = A.CUSTOM.library()[e.id], x = it.x, v = F.effective(e), secs = v.unit === "s";
      var h = body.parentNode && body.parentNode.querySelector(".sheethead h2"); if (h) h.textContent = v.name;
      body.textContent = "";
      var change = function (c) { var next = F.OPS.setEx(ed.spec, wi, ei, c); if (next !== ed.spec) { ed.undo.push(ed.spec); ed.spec = next; ed.dirty = true; saveDraft(); A.tap(); } fill(body); };
      var top = A.el("div", "exhead"); top.append(thumb(e.id, v.level, "exfig"), A.el("p", "muted", F.gearText(x, v.level) + (x.levels[v.level].note ? ". " + (/^.*?\.(?=\s|$)/.exec(String(x.levels[v.level].note)) || [String(x.levels[v.level].note)])[0] : "")));
      body.append(top);
      if (x.levels.length > 1) {
        var sg = A.el("div", "seg" + (x.levels.length > 3 ? " wrap" : "")); sg.setAttribute("role", "group"); sg.setAttribute("aria-label", "Poziom trudności");
        x.levels.forEach(function (l, k) { var b = A.btn("", l.tag || "Poziom " + (k + 1), function () { change({ level: k }); }); b.setAttribute("aria-pressed", k === v.level ? "true" : "false"); sg.append(b); });
        body.append(A.el("h3", "", "Poziom"), sg);
      }
      body.append(A.el("h3", "", "Dawka"));
      var st = x.sides ? 2 : 1;
      body.append(stepper(x.sides ? "Przytrzymania" : "Serie", v.sets, x.sides ? "łącznie, po " + v.sets / 2 + " na stronę" : F.plural(v.sets, "seria", "serie", "serii"), function (d) { change({ sets: v.sets + d * st }); }, x.sides ? 2 : 1, 6));
      var step = secs ? 5 : 1, lo = secs ? 5 : 1, hi = secs ? 300 : 100, u = secs ? "sekund" : "powtórzeń";
      body.append(stepper("Od", v.from, u, function (d) { change({ from: v.from + d * step }); }, lo, hi), stepper("Do", v.to, u, function (d) { change({ to: v.to + d * step }); }, lo, hi));
      body.append(stepper("Przerwa", v.rest, "sekund po serii", function (d) { var n = d > 0 ? Math.floor(v.rest / 15) * 15 + 15 : Math.ceil(v.rest / 15) * 15 - 15; change({ rest: Math.max(10, n) }); }, 10, 300));
      var row = A.el("div", "row");
      row.append(A.btn("ghost acc", "Zamień na inne", function () { pickSheet(wi, ei); }), A.btn("ghost quiet", "Usuń z zestawu", function () { var name = v.name; closeSheet(); apply(F.OPS.removeEx(ed.spec, wi, ei, usedOf(ed.target)), "Usunięto: " + name + "."); }));
      body.append(row);
    };
    var d = A.sheet(title(), "exsheet", fill);
    d.addEventListener("close", function () { if (A.view === "edit") A.render(); });
  }
  var pickState = { q: "", group: "", gear: "" };
  function pickSheet(wi, swapAt) {
    var w = F.live(ed.spec)[wi], swap = swapAt != null, cur = swap ? w.exercises[swapAt] : null;
    pickState = { q: "", group: swap ? F.groupOf(cur.id) : ed.spec.style === "pozycje" ? "stretch" : "", gear: "" };
    A.sheet(swap ? "Zamień ćwiczenie" : "Dodaj ćwiczenie", "picksheet", function (body) {
      var inp = A.el("input", "field"); inp.type = "search"; inp.placeholder = "Szukaj, na przykład „pompki”"; inp.setAttribute("aria-label", "Szukaj ćwiczenia"); inp.enterKeyHint = "search";
      var chips = function (label, opts, key) {
        var c = A.el("div", "chips"); c.setAttribute("role", "group"); c.setAttribute("aria-label", label);
        opts.forEach(function (o) { var b = A.btn("chipbtn", o[1], function () { pickState[key] = o[0]; draw(); }); b.dataset.v = o[0]; c.append(b); });
        return c;
      };
      var cg = chips("Część ciała", [["", "Wszystkie"]].concat(F.GROUPS), "group"), ce = chips("Sprzęt", [["", "Każdy sprzęt"]].concat(F.GEARS.slice(0, 3)), "gear");
      var list = A.el("div", "picklist"), count = A.el("p", "muted pickcount"); count.setAttribute("role", "status");
      var draw = function () {
        [[cg, "group"], [ce, "gear"]].forEach(function (p) { [].forEach.call(p[0].children, function (b) { b.setAttribute("aria-pressed", b.dataset.v === pickState[p[1]] ? "true" : "false"); }); });
        list.textContent = "";
        var items = F.pick(pickState), inSet = {}; w.exercises.forEach(function (e) { inSet[e.id] = 1; });
        count.textContent = items.length ? A.exCount(items.length) : "Nic nie pasuje. Zmień słowo albo filtr.";
        items.forEach(function (it) {
          var taken = inSet[it.id] && !(cur && cur.id === it.id), b = A.btn("pickrow", "", function () {
            var next = swap ? F.OPS.swapEx(ed.spec, wi, swapAt, it.id, usedOf(ed.target)) : F.OPS.addEx(ed.spec, wi, it.id);
            closeSheet(); if (!apply(next)) A.render();
            if (!swap) setTimeout(function () { var rows = document.querySelectorAll(".edrow"); if (rows.length) rows[rows.length - 1].scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); }, 60);
          }), t = A.el("span", "ptxt2");
          t.append(A.el("b", "", it.name), A.el("small", "", (F.GROUPS.filter(function (g) { return g[0] === it.group; })[0] || ["", ""])[1] + " · " + it.gearText + (it.soft ? " · łagodne" : "")));
          var mz = window.KALISTENIKA_MUSCLE_UI, ml = mz && mz.brief(mz.of(it.id, it.plan.exercises[it.id.split(".")[1]].std));
          if (ml) t.append(A.el("small", "pmz", ml));
          b.append(thumb(it.id, null, "pthumb"), t);
          if (taken) { b.disabled = true; b.append(A.el("span", "pill", "W zestawie")); }
          if (cur && cur.id === it.id) { b.disabled = true; b.append(A.el("span", "pill", "Teraz")); }
          list.append(b);
        });
      };
      inp.addEventListener("input", function () { pickState.q = inp.value; draw(); });
      var filt = A.el("div", "pickfilters"); filt.append(inp, cg, ce, count);
      body.append(filt, list); draw();
    });
  }
  function setMenu(wi) {
    var sets = F.live(ed.spec), w = sets[wi];
    A.sheet(w.name, "setsheet2", function (body) {
      var inp = A.el("input", "field"); inp.type = "text"; inp.maxLength = 30; inp.value = w.name; inp.setAttribute("aria-label", "Nazwa zestawu");
      var note = A.el("input", "field"); note.type = "text"; note.maxLength = 80; note.value = w.note || ""; note.placeholder = "Dopisek, na przykład „góra i brzuch”"; note.setAttribute("aria-label", "Dopisek do zestawu");
      var keep = function () { var s = ed.spec; if (inp.value.replace(/[<>\s]/g, "") && inp.value !== w.name) s = F.OPS.renameSet(s, wi, inp.value); if (note.value !== (w.note || "")) s = F.OPS.noteSet(s, wi, note.value); return s; };
      body.append(A.el("h3", "", "Nazwa"), inp, note);
      body.append(A.el("h3", "", "Kolejność"));
      var row = A.el("div", "row"), up = A.btn("ghost", "‹ Wcześniej", function () { var s = F.OPS.moveSet(keep(), wi, -1); closeSheet(); ed.tab = Math.max(0, wi - 1); apply(s); }), dn = A.btn("ghost", "Później ›", function () { var s = F.OPS.moveSet(keep(), wi, 1); closeSheet(); ed.tab = Math.min(sets.length - 1, wi + 1); apply(s); });
      up.disabled = wi === 0; dn.disabled = wi === sets.length - 1; row.append(up, dn); body.append(row, A.el("p", "muted", "Zestawy robisz po kolei: " + sets.map(function (s, i) { return String.fromCharCode(65 + i); }).join(", potem ") + " i znów od początku."));
      var row2 = A.el("div", "row"), dup = A.btn("ghost", "Powiel zestaw", function () { var s = F.OPS.dupSet(keep(), wi); closeSheet(); ed.tab = F.live(s).length - 1; apply(s); });
      dup.disabled = sets.length >= A.CUSTOM.MAX_W;
      var rm = A.btn("ghost quiet", "Usuń zestaw", function () { var name = w.name; closeSheet(); apply(F.OPS.removeSet(ed.spec, wi, usedOf(ed.target)), "Usunięto: " + name + "."); });
      rm.disabled = sets.length <= 1; row2.append(dup, rm); body.append(row2);
      body.append(A.btn("primary", "Gotowe", function () { var s = keep(); closeSheet(); apply(s); }));
    });
  }
  function viewEdit() {
    if (!ed) { var d = F.readDraft(localStorage); if (d) { if (d.target && !A.CUSTOM.read().some(function (s) { return s.id === d.target; })) d.target = null; ed = d; } else { A.view = A.chosen ? "home" : "pick"; A.render(); return; } }
    var spec = ed.spec, sets = F.live(spec), mins = F.minutes(spec), wi = Math.min(ed.tab, sets.length - 1), w = sets[wi], pos = spec.style === "pozycje";
    var un = A.btn("ghost small edundo", "Cofnij", undo); un.disabled = !ed.undo.length;
    A.app.append(header("", "‹ " + (ed.dirty ? "Wróć, zmiany poczekają" : "Wróć"), leaveEditor, un));
    A.app.append(A.el("span", "eyebrow", ed.target ? "Edycja planu" : "Nowy plan"));
    var name = A.el("input", "field edname"); name.type = "text"; name.maxLength = 40; name.value = spec.name; name.setAttribute("aria-label", "Nazwa programu"); name.placeholder = "Nazwa programu";
    name.addEventListener("change", function () { if (name.value !== ed.spec.name) apply(F.OPS.rename(ed.spec, name.value)); });
    A.app.append(name);
    // the sets as tabs: one tap changes the set, the plus adds one
    var tabs = A.el("div", "edtabs"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Zestawy");
    sets.forEach(function (s, i) {
      var b = A.btn("edtab", "", function () { ed.tab = i; saveDraft(); A.render(); });
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", i === wi ? "true" : "false"); b.setAttribute("aria-label", s.name + ", " + A.exCount(s.exercises.length));
      b.append(A.el("b", "", String.fromCharCode(65 + i)), A.el("small", "", mins[i] ? mins[i] + " min" : "pusty"));
      tabs.append(b);
    });
    if (sets.length < A.CUSTOM.MAX_W) { var add = A.btn("edtab add", "", function () { var s = F.OPS.addSet(ed.spec); ed.tab = F.live(s).length - 1; apply(s); }); add.setAttribute("aria-label", "Dodaj zestaw"); add.append(A.el("b", "", "+"), A.el("small", "", "zestaw")); tabs.append(add); }
    A.app.append(tabs);
    var L = A.cols("edit"); A.app.append(L.box);
    var panel = A.el("section", "card edpanel"), ph = A.el("div", "edhead"), pt = A.el("div", "edtitle");
    pt.append(A.el("h2", "", w.name), A.el("p", "muted", [w.note ? cap(w.note) : "", w.exercises.length ? A.exCount(w.exercises.length) : "", mins[wi] ? "około " + mins[wi] + " minut z rozgrzewką" : ""].filter(Boolean).join(" · ") || "Ten zestaw jest jeszcze pusty."));
    var tools = A.btn("ghost small", "Zestaw", function () { setMenu(wi); }); tools.setAttribute("aria-label", "Nazwa, kolejność i usuwanie zestawu " + w.name);
    ph.append(pt, tools); panel.append(ph);
    var ol = A.el("ol", "edlist");
    w.exercises.forEach(function (e, ei) {
      var v = F.effective(e), li = A.el("li", "edrow"), main = A.btn("edmain", "", function () { exSheet(wi, ei); }), t = A.el("span", "ptxt2");
      t.append(A.el("b", "", v.name), A.el("small", "", doseText(e) + " · przerwa " + v.rest + " s"));
      main.append(thumb(e.id, v.level), t); main.setAttribute("aria-label", v.name + ", " + doseText(e) + ". Zmień");
      var mv = A.el("span", "edmove"), up = A.btn("", "", function () { apply(F.OPS.moveEx(ed.spec, wi, ei, -1)); focusMove(ei - 1, 0); }), dn = A.btn("", "", function () { apply(F.OPS.moveEx(ed.spec, wi, ei, 1)); focusMove(ei + 1, 1); });
      up.setAttribute("aria-label", "Przesuń wyżej: " + v.name); dn.setAttribute("aria-label", "Przesuń niżej: " + v.name); up.disabled = ei === 0; dn.disabled = ei === w.exercises.length - 1;
      up.append(A.icon("up")); dn.append(A.icon("down")); mv.append(up, dn);
      li.append(main, mv); ol.append(li);
    });
    panel.append(ol);
    var addEx = A.btn("edadd", pos ? "+ Dodaj pozycję albo ćwiczenie" : "+ Dodaj ćwiczenie", function () { pickSheet(wi); });
    if (w.exercises.length >= A.CUSTOM.MAX_EX) { addEx.disabled = true; addEx.textContent = "Zestaw ma komplet " + A.CUSTOM.MAX_EX + " ćwiczeń"; }
    panel.append(addEx);
    L.put(L.main, 1, panel);
    var hs = F.hints(spec, mins);
    if (hs.length) { var hc = A.el("section", "card edhints"), ul = A.el("ul"); hs.forEach(function (t) { ul.append(A.el("li", "", t)); }); hc.append(A.el("h2", "", "Warto sprawdzić"), ul, A.el("p", "muted", "To tylko podpowiedzi. Plan zapiszesz także bez zmian.")); L.put(L.side, 2, hc); }
    var sum = A.el("section", "card edsum"), sl = A.el("ol", "plain");
    sets.forEach(function (s, i) { var li = A.el("li"); li.append(A.el("span", "", String.fromCharCode(65 + i) + ". " + s.name), A.el("span", "", s.exercises.length ? A.exCount(s.exercises.length) + (mins[i] ? " · " + mins[i] + " min" : "") : "pusty")); sl.append(li); });
    sum.append(A.el("h2", "", "Cały plan"), sl, A.el("p", "muted", gearLine(spec) + (ed.target ? " Wyniki zapisane w tym programie zostają, także dla ćwiczeń, które usuniesz." : "")));
    L.put(L.side, 3, sum);
    A.app.append(A.el("div", "spacer"));
    var dock = A.el("div", "dock eddock");
    if (edNote) { var nt = A.el("p", "note opt ednote", edNote); nt.setAttribute("role", "alert"); dock.append(nt); }
    dock.append(A.btn("primary", ed.target ? "Zapisz zmiany" : "Zapisz program", saveEditor));
    var armed = false, drop = A.btn("ghost quiet", ed.dirty ? "Odrzuć zmiany" : "Zamknij bez zapisywania", function () {
      if (ed.dirty && !armed) { armed = true; drop.textContent = "Na pewno odrzucić? Stuknij ponownie"; return; }
      dropDraft(); leaveEditor();
    });
    dock.append(drop); A.app.append(dock);
  }
  /* after a move the same button keeps the focus, so several taps move an exercise several places */
  function focusMove(row, which) { var r = document.querySelectorAll(".edrow")[row]; if (!r) return; var b = r.querySelectorAll(".edmove button")[which]; if (b && !b.disabled) b.focus(); else { var o = r.querySelectorAll(".edmove button")[1 - which]; if (o) o.focus(); } }

  /* ---------- the hooks ---------- */
  function starterCards(back, backLabel) {
    var g = A.el("div", "startergrid");
    F.STARTERS.forEach(function (s) {
      if (s.plan) return;
      var c = A.el("section", "card starter"), t = A.el("div", "sttxt");
      t.append(A.el("span", "eyebrow", s.eyebrow), A.el("div", "big", s.name), A.el("p", "muted", s.text));
      c.append(thumb(s.cover, null, "stfig"), t, A.btn("ghost acc", "Zobacz plan", function () {
        var r = F.starter(s.id); if (!r || !r.spec) return;
        r.spec.name = A.freeName(r.spec.name);
        A.pending = { spec: A.CUSTOM.clean(r.spec).spec, src: "kreator", notes: r.hints, consult: false, back: back, backLabel: backLabel };
        if (A.view === "pick") A.go("preview"); else A.sub("preview");
      }));
      g.append(c);
    });
    return g;
  }
  var EXT = {
    views: { start: viewStart, quiz: viewQuiz, privacy: viewPrivacy, shared: viewShared, edit: viewEdit },
    boot: function (api) {
      A = api;
      var data = F.linkData(location.hash);
      if (data) {
        shared = { state: "loading" }; A.view = "shared";
        F.decodeLink(data).then(function (res) { shared = { state: res.ok ? "ok" : "bad", res: res }; if (A.view === "shared") A.render(); });
        return;
      }
      if (!A.chosen && F.isNew(localStorage)) A.view = "start";
    },
    /* the browser's Back: a sheet closes first, the questions go one step back, a new user lands on the first page */
    back: function (api) {
      if (api.view === "edit" && closeSheet()) { try { history.pushState({ v: "edit" }, ""); } catch (e) {} return "edit"; }
      closeSheet();
      if (api.view === "quiz" && quiz.step > 0) { quiz.step = quiz.step === 3 && quiz.goal === "ruch" ? 0 : quiz.step - 1; try { history.pushState({ v: "quiz" }, ""); } catch (e) {} return "quiz"; }
      if (!api.chosen && F.isNew(localStorage) && (api.view === "quiz" || api.view === "privacy" || api.view === "edit" || api.view === "preview")) return api.view === "preview" || api.view === "edit" ? "quiz" : "start";
      if (!api.chosen && (api.view === "preview" || api.view === "edit")) return "pick";
      return "";
    },
    pick: function (api, grid) {
      var h = A.el("h2", "sect", "Gotowe plany na start");
      A.app.append(h, A.el("p", "muted", "Krótsze plany dla osób, które zaczynają. Zobaczysz każdy przed zapisaniem i możesz go zmienić."), starterCards("pick", "‹ Wróć do programów"));
      var row = A.el("div", "startlinks"); row.append(A.btn("ghost quiet", "Jak dbamy o prywatność", function () { A.go("privacy"); })); A.app.append(row);
    },
    newScreen: function (api, grid) {
      if (A.CUSTOM.read().length >= A.CUSTOM.MAX_PLANS) return;
      var c = A.el("section", "card choice");
      c.append(A.el("span", "eyebrow", "Ręcznie"), A.el("div", "big", "Edytor planu"), A.el("p", "muted", "Sam układasz zestawy i dobierasz ćwiczenia z biblioteki. Aplikacja liczy czas każdego zestawu i podpowiada, czego w planie brakuje."), A.btn("primary", "Ułóż plan od zera", function () { openEditor({ target: null, src: "edytor", spec: F.blank() }); }));
      grid.append(c); grid.classList.add("three");
      A.app.append(A.el("h2", "sect", "Albo zacznij od gotowego"), starterCards("new", "‹ Wróć do wyboru"));
    },
    preview: function (api, head) {
      var last = head.lastChild, b = A.btn("ghost acc", "Popraw plan", function () { var p = A.pending; openEditor({ target: null, src: p.src, spec: p.spec }); });
      head.insertBefore(b, last);
    },
    ownCard: function (api, card, row) {
      var r = A.el("div", "row ownrow");
      r.append(A.btn("ghost acc", "Popraw plan", function () { openEditor({ target: A.D.id, src: A.D.from, spec: A.D.spec }); }), A.btn("ghost", "Udostępnij plan", shareSheet));
      card.insertBefore(r, card.querySelector(".field"));
    },
    home: function (api, s) {
      var D = A.D;
      // the weekly goal sits with the calendar
      var anchor = s.regular.querySelector(".link.inset");
      s.regular.insertBefore(goalBlock(), anchor);
      var d = F.readDraft(localStorage);
      if (d && d.dirty) {
        var rm = A.el("div", "remind draftnote"); rm.append(A.el("span", "", "Masz niezapisane zmiany w planie „" + d.spec.name + "”."), A.btn("ghost small", "Wróć do edycji", resumeDraft));
        s.L.put(s.side, 1, rm);
      }
      if (!D.custom && A.CUSTOM.fromPlan(D)) {
        var c = A.el("section", "card tailor");
        c.append(A.el("h2", "", "Twoja wersja"), A.el("p", "muted", "Zrób własną wersję tego programu: zamień ćwiczenia, zmień serie albo kolejność zestawów. Oryginał i jego wyniki zostają bez zmian."), A.btn("ghost acc", "Dostosuj ten plan", function () {
          if (A.CUSTOM.read().length >= A.CUSTOM.MAX_PLANS) { toast("Masz już komplet własnych programów. Usuń jeden z nich, żeby dodać kolejny."); return; }
          var spec = A.CUSTOM.fromPlan(D, A.lvOf); spec.name = A.freeName(spec.name);
          openEditor({ target: null, src: "kopia", spec: spec });
        }));
        s.L.put(s.info, 6, c);
      }
    },
    settings: function (api, body) {
      var close = function () { var d = body.closest("dialog"); if (d) d.close(); };
      body.append(A.linkRow("Cel tygodnia", F.readGoal(localStorage) ? "Treningów w tygodniu: " + F.readGoal(localStorage).n : "Ile treningów w tygodniu chcesz robić", function () { close(); goalSheet(); }));
      body.append(A.linkRow("Prywatność", "Co zapisuje aplikacja i gdzie", function () { close(); A.go("privacy"); }));
    },
    end: function (api, ban, info) {
      var b = A.btn("ghost endshare", "Karta treningu", function () { cardSheet(info); });
      ban.append(b);
    },
    finished: function () {
      var st = goalNow();
      return st && st.week === st.goal ? (st.streak > 1 ? "Cel tygodnia zrobiony, " + st.streak + ". tydzień z rzędu." : "Cel tygodnia zrobiony.") : "";
    }
  };
  window.KALISTENIKA_EXT = EXT;
})();
