/* Light / dark theme toggle for Donation Receipt Generator.
   Persists choice in localStorage ("drg-community-theme") and defaults to light. */
(function () {
  "use strict";
  var STORAGE_KEY = "drg-community-theme";
  var DARK_COLOR = "#262820";
  var LIGHT_COLOR = "#fcf8f0";

  function getTheme() {
    var attr = document.documentElement.getAttribute("data-theme");
    return attr === "light" ? "light" : "dark";
  }

  function applyTheme(theme, persist) {
    var next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", next === "light" ? LIGHT_COLOR : DARK_COLOR);
    }

    var metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
      metaScheme.setAttribute("content", next === "light" ? "light dark" : "dark light");
    }

    var btn = document.getElementById("theme-toggle");
    if (btn) {
      var isLight = next === "light";
      btn.setAttribute("aria-pressed", String(isLight));
      btn.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
      var label = btn.querySelector(".theme-toggle-label");
      if (label) {
        label.textContent = isLight ? "Dark" : "Light";
      }
    }

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        /* Ignore storage restrictions in private browsing. */
      }
    }
  }

  function init() {
    applyTheme(getTheme(), false);
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        applyTheme(getTheme() === "light" ? "dark" : "light", true);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
