/* ==========================================================================
   Nitaq landing — courier pre-registration form (/form)
   Validates like the demo form (same error pattern), then inserts the
   application into Supabase. No account is needed to apply: the table's
   row-level security lets anyone INSERT, and nobody anonymous can read.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;

  function t(key) {
    return (I18N[root.lang] && I18N[root.lang][key]) || I18N.ar[key] || key;
  }

  var form = document.getElementById("courier-form");
  if (!form) return;

  var submitBtn = form.querySelector('[type="submit"]');
  var sendError = document.getElementById("courier-send-error");

  function setError(field, message) {
    var error = form.querySelector('[data-error-for="' + field.id + '"]');
    field.setAttribute("aria-invalid", message ? "true" : "false");
    if (error) error.textContent = message || "";
    return !message;
  }

  function checkedValues(name) {
    var values = [];
    form.querySelectorAll('input[name="' + name + '"]:checked').forEach(function (box) {
      values.push(box.value);
    });
    return values;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var lang = root.lang;
    var valid = true;

    var name = form.querySelector("#courier-name");
    var phone = form.querySelector("#courier-phone");
    var city = form.querySelector("#courier-city");
    var vehicle = form.querySelector("#courier-vehicle");
    var licenceFirst = form.querySelector("#courier-licence-private");
    var experience = form.querySelector("#courier-experience");
    var workFirst = form.querySelector("#courier-work-sponsorship");

    valid = setError(name, name.value.trim() ? "" : t("courier.error.required")) && valid;
    var digits = phone.value.replace(/[\s-]/g, "");
    var phoneMessage = "";
    if (!digits) {
      phoneMessage = t("courier.error.required");
    } else if (!/^05\d{8}$/.test(digits)) {
      phoneMessage = t("courier.error.phone");
    }
    valid = setError(phone, phoneMessage) && valid;
    valid = setError(city, city.value ? "" : t("courier.error.required")) && valid;
    valid = setError(vehicle, vehicle.value ? "" : t("courier.error.required")) && valid;
    valid =
      setError(
        licenceFirst,
        form.querySelector('input[name="licences"]:checked')
          ? ""
          : t("courier.error.licences")
      ) && valid;
    valid = setError(experience, experience.value ? "" : t("courier.error.required")) && valid;
    valid =
      setError(
        workFirst,
        form.querySelector('input[name="work_type"]:checked')
          ? ""
          : t("courier.error.required")
      ) && valid;

    if (!valid) {
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    /* The public form uses the session-free client: a staff session
       stored in this browser (Mahmoud's, from /login) must not turn
       this public insert into an authenticated one, which has no
       INSERT policy and fails with 403. */
    var db = window.NitaqDb && window.NitaqDb.publicClient
      ? window.NitaqDb.publicClient()
      : window.NitaqDb && window.NitaqDb.client();
    if (!window.NitaqDb || !window.NitaqDb.configured() || !db) {
      if (sendError) {
        sendError.textContent = t("courier.error.send");
        sendError.classList.remove("hidden");
      }
      return;
    }

    var licences = checkedValues("licences");
    var platforms = checkedValues("platforms").filter(function (v) { return v !== "none"; });
    var experienceValue = experience.value;
    var workType = form.querySelector('input[name="work_type"]:checked');
    var notes = form.querySelector("#courier-notes").value.trim();

    submitBtn.disabled = true;
    submitBtn.textContent = t("courier.submitting");

    // returning: "minimal" is REQUIRED, not an optimisation. The table's
    // row-level security lets anyone INSERT but nobody anonymous SELECT,
    // and the default (return the inserted row) makes the database read
    // the row back — which RLS blocks, failing the whole insert with
    // "new row violates row-level security policy". With "minimal" the
    // insert alone runs and succeeds; the form never needs the row back.
    db.from(window.NitaqDb.table)
      .insert(
        {
          full_name: name.value.trim(),
          phone: digits,
          city: city.value,
          vehicle_type: vehicle.value,
          has_licence: licences.length > 0,
          licences: licences.join(","),
          platforms: platforms.join(","),
          experience: experienceValue,
          work_type: workType ? workType.value : "",
          notes: notes
        },
        { returning: "minimal" }
      )
      .then(function (result) {
        submitBtn.disabled = false;
        submitBtn.textContent = t("courier.submit");
        if (result.error) {
          if (sendError) {
            sendError.textContent = t("courier.error.send");
            sendError.classList.remove("hidden");
          }
          return;
        }
        var success = document.getElementById("courier-success");
        form.classList.add("hidden");
        if (success) {
          success.classList.remove("hidden");
          success.setAttribute("tabindex", "-1");
          success.focus();
        }
      });
  });
})();
