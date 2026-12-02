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

  /* Session-free client for the public form. The shared client above
     picks up any signed-in session stored in this browser (Mahmoud's,
     from /login) — and a signed-in insert has no INSERT policy, so the
     form would fail with 403 for exactly the person testing it. The
     public form must always submit as anonymous, so this client never
     loads or keeps a session (own storage key, no persistence, no
     token refresh, no session detection from the URL). */
  function publicClient() {
    if (!window.supabase) return null;
    if (!window.__nitaqPublicDb) {
      window.__nitaqPublicDb = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
            storageKey: "nitaq-public"
          }
        }
      );
    }
    return window.__nitaqPublicDb;
  }

  window.NitaqDb = {
    client: client,
    publicClient: publicClient,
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
