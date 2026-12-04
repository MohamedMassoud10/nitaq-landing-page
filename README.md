# Nitaq — Landing Page

Production-quality launch page for **Nitaq**, a multi-tenant SaaS platform
for delivery companies (couriers, vehicles, documents, payroll, performance).

English is the default language (LTR); Arabic is the second language
(full RTL), switchable from the navbar and persisted in `localStorage`.
There is exactly one brand theme — **Signal Blue** (see below); the
three old themes (Orbit, Palm, Atlas) were removed on 2026-12-04.

## Source of truth

- Signal Blue brand board (2026-12-04) — the only brand reference now
- `Nitaq-demo-v1.pdf` — product / feature document (23 scanned screens)

All copy, features, numbers and prices come from those PDFs:

| Item | Source |
| --- | --- |
| Hero headline “كل مندوب. كل مسار. في شاشة واحدة.” | Demo, pp. 1–2 |
| Six features (operations, documents, fleet, payroll, attendance, AR/EN) | Demo, p. 2 |
| Platform names: HungerStation, Jahez, Keeta, Ninja | Demo, throughout |
| Stats: 142 couriers, 3,284 orders/day, 94.1% on time, 38 companies | Demo, pp. 3–4 |
| Pricing: 490 / 1,490 SAR, custom Enterprise | Demo, p. 2 |
| How-it-works steps, leaderboard, letters, messaging, labour supply | Demo, pp. 6–23 |

The stats and the testimonial are **demo / placeholder data** — the page
labels them as such. Replace them with real figures and a real customer
quote before launch. The finance figures in the demo do not reconcile
(e.g. its November profit), so no finance figure beyond the published
prices is used on this page.

## Brand theme — Signal Blue

| | Signal Blue |
| --- | --- |
| Background | Cloud `#F4F8FD` |
| Dark | Deep Ink `#08203F` |
| Primary | Signal Blue `#1263DC` |
| Accent | Sky Pulse `#3FA2FF` (highlights only) |
| Muted text | Slate `#55677F` |
| Arabic font | Noto Kufi Arabic |
| Latin font | Noto Sans |
| Radius | Pill buttons, soft cards |
| Motif | Concentric orbit arcs with centre dot |
| Principle | Calm by default, precision first |

Usage balance is 55% background / 25% primary-dark / 12% primary /
8% accent. All colours, radii and fonts live as `var(--color-*)` /
`var(--radius-*)` / `var(--font-*)` tokens in `assets/css/themes.css`;
no component hard-codes a brand colour.

Two deliberate adjustments, documented here so they are not mistaken
for brand errors:

1. White text on the raw brand blue is fine (5.5:1), but buttons use a
   darker derivative of the same hue (`--color-primary-strong`
   `#0E50B8`) for extra margin. Sky Pulse (`#3FA2FF`) is too light for
   body text on light backgrounds, so accent text there uses Signal Blue
   (`--color-accent-strong`).
2. The logo is the supplied brand lockup: `assets/img/logo-blue.jpg`
   (blue on white, used on light surfaces with `mix-blend-mode:
   multiply` so it blends into Cloud as well as white) and
   `assets/img/logo-white.jpg` (white on Deep Ink, used on dark
   surfaces). The white file's baked background was recolored from
   `#071425` to Deep Ink `#08203F` so it sits seamlessly on dark
   sections — the artwork itself is untouched. The favicon
   (`assets/img/favicon.svg`) is a small SVG of the orbit mark only
   (concentric arcs + centre dot) on a Signal Blue gradient tile.

## Courier pre-registration, staff login, submissions

Pre-launch, couriers register through a form that is deliberately NOT
linked from the landing page — it lives at quiet routes only:

| Route | File | What it does |
| --- | --- | --- |
| `/form` | `form.html` | Courier pre-registration: name, Saudi mobile, city, vehicle (motorcycle/car), driving licences (private, light transport, motorcycle — choose more than one), platforms worked on, experience, how they will work with us (sponsorship transfer or freelance), notes. Validates client-side, then inserts into Supabase table `courier_applications`. The form uses a session-free Supabase client, so a staff session stored in the same browser never turns the public insert into an authenticated one (which has no INSERT policy). |
| `/login` | `login.html` | Staff sign-in (Mahmoud) via Supabase Auth. On success, redirects to `/submissions`. |
| `/submissions` | `submissions.html` | Lists every application, newest first, with a count and sign-out. Redirects to `/login` when nobody is signed in. |

`vercel.json` sets `"cleanUrls": true` so those routes work without the
`.html` extension.

### Storage and security

- Table `courier_applications` lives in the Nitaq Supabase project (the
  same project as the dashboard). Row-level security: **anon may INSERT
  only** (the public form needs no account); **SELECT is allowed only
  for Mahmoud's signed-in account** (`auth.uid() = '<his user id>'`) —
  anonymous visitors and other accounts get nothing.
- The pages ship the project's public URL + **anon key** in
  `assets/js/nitaq-supabase.js`. That key is safe to ship by design
  (Supabase ships it in client bundles); RLS is what protects the
  data. **Never put the service_role key in this site** — it bypasses
  RLS and must never reach a browser.
- The staff login is a real Supabase Auth account
  (`mahmoud@nitaq.com`), NOT a password written into the page: a static
  page's source is readable by anyone, so a hardcoded password would be
  public. The account was created with the password Mohamed chose; it is
  not recorded anywhere in this repo. A failed sign-in always shows the
  same generic message.
- Deploy-time step: `nitaq-supabase.js` ships with placeholders
  (`__NITAQ_SUPABASE_URL__`, `__NITAQ_SUPABASE_ANON_KEY__`). Before
  pushing, replace them with the values from the dashboard's
  `apps/web/.env.local` (`NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`). The values must never be pasted in
  chat — replace them with a script that reads `.env.local` directly.

### Deploy

The site deploys from GitHub: push to `master` of
`MohamedMassoud10/nitaq-landing-page` and Vercel project `nitaq-sa`
(`https://nitaq-sa.vercel.app`) deploys automatically. Keep the PC copy
(`D:\work\Nitaq\landing page`) in sync with the repo.

## File structure

```
nitaq-landing/
├── index.html                  # Semantic HTML5, all sections, data-i18n hooks
├── form.html                   # Courier pre-registration (/form)
├── login.html                  # Staff sign-in (/login)
├── submissions.html            # Courier applications list (/submissions)
├── vercel.json                 # cleanUrls so /form, /login, /submissions work
├── tailwind.config.js          # Tailwind config (colours → CSS variables)
├── README.md                   # This file
└── assets/
    ├── css/
    │   ├── themes.css          # The Signal Blue theme: CSS custom properties only
    │   └── main.css            # Base, components (.btn, .card, .chip…), RTL, focus
    ├── js/
    │   ├── i18n.js             # All Arabic + English copy (I18N dictionary)
    │   ├── main.js             # Language, menu, reveal, counters, form
    │   ├── nitaq-supabase.js  # Supabase client (URL + anon key, see above)
    │   ├── courier-form.js     # /form validation + insert
    │   ├── admin-login.js      # /login sign-in + redirect
    │   └── submissions.js      # /submissions guard + list
    └── img/
        ├── logo-blue.jpg       # Brand lockup, blue on white (light surfaces)
        ├── logo-white.jpg      # Brand lockup, white on Deep Ink (dark surfaces)
        └── favicon.svg         # Orbit-mark favicon (SVG arcs on a blue tile)
```

### How switching works

- **Theme:** there is exactly one theme. Every colour, radius
  and font on the page is a `var(--color-*)` / `var(--radius-*)` /
  `var(--font-*)` token defined in `themes.css`.
- **Night mode:** the same Signal Blue theme has a dark variant —
  Deep Ink page, slightly lighter card surfaces, Cloud text — selected
  by `<html data-mode="dark">` (tokens in the `[data-mode="dark"]`
  block of `themes.css`). The moon/sun toggle in the header (and in
  the mobile menu) switches it; the choice persists in localStorage
  (`nitaq-mode`), `?mode=` overrides it like `?lang=` does, and the
  default is light for every first-time visitor. In night mode the
  header shows the white logo instead of the blue one. This is a
  light/dark choice only — it does not bring back brand themes.
- **Language:** `main.js` swaps every `[data-i18n]`, `[data-i18n-aria]`
  and `[data-i18n-placeholder]` string from `i18n.js`, then sets
  `lang` and `dir` on `<html>`. Layout uses logical properties
  (`margin-inline`, `ms-*`, `pe-*`, `text-start`) so RTL/LTR mirrors
  automatically; directional arrows carry `.flip-rtl`.
  To add a string, add the same key to both languages in `i18n.js` and
  a `data-i18n="key"` attribute in `index.html`.
- **Reusable components** live in `main.css`: `.btn` (+ `.btn-primary`,
  `.btn-secondary`, `.btn-ghost`, `.btn-dark`), `.card`, `.stat-card`,
  `.chip`, `.field`, `.eyebrow`, `.logo-img`. Sections reuse them
  instead of duplicating markup.

## Run it

```bash
# Any static server; e.g. from this folder:
python3 -m http.server 8000
# then open http://localhost:8000/
```

No build step is needed to preview: Tailwind is loaded from the Play CDN
and fonts from Google Fonts, so the page needs internet access for those
two. For a production build, compile Tailwind locally instead of the CDN:

```bash
npx tailwindcss -i ./assets/css/input.css -o ./assets/css/output.css --minify
# then replace the CDN <script> in index.html with a link to output.css
```

## Before launch — checklist

- [ ] Replace demo stats / testimonial with real figures and a real quote.
- [ ] Wire the demo-request form: `main.js` currently validates client-side
      and logs the payload — point it at the real endpoint (search `TODO`).
- [ ] Point the “Sign in” link at the real app (`app.nitaq.sa` in the demo).
- [ ] Replace `ops@nitaq.sa` / `nitaq.sa` in the footer if the real
      contact details differ.
- [ ] Run the compiled Tailwind build above and self-host the fonts if
      the page must work offline.
