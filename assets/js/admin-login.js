/* ==========================================================================
   Nitaq landing — staff login (/login)
   Signs Mahmoud in with Supabase Auth and sends him to /submissions.
   The credentials live in Supabase Auth, not in this page: a static
   page's source is readable by anyone, so a password written here
   would be public. A failed sign-in always shows the same generic
   message, whatever went wrong.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;

  function t(key) {
    return (I18N[root.lang] && I18N[root.lang][key]) || I18N.ar[key] || key;
  }

  function goSubmissions() {
    window.location.href = "/submissions";
  }

  /* Already signed in? Skip the form. */
  var db0 = window.NitaqDb && window.NitaqDb.client();
  if (db0) {
    db0.auth.getSession().then(function (result) {
      if (result.data && result.data.session) goSubmissions();
    });
  }

  var form = document.getElementById("admin-login-form");
  if (!form) return;

  var submitBtn = form.querySelector('[type="submit"]');
  var loginError = document.getElementById("login-error");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var lang = root.lang;
    var email = form.querySelector("#login-email");
    var password = form.querySelector("#login-password");
    var valid = true;

    function setError(field, message) {
      var error = form.querySelector('[data-error-for="' + field.id + '"]');
      field.setAttribute("aria-invalid", message ? "true" : "false");
      if (error) error.textContent = message || "";
      return !message;
    }

    valid = setError(email, email.value.trim() ? "" : t("admin.error.required")) && valid;
    valid = setError(password, password.value ? "" : t("admin.error.required")) && valid;
    if (!valid) {
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    var db = window.NitaqDb && window.NitaqDb.client();
    if (!window.NitaqDb || !window.NitaqDb.configured() || !db) {
      if (loginError) {
        loginError.textContent = t("admin.error.send");
        loginError.classList.remove("hidden");
      }
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = t("admin.submitting");

    db.auth
      .signInWithPassword({
        email: email.value.trim(),
        password: password.value
      })
      .then(function (result) {
        submitBtn.disabled = false;
        submitBtn.textContent = t("admin.submit");
        if (result.error) {
          if (loginError) {
            loginError.textContent = t("admin.error.invalid");
            loginError.classList.remove("hidden");
          }
          password.value = "";
          password.focus();
          return;
        }
        goSubmissions();
      });
  });
})();
