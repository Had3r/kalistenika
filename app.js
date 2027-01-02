/* App logic. The plans themselves live in plan.js and plan-po-porodzie.js. */
(function () {
  'use strict';
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  /* plans: one is active at a time, each keeps its own history, levels and notes */
  /* A programme file may leave out everything that is optional: the gaps are filled here. A programme that cannot work
     (no id, no workouts, a workout that names an unknown exercise) is left out and reported in the console, so one bad file does not stop the app. */
  function usable(p) {
    try {
      if (!p || !p.id || !p.title || !Array.isArray(p.workouts) || !p.workouts.length || !p.exercises) throw new Error('id, title, workouts and exercises are required');
      p.short = p.short || p.title; p.lead = p.lead || ''; p.rules = p.rules || []; p.warmup = p.warmup || []; p.figures = p.figures || {};
      for (const id in p.exercises) {
        const x = p.exercises[id];
        if (!x.name || !Array.isArray(x.levels) || !x.levels.length) throw new Error('exercise ' + id + ' needs a name and at least one level');
        x.unit = x.unit === 's' ? 's' : 'p'; if (!(x.std >= 0 && x.std < x.levels.length)) x.std = 0;
        x.levels.forEach((l, k) => { l.tag = l.tag || (x.levels.length > 1 ? 'Poziom ' + (k + 1) : 'Standard'); l.sets = l.sets || 1; if (l.hi == null) l.hi = l.lo; l.note = l.note || ''; });
      }
      p.workouts.forEach(w => { if (!w.id || !w.name || !Array.isArray(w.ex)) throw new Error('a workout needs id, name and ex'); w.sub = w.sub || ''; w.ex.forEach(id => { if (!p.exercises[id]) throw new Error('workout ' + w.id + ' names an unknown exercise: ' + id); }); });
      if (!p.cover || !p.figures[p.cover]) { const f = p.exercises[p.workouts[0].ex[0]]; p.cover = f && (f.fig || (f.levels[f.std] || {}).fig) || ''; }
      return true;
    } catch (e) { try { console.warn('Programme left out: ' + (p && p.id) + '. ' + e.message); } catch (e2) {} return false; }
  }
  const PLANS = (window.KALISTENIKA_PLANS || [window.KALISTENIKA]).filter(usable);
  const PKEY = 'kalistenika-plan-v1';
  /* The first programme ever made keeps its results under keys without a programme id. That is tied to its id, not to its place in the list. */
  const isRoot = p => p.id === 'sila';
  let chosen = lsGet(PKEY);
  if (!PLANS.some(p => p.id === chosen)) {
    chosen = null;
    // a phone that already holds results of the first plan stays on it without asking
    let old = false;
    try { old = ['historia', 'trening', 'poziomy', 'uwagi'].some(n => localStorage.getItem('kalistenika-' + n + '-v1') != null); } catch (e) {}
    if (old || PLANS.length < 2) { chosen = (PLANS.find(isRoot) || PLANS[0]).id; lsSet(PKEY, chosen); }
  }
  const D = PLANS.find(p => p.id === chosen) || PLANS[0];
  const STAGES = D.mode === 'stages';
  /* 'free': the sessions are neither a rotation nor stages, the user picks one each time. 'guided': timed holds run by themselves, one after another. */
  const FREE = D.mode === 'free', PICKS = STAGES || FREE, CHANGE = 10;
  /* A plan of timed positions (guided: true) runs in one of two ways. By default every hold waits for a tap and nothing
     moves on by a timer (TAP). With the switch in the settings the holds start by themselves and the app goes on after
     a short countdown (GUIDED), which is how the plan flag used to work for everyone. */
  const GKEY = 'kalistenika-prowadzenie-v1', PKEY2 = 'kalistenika-odliczanie-v1', POS = !!D.guided;
  // the pause before a new position in the hands-free way: long enough to read the preview, and the user chooses it
  const leadSet = () => { const v = lsGet(PKEY2); return v === 10 || v === 30 ? v : 20; };
  let LEAD = POS ? leadSet() : (D.lead_in || 10);
  /* an own programme has no film of its own: its home screen borrows the film of the built-in programme it resembles,
     so a new person's first home screen looks like the rest of the app */
  if (!D.video) { const like = PLANS.find(p => p.id === (POS ? 'rozciaganie' : 'sila')); if (like && like.video) D.video = like.video; }
  let GUIDED = POS && lsGet(GKEY) === true, TAP = POS && !GUIDED;
  try { document.title = D.title + ' · Forma'; } catch (e) {}
  /* a programme may bring its own accent colour, one for the light look and one for the dark */
  try { if (D.color) { const st = document.documentElement.style; if (D.color.light) st.setProperty('--pl', D.color.light); if (D.color.dark) st.setProperty('--pd', D.color.dark); } } catch (e) {}
  const key = n => 'kalistenika-' + (isRoot(D) ? '' : D.id + '-') + n + '-v1';
  const EX = D.exercises;
  const W = {};
  D.workouts.forEach(w => { W[w.id] = w; });
  /* a retired workout can no longer be chosen, but stays known so that its saved results remain readable */
  const ORDER = D.workouts.filter(w => !w.retired).map(w => w.id);

  /* storage: everything stays in this browser */
  const HKEY = key('historia'), SKEY = key('trening'), RKEY = key('przerwa'), LKEY = key('poziomy'), BKEY = key('kopia'), NKEY = key('uwagi'), EKEY = key('etap'), FKEY = 'kalistenika-ruch-v1', VKEY = 'kalistenika-podglad-v1';
  const okRow = r => r && W[r.t] && typeof r.ts === 'number' && r.reps && typeof r.reps === 'object';
  let hist = (lsGet(HKEY) || []).filter(okRow).sort((x, y) => y.ts - x.ts);
  let levels = lsGet(LKEY) || {};
  const okNote = n => n && typeof n.ts === 'number' && typeof n.text === 'string' && EX[n.id];
  let notes = (lsGet(NKEY) || []).filter(okNote).sort((x, y) => y.ts - x.ts);
  let draft = { id: null, text: '', open: false };
  /* the set screen keeps the description, the levels, the film and the notes behind one control: which exercise has it open */
  let moreFor = null;
  let restLen = lsGet(RKEY) === 90 ? 90 : 60;
  let session = null, openFilm = null, view = 'home', flash = '', reached = false, allTab = null;
  /* The end of a countdown is shown, not only heard: one sweep across the whole screen and a band that stays until the
     next tap. timeUp holds the band's text for the screen drawn right after the countdown ended. */
  let timeUp = '', timeUpShown = 0;
  /* the end of a countdown: two rings spread from the timer, never across the whole screen */
  function sweep() {
    requestAnimationFrame(() => {
      const t = document.querySelector('.dock .num, .rest .clock'), r = t && t.getBoundingClientRect(), o = el('div', 'sweep');
      o.setAttribute('aria-hidden', 'true'); o.style.left = (r && r.width ? r.left + r.width / 2 : innerWidth / 2) + 'px'; o.style.top = (r && r.width ? r.top + r.height / 2 : innerHeight / 2) + 'px';
      document.body.append(o); setTimeout(() => o.remove(), 1700);
    });
  }
  function timeBand() {
    if (!timeUp) return null;
    const bnd = el('div', 'timeup', timeUp); bnd.setAttribute('role', 'status'); if (Date.now() - timeUpShown > 1500) { timeUpShown = Date.now(); bnd.classList.add('in'); sweep(); }
    return bnd;
  }
  addEventListener('pointerdown', () => { if (timeUp && Date.now() - timeUpShown > 400) { timeUp = ''; const bnd = document.querySelector('.timeup'); if (bnd) bnd.remove(); } }, true);

  /* plan helpers */
  function lvOf(id) {
    const x = EX[id], v = levels[id];
    return Number.isInteger(v) && v >= 0 && v < x.levels.length ? v : x.std;
  }
  /* a plan names a band by its place on a scale; the screen says how strong it is, with the person's own colour if they gave one */
  const bandTxt = t => { const c = window.KALISTENIKA_CUSTOM; return c && c.bandText ? c.bandText(t) : t; };
  function ex(id, lv) {
    const x = EX[id], l = x.levels[lv == null ? lvOf(id) : lv] || x.levels[x.std];
    // a timed dose per side runs as the 'sides' exercises do: one countdown per side, so twice the plan's sets
    const pairs = KALISTENIKA_PER_SIDE(x, l), sides = !!x.sides || pairs;
    return {
      n: l.what || x.name, tag: l.tag, time: x.time, sets: pairs ? l.sets * 2 : l.sets, pairs: pairs, lo: l.lo, hi: l.hi, note: bandTxt(l.note), u: x.unit, word: x.word,
      side: sides ? '' : l.side != null ? l.side : (x.side || ''), sides: sides, grp: x.group, opt: x.opt, rest: x.rest,
      videos: l.videos || x.videos || [], band: l.gear ? '' : bandTxt(l.band || x.band || ''), gear: l.gear || '', tempo: l.tempo || null, fig: l.fig != null ? l.fig : x.fig, film: D.id + '.' + id + '.' + l.tag
    };
  }
  /* muscles (miesnie.js): what the exercise works at a level. An own programme keeps the library id, a built-in one adds its programme. */
  const MZ = window.KALISTENIKA_MUSCLE_UI || null;
  const muscles = (id, lv) => MZ ? MZ.of(D.custom ? id : D.id + '.' + id, lv == null ? lvOf(id) : lv) : null;
  const muscleBlock = (id, lv, cls) => { const m = muscles(id, lv); return m && m.main.length ? MZ.block(m, { cls: cls }) : null; };
  /* an exercise with 'sides' alternates left and right set by set, so its dose is counted per side */
  const dose = x => (x.sides ? (x.sets > 2 ? x.sets / 2 + ' × ' : '') : x.sets + ' × ') + (x.lo === x.hi ? x.lo : x.lo + '–' + x.hi) + (x.u === 's' ? ' s' : '') + (x.sides ? ' na stronę' : x.side ? ' ' + x.side : '');
  const sideOf = (x, s) => x.sides ? (s % 2 ? 'prawa strona' : 'lewa strona') : '';
  /* rest after a set: the plan's value for the exercise, 30 s longer when the user asked for longer rests */
  const restOf = x => GUIDED ? (x.rest || LEAD) : (x.rest || 60) + (restLen === 90 ? 30 : 0);
  /* how long a guided session takes with the levels chosen now, in minutes */
  const estMin = w => Math.max(1, Math.round(w.ex.reduce((a, id) => { const x = ex(id); return a + x.sets * ((x.u === 's' ? x.hi : x.time || x.hi * 3) + (x.rest || LEAD)); }, 0) / 60));
  const unit = x => (x.u === 's' ? 'sekund' : (x.word || 'powtórzeń')) + (x.side ? ' ' + x.side : '');
  /* a rotation moves on after every workout; with stages the user stays on the chosen one */
  const stageNow = () => { const e = lsGet(EKEY); return ORDER.includes(e) ? e : hist.length && ORDER.includes(hist[0].t) ? hist[0].t : ORDER[0]; };
  const nextT = () => PICKS ? stageNow() : hist.length ? ORDER[(ORDER.indexOf(hist[0].t) + 1) % ORDER.length] : ORDER[0];
  const rowLv = (r, id) => (r.lv && Number.isInteger(r.lv[id])) ? r.lv[id] : EX[id].std;
  const nums = v => Array.isArray(v) ? v.filter(n => typeof n === 'number') : [];
  /* a level whose exercise was replaced by a harder one (`since`) does not count the results of the old one */
  const sameEx = (id, lv, ts) => { const l = EX[id] && EX[id].levels[lv]; return !(l && l.since && ts < l.since); };
  function pastFor(id, lv, max) {
    const out = [];
    for (const r of hist) {
      if (!sameEx(id, lv, r.ts)) continue;
      const v = nums(r.reps[id]);
      if (v.length && rowLv(r, id) === lv) { out.push({ ts: r.ts, v: v }); if (out.length >= max) break; }
    }
    return out;
  }
  /* When to move to a harder level: every set at the upper bound of the dose in two workouts in a row. It only reads the
     results; the level changes when the user says so. Strength exercises only: a programme in stages, timed positions and
     the exercises for the time after childbirth follow their own pace and never get this advice. */
  const STEP_UPS = 2;
  const climbs = id => !STAGES && !POS && !/^(porod|rozciaganie)\./.test(id);
  const nextLv = (id, lv) => { const l = EX[id].levels[lv + 1]; return l && /^(Standard|Trudniej|Z (?!drążkiem))/.test(l.tag || '') ? lv + 1 : -1; };
  const topDose = x => (x.sides ? (x.sets > 2 ? x.sets / 2 + ' × ' : '') : x.sets + ' × ') + x.hi + (x.u === 's' ? ' s' : '') + (x.sides ? ' na stronę' : x.side ? ' ' + x.side : '');
  const isTop = (x, v) => v.length >= x.sets && v.slice(0, x.sets).every(n => n >= x.hi);
  /* how many workouts in a row, counted back from the newest, reached the upper bound in every set: 0, 1 or 2 */
  function topRun(id, lv, now) {
    if (!climbs(id) || !EX[id]) return 0;
    const x = ex(id, lv), rows = (now ? [now] : []).concat(pastFor(id, lv, STEP_UPS).map(p => p.v)).slice(0, STEP_UPS);
    const k = rows.findIndex(v => !isTop(x, v));
    return k < 0 ? rows.length : k;
  }
  const readyUp = (id, lv, now) => topRun(id, lv, now) === STEP_UPS;
  /* the way to the harder level, shown while training: what to reach, how much was missing last time, one of two done */
  function climbLine(id, lv, x) {
    const run = topRun(id, lv), last = pastFor(id, lv, 1)[0], goal = topDose(x);
    const miss = last ? Array.from({ length: x.sets }, (_, k) => Math.max(0, x.hi - (last.v[k] || 0))).reduce((a, b) => a + b, 0) : 0;
    const cnt = x.u === 's' ? miss + ' s' : miss + (miss === 1 ? ' powtórzenia' : ' powtórzeń');
    const box = el('div', 'climb'), pips = el('span', 'pips');
    for (let k = 0; k < STEP_UPS; k++) pips.append(el('i', k < run ? 'on' : ''));
    pips.setAttribute('role', 'img'); pips.setAttribute('aria-label', 'Pełne treningi z rzędu: ' + run + ' z ' + STEP_UPS);
    const up = nextLv(id, lv) > 0 ? 'wejdziesz na wyższy poziom' : x.gear ? 'weźmiesz cięższe hantle' : x.band ? 'weźmiesz mocniejszą gumę' : 'dołożysz trudności';
    box.append(pips, el('p', '', run ? '1 z 2 zrobione. Dziś znowu ' + goal + ', a potem ' + up + '.' : last ? 'Cel to ' + goal + '. Ostatnio zabrakło ' + cnt + '.' : 'Cel to ' + goal + ' w dwóch treningach z rzędu.'));
    return box;
  }
  /* the name of a level in a sentence: its own exercise name when it has one, else its tag */
  const lvName = (id, k) => { const l = EX[id].levels[k]; return '„' + l.tag + '”' + (l.what && l.what !== ex(id).n ? ', czyli ' + lc(l.what) : ''); };
  /* the top level has nothing above it: what to add instead */
  const beyond = x => x.gear ? 'Następnym razem weź cięższe hantle.' : x.band ? 'Następnym razem weź mocniejszą gumę.' : x.u === 's' ? 'To najwyższy poziom, możesz wydłużać czas.' : 'To najwyższy poziom, możesz zwolnić ruch w dół do 3 sekund.';
  const DAY = 86400000;
  const weekStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const longDay = ts => { try { return new Date(ts).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return fmtDay(ts); } };
  const letter = t => W[t].mark || W[t].name.slice(-1);
  /* the few sentences built from a workout's name; a workout may bring its own wording */
  const lc = t => t.charAt(0).toLowerCase() + t.slice(1);
  const startLbl = w => w.start || 'Zacznij ' + lc(w.name);
  const doneLbl = w => w.done || w.name + ' zrobiony';
  function stats() {
    const now = Date.now(), w0 = weekStart(now);
    const weeks = new Set(hist.map(r => weekStart(r.ts)));
    let streak = 0, w = weeks.has(w0) ? w0 : weekStart(w0 - DAY);
    while (weeks.has(w)) { streak++; w = weekStart(w - DAY); }
    return { total: hist.length, week: hist.filter(r => r.ts >= w0).length, streak: streak };
  }
  function tiles() {
    const st = stats(), box = el('div', 'tiles');
    [[st.week, 'w tym tygodniu'], [st.streak, st.streak === 1 ? 'tydzień z rzędu' : 'tygodni z rzędu'], [st.total, 'treningów łącznie']].forEach(t => {
      const d = el('div', 'tile'); d.append(el('b', '', t[0]), el('span', '', t[1])); box.append(d);
    });
    // The week is drawn as a ring around its number: sessions done out of one round of the programme (four at most).
    // A programme in stages has no round, so its ring counts the days of this week with a session.
    const w0 = weekStart(Date.now()), days = new Set(hist.filter(r => r.ts >= w0).map(r => new Date(r.ts).toDateString())).size;
    const goal = STAGES ? 7 : Math.max(2, Math.min(ORDER.length, 4)), part = Math.min(1, (STAGES ? days : st.week) / goal);
    const R = 27, C = 2 * Math.PI * R, wk = box.firstChild, ring = el('div', 'wring'), s = sv('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true' });
    s.append(sv('circle', { class: 'rtrack', cx: 32, cy: 32, r: R }), sv('circle', { class: 'arc', cx: 32, cy: 32, r: R, 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': (C * (1 - part)).toFixed(1) }));
    wk.classList.add('week'); ring.append(s, wk.firstChild); wk.prepend(ring);
    if (!STAGES) wk.lastChild.textContent = 'z ' + goal + ' w tym tygodniu';
    return box;
  }
  /* what a calendar day shows: the workouts of that day, each once, two at most */
  function dayMark(done) {
    const u = [...new Set(done.map(r => letter(r.t)).reverse())];
    return u.length > 2 ? u[0] + '+' : u.join('');
  }
  function calendar(weeksBack) {
    const box = el('div', 'cal'), now = Date.now(), start = weekStart(now) - (weeksBack - 1) * 7 * DAY;
    ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'].forEach(d => box.append(el('span', 'dow', d)));
    for (let k = 0; k < weeksBack * 7; k++) {
      const d = new Date(start); d.setDate(d.getDate() + k);
      const ts = d.getTime(), done = hist.filter(r => sameDay(r.ts, ts));
      const c = el('i', done.length ? 'on' : ts > now ? 'future' : '', done.length ? dayMark(done) : d.getDate());
      if (sameDay(ts, now)) c.classList.add('today');
      c.title = fmtDay(ts);
      box.append(c);
    }
    return box;
  }
  /* One calendar for every programme. It only reads: each programme keeps its own history under its own key, and this view
     lays those histories side by side. A day shows its number and one dot per session, in the colour of the programme.
     The choice between this programme and all of them is remembered under a key of its own. */
  const CALKEY = 'kalistenika-kalendarz-v1';
  function otherDays() {
    return PLANS.map(p => {
      let rows = [];
      if (p === D) rows = hist; else { const v = lsGet('kalistenika-' + (isRoot(p) ? '' : p.id + '-') + 'historia-v1'); if (Array.isArray(v)) rows = v.filter(r => r && typeof r.ts === 'number'); }
      return { p: p, rows: rows };
    }).filter(o => o.rows.length);
  }
  const sessWord = n => n === 1 ? 'trening' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'treningi' : 'treningów';
  function calBlock(weeksBack, hint) {
    const all = otherDays(), box = el('div', 'calblock');
    // the switch appears only when another programme has something to show
    if (!all.some(o => o.p !== D)) { box.append(calendar(weeksBack)); if (hint) box.append(el('p', 'muted', hint)); return box; }
    const both = lsGet(CALKEY) === 'all', seg = el('div', 'seg calsw'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Zakres kalendarza');
    [[false, 'Ten program'], [true, 'Wszystkie programy']].forEach(o => { const b = btn('', o[1], () => { if (o[0] === both) return; lsSet(CALKEY, o[0] ? 'all' : 'one'); tap(); render(); }); b.setAttribute('aria-pressed', o[0] === both); seg.append(b); });
    box.append(seg);
    if (!both) { box.append(calendar(weeksBack)); if (hint) box.append(el('p', 'muted', hint)); return box; }
    const cal = el('div', 'cal multi'), now = Date.now(), start = weekStart(now) - (weeksBack - 1) * 7 * DAY, seen = new Set();
    const tint = (e, p) => { const c = p.color || {}; e.style.setProperty('--cl', c.light || '#0b7a6f'); e.style.setProperty('--cd', c.dark || '#3cc4b3'); };
    ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'].forEach(d => cal.append(el('span', 'dow', d)));
    for (let k = 0; k < weeksBack * 7; k++) {
      const d = new Date(start); d.setDate(d.getDate() + k);
      const ts = d.getTime(), c = el('i', ts > now ? 'future' : ''), dots = el('span', 'dots'), names = [];
      c.append(el('span', 'dn', d.getDate()));
      all.forEach(o => { const n = o.rows.filter(r => sameDay(r.ts, ts)).length; if (!n) return; seen.add(o.p); names.push((o.p.short || o.p.title) + (n > 1 ? ' × ' + n : '')); for (let j = 0; j < Math.min(n, 2); j++) { if (dots.childNodes.length < 4) { const dot = el('b', 'dot'); tint(dot, o.p); dots.append(dot); } } });
      if (names.length) c.classList.add('has');
      c.append(dots);
      if (sameDay(ts, now)) c.classList.add('today');
      c.title = fmtDay(ts) + (names.length ? ': ' + names.join(', ') : '');
      cal.append(c);
    }
    box.append(cal);
    const lg = el('ul', 'callegend');
    all.filter(o => seen.has(o.p)).forEach(o => { const li = el('li'), dot = el('b', 'dot'); tint(dot, o.p); li.append(dot, el('span', '', o.p.short || o.p.title)); lg.append(li); });
    if (lg.childNodes.length) box.append(lg);
    const w0 = weekStart(now), wk = all.reduce((a, o) => a + o.rows.filter(r => r.ts >= w0).length, 0);
    box.append(el('p', 'muted', wk ? 'W tym tygodniu we wszystkich programach: ' + wk + ' ' + sessWord(wk) + '.' : 'W tym tygodniu nie ma jeszcze żadnego treningu.'));
    return box;
  }
  function bestSum(id, lv, rows) {
    let m = 0;
    for (const r of rows) { if (rowLv(r, id) !== lv || !sameEx(id, lv, r.ts)) continue; const v = nums(r.reps[id]); const t = v.reduce((a, b) => a + b, 0); if (t > m) m = t; }
    return m;
  }
  const fmtDay = ts => { const d = new Date(ts); return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear(); };

  /* sound, vibration, screen */
  let actx = null, lock = null;
  function audioOn() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} loadSound(); }
  /* a plan may bring its own signal: it is fetched and decoded once, after the first tap that unlocks sound; until then, and if anything fails, the beeps stay */
  let sig = null, sigAsked = false;
  function loadSound() {
    if (!D.sound || sigAsked || !actx) return; sigAsked = true;
    fetch(D.sound).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((ok, no) => actx.decodeAudioData(a, ok, no))).then(buf => { sig = buf; }).catch(() => {});
  }
  function playSig(n) {
    for (let i = 0; i < n; i++) {
      const src = actx.createBufferSource(), g = actx.createGain(); src.buffer = sig; g.gain.value = i ? 0.5 : 0.8;
      src.connect(g); g.connect(actx.destination); src.start(actx.currentTime + i * (sig.duration + 0.25));
    }
  }
  function beep(n) {
    try {
      if (actx && sig) playSig(n > 1 ? 2 : 1);
      else if (actx) for (let i = 0; i < n; i++) {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.28;
        o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.start(t); o.stop(t + 0.22);
      }
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(n > 1 ? [200, 100, 200, 100, 200] : 150); } catch (e) {}
  }
  function tap() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {} }
  async function awake(on) {
    try {
      if (on && navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && session && view === 'work') awake(true); });

  /* drawing */
  const app = document.getElementById('app');
  function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(c, x, fn) { const b = el('button', c, x); b.type = 'button'; b.addEventListener('click', fn); return b; }
  /* a row that leads somewhere: a title, one line under it and an arrow */
  function linkRow(title, sub, fn) {
    const b = btn('link', '', fn), t = el('span', 'ltxt');
    t.append(el('b', '', title)); if (sub) t.append(el('small', '', sub));
    b.append(t); return b;
  }
  const exCount = n => n + (n === 1 ? ' ćwiczenie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? ' ćwiczenia' : ' ćwiczeń');
  /* the list of a workout: number, name, dose */
  function exList(ids, withLast) {
    const ul = el('ol', 'plain steps');
    ids.forEach(id => {
      const x = ex(id), li = el('li'), P = D.figures[x.fig]; li.append(el('span', '', x.n));
      // a small still drawing of the position; the stylesheet shows it in the main card of the home screen
      const box = el('i', 'fig sfig'); li.append(box);
      if (P && !filmStill(box, x.fig, x.tempo, x.film)) { const f = buildFig(P, x.n); f.draw(P[1] ? 1 : 0); f.svg.setAttribute('aria-hidden', 'true'); box.append(f.svg); }
      const ds = el('span', '', dose(x));
      // on the home screen: what was done last time on this level
      const last = withLast ? pastFor(id, lvOf(id), 1)[0] : null;
      if (last) ds.append(el('small', '', 'ostatnio ' + last.v.join(', ') + (x.u === 's' ? ' s' : '')));
      li.append(ds); ul.append(li);
    });
    return ul;
  }
  let tick = null, lastKey = '', lastDepth = 0, lastFill = null, enterT = 0;
  /* a programme change reloads the page: the new home must open at its top, not where the old page was scrolled */
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  /* the screens that make an own programme */
  const CUSTOM = window.KALISTENIKA_CUSTOM || null;
  /* EXT: the screens of ext-ui.js (first run, shared plan, plan editor, privacy). They hook in at the marked places. */
  const EXT = window.KALISTENIKA_EXT || null;
  const OWN = ['new', 'make', 'paste', 'preview'].concat(EXT ? Object.keys(EXT.views) : []);
  function clearTick() { if (tick) { clearInterval(tick); tick = null; } if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  function save() { lsSet(SKEY, session); }
  function screenKey() {
    if (view === 'hist' || view === 'pick' || OWN.includes(view)) return view;
    if (view === 'all') return 'all' + allTab;
    if (!(session && view === 'work')) return 'home';
    return 'w' + session.i + (session.rest ? 'r' : 'e');
  }
  function render() {
    clearTick(); app.textContent = '';
    if (!chosen && !OWN.includes(view)) view = 'pick';
    const k = screenKey();
    const scr = screenName();
    /* direction of travel: deeper into the app or a session slides in from the right, a way back from the left */
    const dp = screenDepth();
    app.className = (k !== lastKey ? 'enter ' + (dp < lastDepth ? 'back ' : 'fwd ') : '') + 'v-' + scr;
    lastDepth = dp;
    /* the entry classes go once the entry has played, so a turn of the phone or a resize does not replay it */
    clearTimeout(enterT); enterT = setTimeout(() => app.classList.remove('enter', 'fwd', 'back'), 1400);
    document.body.dataset.view = scr;
    lastKey = k;
    renderNav();
    if (view === 'hist') renderHist();
    else if (view === 'new') renderNew();
    else if (view === 'make') renderMake();
    else if (view === 'paste') renderPaste();
    else if (view === 'preview') renderPreview();
    else if (EXT && EXT.views[view]) EXT.views[view](API);
    else if (view === 'pick') renderPick();
    else if (view === 'all') renderAll();
    else if (session && view === 'work') renderWorkout();
    else renderHome();
  }
  function screenDepth() {
    if (view === 'pick') return 0;
    if (session && view === 'work') return 10 + session.i;
    return view === 'home' ? 1 : 2;
  }
  /* which screen is on: the layout and the navigation depend on it */
  function screenName() {
    if (view === 'hist' || view === 'pick' || view === 'all' || OWN.includes(view)) return view;
    if (!(session && view === 'work')) return 'home';
    const n = W[session.t].ex.length;
    return session.i === 0 ? 'warm' : session.i > n ? (stretchDue() ? 'stretch' : 'end') : session.rest ? 'rest' : 'ex';
  }
  /* The navigation lives outside the screens: a sidebar on a wide window, a bar at the bottom edge on a phone or a tablet.
     It lists the programmes, the three places of the app and the look. In a workout the bottom bar gives way to the main button. */
  const navEl = document.getElementById('nav');
  const ICON = {
    home: 'M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
    all: 'M4 6h16M4 12h16M4 18h10',
    hist: 'M5 20V10m7 10V4m7 16v-7',
    gear: 'M4 7h9m4 0h3M4 17h3m4 0h9M15 4.5v5M9 14.5v5',
    close: 'M6 6l12 12M18 6 6 18',
    up: 'M6 14l6-6 6 6',
    down: 'M6 10l6 6 6-6'
  };
  function icon(k) { const s = sv('svg', { class: 'ico', viewBox: '0 0 24 24', 'aria-hidden': 'true' }); s.append(sv('path', { d: ICON[k] })); return s; }
  function jump(v) {
    if (v === 'home') { if (view === 'home') { scrollTo(0, 0); return; } goHome(); return; }
    if (v === 'all' && !W[allTab]) allTab = nextT();
    if (view !== 'home') { view = v; try { history.replaceState({ v: v }, ''); } catch (e) {} render(); scrollTo(0, 0); return; }
    go(v);
  }
  function renderNav() {
    if (!navEl) return;
    navEl.textContent = '';
    navEl.hidden = !chosen;
    if (!chosen) return;
    const brand = el('div', 'brand'), mark = el('span', 'mark'); mark.append(sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }));
    mark.firstChild.append(sv('path', { d: 'M8 19V5h9M8 12h6' }));
    const bt = el('span', 'btxt'); bt.append(el('b', '', 'Forma'), el('small', '', 'trening w domu'));
    brand.append(mark, bt); navEl.append(brand);
    const pl = el('div', 'navgroup progs'); pl.append(el('span', 'navlbl', 'Programy'));
    PLANS.forEach(p => {
      const b = btn('prog', '', () => { if (p !== D) usePlan(p); else jump('home'); }), th = el('span', 'pthumb fig'), P = p.figures && p.figures[p.cover];
      if (P) { const f = buildFig(P, p.title); f.draw(P[1] ? 1 : 0); th.append(f.svg); }
      const t = el('span', 'ptxt2'); t.append(el('b', '', p.short || p.title)); if (p.tagline) t.append(el('small', '', p.tagline));
      b.append(th, t); if (p === D) b.setAttribute('aria-current', 'true'); b.dataset.plan = p.id; pl.append(b);
    });
    if (CUSTOM) { const nb = btn('prog add', '', () => { if (view === 'new') return; if (view !== 'home') goHome(); go('new'); }), pi = el('span', 'pthumb plus', '+'), nt = el('span', 'ptxt2'); nt.append(el('b', '', 'Nowy program'), el('small', '', 'Kreator albo plan z czatu')); nb.append(pi, nt); pl.append(nb); }
    navEl.append(pl);
    const cur = view === 'hist' ? 'hist' : view === 'all' ? 'all' : 'home';
    const places = el('div', 'navgroup places');
    [['home', session && view !== 'work' ? 'Start' : 'Start'], ['all', 'Ćwiczenia'], ['hist', 'Historia']].forEach(o => {
      const b = btn('place', '', () => jump(o[0])); b.append(icon(o[0]), el('span', '', o[1]));
      if (o[0] === cur) b.setAttribute('aria-current', 'page'); b.dataset.go = o[0]; places.append(b);
    });
    navEl.append(places);
    const foot = el('div', 'navgroup navfoot'), gr = btn('place', '', openSettings); gr.append(icon('gear'), el('span', '', 'Ustawienia')); foot.append(gr, el('span', 'navlbl', 'Wygląd'), lookSeg('Jak w systemie'));
    navEl.append(foot);
  }
  const TK = 'kalistenika-wyglad-v1';
  function lookSeg(autoName) {
    const ls = el('div', 'seg look'), cur = lsGet(TK) || 'auto';
    ls.setAttribute('role', 'group'); ls.setAttribute('aria-label', 'Wygląd aplikacji');
    [['auto', autoName], ['light', 'Jasny'], ['dark', 'Ciemny']].forEach(o => { const b = btn('', o[1], () => { lsSet(TK, o[0]); if (window.kalApplyTheme) window.kalApplyTheme(); const sh = document.querySelector('dialog.setsheet'); render(); if (sh) openSettings(); }); b.setAttribute('aria-pressed', o[0] === cur); ls.append(b); });
    return ls;
  }
  /* two columns on a wide window, one column in the usual order on a phone: every part gets its place in that order */
  function cols(cls) {
    const c = el('div', 'cols ' + (cls || '')), a = el('div', 'pane main'), b = el('div', 'pane side');
    c.append(a, b);
    return { box: c, main: a, side: b, put: (pane, n, ...items) => { items.forEach(it => { if (it) { it.style.order = n; pane.append(it); } }); } };
  }
  function go(v) { view = v; try { if (!(history.state && history.state.v === v)) history.pushState({ v: v }, ''); } catch (e) {} render(); scrollTo(0, 0); }
  function goHome() { view = 'home'; try { if (history.state && history.state.v) { history.back(); return; } } catch (e) {} render(); scrollTo(0, 0); }
  addEventListener('popstate', () => { view = (EXT && EXT.back && EXT.back(API)) || 'home'; render(); scrollTo(0, 0); });
  /* a workout may end with stretching: its own step between the last exercise and the summary */
  function stretchDue() { const w = W[session.t]; return !!(w.stretch && w.stretch.length && !session.str); }
  function stepLabel() { const n = W[session.t].ex.length; return session.i === 0 ? (W[session.t].warmTitle || 'Rozgrzewka').toLowerCase() : session.i > n ? (stretchDue() ? 'rozciąganie' : 'podsumowanie') : 'ćwiczenie ' + session.i + ' z ' + n; }

  const NS = 'http://www.w3.org/2000/svg';
  function sv(t, a) { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; }
  let raf = 0, figOn = lsGet(FKEY);
  if (figOn == null) figOn = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* The figure: every limb is drawn twice (a darker copy below, a lighter one on top), the far
     arm and leg are darker, and a mat and a shadow sit under it. That is the whole 3D effect. */
  /* an exercise whose level has a rendered film shows a small still of it where a small drawing would stand (film3d.js) */
  function filmStill(box, key, tempo, level) { const i = window.FORMA_FILM3D && window.FORMA_FILM3D.still && window.FORMA_FILM3D.still(key, tempo, level); if (i) { box.classList.add('f3box'); box.append(i); } return !!i; }
  function buildFig(P, label) {
    const A = P[0], B = P[1];
    const moves = !!(B && A.l.length === B.l.length && A.l.every((l, i) => l.p.length === B.l[i].p.length));
    const svg = sv('svg', { viewBox: '0 -8 120 81', role: 'img', 'aria-label': 'Ludzik pokazuje ćwiczenie: ' + label });
    const defs = sv('defs', {}), rg = sv('radialGradient', { id: 'figHead', cx: '36%', cy: '30%', r: '78%' });
    rg.append(sv('stop', { class: 'hs0', offset: '0' }), sv('stop', { class: 'hs1', offset: '1' })); defs.append(rg);
    const shadow = sv('ellipse', { class: 'shadow', cx: 60, cy: 67.5, rx: 30, ry: 2.8 });
    svg.append(defs, sv('polygon', { class: 'mat', points: '13,60 107,60 119,72 1,72' }), shadow);
    const parts = A.l.map(l => {
      const u = sv('polyline', { class: 'u k-' + l.k }), t = sv('polyline', { class: 't k-' + l.k });
      svg.append(u, t); return [u, t];
    });
    const hu = sv('circle', { class: 'hu', r: 6.5 }), head = sv('circle', { class: 'head', r: 6.2, fill: 'url(#figHead)' });
    svg.append(hu, head);
    const mix = (x, y, k) => x + (y - x) * k;
    const draw = k => {
      let lo = 1e9, hi = -1e9;
      A.l.forEach((l, i) => {
        const q = moves ? B.l[i].p : l.p, pts = l.p.map((v, j) => mix(v, q[j], k));
        if (l.k !== 'band' && l.k !== 'prop') for (let j = 0; j < pts.length; j += 2) { lo = Math.min(lo, pts[j]); hi = Math.max(hi, pts[j]); }
        const s = pts.map(v => v.toFixed(1)).join(' ');
        parts[i][0].setAttribute('points', s); parts[i][1].setAttribute('points', s);
      });
      const hb = moves ? B.h : A.h, hx = mix(A.h[0], hb[0], k).toFixed(1), hy = mix(A.h[1], hb[1], k).toFixed(1);
      hu.setAttribute('cx', hx); hu.setAttribute('cy', hy); head.setAttribute('cx', hx); head.setAttribute('cy', hy);
      shadow.setAttribute('cx', ((lo + hi) / 2).toFixed(1)); shadow.setAttribute('rx', Math.max(8, (hi - lo) / 2 * 0.95).toFixed(1));
    };
    draw(0);
    return { svg: svg, draw: draw, moves: moves };
  }
  PLANS.forEach(p => { p.buildFig = buildFig; });
  function figure(key, label, tempo, mirror, level) {
    const P = D.figures[key]; if (!P) return null;
    /* an exercise with a rendered film (film3d.js) shows it in the drawing's place */
    const F3 = window.FORMA_FILM3D && window.FORMA_FILM3D.build(key, tempo, { level: level, mirror: mirror, label: label, cap: P[0].cap || '', on: () => figOn, set: v => { figOn = v; lsSet(FKEY, figOn); } });
    if (F3) return F3;
    const A = P[0], B = P[1], box = el('div', 'fig' + (mirror ? ' mirror' : '')), f = buildFig(P, label);
    // a low figure (lying, kneeling) leaves the top of the drawing empty: crop it, so the figure is drawn larger in the same space.
    // The highest point is taken from every pose, so a limb that rises in the second pose is never cut.
    let top = 99;
    (f.moves ? [A, B] : [A]).forEach(F => { top = Math.min(top, F.h[1] - 6.2); F.l.forEach(l => { for (let j = 1; j < l.p.length; j += 2) top = Math.min(top, l.p[j]); }); });
    top = Math.floor(Math.min(top - 9, 30));
    if (top > 0) f.svg.setAttribute('viewBox', '0 ' + top + ' 120 ' + (73 - top));
    const cap = el('div', 'figcap', A.cap || '');
    box.append(f.svg, cap);
    if (!f.moves) { if (!A.cap) cap.hidden = true; return box; }
    const tp = (tempo && tempo.length === 4 ? tempo : [1.15, 0.35, 1.15, 0.35]).map(v => v * 1000);
    const T = tp[0] + tp[1] + tp[2] + tp[3]; let t0 = 0;
    // The drawing moves at the pace the exercise is meant to be done, so the pace is also written out: nobody has to guess whether it is a hint.
    const sec = v => String(Math.max(1, Math.round(v / 500) / 2)).replace('.', ',') + '\u00a0s';
    const parts = ['ruch ' + sec(tp[0])]; if (tp[1] >= 800) parts.push('zatrzymanie ' + sec(tp[1])); parts.push('powr\u00f3t ' + sec(tp[2])); if (tp[3] >= 800) parts.push('zatrzymanie ' + sec(tp[3]));
    const pace = el('p', 'figtempo', 'Jedno powt\u00f3rzenie trwa oko\u0142o ' + Math.max(1, Math.round(T / 1000)) + '\u00a0s. ' + (tempo && tempo.length === 4 ? parts.join(', ').replace(/^./, c => c.toUpperCase()) + '. ' : '') + 'Rysunek pokazuje to tempo.');
    const show = k => { f.draw(k); cap.textContent = (k < 0.5 ? A.cap : B.cap) || (k < 0.5 ? B.cap : A.cap) || ''; };
    const frame = now => {
      const u = (now - t0) % T;
      const k = u < tp[0] ? u / tp[0] : u < tp[0] + tp[1] ? 1 : u < tp[0] + tp[1] + tp[2] ? 1 - (u - tp[0] - tp[1]) / tp[2] : 0;
      show((1 - Math.cos(Math.PI * k)) / 2); raf = requestAnimationFrame(frame);
    };
    const tg = btn('figbtn', '', () => { figOn = !figOn; lsSet(FKEY, figOn); set(); });
    const set = () => {
      tg.textContent = figOn ? 'Zatrzymaj ruch' : 'Pokaż ruch'; tg.setAttribute('aria-pressed', figOn);
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (figOn) { t0 = performance.now(); raf = requestAnimationFrame(frame); } else show(1);
    };
    f.svg.addEventListener('click', () => tg.click());
    box.append(tg, pace); set();
    return box;
  }

  /* the cats of a plan that has them. One peeks over the top edge of a card; after a finished set one or two run across the screen once. */
  function svgOf(cls, box, parts) {
    const svg = sv('svg', { class: cls, viewBox: box, 'aria-hidden': 'true' });
    parts.forEach(q => svg.append(sv(q[0], q[1]))); return svg;
  }
  const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / DAY);
  /* a plan may bring photographs: one a day behind the title of its home screen, the next one over the summary */
  function photo(shift) {
    const L = D.photos; if (!L || !L.length) return null;
    const f = L[(dayNo() + shift) % L.length], im = el('img', 'photo');
    im.src = f.src; im.alt = ''; im.decoding = 'async'; if (f.at) im.style.objectPosition = f.at;
    im.addEventListener('error', () => { const h = im.parentNode; im.remove(); if (h) h.classList.remove('photohead'); });
    return im;
  }
  /* a short film behind the programme's name: it plays once per visit, without sound, and stays on its last frame.
     With reduced motion, data saving, or after it has played, the last frame is shown as a picture. */
  function film() {
    const V = D.video; if (!V || !V.src || !V.still) return null;
    // a phone held upright gets the cut made for it: the same shots, framed around the person
    const v = V.tall && V.tall.src && V.tall.still && matchMedia('(max-width:699px) and (orientation:portrait)').matches ? Object.assign({}, V.tall, { at: V.tall.at || '50% 50%' }) : V;
    const key = 'kalistenika-film-' + D.id;
    let seen = false; try { seen = !!sessionStorage.getItem(key); } catch (e) {}
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
    const still = () => {
      const im = el('img', 'photo'); im.src = v.still; im.alt = ''; im.decoding = 'async'; if (v.at) im.style.objectPosition = v.at;
      im.addEventListener('error', () => { const h = im.parentNode; im.remove(); if (h) h.classList.remove('photohead', 'kino'); });
      return im;
    };
    if (seen || calm) return still();
    const vid = document.createElement('video'); vid.className = 'photo';
    vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.autoplay = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true'); vid.tabIndex = -1;
    if (v.poster) vid.poster = v.poster; if (v.at) vid.style.objectPosition = v.at;
    vid.addEventListener('playing', () => { try { sessionStorage.setItem(key, '1'); } catch (e) {} });
    vid.addEventListener('error', () => { if (vid.parentNode) vid.replaceWith(still()); });
    vid.src = v.src;
    return vid;
  }
  /* only the part above the edge is drawn, and the paws hang over it, so the cat reads as sitting behind the card */
  function peek(card, side) {
    card.classList.add('haspeek');
    const c = svgOf('cat peek ' + (side ? 'pl' : 'pr'), '0 0 56 32', [
      ['polygon', { class: 'c-fill c-ear', points: '11,15 12,2 23,8' }], ['polygon', { class: 'c-fill c-ear2', points: '45,15 44,2 33,8' }],
      ['path', { class: 'c-fill', d: 'M9 26 V21 a19 15 0 0 1 38 0 V26 z' }],
      ['ellipse', { class: 'c-eye', cx: 21, cy: 19, rx: 2.6, ry: 2.8 }], ['ellipse', { class: 'c-eye', cx: 35, cy: 19, rx: 2.6, ry: 2.8 }],
      ['ellipse', { class: 'c-pup', cx: 21, cy: 19, rx: 0.9, ry: 2.1 }], ['ellipse', { class: 'c-pup', cx: 35, cy: 19, rx: 0.9, ry: 2.1 }],
      ['rect', { class: 'c-paw', x: 12, y: 22.5, width: 9, height: 8.5, rx: 4.2 }], ['rect', { class: 'c-paw', x: 35, y: 22.5, width: 9, height: 8.5, rx: 4.2 }],
      ['path', { class: 'c-toe', d: 'M15 27.5 v2.5 M18 27.5 v2.5 M38 27.5 v2.5 M41 27.5 v2.5' }]
    ]);
    card.append(c);
  }
  /* a galloping cat in two poses that alternate: stretched out in the air, then gathered with the legs under the belly */
  function runner(cls, fur) {
    const svg = sv('svg', { class: 'cat run ' + cls, viewBox: '0 0 92 52', 'aria-hidden': 'true' });
    if (fur) svg.style.setProperty('--c', fur);
    const pose = (name, o) => {
      const g = sv('g', { class: name });
      const add = (t, a) => g.append(sv(t, a));
      add('path', { class: 'c-leg far', d: o.hf }); add('path', { class: 'c-leg far', d: o.ff });
      add('path', { class: 'c-tail', d: o.tail });
      add('path', { class: 'c-fill', d: o.body });
      add('path', { class: 'c-belly', d: o.belly });
      o.stripes.forEach(d => add('path', { class: 'c-stripe', d: d }));
      add('path', { class: 'c-leg', d: o.hn }); add('path', { class: 'c-leg', d: o.fn });
      add('path', { class: 'c-sock', d: o.hs }); add('path', { class: 'c-sock', d: o.fs });
      const [hx, hy] = o.head;
      add('polygon', { class: 'c-fill', points: [hx - 6.5, hy - 4, hx - 5, hy - 13, hx - 0.5, hy - 7].join(' ') });
      add('polygon', { class: 'c-fill', points: [hx + 1, hy - 7, hx + 5.5, hy - 13, hx + 7, hy - 3].join(' ') });
      add('polygon', { class: 'c-inear', points: [hx + 2.6, hy - 7, hx + 5, hy - 10.6, hx + 5.8, hy - 5.4].join(' ') });
      add('ellipse', { class: 'c-fill', cx: hx, cy: hy, rx: 8.6, ry: 7.6 });
      add('ellipse', { class: 'c-belly', cx: hx + 5.2, cy: hy + 3, rx: 3.6, ry: 2.8 });
      add('ellipse', { class: 'c-eye', cx: hx + 3.4, cy: hy - 1.4, rx: 1.7, ry: 2 });
      add('ellipse', { class: 'c-pup', cx: hx + 3.9, cy: hy - 1.4, rx: .8, ry: 1.7 });
      add('path', { class: 'c-nose', d: 'M' + (hx + 7.6) + ' ' + (hy + 1.6) + ' l1.8 -.2 l-.9 1.4 z' });
      add('path', { class: 'c-whisk', d: 'M' + (hx + 6) + ' ' + (hy + 3.2) + ' l6 -1.4 M' + (hx + 6) + ' ' + (hy + 4) + ' l6 .8' });
      return g;
    };
    svg.append(
      pose('p1', { head: [72, 17], tail: 'M20 23 C12 22 6 18 3 11', body: 'M17 24 C18 15 38 12 56 14 C66 15 70 22 64 28 C50 34 26 33 18 29 Z', belly: 'M26 30 C36 33 50 33 60 29 C50 31 36 31 26 30 Z',
        stripes: ['M30 15 l-1.5 6', 'M38 14 l-1.5 7', 'M46 14 l-1 6.5'], hn: 'M22 27 L11 33 L3 35', hf: 'M25 28 L16 37 L9 40', fn: 'M58 26 L70 31 L80 30', ff: 'M55 27 L65 36 L74 37', hs: 'M7 34 L3 35', fs: 'M76 30.4 L80 30' }),
      pose('p2', { head: [67, 21], tail: 'M21 22 C13 17 12 9 16 3', body: 'M19 26 C20 11 42 7 54 13 C63 17 65 25 59 30 C46 35 28 35 20 31 Z', belly: 'M27 32 C36 35 48 35 56 31 C48 33 36 33 27 32 Z',
        stripes: ['M30 12 l-1 6.5', 'M38 10 l-.5 7', 'M46 11 l.5 6.5'], hn: 'M25 30 L36 38 L46 39', hf: 'M23 30 L31 40 L40 43', fn: 'M55 29 L47 37 L41 41', ff: 'M57 29 L54 39 L49 44', hs: 'M42 38.6 L46 39', fs: 'M44 39 L41 41' })
    );
    return svg;
  }
  let lastRun = -1;
  const FURS = ['', '#c9772b', '#7d7f86', '#2a2622'];
  function catRun() {
    try {
      if (!D.cat || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      document.querySelectorAll('.catrun').forEach(e => e.remove());
      let k = Math.floor(Math.random() * 4); if (k === lastRun) k = (k + 1) % 4; lastRun = k;
      // 0: one cat, 1: a cat with a kitten behind it, 2: a cat after a ball of yarn, 3: one cat the other way
      const lane = el('div', 'catrun' + (k === 3 ? ' back' : '')), fur = FURS[Math.floor(Math.random() * FURS.length)];
      if (k === 2) lane.append(svgOf('cat yarn', '0 0 20 20', [['circle', { class: 'y-ball', cx: 10, cy: 10, r: 8 }], ['path', { class: 'y-line', d: 'M4 8 q6 -5 12 0 M3 12 q7 5 14 -1 M8 3 q-3 7 2 14' }]]));
      lane.append(runner('', fur));
      if (k === 1) lane.append(runner('second', FURS[(FURS.indexOf(fur) + 1) % FURS.length]));
      // the cats run along the top edge of the bottom bar, whatever its height on this screen
      const dk = document.querySelector('.dock'); if (dk) lane.style.bottom = Math.max(0, Math.round(innerHeight - dk.getBoundingClientRect().top) + 1) + 'px';
      // beside the sidebar, never over it
      lane.style.left = (navEl && getComputedStyle(navEl).position === 'sticky' ? Math.round(navEl.getBoundingClientRect().right) : 0) + 'px';
      document.body.append(lane);
      setTimeout(() => lane.remove(), 3400);
    } catch (e) {}
  }

  function spark(v) {
    const lo = Math.min(...v), hi = Math.max(...v), n = v.length, W0 = 96, H0 = 30;
    const svg = sv('svg', { class: 'spark', viewBox: '0 0 ' + W0 + ' ' + H0, role: 'img', 'aria-label': 'Wykres postępu' });
    const pt = (y, i) => [4 + i * (W0 - 8) / (n - 1), hi === lo ? H0 / 2 : H0 - 4 - (y - lo) / (hi - lo) * (H0 - 8)];
    const p = v.map(pt);
    svg.append(sv('polyline', { points: p.map(q => q.join(',')).join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    const last = p[p.length - 1]; svg.append(sv('circle', { cx: last[0], cy: last[1], r: 3, fill: 'currentColor' }));
    return svg;
  }

  /* home */
  function renderHome() {
    const n = nextT();
    /* The top of a phone: the current programme, which opens the list of all of them, and the settings. On a wide
       window the side panel does both, so this bar is hidden there. */
    const bar = el('div', 'topbar');
    const sw = btn('progsw', '', openPlans), swt = el('span', 'ptxt2'), sth = el('span', 'pthumb fig'), SP = D.figures && D.figures[D.cover];
    if (SP) { const f = buildFig(SP, D.title); f.draw(SP[1] ? 1 : 0); f.svg.setAttribute('aria-hidden', 'true'); sth.append(f.svg); }
    swt.append(el('small', '', 'Program'), el('b', '', D.short || D.title));
    sw.append(sth, swt, el('span', 'chev')); sw.setAttribute('aria-haspopup', 'dialog'); sw.setAttribute('aria-label', 'Program: ' + (D.short || D.title) + '. Zmień program');
    const gear = btn('iconbtn', '', openSettings); gear.setAttribute('aria-label', 'Ustawienia'); gear.title = 'Ustawienia'; gear.append(icon('gear'));
    bar.append(sw, gear); app.append(bar);
    const head = el('header', 'pagehead'), hx = el('div', 'headtxt'); hx.append(el('span', 'eyebrow', 'Program'), el('h1', '', D.title), el('p', 'lead', D.lead));
    head.append(hx); app.append(head);
    if (flash) { app.append(el('p', 'flash', flash)); flash = ''; }
    const L = cols('home');
    app.append(L.box);
    // under the main card: a narrow column (regularity, links, settings) and a wide one with the texts; on a phone both are part of the one column
    const zs = el('div', 'homeside'), zi = el('div', 'homeinfo'); L.side.append(zs, zi);
    const wide = matchMedia('(min-width:900px)').matches;
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    /* The main card has two parts. The first one is the film or a photograph with the name of what is next and the start
       button on it; the second one is what belongs to it (the exercises as tiles: a row that scrolls sideways on a phone,
       a grid beside the picture on a wide window). */
    const card = el('section', 'card hero'), hm = el('div', 'heromain'), hs2 = el('div', 'heroside');
    const top = (eyebrow, title, lines, figOf, start) => {
      const t = el('div', 'herotop'), tx = el('div', 'headtxt');
      tx.append(el('span', 'eyebrow', eyebrow), el('div', 'big' + (String(title).length > 11 ? ' long' : ''), title));
      const fl = lines.filter(Boolean); if (fl.length) tx.append(el('p', 'factline', fl.join(' · ')));
      const fm = film(), ph = fm || photo(0);
      if (ph) { t.classList.add('photohead'); if (fm) t.classList.add('kino'); t.append(ph); }
      // a programme without pictures shows the first exercise drawn above the name
      const HP = !ph && figOf && D.figures[ex(figOf.ex[0]).fig];
      if (HP) { const art = el('div', 'fig heroart'), hf = buildFig(HP, figOf.name); hf.draw(HP[1] ? 1 : 0); hf.svg.setAttribute('aria-hidden', 'true'); art.append(hf.svg); t.append(art); }
      // the start button sits on the picture, under the name
      t.append(tx, start);
      return t;
    };
    const factsOf = w => { const f = el('dl', 'facts'); [['Kiedy', w.when], ['Jak często', w.freq]].forEach(r => { if (r[1]) f.append(el('dt', '', r[0]), el('dd', '', r[1])); }); return f.childNodes.length ? f : null; };
    if (session) {
      hm.append(top('Trening w toku', W[session.t].name, ['Zatrzymany na: ' + stepLabel() + '.'], W[session.t], btn('primary', 'Wróć do treningu', () => { audioOn(); awake(true); go('work'); })));
      let armed = false;
      const drop = btn('ghost quiet', 'Porzuć ten trening', () => {
        if (!armed) { armed = true; drop.textContent = 'Na pewno? Wyniki z niego przepadną. Stuknij ponownie'; return; }
        session = null; lsSet(SKEY, null); awake(false); render();
      });
      hs2.append(drop); card.classList.add('going');
    } else if (PICKS) {
      const w = W[n];
      hm.append(top(FREE ? 'Wybierz sesję' : 'Twój etap', cap(w.sub), [POS ? 'około ' + estMin(w) + ' minut' : '', exCount(w.ex.length)], w, btn('primary', startLbl(w), () => startW(n))));
      const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', FREE ? 'Sesja' : 'Etap');
      ORDER.forEach(k => { const b = btn('', W[k].name, () => { if (k === n) return; lsSet(EKEY, k); tap(); render(); }); b.setAttribute('aria-pressed', k === n); seg.append(b); });
      hm.append(seg, el('p', 'hint', FREE ? 'Stuknij sesję, żeby zobaczyć, co w niej jest. Za każdym razem możesz wybrać inną.' : 'Stuknij etap, żeby zobaczyć go i wybrać. Zostajesz przy jednym, aż przyjdzie pora na następny.'));
      const facts = factsOf(w); if (facts) hm.append(facts);
      hs2.append(exList(w.ex, true));
      if (w.next) { const nx = el('p', 'muted'); nx.append(el('b', '', 'Co dalej: '), w.next); hs2.append(nx); }
    } else {
      const w = W[n];
      hm.append(top('Teraz w kolejce', w.name, [cap(w.sub), exCount(w.ex.length), POS ? 'około ' + estMin(w) + ' minut' : ''], w, btn('primary', startLbl(w), () => startW(n))));
      const facts = factsOf(w); if (facts) hm.append(facts);
      hs2.append(exList(w.ex, true));
    }
    card.append(hm, hs2); L.put(L.main, 1, card);
    /* what else can be started: the other sessions as small cover cards in a row that scrolls sideways when they do not fit, then the catalogue */
    const more = el('nav', 'more'); more.setAttribute('aria-label', 'Więcej');
    const others = !session && !PICKS ? ORDER.filter(k => k !== n) : [];
    if (others.length) {
      const row = el('div', 'sessrow'), shown = new Set(W[n].ex.map(id => ex(id).fig));
      // the built-in programmes have a photograph for every session: [file, the part that must stay in view]
      const COVERS = { 'sila.a': '50% 36%', 'sila.b': '50% 60%', 'sila.c': '50% 66%', 'rozciaganie.a': '40% 56%', 'rozciaganie.b': '50% 16%', 'rozciaganie.c': '60% 42%', 'rozciaganie.gora': '50% 34%' };
      others.forEach(k => {
        // each cover shows an exercise of its own: the first one of the session that neither the workout above nor another cover has
        const w = W[k], b = btn('sesscard', '', () => startW(k)), art = el('span', 'fig scover'), t = el('span', 'ltxt');
        const xs = w.ex.map(id => ex(id)).filter(x => D.figures[x.fig]), x = xs.find(x => !shown.has(x.fig)) || xs[0], P = x && D.figures[x.fig]; if (x) shown.add(x.fig);
        const at = COVERS[D.id + '.' + k];
        if (at) {
          const im = el('img', 'scphoto'); im.src = 'zdjecia/' + D.id + '-' + k + '.jpg'; im.alt = ''; im.decoding = 'async'; im.style.objectPosition = at;
          b.classList.add('photo'); b.append(im); row.classList.add('photos');
        } else if (P && !filmStill(art, x.fig, x.tempo, x.film)) { const f = buildFig(P, w.name); f.draw(P[1] ? 1 : 0); f.svg.setAttribute('aria-hidden', 'true'); art.append(f.svg); }
        t.append(el('b', '', startLbl(w)), el('small', '', cap(w.sub) + ', ' + exCount(w.ex.length)));
        if (!at) b.append(art);
        b.append(t); row.append(b);
      });
      more.append(el('h2', '', 'Poza kolejką'), row);
    }
    more.append(linkRow('Wszystkie ćwiczenia', 'Opisy, poziomy trudności i przerwy', () => { allTab = n; go('all'); }));
    L.put(zs, 3, more);
    const hs = el('section', 'card');
    hs.append(el('h2', '', 'Twoja regularność'));
    if (!hist.length) { hs.append(tiles(), calendar(1), el('p', 'muted', 'Po pierwszym treningu zobaczysz tu swój kalendarz. Data zapisuje się sama.')); }
    else {
      hs.append(tiles(), calBlock(2));
      const r = hist[0];
      hs.append(el('p', 'muted', 'Ostatnio: ' + W[r.t].name + ', ' + longDay(r.ts) + '.'));
      // a calm reminder with the button right there: after three workouts without any copy, or when the last copy is over a month old
      const bk = lsGet(BKEY);
      if (bk ? (Date.now() - bk > 30 * DAY && r.ts > bk) : hist.length >= 3) {
        const rm = el('div', 'remind'); rm.append(el('span', '', bk ? 'Ostatnia kopia wyników ma ponad miesiąc.' : 'Wyniki są zapisane tylko w tej przeglądarce.'), btn('ghost small', 'Zapisz kopię', exportData)); hs.append(rm);
      }
    }
    const hl = linkRow('Historia i kopia zapasowa', 'Wyniki, postępy i Twoje uwagi', () => go('hist')); hl.classList.add('inset');
    hs.append(hl);
    L.put(zs, 2, hs);
    if (D.cat) { const spots = [hs, more, card].filter(Boolean), d = dayNo(); peek(spots[d % spots.length], Math.floor(d / spots.length) % 2); }
    if (D.safety) L.put(zi, 4, fold(D.safety.title, D.safety.items, wide || !hist.length, 'safety'));
    if ((D.rules || []).length) L.put(zi, 5, fold('Zasady', D.rules, wide, ''));
    if (D.custom && CUSTOM) {
      const mc = el('section', 'card own'), inp = el('input', 'field'); inp.type = 'text'; inp.maxLength = 40; inp.value = D.title; inp.setAttribute('aria-label', 'Nazwa programu');
      const row = el('div', 'row');
      const say = el('p', 'muted'); say.setAttribute('role', 'status');
      row.append(btn('ghost', 'Zmień nazwę', () => {
        if (!inp.value.replace(/[<>\s]/g, '')) { say.textContent = 'Wpisz nazwę programu, zanim ją zmienisz.'; inp.value = D.title; inp.focus(); return; }
        if (inp.value.trim() === D.title) { say.textContent = 'Program ma już taką nazwę.'; return; }
        if (CUSTOM.rename(D.id, inp.value)) location.reload(); else say.textContent = 'Nie udało się zapisać nazwy. Sprawdź, czy przeglądarka ma wolne miejsce na dane.';
      }));
      let armed = false;
      const del = btn('ghost quiet', 'Usuń program', () => {
        if (!armed) { armed = true; del.textContent = 'Na pewno? Znikną też jego wyniki. Stuknij ponownie'; return; }
        CUSTOM.remove(D.id); lsSet(PKEY, (PLANS.find(isRoot) || PLANS[0]).id); location.reload();
      });
      row.append(del);
      mc.append(el('h2', '', 'Ten program'), el('p', 'muted', D.from === 'import' ? 'Własny program wczytany z rozmowy z czatem.' : D.from === 'kopia' ? 'Twoja wersja gotowego programu.' : D.from === 'link' ? 'Własny program dodany z linku.' : D.from === 'edytor' ? 'Własny program ułożony ręcznie.' : 'Własny program ułożony w kreatorze.'), inp, row, say);
      L.put(zs, 5, mc);
      if (EXT && EXT.ownCard) EXT.ownCard(API, mc, row);
    }
    if (EXT && EXT.home) EXT.home(API, { L: L, side: zs, info: zi, regular: hs });
  }
  /* A sheet: a panel over the page, from the bottom on a phone. It closes on its button, on a tap outside and on Escape. */
  function sheet(title, cls, fill) {
    const old = document.querySelector('dialog.sheet'); if (old) old.remove();
    const d = el('dialog', 'sheet ' + cls), hd = el('div', 'sheethead'), x = btn('iconbtn', '', () => d.close());
    x.setAttribute('aria-label', 'Zamknij'); x.append(icon('close'));
    hd.append(el('h2', '', title), x); d.append(hd); d.setAttribute('aria-label', title);
    const body = el('div', 'sheetbody'); fill(body, d); d.append(body);
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    /* on a phone the sheet follows the finger: pulled down from its head by a quarter of its height, it closes */
    let y0 = null, dy = 0;
    hd.addEventListener('touchstart', e => { if (e.touches.length === 1) { y0 = e.touches[0].clientY; dy = 0; d.style.transition = 'none'; } }, { passive: true });
    hd.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); d.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    const drop = () => {
      if (y0 === null) return; y0 = null; d.style.transition = 'transform .2s ease';
      if (dy > Math.max(70, d.offsetHeight / 4)) { d.style.transform = 'translateY(100%)'; setTimeout(() => d.close(), 180); } else d.style.transform = '';
    };
    hd.addEventListener('touchend', drop); hd.addEventListener('touchcancel', drop);
    document.body.append(d);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    /* the dialog itself takes focus, so no ring lands on the close button after a tap */
    d.tabIndex = -1; try { d.focus({ preventScroll: true }); } catch (e) {}
    return d;
  }
  /* every programme with its picture and one line about it, then the way to a new one: two taps change the programme */
  function openPlans() {
    sheet('Programy', 'plansheet', (body, d) => {
      PLANS.forEach(p => {
        const b = btn('prog', '', () => { if (p !== D) usePlan(p); else d.close(); }), th = el('span', 'pthumb fig'), P = p.figures && p.figures[p.cover];
        if (P) { const f = buildFig(P, p.title); f.draw(P[1] ? 1 : 0); f.svg.setAttribute('aria-hidden', 'true'); th.append(f.svg); }
        const t = el('span', 'ptxt2'); t.append(el('b', '', p.short || p.title)); if (p.tagline) t.append(el('small', '', p.tagline));
        b.append(th, t); if (p === D) { b.setAttribute('aria-current', 'true'); b.append(el('span', 'pill', 'Wybrany')); } b.dataset.plan = p.id; body.append(b);
      });
      if (CUSTOM) { const nb = btn('prog add', '', () => { d.close(); go('new'); }), pi = el('span', 'pthumb plus', '+'), nt = el('span', 'ptxt2'); nt.append(el('b', '', 'Nowy program'), el('small', '', 'Kreator albo plan z czatu')); nb.append(pi, nt); body.append(nb); }
    });
  }
  /* the settings of the app: for now the look, which follows the device unless one is picked here */
  function modeSeg(after) {
    const gs = el('div', 'seg modeseg'); gs.setAttribute('role', 'group'); gs.setAttribute('aria-label', 'Sposób prowadzenia rozciągania');
    [[false, 'Klikam sam'], [true, 'Prowadź mnie']].forEach(o => { const bt = btn('', o[1], () => { lsSet(GKEY, o[0]); GUIDED = POS && o[0]; TAP = POS && !GUIDED; render(); if (after) after(); }); bt.setAttribute('aria-pressed', (lsGet(GKEY) === true) === o[0]); gs.append(bt); });
    return gs;
  }
  const MODE_TXT = '„Klikam sam”: każdą pozycję zaczynasz stuknięciem i nic nie zmienia się samo. „Prowadź mnie”: aplikacja sama odlicza przerwę na przygotowanie i zaczyna pozycję.';
  function leadSeg(after) {
    const gs = el('div', 'seg'); gs.setAttribute('role', 'group'); gs.setAttribute('aria-label', 'Czas na przygotowanie przed pozycją');
    [10, 20, 30].forEach(v => { const bt = btn('', v + ' s', () => { lsSet(PKEY2, v); if (POS) LEAD = v; render(); if (after) after(); }); bt.setAttribute('aria-pressed', leadSet() === v); gs.append(bt); });
    return gs;
  }
  function openSettings() {
    sheet('Ustawienia', 'setsheet', body => {
      body.append(el('h3', '', 'Wygląd'), lookSeg('Jak w telefonie'), el('p', 'muted', 'Jasny albo ciemny wygląd aplikacji. Domyślnie taki sam jak w telefonie.'));
      body.append(el('h3', '', 'Rozciąganie'), modeSeg(openSettings), el('p', 'muted', MODE_TXT));
      if (lsGet(GKEY) === true) body.append(el('h3', '', 'Czas na przygotowanie'), leadSeg(openSettings), el('p', 'muted', 'Tyle sekund aplikacja czeka przed nową pozycją, gdy prowadzi Cię sama. W tym czasie widzisz opis i rysunek następnej pozycji.'));
      body.append(linkRow('Historia i kopia zapasowa', 'Wyniki, postępy i plik z kopią', () => { const d = body.closest('dialog'); if (d) d.close(); go('hist'); }));
      if (CUSTOM && CUSTOM.bandNames) body.append(linkRow('Moje gumy', 'Wpisz, jakie masz gumy, a zobaczysz je przy ćwiczeniach', openBands));
      if (EXT && EXT.settings) EXT.settings(API, body);
    });
  }
  /* The plans speak of five strengths, because every maker has its own colours and its own way of counting kilograms.
     Here a person says which of their bands is which, and the exercises then name that band too. */
  function openBands() {
    sheet('Moje gumy', 'setsheet', body => {
      body.append(el('p', 'muted', 'Każda firma oznacza gumy inaczej, dlatego plan podaje tylko, jak mocna ma być guma. Ułóż swoje gumy od najsłabszej do najmocniejszej i wpisz kolor albo kilogramy z opakowania. Puste pola pomiń.'));
      const names = CUSTOM.bandNames();
      ['Bardzo lekka', 'Lekka', 'Średnia', 'Mocna', 'Bardzo mocna'].forEach((t, k) => {
        const lb = el('label', 'bandrow'), inp = el('input'); lb.append(el('span', '', t), inp);
        inp.type = 'text'; inp.maxLength = 20; inp.autocomplete = 'off'; inp.placeholder = 'kolor albo kg'; inp.value = names[k + 1] || '';
        inp.addEventListener('input', () => CUSTOM.setBandName(k + 1, inp.value));
        body.append(lb);
      });
      body.append(el('p', 'muted', 'Dobra guma to taka, przy której ostatnie 2–3 powtórzenia są trudne. Gdy dobijasz do końca bez wysiłku, weź mocniejszą.'), btn('primary', 'Gotowe', () => { const d = body.closest('dialog'); if (d) d.close(); render(); }));
    });
  }
  /* a card that opens and closes on a tap */
  function fold(title, items, open, cls) {
    const d = el('details', 'card rules fold ' + cls), sm = el('summary'); d.open = open;
    sm.append(el('h2', '', title)); d.append(sm);
    const ul = el('ul'); items.forEach(t => ul.append(el('li', '', t))); d.append(ul);
    return d;
  }
  function usePlan(p) {
    lsSet(PKEY, p.id); awake(false);
    try { if (history.state && history.state.v) history.replaceState(null, ''); } catch (e) {}
    location.reload();
  }

  /* choosing a plan: the first screen of a new user. Later the tabs on the home screen do it. */
  function renderPick() {
    app.append(el('div', 'exname', 'Co chcesz ćwiczyć?'));
    app.append(el('p', 'muted', 'Wybierz program. Zmienisz go w każdej chwili u góry ekranu głównego, a wyniki każdego programu zapisują się osobno.'));
    const covers = [], grid = el('div', 'pickgrid');
    PLANS.forEach(p => {
      const c = el('section', 'card hero');
      if (p.color) { if (p.color.light) c.style.setProperty('--pl', p.color.light); if (p.color.dark) c.style.setProperty('--pd', p.color.dark); }
      // the cover: the programme's photograph, or its drawn figure when it has none or the picture does not load
      const P = p.figures[p.cover], drawn = () => { if (!P) return; const f = buildFig(P, p.title), box = el('div', 'fig cover'); box.append(f.svg); c.prepend(box); if (f.moves) covers.push(f); f.draw(1); };
      if (p.video && p.video.still) {
        const t = el('div', 'herotop photohead'), im = el('img', 'photo'); im.src = p.video.still; im.alt = ''; im.decoding = 'async'; if (p.video.at) im.style.objectPosition = p.video.at;
        // the name stands on the picture; when the picture does not load, it goes back under the drawing
        const name = el('div', 'big', p.title), tx = el('div', 'headtxt'); tx.append(name);
        im.addEventListener('error', () => { t.remove(); c.prepend(name); drawn(); });
        t.append(im, tx); c.append(t);
      } else { drawn(); c.append(el('div', 'big', p.title)); }
      c.append(el('p', 'muted', p.pick || p.lead || ''));
      if (p.safety) c.append(el('p', 'note opt', p.safety.items[0]));
      c.append(btn('primary', 'Wybieram: ' + (p.short || p.title).toLowerCase(), () => {
        if (p === D) { chosen = p.id; lsSet(PKEY, chosen); view = 'home'; render(); scrollTo(0, 0); return; }
        usePlan(p);
      }));
      grid.append(c);
    });
    if (CUSTOM) {
      const c = el('section', 'card owncard');
      c.append(el('div', 'big', 'Własny program'), el('p', 'muted', 'Ułóż plan z gotowych ćwiczeń. Kreator zada kilka pytań, a plan z rozmowy z ChatGPT wkleisz jednym ruchem.'), btn('ghost acc', 'Ułóż własny program', () => go('new')));
      grid.append(c);
    }
    app.append(grid);
    if (EXT && EXT.pick) EXT.pick(API, grid, covers);
    // one loop moves the figures of all cards
    if (covers.length && figOn) {
      const t0 = performance.now(), T = 3200;
      const frame = now => { const u = ((now - t0) % T) / T, k = u < 0.4 ? u / 0.4 : u < 0.5 ? 1 : u < 0.9 ? 1 - (u - 0.5) / 0.4 : 0; covers.forEach(f => f.draw((1 - Math.cos(Math.PI * k)) / 2)); raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    } else covers.forEach(f => f.draw(1));
  }

  /* preview: every exercise of the chosen plan, one workout or stage at a time, nothing is started or saved */
  function renderAll() {
    if (!W[allTab]) allTab = nextT();
    const w = W[allTab], figs = [];
    app.append(topNav('Podgląd'));
    app.append(el('div', 'exname', 'Wszystkie ćwiczenia'));
    app.append(el('p', 'muted', D.title + '. Stuknij ćwiczenie, żeby zobaczyć opis i poziomy trudności.'));
    if (ORDER.length > 1) {
      const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', STAGES ? 'Etap' : FREE ? 'Sesja' : 'Trening');
      ORDER.forEach(k => { const b = btn('', W[k].name, () => { if (k === allTab) return; allTab = k; tap(); render(); scrollTo(0, 0); }); b.setAttribute('aria-pressed', k === allTab); seg.append(b); });
      app.append(seg);
    }
    // roughly how long this workout takes with the levels and the rests chosen now, worked out from the plan (see plans.js)
    const est = window.KALISTENIKA_ESTIMATE ? window.KALISTENIKA_ESTIMATE_TEXT(window.KALISTENIKA_ESTIMATE(D, w, { level: lvOf, longer: !POS && restLen === 90 })) : '';
    app.append(el('p', 'muted', [w.sub, 'ćwiczeń: ' + w.ex.length, est].filter(Boolean).join(' · ')));
    const xg = el('div', 'xgrid'); app.append(xg);
    w.ex.forEach((id, i) => {
      const x = ex(id), cur = lvOf(id), d = el('details', 'card fold xrow'), sm = el('summary');
      const P = D.figures[x.fig];
      if (P) { const box = el('div', 'fig thumb'); sm.append(box); if (!filmStill(box, x.fig, x.tempo, x.film)) { const f = buildFig(P, x.n); box.append(f.svg); figs.push(f); } }
      const txt = el('div', 'xtxt');
      txt.append(el('b', '', (i + 1) + '. ' + x.n), el('small', '', dose(x) + (EX[id].levels.length > 1 ? ' · ' + x.tag.toLowerCase() : '')));
      if (x.grp || x.opt) txt.append(el('small', x.opt ? 'note opt' : '', x.opt || x.grp));
      sm.append(txt); d.append(sm);
      if (x.note) d.append(el('p', 'xnote', x.note));

      if (x.band) { const b = el('p', 'band'); b.append(el('b', '', 'Taśma: '), x.band); d.append(b); }
      if (x.gear) { const b = el('p', 'band'); b.append(el('b', '', 'Sprzęt: '), x.gear); d.append(b); }
      d.append(el('p', 'muted', 'Przerwa po serii: ' + restOf(x) + ' s'));
      if (EX[id].levels.length > 1) {
        const ul = el('ul', 'plain');
        EX[id].levels.forEach((l, j) => { const y = ex(id, j), li = el('li', j === cur ? 'cur' : ''); li.append(el('span', '', y.tag + (y.n !== EX[id].name ? ': ' + y.n : '') + (j === cur ? ' (Twój poziom)' : '')), el('span', '', dose(y))); ul.append(li); });
        d.append(ul);
      }
      xg.append(d);
    });
    // one loop moves all the small figures
    const still = () => figs.forEach(f => f.draw(f.moves ? 1 : 0));
    if (figs.some(f => f.moves) && figOn) {
      const t0 = performance.now(), T = 3000;
      const frame = now => { const u = ((now - t0) % T) / T, k = u < 0.4 ? u / 0.4 : u < 0.5 ? 1 : u < 0.9 ? 1 - (u - 0.5) / 0.4 : 0; figs.forEach(f => { if (f.moves) f.draw((1 - Math.cos(Math.PI * k)) / 2); }); raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    } else still();
  }

  /* history */
  function topNav(label, back) {
    const top = el('div', 'wtop'), r = el('div', 'wrow');
    r.append(btn('homebtn', back || '‹ Ekran główny', goHome), el('span', '', label));
    top.append(r); return top;
  }
  function renderHist() {
    app.append(topNav('Historia'));
    app.append(el('div', 'exname', 'Historia treningów'));
    if (flash) { app.append(el('p', 'flash', flash)); flash = ''; }
    const L = cols('hist');
    if (!hist.length) { const e = el('section', 'card empty'); e.append(el('h2', '', 'Jeszcze nic tu nie ma'), el('p', 'muted', 'Każdy zakończony trening trafia tu sam, z datą i wynikami.')); app.append(e); }
    else {
      const sc = el('section', 'card');
      sc.append(tiles(), calBlock(5, (STAGES ? 'Cyfra w kalendarzu to zrobiony etap.' : FREE ? 'Litera w kalendarzu to zrobiona sesja.' : 'Litera w kalendarzu to zrobiony trening.') + ' Dzisiejszy dzień ma obwódkę.'));
      L.put(L.side, 1, sc);
    }
    const prog = el('section', 'card'); prog.append(el('h2', '', 'Postępy'));
    let any = false;
    Object.keys(EX).forEach(id => {
      const lv = lvOf(id), pts = [];
      for (const r of hist) { const v = nums(r.reps[id]); if (v.length && rowLv(r, id) === lv) pts.unshift(v.reduce((a, b) => a + b, 0)); }
      if (pts.length < 2) return;
      any = true;
      const x = ex(id), row = el('div', 'prow'), d = pts[pts.length - 1] - pts[0];
      const txt = el('div', 'ptxt'); txt.append(el('span', '', x.n), el('small', '', 'suma serii: ' + pts[0] + ' → ' + pts[pts.length - 1] + (x.u === 's' ? ' s' : '') + (d > 0 ? ' (+' + d + ')' : '')));
      row.append(txt, spark(pts.slice(-12))); prog.append(row);
    });
    app.append(L.box);
    if (any) L.put(L.side, 2, prog);
    else if (hist.length) { prog.append(el('p', 'muted', 'Wykres pojawi się, gdy to samo ćwiczenie zrobisz co najmniej dwa razy na tym samym poziomie.')); L.put(L.side, 2, prog); }
    if (hist.length) L.put(L.main, 3, el('h2', 'sect', 'Zapisane treningi'));
    hist.slice(0, 60).forEach((r, idx) => {
      // every entry folds; the newest one is open
      const c = el('details', 'card fold entry'), h = el('summary'), left = el('div', 'hhead'), ht = el('div', 'htxt');
      c.open = idx === 0;
      const t = new Date(r.ts), meta = W[r.t].name + ' · ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + (r.dur ? ' · ' + r.dur + ' min' : '');
      ht.append(el('h2', '', longDay(r.ts)), el('small', '', meta));
      left.append(el('span', 'chip', letter(r.t)), ht);
      h.append(left);
      c.append(h);
      const ul = el('ul', 'plain');
      Object.keys(r.reps).forEach(id => {
        if (!EX[id]) return;
        const v = nums(r.reps[id]); if (!v.length) return;
        const x = ex(id, rowLv(r, id)), li = el('li'), nm = el('span', '', x.n + (x.tag !== 'Standard' ? ' (' + x.tag.toLowerCase() + ')' : ''));
        if (Array.isArray(r.pr) && r.pr.includes(id)) nm.append(el('em', 'badge', 'rekord'));
        li.append(nm, el('span', '', v.join(', ') + (x.u === 's' ? ' s' : '')));
        ul.append(li);
      });
      c.append(ul);
      let armed = false;
      const del = btn('ghost small', 'Usuń ten wpis', () => {
        if (!armed) { armed = true; del.textContent = 'Na pewno? Stuknij ponownie'; return; }
        hist.splice(idx, 1); lsSet(HKEY, hist); render();
      });
      c.append(del); L.put(L.main, 3, c);
    });
    const nc = el('section', 'card'); nc.append(el('h2', '', 'Moje uwagi'));
    if (!notes.length) nc.append(el('p', 'muted', 'Uwagę dodasz w trakcie treningu, pod filmem do ćwiczenia. Tutaj zbiorą się wszystkie.'));
    else {
      nc.append(btn('ghost acc', 'Skopiuj wszystkie uwagi', copyNotes));
      notes.slice(0, 80).forEach(n => {
        const x = ex(n.id, n.lv), d = el('div', 'nrow'), p = el('p', 'mynote');
        p.append(el('small', '', fmtDay(n.ts) + ' · ' + x.n + (x.tag !== 'Standard' ? ' (' + x.tag.toLowerCase() + ')' : '')), el('br'), n.text);
        let armed = false;
        const del = btn('ghost small', 'Usuń', () => {
          if (!armed) { armed = true; del.textContent = 'Na pewno?'; return; }
          notes = notes.filter(m => m !== n); lsSet(NKEY, notes); render();
        });
        d.append(p, del); nc.append(d);
      });
    }
    L.put(L.main, 4, nc);
    const bk = el('section', 'card');
    bk.append(el('h2', '', 'Kopia zapasowa'), el('p', 'muted', 'Wyniki są zapisane tylko w tej przeglądarce. Plik z kopią pozwala je odtworzyć po zmianie telefonu albo wyczyszczeniu danych.'));
    const row = el('div', 'row');
    row.append(btn('ghost acc', 'Zapisz kopię do pliku', exportData));
    const inp = el('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.hidden = true; inp.id = 'import-file';
    inp.addEventListener('change', () => importData(inp));
    row.append(btn('ghost', 'Wczytaj kopię z pliku', () => inp.click()));
    bk.append(row, inp); L.put(L.side, 5, bk);
  }
  function exportData() {
    try {
      const blob = new Blob([JSON.stringify(Object.assign({ app: 'kalistenika', v: 1, plan: D.id, hist: hist, levels: levels, notes: notes }, D.custom ? { program: { src: D.from, spec: D.spec } } : {}), null, 1)], { type: 'application/json' });
      const a = el('a'); a.href = URL.createObjectURL(blob);
      const d = new Date(); a.download = (isRoot(D) ? 'kalistenika-' : 'kalistenika-' + D.id + '-') + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '.json';
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      lsSet(BKEY, Date.now()); flash = 'Kopia zapisana w pobranych plikach.'; render();
    } catch (e) { flash = 'Nie udało się zapisać kopii.'; render(); }
  }
  function importData(inp) {
    const f = inp.files && inp.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result), from = PLANS.find(p => p.id === ((d && d.plan) || PLANS[0].id));
        // a copy of an own programme that this device does not have yet brings the programme with it
        if (d && d.app === 'kalistenika' && !from && d.program && CUSTOM && typeof d.plan === 'string') {
          const nid = CUSTOM.add(d.program.spec, d.program.src, d.plan);
          if (!nid) { flash = 'Tej kopii nie udało się wczytać. Program w niej jest uszkodzony albo masz już komplet własnych programów.'; render(); return; }
          const pre = 'kalistenika-' + nid + '-';
          const rows = (Array.isArray(d.hist) ? d.hist : []).filter(r => r && typeof r.t === 'string' && typeof r.ts === 'number' && r.reps && typeof r.reps === 'object').slice(0, 400);
          const ns = (Array.isArray(d.notes) ? d.notes : []).filter(n => n && typeof n.ts === 'number' && typeof n.text === 'string' && typeof n.id === 'string').slice(0, 500).map(n => ({ ts: n.ts, id: n.id, lv: n.lv, text: n.text.slice(0, 500) }));
          const lvs = {}; if (d.levels && typeof d.levels === 'object') Object.keys(d.levels).slice(0, 200).forEach(k => { if (Number.isInteger(d.levels[k])) lvs[k] = d.levels[k]; });
          try { localStorage.setItem(pre + 'historia-v1', JSON.stringify(rows)); localStorage.setItem(pre + 'uwagi-v1', JSON.stringify(ns)); localStorage.setItem(pre + 'poziomy-v1', JSON.stringify(lvs)); } catch (e) {}
          lsSet(PKEY, nid); location.reload(); return;
        }
        // a copy of a programme this device does not know, with no programme inside: its results must not land in the open one
        if (d && typeof d.plan === 'string' && !from) { flash = 'Ta kopia należy do programu, którego nie ma na tym urządzeniu, i nie zawiera samego programu. Nic nie zostało wczytane.'; render(); return; }
        if (d && d.app === 'kalistenika' && from && from !== D) { flash = 'Ta kopia jest z planu „' + from.title + '”. Przełącz program u góry ekranu głównego i wczytaj ją tam.'; render(); return; }
        const rows = (d && Array.isArray(d.hist) ? d.hist : []).filter(okRow);
        const m = new Map(); hist.concat(rows).forEach(r => m.set(r.ts, r));
        const before = hist.length;
        hist = [...m.values()].sort((x, y) => y.ts - x.ts).slice(0, 400); lsSet(HKEY, hist);
        if (d && d.levels && typeof d.levels === 'object') { levels = Object.assign({}, d.levels, levels); lsSet(LKEY, levels); }
        if (d && Array.isArray(d.notes)) { const nm = new Map(); notes.concat(d.notes.filter(okNote)).forEach(n => nm.set(n.ts, n)); notes = [...nm.values()].sort((x, y) => y.ts - x.ts).slice(0, 500); lsSet(NKEY, notes); }
        flash = 'Wczytano kopię. Nowych wpisów: ' + (hist.length - before) + '.';
      } catch (e) { flash = 'Ten plik nie jest kopią z tej aplikacji.'; }
      render();
    };
    rd.readAsText(f);
  }

  /* own notes per exercise */
  function noteBox(id, lv) {
    const box = el('section', 'xpart notes');
    box.append(el('h3', '', 'Moje uwagi'));
    notes.filter(n => n.id === id).slice(0, 2).forEach(n => { const p = el('p', 'mynote'); p.append(el('small', '', fmtDay(n.ts) + ' · '), n.text); box.append(p); });
    if (draft.id !== id) draft = { id: id, text: '', open: false };
    if (!draft.open) { box.append(btn('ghost small', 'Dodaj uwagę', () => { draft.open = true; render(); })); return box; }
    const ta = el('textarea'); ta.rows = 3; ta.maxLength = 500; ta.value = draft.text;
    ta.placeholder = D.notePh || 'Np. za lekka guma, ciągnie w krzyżu, nie wiem, jak ustawić ręce';
    ta.setAttribute('aria-label', 'Uwaga do ćwiczenia');
    ta.addEventListener('input', () => { draft.text = ta.value; });
    const reveal = () => { try { box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} };
    ta.addEventListener('focus', () => { app.classList.add('typing'); setTimeout(reveal, 350); setTimeout(reveal, 800); });
    ta.addEventListener('blur', () => setTimeout(() => app.classList.remove('typing'), 150));
    const row = el('div', 'row');
    row.append(btn('ghost acc', 'Zapisz uwagę', () => {
      const t = draft.text.trim(); if (!t) return;
      notes = [{ ts: Date.now(), id: id, lv: lv, text: t }, ...notes].slice(0, 500); lsSet(NKEY, notes);
      draft = { id: id, text: '', open: false }; tap(); render();
    }), btn('ghost', 'Anuluj', () => { draft = { id: id, text: '', open: false }; render(); }));
    box.append(ta, row);
    setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (e) {} }, 50);
    return box;
  }
  function notesText() {
    return notes.map(n => { const x = ex(n.id, n.lv); return fmtDay(n.ts) + ' | ' + x.n + ' (' + x.tag.toLowerCase() + ') | ' + n.text; }).join('\n');
  }
  function copyNotes() {
    const t = 'Uwagi do ćwiczeń (' + (isRoot(D) ? 'kalistenika' : D.title.toLowerCase()) + ')\n' + notesText();
    const done = ok => { flash = ok ? 'Uwagi skopiowane. Wklej je w rozmowie.' : 'Nie udało się skopiować. Zaznacz tekst ręcznie.'; render(); };
    try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  }

  /* ---- own programmes: the chooser, the wizard, the import and the shared preview ---- */
  let wiz = { goal: 'sila', band: false, dumbbells: false, days: 3, time: 30, level: 1, back: false, knees: false, postpartum: false };
  let pending = null, pasteText = '', pasteRes = null, wizRoute = false;
  function sub(v) { view = v; try { history.replaceState({ v: v }, ''); } catch (e) {} render(); scrollTo(0, 0); }
  const full = () => CUSTOM.read().length >= CUSTOM.MAX_PLANS;
  function renderNew() {
    app.append(topNav('Nowy program'));
    app.append(el('div', 'exname', 'Własny program'));
    app.append(el('p', 'lead', 'Własny program składasz z ćwiczeń, które aplikacja już zna, razem z rysunkami, filmami i poziomami trudności. Zapisany program pojawia się obok pozostałych i ma własną historię.'));
    if (full()) { app.append(el('p', 'note opt', 'Masz już ' + CUSTOM.MAX_PLANS + ' własnych programów i to jest komplet. Żeby dodać nowy, otwórz jeden z nich i usuń go przyciskiem „Usuń program” na dole ekranu głównego.'));
      const own = el('section', 'card'); own.append(el('h2', '', 'Twoje programy'));
      PLANS.filter(p => p.custom).forEach(p => own.append(btn('ghost', 'Otwórz „' + p.title + '”', () => usePlan(p))));
      app.append(own); return; }
    const g = el('div', 'pickgrid two');
    const a = el('section', 'card choice'); a.append(el('span', 'eyebrow', 'Kilka pytań'), el('div', 'big', 'Kreator planu'), el('p', 'muted', 'Odpowiadasz na sześć pytań o cel, sprzęt, czas i ograniczenia. Aplikacja układa plan według stałych reguł, bez internetu i bez sztucznej inteligencji.'), btn('primary', 'Otwórz kreator', () => { wizRoute = false; sub('make'); }));
    const b = el('section', 'card choice'); b.append(el('span', 'eyebrow', 'Rozmowa z czatem'), el('div', 'big', 'Plan z ChatGPT'), el('p', 'muted', 'Kopiujesz gotowe polecenie do ChatGPT albo innego czatu. Czat przeprowadza z Tobą wywiad i oddaje plan, który tutaj wklejasz.'), btn('primary', 'Wczytaj plan z czatu', () => { pasteRes = null; sub('paste'); }));
    g.append(a, b); app.append(g);
    if (EXT && EXT.newScreen) EXT.newScreen(API, g);
  }
  /* one question: a heading and a row of answers; several answers may be allowed */
  function ask(title, hint, opts, isOn, pick) {
    const c = el('section', 'card ask'), sg = el('div', 'seg'); sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', title);
    if (opts.length > 3) sg.classList.add('wrap');
    opts.forEach(o => { const b = btn('', o[1], () => { pick(o[0]); tap(); wizRoute = false; render(); }); b.setAttribute('aria-pressed', !!isOn(o[0])); sg.append(b); });
    c.append(el('h2', '', title)); if (hint) c.append(el('p', 'muted', hint)); c.append(sg);
    return c;
  }
  /* a name not used by another own programme: „Plan”, then „Plan 2”, „Plan 3” */
  function freeName(name) {
    const used = CUSTOM.read().map(p => p.spec && p.spec.name), base = String(name).slice(0, 36); let n = name, k = 2;
    while (used.indexOf(n) >= 0 && k < 99) n = base + ' ' + k++;
    return n;
  }
  function renderMake() {
    app.append(topNav('Kreator planu'));
    app.append(el('div', 'exname', 'Kreator planu'), el('p', 'lead', 'Sześć pytań z gotowymi odpowiedziami. Zmień te, które do Ciebie nie pasują. Plan zobaczysz przed zapisaniem i nic nie zapisuje się samo.'));
    const g = el('div', 'askgrid');
    g.append(ask('Jaki masz cel?', '', [['sila', 'Sylwetka i siła'], ['sprawnosc', 'Ogólna sprawność'], ['plecy', 'Zdrowe plecy'], ['porod', 'Powrót po porodzie']], v => wiz.goal === v, v => { wiz.goal = v; }));
    g.append(ask('Jaki masz sprzęt?', 'Zaznacz wszystko, co masz. Bez sprzętu plan też powstanie.', [['band', 'Taśma oporowa'], ['dumbbells', 'Hantle']], v => wiz[v], v => { wiz[v] = !wiz[v]; }));
    g.append(ask('Ile dni w tygodniu?', '', [[2, '2 dni'], [3, '3 dni'], [4, '4 dni']], v => wiz.days === v, v => { wiz.days = v; }));
    g.append(ask('Ile czasu na trening?', '', [[20, '20 minut'], [30, '30 minut'], [45, '45 minut'], [60, '60 minut']], v => wiz.time === v, v => { wiz.time = v; }));
    g.append(ask('Jak oceniasz swoją formę?', '', [[0, 'Zaczynam'], [1, 'Ćwiczę regularnie'], [2, 'Chcę trudniej']], v => wiz.level === v, v => { wiz.level = v; }));
    g.append(ask('Czy coś Cię ogranicza?', 'Zaznacz to, co Cię dotyczy. Możesz nie zaznaczać niczego.', [['back', 'Ból pleców'], ['knees', 'Kolana'], ['postpartum', 'Jestem po porodzie']], v => wiz[v], v => { wiz[v] = !wiz[v]; }));
    app.append(g);
    const end = el('section', 'card askend');
    /* the postpartum answers lead to the ready programme at once, without a tap on a button that could not make a plan */
    if (wizRoute || wiz.goal === 'porod' || wiz.postpartum) {
      const pp = PLANS.find(p => p.id === 'porod');
      end.append(el('h2', '', 'Po porodzie zacznij od gotowego programu'), el('p', 'note opt', 'Kreator nie układa treningu siłowego na okres po porodzie. O tym, kiedy wolno ćwiczyć, decyduje lekarz, a ćwiczenia dobiera fizjoterapeuta uroginekologiczny.'));
      if (pp) end.append(btn('primary', 'Otwórz program „Po porodzie”', () => usePlan(pp)));
    } else {
      if (wiz.back || wiz.knees || wiz.goal === 'plecy') end.append(el('p', 'note opt', 'Przy bólu pleców albo kolan najpierw skonsultuj plan z lekarzem albo fizjoterapeutą. Kreator dobiera łagodniejsze warianty, ale nie zastępuje ich zaleceń.'));
      const gearTxt = wiz.band && wiz.dumbbells ? 'z taśmą i hantlami' : wiz.band ? 'z taśmą oporową' : wiz.dumbbells ? 'z hantlami' : 'bez sprzętu';
      end.append(el('p', 'muted wizsum', 'Powstanie plan na ' + wiz.days + ' dni w tygodniu, po około ' + wiz.time + ' minut na trening, ' + gearTxt + '.'));
      end.append(btn('primary', 'Pokaż plan', () => {
        const r = CUSTOM.wizard(wiz);
        if (r.route === 'porod') { wizRoute = true; render(); return; }
        const c = r.spec && CUSTOM.clean(r.spec);
        if (!c || !c.ok) { flash = 'Nie udało się ułożyć planu.'; render(); return; }
        c.spec.name = freeName(c.spec.name);
        pending = { spec: c.spec, src: 'kreator', notes: r.hints || [], consult: !!r.consult, back: 'make' }; sub('preview');
      }));
    }
    end.append(btn('ghost quiet', '‹ Wróć do wyboru', () => sub('new')));
    app.append(end);
  }
  function renderPaste() {
    app.append(topNav('Plan z ChatGPT'));
    app.append(el('div', 'exname', 'Plan z ChatGPT'), el('p', 'lead', 'Czat przeprowadzi z Tobą wywiad i ułoży plan z ćwiczeń, które zna ta aplikacja. Działa to w ChatGPT i w każdym podobnym czacie.'));
    const L = cols('paste'); app.append(L.box);
    const one = el('section', 'card'), text = CUSTOM.prompt();
    const cp = btn('primary', 'Skopiuj polecenie', () => {
      const done = ok => { cp.textContent = ok ? 'Skopiowane' : 'Nie udało się skopiować'; if (!ok) fold0.open = true; };
      try { navigator.clipboard.writeText(text).then(() => done(true), () => done(false)); } catch (e) { done(false); }
    });
    const fold0 = el('details', 'promptfold'), pre = el('pre', 'prompt', text); fold0.append(el('summary', '', 'Pokaż polecenie'), pre);
    one.append(el('span', 'eyebrow', 'Krok 1'), el('h2', '', 'Skopiuj polecenie i wklej je w czacie'), el('p', 'muted', 'Polecenie zawiera listę ćwiczeń i format odpowiedzi. Odpowiedz czatowi na pytania, a na końcu dostaniesz plan w jednym bloku.'), cp, fold0);
    const two = el('section', 'card'), ta = el('textarea', 'paste'); ta.rows = 8; ta.maxLength = 60000; ta.value = pasteText; ta.placeholder = 'Tutaj wklej odpowiedź czatu z planem'; ta.setAttribute('aria-label', 'Odpowiedź czatu z planem');
    ta.addEventListener('input', () => { pasteText = ta.value; });
    ta.addEventListener('paste', () => { const old = two.querySelector('.errhead'), list = two.querySelector('.errs'); if (old) old.remove(); if (list) list.remove(); pasteRes = null; });
    two.append(el('span', 'eyebrow', 'Krok 2'), el('h2', '', 'Wklej odpowiedź z planem'), el('p', 'muted', 'Możesz wkleić całą odpowiedź, razem z tekstem dookoła. Aplikacja sama znajdzie plan i sprawdzi go przed pokazaniem.'), ta);
    if (pasteRes && !pasteRes.ok) { const er = el('ul', 'errs'); pasteRes.errors.forEach(t => er.append(el('li', '', t))); two.append(el('p', 'errhead', 'Tego planu nie da się wczytać.'), er); }
    two.append(btn('primary', 'Sprawdź plan', () => {
      pasteRes = CUSTOM.parse(ta.value);
      if (!pasteRes.ok) { render(); return; }
      pasteRes.spec.name = freeName(pasteRes.spec.name);
      pending = { spec: pasteRes.spec, src: 'import', notes: pasteRes.notes, consult: false, back: 'paste' }; sub('preview');
    }), btn('ghost quiet', '‹ Wróć do wyboru', () => sub('new')));
    L.put(L.main, 1, one); L.put(L.side, 2, two);
  }
  function renderPreview() {
    if (!pending) { view = 'new'; renderNew(); return; }
    const P = CUSTOM.build({ id: 'wpreview0', src: pending.src, made: 0, spec: pending.spec });
    app.append(topNav('Podgląd planu'));
    app.append(el('div', 'exname', 'Twój plan'), el('p', 'lead', 'Tak będzie wyglądał program. Jeszcze nic nie jest zapisane.'));
    if (flash) { app.append(el('p', 'flash', flash)); flash = ''; }
    const L = cols('preview'); app.append(L.box);
    const head = el('section', 'card'), inp = el('input', 'field'); inp.type = 'text'; inp.maxLength = 40; inp.value = pending.spec.name; inp.setAttribute('aria-label', 'Nazwa programu');
    inp.addEventListener('input', () => { pending.spec.name = inp.value; });
    head.append(el('h2', '', 'Nazwa programu'), inp);
    if (pending.spec.note) head.append(el('p', 'muted', pending.spec.note));
    if (pending.consult) head.append(el('p', 'note opt', 'Zaznaczono dolegliwości. Zanim zaczniesz, skonsultuj plan z lekarzem albo fizjoterapeutą. Aplikacja nie zastępuje ich zaleceń.'));
    if (pending.src === 'import') head.append(el('p', 'muted', 'Plan pochodzi z czatu. Aplikacja nie ocenia, czy jest dla Ciebie odpowiedni. Przy dolegliwościach skonsultuj go z lekarzem albo fizjoterapeutą.'));
    if (pending.src === 'import' && P) {
      const need = []; P.workouts.forEach(w => w.ex.forEach(id => { const x = P.exercises[id], l = x.levels[x.std], g = l.gear ? (/hantl/i.test(l.gear) ? 'hantli' : 'drążka') : l.band || x.band ? 'taśmy oporowej' : ''; if (g && need.indexOf(g) < 0) need.push(g); }));
      head.append(el('p', 'muted', need.length ? 'Do tego planu potrzebujesz ' + (need.length > 1 ? need.slice(0, -1).join(', ') + ' i ' + need[need.length - 1] : need[0]) + '.' : 'Ten plan nie wymaga żadnego sprzętu.'));
    }
    pending.notes.forEach(t => head.append(el('p', 'note opt', t)));
    head.append(btn('primary', 'Zapisz program', () => {
      const id = CUSTOM.add(pending.spec, pending.src);
      if (!id) { flash = 'Nie udało się zapisać programu. Własnych programów może być najwyżej ' + CUSTOM.MAX_PLANS + '.'; render(); return; }
      pending = null; pasteText = ''; pasteRes = null; lsSet(PKEY, id);
      try { history.replaceState(null, ''); } catch (e) {}
      location.reload();
    }), btn('ghost quiet', pending.backLabel || (pending.back === 'paste' ? '‹ Wróć do wklejania' : '‹ Wróć do pytań'), () => sub(pending.back)));
    if (EXT && EXT.preview) EXT.preview(API, head);
    L.put(L.side, 1, head);
    P.workouts.forEach((w, i) => {
      const c = el('section', 'card'), ul = el('ol', 'plain steps');
      w.ex.forEach(id => { const x = P.exercises[id], l = x.levels[x.std], li = el('li'); li.append(el('span', '', l.what || x.name), el('span', '', l.sets + ' × ' + (l.lo === l.hi ? l.lo : l.lo + '–' + l.hi) + (x.unit === 's' ? ' s' : '') + ((l.side != null ? l.side : x.side) ? ' ' + (l.side != null ? l.side : x.side) : ''))); ul.append(li); });
      const took = window.KALISTENIKA_ESTIMATE ? ', ' + window.KALISTENIKA_ESTIMATE_TEXT(window.KALISTENIKA_ESTIMATE(P, w, {})).replace(' razem z rozciąganiem na końcu', '') : '';
      c.append(el('h2', '', w.name)); if (w.sub) c.append(el('p', 'muted', w.sub.charAt(0).toUpperCase() + w.sub.slice(1) + ', ' + exCount(w.ex.length) + took + (w.stretch ? ', na końcu rozciąganie' : '') + '.')); else c.append(el('p', 'muted', exCount(w.ex.length).replace(/^./, ch => ch.toUpperCase()) + took + (w.stretch ? ', na końcu rozciąganie.' : '.')));
      c.append(ul); L.put(L.main, 2 + i, c);
    });
  }

  /* workout */
  function startW(t) {
    audioOn(); awake(true);
    session = { t: t, i: 0, s: 0, reps: {}, lv: {}, ts: Date.now(), val: null, rest: 0, sw: 0 };
    openFilm = null; save(); go('work'); curtain(W[t].name);
  }
  /* the programme's colour fills the screen with the name of the session and is drawn off; decoration only */
  function curtain(txt) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = el('div', 'curtain'); c.setAttribute('aria-hidden', 'true'); c.append(el('b', '', txt));
    document.body.append(c); setTimeout(() => c.remove(), 1100);
  }
  const curId = () => W[session.t].ex[session.i - 1];
  const curEx = () => ex(curId());
  function defVal() {
    const x = curEx(), p = pastFor(curId(), lvOf(curId()), 1)[0];
    // a number the user set by hand in this workout stays for the remaining sets of that exercise
    const kept = session.keep && session.keep[curId()];
    return KALISTENIKA_PREFILL(x.u, x.lo, p ? KALISTENIKA_PAST_AT(p.v, session.s, x.sets, x.pairs) : null, kept);
  }
  function topBar() {
    const n = W[session.t].ex.length, top = topNav(W[session.t].name + ' · ' + stepLabel(), '‹ Przerwij, wrócę później');
    const tr = el('div', 'track'), f = el('div', 'fill'); const fw = Math.min(100, session.i / (n + 1) * 100) + '%';
    /* the bar glides from where it stood on the previous screen */
    if (lastFill !== null && lastFill !== fw) { f.style.width = lastFill; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = fw; })); } else f.style.width = fw;
    lastFill = fw; tr.append(f);
    top.append(tr); return top;
  }
  function renderWorkout() {
    const n = W[session.t].ex.length;
    app.append(topBar());
    if (session.i === 0) return renderWarm();
    if (session.i > n) return stretchDue() ? renderStretch() : renderEnd();
    if (session.rest) return renderRest();
    renderEx();
  }
  function renderWarm() {
    const cw = W[session.t], title = cw.warmTitle || 'Rozgrzewka';
    app.append(el('div', 'exname', title), el('div', 'dose', cw.warmTime || '3 minuty'));
    const c = el('section', 'card'), ul = el('ul', 'plain');
    (cw.warmup || D.warmup).forEach(w => { const li = el('li'); li.append(el('span', '', w[0]), el('span', '', w[1])); ul.append(li); });
    c.append(ul, el('p', D.warn ? 'note opt' : 'muted', D.warn || D.warmNote || 'Zaczynasz na zimno, więc nie pomijaj rozgrzewki.'));
    if (POS) { const mc = el('section', 'card modecard'); mc.append(el('h2', '', 'Jak chcesz ćwiczyć?'), modeSeg(), el('p', 'muted', MODE_TXT)); if (GUIDED) mc.append(el('p', 'muted', 'Czas na przygotowanie przed nową pozycją: ' + LEAD + ' s. Zmienisz go w ustawieniach.')); app.append(c, mc); }
    const dock = el('div', 'dock');
    dock.append(btn('primary', title === 'Rozgrzewka' ? 'Rozgrzewka zrobiona' : 'Zaczynam', () => { audioOn(); tap(); session.i = 1; session.s = 0; session.val = null; if (GUIDED) { session.rb = LEAD; session.rest = Date.now() + LEAD * 1000; } save(); render(); scrollTo(0, 0); }));
    if (!c.parentNode) app.append(c); app.append(el('div', 'spacer'), dock);
  }
  function films(x) {
    const wrap = el('div', 'films'), row = el('div', 'row');
    x.videos.forEach(f => {
      const on = openFilm === f[1];
      row.append(btn('film', on ? 'Zamknij film' : f[0], () => { openFilm = on ? null : f[1]; render(); const v = document.querySelector('.films .video'); if (v && openFilm) v.scrollIntoView({ block: 'start' }); }));
    });
    wrap.append(row);
    if (openFilm && x.videos.some(f => f[1] === openFilm)) {
      const v = el('div', 'video'), fr = document.createElement('iframe');
      fr.src = 'https://www.youtube-nocookie.com/embed/' + openFilm + '?playsinline=1&rel=0&autoplay=1&mute=1&loop=1&playlist=' + openFilm;
      fr.title = 'Film instruktażowy'; fr.allow = 'autoplay; encrypted-media; picture-in-picture'; fr.allowFullscreen = true;
      v.append(fr); wrap.append(v);
      const a = el('a', 'muted', 'Film nie działa? Otwórz go w YouTube.'); a.href = 'https://www.youtube.com/watch?v=' + openFilm; a.target = '_blank'; a.rel = 'noopener';
      wrap.append(a);
    }
    return wrap;
  }
  function renderEx() {
    const id = curId(), x = curEx(), lv = lvOf(id);
    if (session.val == null) session.val = defVal();
    // A guided hold starts by itself, once per set. After a step back or an early stop it waits for the button.
    const akey = session.i + '-' + session.s;
    if (GUIDED && x.u === 's' && !session.sw && !reached && session.auto !== akey) { session.auto = akey; session.goal = session.val > 0 ? session.val : x.lo; session.val = session.goal; session.sw = Date.now(); save(); }
    // three parts: the heading, the drawing with the films, and everything to read and press. Side by side on a wide window, one column on a phone.
    const C = el('div', 'cols ex'), H = el('div', 'pane xhead'), M = el('div', 'pane xmedia'), Bd = el('div', 'pane xbody');
    if (x.grp) H.append(el('span', 'eyebrow', x.grp));
    const dz = el('div', 'doserow'); dz.append(el('div', 'dose', dose(x)));
    if (!(TAP && x.u === 's')) dz.append(el('span', 'pill', (GUIDED && x.u === 's' ? 'zmiana ' : 'przerwa ') + restOf(x) + ' s'));
    // an exercise that exists once per side ("…, lewa noga") shows the side as the same pill the per-side holds use
    const split = !x.sides && /^(.+), ((?:lewa|prawa) noga(?: z tyłu)?|(?:lewy|prawy) bok)$/.exec(x.n);
    H.append(el('div', 'exname', split ? split[1] : x.n), dz);
    // on a phone the side is named right under the dose, above the drawing, where it cannot be missed
    const sideNow = x.sides ? sideOf(x, session.s).replace(/^./, c => c.toUpperCase()) : '';
    if (sideNow) { H.append(el('p', 'sidenow', sideNow)); C.classList.add('hasside'); }
    if (split) dz.append(el('span', 'sidenow keep', split[2].replace(/^./, c => c.toUpperCase())));
    const fg = x.fig ? figure(x.fig, x.n, x.tempo, /^praw/i.test(split ? split[2] : sideNow), x.film) : null; if (fg) M.append(fg); else C.classList.add('nofig');
    // the film button stays in sight next to the drawing, in every programme
    if (x.videos.length) M.append(films(x));
    const sets = el('div', 'sets');
    for (let k = 0; k < x.sets; k++) sets.append(el('i', k < session.s ? 'on' : k === session.s ? 'cur' : ''));
    const sw0 = el('div', 'setwrap'); sw0.append(el('p', 'setlbl', x.sides ? sideOf(x, session.s).replace(/^./, c => c.toUpperCase()) + (x.sets > 2 ? ', seria ' + (Math.floor(session.s / 2) + 1) + ' z ' + x.sets / 2 : '') : 'Seria ' + (session.s + 1) + ' z ' + x.sets), sets);
    Bd.append(sw0);
    const nx = nextLv(id, lv);
    if (session.s === 0 && !nums(session.reps[id]).length && !(session.nolv && session.nolv[id]) && readyUp(id, lv)) {
      const up = el('div', 'levelup'), rw = el('div', 'row');
      up.append(el('b', '', nx > 0 ? 'Pora na wyższy poziom' : 'To jest już dla Ciebie lekkie'),
        el('p', '', 'Dwa treningi z rzędu po ' + topDose(x) + '. ' + (nx > 0 ? 'Następny poziom to ' + lvName(id, nx) + '.' + (EX[id].levels[nx].gear ? ' Sprzęt: ' + EX[id].levels[nx].gear + '.' : '') : beyond(x))));
      const keep = btn('ghost', nx > 0 ? 'Jeszcze nie' : 'Rozumiem', () => { (session.nolv = session.nolv || {})[id] = 1; save(); tap(); render(); });
      if (nx > 0) rw.append(btn('primary', 'Zmień poziom', () => { levels[id] = nx; lsSet(LKEY, levels); session.val = null; if (session.keep) delete session.keep[id]; session.sw = 0; openFilm = null; save(); tap(); render(); scrollTo(0, 0); }));
      rw.append(keep); up.append(rw); H.append(up); // under the dose: on a phone the sticky dock would cover it further down
    } else if (climbs(id)) Bd.append(climbLine(id, lv, x));
    if (x.pairs) Bd.append(el('p', 'sidehint', 'Każdą stronę odliczasz osobno: lewa, potem prawa. Dłuższa przerwa jest dopiero po obu stronach.'));
    if (x.opt) Bd.append(el('p', 'note opt', x.opt));
    if (x.gear) { const gp = el('p', 'band'); gp.append(el('b', '', 'Sprzęt: '), x.gear + (x.u === 's' ? '.' : '. Dobre obciążenie, gdy ostatnie 2–3 powtórzenia są trudne.')); Bd.append(gp); }
    if (x.band) { const bp = el('p', 'band'); bp.append(el('b', '', 'Sugerowana guma: '), x.band + '. Dobra, gdy ostatnie 2–3 powtórzenia są trudne.'); Bd.append(bp); }
    /* One control holds what a set does not need: the description, the levels, the film, earlier results and the notes.
       Its label names what is inside and shows the chosen level, so the level is never hidden knowledge. On a wide window
       there is room, so it starts open; on a phone it opens on a tap and stays open for this exercise. */
    const more = el('details', 'card fold xmore'), msum = el('summary'), mparts = ['Opis'];
    if (EX[id].levels.length > 1) mparts.push('poziom'); mparts.push('uwagi');
    msum.append(el('span', 'xmorelbl', mparts.slice(0, -1).join(', ') + ' i ' + mparts[mparts.length - 1]));
    if (EX[id].levels.length > 1 && x.tag) { const tg = el('span', 'pill', x.tag); tg.setAttribute('aria-label', 'Wybrany poziom: ' + x.tag); msum.append(tg); }
    more.append(msum);
    more.open = moreFor === id || matchMedia('(min-width:900px)').matches || !!(openFilm && x.videos.some(f => f[1] === openFilm)) || (draft.id === id && draft.open);
    more.addEventListener('toggle', () => { moreFor = more.open ? id : (moreFor === id ? null : moreFor); });
    /* the content of the fold is one box with parts, each under a small heading (a <details> does not space its own children) */
    const mb = el('div', 'xin'), part = (title, cls) => { const q = el('section', 'xpart ' + cls); q.append(el('h3', '', title)); mb.append(q); return q; };
    more.append(mb);
    if (POS && x.note) Bd.append(el('p', 'how posnote', x.note)); else mb.append(el('p', 'how', x.note));
    // on a phone the pace sentence leaves the drawing box and is kept with the description
    const ft = fg && fg.querySelector('.figtempo'); if (ft) mb.append(el('p', 'how tempocopy', ft.textContent));

    if (EX[id].levels.length > 1) {
      const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Poziom trudności');
      const warn = el('p', 'note opt', 'Zmiana poziomu skasuje serie zapisane już w tym ćwiczeniu. Stuknij poziom ponownie, żeby zmienić.');
      warn.hidden = true;
      let armedLv = -1;
      EX[id].levels.forEach((l, k) => {
        const b = btn('', l.tag, () => {
          if (k === lv) return;
          if (nums(session.reps[id]).length && armedLv !== k) { armedLv = k; warn.hidden = false; return; }
          moreFor = id;
          levels[id] = k; lsSet(LKEY, levels);
          delete session.reps[id]; if (session.keep) delete session.keep[id]; session.s = 0; session.val = null; session.sw = 0; openFilm = null; save(); tap(); render();
        });
        b.setAttribute('aria-pressed', k === lv); seg.append(b);
      });
      const ls = part('Poziom trudności', 'lvpart'); ls.append(seg, warn);
      if (climbs(id) && nx > 0) ls.append(el('p', 'muted lvrule', 'Następny poziom to ' + lvName(id, nx) + '.'));
    }
    const past = pastFor(id, lv, 3);
    const ps = part('Poprzednie wyniki', 'pastpart');
    if (!past.length) ps.append(el('p', 'muted', 'Na tym poziomie nie masz jeszcze wyników.'));
    else {
      const pl = el('ul', 'plain past');
      past.forEach(p => { const li = el('li'); li.append(el('span', '', fmtDay(p.ts)), el('span', '', p.v.join(', ') + (x.u === 's' ? ' s' : ''))); pl.append(li); });
      ps.append(pl);
    }
    mb.append(noteBox(id, lv));
    Bd.append(more, el('div', 'spacer'));
    const dock = el('div', 'dock');
    const st = el('div', 'stepper'), val = el('div', 'val'), num = el('span', 'num', session.val), cap = el('small', '', unit(x));
    val.append(num, cap);
    const step = x.u === 's' ? 5 : 1;
    const setV = v => { session.val = Math.max(0, v); (session.keep = session.keep || {})[curId()] = session.val; num.textContent = session.val; num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); save(); if (onVal) onVal(); };
    let onVal = null;
    const minus = btn('', '−', () => setV(session.val - step)), plus = btn('', '+', () => setV(session.val + step));
    minus.setAttribute('aria-label', 'Mniej'); plus.setAttribute('aria-label', 'Więcej');
    st.append(minus, val, plus); dock.append(st);
    if (x.u === 's') {
      // The timer counts down from the number on screen, signals at zero and stops by itself.
      const goalNow = () => session.val > 0 ? session.val : x.lo;
      const sw = btn('ghost acc', 'Start: odlicz ' + goalNow() + ' s', () => {
        audioOn(); reached = false;
        if (session.sw) { session.val = Math.max(1, Math.round((Date.now() - session.sw) / 1000)); session.sw = 0; }
        else { session.goal = goalNow(); session.val = session.goal; session.sw = Date.now(); session.pe = 0; }
        save(); render();
      });
      onVal = () => { if (!session.sw) sw.textContent = 'Start: odlicz ' + goalNow() + ' s'; };
      dock.append(sw);
      if (reached) cap.textContent = 'sekund, czas osiągnięty';
      if (session.sw) {
        const goal = session.goal || goalNow();
        minus.disabled = plus.disabled = true;
        const bar = el('div', 'holdbar'), fill = el('i'); bar.append(fill); st.after(bar);
        const up = () => {
          const e = (Date.now() - session.sw) / 1000;
          fill.style.transform = 'scaleX(' + Math.max(0, 1 - e / goal).toFixed(3) + ')';
          if (e >= goal) { session.val = goal; session.sw = 0; save(); beep(3); timeUp = 'Czas minął'; if (GUIDED || TAP) { doneSet(); return; } reached = true; render(); return; }
          num.textContent = Math.ceil(goal - e);
          dock.classList.toggle('last5', goal - e <= 5);
        };
        sw.textContent = 'Zatrzymaj wcześniej'; cap.textContent = 'sekund do końca'; tick = setInterval(up, 200); up();
      }
    }
    /* A tapped hold: the start button is the main one and the hold moves on by itself only when its own countdown ends.
       Until the tap nothing on this screen runs. */
    const tapHold = TAP && x.u === 's';
    if (tapHold && !session.sw && session.pe) {
      // the pause after the last hold, counted where the eyes already are; it never starts anything
      const chip = el('p', 'pausechip'); chip.setAttribute('role', 'status'); st.before(chip);
      const upc = () => { const left = Math.ceil((session.pe - Date.now()) / 1000); chip.textContent = left > 0 ? (session.pc ? 'Zmień stronę: ' : 'Przerwa: ') + left + ' s' : 'Przerwa minęła, zaczynaj'; chip.classList.toggle('over', left <= 0); if (left <= 0 && tick) { clearInterval(tick); tick = null; } };
      upc(); if (session.pe > Date.now()) tick = setInterval(upc, 250);
    }
    if (tapHold) { const swb = dock.querySelector('button.acc'); if (swb && !session.sw) { swb.className = 'primary'; swb.textContent = 'Start: odlicz ' + (session.val > 0 ? session.val : x.lo) + ' s'; } }
    // while a tapped hold waits, the start button is the only large one; "Pomiń pozycję" below covers leaving it out
    if (!(tapHold && !session.sw)) dock.append(btn(tapHold ? 'ghost' : 'primary', POS ? (x.u === 's' ? (session.sw ? 'Gotowe, dalej' : 'Zrobione, dalej') : 'Zrobione, dalej') : 'Seria zrobiona', doneSet));
    const nav = el('div', 'row');
    nav.append(btn('ghost quiet', POS ? '‹ Wstecz' : '‹ Poprzednia seria', back), btn('ghost quiet', POS ? 'Pomiń pozycję ›' : 'Pomiń ćwiczenie ›', skip));
    dock.append(nav); Bd.append(dock); C.append(H, M, Bd); const tb = timeBand(); if (tb) app.append(tb); app.append(C);
  }
  function doneSet() {
    audioOn(); tap(); reached = false;
    const x = curEx(), id = curId();
    if (session.sw) { session.val = Math.round((Date.now() - session.sw) / 1000); session.sw = 0; }
    (session.reps[id] = session.reps[id] || [])[session.s] = session.val;
    session.lv[id] = lvOf(id);
    session.s++; session.val = null;
    const n = W[session.t].ex.length;
    if (session.s >= x.sets) { session.i++; session.s = 0; }
    // a film is open only while the person asked for it: it never comes back by itself with the next set
    openFilm = null;
    // between the two sides of a per-side hold there is only a short pause to change sides; the rest comes after both
    session.chg = x.pairs && session.s % 2 === 1 ? 1 : 0;
    session.rb = session.chg ? CHANGE : GUIDED && session.s === 0 ? LEAD : x.rest || 60;
    const pauseLen = session.chg ? CHANGE : GUIDED ? (session.s === 0 ? LEAD : (x.rest || 10)) : restOf(x);
    session.pz = 0; session.rest = session.i > n ? 0 : Date.now() + pauseLen * 1000;
    // a tapped hold has no pause screen after it: the next position opens and waits for the tap,
    // and the pause is counted on that screen, next to the start button
    session.pe = 0;
    if (TAP && x.u === 's') { session.rest = 0; if (session.i <= n) { session.pe = Date.now() + (session.chg ? CHANGE : (x.rest || 15)) * 1000; session.pc = session.chg; } }
    save(); render(); scrollTo(0, 0); catRun();
  }
  function skip() { reached = false; session.sw = 0; session.pe = 0; session.i++; session.s = 0; session.val = null; session.rest = GUIDED && session.i <= W[session.t].ex.length ? Date.now() + LEAD * 1000 : 0; session.rb = LEAD; openFilm = null; save(); render(); scrollTo(0, 0); }
  function back() {
    reached = false; session.sw = 0; session.rest = 0; session.val = null; openFilm = null; session.pe = 0;
    if (session.str && session.i > W[session.t].ex.length) { session.str = 0; save(); render(); scrollTo(0, 0); return; }
    if (session.s > 0) session.s--;
    else if (session.i > 0) {
      session.i--; session.s = 0;
      if (session.i > 0) { const r = session.reps[curId()]; session.s = r ? Math.min(r.length, curEx().sets - 1) : 0; }
    }
    session.auto = session.i + '-' + session.s;
    save(); render(); scrollTo(0, 0);
  }
  function renderRest() {
    const x = curEx();
    // a guided session uses this screen to change position: it counts down a few seconds and goes on by itself
    const restName = !GUIDED ? (session.chg ? 'Zmień stronę' : 'Przerwa') : session.s === 0 ? 'Przygotuj się' : x.sides ? 'Zmień stronę' : 'Chwila przerwy';
    if (GUIDED && !session.pz && session.rest <= Date.now()) { session.rest = Date.now() + LEAD * 1000; save(); }
    const box = el('section', GUIDED ? 'rest guided' : 'rest'), clock = el('div', 'clock', '0:00'), lbl = el('p', 'restlbl', restName);
    // the ring empties as the rest runs out
    const R = 54, C = 2 * Math.PI * R, ring = el('div', 'ring'), rs = sv('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true' });
    const arc = sv('circle', { class: 'arc', cx: 60, cy: 60, r: R, 'stroke-dasharray': C.toFixed(1) });
    rs.append(sv('circle', { class: 'rtrack', cx: 60, cy: 60, r: R }), arc);
    const mid = el('div', 'ringmid'); mid.append(lbl, clock); ring.append(rs, mid);
    const nx = el('p', 'next'); nx.append(el('small', '', 'Następnie'), el('b', '', x.n), el('span', '', x.sides ? sideOf(x, session.s).replace(/^./, c => c.toUpperCase()) + (x.pairs ? ', seria ' + (Math.floor(session.s / 2) + 1) + ' z ' + x.sets / 2 : ', ' + x.lo + ' s') : 'Seria ' + (session.s + 1) + ' z ' + x.sets));
    box.append(ring, nx);
    // What comes next can be opened: its drawing and, before the first set of an exercise, the band to get ready. It stays folded
    // by default so the clock and the buttons fit a phone screen, and the choice is remembered.
    const NP = x.fig && D.figures[x.fig], needBand = (x.band || x.gear) && session.s === 0;
    if (NP || needBand) {
      const more = el('details', 'nextmore'), sm = el('summary', '', needBand ? 'Podgląd ćwiczenia i sprzęt' : 'Podgląd ćwiczenia');
      more.open = GUIDED ? lsGet(VKEY) !== false : lsGet(VKEY) === true; more.append(sm);
      if (NP) { const nf = el('div', 'fig thumb nextfig'); if (!filmStill(nf, x.fig, x.tempo, x.film)) nf.append(buildFig(NP, x.n).svg); more.append(nf); }
      if (needBand) { const pb = el('p', 'nextband'); pb.append(el('b', '', 'Do przygotowania: '), (x.band || x.gear) + '.'); more.append(pb); }
      if (GUIDED && x.note && session.s === 0) more.append(el('p', 'nextband', x.note));
      more.addEventListener('toggle', () => lsSet(VKEY, more.open));
      box.append(more);
    }
    let rung = session.rest <= Date.now(), total = Math.max(1, session.rest - Date.now());
    const row = el('div', 'row');
    const add = GUIDED ? 15 : 30;
    row.append(btn('ghost', '+' + add + ' s', () => { session.rest = Math.max(session.rest, Date.now()) + add * 1000; total = session.rest - Date.now(); rung = false; box.classList.remove('end'); lbl.textContent = restName; save(); up(); }));
    if (!GUIDED && !session.chg && !POS) row.append(btn('ghost', restLen === 60 ? 'Zawsze o 30\u00a0s dłużej' : 'Zwykłe przerwy', () => { restLen = restLen === 60 ? 90 : 60; lsSet(RKEY, restLen); session.rest = Date.now() + restOf({ rest: session.rb }) * 1000; save(); render(); }));
    box.append(row);
    const shown = Date.now(), rd = el('div', 'dock');
    rd.append(btn('primary', GUIDED ? 'Start teraz' : 'Zaczynam serię', () => { if (Date.now() - shown < 700) return; audioOn(); tap(); session.rest = 0; session.pz = 0; save(); render(); scrollTo(0, 0); }));
    // hands-free: the countdown can be held for as long as reading the preview takes
    if (GUIDED) { const pzb = btn('ghost', session.pz ? 'Wznów odliczanie' : 'Poczekaj', () => { tap(); if (session.pz) { session.rest = Date.now() + session.pz; session.pz = 0; } else session.pz = Math.max(1000, session.rest - Date.now()); save(); render(); }); pzb.classList.add('pausebtn'); rd.append(pzb); }
    // a set marked by mistake can be taken back from here: it returns to that set with nothing lost
    const rn = el('div', 'row'); rn.append(btn('ghost quiet', GUIDED ? '‹ Wstecz' : '‹ Cofnij, seria nie była zrobiona', back)); rd.append(rn);
    const tb = timeBand(); if (tb) app.append(tb);
    app.append(el('div', 'spacer'), box, el('div', 'spacer'), rd);
    if (session.pz) total = Math.max(total, session.pz);
    if (rung && !session.pz) { box.classList.add('end'); lbl.textContent = session.chg ? 'Druga strona' : 'Koniec przerwy'; }
    function up() {
      const ms = session.pz ? session.pz : Math.max(0, session.rest - Date.now()), left = Math.ceil(ms / 1000);
      clock.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      arc.style.strokeDashoffset = (C * Math.min(1, 1 - ms / total)).toFixed(1);
      if (session.pz) { box.classList.add('held'); lbl.textContent = 'Odliczanie czeka'; return; }
      // the last five seconds stand out: another colour, a thicker ring and one beat a second
      box.classList.toggle('last5', left > 0 && left <= 5 && !rung);
      if (left === 0 && !rung) {
        rung = true;
        if (GUIDED) { beep(1); session.rest = 0; timeUp = 'Zaczynasz'; save(); render(); scrollTo(0, 0); return; }
        beep(3); box.classList.remove('last5'); box.classList.add('end'); sweep(); lbl.textContent = session.chg ? 'Druga strona' : 'Koniec przerwy';
      }
    }
    up(); tick = setInterval(up, 250);
  }
  function renderStretch() {
    const w = W[session.t];
    app.append(el('div', 'exname', 'Rozciąganie'), el('div', 'dose', w.stretchTime || 'około 10 minut'));
    const c = el('section', 'card'), ul = el('ul', 'plain stretch');
    w.stretch.forEach(r => { const li = el('li'), tx = el('span'); tx.append(el('b', '', r[0]), el('small', '', r[1])); li.append(tx, el('span', '', r[2])); ul.append(li); });
    c.append(ul, el('p', 'muted', 'Rozciągaj do wyraźnego ciągnięcia, nigdy do bólu, i oddychaj spokojnie. Gdy masz więcej czasu, przejdź całą listę drugi raz.'));
    const gp = PLANS.find(p => p.guided && p !== D);
    if (gp) c.append(el('p', 'muted', 'Dłuższe sesje z odliczaniem każdej pozycji są w programie „' + gp.short + '”.'));
    const dock = el('div', 'dock'), go = how => () => { tap(); session.str = how; save(); render(); scrollTo(0, 0); };
    const nav = el('div', 'row'); nav.append(btn('ghost quiet', '‹ Ostatnie ćwiczenie', back), btn('ghost quiet', 'Pomiń rozciąganie ›', go('skip')));
    dock.append(btn('primary', 'Rozciąganie zrobione', go('done')), nav);
    app.append(c, el('div', 'spacer'), dock);
  }
  function renderEnd() {
    const done0 = el('div', 'done'); done0.append(el('span', 'tick'), el('div', 'exname', doneLbl(W[session.t])));
    const L = cols('end'); app.append(L.box);
    const ph = photo(1); if (ph) { const pb = el('div', 'photohead end'); pb.append(ph); L.put(L.main, 1, pb); }

    const c = el('section', 'card'), ul = el('ul', 'plain');
    let nSets = 0, nPr = 0;
    W[session.t].ex.forEach(id => {
      const v = nums(session.reps[id]), x = ex(id);
      const li = el('li'), nm = el('span', '', x.n);
      nSets += v.length;
      if (v.length && hist.length && v.reduce((a, b) => a + b, 0) > bestSum(id, lvOf(id), hist) && bestSum(id, lvOf(id), hist) > 0) { nPr++; nm.append(el('em', 'badge', 'rekord')); }
      if (v.length && readyUp(id, lvOf(id), v)) { const k = nextLv(id, lvOf(id)); nm.append(el('small', 'upnote', k > 0 ? 'Następnym razem przejdź na poziom ' + lvName(id, k) + '.' : beyond(x))); }
      else if (v.length && topRun(id, lvOf(id), v) === 1) nm.append(el('small', 'upnote', nextLv(id, lvOf(id)) > 0 ? 'Pełny wynik, 1 z 2 do wyższego poziomu.' : 'Pełny wynik, 1 z 2.'));
      li.append(nm, el('span', '', v.length ? v.join(', ') + (x.u === 's' ? ' s' : '') : 'pominięte')); ul.append(li);
    });
    c.append(ul);
    const mins = Math.max(1, Math.round((Date.now() - session.ts) / 60000));
    const tl = el('div', 'tiles');
    [[mins, 'czas w minutach'], [nSets, 'zrobione serie']].concat(POS ? [] : [[nPr, 'nowe rekordy']]).forEach(t => { const d = el('div', 'tile'); d.append(el('b', '', t[0]), el('span', '', t[1])); tl.append(d); });
    const dock = el('div', 'dock');
    dock.append(btn('primary', 'Zapisz i zakończ', finish), btn('ghost quiet', W[session.t].stretch ? 'Wstecz do rozciągania' : 'Wstecz do ostatniego ćwiczenia', back));
    if (D.cat) peek(c, 0);
    const ban = el('section', 'card hero endhero'); ban.append(done0, tl); L.put(L.main, 2, ban);
    if (EXT && EXT.end) EXT.end(API, ban, { mins: mins, sets: nSets, records: nPr, session: W[session.t].name, streak: stats().streak });
    L.put(L.side, 4, c);
    // one body for the whole session: every region that led in an exercise that was done (strength programmes only).
    // It sits in the main column: on a phone that is right after the list of results, on a wide window under the banner.
    if (MZ && !POS) {
      const u = MZ.union(W[session.t].ex.filter(id => nums(session.reps[id]).length).map(id => muscles(id)));
      if (u.main.length) { const mc = el('section', 'card mzend'), t = document.createElement('template'); t.innerHTML = MZ.html(u).replace('<b>Pracują</b>', '<b>W tej sesji pracowały</b>'); mc.append(t.content.firstChild); L.put(L.main, 5, mc); }
    }
    L.put(L.main, 6, el('p', 'muted', 'Data zapisze się sama.'));
    app.append(el('div', 'spacer'), dock);
  }
  function finish() {
    const reps = {}, lv = {};
    for (const id in session.reps) { const v = nums(session.reps[id]); if (v.length) { reps[id] = v; lv[id] = Number.isInteger(session.lv[id]) ? session.lv[id] : lvOf(id); } }
    const pr = Object.keys(reps).filter(id => { const b = bestSum(id, lv[id], hist); return b > 0 && reps[id].reduce((a, c) => a + c, 0) > b; });
    const dur = Math.min(240, Math.max(1, Math.round((Date.now() - session.ts) / 60000)));
    hist = [{ t: session.t, ts: Date.now(), dur: dur, reps: reps, lv: lv, pr: pr }, ...hist].slice(0, 400); lsSet(HKEY, hist);
    // ask the browser once to keep the saved results even when the device runs short of space
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
    const st = stats();
    flash = 'Zapisano ' + (W[session.t].saved || lc(W[session.t].name)) + '. To ' + st.total + '. trening' + (st.week > 1 ? ', ' + st.week + '. w tym tygodniu' : '') + (pr.length ? '. Nowe rekordy: ' + pr.length : '') + '.';
    if (EXT && EXT.finished) { const more = EXT.finished(API); if (more) flash += ' ' + more; }
    session = null; lsSet(SKEY, null); awake(false); tap(); goHome();
  }

  /* start */
  const s0 = lsGet(SKEY);
  if (s0 && W[s0.t] && typeof s0.i === 'number' && s0.reps && Date.now() - s0.ts < 6 * 3600 * 1000) { s0.lv = s0.lv || {}; session = s0; }
  try { if (history.state && history.state.v) history.replaceState(null, ''); } catch (e) {}
  /* what ext-ui.js may use of the app: the builders of the page, the navigation and a few values */
  const API = {
    app: app, el: el, btn: btn, sv: sv, icon: icon, sheet: sheet, linkRow: linkRow, topNav: topNav, cols: cols, go: go, sub: sub, goHome: goHome, render: render,
    usePlan: usePlan, buildFig: buildFig, filmStill: filmStill, tap: tap, lsGet: lsGet, lsSet: lsSet, exCount: exCount, freeName: freeName, lvOf: lvOf, stats: stats, longDay: longDay,
    PLANS: PLANS, D: D, CUSTOM: CUSTOM, PKEY: PKEY, HKEY: HKEY, LKEY: LKEY, isRoot: isRoot,
    get view() { return view; }, set view(v) { view = v; },
    get flash() { return flash; }, set flash(v) { flash = v; },
    get pending() { return pending; }, set pending(v) { pending = v; },
    get chosen() { return chosen; },
    get session() { return session; },
    get hist() { return hist; },
    choose: p => { if (p === D) { chosen = p.id; lsSet(PKEY, chosen); view = 'home'; render(); scrollTo(0, 0); } else usePlan(p); }
  };
  if (EXT && EXT.boot) EXT.boot(API);
  render();
  /* updates: check when the app comes back to the front, reload only on the home screen */
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let pendingReload = false;
    const maybeReload = () => { if (pendingReload && view === 'home' && !(draft.open && draft.text)) { pendingReload = false; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { pendingReload = true; maybeReload(); } });
    addEventListener('popstate', () => setTimeout(maybeReload, 50));
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
