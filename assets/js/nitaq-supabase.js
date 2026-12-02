/* ==========================================================================
   Nitaq landing — Supabase client (courier form + submissions view)
   --------------------------------------------------------------------------
   The courier pre-registration form and Mahmoud's submissions view talk
   to the Nitaq Supabase project. The values below are the project's
   public URL and anon key: the anon key is safe to ship in the page by
   design (Supabase's own docs ship it in client bundles). What protects
   the data is row-level security on `courier_applications`, not the key:
   anyone may INSERT an application, but only Mahmoud's signed-in
   account may SELECT them — anonymous reads are denied.

   The placeholders are replaced with the real values from the
   dashboard's apps/web/.env.local at deploy time (see README.md).
   Never put the service_role key here: it bypasses RLS and must never
   reach a browser.
   ========================================================================== */
(function () {
  "use strict";

  var SUPABASE_URL = "https://pihadkasdyacghklxgts.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpaGFka2FzZHlhY2doa2x4Z3RzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMDUzMzEsImV4cCI6MjExMTc4MTMzMX0.8X-9KGp0DTBBt0TnDuPNtDPSfwkz78lFOWgLQQpuS_g";

  function client() {
    if (!window.supabase) return null;
    if (!window.__nitaqDb) {
      window.__nitaqDb = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
      );
    }
    return window.__nitaqDb;
  }

  window.NitaqDb = {
    client: client,
    table: "courier_applications",
    /* False while the placeholders are still in place (deploy step missed). */
    configured: function () {
      return (
        SUPABASE_URL.indexOf("__NITAQ_") !== 0 &&
        SUPABASE_ANON_KEY.indexOf("__NITAQ_") !== 0
      );
    }
  };
})();
