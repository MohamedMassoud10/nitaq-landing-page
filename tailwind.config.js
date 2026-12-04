/* ==========================================================================
   Nitaq — Tailwind configuration
   --------------------------------------------------------------------------
   This file is the build-time companion to the Tailwind Play CDN used in
   index.html. The CDN reads the same config from the inline
   <script>tailwind.config = …</script> in <head>.

   Colours are NOT hard-coded here: they point at the CSS custom
   properties in assets/css/themes.css, so the single theme skins
   <html> re-skins every Tailwind class that uses them.

   For a production build, compile Tailwind locally instead of the CDN:
     npx tailwindcss -i ./assets/css/input.css -o ./assets/css/output.css --minify
   (see README.md). The content paths below are what the compiler scans.
   ========================================================================== */

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./assets/js/**/*.js"],
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        surface: "var(--color-surface)",
        ink: "var(--color-ink)",
        muted: "var(--color-muted)",
        primary: "var(--color-primary)",
        "primary-strong": "var(--color-primary-strong)",
        "primary-bright": "var(--color-primary-bright)",
        "primary-soft": "var(--color-primary-soft)",
        accent: "var(--color-accent)",
        "accent-strong": "var(--color-accent-strong)",
        border: "var(--color-border)",
        hero: "var(--color-hero-bg)",
      },
      fontFamily: {
        sans: ["var(--font-ar)", "var(--font-latin)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "var(--radius-lg)",
        btn: "var(--radius-btn)",
      },
      maxWidth: {
        container: "var(--container)",
      },
    },
  },
  plugins: [],
};
