/* Exercise films rendered from the app's own 3D figure (tools/film3d). A level listed here shows its film in the drawing's place:
   muted, inline, looping, in the look that matches the theme. Every other level keeps its drawing.
   The key is the figure key of the level in the plans, so the plans themselves stay untouched, and the film follows the level the user is on:
   another level has another figure key or another tempo, and so another film or none.
   A film is rendered at one pace: `tempo` when the level it shows sets its own four numbers, none when it moves at the standard pace.
   A level at a pace no film has keeps the drawing. A key may have several films, one per pace; the first film of a key is named after the key,
   a later one adds its tempo in tenths of a second (pompki-t30-10-08-05).
   `sides`: the exercise is done per side and the app says which one it is on. `turns`: one list of sets in which the side changes with every set,
   the left one first; the film of the other side follows the set number (see turn).
   `rep` is the length of one repetition in seconds; `hold` marks a position that is held still.
   Two levels that move differently but share a figure key and a pace cannot be told apart that way. LEVELS names such a level outright,
   as programme id, exercise id and the level's tag, and is looked up before the figure key. It holds those collisions only. */
(function () {
  'use strict';
  const FILMS = {
    pompki: [{ base: 'wideo/3d/pompki', rep: 3 }, { base: 'wideo/3d/pompki-t30-10-08-05', rep: 5.3, tempo: [3, 1, 0.8, 0.5] }],
    pompki_kolana: [{ base: 'wideo/3d/pompki_kolana', rep: 3 }],
    pike: [{ base: 'wideo/3d/pike', rep: 3 }, { base: 'wideo/3d/pike-t30-04-10-05', rep: 4.9, tempo: [3, 0.4, 1, 0.5] }],
    klep: [{ base: 'wideo/3d/klep', rep: 3 }],
    plank: [{ base: 'wideo/3d/plank', hold: true }],
    plank_kolana: [{ base: 'wideo/3d/plank_kolana', hold: true }],
    plank_noga: [{ base: 'wideo/3d/plank_noga', rep: 6, tempo: [1, 2, 1, 2] }],
    deadbug: [{ base: 'wideo/3d/deadbug', rep: 6, tempo: [3.5, 0.5, 1.5, 0.5] }],
    deadbug_prosta: [{ base: 'wideo/3d/deadbug_prosta', rep: 6, tempo: [3.5, 0.5, 1.5, 0.5] }],
    triceps: [{ base: 'wideo/3d/triceps', rep: 3 }],
    triceps_kolana: [{ base: 'wideo/3d/triceps_kolana', rep: 3 }],
    brzuszki: [{ base: 'wideo/3d/brzuszki', rep: 3.2, tempo: [1.1, 0.7, 1.1, 0.3] }],
    brzuszki_dlugie: [{ base: 'wideo/3d/brzuszki_dlugie', rep: 5, tempo: [1.5, 1, 2, 0.5] }],
    rowerek: [{ base: 'wideo/3d/rowerek', rep: 2.3 }, { base: 'wideo/3d/rowerek-t15-20-15-20', rep: 7, tempo: [1.5, 2, 1.5, 2] }],
    rowerek_lekki: [{ base: 'wideo/3d/rowerek_lekki', rep: 3.6, tempo: [1.4, 0.4, 1.4, 0.4] }],
    boczna: [{ base: 'wideo/3d/boczna', hold: true }],
    boczna_kolana: [{ base: 'wideo/3d/boczna_kolana', hold: true }],
    boczna_noga: [{ base: 'wideo/3d/boczna_noga', hold: true }],
    yw: [{ base: 'wideo/3d/yw', rep: 4.6 }],
    bridge2: [{ base: 'wideo/3d/bridge2', rep: 3.5, tempo: [1.1, 1, 1.1, 0.3] }],
    bridge: [{ base: 'wideo/3d/bridge', rep: 3 }, { base: 'wideo/3d/bridge-t11-30-11-04', rep: 5.6, tempo: [1.1, 3, 1.1, 0.4] }],
    bridge_hantla: [{ base: 'wideo/3d/bridge_hantla', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    przysiady: [{ base: 'wideo/3d/przysiady', rep: 3 }, { base: 'wideo/3d/przysiady-t30-20-11-05', rep: 6.6, tempo: [3, 2, 1.1, 0.5] }],
    polprzysiad: [{ base: 'wideo/3d/polprzysiad', rep: 3 }],
    kolana: [{ base: 'wideo/3d/kolana', rep: 4.8, tempo: [2, 0.4, 2, 0.4] }],
    kolana_zgiete: [{ base: 'wideo/3d/kolana_zgiete', rep: 4.8, tempo: [2, 0.4, 2, 0.4] }],
    kolana_biodra: [{ base: 'wideo/3d/kolana_biodra', rep: 6.4, tempo: [2, 1, 3, 0.4] }],
    kostki: [{ base: 'wideo/3d/kostki', rep: 2 }],
    kostki_gora: [{ base: 'wideo/3d/kostki_gora', rep: 4, tempo: [1.5, 0.5, 1.5, 0.5] }],
    lydki: [{ base: 'wideo/3d/lydki', rep: 4.4, tempo: [1, 1, 2, 0.4] }],
    lydki_hantla: [{ base: 'wideo/3d/lydki_hantla', rep: 4.4, tempo: [1, 1, 2, 0.4] }],
    wykroki: [{ base: 'wideo/3d/wykroki', rep: 3 }, { base: 'wideo/3d/wykroki-t12-20-12-04', rep: 4.8, tempo: [1.2, 2, 1.2, 0.4] }],
    wykroki_hantle: [{ base: 'wideo/3d/wykroki_hantle', rep: 4.1, tempo: [1.5, 1, 1.2, 0.4] }],
    bulgarski: [{ base: 'wideo/3d/bulgarski', rep: 4.1, tempo: [2, 0.4, 1.2, 0.5] }],
    bulgarski_hantle: [{ base: 'wideo/3d/bulgarski_hantle', rep: 5.7, tempo: [3, 1, 1.2, 0.5] }, { base: 'wideo/3d/bulgarski_hantle-t40-20-12-05', rep: 7.7, tempo: [4, 2, 1.2, 0.5] }],
    rdl: [{ base: 'wideo/3d/rdl', rep: 4.5, tempo: [2, 0.5, 1.5, 0.5] }],
    rdl_hantla: [{ base: 'wideo/3d/rdl_hantla', rep: 5.5, tempo: [3, 0.5, 1.5, 0.5] }],
    rdl_hantle: [{ base: 'wideo/3d/rdl_hantle', rep: 6, tempo: [3, 1, 1.5, 0.5] }],
    przysiady_hantle: [{ base: 'wideo/3d/przysiady_hantle', rep: 5.6, tempo: [3, 1, 1.1, 0.5] }],
    wyciskanie: [{ base: 'wideo/3d/wyciskanie', rep: 5.6, tempo: [1.2, 1, 3, 0.4] }],
    biceps_hantle: [{ base: 'wideo/3d/biceps_hantle', rep: 5.6, tempo: [1.2, 1, 3, 0.4] }],
    guma: [{ base: 'wideo/3d/guma', rep: 3 }, { base: 'wideo/3d/guma-t11-20-11-04', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    sciaganie: [{ base: 'wideo/3d/sciaganie', rep: 3.9, tempo: [1.1, 0.4, 2, 0.4] }, { base: 'wideo/3d/sciaganie-t11-20-11-04', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    biceps: [{ base: 'wideo/3d/biceps', rep: 3.9, tempo: [1.1, 0.4, 2, 0.4] }],
    przysiady_guma: [{ base: 'wideo/3d/przysiady_guma', rep: 3 }],
    wioslo: [{ base: 'wideo/3d/wioslo', rep: 3 }, { base: 'wideo/3d/wioslo-t11-20-11-04', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    wioslo2: [{ base: 'wideo/3d/wioslo2', rep: 3 }, { base: 'wideo/3d/wioslo2-t11-20-11-04', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    wioslo_hantla: [{ base: 'wideo/3d/wioslo_hantla', rep: 5.5, tempo: [1.1, 2, 2, 0.4] }],
    pompki_guma: [{ base: 'wideo/3d/pompki_guma', rep: 3 }],
    superman: [{ base: 'wideo/3d/superman', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    birddog: [{ base: 'wideo/3d/birddog', rep: 4.6, tempo: [1.1, 2, 1.1, 0.4] }],
    podciaganie: [{ base: 'wideo/3d/podciaganie', rep: 5.5, tempo: [1.5, 0.5, 3, 0.5] }],
    /* Stretching. These films first teach the position step by step; the last shot shows the exercise at the pace of its level. An exercise that
       does both sides inside one set shows the left side, which comes first in its text. */
    k_9090: [{ base: 'wideo/3d/k_9090', rep: 6, tempo: [2.5, 0.5, 2.5, 0.5] }],
    k_komora: [{ base: 'wideo/3d/k_komora', rep: 9, tempo: [1.5, 5, 1.5, 1] }],
    k_wykrok: [{ base: 'wideo/3d/k_wykrok', hold: true, turns: true }],
    k_zaba: [{ base: 'wideo/3d/k_zaba', rep: 11 }],
    k_rock: [{ base: 'wideo/3d/k_rock', rep: 11, tempo: [3, 4, 3, 1], turns: true }],
    k_kon: [{ base: 'wideo/3d/k_kon', hold: true }],
    k_kozak: [{ base: 'wideo/3d/k_kozak', rep: 6.5 }],   /* goes from leg to leg inside the set */
    k_opuszczanie_zgieta: [{ base: 'wideo/3d/k_opuszczanie_zgieta', rep: 5.8, tempo: [3, 0.3, 2, 0.5] }],
    k_opuszczanie: [{ base: 'wideo/3d/k_opuszczanie', rep: 5.8, tempo: [3, 0.3, 2, 0.5] }],
    r_robak: [{ base: 'wideo/3d/r_robak', rep: 5.8, tempo: [3.5, 0.3, 1.5, 0.5] }]
  };
  const LEVELS = {
    'sila.lydki.Trudniej': { base: 'wideo/3d/lydki_jedna', rep: 4.4, tempo: [1, 1, 2, 0.4] },   /* one leg at a time; the plan gives it the same figure and pace as the standard level */
    'sila.yw.Trudniej': { base: 'wideo/3d/yw-t11-40-11-04', rep: 6.6, tempo: [1.1, 4, 1.1, 0.4] },   /* the level's text asks for the longer hold, its data gives no pace */
    'rozciaganie.k_9090.Łatwiej': { base: 'wideo/3d/k_9090_rece', rep: 6, tempo: [2.5, 0.5, 2.5, 0.5] },   /* hands on the floor behind the body */
    'rozciaganie.r_klek.Standard': { base: 'wideo/3d/s_zginacz', hold: true, sides: true }   /* a retired exercise with another text has the same figure and keeps its drawing */
  };
  /* The programme after a birth has films of its own, with a female figure, named by exercise and level ("most.Standard"). It shares figure keys with
     other programmes, so it is never looked up by key: a level without a film here keeps its drawing. */
  const BIRTH = {};
  const birth = level => { const m = /(?:^|\.)porod\.([^.~]+)(?:~[^.]*)?\.(.+)$/.exec(level || ''); return m ? m[1] + '.' + m[2] : null; };
  const SRC = ['sila.', 'rozciaganie.'];   /* the programmes whose figures the films show */
  const W = 960, H = 480;
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  /* api: { label, cap, on(): is the motion switched on, set(v): remember the choice } */
  /* the film of a figure key at the pace of a level, or nothing */
  function match(key, tempo, level) {
    /* The level names its programme ("porod.bokdeska.Standard", or "w1abc.porod.bokdeska.Standard" in a copy). */
    const own1 = birth(level); if (own1) return Object.prototype.hasOwnProperty.call(BIRTH, own1) ? BIRTH[own1] : null;
    /* an own programme (custom.js) names the figures of its exercises with the programme they come from: "sila.pompki".
       Such an exercise shows the films of its source; the tag of its level still tells two levels with one key apart. */
    const src = typeof key === 'string' && SRC.find(s => key.indexOf(s) === 0);
    if (src) {
      key = key.slice(src.length);
      /* "w1abc.sila.lydki.Trudniej" or "w1abc.sila.lydki~2.Trudniej" names the level "sila.lydki.Trudniej" */
      const at = level ? level.indexOf('.' + src) : -1; if (at > 0) level = level.slice(at + 1).replace(/~[^.]*\./, '.');
    }
    if (level && Object.prototype.hasOwnProperty.call(LEVELS, level)) return LEVELS[level];
    const L = FILMS[key]; if (!L) return null;
    const own = tempo && tempo.length === 4 ? tempo : null;
    return L.find(F => own ? !!F.tempo && F.tempo.every((x, i) => x === own[i]) : !F.tempo) || null;
  }
  /* a one-sided exercise (`sides`) has a second film, <base>-m: the mirror image, shown for the right side */
  const look = (F, mirror) => F.base + (mirror && (F.sides || F.turns) ? '-m' : '') + (document.documentElement.classList.contains('dark') ? '-dark' : '-light');
  /* A small still of the film for lists and previews (720 x 480, shown from 84 x 56 to about 300 wide), so an exercise looks the same wherever it stands.
     Nothing when the level has no film: the caller then draws as before. */
  function still(key, tempo, level) {
    const F = match(key, tempo, level); if (!F) return null;
    const i = el('img', 'f3s'); i.src = look(F) + '-s.jpg'; i.alt = ''; i.width = 360; i.height = 240; i.decoding = 'async'; i.setAttribute('aria-hidden', 'true');
    return i;
  }
  /* An exercise whose text says the legs change with every set (`turns`) has no side of its own in the app, only sets. The set that is on is the
     marked one in the row of sets under the picture: the first, third... are the left side, the second, fourth... the right one.
     A preview without such a row shows the left side. */
  function turn(box) {
    for (let n = box.parentElement; n; n = n.parentElement) {
      const sets = n.querySelector('.sets'); if (!sets) continue;
      const at = Array.prototype.findIndex.call(sets.children, i => i.classList.contains('cur')); return at > 0 && at % 2 === 1;
    }
    return false;
  }
  function build(key, tempo, api) {
    const F = match(key, tempo, api.level); if (!F) return null;
    const own = tempo && tempo.length === 4 ? tempo : null, src = look(F, api.mirror);
    let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    const box = el('div', 'fig film3d'), v = el('video'), cap = el('div', 'figcap', api.cap || '');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = still ? 'none' : 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback'); v.setAttribute('aria-label', 'Film: ' + api.label);
    v.width = W; v.height = H; const put = s => { v.poster = s + '.jpg'; v.src = s + '.mp4'; };
    /* the row of sets is added to the screen after the picture, so the side is read once the screen is complete and before it is drawn */
    if (F.turns) Promise.resolve().then(() => { put(look(F, turn(box))); if (!still) set(); }); else put(src);
    box.append(v, cap); if (!api.cap) cap.hidden = true;
    /* a level with its own tempo has it written out, in the words the drawings use */
    const sec = x => String(Math.max(1, Math.round(x * 2) / 2)).replace('.', ',') + '\u00a0s';
    const parts = own ? ['Ruch ' + sec(own[0])].concat(own[1] >= 0.8 ? ['zatrzymanie ' + sec(own[1])] : [], ['powr\u00f3t ' + sec(own[2])], own[3] >= 0.8 ? ['zatrzymanie ' + sec(own[3])] : []).join(', ') + '. ' : '';
    const pace = el('p', 'figtempo', F.hold ? 'Pozycj\u0119 trzymasz nieruchomo. Film pokazuje u\u0142o\u017cenie cia\u0142a.' : 'Jedno powt\u00f3rzenie trwa oko\u0142o ' + sec(F.rep) + '. ' + parts + 'Film pokazuje to tempo.');
    /* with reduced motion the still stays and nothing plays */
    if (still) { box.append(pace); return box; }
    const tg = el('button', 'figbtn'); tg.type = 'button';
    const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const set = () => {
      const on = api.on();
      tg.textContent = on ? 'Zatrzymaj ruch' : 'Poka\u017c ruch'; tg.setAttribute('aria-pressed', on);
      if (on) play(); else v.pause();
    };
    tg.addEventListener('click', () => { api.set(!api.on()); set(); });
    v.addEventListener('click', () => tg.click());
    /* a film that left the screen (a folded card, another tab) does not keep decoding */
    try { document.addEventListener('visibilitychange', () => { if (!v.isConnected) return; if (document.hidden) v.pause(); else if (api.on()) play(); }); } catch (e) {}
    box.append(tg, pace); if (!F.turns) set();
    return box;
  }
  /* files: every base path, for the checks that compare this list with what the service worker keeps */
  window.FORMA_FILM3D = { build: build, still: still, films: FILMS, levels: LEVELS, birth: BIRTH, files: Object.keys(FILMS).reduce((a, k) => a.concat(FILMS[k]), []).concat(Object.keys(LEVELS).map(k => LEVELS[k]), Object.keys(BIRTH).map(k => BIRTH[k])).reduce((a, F) => a.concat(F.sides || F.turns ? [F.base, F.base + '-m'] : [F.base]), []) };
})();
