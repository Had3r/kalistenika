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
| `app.js` | The app logic, shared by all programmes |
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

## Typeface

Names and numbers are set in Archivo (variable weight and width), by Omnibus-Type, under the
SIL Open Font License 1.1: https://fonts.google.com/specimen/Archivo. The two subsets the app
needs (`font/archivo-latin.woff2`, `font/archivo-latin-ext.woff2`, 176 KB together) are served
from the repository, so nothing is fetched from another site. Running text stays in the device's
own interface font.

## Exercise films (3D)

An exercise can show a short film rendered from the app's own 3D figure in place of its drawing. The first one is the standard push-up.

- `film3d.js` lists the exercises that have a film, by the figure key of the plans, and builds the player: muted, inline, looping, a light and a dark version, the still alone when the system asks for reduced motion. The plan files are not touched.
- `wideo/3d/<exercise>-light.mp4`, `-dark.mp4` and their `.jpg` stills are the rendered films (960 × 480, 30 frames a second, 9 s, about 250 KB each). They are precached and the service worker answers range requests for them, so they play offline.
- `tools/film3d/` is the renderer. It is not part of the app.
  - `rig.js`: the skeleton in metres, two-bone inverse kinematics for planted limbs, the timing from the plan's four tempo numbers, the body as rounded cones, the shots and cues. An exercise is one entry in `EXERCISES`.
  - `render.html`: the picture. The body is a signed distance field that is ray-marched with soft shadows, ambient occlusion, a floor reflection and motion blur from several moments per frame. Titles are drawn in Archivo.
  - `make.mjs`: one command renders and encodes both versions. It needs the repository served locally, Chrome through Playwright and ffmpeg.
  - `rig.test.cjs`: bone lengths, planted hands and feet, the body line, the tempo.

```bash
python3 -m http.server 3082 &          # in the repository root
node tools/film3d/rig.test.cjs
node tools/film3d/make.mjs pompki      # writes wideo/3d/pompki-{light,dark}.{mp4,jpg}
node tools/film3d/make.mjs pompki --still 0.3,1.3 --out /tmp/stills   # single frames while posing
```

To add an exercise: describe it in `EXERCISES` (joint heights, planted points, tempo, shots, cues), extend `pose()` if the movement needs joints the push-up does not move, add checks to `rig.test.cjs`, render, list the four files in `sw.js` and the key in `film3d.js`.
