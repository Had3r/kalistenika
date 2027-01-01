# Forma (trening w domu)

A web app for training at home, built as a small product: it works on a phone, a tablet and a desktop window, and it holds any number of programmes. Three come with it:

- **Kalistenika w domu**: three strength workouts done in rotation (A, B, C). They have no stretching at the end: stretching is the separate programme below.
- **Po porodzie**: a gentle return to exercise after childbirth, in three stages. It is general guidance, not medical advice; the app says so and defers to a doctor and a pelvic health physiotherapist.
- **Rozciąganie**: stretching as a block of its own, for any day (on a Kalistenika day: after the strength workout, never right before it). Four sessions from about a quarter of an hour to half an hour. By default ("Klikam sam") every hold starts on a tap and the app times it; the next position then waits for the next tap and nothing advances on a timer. The other choice ("Prowadź mnie", kept under `kalistenika-prowadzenie-v1`) is hands-free: a preparation countdown of 10, 20 or 30 seconds (20 by default, kept under `kalistenika-odliczanie-v1`) runs before each new position, with "Start teraz" and "Poczekaj" to skip or hold it. The choice sits on the warm-up screen and in the settings. Every exercise has a film.

Each programme shows one exercise per screen with difficulty levels, an animated figure, a rest timer with sound, short video demos, own notes and a log of results. The film button sits under the figure, outside the fold. The last five seconds of every hold and rest are marked (colour, size and a pulse once a second), and when the time is up a band across the screen stays until the next tap; with reduced motion the change is static. Every exercise of a programme can be previewed without starting anything.

Live: https://had3r.github.io/kalistenika/

- No build step: plain HTML, CSS and JavaScript.
- Data stays in the browser (localStorage) on the device. Each programme keeps its own history, levels and notes. The history screen can save a backup file and load it again.
- Installable as a PWA; `sw.js` keeps it working offline (videos need a connection).
- The interface is in Polish.

## Files

| File | What it holds |
|---|---|
| `plans.js` | The programme registry: one line per programme file |
| `plan.js` | The strength programme and the helpers that draw figures |
| `plan-po-porodzie.js` | The programme after childbirth |
| `plan-rozciaganie.js` | The stretching programme |
| `custom.js` | Own programmes: the spec format, its validation, the wizard rules and the prompt for a chat assistant |
| `ext.js` | Logic of the first run, starter plans, plan links, weekly goal, session card and plan editor |
| `ext-ui.js`, `ext.css` | The screens of those features and their styles |
| `app.js` | The app logic, shared by all programmes |
| `tools/build-pages.mjs` | Writes the static pages for search engines (`cwiczenia/`, `programy/`, `strony.css`, `sitemap.xml`) |
| `index.html` | Markup and styles |
| `sw.js` | Offline cache. Bump `CACHE` when you want installed copies to drop old files |

## Layout

| Window width | What you get |
|---|---|
| under 700 px | One column. A bar at the bottom edge switches between Start, Ćwiczenia and Historia; in a workout it gives way to the main button. The top of the home screen shows the current programme, which opens the list of all programmes in a sheet (two taps change the programme), and a settings button with the look switch. |
| 700 to 899 px | A wider column, two-column lists, a floating button bar in a workout. |
| 900 to 1099 px | The home screen is led by a picture across the whole width; the exercise screen has the drawing on the left and everything to read and press on the right. |
| 1100 px and up | The same panes plus a sidebar with the programmes, the three places and the look switch. |

The look: the device's own interface font (no web font is loaded), sentence case, sizes 28, 22, 17, 15 and 13 px in weights 700, 600 and 400. Cards have a 20 px radius and one soft shadow in the light look, controls 13 to 14 px, the main button is 54 px high. Backgrounds are neutral and the programme's colour is used only as an accent. The sidebar follows the light or dark look.

The home screen opens with the main card: the film or photograph, edge to edge, with the name of the next session as the one large line of the screen and the start button on it. The exercises follow as tiles (drawing on the programme's colour, name, dose, last result): one row that scrolls sideways below 900 px, a grid of four or five large tiles under the picture above. On a wide window the picture runs across the whole content column, the regularity card and the other sessions stand side by side at one height, and the rules close the page. Then comes the regularity card with the week drawn as a ring (sessions done out of one round of the programme, four at most; a programme in stages counts days with a session out of seven), and the other sessions as cover cards, each with a drawing no other cover uses. The first screen shows one cover card per programme with its `still` picture, or its drawn figure when it has none.

The set screen shows only what a set needs: the dose, the drawing, the number to enter and the buttons. The description, the levels, the film, earlier results and the notes sit in one fold whose label names its content and shows the chosen level; it starts open on a wide window.

The catalogue ("Wszystkie ćwiczenia") states roughly how long the chosen workout takes. `KALISTENIKA_ESTIMATE` in `plans.js` works it out from the plan: the warm-up, every set with the rest the app gives after it, and the stretching at the end when the workout defines one; exercises marked as optional are named apart.

A timed exercise whose dose is per side (`unit: "s"` with `side: "na stronę"` or `"na nogę"`) runs one countdown per side: left, right, left, right, with a 10 s pause to change sides and the exercise's rest after both. The plan keeps its plain `sets` and label, and the dose still reads "2 × 30 s na stronę"; a result therefore holds one value per countdown. Older results with one value per round stay as they are and fill both sides of their round.

The number a set starts with is the last result for that exercise and level, but never under the lower bound of the level; a number set by hand during the workout wins for the remaining sets.

When every set reaches the upper bound of the dose in two workouts in a row, the set screen offers the next level before the first set and the summary names it; the user decides. The rule is also written under the level switch. Programmes in stages, timed positions and the exercises for the time after childbirth never get this advice, and levels that are variants rather than a step up ("Dla pleców", "Jak na filmie", "Z drążkiem") are not offered.

The regularity card can show one calendar for every programme ("Wszystkie programy"): a dot per session in the colour of its programme, with a legend. It only reads the histories; the choice is kept under `kalistenika-kalendarz-v1`. The streak, the ring and the totals always describe the current programme.

Saved results stay in the browser. After a saved workout the app asks the browser for persistent storage, and the home screen reminds about a copy (with the button) after three workouts without one or when the last copy is over a month old.

The screens are built once in `app.js`; the panes are plain wrappers that CSS turns into columns (`display: contents` below 900 px), so there is one markup for every width.

## Adding a programme

A programme is one file plus one line.

1. Create `plan-<name>.js` that pushes one object to `window.KALISTENIKA_PLANS` (see the example below).
2. Add `{ file: "plan-<name>.js" }` at the end of the list in `plans.js`. If the programme has photographs or a sound, list them under `assets` so they work offline.
3. Bump `CACHE` in `sw.js` so installed copies fetch the new files.

Nothing else changes: the page loads the files named in `plans.js`, the service worker caches them from the same list, and the programme appears in the navigation and on the "choose a programme" screen. Its data is stored under keys that start with `kalistenika-<id>-`, so programmes never mix.

The smallest programme that works:

```js
(function () {
  window.KALISTENIKA_PLANS.push({
    id: "biuro",                      // never change it once results are saved
    title: "Przerwa w pracy",
    lead: "Pięć minut ruchu przy biurku.",
    workouts: [
      { id: "a", name: "Zestaw A", ex: ["przysiad", "deska"] }
    ],
    exercises: {
      przysiad: { name: "Przysiady", levels: [{ sets: 2, lo: 10, hi: 15, note: "Pięty zostają na podłodze." }] },
      deska: { name: "Deska", unit: "s", levels: [{ sets: 2, lo: 20, hi: 30, note: "Ciało w jednej linii." }] }
    }
  });
})();
```

Everything else is optional. A programme that cannot work (no `id`, a workout that names an unknown exercise) is left out and reported in the browser console, so one bad file does not stop the app.

### Programme fields

| Field | Meaning |
|---|---|
| `id`, `title` | Required. The id is part of the storage keys. |
| `short`, `tagline` | The name and one line under it in the navigation. |
| `lead`, `pick` | One sentence on the home screen and on the "choose a programme" screen. |
| `color` | `{ light, dark }`: the accent colour of the programme in both looks. |
| `mode` | Left out: the workouts are a rotation. `"stages"`: the user stays on a chosen stage. `"free"`: the user picks a session each time. |
| `guided` | `true`: a plan of timed positions. Each hold waits for a tap and the next position opens when its time is up, with no pause screen and no timer in between. With the hands-free choice on, holds start by themselves after a preparation countdown (10, 20 or 30 seconds, chosen by the user; 20 by default) before a new position and a short pause between sets and sides. |
| `rules`, `safety`, `warn`, `warmNote`, `notePh` | Texts: the rules fold, the safety fold, the warning on the warm-up, the note placeholder. |
| `warmup` | `[[what, how much]]`, shown before the first exercise. A workout may bring its own. |
| `figures`, `cover` | Drawings (see below) and the key of the one shown as the programme's picture. |
| `cat`, `sound` | The extras of the postpartum programme: drawn cats and an own signal. |
| `photos` | Optional photographs `[{ src, at }]`, one per day, for a programme without a film. No built-in programme uses them. |

### Workout fields

`id`, `name`, `ex` (exercise ids) are required. Optional: `retired` (`true`: the workout can no longer be chosen, but results saved with its id stay in the history, the calendar and backups; retire a workout instead of deleting it, because rows with an unknown workout id are dropped), `sub` (one line), `mark` (the letter in the calendar; the last character of the name by default), `warmup`, `warmTitle`, `warmTime`, `stretch` (`[[name, how, time]]`, a list shown before the summary) with `stretchTime`, `when`, `freq`, `next` (texts of a stage), `start`, `done`, `saved` (own wording of the start button, the summary heading and the saved note).

### Exercise fields

`name` and `levels` are required. Optional: `unit` (`"p"` repetitions, the default, or `"s"` seconds), `time` (seconds one set of a repetition exercise takes, used for the length of a guided session; 3 s per repetition by default), `rest` (seconds after a set, 60 by default), `std` (index of the default level, 0 by default), `group`, `side` (text such as `"na stronę"`), `sides` (`true`: the sets alternate left and right), `fig`, `videos` (`[[label, youtubeId]]`), `band`, `opt`, `word`.

A level has `sets`, `lo`, `hi` and `note`, and optionally `tag` (its name on the switch), `what` (its own exercise name), `fig`, `videos`, `tempo` (`[move, hold, return, hold]` in seconds), `side`, `band`, `gear`.

### Figures

`window.KALISTENIKA.draw` holds `side()` and `front()`; the comment at the top of `plan.js` describes their points. One pose is a still drawing, two poses with the same lines make an animation. A programme without `figures` works too: the exercise screen then shows no drawing.

### Rules that protect saved results

- Exercise ids, workout ids and the programme id never change.
- Levels are stored by index: add new levels at the end only.
- New lines in `plans.js` go at the end.

## Own programmes made in the app

Besides programme files, a user can make programmes in the app itself ("Nowy program"). Both ways below end in the same preview, and nothing is saved before the user presses the button there. A saved programme appears in the switcher like the built-in ones, can be renamed and deleted on its home screen, and keeps its results under `kalistenika-<id>-…` with an id of the form `w…`. The list of own programmes lives in `kalistenika-wlasne-v1`. A backup made in such a programme carries the programme itself, so loading it on another device brings both the programme and its results. At most 12 own programmes are kept.

An own programme is a small description that only points at exercises of the library (every exercise of `plan.js` and `plan-po-porodzie.js`, addressed as `sila.<id>` and `porod.<id>`). Drawings, films, descriptions and level names always come from the library; the description may only choose the level and change the numbers:

```json
{ "name": "Plan na wiosnę", "note": "Trzy razy w tygodniu.",
  "workouts": [
    { "name": "Trening A", "note": "góra i brzuch",
      "exercises": [ { "id": "sila.pompki", "level": 1, "sets": 3, "from": 8, "to": 12, "rest": 90 },
                     { "id": "sila.plank" } ] } ] }
```

Only `id` is required in an exercise.

### The wizard ("Kreator planu")

Six questions: goal, equipment, days a week, minutes a session, form, limitations. Fixed rules in `wizard()` in `custom.js` then compose the workouts; there is no network call and no AI. The rules only pick levels that match the equipment, leave out lunges for sore knees and crunch-type exercises for a sore back, and show a neutral note to see a doctor or a physiotherapist when a limitation is ticked. A postpartum answer makes no plan at all: it points to the built-in postpartum programme.

### The import from a chat ("Plan z ChatGPT")

The screen offers a ready instruction to copy into ChatGPT or a similar assistant. It asks the assistant to interview the user and to answer with one JSON block in the format above; the list of allowed exercises inside the instruction is generated from the library, so it never goes out of date. The user pastes the answer back.

Pasted text is untrusted. `parse()` and `clean()` in `custom.js`:

- find the JSON in a code fence or between the outermost braces and read it with `JSON.parse` only; nothing is evaluated;
- copy known fields only; unknown keys, links and video ids are dropped;
- accept only ids that exist in the library and refuse the plan, naming the unknown ones;
- clamp numbers (1 to 6 sets, 1 to 100 repetitions, 5 to 300 seconds, 10 to 300 seconds of rest), cut texts (40 characters for the name) and remove `<`, `>` and control characters;
- keep at most 7 workouts of 14 exercises.

The app shows every text through `textContent`, never as markup. The same cleaning runs again each time a stored programme is loaded, so a damaged storage entry or backup file cannot do more than a bad paste.

## First run, starter plans, sharing, weekly goal, plan editor

These features live in three files of their own: `ext.js` (logic as plain functions, no page access), `ext-ui.js` (the screens) and `ext.css` (their styles). `app.js` calls into `window.KALISTENIKA_EXT` at the places marked with `EXT` and hands over its page builders. Everything stays free, works without an account and keeps its data on the device.

### Storage keys added

| Key | Holds |
| --- | --- |
| `kalistenika-start-v1` | `true` once the first-run page was passed |
| `kalistenika-cel-v1` | the weekly goal: `{ "n": 1..7, "since": timestamp }` |
| `kalistenika-szkic-v1` | the plan editor's unsaved work: `{ target, src, spec, dirty, tab, at }` |

No existing key changed its name or its format. A device that holds any `kalistenika-…` key except the look (`kalistenika-wyglad-v1`) counts as a returning user and never sees the first-run page.

### First run

A new device opens on the page "Twój plan ćwiczeń w domu" with one action, "Zacznij bez konta". Three questions follow (goal, gear, minutes), one per screen. The answers go to the wizard of `custom.js`; the result screen lets the user tune the days a week and the level, then saves the plan as an own programme or opens it in the editor. The goal "Większy zakres ruchu" leads to the stretching programme. "Po porodzie" is not offered here.

Starter plans ("Start bez sprzętu", "Start z gumami", "Start z hantlami") are fixed answer sets for the same wizard, defined in `STARTERS` in `ext.js`. They are listed on the chooser and on "Nowy program" and open in the usual preview.

### A plan in a link

"Udostępnij plan" on an own programme makes an address that ends with `#plan=1d.<data>` (or `1u.` when the browser cannot compress). The data is a compact JSON of the plan, deflated and written as base64url. Only the plan travels: names, exercises and numbers. Keys, removed sets and results stay at home. The part after `#` is not sent to the server.

Opening such an address shows a preview with "Dodaj do moich programów". A link is treated like any pasted text: a size limit before and after decompression, then the same `clean()` the import uses. A broken or hostile link ends on a message and changes nothing.

The format number is the first character. A later format must use another number, so an older app can say "this link comes from a newer version".

### Weekly goal and reminders

The goal counts the sessions of all programmes from Monday. The home screen shows it under the calendar, with the number of weeks in a row in which it was met. One sentence appears only when the goal can still be met and the week is running out; it is silent on a day that already has a session.

The app sends no notifications, because without a server a web app cannot schedule them reliably. "Pobierz plik do kalendarza" writes a calendar file (`.ics`) with one weekly repeating event on the chosen days, so the user's own calendar does the reminding.

### The card of a session

"Karta treningu" on the summary draws a 1080 × 1350 picture on a canvas (programme, session, minutes, sets, records, weeks in a row) and offers the system share sheet where the browser can share files, and a download everywhere.

### The plan editor

One editor serves every own programme: a copy of a built-in programme ("Dostosuj ten plan"), a plan from the wizard, from a chat, from a link ("Popraw plan") and a plan made from nothing ("Ułóż plan od zera"). A programme holds several sets done in turn. The sets are tabs; an exercise opens a sheet with its level, sets, repetitions or seconds and rest; the picker lists the whole library with drawings, a search and filters by body part and gear.

- Work is kept as a draft after every change and survives leaving the screen and a reload. Removals can be undone.
- The minutes of every set are shown live, by the same estimate the app uses elsewhere.
- Remarks about balance (pushing without pulling, no legs, no trunk, a set far longer than the time the plan was made for) are hints. Only a plan that cannot run (an empty set, no name) stops the save.
- "Po porodzie" has no "Dostosuj ten plan": it is a programme in stages, not a rotation of sets.

Fields the editor adds to a spec, all optional and ignored by older versions:

| Field | Meaning |
| --- | --- |
| `spec.style: "pozycje"` | the programme runs like the stretching programme (timed positions) |
| `spec.time` | minutes one session was planned for |
| `spec.past` | keys of exercises removed after they got results; they stay known so the history can show them |
| `workout.k` | the stable id of a set; results are saved under it, so sets can be reordered and renamed |
| `workout.gone` | a set removed after it got results; kept only for the history |
| `exercise.k` | the stable key of an exercise: its id, or `id~<set key>` when the same exercise has other numbers in another set |

What an own programme changes in the texts of the library, without touching the plan files (`build()` in `custom.js`):

- Bands are named by resistance ("mocna guma") instead of by the colours of one particular set ("niebieska guma (4/7)"). A device with results in the built-in strength programme keeps the colours.
- A level that keeps the name and the drawing of the standard one and only says what changes ("Miększa taśma albo szerszy chwyt.") is followed by the standard description, because an own programme can start on any level.
- `PACE` gives the drawing a pace where the text names a pause and the plan leaves the default pace (the "Y" to "W" exercise).

A spec without these fields builds exactly as before: sets are keyed `a`, `b`, `c` by position. The library of exercises now also holds the positions of the live sessions of the stretching programme (`rozciaganie.…`); the instruction for a chat still lists the strength and the gentle exercises only.

## Pages for search engines

`node tools/build-pages.mjs` writes one page per programme (`programy/`), one per exercise (`cwiczenia/`), a list of all exercises, `strony.css` and `sitemap.xml`. The pages carry the drawings as inline SVG, the descriptions, the doses and a button into the app. Run it after every change of a plan and commit the result; `node tools/build-pages.mjs --check` fails when the pages on disk are stale.

- Links between the pages are relative. Only the canonical links, the Open Graph addresses and the sitemap need the address of the site: `--base https://example.com/` (default: the GitHub Pages address).
- "Po porodzie" is left out unless `--with-porod` is given.
- A `robots.txt` only works at the root of a domain, so there is none while the app lives under `/kalistenika/`. With an own domain, add one that points at `sitemap.xml`, and make the `og:image` in `index.html` an absolute address.

## Changing a programme

- **Add an exercise:** add an entry under `exercises` with at least one level, then put its id in a workout's `ex` list.
- **Add a difficulty level:** add an object at the end of the exercise's `levels`.
- **Add a figure:** add one or two poses to the figures table with `side()` or `front()`.
- **Add a workout, a stage or a session:** add an entry to `workouts`.

## Sound

`dzwiek/miau.mp3` is the signal of the postpartum plan (end of a rest, end of a timed hold); the
strength plan keeps its beeps. It is a real recording in the public domain: one meow cut from
"Meow of a pleading cat.oga" on Wikimedia Commons (category "Audio files of cats meowing"),
trimmed, softened with a low-pass filter and normalised. It plays twice, the second time quieter.

## Film on the home screen

A programme may name a short film for the top of the main card of its home screen:
`video: { src, poster, still, at, tall }` in the plan file (`at` is an optional CSS `object-position`
that keeps the subject in view on narrow screens). It plays once per visit, without sound, and
stays on its last frame; with reduced motion or data saving, and on every later return in the
same visit, the `still` picture is shown instead. The film is not kept for offline use (the
`still` is, through the `assets` line in `plans.js`).

Each film is a short montage of stock clips, cut and graded with ffmpeg (cross-fades, slightly
lower saturation, a vignette), without sound. There are two cuts of each: `NAME.mp4` at 1280x720
and `NAME-pion.mp4` at 720x1080, framed around the person for a phone held upright. A plan names
the second one as `video.tall: { src, poster, still }`; the app uses it below 700 px in portrait.
`NAME-start*.jpg` is the first frame (the poster) and `NAME-koniec*.jpg` the last one (the still).

The clips come from Mixkit under the Mixkit Stock Video Free License and from Pexels under the
Pexels License. Both allow free use, changes and redistribution as part of a larger work, with
no attribution required.

| File | Shots, in order |
|---|---|
| `wideo/pompki.mp4`, `wideo/pompki-pion.mp4` (0.59 MB, 0.47 MB) | Pexels video 4367576, a man doing push-ups in a dark gym, https://www.pexels.com/video/4367576/ (13.0-14.9 s); "Silhouette of a man doing push-ups", https://mixkit.co/free-stock-video/silhouette-of-a-man-doing-push-ups-24306/ (4.0-6.0 s); "Man doing push-ups", https://mixkit.co/free-stock-video/man-doing-push-ups-731/ (5.0-6.9 s); "Man doing plank exercise in his living room", https://mixkit.co/free-stock-video/man-doing-plank-exercise-in-his-living-room-36813/ (0.3-3.3 s) |
| `wideo/porod.mp4`, `wideo/porod-pion.mp4` (0.72 MB, 0.53 MB) | Mixkit video 27551, a baby's hand in an adult's hand, https://mixkit.co/free-stock-video/27551/ (2.0-3.9 s); "Fit young woman enjoying a pilates workout at home", https://mixkit.co/free-stock-video/fit-young-woman-enjoying-a-pilated-workout-at-home-45761/ (3.0-5.1 s); Mixkit video 941, a woman stretching by a round window, https://mixkit.co/free-stock-video/941/ (5.0-7.0 s); "Mother lulling her baby in her arms", https://mixkit.co/free-stock-video/mother-lulling-her-baby-in-her-arms-49971/ (0.3-3.5 s) |
| `wideo/rozciaganie.mp4`, `wideo/rozciaganie-pion.mp4` (0.51 MB, 0.37 MB) | Pexels video 8858126, a man exercising on a pier by the sea, https://www.pexels.com/video/8858126/ (5.0-7.5 s and 12.4-14.8 s); "Man stretching at a running track", https://mixkit.co/free-stock-video/man-stretching-at-a-running-track-16381/ (0.2-3.6 s) |

The photographs on the cards of the other sessions come from Pexels under the Pexels License, cropped
to 960x640 and toned down: `zdjecia/sila-a.jpg` https://www.pexels.com/photo/15144758/, `sila-b.jpg`
https://www.pexels.com/photo/8033009/, `sila-c.jpg` https://www.pexels.com/photo/2294360/,
`rozciaganie-a.jpg` https://www.pexels.com/photo/7500655/, `rozciaganie-b.jpg`
https://www.pexels.com/photo/4910120/, `rozciaganie-c.jpg` https://www.pexels.com/photo/5895884/,
`rozciaganie-gora.jpg` https://www.pexels.com/photo/4920470/.

## Typeface

Names and numbers are set in Archivo (variable weight and width), by Omnibus-Type, under the
SIL Open Font License 1.1: https://fonts.google.com/specimen/Archivo. The two subsets the app
needs (`font/archivo-latin.woff2`, `font/archivo-latin-ext.woff2`, 176 KB together) are served
from the repository, so nothing is fetched from another site. Running text stays in the device's
own interface font.

## Exercise films (3D)

An exercise can show a short film rendered from the app's own 3D figure in place of its drawing. The table lists them, one film per level whose movement differs:

„Po porodzie" shows no film at any level, also where an exercise shares its figure with another programme: `NOFILM` in `film3d.js` names the programmes left out, and their exercises keep the drawing. The film `pompki_kolana-t18-04-18-05` (knee push-up at that programme's pace) stays in the repository, but it is not listed in `film3d.js` or in the precache of `sw.js` until that changes.

| Exercise | Level | Film |
|---|---|---|
| Push-up (`sila.pompki`) | easier: on the knees | `pompki_kolana` |
| | standard | `pompki` |
| | harder: slow, 3 s down and 1 s held | `pompki-t30-10-08-05` |
| | with a band | none, the drawing stays |
| Pike push-up (`sila.pike`) | easier: shoulder taps | `klep` |
| | standard | `pike` |
| | harder: slow, feet closer to the hands | `pike-t30-04-10-05` |
| | dumbbell press | none, the drawing stays |
| Plank (`sila.plank`) | easier: on the knees | `plank_kolana` |
| | standard | `plank` |
| | harder: with a leg lift | `plank_noga` |
| Dead bug (`sila.deadbug`) | standard: bent knee | `deadbug` |
| | harder: straight leg | `deadbug_prosta` |
| Triceps push-up (`sila.triceps`) | easier: on the knees | `triceps_kolana` |
| | standard | `triceps` |
| Crunches (`sila.brzuszki`) | standard and harder (same movement, one more set) | `brzuszki` |
| Bicycle crunches (`sila.rowerek`) | standard and harder (same movement) | `rowerek` |
| | for the back: knees stay bent | `rowerek_lekki` |
| Side plank (`sila.boczna`) | easier: on the knees | `boczna_kolana` |
| | standard | `boczna` |
| | harder: upper leg lifted | `boczna_noga` |
| Prone Y to W (`sila.yw`) | standard: 2 s in the W | `yw` |
| | harder: 4 s in the W | `yw-t11-40-11-04` |
| Glute bridge (`sila.bridge`) | easier: on both legs, also standard in `sila.bridge2` | `bridge2` |
| | standard: on one leg, also harder in `sila.bridge2` | `bridge` |
| | harder: 3 s held at the top | `bridge-t11-30-11-04` |
| | with a dumbbell | `bridge_hantla` |
| Squat (`sila.przysiady`) | easier: half squat | `polprzysiad` |
| | standard | `przysiady` |
| | harder: 3 s down, 2 s held | `przysiady-t30-20-11-05` |
| Knees to chest (`sila.kolana`) | standard and harder: legs straightened | `kolana` |
| | gentler: knees stay bent | `kolana_zgiete` |
| Ankle reaches (`sila.kostki`) | both levels | `kostki` |
| Calf raise (`sila.lydki`) | standard: both legs | `lydki` |
| | harder: one leg | `lydki_jedna` |
| | with a dumbbell | `lydki_hantla` |
| Reverse lunge (`sila.wykroki`) | standard | `wykroki` |
| | harder: 2 s held at the bottom | `wykroki-t12-20-12-04` |
| | with dumbbells | `wykroki_hantle` |
| Bulgarian split squat (`sila.bulgarski`) | without weight | `bulgarski` |
| | with dumbbells | `bulgarski_hantle` |
| | with dumbbells, 4 s down, 2 s held | `bulgarski_hantle-t40-20-12-05` |
| One-leg deadlift (`sila.rdl`) | without weight | `rdl` |
| | with one dumbbell | `rdl_hantla` |
| | with two dumbbells | `rdl_hantle` |
| Squat (`sila.przysiady`) | with dumbbells | `przysiady_hantle` |
| Overhead press (`sila.pike`) | with dumbbells | `wyciskanie` |
| Curl (`sila.biceps`) | with dumbbells | `biceps_hantle` |
| Band pull-apart (`sila.guma`) | standard | `guma` |
| | harder: 2 s held | `guma-t11-20-11-04` |
| Band pulldown (`sila.sciaganie`) | easier and standard | `sciaganie` |
| | harder: 2 s held at the bottom | `sciaganie-t11-20-11-04` |
| Curl (`sila.biceps`) | with a band, both levels | `biceps` |
| Squat (`sila.przysiady`) | with a band | `przysiady_guma` |
| Seated band row (`sila.wioslo`) | easier and standard, also easier in `sila.wioslo2` | `wioslo` |
| | harder: 2 s held | `wioslo-t11-20-11-04` |
| Bent-over row (`sila.wioslo2`) | standard | `wioslo2` |
| | harder: 2 s held at the top | `wioslo2-t11-20-11-04` |
| Bent-over row (`sila.wioslo2`) | with a dumbbell | `wioslo_hantla` |
| Push-up (`sila.pompki`) | with a band | `pompki_guma` |
| Superman (`sila.superman`) | easier: bird dog | `birddog` |
| | standard | `superman` |
| Pull-up (`sila.sciaganie`) | on a bar | `podciaganie` |

A level that has no film of its own keeps its drawing. Two levels that move the same way and differ only in sets or repetitions share one film. The film follows the level the user is on, in the exercise view, in the preview of the next exercise and in the lists, because it is chosen by the figure key and the tempo of that level.

- `film3d.js` lists the films by the figure key of the level in the plans, and builds the player: muted, inline, looping, a light and a dark version, the still alone when the system asks for reduced motion. The plan files are not touched. A key may have several films, one per pace. An entry says how long one repetition lasts (`rep`), or that the position is held (`hold`), and the four tempo numbers the film was rendered at when its level sets its own (`tempo`). A level at a pace no film has keeps the drawing.
- Names: the first film of a figure key is named after the key (`pompki`, `plank_kolana`); a later film of the same key at another pace adds that tempo in tenths of a second (`pompki-t30-10-08-05` is 3 s, 1 s, 0.8 s, 0.5 s). Names of existing films never change, so nothing stored or cached has to move.
- `wideo/3d/<exercise>-light.mp4`, `-dark.mp4` and their `.jpg` stills are the rendered films (960 × 480, 30 frames a second, 9 to 16 s). They are precached and the service worker answers range requests for them, so they play offline.
- `tools/film3d/` is the renderer. It is not part of the app.
  - `rig.js`: the figure in metres; the top of the mat is y = 0.
    - The skeleton is built from a description (`build()`): a root (the hip centre and the frame of the pelvis), a spine of four joints (lumbar, thoracic, neck, head, each bent forward, to the side and twisted), and for each side an arm and a leg. A limb is either planted (its wrist or ankle is given and two-bone inverse kinematics finds the elbow or knee on the side its pole points to) or free (given by its joint angles). The two sides take the same numbers, so swapping them mirrors the pose.
    - A solver per kind of movement (`SOLVERS`) turns an exercise's data and the time into that description: `line` (push-up, plank), `kneeline` (the same line turning about knees that rest on the mat), `legline` (plank with one foot lifted, then the other), `taps` (held on straight arms while one hand goes to the opposite shoulder), `pike`, `deadbug` (lying on the back; the knee stays bent or straightens, as the level says), `still` (a fixed pose). The timing comes from the plan's four tempo numbers.
    - `LIMITS` says how far each joint may go and `angles()` measures a built skeleton against it. Nothing is corrected silently: the tests fail when a frame leaves the limits.
    - The body is rounded cones (trunk, head with jaw and ears, ball joints at elbows and knees, hands with four three-bone fingers and a thumb, shoes with a sole) placed in the frames of the spine, so it follows a bent or lying trunk. The hand is described in `HAND`, the foot in `FOOT`.
    - The surface carries named muscle regions (`REGIONS`). The three heads of the shoulder are small parts inside the cap of the joint and the triceps lies inside the back of the upper arm, so a fill stays on its own muscle and does not run down or round the arm. Which of them an exercise works is read from `miesnie.js`, the app's own data, for the programme, exercise and level the film shows. They are filled in a warm orange in every shot, with a clear edge: the main ones in the full colour, the helping ones in a lighter tone of it, a little brighter at the hard end of the repetition. Nothing else on the figure is coloured (neutral body, shorts and soles; teal is kept for the mat and the titles), so the fill cannot be mistaken for clothing. The shot marked `muscles: true` adds a caption with the names of the main ones.
    - An exercise is one entry in `EXERCISES` with its shots and cues. A held position (`hold`) breathes and gets a ring in the corner that fills once per loop. `DEMOS` holds a standing and a kneeling pose that only show what the skeleton does away from the mat.
  - `render.html`: the picture. The body is a signed distance field that is ray-marched with key, fill and rim light, soft shadows, ambient occlusion, a floor reflection, a shallow depth of field and motion blur (twelve moments and lens points per frame). A soft glow and the animated titles in Archivo are added on a 2D canvas.
  - `make.mjs`: one command renders and encodes both versions. It needs the repository served locally, Chrome through Playwright and ffmpeg.
  - `recaption.mjs`: lays the current captions over a finished film without rendering the figure again, for a change of the caption layer only. Start from the rendered film, never from one that already went through it.
  - `rig.test.cjs`: the skeleton itself (a standing, a kneeling and a twisted pose, mirroring, planted limbs, limits that are reported); for every exercise and every frame bone lengths, joint limits, nothing below the mat, the tempo, a loop that closes, the muscles of the app lit in every shot; and per exercise what its text stresses (the body line and the gap under the chest for the push-up, forearms on the mat and elbows under the shoulders for the plank, hips over the shoulders and the head between the hands for the pike, the lower back on the mat in every frame, opposite arm and leg and a heel that only touches for the dead bug). The other levels are checked against their own text: knees that rest on the mat and a line from the knees for the knee levels, a straight leg that stays 3 to 10 cm over the mat for the straight-leg dead bug, hips that do not move and one foot at a time for the leg lift, a supporting arm that stays straight and fingers that reach the opposite shoulder without entering the body for the taps.

```bash
python3 -m http.server 3082 &          # in the repository root
node tools/film3d/rig.test.cjs
node tools/film3d/make.mjs pompki      # writes wideo/3d/pompki-{light,dark}.{mp4,jpg}
node tools/film3d/make.mjs pompki --thumb   # writes wideo/3d/pompki-{light,dark}-s.jpg, the small still for lists
node tools/film3d/make.mjs pompki --still 0.3,1.3 --out /tmp/stills   # single frames while posing
node tools/film3d/make.mjs pompki --still 1.3 --eye 1.6,0.32,0.62 --look 1.33,0.02,0.28 --tag hand --out /tmp/stills   # a close look from any point
```

Where the app shows a small picture of an exercise (the step list on the home screen, the list of all exercises, the preview on the rest screen, the editor and its picker) and the shown level has a film, it shows the film's small still (`-s.jpg`, 360 × 240, framed by `thumb` in the exercise's description) instead of the drawing. Covers of programmes and sessions keep their drawings.

To add an exercise or a level: describe it in `EXERCISES` under the name of its film (planted points or joint angles, tempo, shots, cues, the key of its muscles), write a solver in `SOLVERS` if no existing kind fits the movement, add checks to `rig.test.cjs`, render, list the six files in `sw.js` and the film under its figure key in `film3d.js`.

## Muscles

Every exercise says which muscles it works: a small body seen from the front and from the back, with the leading regions in the programme's colour and the helping ones lighter, and the names written next to it.

- `miesnie.js` holds the data and the drawing. An entry is keyed `<programme>.<exercise>` and lists `main` (one to three regions that do most of the work) and `also` (up to three that help). `levels` overrides a level that works something else, `mode: "s"` marks a held stretch (the text then says what is being stretched) and `stretch` names what lengthens while other muscles work.
- The region keys are fixed and shared with the exercise films. Four more (`szyja`, `przepona`, `brzuch_gleboki`, `dno_miednicy`) exist for the neck stretch and for „Po porodzie".
- It shows inside the description fold of an exercise, in the open rows of „Wszystkie ćwiczenia", as one short line in the editor's picker, on the static exercise pages and once on the summary, for the whole session.
- A new exercise in a plan file needs an entry here. `node tools/miesnie.test.cjs` fails until every exercise and level of the programmes, the library and the starters has one.
