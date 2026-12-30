/* Exercise films rendered from the app's own 3D figure (tools/film3d). An exercise listed here shows its film in the drawing's place:
   muted, inline, looping, in the look that matches the theme. Every other exercise keeps its drawing.
   The key is the figure key of the plans, so the plans themselves stay untouched. A level with its own tempo keeps the drawing,
   because the film is rendered at the standard pace. */
(function () {
  'use strict';
  const FILMS = {
    pompki: { base: 'wideo/3d/pompki', rep: 3, w: 960, h: 480 }
  };
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  /* api: { label, cap, on(): is the motion switched on, set(v): remember the choice } */
  function build(key, tempo, api) {
    const F = FILMS[key]; if (!F || (tempo && tempo.length === 4)) return null;
    const dark = document.documentElement.classList.contains('dark'), src = F.base + (dark ? '-dark' : '-light');
    let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    const box = el('div', 'fig film3d'), v = el('video'), cap = el('div', 'figcap', api.cap || '');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = still ? 'none' : 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback'); v.setAttribute('aria-label', 'Film: ' + api.label);
    v.width = F.w; v.height = F.h; v.poster = src + '.jpg'; v.src = src + '.mp4';
    box.append(v, cap); if (!api.cap) cap.hidden = true;
    const pace = el('p', 'figtempo', 'Jedno powt\u00f3rzenie trwa oko\u0142o ' + F.rep + '\u00a0s. Film pokazuje to tempo.');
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
  window.FORMA_FILM3D = { build: build, films: FILMS };
})();
