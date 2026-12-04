/* ==========================================================================
   Nitaq — main script
   Language switching (en default, ar second), night mode (light
   default, dark second), mobile menu, reveal-on-scroll, stat counters,
   ecosystem diagram and the demo-request form.
   Nothing here is product data: all copy comes from assets/js/i18n.js.
   The language choice persists in localStorage ("nitaq-lang") and the
   mode choice in localStorage ("nitaq-mode"); both are applied before
   first paint via the inline script in the pages, so the page never
   flashes the wrong language or mode on reload.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var LANG_KEY = "nitaq-lang";
  var SUPPORTED_LANGS = ["ar", "en"];
  var MODE_KEY = "nitaq-mode";
  var SUPPORTED_MODES = ["light", "dark"];

  /* --- Helpers ----------------------------------------------------------- */
  function stored(key, fallback) {
    try {
      var value = window.localStorage.getItem(key);
      return value || fallback;
    } catch (e) {
      return fallback; /* private mode / storage blocked: just use defaults */
    }
  }
  function store(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }
  function t(lang, key) {
    return (I18N[lang] && I18N[lang][key]) || I18N.ar[key] || key;
  }

  /* --- Language ---------------------------------------------------------- */
  /* ?lang= wins over the saved choice, so a link can force a language.
     An invalid value falls back to the default (English). */
  function urlLang() {
    try {
      var value = new URLSearchParams(window.location.search).get("lang");
      return SUPPORTED_LANGS.indexOf(value) === -1 ? null : value;
    } catch (e) {
      return null; /* URL API unavailable: ignore the parameter */
    }
  }

  /* --- Night mode --------------------------------------------------------
     Light is the default for every first-time visitor (the light
     Signal Blue look is the brand default); a saved choice wins, and
     ?mode= wins over the saved choice, mirroring ?lang=. The mode is
     a light/dark choice only — it never brings back brand themes. */
  function urlMode() {
    try {
      var value = new URLSearchParams(window.location.search).get("mode");
      return SUPPORTED_MODES.indexOf(value) === -1 ? null : value;
    } catch (e) {
      return null;
    }
  }
  /* Keeps every mode toggle on the page in sync (header + mobile menu):
     pressed state and accessible label (which always names the action
     the button will do). The mobile menu's visible text is a plain
     data-i18n string, so applyLanguage handles it. */
  function syncModeToggles() {
    var dark = root.getAttribute("data-mode") === "dark";
    var lang = root.lang;
    document.querySelectorAll("[data-mode-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute(
        "aria-label",
        t(lang, dark ? "nav.mode.toLight" : "nav.mode.toDark")
      );
    });
  }
  function applyMode(mode) {
    if (SUPPORTED_MODES.indexOf(mode) === -1) mode = "light";
    root.setAttribute("data-mode", mode);
    store(MODE_KEY, mode);
    syncModeToggles();
  }
  function applyLanguage(lang) {
    if (SUPPORTED_LANGS.indexOf(lang) === -1) lang = "en";
    root.lang = lang;
    /* Arabic is RTL, English is LTR. Logical CSS properties and Tailwind's
       logical utilities mirror the layout automatically. */
    root.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = t(lang, el.getAttribute("data-i18n"));
      el.textContent = value;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", t(lang, el.getAttribute("data-i18n-aria")));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.setAttribute("placeholder", t(lang, el.getAttribute("data-i18n-placeholder")));
    });
    document.title = t(lang, root.getAttribute("data-title-key") || "meta.title");
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t(lang, root.getAttribute("data-description-key") || "meta.description"));
    /* The toggle always shows the *other* language, as in the demo. */
    var toggle = document.getElementById("lang-toggle");
    if (toggle) {
      toggle.setAttribute("aria-label", t(lang, "nav.lang.label"));
      var label = toggle.querySelector("[data-lang-label]");
      if (label) label.textContent = t(lang, "nav.lang.short");
    }
    store(LANG_KEY, lang);
    /* The mode toggle's accessible label is language-dependent, so
       re-sync it after a language change. */
    syncModeToggles();
  }

  /* --- Mobile menu ------------------------------------------------------- */
  var menuBtn = document.getElementById("menu-toggle");
  var mobileMenu = document.getElementById("mobile-menu");
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("hidden") === false;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute(
        "aria-label",
        t(root.lang, open ? "nav.menu.close" : "nav.menu")
      );
    });
    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileMenu.classList.add("hidden");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* --- Wire the language switcher ---------------------------------------- */
  var langToggle = document.getElementById("lang-toggle");
  if (langToggle) {
    langToggle.addEventListener("click", function () {
      applyLanguage(root.lang === "ar" ? "en" : "ar");
    });
  }

  /* --- Wire the night-mode toggles --------------------------------------- */
  document.querySelectorAll("[data-mode-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyMode(root.getAttribute("data-mode") === "dark" ? "light" : "dark");
    });
  });

  /* --- Reveal on scroll --------------------------------------------------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* --- Ecosystem diagram (plays when scrolled into view, replays) --------
     The diagram's transitions are driven by the .is-playing class on
     .eco-diagram: hub draws, spokes draw out one by one, nodes pop in
     as their spoke arrives, then the web fades in (see the .eco-
     rules in main.css). Removing the class resets everything to its
     hidden base state, so scrolling away and back replays the whole
     sequence. Reduced motion needs no JS: the CSS media query shows
     the final diagram at once. */
  var eco = document.querySelector(".eco-diagram");
  if (eco) {
    if ("IntersectionObserver" in window) {
      var ecoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          eco.classList.toggle("is-playing", entry.isIntersecting);
        });
      }, { threshold: 0.35 });
      ecoObserver.observe(eco);
    } else {
      eco.classList.add("is-playing");
    }
  }

  /* --- Stat counters (animate once, only when visible) ------------------- */
  var prefersReducedMotion = "matchMedia" in window &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function formatCount(el, value) {
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    return value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }) + suffix;
  }
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    /* Reduced motion: show the final figure at once, no count-up. */
    if (prefersReducedMotion) {
      el.textContent = formatCount(el, target);
      return;
    }
    var start = null;
    var duration = 1200;
    function step(timestamp) {
      if (!start) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatCount(el, target * eased);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  }

  /* --- Demo-request form --------------------------------------------------
     Front-end validation only. There is no backend yet: on success the
     form is replaced with a confirmation and the payload is logged to
     the console for wiring to the real endpoint (see README.md). */
  var form = document.getElementById("demo-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var lang = root.lang;
      var valid = true;
      form.querySelectorAll("[required]").forEach(function (field) {
        var error = form.querySelector('[data-error-for="' + field.id + '"]');
        var message = "";
        if (!field.value.trim()) {
          message = t(lang, "demo.error.required");
        } else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())) {
          message = t(lang, "demo.error.email");
        }
        field.setAttribute("aria-invalid", message ? "true" : "false");
        if (error) error.textContent = message;
        if (message) valid = false;
      });
      if (!valid) {
        var firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      var payload = {};
      new FormData(form).forEach(function (value, key) { payload[key] = value; });
      /* TODO: POST payload to the real demo-request endpoint. */
      if (window.console) console.info("[nitaq] demo request (not yet sent to a server):", payload);
      var success = document.getElementById("demo-success");
      form.classList.add("hidden");
      if (success) {
        success.classList.remove("hidden");
        success.setAttribute("tabindex", "-1");
        success.focus();
      }
    });
  }

  /* --- Apply the language (?lang=, then the saved choice, then English) - */
  applyLanguage(urlLang() || stored(LANG_KEY, "en"));

  /* --- Apply the mode (?mode=, then the saved choice, then light) ------- */
  applyMode(urlMode() || stored(MODE_KEY, "light"));
})();
