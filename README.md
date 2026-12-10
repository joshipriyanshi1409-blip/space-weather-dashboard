# SpaceWeather Hub

An interactive real-time space weather dashboard and educational Sun–Earth explorer powered by live **NOAA SWPC** and **NASA CCMC DONKI** telemetry.

![Sun–Earth Magnetosphere Hero](docs/screenshots/sun-earth-hero.jpg)

## Overview

**SpaceWeather Hub** pairs a scroll-driven Sun–Earth magnetosphere simulation with a live space-weather monitoring console. Watch solar flares and coronal mass ejections (CMEs) interact with Earth's magnetic field, inspect real-time geomagnetic and solar wind telemetry, and explore educational tools built for students and enthusiasts.

![SpaceWeather Hub Dashboard Preview](public/assets/aistudio/Animated_Space_Weather_Dashboard_Sequence_73e01ac5.gif)

## Features

- **Live Space Weather Telemetry**: Aggregates real-time feeds from **NOAA SWPC** (planetary Kp index, 1-minute Kp, RTSW solar wind speed & IMF $B_t / B_z$, GOES X-ray flux, 3-day G-scale forecast, solar probabilities, and official alerts) and **NASA DONKI** (flares, CMEs, and geomagnetic storms), with optional **ISRO Aditya-L1** feed support.
- **Interactive Sun–Earth Simulation**: Scroll-driven 5-stage canvas visualization transitioning from calm baseline solar wind to flare eruption, magnetospheric impact, solar activity spotlight, and the full telemetry console—plus **Live**, **Normal**, and **Elevated** preview modes.
- **Dashboard & Impact Views**:
  - **Solar Activity Gauge** (`A`–`X` GOES X-ray classification & 24h peak)
  - **3-Day Geomagnetic Forecast** (`G0`–`G5` NOAA scale)
  - **Geomagnetic Activity (Kp Index)** 3-hour bar chart & **Solar Wind Speed** trend
  - **Event Comparison Chart** plotting Kp and solar wind on a shared time axis with event markers
  - **Infrastructure Impact Matrix** (Satellites, GPS, Radio, Power)
- **Alert Preferences**: Bell menu in the top bar to configure G1–G5 and M/X flare thresholds (persisted in `localStorage`).
- **Interactive Glossary**: Dotted-underline scientific terms open inline explanation cards; full glossary available under **Learn**.
- **Classroom Mode**: Interactive Sun–Earth diagram and a randomized 5-question quiz (`src/data/quizBank.ts`) that draws fresh questions each round.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons
- **Backend / Serverless**: Express (local dev/prod server) & Vercel Serverless Function (`api/space-weather.ts`) sharing `src/server/spaceWeatherService.ts`
- **Testing**: Node built-in test runner (`node --import tsx --test`)

## Getting Started (Local Development)

### Prerequisites

- Node.js `>= 20.19.0`
- npm

### Installation & Run

1. **Clone the repository**
   ```bash
   git clone https://github.com/joshipriyanshi1409-blip/space-weather-dashboard.git
   cd space-weather-dashboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables (optional)**
   ```bash
   cp .env.example .env
   ```
   > NOAA SWPC and NASA CCMC DONKI feeds work out of the box without any API keys.

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server on port `3000` |
| `npm run build` | Build production frontend bundle to `dist/` |
| `npm run start` | Serve production `dist/` and `/api/space-weather` via `server.ts` |
| `npm test` | Run unit tests (`src/utils/*.test.ts`) |
| `npm run lint` | Run TypeScript typecheck (`tsc --noEmit`) |

## Deploying to Vercel

This repository is pre-configured for **Vercel** with:
- [`vercel.json`](vercel.json) — builds the Vite SPA (`npm run build` → `dist/`) and routes non-API paths to `index.html`
- [`api/space-weather.ts`](api/space-weather.ts) — Vercel Serverless Function serving `GET /api/space-weather` with 60s edge caching (`s-maxage=60, stale-while-revalidate=120`)

### Option 1: Import via Vercel Dashboard
1. Go to [vercel.com/new](https://vercel.com/new) and import `joshipriyanshi1409-blip/space-weather-dashboard`.
2. Vercel will automatically detect **Vite** and use `vercel.json`.
3. *(Optional)* Add `ISRO_SPACEWEATHER_API_URL` and `ISRO_API_TOKEN` in **Project Settings → Environment Variables**.
4. Click **Deploy**.

### Option 2: Deploy via Vercel CLI
```bash
npx vercel login
npx vercel --prod
```

## Project Structure

```text
├── api/
│   └── space-weather.ts          # Vercel Serverless Function for /api/space-weather
├── docs/
│   └── screenshots/
│       └── sun-earth-hero.jpg    # Hero screenshot for README
├── public/
│   └── assets/aistudio/          # Preview assets
├── src/
│   ├── components/               # Dashboard, charts, canvas, classroom & alert UI
│   ├── data/                     # Glossary, quiz bank, baseline space-weather data
│   ├── server/
│   │   └── spaceWeatherService.ts # Shared NOAA/NASA/ISRO feed fetcher & cache
│   └── utils/                    # Feed parsers, timeline math, tests
├── server.ts                     # Local Express + Vite server
├── vercel.json                   # Vercel build & SPA rewrite configuration
└── .env.example                  # Optional environment variable template
```
