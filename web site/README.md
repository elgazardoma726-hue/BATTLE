# BATTLE — Battlefield Arcade

A responsive, no-build gaming landing page. Open `index.html` in a browser. The supplied 5120 × 2880 Battlefield artwork is in `assets/` and is shown without cropping its full frame. The catalog contains 200 paid games, including 50 local covers and additional popular titles with Steam-hosted cover art (with a generated poster fallback if a cover cannot load). Free-to-play entries have been replaced with paid games. Each catalog entry has its US Steam list price (before discount), a $2 markup, and an EGP amount calculated at 53.9566 EGP/USD, the CBE selling rate snapshot dated 28 Dec 2026. Minecraft uses its Microsoft Store list price.

## Cloud database

Supabase schema and the 200-game seed are in `supabase/`. Run `supabase/schema.sql` and then `supabase/seed.sql` in the Supabase SQL Editor. Add the Project URL and publishable key to `backend-config.js` to load the catalog from Supabase. Keep the service-role secret out of this folder. For Supabase, launch `run-local.bat` and add `http://localhost:8000` to the project's allowed site and redirect URLs; opening `index.html` as a `file://` URL cannot make authenticated cloud requests.

## Interaction

- Use the top navigation or the numbered left rail to move between scenes.
- Scroll, swipe, or press the arrow keys to move through scenes.
- The hero image and lettering use layered perspective and pointer parallax; reduced-motion preferences are respected.
- Selecting “Buy game” opens brief game details and a choice to send an order request over Telegram or WhatsApp.
- Telegram and WhatsApp use the contact details supplied by the site owner; the order message includes the selected game name.
- The sign-in dialog presents Google, Microsoft, and email choices. Real account sign-in still needs OAuth credentials and a secure account service.


