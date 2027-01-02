/*
  Second plan: a gentle return to exercise after childbirth, written with a caesarean in mind.
  It is general guidance. The app says so on the home screen and tells the user that a doctor
  and a pelvic health physiotherapist decide when each stage may start.

  The format is the same as in plan.js, with a few additions:
    mode: "stages"  - the workouts are not a rotation. The user picks the current stage on the
                      home screen and repeats it until moving on.
    cover           - key of the figure shown on the "choose a plan" screen (plan.js has it too)
    safety          - a card with warnings on the home screen: { title, items }
    warn            - one line repeated before every session
    notePh          - placeholder of the note field
    workouts[].when, freq, next       - when the stage applies, how often, when to move on
    workouts[].warmup, warmTitle, warmTime - own preparation list for the stage
    exercises[].word - what is counted when it is not "powtórzeń", e.g. "oddechów"
*/
(function () {
  var base = window.KALISTENIKA, side = base.draw.side, F = base.figures;

  /* Lying on the back with bent knees. `hand` is the height of the hand on the belly, `belly` how far the belly rises. */
  function lying(hand, belly, cap) {
    return side({
      cap: cap, h: [16, 58], n: [24, 59], p: [56, 60],
      aN: [37, 62, 45, hand], aF: [30, 55, 33, 54.5],
      lN: [74, 42, 86, 62, 93, 64], lF: [76, 43, 87, 62, 94, 64],
      more: [{ k: "near", p: [36, 56.6, 41, 56.5 - belly * 0.75, 46, 56.5 - belly, 51, 56.6 - belly * 0.6, 55, 57.2] }]
    });
  }
  var REST_LEGS = { h: [16, 58], n: [24, 59], p: [56, 60], aN: [38, 62, 52, 63] };
  function onBack(o) { return side(Object.assign({}, REST_LEGS, o)); }
  var HOOK = [74, 42, 86, 62, 93, 64], HOOK_FAR = [76, 43, 87, 62, 94, 64];
  var WALL = [101, -6, 101, 66], CHAIR = [33, 23, 36, 47, 36, 66, 36, 47, 54, 47, 54, 66];
  var ALL4 = { h: [92, 36], n: [82, 40], p: [48, 42], aN: [83, 52, 84, 64], aF: [83, 52, 84, 64] };

  var FIG = Object.assign({}, F, {
    p_oddech: [lying(53.5, 0, "wydech ustami: brzuch opada"), lying(49.5, 4, "wdech nosem: brzuch i żebra się unoszą")],
    p_dno: [lying(50.5, 3, "wdech: rozluźnij całkowicie"), lying(53.5, 0, "wydech: zamknij i unieś dno miednicy")],
    p_brzuch: [lying(50.5, 3, "wdech: brzuch luźny"), lying(54, -0.6, "wydech: dół brzucha lekko do środka")],
    p_miednica: [
      onBack({ cap: "wdech: naturalny łuk lędźwi", lN: HOOK, lF: HOOK_FAR }),
      onBack({ cap: "wydech: lędźwie do podłogi", p: [55, 57.5], lN: [72, 40.5, 86, 62, 93, 64], lF: [74, 41.5, 87, 62, 94, 64] })
    ],
    p_pieta: [
      onBack({ cap: "obie nogi ugięte", lN: HOOK, lF: HOOK_FAR }),
      onBack({ cap: "pięta sunie po podłodze", lN: [78, 61, 100, 62, 103, 56], lF: HOOK_FAR })
    ],
    p_marsz: [
      onBack({ cap: "stopy na podłodze", lN: HOOK, lF: HOOK_FAR }),
      onBack({ cap: "kolano nad biodro", lN: [64, 39, 88, 39, 90, 33], lF: HOOK_FAR })
    ],
    p_robak: [
      onBack({ cap: "ręce i kolana w górze", h: [16, 59], n: [24, 60], aN: [26, 47, 27, 35], lN: [66, 38, 92, 38, 94, 32] }),
      onBack({ cap: "ręka i przeciwna noga", h: [16, 59], n: [24, 60], aN: [12, 51, 1, 49], aF: [26, 47, 27, 35], lN: [66, 38, 92, 38, 94, 32], lF: [76, 52, 98, 50, 102, 45] })
    ],
    p_nogabok: [
      side({ cap: "na boku, biodra jedno nad drugim", h: [15, 50], n: [24, 54], p: [58, 56], aN: [34, 59, 41, 63], aF: [11, 58, 4, 53], lN: [80, 55, 102, 55, 107, 51], lF: [78, 63, 96, 66, 101, 64] }),
      side({ cap: "górna noga do wysokości biodra", h: [15, 50], n: [24, 54], p: [58, 56], aN: [34, 59, 41, 63], aF: [11, 58, 4, 53], lN: [79, 46, 99, 37, 104, 33], lF: [78, 63, 96, 66, 101, 64] })
    ],
    p_sciana: [
      side({ cap: "ręce proste, ciało w linii", h: [77, 8], n: [74, 15], p: [66, 36], aN: [87, 17, 99, 19], lN: [64, 50, 60, 63, 67, 65], prop: WALL }),
      side({ cap: "klatka do ściany", h: [88, 11], n: [84, 18], p: [70, 37], aN: [88, 29, 99, 21], lN: [67, 51, 60, 63, 67, 65], prop: WALL })
    ],
    p_krzeslo: [
      side({ h: [61, 6], n: [60, 13], p: [60, 35], aN: [60, 25, 61, 36], lN: [60, 49, 60, 63, 67, 65], prop: CHAIR }),
      side({ cap: "dotknij siedziska i wstań", h: [60, 14], n: [56, 21], p: [46, 43], aN: [68, 24, 80, 24], lN: [65, 47, 60, 63, 67, 65], prop: CHAIR })
    ],
    p_most_maly: [
      side({ h: [16, 58], n: [24, 59], p: [56, 59], aN: [38, 61, 52, 62], lN: [74, 42, 84, 62, 91, 64], lF: [76, 43, 87, 62, 94, 64] }),
      side({ cap: "biodra tylko kilka centymetrów w górę", h: [16, 58], n: [24, 59], p: [56, 53], aN: [38, 61, 52, 62], lN: [75, 40, 84, 62, 91, 64], lF: [77, 41, 87, 62, 94, 64] })
    ],
    p_ptak_noga: [
      side(Object.assign({}, ALL4, { lN: [48, 63, 28, 63, 22, 65], lF: [48, 63, 28, 63, 22, 65] })),
      side(Object.assign({}, ALL4, { cap: "tylko noga w tył", lN: [32, 43, 16, 44, 12, 48], lF: [48, 63, 28, 63, 22, 65] }))
    ]
  });

  var HOLD = [1.2, 2, 1.2, 0.6], SLOW = [2, 0.6, 2, 0.6];
  /* moves done on the breath: down on the inhale, up on the exhale */
  var CALM = [1.8, 0.4, 1.8, 0.5];

  window.KALISTENIKA_PLANS.push({
    id: "porod",
    cover: "p_marsz",
    short: "Po porodzie",
    tagline: "Łagodny powrót do formy",
    color: { light: "#b0365b", dark: "#f291ad" },
    mode: "stages",
    // a cat keeps this plan company: it peeks from behind a card and runs across the screen after a finished set
    cat: true,
    // The signal at the end of a rest or of a timed hold: a real recording of a cat (CC0, source in the README) instead of the beeps.
    sound: "dzwiek/miau.mp3",
    // A short film behind the programme's name; the source is listed in the README.
    video: { src: "wideo/porod.mp4", poster: "wideo/porod-start.jpg", still: "wideo/porod-koniec.jpg", at: "50% 30%", tall: { src: "wideo/porod-pion.mp4", poster: "wideo/porod-start-pion.jpg", still: "wideo/porod-koniec-pion.jpg" } },
    title: "Po porodzie",
    lead: "Łagodny powrót do ćwiczeń po cesarskim cięciu, w trzech etapach. Podłoga, ściana i krzesło.",
    pick: "Łagodny powrót do ćwiczeń po cesarskim cięciu. Trzy etapy: oddech i dno miednicy, łagodne wzmacnianie, powrót do siły.",
    safety: {
      title: "Zanim zaczniesz",
      items: [
        "Ten plan jest ogólny. O tym, kiedy wolno ćwiczyć, decyduje lekarz, a ćwiczenia dobiera fizjoterapeuta uroginekologiczny. Jego zalecenia są ważniejsze niż ten plan.",
        "Przerwij ćwiczenie, gdy pojawi się ból blizny albo brzucha, krwawienie, popuszczanie moczu, uczucie ciężaru albo parcia w dole brzucha.",
        "Brzuch nie może uwypuklać się w linii środkowej. Gdy tak się dzieje, wybierz poziom „Łatwiej” albo wróć do wcześniejszego etapu.",
        "Gorączka, zaczerwieniona albo sącząca się blizna, ból łydki, duszność: nie ćwicz i skontaktuj się z lekarzem."
      ]
    },
    warn: "Przerwij przy bólu blizny, krwawieniu, popuszczaniu, uczuciu ciężaru w dole albo gdy brzuch uwypukla się pośrodku.",
    notePh: "Np. ciągnie blizna, brzuch się uwypukla, za łatwe, pytanie do fizjoterapeuty",
    rules: [
      "Etap wybierasz na ekranie głównym. Do następnego przechodzisz po zgodzie lekarza albo fizjoterapeuty.",
      "Wysiłek zawsze na wydechu. Nie wstrzymuj oddechu.",
      "Z łóżka i z podłogi wstawaj przez bok, a nie siadem prosto.",
      "Krótko i często działa lepiej niż długo i rzadko. Etap 1 możesz robić codziennie.",
      "Codzienny spacer jest częścią planu. Wydłużaj go stopniowo.",
      "Przez pierwsze tygodnie nie dźwigaj nic cięższego od dziecka.",
      "Brzuszki, pełną deskę, bieganie i skoki wprowadza dopiero fizjoterapeuta, po sprawdzeniu brzucha.",
      "Mobilizację blizny pokazuje fizjoterapeuta po zagojeniu rany. Nie jest częścią tego planu.",
      "Uwagi i pytania zapisuj przy ćwiczeniach. W historii skopiujesz je wszystkie i pokażesz fizjoterapeucie.",
      "Wyniki zapisują się tylko na tym telefonie. Kopię zrobisz w historii."
    ],

    warmup: [
      ["Marsz w miejscu", "1 minuta"],
      ["Krążenia ramion", "10 w przód, 10 w tył"],
      ["Krążenia bioder", "10 na stronę"]
    ],

    workouts: [
      {
        id: "e1", name: "Etap 1", sub: "oddech i dno miednicy",
        when: "Od pierwszych dni, gdy położna albo lekarz pozwoli się ruszać. Po cesarskim cięciu zwykle przez pierwsze 6–8 tygodni. Oddech i dno miednicy możesz zacząć w pierwszych dniach, a przechylenia miednicy i wysuwanie pięty dołóż dopiero wtedy, gdy pozwala na to ból rany.",
        freq: "Codziennie, nawet dwa razy dziennie. Około 8 minut.",
        next: "Do etapu 2 przejdź po wizycie kontrolnej, gdy lekarz pozwoli ćwiczyć, blizna jest zagojona, a ćwiczenia z etapu 1 nie wywołują bólu.",
        warmTitle: "Przygotowanie", warmTime: "1 minuta",
        warmup: [["Pozycja", "na plecach, kolana ugięte"], ["Krążenia stóp", "10 w każdą stronę"], ["Spokojny oddech", "5 oddechów"]],
        ex: ["oddech", "dno", "brzuch", "miednica", "pieta"]
      },
      {
        id: "e2", name: "Etap 2", sub: "łagodne wzmacnianie",
        when: "Po wizycie kontrolnej i zgodzie lekarza, zwykle od 6–8 tygodnia. Blizna jest zagojona, a etap 1 nie wywołuje bólu.",
        freq: "Co drugi dzień, 3–4 razy w tygodniu. Około 20 minut. W pozostałe dni etap 1 albo spacer.",
        next: "Do etapu 3 przejdź najwcześniej około 12 tygodnia, po sprawdzeniu brzucha i dna miednicy przez fizjoterapeutę, gdy etap 2 robisz bez bólu, bez popuszczania i bez uwypuklania brzucha.",
        warmTime: "2 minuty",
        warmup: [["Oddech przeponowy", "5 oddechów"], ["Krążenia barków", "10 w tył"], ["Koci grzbiet w klęku podpartym", "8 powolnych ruchów"], ["Marsz w miejscu", "1 minuta"]],
        ex: ["brzuch", "most", "marsz", "nogabok", "ptak", "sciana", "krzeslo"]
      },
      {
        id: "e3", name: "Etap 3", sub: "powrót do siły",
        when: "Najwcześniej około 12 tygodnia, po zgodzie fizjoterapeuty uroginekologicznego.",
        freq: "3 razy w tygodniu, z dniem przerwy między treningami. Około 25 minut.",
        next: "Brzuszki, pełną deskę, bieganie i skoki wprowadza fizjoterapeuta, zwykle po 3–6 miesiącach. Potem można przejść na plan „Kalistenika w domu” i zacząć od poziomów „Łatwiej”.",
        warmTime: "3 minuty",
        warmup: [["Marsz w miejscu", "1 minuta"], ["Krążenia ramion", "10 w przód, 10 w tył"], ["Krążenia bioder", "10 na stronę"], ["Koci grzbiet w klęku podpartym", "8 powolnych ruchów"], ["Półprzysiady", "10, do połowy zakresu"]],
        ex: ["przysiad", "wykrok", "most", "pompki", "wioslo", "robak", "ptak", "bokdeska"]
      }
    ],

    exercises: {
      oddech: {
        name: "Oddech przeponowy", unit: "p", word: "oddechów", group: "Oddech", rest: 20, fig: "p_oddech", std: 0, videos: [["Film: wersja na siedząco (44 s)", "eFkqvl8Q574"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 8, hi: 10, tempo: [4, 0.4, 5, 0.6], note: "Połóż się na plecach, kolana ugięte. Jedną dłoń połóż na brzuchu, drugą na dolnych żebrach. Wdech nosem: żebra rozchodzą się na boki, brzuch lekko się unosi. Wydech ustami, długi i spokojny. Barki i szyja zostają luźne." },
          { tag: "Siedząc", what: "Oddech przeponowy na siedząco", sets: 2, lo: 8, hi: 10, tempo: [4, 0.4, 5, 0.6], note: "Usiądź prosto na krześle, stopy na podłodze, dłonie na dolnych żebrach. Wdech nosem rozszerza żebra na boki i do tyłu. Wydech ustami, długi i spokojny. Ludzik pokazuje wersję na leżąco, oddech jest ten sam." }
        ]
      },
      dno: {
        name: "Dno miednicy: napięcie i rozluźnienie", unit: "p", group: "Dno miednicy", rest: 20, fig: "p_dno", std: 1, videos: [["Film (4 min 51 s)", "Jtfp5wMhuRg"], ["Krótszy film (1 min 55 s)", "Wroykz0s7sc"]],
        opt: "Po cesarskim cięciu dno miednicy bywa nadmiernie napięte. Jeśli fizjoterapeuta zaleci samo rozluźnianie, pomiń napięcia.",
        levels: [
          { tag: "Łatwiej", what: "Dno miednicy: krótkie napięcia", sets: 2, lo: 8, hi: 10, tempo: [1.5, 1, 1.5, 2], note: "Z wydechem zamknij i lekko unieś dno miednicy, jak przy zatrzymywaniu moczu i gazów. Przytrzymaj 1–2 sekundy i puść całkowicie. Odpocznij dwa razy dłużej, niż trwało napięcie." },
          { tag: "Standard", sets: 2, lo: 8, hi: 10, tempo: [2, 4, 2, 3], note: "Z wydechem zamknij i lekko unieś dno miednicy, jak przy zatrzymywaniu moczu i gazów. Przytrzymaj 3–5 sekund, oddychając dalej. Potem puść całkowicie i odpocznij tyle samo. Pośladki, uda i brzuch zostają luźne. Rozluźnienie jest tak samo ważne jak napięcie." },
          { tag: "Trudniej", what: "Dno miednicy: długie napięcia", sets: 2, lo: 6, hi: 8, tempo: [2, 8, 2, 4], note: "To samo napięcie, ale trzymane 8–10 sekund przy spokojnym oddechu. Gdy napięcie samo puszcza przed czasem, wróć do poziomu „Standard”." }
        ]
      },
      brzuch: {
        name: "Aktywacja brzucha głębokiego", unit: "p", group: "Brzuch głęboki", rest: 20, fig: "p_brzuch", std: 0, videos: [["Film (2 min 48 s)", "l0z0acPSY2U"]],
        opt: "Ciągnięcie albo ból w okolicy blizny: zmniejsz napięcie albo przerwij.",
        levels: [
          { tag: "Standard", sets: 2, lo: 8, hi: 10, tempo: [2, 4, 2, 2], note: "Leżysz na plecach, kolana ugięte. Wdech nosem. Z wydechem delikatnie zbliż dolną część brzucha do kręgosłupa, jak przy zapinaniu ciasnych spodni. Napięcie jest lekkie, około jednej trzeciej siły. Przytrzymaj 3–5 sekund, oddychając, potem puść. Miednica i plecy się nie ruszają." },
          { tag: "Trudniej", sets: 2, lo: 8, hi: 10, tempo: [2, 8, 2, 3], note: "To samo lekkie napięcie, trzymane 8–10 sekund przy spokojnym oddechu. Klatka piersiowa i barki zostają luźne." }
        ]
      },
      miednica: {
        name: "Przechylenia miednicy", unit: "p", rest: 20, fig: "p_miednica", std: 0, videos: [["Film (34 s)", "RZi6di5IjW8"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 10, hi: 12, tempo: SLOW, note: "Na wydechu dociśnij lędźwie do podłogi i lekko podwiń kość ogonową. Na wdechu wróć do naturalnego łuku. Ruch jest mały i płynny, pośladki nie odrywają się od podłogi." }
        ]
      },
      pieta: {
        name: "Wysuwanie pięty", unit: "p", side: "na nogę", rest: 20, fig: "p_pieta", std: 0, videos: [["Film (2 min 13 s)", "XKT2fP3iSa4"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 8, hi: 10, tempo: SLOW, note: "Na wydechu lekko napnij dół brzucha i wysuń jedną piętę po podłodze, aż noga będzie prosta. Na wdechu wróć. Miednica się nie kołysze, lędźwie nie odrywają się mocniej od podłogi." }
        ]
      },
      most: {
        name: "Unoszenie bioder", unit: "p", rest: 40, fig: "bridge2", std: 1, videos: [["Film (10 s)", "r5e-MeelgCo"]],
        levels: [
          { tag: "Łatwiej", what: "Unoszenie bioder, mały zakres", fig: "p_most_maly", videos: [["Film: pełny zakres (10 s)", "r5e-MeelgCo"]], tempo: [1.2, 0.6, 1.2, 0.6], sets: 2, lo: 8, hi: 10, note: "Unieś biodra tylko kilka centymetrów nad podłogę, na wydechu. Wybierz to, gdy pełny ruch ciągnie bliznę." },
          { tag: "Standard", sets: 2, lo: 10, hi: 12, tempo: HOLD, note: "Stopy na szerokość bioder. Z wydechem unieś biodra, aż uda i tułów będą w jednej linii. Zatrzymaj 2 sekundy i napnij pośladki. Nie wypychaj żeber w górę." },
          { tag: "Trudniej", sets: 3, lo: 12, hi: 15, tempo: [1.2, 3, 1.2, 0.6], note: "Trzy serie, 3 sekundy zatrzymania na górze." },
          { tag: "Jedna noga", what: "Unoszenie bioder na jednej nodze", fig: "bridge", sets: 2, lo: 8, hi: 10, side: "na nogę", videos: [["Film (38 s)", "3NXv0Nany-Q"]], note: "Druga noga w górze, biodra równo. Dopiero w etapie 3, gdy 15 powtórzeń obunóż jest łatwe." }
        ]
      },
      marsz: {
        name: "Marsz na leżąco", unit: "p", side: "na nogę", group: "Brzuch głęboki", rest: 30, fig: "p_marsz", std: 0, videos: [["Film (41 s)", "yycafoiOKLY"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 8, hi: 10, tempo: SLOW, note: "Leżysz na plecach, kolana ugięte. Na wydechu unieś jedną stopę, aż kolano znajdzie się nad biodrem. Odstaw ją powoli i zmień nogę. Brzuch zostaje płaski, miednica się nie kołysze." },
          { tag: "Trudniej", sets: 3, lo: 10, hi: 12, tempo: [2, 2, 2, 0.6], note: "Trzy serie, 2 sekundy zatrzymania z kolanem nad biodrem." }
        ]
      },
      nogabok: {
        name: "Unoszenie nogi w leżeniu bokiem", unit: "p", side: "na nogę", rest: 30, fig: "p_nogabok", std: 0, videos: [["Film: noga idzie wyżej (66 s)", "QPQ4RqGV14w"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 10, hi: 12, tempo: CALM, note: "Leżysz na boku, dolna noga lekko ugięta, biodra jedno nad drugim. Unieś górną nogę do wysokości biodra, palce skierowane w przód. Biodro nie ucieka w tył." },
          { tag: "Trudniej", sets: 2, lo: 12, hi: 15, tempo: [1.2, 3, 1.2, 0.6], note: "3 sekundy zatrzymania na górze, noga wraca powoli." }
        ]
      },
      ptak: {
        name: "Bird-dog", unit: "p", side: "na stronę", rest: 40, fig: "birddog", std: 1, videos: [["Film (41 s)", "YzPBmDDMWvo"]],
        levels: [
          { tag: "Łatwiej", what: "Bird-dog: tylko noga", fig: "p_ptak_noga", videos: [["Film: z ręką i nogą (41 s)", "YzPBmDDMWvo"]], sets: 2, lo: 6, hi: 8, side: "na nogę", tempo: CALM, note: "Klęk podparty. Z wydechem wysuń jedną nogę w tył, obie dłonie zostają na podłodze. Plecy nieruchomo." },
          { tag: "Standard", sets: 2, lo: 6, hi: 8, tempo: CALM, note: "Klęk podparty, dłonie pod barkami, kolana pod biodrami. Z wydechem wysuń rękę w przód i przeciwną nogę w tył. Plecy nieruchomo, brzuch nie opada w dół." },
          { tag: "Trudniej", sets: 2, lo: 8, hi: 10, tempo: [1.2, 3, 1.2, 0.6], note: "3 sekundy zatrzymania z wyprostowaną ręką i nogą." }
        ]
      },
      sciana: {
        name: "Pompki przy ścianie", unit: "p", rest: 40, fig: "p_sciana", std: 0, videos: [["Film (31 s)", "ZUuYbRgcHmg"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 8, hi: 12, tempo: CALM, note: "Stań na długość rąk od ściany, dłonie na wysokości barków. Ugnij łokcie i zbliż klatkę do ściany, ciało zostaje proste. Odepchnij się na wydechu." },
          { tag: "Trudniej", sets: 2, lo: 12, hi: 15, tempo: CALM, note: "Stopy o pół kroku dalej od ściany, ta sama technika." }
        ]
      },
      krzeslo: {
        name: "Przysiad do krzesła", unit: "p", rest: 40, fig: "p_krzeslo", std: 0, videos: [["Film (26 s)", "7SlRu9WtUOY"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 8, hi: 12, tempo: CALM, note: "Stań tyłem do krzesła, stopy na szerokość bioder. Biodra prowadź w tył, dotknij siedziska i wstań na wydechu. Kolana idą w stronę palców stóp, nie do środka." },
          { tag: "Trudniej", what: "Półprzysiad bez krzesła", fig: "polprzysiad", videos: [["Film: wersja z krzesłem (26 s)", "7SlRu9WtUOY"]], sets: 2, lo: 10, hi: 12, tempo: CALM, note: "Ten sam ruch do połowy zakresu, bez dotykania krzesła. Wstajesz na wydechu." }
        ]
      },
      przysiad: {
        name: "Przysiady", unit: "p", rest: 45, fig: "przysiady", std: 1, videos: [["Film (13 s)", "ZLJBfYF_oO0"]],
        levels: [
          { tag: "Łatwiej", what: "Przysiad do krzesła", fig: "p_krzeslo", sets: 3, lo: 10, hi: 12, videos: [["Film (26 s)", "7SlRu9WtUOY"]], tempo: CALM, note: "Dotknij siedziska i wstań na wydechu." },
          { tag: "Standard", sets: 3, lo: 10, hi: 15, tempo: CALM, note: "Plecy proste, biodra w tył. W dół na wdechu, w górę na wydechu. Bez podwijania miednicy na dole." },
          { tag: "Trudniej", what: "Przysiady wolne", sets: 3, lo: 8, hi: 12, tempo: [3, 2, 1.1, 0.5], note: "3 sekundy w dół, 2 sekundy zatrzymania na dole, w górę na wydechu." }
        ]
      },
      wykrok: {
        name: "Wykroki w tył", unit: "p", side: "na nogę", rest: 45, fig: "wykroki", std: 1, videos: [["Film: wersja z hantlami (19 s)", "-HjB2x75haE"]],
        levels: [
          { tag: "Łatwiej", what: "Wykroki w tył z podparciem", sets: 2, lo: 6, hi: 8, tempo: CALM, note: "Jedną dłonią trzymaj się oparcia krzesła albo ściany. Zakres tylko taki, w którym miednica jest stabilna." },
          { tag: "Standard", sets: 2, lo: 8, hi: 10, tempo: CALM, note: "Krok w tył, kolano schodzi nisko nad podłogę. Wstajesz na wydechu, tułów prosto. Na filmie są hantle, tutaj ćwiczysz bez obciążenia." },
          { tag: "Trudniej", sets: 3, lo: 10, hi: 12, tempo: CALM, note: "Trzy serie, ta sama technika." }
        ]
      },
      pompki: {
        name: "Pompki na kolanach", unit: "p", rest: 45, fig: "pompki_kolana", std: 1, videos: [["Film (27 s)", "6DFAEphpiE0"], ["Dłuższy film z omówieniem (2 min 5 s)", "lFR1GWy1Dcs"]],
        opt: "Gdy brzuch uwypukla się pośrodku albo ciągnie blizna, zostań przy ścianie.",
        levels: [
          { tag: "Łatwiej", what: "Pompki przy ścianie", fig: "p_sciana", sets: 2, lo: 12, hi: 15, videos: [["Film (31 s)", "ZUuYbRgcHmg"]], tempo: CALM, note: "Dłonie na ścianie na wysokości barków, ciało proste. Odepchnij się na wydechu." },
          { tag: "Standard", sets: 2, lo: 6, hi: 10, tempo: CALM, note: "Kolana na podłodze, ciało proste od kolan do głowy. W dół na wdechu, w górę na wydechu." },
          { tag: "Trudniej", sets: 3, lo: 8, hi: 12, tempo: CALM, note: "Trzy serie, ta sama technika." }
        ]
      },
      wioslo: {
        name: "Wiosłowanie gumą siedząc", unit: "p", rest: 45, fig: "wioslo", std: 0, band: "żółta guma (1/7), potem pomarańczowa (2/7)", videos: [["Film (11 s)", "Jy-WCFAofBY"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 12, hi: 15, tempo: CALM, note: "Siad prosty, kolana lekko ugięte, taśma przełożona przez środek stóp. Na wydechu ciągnij łokcie przy tułowiu i ściągnij łopatki. Tułów prosty, bez bujania." },
          { tag: "Trudniej", sets: 3, lo: 12, hi: 15, band: "zielona guma (3/7)", tempo: [1.1, 2, 1.1, 0.4], note: "Sztywniejsza taśma i 2 sekundy zatrzymania przy tułowiu." }
        ]
      },
      robak: {
        name: "Dead bug", unit: "p", side: "na stronę", group: "Brzuch głęboki", rest: 40, fig: "p_robak", std: 1, videos: [["Film (43 s)", "kt-gcgqucUw"]],
        opt: "Gdy brzuch uwypukla się pośrodku, wróć do marszu na leżąco.",
        levels: [
          { tag: "Łatwiej", what: "Marsz na leżąco", fig: "p_marsz", sets: 2, lo: 10, hi: 12, side: "na nogę", tempo: SLOW, videos: [["Film (41 s)", "yycafoiOKLY"]], note: "Na wydechu unieś jedną stopę, aż kolano znajdzie się nad biodrem. Odstaw ją powoli i zmień nogę." },
          { tag: "Standard", sets: 2, lo: 6, hi: 8, tempo: SLOW, note: "Leżysz na plecach, ręce w górze, kolana nad biodrami. Na wydechu opuść jedną rękę za głowę i wyprostuj przeciwną nogę nisko nad podłogę. Lędźwie zostają przy podłodze." },
          { tag: "Trudniej", sets: 3, lo: 8, hi: 10, tempo: [2, 2, 2, 0.6], note: "Trzy serie, 2 sekundy zatrzymania w wyproście." }
        ]
      },
      bokdeska: {
        name: "Deska boczna na kolanach", unit: "s", side: "na stronę", rest: 40, fig: "boczna_kolana", std: 0, videos: [["Film (42 s)", "UurF0EhHFLg"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 15, hi: 20, note: "Łokieć pod barkiem, kolana zgięte na podłodze. Unieś biodra do linii od barku do kolana, wolną dłoń oprzyj na biodrze. Oddychaj spokojnie." },
          { tag: "Trudniej", sets: 2, lo: 20, hi: 30, note: "Ta sama pozycja, dłuższy czas." },
          { tag: "Proste nogi", what: "Deska boczna", fig: "boczna", videos: [["Film (42 s)", "G9PlIYrjGvk"]], sets: 2, lo: 15, hi: 20, note: "Nogi proste, ciało w jednej linii. Dopiero gdy 30 sekund na kolanach jest łatwe." }
        ]
      }
    },

    figures: FIG
  });
})();
