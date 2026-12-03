/* ==========================================================================
   Nitaq — main script
   Language switching (en default, ar second), theme switching
   (orbit default, palm, atlas), mobile menu, reveal-on-scroll,
   stat counters and the demo-request form.
   Nothing here is product data: all copy comes from assets/js/i18n.js.
   Choices persist in localStorage ("nitaq-lang", "nitaq-theme") and are
   applied before first paint via the inline script in index.html, so the
   page never flashes the wrong language or theme on reload.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var LANG_KEY = "nitaq-lang";
  var THEME_KEY = "nitaq-theme";
  var SUPPORTED_LANGS = ["ar", "en"];
  var SUPPORTED_THEMES = ["orbit", "palm", "atlas"];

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
  }

  /* --- Theme ------------------------------------------------------------- */
  function applyTheme(theme) {
    if (SUPPORTED_THEMES.indexOf(theme) === -1) theme = "orbit";
    root.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
      var active = btn.getAttribute("data-theme-btn") === theme;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    store(THEME_KEY, theme);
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

  /* --- Wire the switchers ------------------------------------------------- */
  var langToggle = document.getElementById("lang-toggle");
  if (langToggle) {
    langToggle.addEventListener("click", function () {
      applyLanguage(root.lang === "ar" ? "en" : "ar");
    });
  }
  document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyTheme(btn.getAttribute("data-theme-btn"));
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

  /* --- Stat counters (animate once, only when visible) ------------------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;
    var start = null;
    var duration = 1200;
    function step(timestamp) {
      if (!start) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = target * eased;
      el.textContent =
        value.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        }) + suffix;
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

  /* --- Apply the language (?lang=, then the saved choice, then English)
     and theme ------------------------------------------------------------ */
  applyLanguage(urlLang() || stored(LANG_KEY, "en"));
  applyTheme(stored(THEME_KEY, "orbit"));
})();
