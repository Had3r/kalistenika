# Kalistenika w domu

A small phone-first web app for a home training routine: three workouts done in rotation (A, B, C), one exercise per screen, difficulty levels, a rest timer with sound, stick-figure pictograms, short video demos and a log of results.

Live: https://had3r.github.io/kalistenika/

- No build step: plain HTML, CSS and JavaScript.
- Data stays in the browser (localStorage) on the device. The history screen can save a backup file and load it again.
- Installable as a PWA; `sw.js` keeps it working offline (videos need a connection).
- The interface is in Polish.

## Files

| File | What it holds |
|---|---|
| `plan.js` | The training plan: workouts, exercises, difficulty levels, videos, pictograms |
| `app.js` | The app logic |
| `index.html` | Markup and styles |
| `sw.js` | Offline cache. Bump `CACHE` when you want installed copies to drop old files |

## Changing the plan

Everything is in `plan.js`; the comment at the top describes each field.

- **Add an exercise:** add an entry under `exercises` with at least one level, then put its id in a workout's `ex` list.
- **Add a difficulty level:** add an object to the exercise's `levels`, easiest first, and set `std` to the index of the default one.
- **Add a workout:** add an entry to `workouts`. The rotation follows the order of that list.
- **Keep ids stable.** Saved results refer to exercise ids and level indexes, so renaming an id or reordering levels detaches old results from that exercise.
