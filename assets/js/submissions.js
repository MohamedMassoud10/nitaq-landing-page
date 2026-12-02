/* ==========================================================================
   Nitaq landing — submissions view (/submissions)
   Mahmoud's list of courier applications, newest first, with edit and
   delete. The page only renders for a signed-in session; anyone else is
   sent to /login. Row-level security means the signed-in account only
   ever sees (and changes) rows its own policies allow — anonymous
   visitors get nothing, and they cannot update or delete either.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;

  function t(key) {
    return (I18N[root.lang] && I18N[root.lang][key]) || I18N.ar[key] || key;
  }

  function label(key, fallback) {
    var value = t(key);
    return value === key ? fallback : value;
  }

  var list = document.getElementById("subs-list");
  var loading = document.getElementById("subs-loading");
  var empty = document.getElementById("subs-empty");
  var loadError = document.getElementById("subs-error");
  var countEl = document.getElementById("subs-count");
  var noticeEl = document.getElementById("subs-notice");
  if (!list) return;

  var db = window.NitaqDb && window.NitaqDb.client();
  if (!window.NitaqDb || !window.NitaqDb.configured() || !db) {
    fail();
    return;
  }

  var CITIES = ["riyadh", "jeddah", "makkah", "madinah", "dammam", "khorbar", "abha", "tabuk", "buraidah", "other"];
  var PLATFORMS = ["hungerstation", "jahez", "keeta", "ninja", "none"];
  var LICENCES = ["private", "light_transport", "motorcycle"];
  var WORK_TYPE_LABELS = { sponsorship_transfer: "sponsorship", freelance: "freelance" };
  var STATUSES = ["new", "contacted", "accepted", "rejected"];

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleString(root.lang === "ar" ? "ar-SA" : "en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return iso;
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function chip(text) {
    return el("span", "chip", text);
  }

  function notice(message) {
    if (!noticeEl) return;
    noticeEl.textContent = message;
    noticeEl.classList.remove("hidden");
  }

  function clearNotice() {
    if (noticeEl) noticeEl.classList.add("hidden");
  }

  function fieldRow(labelText, value) {
    var row = el("div");
    row.appendChild(el("dt", "text-sm font-bold text-muted", labelText));
    var dd = el("dd", "font-bold");
    if (typeof value === "string") {
      dd.textContent = value;
    } else {
      dd.appendChild(value);
    }
    row.appendChild(dd);
    return row;
  }

  /* --- View card -------------------------------------------------------- */
  function cardActions(row, card) {
    var actions = el("div", "mt-5 flex flex-wrap gap-2 border-t border-border pt-4");
    var editBtn = el("button", "btn btn-secondary !min-h-0 !py-2 !px-4 text-sm", t("subs.edit"));
    editBtn.type = "button";
    editBtn.addEventListener("click", function () {
      clearNotice();
      startEdit(row, card);
    });
    var deleteBtn = el("button", "btn btn-secondary !min-h-0 !py-2 !px-4 text-sm", t("subs.delete"));
    deleteBtn.type = "button";
    var cancelBtn = el("button", "btn btn-secondary !min-h-0 !py-2 !px-4 text-sm hidden", t("subs.cancel"));
    cancelBtn.type = "button";
    var armed = false;
    deleteBtn.addEventListener("click", function () {
      if (!armed) {
        armed = true;
        deleteBtn.textContent = t("subs.delete.confirm");
        editBtn.classList.add("hidden");
        cancelBtn.classList.remove("hidden");
        return;
      }
      deleteBtn.disabled = true;
      db.from(window.NitaqDb.table)
        .delete()
        .eq("id", row.id)
        .then(function (result) {
          if (result.error) {
            notice(t("subs.error.delete"));
            return;
          }
          notice(t("subs.deleted"));
          loadRows();
        });
    });
    cancelBtn.addEventListener("click", function () {
      armed = false;
      deleteBtn.textContent = t("subs.delete");
      editBtn.classList.remove("hidden");
      cancelBtn.classList.add("hidden");
    });
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    actions.appendChild(cancelBtn);
    return actions;
  }

  function render(rows) {
    list.innerHTML = "";
    if (countEl) countEl.textContent = String(rows.length);
    if (!rows.length) {
      if (empty) empty.classList.remove("hidden");
      return;
    }
    if (empty) empty.classList.add("hidden");
    rows.forEach(function (row) {
      var card = el("article", "card p-5 sm:p-6");

      var head = el("div", "mb-4 flex flex-wrap items-start justify-between gap-2");
      var name = el("h2", "text-xl font-extrabold", row.full_name);
      var meta = el("div", "flex flex-wrap items-center gap-2");
      meta.appendChild(chip(label("subs.status." + row.status, row.status)));
      var date = el("span", "num text-sm text-muted", fmtDate(row.created_at));
      meta.appendChild(date);
      head.appendChild(name);
      head.appendChild(meta);
      card.appendChild(head);

      var grid = el("dl", "grid grid-cols-1 gap-3 sm:grid-cols-2");
      var phoneLink = el("a", "num text-primary-strong underline", row.phone);
      phoneLink.href = "tel:" + row.phone;
      phoneLink.dir = "ltr";
      grid.appendChild(fieldRow(t("courier.phone"), phoneLink));
      grid.appendChild(fieldRow(t("courier.city"), label("courier.city." + row.city, row.city)));
      grid.appendChild(fieldRow(t("courier.vehicle"), label("courier.vehicle." + row.vehicle_type, row.vehicle_type)));

      var licences = (row.licences || "")
        .split(",")
        .filter(function (l) { return l; })
        .map(function (l) { return label("courier.licence." + l, l); });
      var licWrap = el("span", "flex flex-wrap gap-2");
      if (licences.length) {
        licences.forEach(function (l) { licWrap.appendChild(chip(l)); });
      } else {
        licWrap.textContent = "—";
      }
      grid.appendChild(fieldRow(t("courier.licence"), licWrap));

      var platforms = (row.platforms || "")
        .split(",")
        .filter(function (p) { return p; })
        .map(function (p) { return label("courier.platform." + p, p); });
      var platWrap = el("span", "flex flex-wrap gap-2");
      if (platforms.length) {
        platforms.forEach(function (p) { platWrap.appendChild(chip(p)); });
      } else {
        platWrap.textContent = label("courier.platform.none", "—");
      }
      grid.appendChild(fieldRow(t("courier.platforms"), platWrap));
      grid.appendChild(fieldRow(t("courier.experience"), label("courier.experience." + row.experience, row.experience || "—")));
      grid.appendChild(fieldRow(t("courier.workType"), row.work_type ? label("courier.workType." + (WORK_TYPE_LABELS[row.work_type] || row.work_type), row.work_type) : "—"));
      if (row.notes) {
        var notesRow = fieldRow(t("courier.notes"), row.notes);
        notesRow.className = "sm:col-span-2";
        grid.appendChild(notesRow);
      }
      card.appendChild(grid);
      card.appendChild(cardActions(row, card));
      list.appendChild(card);
    });
  }

  /* --- Edit form (inline, replaces the card) ---------------------------- */
  function textField(id, labelKey, value, type, placeholderKey) {
    var wrap = el("div", "field");
    var lab = el("label", null, t(labelKey));
    lab.htmlFor = id;
    wrap.appendChild(lab);
    var input = el("input");
    input.id = id;
    input.name = id;
    input.type = type || "text";
    input.value = value || "";
    input.required = true;
    if (type === "tel") {
      input.inputMode = "tel";
      input.dir = "ltr";
    }
    if (placeholderKey) input.setAttribute("placeholder", t(placeholderKey));
    wrap.appendChild(input);
    wrap.appendChild(el("p", "field__error"));
    wrap.lastChild.setAttribute("data-error-for", id);
    return wrap;
  }

  function selectField(id, labelKey, options, selectedValue, chooseKey) {
    var wrap = el("div", "field");
    var lab = el("label", null, t(labelKey));
    lab.htmlFor = id;
    wrap.appendChild(lab);
    var select = el("select");
    select.id = id;
    select.name = id;
    select.required = true;
    if (chooseKey) {
      var choose = el("option", null, t(chooseKey));
      choose.value = "";
      select.appendChild(choose);
    }
    options.forEach(function (opt) {
      var o = el("option", null, opt.label);
      o.value = opt.value;
      if (opt.value === selectedValue) o.selected = true;
      select.appendChild(o);
    });
    wrap.appendChild(select);
    var err = el("p", "field__error");
    err.setAttribute("data-error-for", id);
    wrap.appendChild(err);
    return wrap;
  }

  function startEdit(row, card) {
    card.innerHTML = "";
    var title = el("h2", "mb-4 text-xl font-extrabold", t("subs.edit.title"));
    card.appendChild(title);

    var form = el("form", "flex flex-col gap-5");
    form.noValidate = true;
    form.appendChild(textField("edit-name", "courier.name", row.full_name, "text", "courier.name.ph"));
    form.appendChild(textField("edit-phone", "courier.phone", row.phone, "tel", "courier.phone.ph"));
    form.appendChild(
      selectField(
        "edit-city",
        "courier.city",
        CITIES.map(function (c) { return { value: c, label: label("courier.city." + c, c) }; }),
        row.city,
        "courier.city.choose"
      )
    );
    form.appendChild(
      selectField(
        "edit-vehicle",
        "courier.vehicle",
        ["motorcycle", "car"].map(function (v) { return { value: v, label: label("courier.vehicle." + v, v) }; }),
        row.vehicle_type,
        "courier.vehicle.choose"
      )
    );

    var licenceWrap = el("fieldset", "field");
    licenceWrap.appendChild(el("legend", "font-bold", t("courier.licence")));
    var licenceHint = el("p", "mt-1 text-sm text-muted", t("courier.licence.hint"));
    licenceWrap.appendChild(licenceHint);
    var licenceRow = el("div", "mt-2 flex flex-wrap gap-x-5 gap-y-2");
    var currentLicences = (row.licences || "").split(",").filter(function (l) { return l; });
    LICENCES.forEach(function (l) {
      var lab = el("label", "flex items-center gap-2 font-bold");
      var box = el("input");
      box.type = "checkbox";
      box.name = "licences";
      box.value = l;
      box.id = "edit-licence-" + l;
      box.checked = currentLicences.indexOf(l) !== -1;
      lab.appendChild(box);
      lab.appendChild(el("span", null, t("courier.licence." + l)));
      licenceRow.appendChild(lab);
    });
    licenceWrap.appendChild(licenceRow);
    var licenceErr = el("p", "field__error");
    licenceErr.setAttribute("data-error-for", "edit-licence-private");
    licenceWrap.appendChild(licenceErr);
    form.appendChild(licenceWrap);

    var platWrap = el("fieldset", "field");
    platWrap.appendChild(el("legend", "font-bold", t("courier.platforms")));
    var platRow = el("div", "mt-2 flex flex-wrap gap-x-5 gap-y-2");
    var currentPlatforms = (row.platforms || "").split(",").filter(function (p) { return p; });
    PLATFORMS.forEach(function (p) {
      var lab = el("label", "flex items-center gap-2 font-bold");
      var box = el("input");
      box.type = "checkbox";
      box.name = "platforms";
      box.value = p;
      box.checked = currentPlatforms.indexOf(p) !== -1;
      lab.appendChild(box);
      lab.appendChild(el("span", null, t("courier.platform." + p)));
      platRow.appendChild(lab);
    });
    platWrap.appendChild(platRow);
    form.appendChild(platWrap);

    form.appendChild(
      selectField(
        "edit-experience",
        "courier.experience",
        ["none", "lt1", "1to3", "gt3"].map(function (v) { return { value: v, label: label("courier.experience." + v, v) }; }),
        row.experience,
        "courier.experience.choose"
      )
    );

    var workWrap = el("fieldset", "field");
    workWrap.appendChild(el("legend", "font-bold", t("courier.workType")));
    var workRow = el("div", "mt-2 flex flex-wrap gap-5");
    ["sponsorship_transfer", "freelance"].forEach(function (v) {
      var lab = el("label", "flex items-center gap-2 font-bold");
      var radio = el("input");
      radio.type = "radio";
      radio.name = "work_type";
      radio.value = v;
      radio.id = "edit-work-" + v;
      radio.checked = row.work_type === v;
      lab.appendChild(radio);
      lab.appendChild(el("span", null, t("courier.workType." + (v === "sponsorship_transfer" ? "sponsorship" : "freelance"))));
      workRow.appendChild(lab);
    });
    workWrap.appendChild(workRow);
    var workErr = el("p", "field__error");
    workErr.setAttribute("data-error-for", "edit-work-sponsorship_transfer");
    workWrap.appendChild(workErr);
    form.appendChild(workWrap);

    var notesWrap = el("div", "field");
    var notesLab = el("label", null, t("courier.notes"));
    notesLab.htmlFor = "edit-notes";
    notesWrap.appendChild(notesLab);
    var notes = el("textarea");
    notes.id = "edit-notes";
    notes.name = "notes";
    notes.rows = 3;
    notes.value = row.notes || "";
    notesWrap.appendChild(notes);
    form.appendChild(notesWrap);

    form.appendChild(
      selectField(
        "edit-status",
        "subs.status",
        STATUSES.map(function (s) { return { value: s, label: label("subs.status." + s, s) }; }),
        row.status || "new"
      )
    );

    var formErr = el("p", "field__error hidden");
    formErr.setAttribute("role", "alert");
    form.appendChild(formErr);

    var buttons = el("div", "flex flex-wrap gap-2");
    var saveBtn = el("button", "btn btn-primary !min-h-0 !py-2.5", t("subs.save"));
    saveBtn.type = "submit";
    var cancelBtn = el("button", "btn btn-secondary !min-h-0 !py-2.5", t("subs.cancel"));
    cancelBtn.type = "button";
    cancelBtn.addEventListener("click", function () {
      loadRows();
    });
    buttons.appendChild(saveBtn);
    buttons.appendChild(cancelBtn);
    form.appendChild(buttons);
    card.appendChild(form);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var valid = true;
      function setError(field, message) {
        var error = form.querySelector('[data-error-for="' + field.id + '"]');
        field.setAttribute("aria-invalid", message ? "true" : "false");
        if (error) error.textContent = message || "";
        return !message;
      }
      var name = form.querySelector("#edit-name");
      var phone = form.querySelector("#edit-phone");
      var city = form.querySelector("#edit-city");
      var vehicle = form.querySelector("#edit-vehicle");
      var licenceFirst = form.querySelector("#edit-licence-private");
      var experience = form.querySelector("#edit-experience");
      var workFirst = form.querySelector("#edit-work-sponsorship_transfer");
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
      var licences = [];
      form.querySelectorAll('input[name="licences"]:checked').forEach(function (box) {
        licences.push(box.value);
      });
      var workType = form.querySelector('input[name="work_type"]:checked');
      var platforms = [];
      form.querySelectorAll('input[name="platforms"]:checked').forEach(function (box) {
        if (box.value !== "none") platforms.push(box.value);
      });
      saveBtn.disabled = true;
      saveBtn.textContent = t("subs.saving");
      db.from(window.NitaqDb.table)
        .update({
          full_name: name.value.trim(),
          phone: digits,
          city: city.value,
          vehicle_type: vehicle.value,
          has_licence: licences.length > 0,
          licences: licences.join(","),
          platforms: platforms.join(","),
          experience: experience.value,
          work_type: workType ? workType.value : "",
          notes: form.querySelector("#edit-notes").value.trim(),
          status: form.querySelector("#edit-status").value
        })
        .eq("id", row.id)
        .then(function (result) {
          if (result.error) {
            saveBtn.disabled = false;
            saveBtn.textContent = t("subs.save");
            formErr.textContent = t("subs.error.save");
            formErr.classList.remove("hidden");
            return;
          }
          notice(t("subs.saved"));
          loadRows();
        });
    });
  }

  /* --- Load ------------------------------------------------------------- */
  function fail() {
    if (loading) loading.classList.add("hidden");
    if (loadError) loadError.classList.remove("hidden");
  }

  function loadRows() {
    if (loading) loading.classList.remove("hidden");
    if (loadError) loadError.classList.add("hidden");
    if (empty) empty.classList.add("hidden");
    db.auth
      .getSession()
      .then(function (sessionResult) {
        if (!sessionResult.data || !sessionResult.data.session) {
          window.location.href = "/login";
          return null;
        }
        return db
          .from(window.NitaqDb.table)
          .select("*")
          .order("created_at", { ascending: false });
      })
      .then(function (result) {
        if (!result) return;
        if (loading) loading.classList.add("hidden");
        if (result.error) {
          fail();
          return;
        }
        render(result.data || []);
      })
      .catch(function () {
        fail();
      });
  }

  loadRows();

  var signOutBtn = document.getElementById("subs-signout");
  if (signOutBtn) {
    signOutBtn.addEventListener("click", function () {
      var db2 = window.NitaqDb && window.NitaqDb.client();
      if (db2) {
        db2.auth.signOut().then(function () {
          window.location.href = "/login";
        });
      } else {
        window.location.href = "/login";
      }
    });
  }
})();
