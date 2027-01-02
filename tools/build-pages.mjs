/*
  Builds the static pages search engines can read: one per programme, one per exercise, a list of all
  exercises and sitemap.xml. The app itself draws everything with scripts, which a crawler may not run;
  these pages carry the same descriptions and drawings as plain HTML and lead into the app.

    node tools/build-pages.mjs                 write the pages
    node tools/build-pages.mjs --check         exit 1 when the pages on disk differ from the plans
    node tools/build-pages.mjs --base https://example.com/     the address the site is served from
    node tools/build-pages.mjs --with-porod    include the programme "Po porodzie" (left out by default)

  No dependencies. Links between the pages are relative, so the site works under any path; only the
  canonical links, the Open Graph addresses and the sitemap need the base address.
*/
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = n => args.includes(n)
const BASE = ((args[args.indexOf('--base') + 1] && args.includes('--base')) ? args[args.indexOf('--base') + 1] : 'https://had3r.github.io/kalistenika/').replace(/\/?$/, '/')
const PROGRAMMES = ['sila', 'rozciaganie'].concat(flag('--with-porod') ? ['porod'] : [])

/* the plans, loaded the way the page loads them */
const ctx = { console }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx)
const run = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })
run('plans.js'); ctx.KALISTENIKA_REGISTRY.forEach(r => run(r.file)); run('miesnie.js')
const MZ = ctx.KALISTENIKA_MUSCLE_UI
const PLANS = ctx.KALISTENIKA_PLANS.filter(p => PROGRAMMES.includes(p.id))

// the plans name bands by the colours of one set; a page for everybody names the resistance instead (same rule as custom.js)
const BANDS = ['', 'bardzo lekk', 'lekk', 'średni', 'mocn', 'bardzo mocn']
const plain = t => String(t == null ? '' : t).replace(/(żółt|pomarańczow|zielon|niebiesk|czarn)(a|ą|ej)(\s+gum[a-ząęy]+)?\s*\(([1-5])\/7\)/gi, (m, c, end, noun, n) => { let w = BANDS[+n] + end; if (/^[ŻPZNC]/.test(c)) w = w[0].toUpperCase() + w.slice(1); return w + (noun || '') })
const esc = s => plain(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const MAP = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' }
const slug = s => String(s).toLowerCase().replace(/[ąćęłńóśźż]/g, c => MAP[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const t = s.slice(0, n - 1); return t.slice(0, Math.max(t.lastIndexOf(' '), 40)) + '…' }
const plural = (n, one, few, many) => n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many

/* one pose of a figure as a still drawing; the same shapes the app animates */
function pose(P, k, label) {
  const A = P[k] || P[0]; if (!A) return ''
  let lo = 1e9, hi = -1e9
  const lines = A.l.map(l => { if (l.k !== 'band' && l.k !== 'prop') for (let j = 0; j < l.p.length; j += 2) { lo = Math.min(lo, l.p[j]); hi = Math.max(hi, l.p[j]) } const pts = l.p.map(v => (+v).toFixed(1)).join(' '); return `<polyline class="u k-${l.k}" points="${pts}"/><polyline class="t k-${l.k}" points="${pts}"/>` }).join('')
  return `<svg viewBox="0 -8 120 81" role="img" aria-label="${esc(label)}"><polygon class="mat" points="13,60 107,60 119,72 1,72"/><ellipse class="shadow" cx="${((lo + hi) / 2).toFixed(1)}" cy="67.5" rx="${Math.max(8, (hi - lo) / 2 * 0.95).toFixed(1)}" ry="2.8"/>${lines}<circle class="hu" cx="${A.h[0]}" cy="${A.h[1]}" r="6.5"/><circle class="head" cx="${A.h[0]}" cy="${A.h[1]}" r="6.2"/></svg>`
}
const figure = (plan, key, name) => { const P = plan.figures[key]; if (!P) return ''; const two = P[1] && P[1].l && P[1].l.length === P[0].l.length; return `<div class="figs${two ? ' two' : ''}"><figure>${pose(P, 0, 'Rysunek: ' + name + ', początek ruchu')}${two ? '<figcaption>Początek</figcaption>' : ''}</figure>${two ? `<figure>${pose(P, 1, 'Rysunek: ' + name + ', koniec ruchu')}<figcaption>Koniec</figcaption></figure>` : ''}</div>` }
const sideOf = (x, l) => x.sides ? 'na stronę' : (l.side != null ? l.side : (x.side || ''))
const dose = (x, l) => { const n = x.sides ? l.sets / 2 : l.sets; return (x.sides && n <= 1 ? '' : n + ' × ') + (l.lo === l.hi || l.hi == null ? l.lo : l.lo + '–' + l.hi) + (x.unit === 's' ? ' s' : '') + (sideOf(x, l) ? ' ' + sideOf(x, l) : '') }
const gear = (x, l) => l.gear ? l.gear : (l.band || x.band) ? 'guma oporowa' : 'bez sprzętu'

const head = (o) => `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${esc(BASE + o.path)}">
<meta property="og:type" content="${o.type || 'article'}">
<meta property="og:site_name" content="Forma">
<meta property="og:locale" content="pl_PL">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${esc(BASE + o.path)}">
<meta property="og:image" content="${esc(BASE + (o.image || 'icon-512.png'))}">
<meta name="twitter:card" content="${o.image ? 'summary_large_image' : 'summary'}">
<meta name="theme-color" content="#0b0c11">
<link rel="icon" href="${o.up}icon.svg" type="image/svg+xml">
<link rel="manifest" href="${o.up}manifest.webmanifest">
<link rel="stylesheet" href="${o.up}strony.css">
</head>
<body>
<header class="top"><a class="brand" href="${o.up}"><b>Forma</b><span>trening w domu</span></a><nav><a href="${o.up}cwiczenia/">Ćwiczenia</a><a class="cta" href="${o.up}">Otwórz aplikację</a></nav></header>
<main>
`
const foot = up => `</main>
<footer class="foot"><p><b>Forma</b> to darmowa aplikacja z planami ćwiczeń w domu. Działa bez konta i bez internetu, a wyniki zostają na Twoim urządzeniu.</p><p><a href="${up}">Otwórz aplikację</a> · <a href="${up}cwiczenia/">Wszystkie ćwiczenia</a></p><p class="small">Opisy mają charakter ogólny i nie zastępują porady lekarza ani fizjoterapeuty. Ból w stawie albo w plecach oznacza, że trzeba przerwać ćwiczenie.</p></footer>
</body>
</html>
`
const startBox = (up, text) => `<aside class="start"><div><b>${esc(text)}</b><span>Rysunek pokazuje ruch i tempo, stoper pilnuje przerw, a wyniki zapisują się same. Bez konta i bez opłat.</span></div><a class="cta big" href="${up}">Zacznij bez konta</a></aside>`

const out = new Map()
const exPages = []
for (const P of PLANS) {
  const live = new Set(); P.workouts.filter(w => !w.retired).forEach(w => w.ex.forEach(id => live.add(id)))
  const pslug = slug(P.short || P.title)
  for (const id of live) {
    const x = P.exercises[id], std = x.levels[x.std] || x.levels[0]
    exPages.push({ P, id, x, std, slug: slug(x.name) + (P.id === 'sila' ? '' : '-' + pslug), pslug })
  }
}
// two exercises may share a name inside one programme (left and right side): the id tells them apart
const seen = new Map(); exPages.forEach(e => { seen.set(e.slug, (seen.get(e.slug) || 0) + 1) }); exPages.forEach(e => { if (seen.get(e.slug) > 1) e.slug += '-' + slug(e.id) })

for (const e of exPages) {
  const { P, x, std } = e, where = P.workouts.filter(w => !w.retired && w.ex.includes(e.id)).map(w => w.name)
  const unit = x.unit === 's' ? 'sekundy' : 'powtórzenia'
  // the muscles of the plan's own version; a version that works something else says so in its own box
  const mz = MZ.of(P.id + '.' + e.id, x.std), mzText = m => m && m.main.length ? MZ.text(m) : ''
  const mzDiff = k => { const t = mzText(MZ.of(P.id + '.' + e.id, k)); return k !== x.std && t && t !== mzText(mz) ? `<p class="mzline">${esc(t)}.</p>` : '' }
  const title = x.name + ': jak robić, wersje i dawki · Forma'
  const desc = cut(x.name + '. ' + (std.note || '') + ' Dawka: ' + dose(x, std) + '.', 158)
  let h = head({ title, desc, path: 'cwiczenia/' + e.slug + '.html', up: '../' })
  h += `<p class="crumb"><a href="../cwiczenia/">Ćwiczenia</a> / <a href="../programy/${e.pslug}.html">${esc(P.short || P.title)}</a></p>
<h1>${esc(x.name)}</h1>
<p class="lead">${esc(dose(x, std))} · przerwa ${x.rest || 60} s · ${esc(gear(x, std))}</p>
${figure(P, std.fig != null ? std.fig : x.fig, x.name)}
<h2>Jak wykonać</h2>
<p>${esc(std.note || 'Opis tego ćwiczenia znajdziesz w aplikacji.')}</p>
${x.opt && !/^opcjonaln/i.test(x.opt) ? `<p class="warn">${esc(x.opt)}</p>` : ''}
${mz ? `<h2>${mz.mode ? 'Co rozciągasz' : 'Które mięśnie pracują'}</h2>
${MZ.html(mz)}` : ''}
${x.levels.length > 1 ? `<h2>Wersje ćwiczenia</h2>
<div class="levels">${x.levels.map((l, k) => `<section><h3>${esc(l.tag)}${k === x.std ? ' <em>w planie</em>' : ''}</h3><p class="what">${esc(l.what || x.name)}</p><p class="dose">${esc(dose(x, l))} · ${esc(gear(x, l))}</p>${k === x.std ? '' : `<p>${esc(l.note || '')}</p>`}${mzDiff(k)}</section>`).join('')}</div>` : ''}
<h2>W planie</h2>
<p>To ćwiczenie jest częścią programu <a href="../programy/${e.pslug}.html">${esc(P.title)}</a>${where.length ? ' (' + esc(where.join(', ')) + ')' : ''}. Dawkę liczysz jako ${unit}, a po każdej serii aplikacja odlicza ${x.rest || 60} sekund przerwy.</p>
${startBox('../', 'Zrób to ćwiczenie z aplikacją')}
`
  out.set('cwiczenia/' + e.slug + '.html', h + foot('../'))
}

for (const P of PLANS) {
  const pslug = slug(P.short || P.title), ws = P.workouts.filter(w => !w.retired)
  const title = P.title + ': plan ćwiczeń w domu · Forma'
  const desc = cut((P.pick || P.lead || '') + ' Plan z rysunkami, opisami i stoperem przerw, za darmo i bez konta.', 158)
  const image = P.video && P.video.still ? P.video.still : null
  let h = head({ title, desc, path: 'programy/' + pslug + '.html', up: '../', image })
  h += `<p class="crumb"><a href="../">Forma</a> / Programy</p>
<h1>${esc(P.title)}</h1>
<p class="lead">${esc(P.lead || P.pick || '')}</p>
${image ? `<img class="cover" src="../${esc(image)}" alt="" width="1280" height="720" loading="lazy">` : ''}
${startBox('../', 'Ten plan czeka w aplikacji')}
${ws.map(w => { const est = ctx.KALISTENIKA_ESTIMATE ? ctx.KALISTENIKA_ESTIMATE_TEXT(ctx.KALISTENIKA_ESTIMATE(P, w, {})) : ''; return `<h2>${esc(w.name)}${w.sub ? ': ' + esc(w.sub) : ''}</h2>
<p class="muted">${w.ex.length} ${plural(w.ex.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}${est ? ', ' + esc(est) : ''}.</p>
<ol class="list">${w.ex.map(id => { const x = P.exercises[id], l = x.levels[x.std] || x.levels[0], pg = exPages.find(q => q.P === P && q.id === id); return `<li><a href="../cwiczenia/${pg.slug}.html">${esc(l.what || x.name)}</a><span>${esc(dose(x, l))}</span></li>` }).join('')}</ol>` }).join('\n')}
${(P.rules || []).length ? `<h2>Zasady</h2><ul class="rules">${P.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
${P.safety ? `<h2>${esc(P.safety.title)}</h2><ul class="rules warn">${P.safety.items.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
`
  out.set('programy/' + pslug + '.html', h + foot('../'))
}

{
  const title = 'Ćwiczenia w domu: opisy, rysunki i dawki · Forma'
  const desc = 'Lista ćwiczeń z planów Formy: ' + PLANS.map(p => (p.short || p.title).toLowerCase()).join(', ') + '. Każde ma rysunek, opis wykonania, łatwiejsze i trudniejsze wersje.'
  let h = head({ title, desc: cut(desc, 158), path: 'cwiczenia/', up: '../', type: 'website' })
  h += `<p class="crumb"><a href="../">Forma</a> / Ćwiczenia</p>
<h1>Ćwiczenia</h1>
<p class="lead">Wszystkie ćwiczenia z planów Formy. Każde ma rysunek, opis wykonania i wersje o różnej trudności.</p>
${PLANS.map(P => `<h2><a href="../programy/${slug(P.short || P.title)}.html">${esc(P.title)}</a></h2>
<ul class="grid">${exPages.filter(e => e.P === P).map(e => `<li><a href="${e.slug}.html">${pose(P.figures[e.std.fig != null ? e.std.fig : e.x.fig] || [], 1, '') ? `<span class="thumb">${pose(P.figures[e.std.fig != null ? e.std.fig : e.x.fig], P.figures[e.std.fig != null ? e.std.fig : e.x.fig][1] ? 1 : 0, 'Rysunek: ' + e.x.name)}</span>` : ''}<b>${esc(e.x.name)}</b><small>${esc(dose(e.x, e.std))}</small></a></li>`).join('')}</ul>`).join('\n')}
${startBox('../', 'Ćwicz z planem, nie z listą')}
`
  out.set('cwiczenia/index.html', h + foot('../'))
}

out.set('strony.css', `/* Styles of the static pages written by tools/build-pages.mjs. Edit them there, not here. */
@font-face{font-family:"Archivo";src:url("font/archivo-latin-ext.woff2") format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap;unicode-range:U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:"Archivo";src:url("font/archivo-latin.woff2") format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
:root{--bg:#f3f2ee;--surface:#fff;--ink:#15171b;--muted:#5f636a;--line:#e3e0d8;--accent:#0b7a6f;--accent-ink:#fff;--soft:#e3efec;--warn:#a3470a;--display:"Archivo",system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#0a0b0f;--surface:#14161c;--ink:#f0f0ec;--muted:#a4a8b0;--line:#262a33;--accent:#3cc4b3;--accent-ink:#071418;--soft:#17302e;--warn:#f0a35e}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:inherit;text-underline-offset:3px}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;background:#0b0c11;color:#fff}
.brand{display:flex;align-items:baseline;gap:10px;text-decoration:none}
.brand b{font-family:var(--display);font-stretch:74%;font-weight:850;font-size:26px;letter-spacing:.02em;text-transform:uppercase}
.brand span{font-size:13px;color:rgba(255,255,255,.7)}
.top nav{display:flex;align-items:center;gap:16px;font-size:15px}
.cta{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:6px 16px;background:#45d6c3;color:#071418;font-family:var(--display);font-stretch:80%;font-weight:800;letter-spacing:.05em;text-transform:uppercase;text-decoration:none;clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)}
.cta.big{min-height:56px;padding:8px 26px;font-size:19px;white-space:nowrap}
main{max-width:820px;margin:0 auto;padding:18px 18px 40px}
.crumb{margin:0 0 6px;font-size:14px;color:var(--muted)}
h1{margin:0 0 10px;font-family:var(--display);font-stretch:72%;font-weight:850;font-size:clamp(40px,11vw,76px);line-height:.94;text-transform:uppercase;text-wrap:balance;overflow-wrap:anywhere}
h2{margin:34px 0 10px;font-family:var(--display);font-stretch:78%;font-weight:800;font-size:21px;letter-spacing:.05em;text-transform:uppercase}
h2::before{content:"";display:inline-block;width:10px;height:15px;margin-right:10px;background:var(--accent);transform:skewX(-20deg)}
h2 a{text-decoration:none}
h3{margin:0 0 4px;font-family:var(--display);font-stretch:80%;font-weight:800;font-size:16px;letter-spacing:.05em;text-transform:uppercase}
h3 em{font-style:normal;font-weight:600;font-size:12px;color:var(--accent);margin-left:6px}
p{margin:0 0 12px;text-wrap:pretty}
.lead{font-size:18px;color:var(--muted)}
.muted,.small{color:var(--muted);font-size:15px}
.warn{color:var(--warn)}
.figs{display:grid;gap:12px;margin:18px 0}
.figs.two{grid-template-columns:repeat(2,minmax(0,1fr))}
figure{margin:0;padding:10px 12px 8px;background:var(--soft);border-radius:14px;text-align:center}
figcaption{font-size:13px;color:var(--muted)}
svg{display:block;width:100%;height:auto;max-height:240px;fill:none;stroke-linecap:round;stroke-linejoin:round;--f:color-mix(in srgb,var(--ink) 64%,var(--accent))}
.mat{fill:color-mix(in srgb,var(--accent) 20%,var(--soft));stroke:none}
.shadow{fill:var(--f);opacity:.16;stroke:none}
.u{display:none}
.t.k-near{stroke:color-mix(in srgb,var(--f) 88%,var(--soft));stroke-width:5}
.t.k-body{stroke:color-mix(in srgb,var(--f) 88%,var(--soft));stroke-width:6.4}
.t.k-far{stroke:color-mix(in srgb,var(--f) 52%,var(--soft));stroke-width:4.8}
.t.k-band{stroke:var(--accent);stroke-width:2.2}
.t.k-prop{stroke:color-mix(in srgb,var(--ink) 30%,var(--soft));stroke-width:3}
.hu{display:none}
.head{fill:color-mix(in srgb,var(--f) 80%,var(--soft));stroke:none}
.levels{display:grid;gap:10px}
.levels section{padding:14px 16px;background:var(--surface);border:1px solid var(--line);border-radius:12px}
.levels p{margin:0 0 4px}
.levels .mzline{margin-top:6px;color:var(--muted);font-size:15px}
.mz{display:flex;align-items:center;gap:14px;margin:12px 0}
.mzpic{flex:0 0 124px;max-width:36%}
.mzsvg{display:block;width:100%;height:auto;max-height:none;overflow:visible;--mzb:color-mix(in srgb,var(--ink) 15%,var(--surface));--mz2:color-mix(in srgb,var(--accent) 48%,var(--surface))}
.mzsvg rect,.mzsvg circle,.mzsvg ellipse{stroke:none}
.mzsvg path{stroke-width:2.6;stroke-linejoin:round}
.mzsvg .mzb{fill:var(--mzb);stroke:var(--mzb)}
.mzsvg .mz2{fill:var(--mz2);stroke:var(--mz2)}
.mzsvg .mz1{fill:var(--accent);stroke:var(--accent)}
.mzsvg line{fill:none}
.mzsvg path.mz1,.mzsvg path.mz2{stroke-width:1.2}
.mzcap{display:flex;justify-content:space-around;margin-top:2px;font-size:11px;line-height:1.2;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.mztxt{flex:1;min-width:0}
.mztxt p{margin:0;font-size:15px;line-height:1.35;text-wrap:pretty}
.mztxt p+p{margin-top:5px}
.mztxt b{display:block;font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.mztxt .mzmain b{color:var(--accent)}
.mztxt .mzmore{color:var(--muted);font-size:14px}
.mz{margin:6px 0 4px}
.mzpic{flex-basis:132px}
.what{font-weight:650}
.dose{color:var(--muted);font-size:15px;font-variant-numeric:tabular-nums}
.list{margin:0;padding:0;list-style:none;counter-reset:n;background:var(--surface);border:1px solid var(--line);border-radius:12px}
.list li{counter-increment:n;display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:10px 14px;border-top:1px solid var(--line)}
.list li:first-child{border-top:0}
.list li a::before{content:counter(n) ". ";color:var(--muted);font-variant-numeric:tabular-nums}
.list li span{color:var(--muted);white-space:nowrap;font-size:15px;font-variant-numeric:tabular-nums}
.rules{margin:0;padding-left:20px;display:grid;gap:8px}
.grid{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.grid a{display:flex;flex-direction:column;gap:2px;height:100%;padding:8px 10px 10px;background:var(--surface);border:1px solid var(--line);border-radius:12px;text-decoration:none}
.grid b{font-size:15px;line-height:1.25}
.grid small{color:var(--muted);font-size:13px}
.thumb{display:block;margin-bottom:4px;background:var(--soft);border-radius:8px;padding:2px 4px}
.thumb svg{max-height:80px}
.cover{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;margin:14px 0;border-radius:14px;clip-path:polygon(0 0,100% 0,100% calc(100% - 24px),0 100%)}
.start{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:30px 0 6px;padding:20px;background:#0b0c11;color:#fff;border-radius:14px;clip-path:polygon(0 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%)}
.start div{display:flex;flex-direction:column;gap:4px;flex:1 1 260px}
.start b{font-family:var(--display);font-stretch:78%;font-weight:800;font-size:22px;letter-spacing:.03em;text-transform:uppercase;line-height:1.1}
.start span{font-size:15px;color:rgba(255,255,255,.76)}
.foot{max-width:820px;margin:0 auto;padding:20px 18px 40px;border-top:1px solid var(--line);font-size:15px;color:var(--muted)}
.foot b{color:var(--ink)}
@media (max-width:420px){.top nav a:not(.cta){display:none}.cta.big{width:100%}}
`)

const today = new Date().toISOString().slice(0, 10)
const pages = [...out.keys()].filter(k => k.endsWith('.html')).map(k => k.replace(/index\.html$/, '')).sort()
// the date in the sitemap changes only when the list of pages or their text does, so a rebuild without changes writes nothing new
const body = ['', ...pages].map(p => BASE + p)
const oldMap = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8') : ''
const changed = [...out].some(([f, t]) => !fs.existsSync(path.join(ROOT, f)) || fs.readFileSync(path.join(ROOT, f), 'utf8') !== t) || body.some(u => !oldMap.includes('<loc>' + u + '</loc>'))
const date = !changed && /<lastmod>([\d-]+)<\/lastmod>/.exec(oldMap) ? /<lastmod>([\d-]+)<\/lastmod>/.exec(oldMap)[1] : today
out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`)

/* the manifest must keep working under any path: relative start and scope, icons that exist */
const problems = []
try {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'))
  if (!m.name || !m.short_name) problems.push('manifest: name and short_name are required')
  for (const k of ['start_url', 'scope']) if (!m[k] || /^(\/|https?:)/.test(m[k])) problems.push('manifest: ' + k + ' must be relative, it is ' + JSON.stringify(m[k]))
  if (!Array.isArray(m.icons) || !m.icons.some(i => /512/.test(i.sizes))) problems.push('manifest: a 512 px icon is required')
  ;(m.icons || []).forEach(i => { if (/^(\/|https?:)/.test(i.src) || !fs.existsSync(path.join(ROOT, i.src))) problems.push('manifest: icon ' + i.src + ' is missing or not relative') })
} catch (e) { problems.push('manifest: cannot be read, ' + e.message) }
for (const [f, t] of out) { if (f.endsWith('.html')) { for (const m of t.matchAll(/(?:href|src)="([^"]+)"/g)) { const u = m[1]; if (/^(https?:|#|data:)/.test(u)) continue; const target = path.join(ROOT, path.dirname(f), u.split('#')[0]); const rel = path.relative(ROOT, target).replace(/\\/g, '/'); const key = rel === '' ? 'index.html' : rel.endsWith('/') || !path.extname(rel) ? rel.replace(/\/?$/, '/') + 'index.html' : rel; if (!out.has(key) && !fs.existsSync(path.join(ROOT, key))) problems.push(f + ': broken link ' + u) } } }

if (flag('--check')) {
  const stale = [...out].filter(([f, t]) => !fs.existsSync(path.join(ROOT, f)) || fs.readFileSync(path.join(ROOT, f), 'utf8') !== t).map(([f]) => f)
  const extra = ['cwiczenia', 'programy'].flatMap(d => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).map(n => d + '/' + n) : []).filter(f => !out.has(f))
  if (stale.length || extra.length || problems.length) { console.log('NOT UP TO DATE\n' + [...stale.map(f => 'stale: ' + f), ...extra.map(f => 'left over: ' + f), ...problems].join('\n')); process.exit(1) }
  console.log('pages up to date: ' + out.size + ' files'); process.exit(0)
}
for (const d of ['cwiczenia', 'programy']) { fs.mkdirSync(path.join(ROOT, d), { recursive: true }); for (const n of fs.readdirSync(path.join(ROOT, d))) if (!out.has(d + '/' + n)) fs.unlinkSync(path.join(ROOT, d, n)) }
for (const [f, t] of out) fs.writeFileSync(path.join(ROOT, f), t)
console.log('written ' + out.size + ' files: ' + exPages.length + ' exercises, ' + PLANS.length + ' programmes, list, styles, sitemap')
if (problems.length) { console.log(problems.join('\n')); process.exit(1) }
