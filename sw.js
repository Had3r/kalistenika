// Offline cache: network first, cache as fallback.
const CACHE = "kalistenika-v82";
// The programme files and their assets come from the registry, so a new programme needs no change here.
importScripts("plans.js");
const REG = self.KALISTENIKA_REGISTRY || [];
const FILES = ["./", "index.html", "plans.js", "custom.js", "ext.js", "ext-ui.js", "ext.css", "film3d.js", "miesnie.js", "app.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "font/archivo-latin.woff2", "font/archivo-latin-ext.woff2",
  // the rendered exercise films (film3d.js) are small and kept whole, so they play without a network
  "wideo/3d/pompki-light.mp4", "wideo/3d/pompki-light.jpg", "wideo/3d/pompki-dark.mp4", "wideo/3d/pompki-dark.jpg",
  "wideo/3d/plank-light.mp4", "wideo/3d/plank-light.jpg", "wideo/3d/plank-dark.mp4", "wideo/3d/plank-dark.jpg",
  "wideo/3d/pike-light.mp4", "wideo/3d/pike-light.jpg", "wideo/3d/pike-dark.mp4", "wideo/3d/pike-dark.jpg",
  "wideo/3d/deadbug-light.mp4", "wideo/3d/deadbug-light.jpg", "wideo/3d/deadbug-dark.mp4", "wideo/3d/deadbug-dark.jpg",
  // the films of the other levels of the same exercises
  "wideo/3d/pompki-t30-10-08-05-light.mp4", "wideo/3d/pompki-t30-10-08-05-light.jpg", "wideo/3d/pompki-t30-10-08-05-light-s.jpg", "wideo/3d/pompki-t30-10-08-05-dark.mp4", "wideo/3d/pompki-t30-10-08-05-dark.jpg", "wideo/3d/pompki-t30-10-08-05-dark-s.jpg",
  "wideo/3d/pompki_kolana-light.mp4", "wideo/3d/pompki_kolana-light.jpg", "wideo/3d/pompki_kolana-light-s.jpg", "wideo/3d/pompki_kolana-dark.mp4", "wideo/3d/pompki_kolana-dark.jpg", "wideo/3d/pompki_kolana-dark-s.jpg",
  "wideo/3d/deadbug_prosta-light.mp4", "wideo/3d/deadbug_prosta-light.jpg", "wideo/3d/deadbug_prosta-light-s.jpg", "wideo/3d/deadbug_prosta-dark.mp4", "wideo/3d/deadbug_prosta-dark.jpg", "wideo/3d/deadbug_prosta-dark-s.jpg",
  "wideo/3d/plank_kolana-light.mp4", "wideo/3d/plank_kolana-light.jpg", "wideo/3d/plank_kolana-light-s.jpg", "wideo/3d/plank_kolana-dark.mp4", "wideo/3d/plank_kolana-dark.jpg", "wideo/3d/plank_kolana-dark-s.jpg",
  "wideo/3d/plank_noga-light.mp4", "wideo/3d/plank_noga-light.jpg", "wideo/3d/plank_noga-light-s.jpg", "wideo/3d/plank_noga-dark.mp4", "wideo/3d/plank_noga-dark.jpg", "wideo/3d/plank_noga-dark-s.jpg",
  "wideo/3d/pike-t30-04-10-05-light.mp4", "wideo/3d/pike-t30-04-10-05-light.jpg", "wideo/3d/pike-t30-04-10-05-light-s.jpg", "wideo/3d/pike-t30-04-10-05-dark.mp4", "wideo/3d/pike-t30-04-10-05-dark.jpg", "wideo/3d/pike-t30-04-10-05-dark-s.jpg",
  "wideo/3d/klep-light.mp4", "wideo/3d/klep-light.jpg", "wideo/3d/klep-light-s.jpg", "wideo/3d/klep-dark.mp4", "wideo/3d/klep-dark.jpg", "wideo/3d/klep-dark-s.jpg",
  "wideo/3d/pompki-light-s.jpg", "wideo/3d/pompki-dark-s.jpg", "wideo/3d/plank-light-s.jpg", "wideo/3d/plank-dark-s.jpg",
  "wideo/3d/pike-light-s.jpg", "wideo/3d/pike-dark-s.jpg", "wideo/3d/deadbug-light-s.jpg", "wideo/3d/deadbug-dark-s.jpg",
  "wideo/3d/triceps-light.mp4", "wideo/3d/triceps-light.jpg", "wideo/3d/triceps-light-s.jpg", "wideo/3d/triceps-dark.mp4", "wideo/3d/triceps-dark.jpg", "wideo/3d/triceps-dark-s.jpg",
  "wideo/3d/triceps_kolana-light.mp4", "wideo/3d/triceps_kolana-light.jpg", "wideo/3d/triceps_kolana-light-s.jpg", "wideo/3d/triceps_kolana-dark.mp4", "wideo/3d/triceps_kolana-dark.jpg", "wideo/3d/triceps_kolana-dark-s.jpg",
  "wideo/3d/brzuszki-light.mp4", "wideo/3d/brzuszki-light.jpg", "wideo/3d/brzuszki-light-s.jpg", "wideo/3d/brzuszki-dark.mp4", "wideo/3d/brzuszki-dark.jpg", "wideo/3d/brzuszki-dark-s.jpg",
  "wideo/3d/brzuszki_dlugie-light.mp4", "wideo/3d/brzuszki_dlugie-light.jpg", "wideo/3d/brzuszki_dlugie-light-s.jpg", "wideo/3d/brzuszki_dlugie-dark.mp4", "wideo/3d/brzuszki_dlugie-dark.jpg", "wideo/3d/brzuszki_dlugie-dark-s.jpg",
  "wideo/3d/rowerek-light.mp4", "wideo/3d/rowerek-light.jpg", "wideo/3d/rowerek-light-s.jpg", "wideo/3d/rowerek-dark.mp4", "wideo/3d/rowerek-dark.jpg", "wideo/3d/rowerek-dark-s.jpg",
  "wideo/3d/rowerek-t15-20-15-20-light.mp4", "wideo/3d/rowerek-t15-20-15-20-light.jpg", "wideo/3d/rowerek-t15-20-15-20-light-s.jpg", "wideo/3d/rowerek-t15-20-15-20-dark.mp4", "wideo/3d/rowerek-t15-20-15-20-dark.jpg", "wideo/3d/rowerek-t15-20-15-20-dark-s.jpg",
  "wideo/3d/rowerek_lekki-light.mp4", "wideo/3d/rowerek_lekki-light.jpg", "wideo/3d/rowerek_lekki-light-s.jpg", "wideo/3d/rowerek_lekki-dark.mp4", "wideo/3d/rowerek_lekki-dark.jpg", "wideo/3d/rowerek_lekki-dark-s.jpg",
  "wideo/3d/boczna_kolana-light.mp4", "wideo/3d/boczna_kolana-light.jpg", "wideo/3d/boczna_kolana-light-s.jpg", "wideo/3d/boczna_kolana-dark.mp4", "wideo/3d/boczna_kolana-dark.jpg", "wideo/3d/boczna_kolana-dark-s.jpg",
  "wideo/3d/boczna_noga-light.mp4", "wideo/3d/boczna_noga-light.jpg", "wideo/3d/boczna_noga-light-s.jpg", "wideo/3d/boczna_noga-dark.mp4", "wideo/3d/boczna_noga-dark.jpg", "wideo/3d/boczna_noga-dark-s.jpg",
  "wideo/3d/yw-light.mp4", "wideo/3d/yw-light.jpg", "wideo/3d/yw-light-s.jpg", "wideo/3d/yw-dark.mp4", "wideo/3d/yw-dark.jpg", "wideo/3d/yw-dark-s.jpg",
  "wideo/3d/yw-t11-40-11-04-light.mp4", "wideo/3d/yw-t11-40-11-04-light.jpg", "wideo/3d/yw-t11-40-11-04-light-s.jpg", "wideo/3d/yw-t11-40-11-04-dark.mp4", "wideo/3d/yw-t11-40-11-04-dark.jpg", "wideo/3d/yw-t11-40-11-04-dark-s.jpg",
  "wideo/3d/bridge2-light.mp4", "wideo/3d/bridge2-light.jpg", "wideo/3d/bridge2-light-s.jpg", "wideo/3d/bridge2-dark.mp4", "wideo/3d/bridge2-dark.jpg", "wideo/3d/bridge2-dark-s.jpg",
  "wideo/3d/bridge-light.mp4", "wideo/3d/bridge-light.jpg", "wideo/3d/bridge-light-s.jpg", "wideo/3d/bridge-dark.mp4", "wideo/3d/bridge-dark.jpg", "wideo/3d/bridge-dark-s.jpg",
  "wideo/3d/bridge-t11-30-11-04-light.mp4", "wideo/3d/bridge-t11-30-11-04-light.jpg", "wideo/3d/bridge-t11-30-11-04-light-s.jpg", "wideo/3d/bridge-t11-30-11-04-dark.mp4", "wideo/3d/bridge-t11-30-11-04-dark.jpg", "wideo/3d/bridge-t11-30-11-04-dark-s.jpg",
  "wideo/3d/bridge_hantla-light.mp4", "wideo/3d/bridge_hantla-light.jpg", "wideo/3d/bridge_hantla-light-s.jpg", "wideo/3d/bridge_hantla-dark.mp4", "wideo/3d/bridge_hantla-dark.jpg", "wideo/3d/bridge_hantla-dark-s.jpg",
  "wideo/3d/przysiady-light.mp4", "wideo/3d/przysiady-light.jpg", "wideo/3d/przysiady-light-s.jpg", "wideo/3d/przysiady-dark.mp4", "wideo/3d/przysiady-dark.jpg", "wideo/3d/przysiady-dark-s.jpg",
  "wideo/3d/przysiady-t30-20-11-05-light.mp4", "wideo/3d/przysiady-t30-20-11-05-light.jpg", "wideo/3d/przysiady-t30-20-11-05-light-s.jpg", "wideo/3d/przysiady-t30-20-11-05-dark.mp4", "wideo/3d/przysiady-t30-20-11-05-dark.jpg", "wideo/3d/przysiady-t30-20-11-05-dark-s.jpg",
  "wideo/3d/polprzysiad-light.mp4", "wideo/3d/polprzysiad-light.jpg", "wideo/3d/polprzysiad-light-s.jpg", "wideo/3d/polprzysiad-dark.mp4", "wideo/3d/polprzysiad-dark.jpg", "wideo/3d/polprzysiad-dark-s.jpg",
  "wideo/3d/kolana-light.mp4", "wideo/3d/kolana-light.jpg", "wideo/3d/kolana-light-s.jpg", "wideo/3d/kolana-dark.mp4", "wideo/3d/kolana-dark.jpg", "wideo/3d/kolana-dark-s.jpg",
  "wideo/3d/kolana_zgiete-light.mp4", "wideo/3d/kolana_zgiete-light.jpg", "wideo/3d/kolana_zgiete-light-s.jpg", "wideo/3d/kolana_zgiete-dark.mp4", "wideo/3d/kolana_zgiete-dark.jpg", "wideo/3d/kolana_zgiete-dark-s.jpg",
  "wideo/3d/kolana_biodra-light.mp4", "wideo/3d/kolana_biodra-light.jpg", "wideo/3d/kolana_biodra-light-s.jpg", "wideo/3d/kolana_biodra-dark.mp4", "wideo/3d/kolana_biodra-dark.jpg", "wideo/3d/kolana_biodra-dark-s.jpg",
  "wideo/3d/kostki-light.mp4", "wideo/3d/kostki-light.jpg", "wideo/3d/kostki-light-s.jpg", "wideo/3d/kostki-dark.mp4", "wideo/3d/kostki-dark.jpg", "wideo/3d/kostki-dark-s.jpg",
  "wideo/3d/kostki_gora-light.mp4", "wideo/3d/kostki_gora-light.jpg", "wideo/3d/kostki_gora-light-s.jpg", "wideo/3d/kostki_gora-dark.mp4", "wideo/3d/kostki_gora-dark.jpg", "wideo/3d/kostki_gora-dark-s.jpg",
  "wideo/3d/lydki-light.mp4", "wideo/3d/lydki-light.jpg", "wideo/3d/lydki-light-s.jpg", "wideo/3d/lydki-dark.mp4", "wideo/3d/lydki-dark.jpg", "wideo/3d/lydki-dark-s.jpg",
  "wideo/3d/lydki_hantla-light.mp4", "wideo/3d/lydki_hantla-light.jpg", "wideo/3d/lydki_hantla-light-s.jpg", "wideo/3d/lydki_hantla-dark.mp4", "wideo/3d/lydki_hantla-dark.jpg", "wideo/3d/lydki_hantla-dark-s.jpg",
  "wideo/3d/lydki_jedna-light.mp4", "wideo/3d/lydki_jedna-light.jpg", "wideo/3d/lydki_jedna-light-s.jpg", "wideo/3d/lydki_jedna-dark.mp4", "wideo/3d/lydki_jedna-dark.jpg", "wideo/3d/lydki_jedna-dark-s.jpg",
  "wideo/3d/wykroki-light.mp4", "wideo/3d/wykroki-light.jpg", "wideo/3d/wykroki-light-s.jpg", "wideo/3d/wykroki-dark.mp4", "wideo/3d/wykroki-dark.jpg", "wideo/3d/wykroki-dark-s.jpg",
  "wideo/3d/wykroki-t12-20-12-04-light.mp4", "wideo/3d/wykroki-t12-20-12-04-light.jpg", "wideo/3d/wykroki-t12-20-12-04-light-s.jpg", "wideo/3d/wykroki-t12-20-12-04-dark.mp4", "wideo/3d/wykroki-t12-20-12-04-dark.jpg", "wideo/3d/wykroki-t12-20-12-04-dark-s.jpg",
  "wideo/3d/wykroki_hantle-light.mp4", "wideo/3d/wykroki_hantle-light.jpg", "wideo/3d/wykroki_hantle-light-s.jpg", "wideo/3d/wykroki_hantle-dark.mp4", "wideo/3d/wykroki_hantle-dark.jpg", "wideo/3d/wykroki_hantle-dark-s.jpg",
  "wideo/3d/bulgarski-light.mp4", "wideo/3d/bulgarski-light.jpg", "wideo/3d/bulgarski-light-s.jpg", "wideo/3d/bulgarski-dark.mp4", "wideo/3d/bulgarski-dark.jpg", "wideo/3d/bulgarski-dark-s.jpg",
  "wideo/3d/bulgarski_hantle-light.mp4", "wideo/3d/bulgarski_hantle-light.jpg", "wideo/3d/bulgarski_hantle-light-s.jpg", "wideo/3d/bulgarski_hantle-dark.mp4", "wideo/3d/bulgarski_hantle-dark.jpg", "wideo/3d/bulgarski_hantle-dark-s.jpg",
  "wideo/3d/bulgarski_hantle-t40-20-12-05-light.mp4", "wideo/3d/bulgarski_hantle-t40-20-12-05-light.jpg", "wideo/3d/bulgarski_hantle-t40-20-12-05-light-s.jpg", "wideo/3d/bulgarski_hantle-t40-20-12-05-dark.mp4", "wideo/3d/bulgarski_hantle-t40-20-12-05-dark.jpg", "wideo/3d/bulgarski_hantle-t40-20-12-05-dark-s.jpg",
  "wideo/3d/rdl-light.mp4", "wideo/3d/rdl-light.jpg", "wideo/3d/rdl-light-s.jpg", "wideo/3d/rdl-dark.mp4", "wideo/3d/rdl-dark.jpg", "wideo/3d/rdl-dark-s.jpg",
  "wideo/3d/rdl_hantla-light.mp4", "wideo/3d/rdl_hantla-light.jpg", "wideo/3d/rdl_hantla-light-s.jpg", "wideo/3d/rdl_hantla-dark.mp4", "wideo/3d/rdl_hantla-dark.jpg", "wideo/3d/rdl_hantla-dark-s.jpg",
  "wideo/3d/rdl_hantle-light.mp4", "wideo/3d/rdl_hantle-light.jpg", "wideo/3d/rdl_hantle-light-s.jpg", "wideo/3d/rdl_hantle-dark.mp4", "wideo/3d/rdl_hantle-dark.jpg", "wideo/3d/rdl_hantle-dark-s.jpg",
  "wideo/3d/przysiady_hantle-light.mp4", "wideo/3d/przysiady_hantle-light.jpg", "wideo/3d/przysiady_hantle-light-s.jpg", "wideo/3d/przysiady_hantle-dark.mp4", "wideo/3d/przysiady_hantle-dark.jpg", "wideo/3d/przysiady_hantle-dark-s.jpg",
  "wideo/3d/wyciskanie-light.mp4", "wideo/3d/wyciskanie-light.jpg", "wideo/3d/wyciskanie-light-s.jpg", "wideo/3d/wyciskanie-dark.mp4", "wideo/3d/wyciskanie-dark.jpg", "wideo/3d/wyciskanie-dark-s.jpg",
  "wideo/3d/biceps_hantle-light.mp4", "wideo/3d/biceps_hantle-light.jpg", "wideo/3d/biceps_hantle-light-s.jpg", "wideo/3d/biceps_hantle-dark.mp4", "wideo/3d/biceps_hantle-dark.jpg", "wideo/3d/biceps_hantle-dark-s.jpg",
  "wideo/3d/guma-light.mp4", "wideo/3d/guma-light.jpg", "wideo/3d/guma-light-s.jpg", "wideo/3d/guma-dark.mp4", "wideo/3d/guma-dark.jpg", "wideo/3d/guma-dark-s.jpg",
  "wideo/3d/guma-t11-20-11-04-light.mp4", "wideo/3d/guma-t11-20-11-04-light.jpg", "wideo/3d/guma-t11-20-11-04-light-s.jpg", "wideo/3d/guma-t11-20-11-04-dark.mp4", "wideo/3d/guma-t11-20-11-04-dark.jpg", "wideo/3d/guma-t11-20-11-04-dark-s.jpg",
  "wideo/3d/sciaganie-light.mp4", "wideo/3d/sciaganie-light.jpg", "wideo/3d/sciaganie-light-s.jpg", "wideo/3d/sciaganie-dark.mp4", "wideo/3d/sciaganie-dark.jpg", "wideo/3d/sciaganie-dark-s.jpg",
  "wideo/3d/sciaganie-t11-20-11-04-light.mp4", "wideo/3d/sciaganie-t11-20-11-04-light.jpg", "wideo/3d/sciaganie-t11-20-11-04-light-s.jpg", "wideo/3d/sciaganie-t11-20-11-04-dark.mp4", "wideo/3d/sciaganie-t11-20-11-04-dark.jpg", "wideo/3d/sciaganie-t11-20-11-04-dark-s.jpg",
  "wideo/3d/biceps-light.mp4", "wideo/3d/biceps-light.jpg", "wideo/3d/biceps-light-s.jpg", "wideo/3d/biceps-dark.mp4", "wideo/3d/biceps-dark.jpg", "wideo/3d/biceps-dark-s.jpg",
  "wideo/3d/przysiady_guma-light.mp4", "wideo/3d/przysiady_guma-light.jpg", "wideo/3d/przysiady_guma-light-s.jpg", "wideo/3d/przysiady_guma-dark.mp4", "wideo/3d/przysiady_guma-dark.jpg", "wideo/3d/przysiady_guma-dark-s.jpg",
  "wideo/3d/wioslo-light.mp4", "wideo/3d/wioslo-light.jpg", "wideo/3d/wioslo-light-s.jpg", "wideo/3d/wioslo-dark.mp4", "wideo/3d/wioslo-dark.jpg", "wideo/3d/wioslo-dark-s.jpg",
  "wideo/3d/wioslo-t11-20-11-04-light.mp4", "wideo/3d/wioslo-t11-20-11-04-light.jpg", "wideo/3d/wioslo-t11-20-11-04-light-s.jpg", "wideo/3d/wioslo-t11-20-11-04-dark.mp4", "wideo/3d/wioslo-t11-20-11-04-dark.jpg", "wideo/3d/wioslo-t11-20-11-04-dark-s.jpg",
  "wideo/3d/wioslo2-light.mp4", "wideo/3d/wioslo2-light.jpg", "wideo/3d/wioslo2-light-s.jpg", "wideo/3d/wioslo2-dark.mp4", "wideo/3d/wioslo2-dark.jpg", "wideo/3d/wioslo2-dark-s.jpg",
  "wideo/3d/wioslo2-t11-20-11-04-light.mp4", "wideo/3d/wioslo2-t11-20-11-04-light.jpg", "wideo/3d/wioslo2-t11-20-11-04-light-s.jpg", "wideo/3d/wioslo2-t11-20-11-04-dark.mp4", "wideo/3d/wioslo2-t11-20-11-04-dark.jpg", "wideo/3d/wioslo2-t11-20-11-04-dark-s.jpg",
  "wideo/3d/wioslo_hantla-light.mp4", "wideo/3d/wioslo_hantla-light.jpg", "wideo/3d/wioslo_hantla-light-s.jpg", "wideo/3d/wioslo_hantla-dark.mp4", "wideo/3d/wioslo_hantla-dark.jpg", "wideo/3d/wioslo_hantla-dark-s.jpg",
  "wideo/3d/pompki_guma-light.mp4", "wideo/3d/pompki_guma-light.jpg", "wideo/3d/pompki_guma-light-s.jpg", "wideo/3d/pompki_guma-dark.mp4", "wideo/3d/pompki_guma-dark.jpg", "wideo/3d/pompki_guma-dark-s.jpg",
  "wideo/3d/boczna-light.mp4", "wideo/3d/boczna-light.jpg", "wideo/3d/boczna-light-s.jpg", "wideo/3d/boczna-dark.mp4", "wideo/3d/boczna-dark.jpg", "wideo/3d/boczna-dark-s.jpg",
  "wideo/3d/superman-light.mp4", "wideo/3d/superman-light.jpg", "wideo/3d/superman-light-s.jpg", "wideo/3d/superman-dark.mp4", "wideo/3d/superman-dark.jpg", "wideo/3d/superman-dark-s.jpg",
  "wideo/3d/birddog-light.mp4", "wideo/3d/birddog-light.jpg", "wideo/3d/birddog-light-s.jpg", "wideo/3d/birddog-dark.mp4", "wideo/3d/birddog-dark.jpg", "wideo/3d/birddog-dark-s.jpg",
  "wideo/3d/podciaganie-light.mp4", "wideo/3d/podciaganie-light.jpg", "wideo/3d/podciaganie-light-s.jpg", "wideo/3d/podciaganie-dark.mp4", "wideo/3d/podciaganie-dark.jpg", "wideo/3d/podciaganie-dark-s.jpg",
  "wideo/3d/k_9090_rece-light.mp4", "wideo/3d/k_9090_rece-light.jpg", "wideo/3d/k_9090_rece-light-s.jpg", "wideo/3d/k_9090_rece-dark.mp4", "wideo/3d/k_9090_rece-dark.jpg", "wideo/3d/k_9090_rece-dark-s.jpg",
  "wideo/3d/k_9090-light.mp4", "wideo/3d/k_9090-light.jpg", "wideo/3d/k_9090-light-s.jpg", "wideo/3d/k_9090-dark.mp4", "wideo/3d/k_9090-dark.jpg", "wideo/3d/k_9090-dark-s.jpg",
  "wideo/3d/k_komora-light.mp4", "wideo/3d/k_komora-light.jpg", "wideo/3d/k_komora-light-s.jpg", "wideo/3d/k_komora-dark.mp4", "wideo/3d/k_komora-dark.jpg", "wideo/3d/k_komora-dark-s.jpg",
  "wideo/3d/k_wykrok-light.mp4", "wideo/3d/k_wykrok-light.jpg", "wideo/3d/k_wykrok-light-s.jpg", "wideo/3d/k_wykrok-dark.mp4", "wideo/3d/k_wykrok-dark.jpg", "wideo/3d/k_wykrok-dark-s.jpg",
  "wideo/3d/k_wykrok-m-light.mp4", "wideo/3d/k_wykrok-m-light.jpg", "wideo/3d/k_wykrok-m-light-s.jpg", "wideo/3d/k_wykrok-m-dark.mp4", "wideo/3d/k_wykrok-m-dark.jpg", "wideo/3d/k_wykrok-m-dark-s.jpg",
  "wideo/3d/k_zaba-light.mp4", "wideo/3d/k_zaba-light.jpg", "wideo/3d/k_zaba-light-s.jpg", "wideo/3d/k_zaba-dark.mp4", "wideo/3d/k_zaba-dark.jpg", "wideo/3d/k_zaba-dark-s.jpg",
  "wideo/3d/s_zginacz-light.mp4", "wideo/3d/s_zginacz-light.jpg", "wideo/3d/s_zginacz-light-s.jpg", "wideo/3d/s_zginacz-dark.mp4", "wideo/3d/s_zginacz-dark.jpg", "wideo/3d/s_zginacz-dark-s.jpg",
  "wideo/3d/s_zginacz-m-light.mp4", "wideo/3d/s_zginacz-m-light.jpg", "wideo/3d/s_zginacz-m-light-s.jpg", "wideo/3d/s_zginacz-m-dark.mp4", "wideo/3d/s_zginacz-m-dark.jpg", "wideo/3d/s_zginacz-m-dark-s.jpg",
  "wideo/3d/k_rock-light.mp4", "wideo/3d/k_rock-light.jpg", "wideo/3d/k_rock-light-s.jpg", "wideo/3d/k_rock-dark.mp4", "wideo/3d/k_rock-dark.jpg", "wideo/3d/k_rock-dark-s.jpg",
  "wideo/3d/k_rock-m-light.mp4", "wideo/3d/k_rock-m-light.jpg", "wideo/3d/k_rock-m-light-s.jpg", "wideo/3d/k_rock-m-dark.mp4", "wideo/3d/k_rock-m-dark.jpg", "wideo/3d/k_rock-m-dark-s.jpg",
  "wideo/3d/k_kon-light.mp4", "wideo/3d/k_kon-light.jpg", "wideo/3d/k_kon-light-s.jpg", "wideo/3d/k_kon-dark.mp4", "wideo/3d/k_kon-dark.jpg", "wideo/3d/k_kon-dark-s.jpg",
  "wideo/3d/k_kozak-light.mp4", "wideo/3d/k_kozak-light.jpg", "wideo/3d/k_kozak-light-s.jpg", "wideo/3d/k_kozak-dark.mp4", "wideo/3d/k_kozak-dark.jpg", "wideo/3d/k_kozak-dark-s.jpg",
  "wideo/3d/k_opuszczanie_zgieta-light.mp4", "wideo/3d/k_opuszczanie_zgieta-light.jpg", "wideo/3d/k_opuszczanie_zgieta-light-s.jpg", "wideo/3d/k_opuszczanie_zgieta-dark.mp4", "wideo/3d/k_opuszczanie_zgieta-dark.jpg", "wideo/3d/k_opuszczanie_zgieta-dark-s.jpg",
  "wideo/3d/k_opuszczanie-light.mp4", "wideo/3d/k_opuszczanie-light.jpg", "wideo/3d/k_opuszczanie-light-s.jpg", "wideo/3d/k_opuszczanie-dark.mp4", "wideo/3d/k_opuszczanie-dark.jpg", "wideo/3d/k_opuszczanie-dark-s.jpg",
  "wideo/3d/r_robak-light.mp4", "wideo/3d/r_robak-light.jpg", "wideo/3d/r_robak-light-s.jpg", "wideo/3d/r_robak-dark.mp4", "wideo/3d/r_robak-dark.jpg", "wideo/3d/r_robak-dark-s.jpg"]
  .concat(REG.map((r) => r.file), ...REG.map((r) => r.assets || []));
self.addEventListener("install", (e) => {
  // "no-cache" asks the server about every file: without it the browser may hand over an old copy of a film that was replaced under the same name
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // a rendered exercise film is answered from the cache, whole or in the part the player asks for
  if (url.pathname.includes("/wideo/3d/") && url.pathname.endsWith(".mp4")) {
    e.respondWith(caches.match(url.pathname, { ignoreSearch: true }).then((hit) => {
      if (!hit) return fetch(e.request);
      const range = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get("range") || "");
      if (!range) return hit;
      return hit.arrayBuffer().then((buf) => {
        const from = Math.min(+range[1], buf.byteLength - 1), to = range[2] ? Math.min(+range[2], buf.byteLength - 1) : buf.byteLength - 1;
        return new Response(buf.slice(from, to + 1), { status: 206, statusText: "Partial Content", headers: { "Content-Type": "video/mp4", "Content-Range": "bytes " + from + "-" + to + "/" + buf.byteLength, "Content-Length": String(to - from + 1), "Accept-Ranges": "bytes" } });
      });
    }));
    return;
  }
  // films are streamed in parts, which the cache cannot store: they go straight to the network
  if (e.request.headers.has("range") || url.pathname.endsWith(".mp4")) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
