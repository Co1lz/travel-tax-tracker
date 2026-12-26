# TaxDays — Travel Taxation Tracker PWA

A pitch-black, minimalist, mobile-first Progressive Web App (PWA) for monitoring international travel day counts and tax residency thresholds. Built with pure vanilla HTML, CSS, and JavaScript — zero external frameworks, dependencies, or build steps.

> **Disclaimer:** Day-count tracking is for informational and record-keeping purposes only and does **not** constitute tax, legal, or immigration advice. Actual tax residency and visa eligibility depend on center of vital interests, permanent home ties, double-taxation treaties, and local statutes. Always consult a qualified tax or immigration advisor.

## Features

- **Pitch-Black iOS Design:** Pure `#000000` / `#0a0a0a` surfaces, crisp white typography, sharp blue (`#3b82f6`) and red (`#ef4444`) accents, fixed iOS-style bottom tab bar on mobile, and compact top bar on desktop.
- **Trip Logging & Overlap Detection:** Add, edit, and delete trips with ISO country code + name, arrival/departure dates, purpose tags, notes, and per-trip or default day-counting mode (**Inclusive** arrival/departure vs. **Overnight/Nights**). Automatically warns on overlapping date ranges and splits trips accurately across calendar-year and custom fiscal-year boundaries.
- **Tax Residency Rules & Presets:**
  - **Standard 183-Day Rule** (Calendar Year or custom fiscal/rolling windows)
  - **Schengen 90/180 Rolling Window** across all 29 Schengen member states (both current rolling window and peak 180-day exposure)
  - **US Substantial Presence Test (SPT)** weighted calculator (`Current Year × 1 + Prior Year × 1/3 + Two Years Prior × 1/6 ≥ 183` and `Current Year ≥ 31`)
  - **Custom Country Rules** with configurable thresholds, warning levels, and calendar, rolling, or fiscal tax-year windows (e.g., UK Apr 6–Apr 5, Australia Jul 1–Jun 30).
- **Dashboard & Audit Export:** KPI cards for Total Tracked Days, Highest-Risk Country, Days Remaining, and Active Year selector; country/year trip filtering; one-click **CSV** audit export and **JSON** backup export/import.
- **Offline & PWA Ready:** Persists all data in `localStorage` with confirmed data reset, iOS web app meta tags, `manifest.json`, and an offline caching service worker (`sw.js`).

## Local Preview

Open `index.html` directly in a browser, or run a local static server:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Project Structure

- `index.html` — App shell, responsive navigation, 4 core views, and iOS-style sheets/modals
- `style.css` — Mobile-first pitch-black theme with CSS custom properties and smooth transitions
- `script.js` — UTC day-count engine, year-boundary splitter, overlap detector, residency rules engine, and LocalStorage persistence
- `manifest.json` — PWA metadata for Add to Home Screen
- `sw.js` — Lightweight offline service worker
- `icons/` — App icons (`icon.svg`, `icon-192.png`, `icon-512.png`)
