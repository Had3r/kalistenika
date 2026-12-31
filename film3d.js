/* Exercise films rendered from the app's own 3D figure (tools/film3d). An exercise listed here shows its film in the drawing's place:
   muted, inline, looping, in the look that matches the theme. Every other exercise keeps its drawing.
   The key is the figure key of the plans, so the plans themselves stay untouched. A film is rendered at one pace: `tempo` when the
   level it shows sets its own four numbers, none when it moves at the standard pace. A level at another pace keeps the drawing.
   `rep` is the length of one repetition in seconds; `hold` marks a position that is held still. */
(function () {
  'use strict';
  const FILMS = {
    pompki: { base: 'wideo/3d/pompki', rep: 3, w: 960, h: 480 },
    pike: { base: 'wideo/3d/pike', rep: 3, w: 960, h: 480 },
    plank: { base: 'wideo/3d/plank', hold: true, w: 960, h: 480 },
    deadbug: { base: 'wideo/3d/deadbug', rep: 6, tempo: [3.5, 0.5, 1.5, 0.5], w: 960, h: 480 }
  };
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  /* api: { label, cap, on(): is the motion switched on, set(v): remember the choice } */
  /* the film of a figure key at the pace of a level, or nothing */
  function match(key, tempo) {
    const F = FILMS[key]; if (!F) return null;
    const own = tempo && tempo.length === 4 ? tempo : null;
    return (own ? !(F.tempo && F.tempo.every((x, i) => x === own[i])) : !!F.tempo) ? null : F;
  }
  const look = F => F.base + (document.documentElement.classList.contains('dark') ? '-dark' : '-light');
  /* A small still of the film for lists and previews (360 x 240, shown at 84 x 56 and up), so an exercise looks the same wherever it stands.
     Nothing when the level has no film: the caller then draws as before. */
  function still(key, tempo) {
    const F = match(key, tempo); if (!F) return null;
    const i = el('img', 'f3s'); i.src = look(F) + '-s.jpg'; i.alt = ''; i.width = 360; i.height = 240; i.decoding = 'async'; i.setAttribute('aria-hidden', 'true');
    return i;
  }
  function build(key, tempo, api) {
    const F = match(key, tempo); if (!F) return null;
    const own = tempo && tempo.length === 4 ? tempo : null, src = look(F);
    let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    const box = el('div', 'fig film3d'), v = el('video'), cap = el('div', 'figcap', api.cap || '');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = still ? 'none' : 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback'); v.setAttribute('aria-label', 'Film: ' + api.label);
    v.width = F.w; v.height = F.h; v.poster = src + '.jpg'; v.src = src + '.mp4';
    box.append(v, cap); if (!api.cap) cap.hidden = true;
    /* a level with its own tempo has it written out, in the words the drawings use */
    const sec = x => String(Math.max(1, Math.round(x * 2) / 2)).replace('.', ',') + '\u00a0s';
    const parts = own ? ['Ruch ' + sec(own[0])].concat(own[1] >= 0.8 ? ['zatrzymanie ' + sec(own[1])] : [], ['powr\u00f3t ' + sec(own[2])], own[3] >= 0.8 ? ['zatrzymanie ' + sec(own[3])] : []).join(', ') + '. ' : '';
    const pace = el('p', 'figtempo', F.hold ? 'Pozycj\u0119 trzymasz nieruchomo. Film pokazuje u\u0142o\u017cenie cia\u0142a.' : 'Jedno powt\u00f3rzenie trwa oko\u0142o ' + F.rep + '\u00a0s. ' + parts + 'Film pokazuje to tempo.');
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
    box.append(tg, pace); set();
    return box;
  }
  window.FORMA_FILM3D = { build: build, still: still, films: FILMS };
})();
