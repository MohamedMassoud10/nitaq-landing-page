/* ==========================================================================
   Nitaq landing — submissions view (/submissions)
   Mahmoud's list of courier applications, newest first. The page only
   renders for a signed-in session; anyone else is sent to /login.
   Row-level security means the signed-in account only ever sees rows
   its own policy allows — anonymous visitors get nothing.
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
  if (!list) return;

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

  function chip(text) {
    var el = document.createElement("span");
    el.className = "chip";
    el.textContent = text;
    return el;
  }

  function fieldRow(labelText, value) {
    var row = document.createElement("div");
    var dt = document.createElement("dt");
    dt.className = "text-sm font-bold text-muted";
    dt.textContent = labelText;
    var dd = document.createElement("dd");
    dd.className = "font-bold";
    if (typeof value === "string") {
      dd.textContent = value;
    } else {
      dd.appendChild(value);
    }
    row.appendChild(dt);
    row.appendChild(dd);
    return row;
  }

  function render(rows) {
    list.innerHTML = "";
    if (countEl) countEl.textContent = String(rows.length);
    if (!rows.length) {
      if (empty) empty.classList.remove("hidden");
      return;
    }
    rows.forEach(function (row) {
      var card = document.createElement("article");
      card.className = "card p-5 sm:p-6";

      var head = document.createElement("div");
      head.className = "mb-4 flex flex-wrap items-start justify-between gap-2";
      var name = document.createElement("h2");
      name.className = "text-xl font-extrabold";
      name.textContent = row.full_name;
      var date = document.createElement("span");
      date.className = "num text-sm text-muted";
      date.textContent = fmtDate(row.created_at);
      head.appendChild(name);
      head.appendChild(date);
      card.appendChild(head);

      var grid = document.createElement("dl");
      grid.className = "grid grid-cols-1 gap-3 sm:grid-cols-2";

      var phoneLink = document.createElement("a");
      phoneLink.href = "tel:" + row.phone;
      phoneLink.className = "num text-primary-strong underline";
      phoneLink.dir = "ltr";
      phoneLink.textContent = row.phone;
      grid.appendChild(fieldRow(t("courier.phone"), phoneLink));
      grid.appendChild(fieldRow(t("courier.city"), label("courier.city." + row.city, row.city)));
      grid.appendChild(fieldRow(t("courier.vehicle"), label("courier.vehicle." + row.vehicle_type, row.vehicle_type)));
      grid.appendChild(fieldRow(t("courier.licence"), label(row.has_licence ? "courier.licence.yes" : "courier.licence.no", "")));

      var platforms = (row.platforms || "")
        .split(",")
        .filter(function (p) { return p; })
        .map(function (p) { return label("courier.platform." + p, p); });
      var platWrap = document.createElement("span");
      platWrap.className = "flex flex-wrap gap-2";
      if (platforms.length) {
        platforms.forEach(function (p) { platWrap.appendChild(chip(p)); });
      } else {
        platWrap.textContent = label("courier.platform.none", "—");
      }
      grid.appendChild(fieldRow(t("courier.platforms"), platWrap));
      grid.appendChild(fieldRow(t("courier.experience"), label("courier.experience." + row.experience, row.experience || "—")));
      if (row.notes) {
        var notesRow = fieldRow(t("courier.notes"), row.notes);
        notesRow.className = "sm:col-span-2";
        grid.appendChild(notesRow);
      }
      card.appendChild(grid);
      list.appendChild(card);
    });
  }

  function fail() {
    if (loading) loading.classList.add("hidden");
    if (loadError) loadError.classList.remove("hidden");
  }

  var db = window.NitaqDb && window.NitaqDb.client();
  if (!window.NitaqDb || !window.NitaqDb.configured() || !db) {
    fail();
    return;
  }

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
