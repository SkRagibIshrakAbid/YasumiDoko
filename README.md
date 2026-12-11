# YasumiDoko 休みどこ？

**When is my next day off?** YasumiDoko is a live countdown to your weekend and public holidays, in any timezone, with the weather for your days off and a small daily dose of motivation.

> v2 is a complete rewrite of the original PHP site as a Vue 3 single-page app. It needs no server and runs on any static host.

## Features

- **Live countdown** to the next day off, down to the second, with a progress bar through your work stretch. On a day off it flips to "back to work in…", and confetti marks the moment the weekend starts.
- **Any weekend.** Choose any combination of weekend days (Sat + Sun, Fri + Sat, Sunday only…).
- **Public holidays count as days off.** Consecutive days off merge into one break (e.g. "5-day break" for Japan's Silver Week).
  - 🇯🇵 **Japan** is computed locally from the Act on National Holidays, including equinoxes, Happy Mondays, substitute holidays (振替休日) and citizens' holidays (国民の休日). It works offline for any year.
  - **100+ other countries** come from the free [Nager.Date](https://date.nager.at) API and are cached locally.
- **Next long weekend** finder and an upcoming-holidays list.
- **Weather for your days off** from [Open-Meteo](https://open-meteo.com): current conditions plus the forecast for each day off in the next two weeks. The location comes from your timezone automatically, or you can search a city or use your device location. °C or °F.
- **This-week strip** showing today, weekend days and holidays at a glance.
- **Daily motivation**: a quote picked for each weekday in English and Japanese, with copy and share buttons.
- **English and 日本語** UI with localised dates, weekdays and holiday names.
- **Dark, light and auto themes**, a glassmorphism design, and the original constellation background, now DPR-aware and paused when the tab is hidden.
- **Installable PWA** that works offline.
- **Accessible**: keyboard shortcuts (`,` settings · `T` theme · `Q` new quote), a native `<dialog>` settings drawer with focus trapping, and support for `prefers-reduced-motion`.
- **Settings save automatically** to `localStorage`. Preferences from the old PHP version's cookies are migrated on first visit.

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script              | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the Vite dev server with hot reload     |
| `npm run build`     | Type-check and build to `dist/`               |
| `npm run preview`   | Serve the production build locally            |
| `npm test`          | Run the unit tests (Vitest)                   |
| `npm run typecheck` | Type-check with `vue-tsc`                     |

## Deploying

`npm run build` outputs a fully static site to `dist/`. The build uses relative asset paths, so you can upload `dist/` to any static host or sub-path: GitHub Pages, Netlify, Cloudflare Pages, or a shared host like the old free.nf site.

## Project structure

```
src/
  App.vue                 Page layout, shortcuts, title, celebrations
  components/             CountdownHero, WeekStrip, WeatherCard, HolidaysCard,
                          QuoteCard, SettingsDrawer, ParticleField, ConfettiBurst…
  composables/            useSettings (persisted), useNow (shared clock),
                          useHolidays, useWeather, useTheme
  lib/
    time.ts               Timezone/DST-safe calendar maths (no date library)
    weekend.ts            Next day off, day-off stretches, long weekends
    holidays/             Japan rules engine + Nager.Date client
    weather.ts            Open-Meteo forecast and geocoding
  i18n/                   en / ja messages (type-checked for missing keys)
  data/quotes.ts          Quotes for each weekday
```

## Tech

Vue 3 (`<script setup>` + TypeScript), Vite, vite-plugin-pwa, Vitest, Inter Variable. No UI framework, no date library, and no API keys.

## Credits

- Weather by [Open-Meteo](https://open-meteo.com) (CC BY 4.0)
- Holidays for countries other than Japan by [Nager.Date](https://date.nager.at)

---

Made by [Sk Ragib Ishrak Abid](https://github.com/SkRagibIshrakAbid).
