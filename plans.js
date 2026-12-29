/*
  The programme registry. One line per programme: the file that defines it and, optionally, the
  extra files it needs offline (photographs, sounds). The page loads the files in this order and
  the service worker caches them, so a new programme is one new file plus one line here.

  Rules: add new lines at the end, never rename a programme's id, and keep plan.js first because
  the other files reuse its drawing helpers. See "Adding a programme" in the README.
*/
(function (g) {
  g.KALISTENIKA_REGISTRY = [
    { file: "plan.js", assets: ["wideo/pompki-koniec.jpg"] },
    { file: "plan-po-porodzie.js", assets: ["wideo/porod-koniec.jpg", "dzwiek/miau.mp3"] },
    { file: "plan-rozciaganie.js", assets: ["wideo/rozciaganie-koniec.jpg"] }
  ];
})(typeof self !== "undefined" ? self : this);
