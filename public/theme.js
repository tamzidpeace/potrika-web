// Pre-paint theme applier — external file, not inline (spec §14). Runs before
// first paint so there is no flash of the wrong theme. Keep in sync with
// src/lib/theme.ts (a test pins the equivalence).
(function () {
  try {
    var KEY = "potrika-theme";
    var mode = localStorage.getItem(KEY) || "system";
    var root = document.documentElement;
    if (mode === "dark") root.setAttribute("data-theme", "dark");
    else if (mode === "light") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
  } catch (e) {
    /* no storage — system default */
  }
})();
