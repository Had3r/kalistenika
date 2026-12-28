# Kalistenika w domu

A small phone-first web app for training at home. It holds more than one plan and asks which one you want on the first start:

- **Kalistenika w domu**: three strength workouts done in rotation (A, B, C).
- **Po porodzie**: a gentle return to exercise after childbirth, in three stages. It is general guidance, not medical advice; the app says so and defers to a doctor and a pelvic health physiotherapist.

Each plan shows one exercise per screen with difficulty levels, an animated figure, a rest timer with sound, short video demos, own notes and a log of results. The home screen also opens a preview of every exercise of the chosen plan, one workout or stage at a time, without starting anything.

Live: https://had3r.github.io/kalistenika/

- No build step: plain HTML, CSS and JavaScript.
- Data stays in the browser (localStorage) on the device. Each plan keeps its own history, levels and notes. The history screen can save a backup file and load it again.
- Installable as a PWA; `sw.js` keeps it working offline (videos need a connection).
- The interface is in Polish.

## Files

| File | What it holds |
|---|---|
| `plan.js` | The strength plan and the helpers that draw figures |
| `plan-po-porodzie.js` | The plan after childbirth |
| `app.js` | The app logic, shared by all plans |
| `index.html` | Markup and styles |
| `sw.js` | Offline cache. Bump `CACHE` when you want installed copies to drop old files |

## Changing a plan

Each plan is one file; the comment at its top describes every field.

- **Add an exercise:** add an entry under `exercises` with at least one level, then put its id in a workout's `ex` list.
- **Add a difficulty level:** add an object to the exercise's `levels`, easiest first, and set `std` to the index of the default one. A level may have its own name (`what`), figure (`fig`), videos and `tempo`.
- **Add a figure:** add one or two poses to the figures table with `side()` or `front()`. Two poses make an animation; both must list the same lines.
- **Add a workout or a stage:** add an entry to `workouts`. A rotation follows the order of that list; with `mode: "stages"` the user picks the stage on the home screen.
- **Keep ids stable.** Saved results refer to exercise ids and level indexes, so renaming an id or reordering levels detaches old results from that exercise.

## Adding a plan

1. Copy `plan-po-porodzie.js` to a new file and give the plan its own `id`, `title`, `lead`, `pick`, `rules`, `workouts` and `exercises`.
2. Load the file in `index.html` after `plan.js` and add it to `FILES` in `sw.js`.

The plan then appears on the "choose a plan" screen. Its data is stored under keys that start with `kalistenika-<id>-`, so plans never mix. Do not change the `id` of a plan that already has saved results.

## Photographs

The cat photographs in `foto/` (shown in the postpartum plan only) are real photographs released
to the public domain under CC0. No attribution is required; the sources are kept here anyway.

| File | Source |
|---|---|
| `kot-1.webp` | rawpixel, https://www.rawpixel.com/image/5906439/photo-image-background-public-domain-cat |
| `kot-2.webp` | rawpixel, https://www.rawpixel.com/image/3297092/free-photo-image-cat-kitten-picture-animal |
| `kot-3.webp` | rawpixel, https://www.rawpixel.com/image/3340977/free-photo-image-animal-cat-eating |
| `kot-4.webp` | WordPress Photo Directory, 渡邉厚夫, https://wordpress.org/photos/photo/610654b432/ |
| `kot-5.webp` | WordPress Photo Directory, Brandon Zhang, https://wordpress.org/photos/photo/220690c3a9/ |
| `kot-6.webp` | rawpixel, https://www.rawpixel.com/image/3288737/free-photo-image-cat-teeth-animal |

## Sound

`dzwiek/miau.mp3` is the signal of the postpartum plan (end of a rest, end of a timed hold); the
strength plan keeps its beeps. It is a real recording in the public domain: one meow cut from
"Meow of a pleading cat.oga" on Wikimedia Commons (category "Audio files of cats meowing"),
trimmed, softened with a low-pass filter and normalised. It plays twice, the second time quieter.
