/*
  Third programme: stretching as a block of its own. The positions are the ones the strength plan
  lists after each workout, with a few more, and here every hold is timed by the app.

  What this file uses on top of the common format (see "Adding a programme" in the README):
    mode: "free"    - the sessions are not a rotation: the user picks one each time.
    guided: true    - a timed hold starts by itself, and after it the app counts down a few seconds
                      for the change of side or position and goes on. Nothing has to be tapped.
    sides: true     - on an exercise: the sets alternate left and right, so "sets: 2" is one hold per side.
    mark            - on a session: the letter shown in the calendar.
    start, done, saved - on a session: its own wording for the start button, the summary and the saved note.

  Level order is storage: add new levels at the end only. Exercise and session ids never change.
*/
(function () {
  "use strict";
  var side = window.KALISTENIKA.draw.side, front = window.KALISTENIKA.draw.front;

  /* one hold: three lengths to choose from. "per" is the standard length in seconds. */
  function hold(name, group, fig, note, o) {
    o = o || {};
    var per = o.per || 30, sets = o.sets || (o.sides ? 2 : 1);
    var lv = function (tag, sec) { return { tag: tag, sets: sets, lo: sec, hi: sec, note: note }; };
    return { name: name, unit: "s", rest: o.rest || 10, group: group, fig: fig, std: 1, sides: !!o.sides,
      levels: [lv("Krócej", Math.round(per * 2 / 3 / 5) * 5), lv("Standard", per), lv("Dłużej", Math.round(per * 1.5 / 5) * 5)] };
  }

  var WALL_R = [104, 66, 104, -6], WALL_L = [26, 66, 26, -6];
  var FIG = {
    s_klatka: [side({ cap: "przedramię na futrynie, krok w przód", h: [61, 6], n: [60, 13], p: [59, 35], aN: [72, 13, 72, 1], aF: [58, 25, 59, 36], lN: [64, 49, 66, 63, 73, 65], lF: [53, 49, 48, 63, 55, 65], prop: [76, 66, 76, -6] })],
    s_bark: [front({ cap: "prosta ręka w poprzek klatki", h: [60, 7], sh: [49, 17, 71, 17], p: [60, 39], aL: [61, 20, 75, 21], aR: [70, 29, 62, 20], lg: [55, 52, 54, 65, 65, 52, 66, 65] })],
    s_triceps: [front({ cap: "łokieć nad głową, druga ręka dociska", h: [60, 9], sh: [49, 19, 71, 19], p: [60, 41], aL: [47, 3, 56, 14], aR: [73, 5, 49, 0], lg: [55, 53, 54, 65, 65, 53, 66, 65] })],
    s_przedramie: [side({ cap: "palce dłoni w stronę kolan, biodra w tył", h: [88, 40], n: [79, 43], p: [46, 46], aN: [81, 54, 80, 64], lN: [48, 63, 28, 63, 22, 65] })],
    s_szyja: [front({ cap: "ucho do barku, druga ręka ciągnie w dół", h: [65, 9], sh: [49, 19, 71, 19], p: [60, 41], aL: [45, 30, 43, 42], aR: [78, 9, 68, 2], lg: [55, 53, 54, 65, 65, 53, 66, 65] })],
    s_oparcie: [side({ cap: "dłonie na oparciu, klatka w dół", h: [71, 38], n: [63, 36], p: [40, 34], aN: [76, 33, 89, 30], lN: [40, 49, 40, 63, 47, 65], prop: [106, 65, 106, 47, 91, 47, 91, 65, 91, 28] })],
    s_dziecko: [side({ cap: "pośladki na piętach, ręce daleko", h: [69, 58], n: [61, 55], p: [36, 51], aN: [78, 60, 93, 63], lN: [56, 63, 36, 64, 29, 65] })],
    s_kobra: [side({ cap: "biodra na podłodze, barki nisko", h: [78, 31], n: [73, 39], p: [50, 60], aN: [76, 52, 73, 64], lN: [32, 61, 16, 62, 9, 64] })],
    s_zginacz: [side({ cap: "miednica podwinięta, biodra w przód", h: [55, 10], n: [54, 17], p: [51, 40], aN: [49, 29, 54, 38], lN: [38, 63, 20, 62, 14, 65], lF: [66, 43, 67, 60, 74, 62] })],
    s_tyl_uda: [side({ cap: "pochylenie od bioder, plecy długie", h: [61, 31], n: [56, 37], p: [40, 58], aN: [65, 46, 76, 54], lN: [58, 59, 76, 60, 78, 53], lF: [50, 59, 40, 60, 38, 60] })],
    s_przod_uda: [side({ cap: "pięta do pośladka, kolano za biodro", h: [14, 55], n: [23, 56], p: [56, 58], aN: [42, 50, 59, 48], aF: [14, 61, 6, 60], lN: [73, 60, 61, 50, 58, 45], lF: [70, 58, 87, 58, 93, 60] })],
    s_posladek: [side({ cap: "kostka na kolanie, nogi do klatki", h: [18, 60], n: [26, 60], p: [56, 60], aN: [40, 52, 55, 46], lN: [70, 47, 57, 42, 54, 38], lF: [55, 45, 71, 42, 75, 38] })],
    s_lydka: [side({ cap: "tylna noga prosta, pięta w podłodze", h: [86, 10], n: [81, 16], p: [66, 36], aN: [92, 22, 103, 19], lN: [56, 50, 46, 63, 53, 65], lF: [73, 46, 73, 60, 80, 62], prop: WALL_R })],
    s_motyl: [front({ cap: "stopy razem, kolana opadają na boki", h: [60, 23], sh: [50, 33, 70, 33], p: [60, 55], aL: [46, 46, 56, 60], aR: [74, 46, 64, 60], lg: [37, 59, 56, 63, 83, 59, 64, 63] })],
    s_skret: [side({ cap: "kolano na drugą stronę, barki na podłodze", h: [18, 60], n: [26, 60], p: [56, 60], aN: [36, 52, 44, 44], lN: [64, 47, 76, 56, 81, 58], lF: [70, 60, 87, 61, 92, 57] })],
    s_biceps: [side({ cap: "prosta ręka na ścianie za sobą", h: [58, 6], n: [57, 13], p: [57, 35], aN: [42, 15, 27, 16], aF: [56, 25, 57, 36], lN: [57, 49, 57, 63, 64, 65], prop: WALL_L })],
    s_przysiad: [side({ cap: "pięty na podłodze, łokcie rozpychają kolana", h: [62, 27], n: [58, 34], p: [50, 55], aN: [64, 44, 70, 50], lN: [66, 47, 60, 63, 67, 65] })],
    s_sklon: [side({ cap: "kolana lekko ugięte, głowa wisi", h: [68, 60], n: [66, 53], p: [55, 35], aN: [72, 58, 68, 65], lN: [57, 50, 54, 63, 61, 65] })]
  };

  var CALM = "Rozciągaj do wyraźnego ciągnięcia, nigdy do bólu, i oddychaj spokojnie.";

  window.KALISTENIKA_PLANS.push({
    id: "rozciaganie",
    cover: "s_zginacz",
    short: "Rozciąganie",
    tagline: "Sesje z odliczaniem",
    color: { light: "#5546c2", dark: "#aaa0f7" },
    mode: "free",
    guided: true,
    title: "Rozciąganie",
    video: { src: "wideo/rozciaganie.mp4", poster: "wideo/rozciaganie-start.jpg", still: "wideo/rozciaganie-koniec.jpg", at: "88% 30%" },
    lead: "Osobne sesje rozciągania, od kwadransa do pół godziny. Aplikacja odlicza każdą pozycję i sama przechodzi do następnej.",
    pick: "Osobne sesje rozciągania, od kwadransa do pół godziny. Aplikacja odlicza każdą pozycję, zmianę strony i sama przechodzi dalej.",
    warmNote: "Rozciągaj rozgrzane mięśnie. Po treningu siłowym możesz zacząć od razu.",
    notePh: "Np. ciągnie mocniej po lewej stronie, za krótko, kolano uwiera",
    rules: [
      "Sesję wybierasz na ekranie głównym. Pełna zajmuje około pół godziny, pozostałe są krótsze.",
      "Po rozpoczęciu nie musisz niczego dotykać. Aplikacja odlicza pozycję, daje sygnał, zostawia kilka sekund na zmianę i odlicza następną.",
      "W pozycjach na stronę zaczynasz od lewej strony, potem jest prawa.",
      "Długość trzymania zmienisz przy każdej pozycji. „Krócej”, „Standard” i „Dłużej” zapamiętują się osobno dla każdej pozycji.",
      CALM,
      "Rozciągaj rozgrzane mięśnie, najlepiej po treningu albo po kilku minutach marszu.",
      "Ostry ból, mrowienie albo drętwienie oznaczają, że trzeba wyjść z pozycji.",
      "Wyniki zapisują się tylko na tym telefonie. Kopię zrobisz w historii."
    ],
    warmup: [
      ["Mata albo dywan", "żeby kolana miały miękko"],
      ["Marsz w miejscu", "2 minuty, jeśli zaczynasz na zimno"],
      ["Krążenia ramion i bioder", "po 10 w każdą stronę"]
    ],
    workouts: [
      { id: "cale", name: "Całe ciało", mark: "C", sub: "Pełna sesja", start: "Zacznij pełną sesję", done: "Pełna sesja zrobiona", saved: "pełną sesję rozciągania",
        warmTitle: "Przygotowanie", warmTime: "2 minuty",
        ex: ["s_szyja", "s_klatka", "s_bark", "s_triceps", "s_biceps", "s_oparcie", "s_lydka", "s_sklon", "s_przysiad", "s_zginacz", "s_przedramie", "s_kobra", "s_dziecko", "s_tyl_uda", "s_motyl", "s_przod_uda", "s_posladek", "s_skret"] },
      { id: "gora", name: "Góra", mark: "G", sub: "Barki, klatka i plecy", start: "Zacznij sesję górnej części ciała", done: "Góra ciała rozciągnięta", saved: "rozciąganie górnej części ciała",
        warmTitle: "Przygotowanie", warmTime: "2 minuty",
        ex: ["s_szyja", "s_klatka", "s_bark", "s_triceps", "s_biceps", "s_oparcie", "s_przedramie", "s_kobra", "s_dziecko"] },
      { id: "nogi", name: "Nogi", mark: "N", sub: "Biodra i nogi", start: "Zacznij sesję bioder i nóg", done: "Biodra i nogi rozciągnięte", saved: "rozciąganie bioder i nóg",
        warmTitle: "Przygotowanie", warmTime: "2 minuty",
        ex: ["s_lydka", "s_sklon", "s_przysiad", "s_zginacz", "s_tyl_uda", "s_motyl", "s_przod_uda", "s_posladek", "s_skret", "s_dziecko"] },
      { id: "krotka", name: "Krótka", mark: "K", sub: "Krótka sesja", start: "Zacznij krótką sesję", done: "Krótka sesja zrobiona", saved: "krótką sesję rozciągania",
        warmTitle: "Przygotowanie", warmTime: "1 minuta",
        ex: ["s_klatka", "s_oparcie", "s_zginacz", "s_tyl_uda", "s_posladek", "s_skret", "s_dziecko"] }
    ],
    exercises: {
      s_szyja: hold("Szyja na bok", "Szyja", "s_szyja", "Ucho w stronę barku, przeciwna ręka ciągnie w dół. Bez dociskania głowy.", { sides: true, per: 20 }),
      s_klatka: hold("Klatka przy futrynie", "Klatka i barki", "s_klatka", "Przedramię oprzyj o futrynę, łokieć na wysokości barku. Zrób mały krok w przód i obróć tułów od ręki.", { sides: true }),
      s_bark: hold("Bark w poprzek klatki", "Klatka i barki", "s_bark", "Prostą rękę przyciągnij drugą ręką do klatki. Bark trzymaj nisko.", { sides: true }),
      s_triceps: hold("Triceps za głową", "Ramiona", "s_triceps", "Łokieć nad głową, dłoń między łopatkami. Drugą ręką lekko dociśnij łokieć.", { sides: true }),
      s_biceps: hold("Biceps przy ścianie", "Ramiona", "s_biceps", "Prostą rękę oprzyj dłonią o ścianę za sobą, kciuk w górę. Obróć tułów od ręki.", { sides: true }),
      s_oparcie: hold("Skłon z oparciem", "Plecy i barki", "s_oparcie", "Dłonie na blacie albo oparciu krzesła, cofnij biodra i opuść klatkę między ręce.", { sets: 2 }),
      s_przedramie: hold("Przedramiona i nadgarstki", "Ramiona", "s_przedramie", "W klęku podpartym ustaw dłonie palcami do kolan i powoli cofnij biodra.", { sets: 2, per: 20 }),
      s_kobra: hold("Kobra", "Brzuch i przód bioder", "s_kobra", "Leżąc przodem, wypchnij się na rękach. Biodra zostają na podłodze, barki daleko od uszu.", { sets: 2 }),
      s_dziecko: hold("Pozycja dziecka", "Plecy", "s_dziecko", "Usiądź na piętach, ręce wyciągnij daleko przed siebie, czoło w stronę podłogi. Oddychaj spokojnie.", { per: 60 }),
      s_lydka: hold("Łydka przy ścianie", "Nogi", "s_lydka", "Dłonie na ścianie, jedna noga z tyłu prosta, pięta dociśnięta do podłogi.", { sides: true }),
      s_sklon: hold("Skłon w staniu", "Tył nóg i plecy", "s_sklon", "Stopy na szerokość bioder, kolana lekko ugięte. Opuść tułów i pozwól głowie i rękom swobodnie wisieć.", { per: 45 }),
      s_przysiad: hold("Głęboki przysiad", "Biodra", "s_przysiad", "Zejdź nisko, pięty zostają na podłodze. Łokciami rozepchnij kolana, plecy długie. Gdy pięty się odrywają, złap się futryny.", { per: 45 }),
      s_zginacz: hold("Zginacz biodra w klęku", "Biodra", "s_zginacz", "Jedno kolano na podłodze, druga stopa z przodu. Podwiń miednicę i przesuń biodra w przód.", { sides: true, sets: 4 }),
      s_tyl_uda: hold("Tył uda w siadzie", "Nogi", "s_tyl_uda", "Jedna noga prosta, druga zgięta. Pochyl się od bioder nad prostą nogę, plecy długie.", { sides: true, sets: 4 }),
      s_motyl: hold("Motyl", "Biodra", "s_motyl", "W siadzie złącz stopy i pozwól kolanom opaść na boki. Plecy proste.", { per: 60 }),
      s_przod_uda: hold("Przód uda leżąc bokiem", "Nogi", "s_przod_uda", "Leżąc na boku, złap górną stopę i przyciągnij piętę do pośladka. Kolano cofnij za biodro.", { sides: true }),
      s_posladek: hold("Pośladek, czwórka leżąc", "Biodra", "s_posladek", "Leżąc na plecach, kostkę połóż na przeciwnym kolanie i przyciągnij obie nogi do klatki.", { sides: true, sets: 4 }),
      s_skret: hold("Skręt leżąc", "Plecy", "s_skret", "Leżąc na plecach, przenieś zgięte kolano na drugą stronę ciała. Oba barki zostają na podłodze.", { sides: true })
    },
    figures: FIG
  });
})();
