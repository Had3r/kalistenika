/*
  Training data. Edit this file to change the plan; the app code in app.js does not need to change.

  workouts   - done in rotation, in this order. `ex` lists exercise ids.
  exercises  - one entry per exercise:
      name   - shown when a level has no `what`
      unit   - "p" repetitions, "s" seconds
      side   - optional text after the dose, e.g. "na stronę"
      group  - optional label above the name, e.g. "Brzuch"
      rest   - optional rest in seconds after a set (default: the app's 60 or 90)
      opt    - optional hint shown in orange
      fig    - key in `figures`
      videos - [[label, YouTube id], ...]
      band   - optional suggestion which resistance band to use (a level can override it)
      std    - index of the default level
      levels - difficulty steps, easiest first:
               tag (Łatwiej / Standard / Trudniej), sets, lo, hi, note,
               optional what (name of the variant), fig, videos
  figures    - stick-figure poses in a 120 x 70 box, floor at y = 65:
               h = head centre, l = polylines (limbs and torso), cap = caption
*/
(function () {
  var UP = { h: [101, 31], l: [[15, 60, 55, 46, 92, 38], [92, 38, 95, 62]] };
  var FORE = { h: [98, 40], l: [[15, 60, 55, 50, 88, 46], [88, 46, 88, 62, 102, 62]] };
  var STAND = { h: [60, 10], l: [[60, 16, 60, 38, 60, 62], [60, 20, 60, 40]] };

  window.KALISTENIKA = {
    warmup: [
      ["Marsz w miejscu", "1 minuta"],
      ["Krążenia ramion", "10 w przód, 10 w tył"],
      ["Krążenia nadgarstków", "10 w każdą stronę"],
      ["Krążenia bioder", "10 na stronę"],
      ["Półprzysiady", "10, do połowy zakresu"]
    ],

    workouts: [
      { id: "a", name: "Trening A", sub: "góra i brzuch", ex: ["pompki", "pike", "wioslo", "sciaganie", "triceps", "brzuszki", "kostki", "plank"] },
      { id: "b", name: "Trening B", sub: "nogi i brzuch", ex: ["przysiady", "wykroki", "bridge", "superman", "boczna", "rowerek", "kolana"] },
      { id: "c", name: "Trening C", sub: "całe ciało i brzuch", ex: ["pompki", "przysiady", "wioslo2", "guma", "bridge2", "biceps", "brzuszki", "rowerek", "plank"] }
    ],

    exercises: {
      pompki: {
        name: "Pompki", unit: "p", fig: "pompki", std: 1, videos: [["Film (14 s)", "WDIpL0pjun0"]],
        levels: [
          { tag: "Łatwiej", what: "Pompki na kolanach", sets: 3, lo: 10, hi: 15, note: "Kolana na podłodze, ciało proste od kolan do głowy." },
          { tag: "Standard", sets: 3, lo: 10, hi: 15, note: "Ciało w jednej linii, klatka nisko nad podłogą." },
          { tag: "Trudniej", what: "Pompki wolne", sets: 3, lo: 8, hi: 12, note: "3 sekundy w dół, 1 sekunda zatrzymania na dole, szybko w górę." },
          { tag: "Z gumą", what: "Pompki z gumą na plecach", sets: 3, lo: 8, hi: 12, band: "pomarańczowa pętla (2/7)", note: "Gumę przełóż przez plecy na wysokości łopatek, końce przyciśnij dłońmi do podłogi. Dopiero gdy 15 zwykłych pompek jest łatwe." }
        ]
      },
      pike: {
        name: "Pompki pike", unit: "p", fig: "pike", std: 1, videos: [["Film (17 s)", "XckEEwa1BPI"]],
        levels: [
          { tag: "Łatwiej", what: "Klepnięcia w ramię", sets: 3, lo: 10, hi: 20, side: "na stronę", fig: "klep", videos: [["Film (18 s)", "sNmFn1qmT28"]], note: "Podpór na prostych rękach, biodra nieruchomo." },
          { tag: "Standard", sets: 3, lo: 6, hi: 10, note: "Biodra wysoko nad barkami, głowa między rękami. Kolana możesz ugiąć i unieść pięty. Wysokie biodra są ważniejsze niż proste nogi." },
          { tag: "Trudniej", what: "Pompki pike wolne", sets: 3, lo: 6, hi: 10, note: "Stopy bliżej rąk, 3 sekundy w dół." }
        ]
      },
      wioslo: {
        name: "Wiosłowanie gumą siedząc", unit: "p", fig: "wioslo", std: 1, band: "pomarańczowa pętla (2/7) albo czarna taśma złożona na pół", videos: [["Film (11 s)", "Jy-WCFAofBY"]],
        levels: [
          { tag: "Łatwiej", sets: 3, lo: 12, hi: 15, band: "niebieska albo czarna taśma, pojedynczo", note: "Miększa taśma albo chwyć ją bliżej końców." },
          { tag: "Standard", sets: 3, lo: 12, hi: 15, note: "Siad prosty, taśma przełożona przez środek stóp, końce owinięte wokół dłoni. Łokcie prowadź przy tułowiu, ściągnij łopatki. Kolana lekko ugnij, tułów prosty i lekko odchylony w tył. Nie bujaj się i nie zaokrąglaj krzyża." },
          { tag: "Trudniej", sets: 3, lo: 10, hi: 12, note: "Sztywniejsza taśma albo jedno owinięcie wokół dłoni więcej, 2 sekundy zatrzymania przy tułowiu." }
        ]
      },
      wioslo2: {
        name: "Wiosłowanie taśmą w opadzie", unit: "p", fig: "wioslo2", std: 1, band: "pomarańczowa pętla (2/7) albo czarna taśma złożona na pół", videos: [["Film (34 s)", "YJiwzLHHKp8"]],
        levels: [
          { tag: "Łatwiej", what: "Wiosłowanie gumą siedząc", sets: 3, lo: 12, hi: 15, fig: "wioslo", videos: [["Film (11 s)", "Jy-WCFAofBY"]], note: "Siad prosty, taśma przełożona przez środek stóp. Wybierz to, gdy krzyż męczy się w opadzie." },
          { tag: "Standard", sets: 3, lo: 12, hi: 15, note: "Stań na środku taśmy, końce owiń wokół dłoni. Biodra w tył, plecy proste, tułów pochylony. Łokcie ciągnij do bioder." },
          { tag: "Trudniej", sets: 3, lo: 10, hi: 12, note: "Sztywniejsza taśma albo krótszy chwyt, 2 sekundy zatrzymania na górze." }
        ]
      },
      sciaganie: {
        name: "Ściąganie taśmy znad głowy", unit: "p", fig: "sciaganie", std: 1, band: "niebieska taśma, potem czarna", videos: [["Film (84 s)", "cLK49tGKtfs"]],
        levels: [
          { tag: "Łatwiej", sets: 3, lo: 12, hi: 15, band: "zielona taśma", note: "Miększa taśma albo szerszy chwyt." },
          { tag: "Standard", sets: 3, lo: 12, hi: 15, note: "Taśma nad głową, chwyt nieco szerszy niż barki, lekko napięta. Ściągnij łokcie w dół i na boki, aż taśma dotknie góry klatki. Wracaj wolno." },
          { tag: "Trudniej", sets: 3, lo: 10, hi: 12, note: "Sztywniejsza taśma albo węższy chwyt, 2 sekundy zatrzymania na dole." }
        ]
      },
      biceps: {
        name: "Uginanie rąk z taśmą", unit: "p", fig: "biceps", std: 0, band: "niebieska albo czarna taśma", opt: "Opcjonalnie, gdy zostaje siła.", videos: [["Film (23 s)", "JTw1T9NRl4g"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 12, hi: 15, note: "Stań na środku taśmy, końce w dłoniach. Łokcie przy tułowiu, uginaj ręce do barków, wracaj wolno." },
          { tag: "Trudniej", sets: 2, lo: 10, hi: 12, note: "Sztywniejsza taśma albo szerzej rozstawione stopy." }
        ]
      },
      yw: {
        name: "Leżąc przodem: z „Y” do „W”", unit: "p", fig: "yw", std: 0, videos: [["Film (90 s)", "CFt3WjCBbpc"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 10, hi: 12, note: "Ręce w „Y”, ściągnij łokcie do żeber w „W”, zatrzymaj 2 s. Czoło nisko, nie zadzieraj głowy." },
          { tag: "Trudniej", sets: 3, lo: 8, hi: 10, note: "Zatrzymaj 4 sekundy w „W”, ręce cały czas nad podłogą." }
        ]
      },
      guma: {
        name: "Rozciąganie taśmy przed klatką", unit: "p", fig: "guma", std: 0, band: "zielona taśma, potem niebieska", videos: [["Film (12 s)", "MpyEGXCLS8M"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 15, hi: 15, note: "Chwyć taśmę na szerokość barków, ręce proste przed sobą. Rozchyl ją na boki, aż dotknie klatki, i ściągnij łopatki." },
          { tag: "Trudniej", sets: 3, lo: 12, hi: 15, note: "Sztywniejsza taśma albo węższy chwyt, 2 sekundy zatrzymania." }
        ]
      },
      triceps: {
        name: "Pompki tricepsowe", unit: "p", fig: "triceps", std: 1, opt: "Opcjonalnie, gdy zostaje siła.", videos: [["Film (9 s)", "gbBSxDdf2Fc"]],
        levels: [
          { tag: "Łatwiej", what: "Pompki tricepsowe na kolanach", sets: 2, lo: 8, hi: 12, note: "Z podporu na przedramionach do prostych rąk, kolana na podłodze." },
          { tag: "Standard", sets: 2, lo: 8, hi: 12, note: "Z podporu na przedramionach do prostych rąk." }
        ]
      },
      plank: {
        name: "Plank", unit: "s", group: "Brzuch", fig: "plank", std: 1, videos: [["Film (54 s)", "6xWUlLvltvQ"]],
        levels: [
          { tag: "Łatwiej", what: "Plank na kolanach", sets: 2, lo: 30, hi: 40, note: "Na przedramionach, kolana na podłodze." },
          { tag: "Standard", sets: 2, lo: 40, hi: 60, note: "Na przedramionach, ciało w jednej linii." },
          { tag: "Trudniej", what: "Plank z unoszeniem nogi", sets: 2, lo: 40, hi: 60, note: "Co kilka sekund unieś jedną stopę nad podłogę, biodra nieruchomo." }
        ]
      },
      przysiady: {
        name: "Przysiady", unit: "p", fig: "przysiady", std: 1, videos: [["Film (13 s)", "ZLJBfYF_oO0"]],
        levels: [
          { tag: "Łatwiej", what: "Półprzysiady", sets: 3, lo: 15, hi: 20, note: "Do połowy zakresu, plecy proste." },
          { tag: "Standard", sets: 3, lo: 15, hi: 20, note: "Plecy proste, bez podwijania miednicy na dole." },
          { tag: "Trudniej", what: "Przysiady wolne", sets: 3, lo: 10, hi: 15, note: "3 sekundy w dół, 2 sekundy zatrzymania na dole." },
          { tag: "Z gumą", what: "Przysiady z gumą", sets: 3, lo: 12, hi: 15, band: "pomarańczowa pętla (2/7)", note: "Stań na gumie, stopy na szerokość barków. Drugi koniec pętli trzymaj w dłoniach przy barkach, łokcie w dół. Guma nie leży na szyi." }
        ]
      },
      wykroki: {
        name: "Wykroki w tył", unit: "p", side: "na nogę", fig: "wykroki", std: 0, videos: [["Film (19 s)", "-HjB2x75haE"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 10, hi: 15, note: "W tył są łagodniejsze dla kolan niż w przód." },
          { tag: "Trudniej", sets: 3, lo: 8, hi: 12, note: "2 sekundy zatrzymania na dole, kolano tuż nad podłogą." }
        ]
      },
      bridge: {
        name: "Glute bridge na jednej nodze", unit: "p", side: "na nogę", fig: "bridge", std: 1, videos: [["Film (38 s)", "3NXv0Nany-Q"]],
        levels: [
          { tag: "Łatwiej", what: "Glute bridge obunóż", sets: 3, lo: 20, hi: 25, side: "", fig: "bridge2", note: "Na górze zatrzymaj 1 s i napnij pośladki." },
          { tag: "Standard", sets: 3, lo: 10, hi: 15, note: "Druga noga w górze, biodra równo." },
          { tag: "Trudniej", sets: 3, lo: 8, hi: 12, note: "3 sekundy zatrzymania na górze." }
        ]
      },
      bridge2: {
        name: "Glute bridge obunóż", unit: "p", fig: "bridge2", std: 0, videos: [["Wersja na jednej nodze (38 s)", "3NXv0Nany-Q"]],
        levels: [
          { tag: "Standard", sets: 3, lo: 20, hi: 25, note: "Na górze zatrzymaj 1 s i napnij pośladki." },
          { tag: "Trudniej", what: "Glute bridge na jednej nodze", sets: 3, lo: 10, hi: 15, side: "na nogę", fig: "bridge", note: "Druga noga w górze, biodra równo." }
        ]
      },
      superman: {
        name: "Skręty supermana", unit: "p", side: "na stronę", fig: "superman", std: 1, videos: [["Film (46 s)", "GX6npqNRay0"]],
        levels: [
          { tag: "Łatwiej", what: "Bird-dog", sets: 3, lo: 8, hi: 12, fig: "", videos: [["Film (41 s)", "YzPBmDDMWvo"]], note: "Klęk podparty, przeciwna ręka i noga w górę, plecy nieruchomo. Wybierz to, gdy krzyż protestuje." },
          { tag: "Standard", sets: 3, lo: 8, hi: 12, note: "Mały zakres, bez szarpania." }
        ]
      },
      boczna: {
        name: "Deska boczna", unit: "s", side: "na stronę", fig: "boczna", std: 1, videos: [["Film (42 s)", "G9PlIYrjGvk"]],
        levels: [
          { tag: "Łatwiej", what: "Deska boczna na kolanach", sets: 2, lo: 20, hi: 30, note: "Kolana zgięte na podłodze, biodra wysoko." },
          { tag: "Standard", sets: 2, lo: 20, hi: 30, note: "Łokieć pod barkiem, biodra wysoko." },
          { tag: "Trudniej", sets: 2, lo: 30, hi: 45, note: "Górna noga uniesiona albo dłuższy czas." }
        ]
      },
      brzuszki: {
        name: "Brzuszki, kolana w powietrzu", unit: "p", group: "Brzuch", rest: 30, fig: "brzuszki", std: 0, videos: [["Film (18 s)", "fNx2sexcgbI"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 15, hi: 20, note: "Wolno, 1 s zatrzymania na górze. Łydki równolegle do podłogi, unosisz tylko łopatki, nie ciągnij głowy rękami." },
          { tag: "Trudniej", sets: 3, lo: 15, hi: 20, note: "Trzecia seria, to samo wolne tempo." }
        ]
      },
      rowerek: {
        name: "Brzuszki rowerek", unit: "p", side: "na stronę", group: "Brzuch", rest: 30, fig: "rowerek", std: 0, videos: [["Film (28 s)", "VaL7XWK3MVE"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 12, hi: 16, note: "Łokieć do przeciwnego kolana, wolno. Nogę prostuj wysoko, nie nisko nad podłogą." },
          { tag: "Trudniej", sets: 3, lo: 12, hi: 16, note: "Trzecia seria, to samo wolne tempo." }
        ]
      },
      kolana: {
        name: "Przyciąganie kolan do klatki", unit: "p", group: "Brzuch", rest: 30, fig: "kolana", std: 0, videos: [["Film (23 s)", "YvGTSF_jdus"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 12, hi: 15, note: "Wolno. Nogi prostuj skosem w górę, nie nisko nad podłogą. Gdy biodro przeskakuje, skróć ruch." },
          { tag: "Trudniej", sets: 3, lo: 12, hi: 15, note: "Trzecia seria, to samo wolne tempo." }
        ]
      },
      kostki: {
        name: "Sięganie do kostek", unit: "p", side: "na stronę", group: "Brzuch", rest: 30, fig: "kostki", std: 0, videos: [["Film (25 s)", "RzaD0I3yeKY"]],
        levels: [
          { tag: "Standard", sets: 2, lo: 15, hi: 20, note: "Kolana zgięte, łopatki nad podłogą. Sięgasz raz w lewo, raz w prawo, bez pośpiechu." },
          { tag: "Trudniej", sets: 3, lo: 15, hi: 20, note: "Trzecia seria, to samo wolne tempo." }
        ]
      }
    },

    figures: {
      pompki: [UP, { h: [102, 50], l: [[15, 60, 55, 55, 92, 54], [92, 54, 82, 44, 95, 62]] }],
      pike: [{ h: [90, 47], l: [[30, 62, 55, 14, 82, 40], [82, 40, 90, 62]] }, { h: [97, 57], l: [[30, 62, 56, 18, 88, 50], [88, 50, 78, 58, 92, 62]] }],
      klep: [UP, { h: [101, 31], l: [[15, 60, 55, 46, 92, 38], [92, 38, 95, 62], [92, 38, 82, 50, 90, 41]] }],
      wioslo: [
        { cap: "ręce proste", h: [34, 20], l: [[36, 27, 40, 58, 96, 58, 96, 46], [36, 32, 94, 50]] },
        { cap: "łokcie do tyłu", h: [34, 20], l: [[36, 27, 40, 58, 96, 58, 96, 46], [36, 32, 26, 46, 48, 44], [48, 44, 94, 50]] }
      ],
      wioslo2: [
        { cap: "ręce w dół", h: [94, 24], l: [[58, 64, 60, 50, 46, 38, 86, 28], [86, 28, 82, 50]] },
        { cap: "łokcie do bioder", h: [94, 24], l: [[58, 64, 60, 50, 46, 38, 86, 28], [86, 28, 64, 22, 68, 40]] }
      ],
      sciaganie: [
        { cap: "taśma nad głową", h: [60, 18], l: [[60, 24, 60, 62], [50, 28, 70, 28], [50, 28, 40, 6], [70, 28, 80, 6], [40, 6, 80, 6]] },
        { cap: "łokcie w dół", h: [60, 18], l: [[60, 24, 60, 62], [50, 28, 36, 42, 40, 28], [70, 28, 84, 42, 80, 28], [40, 28, 80, 28]] }
      ],
      biceps: [
        { cap: "ręce w dół", h: [60, 10], l: [[60, 16, 60, 38, 60, 62], [60, 22, 68, 42]] },
        { cap: "dłonie do barków", h: [60, 10], l: [[60, 16, 60, 38, 60, 62], [60, 22, 66, 38, 76, 24]] }
      ],
      yw: [{ cap: "Y, widok z góry", h: [60, 22], l: [[60, 28, 60, 62], [60, 32, 40, 8], [60, 32, 80, 8]] }, { cap: "W, widok z góry", h: [60, 22], l: [[60, 28, 60, 62], [60, 32, 42, 40, 44, 20], [60, 32, 78, 40, 76, 20]] }],
      guma: [{ cap: "z przodu, wąsko", h: [60, 12], l: [[60, 18, 60, 62], [52, 26, 68, 26], [52, 26, 50, 38], [68, 26, 70, 38], [50, 38, 70, 38]] }, { cap: "ręce na boki", h: [60, 12], l: [[60, 18, 60, 62], [52, 26, 68, 26], [52, 26, 26, 30], [68, 26, 94, 30]] }],
      triceps: [FORE, UP],
      plank: [FORE],
      przysiady: [STAND, { h: [63, 24], l: [[60, 30, 48, 46, 66, 46, 62, 62], [60, 30, 84, 32]] }],
      wykroki: [STAND, { h: [60, 16], l: [[60, 22, 60, 42, 76, 46, 76, 62], [60, 42, 46, 58, 30, 60], [60, 26, 62, 44]] }],
      bridge: [{ h: [18, 56], l: [[26, 58, 58, 58, 76, 42, 86, 62], [58, 58, 96, 40]] }, { h: [18, 56], l: [[26, 58, 58, 42, 78, 36, 84, 62], [58, 42, 94, 20], [26, 58, 52, 60]] }],
      bridge2: [{ h: [18, 56], l: [[26, 58, 58, 58, 76, 42, 86, 62]] }, { h: [18, 56], l: [[26, 58, 58, 42, 78, 36, 84, 62], [26, 58, 52, 60]] }],
      superman: [{ cap: "leżąc przodem", h: [94, 46], l: [[12, 54, 50, 58, 84, 52], [84, 52, 112, 42]] }, { cap: "skręt tułowia w bok", h: [94, 40], l: [[12, 54, 50, 58, 84, 46], [84, 46, 110, 30]] }],
      brzuszki: [{ h: [18, 56], l: [[26, 58, 58, 58], [58, 58, 70, 36, 96, 36]] }, { h: [26, 42], l: [[34, 48, 58, 58], [58, 58, 70, 36, 96, 36], [34, 48, 52, 38]] }],
      rowerek: [{ h: [26, 42], l: [[34, 48, 58, 58], [58, 58, 62, 36, 84, 42], [58, 58, 106, 38], [34, 48, 50, 36]] }],
      kolana: [{ h: [18, 56], l: [[26, 58, 58, 58], [58, 58, 50, 36, 74, 32]] }, { h: [18, 56], l: [[26, 58, 58, 58], [58, 58, 104, 30]] }],
      kostki: [{ cap: "sięgasz do pięty", h: [24, 46], l: [[32, 52, 58, 58], [58, 58, 76, 40, 88, 62], [32, 52, 82, 60]] }],
      boczna: [{ cap: "bokiem, na przedramieniu", h: [97, 30], l: [[15, 60, 55, 46, 88, 36], [88, 36, 88, 62, 102, 62], [88, 36, 88, 12]] }]
    }
  };
})();
