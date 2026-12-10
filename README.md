[Uploading README.md…]()
# ☀️ SpaceWeather Hub

### An interactive space-weather monitor and Sun–Earth learning experience

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Dashboard-2563eb?style=for-the-badge)](https://space-weather-dashboard-one.vercel.app/)
[![Source Code](https://img.shields.io/badge/Source%20Code-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/joshipriyanshi1409-blip/space-weather-dashboard)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

**SpaceWeather Hub** brings space-weather measurements, solar-event information and an interactive Sun–Earth visualisation together in one dashboard. It is designed to help students, educators and space enthusiasts explore what is happening between the Sun and Earth, understand key measurements, and learn why changing space-weather conditions can matter to technology on Earth and in space.

![Sun–Earth magnetosphere visualisation](docs/screenshots/sun-earth-hero.jpg)

> **Competition submission note:** Replace **[INSERT THE OFFICIAL CHALLENGE VERTICAL]** below with the exact vertical name from the organiser's approved list before submitting. The organiser's list was not included in the repository, so the official label must not be guessed.

---

## 1. Challenge vertical and user persona

**Official challenge vertical:** **[INSERT THE OFFICIAL CHALLENGE VERTICAL]**  
**Project domain:** Space-weather monitoring and science education

### Intended users

- **Students** who want to understand solar flares, solar wind and geomagnetic activity through visual explanations.
- **Educators** who want an interactive way to introduce Sun–Earth space-weather concepts.
- **Space enthusiasts** who want to explore recent solar and geomagnetic conditions from public scientific data.

### User problem

Space-weather information is published across multiple scientific feeds and can be difficult for non-specialists to interpret. A number on its own—such as a Kp index or solar-wind speed—does not always explain what it represents or why it matters.

SpaceWeather Hub addresses this by collecting relevant feeds, validating and organising their data, translating selected measurements into understandable categories, and presenting the information alongside visual and educational context.

## 2. Problem and solution

### The problem

Solar flares, coronal mass ejections (CMEs) and geomagnetic disturbances are part of a connected Sun–Earth system. Monitoring that system involves several kinds of information, including X-ray flux, planetary Kp, solar-wind speed, interplanetary magnetic-field measurements, forecasts and event reports.

For learners and general users, the information can be difficult to find in one place and difficult to connect to possible effects on satellites, navigation, radio communications and power infrastructure.

### The solution

SpaceWeather Hub combines:

1. Public space-weather data from NOAA's Space Weather Prediction Center (SWPC).
2. Solar-event information from NASA's DONKI service.
3. Optional event data from a separately configured ISRO Aditya-L1 endpoint.
4. A dashboard for measurements, trends, forecasts and recent events.
5. A scroll-driven Sun–Earth visualisation and classroom learning tools.
6. User-configurable alert thresholds for geomagnetic and solar-flare categories.

The application is a **data-driven, rule-based monitoring and learning tool**. Its contextual behaviour comes from the measurements it receives, the classifications applied in the code, the current feed state and the alert preferences selected by the user. This README does not claim that the current public version is a conversational generative-AI assistant.

## 3. Approach and decision-making logic

The application follows a repeatable data pipeline:

```text
NOAA SWPC / NASA DONKI / optional ISRO endpoint
                       │
                       ▼
              Server-side data fetch
                       │
                       ▼
           Parse and validate each feed
                       │
                       ▼
      Classify measurements and event data
                       │
                       ▼
    Build a unified payload with source status
                       │
                       ▼
       Dashboard, charts, alerts and learning UI
```

### Data collection

The shared server-side service requests NOAA and NASA feeds. Requests are made concurrently. Each feed has an eight-second timeout, and the response is checked and parsed before being accepted.

The NOAA feeds used by the current repository include:

- Planetary Kp index and one-minute Kp estimates.
- Solar-wind speed and solar-wind history.
- Interplanetary magnetic-field summary, including Bt and Bz GSM.
- GOES X-ray measurements and recent flare information.
- NOAA scales forecast and solar probabilities.
- Official NOAA alerts.

NASA DONKI is queried for recent flare (FLR), CME and geomagnetic-storm (GST) events over a recent seven-day window.

ISRO Aditya-L1 support is optional. It is only attempted when `ISRO_SPACEWEATHER_API_URL` is configured on the server.

### Validation and fallback logic

The service validates that a response has the expected general shape and contains usable values before treating it as valid. If a feed request fails, returns an invalid response or is unavailable, the service can use that feed's previously cached successful response and mark it as stale. If no previous value exists, that feed is reported as unavailable instead of inventing a measurement.

The overall live payload is cached for 60 seconds. The Vercel API route also sets a 60-second shared-cache lifetime with a stale-while-revalidate window.

### Measurement interpretation

The application applies deterministic rules in its data utilities. Examples include:

- **Solar X-ray flux:** classified into the A, B, C, M and X flare classes; the UI also derives a display status such as Quiet, Moderate, High, Extreme or Unavailable.
- **Planetary Kp:** mapped to the NOAA geomagnetic G-scale categories. The current implementation uses Kp 5 for G1, 6 for G2, 7 for G3, 8 for G4 and 9 for G5; values below 5 are presented as G0/quiet.
- **Solar-wind measurements:** parsed into current summary values and recent time-series samples.
- **Forecasts and event feeds:** displayed as forecast or event information, separately from current observations.
- **Feed health:** source status distinguishes live, stale, unavailable, rate-limited, authentication-required, invalid-response and other failure states where applicable.

### User-context handling

Users can set geomagnetic alert preferences from G1 through G5 and solar-flare preferences for M- and X-class events. These preferences are stored in the browser's `localStorage`. The dashboard also offers Live, Normal and Elevated visualisation modes; Normal and Elevated are preview scenarios, not claims about current measured conditions.

## 4. How the solution works

1. **Open the dashboard.** The application requests the unified space-weather payload from its server API.
2. **Fetch public feeds.** The shared service requests NOAA measurements and NASA DONKI event feeds. The optional ISRO endpoint is queried only when configured.
3. **Validate and process.** Responses are parsed, checked and converted into the internal payload used by the application.
4. **Represent feed status.** Each source/feed is represented as live, stale or unavailable (and with more specific failure states where available), so missing data is not silently presented as current data.
5. **Interpret the measurements.** Solar X-ray flux is classified into flare classes and planetary Kp is mapped to the geomagnetic G-scale.
6. **Explore the dashboard.** Users can review solar activity, geomagnetic activity, solar-wind trends, forecasts, recent events and the infrastructure impact view.
7. **Explore the Sun–Earth story.** The five-stage canvas experience provides a visual explanation of solar-wind and magnetosphere concepts. It is an educational visualisation, not a physically scaled simulation.
8. **Personalise learning and alerts.** Users can change alert thresholds, read glossary explanations and use Classroom Mode's interactive diagram and five-question quiz.

## 5. Main features

### Live space-weather dashboard

- NOAA SWPC telemetry, including Kp, solar-wind speed, magnetic-field measurements and GOES X-ray flux.
- Three-day NOAA geomagnetic forecast and solar probabilities.
- NOAA alerts and recent NASA DONKI flare, CME and geomagnetic-storm events.
- Solar activity gauge and geomagnetic activity chart.
- Solar-wind speed trend and event-comparison chart.
- Infrastructure impact matrix for satellites, GPS, radio and power.
- Feed status and fallback handling for unavailable or stale sources.

### Sun–Earth explorer

- Five-stage, scroll-driven canvas experience.
- Visual progression from baseline solar wind through solar activity and magnetospheric impact to the telemetry dashboard.
- Live, Normal and Elevated preview modes.

### Alerts and learning

- User-configurable G1–G5 geomagnetic thresholds.
- M- and X-class solar-flare preferences.
- Browser-local preference persistence.
- Inline scientific glossary and full Learn glossary.
- Classroom Mode with an interactive Sun–Earth diagram and a randomised five-question quiz.

## 6. Visual overview

The repository currently includes the Sun–Earth hero image shown at the top of this README. The interactive dashboard and canvas experience can be explored in the [live application](https://space-weather-dashboard-one.vercel.app/).

### Data-flow overview

```text
 NOAA SWPC feeds ─────────┐
                          │
 NASA DONKI events ───────┼──> Shared space-weather service
                          │              │
 Optional ISRO endpoint ─┘              v
                               Parse and validate responses
                                          │
                                          v
                                Cache and feed-status handling
                                          │
                                          v
                                  Unified live-data payload
                                          │
                   ┌──────────────────────┼──────────────────────┐
                   v                      v                      v
            Dashboard & charts      Events & impact       Alert preferences
                                          
 Glossary and classroom content ───────> Learning experience
```

## 7. Technology stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS v4 |
| Motion | Motion |
| Icons | Lucide React |
| Server | Node.js and Express |
| Deployment API | Vercel Serverless Function |
| Data processing | Shared TypeScript service and utility modules |
| Tests | Node.js built-in test runner with `tsx` |

The local Express server and the Vercel serverless function share `src/server/spaceWeatherService.ts`, keeping feed retrieval and payload construction in one service implementation.

## 8. Project structure

```text
space-weather-dashboard/
├── api/
│   └── space-weather.ts            # Vercel serverless API route
├── docs/
│   └── screenshots/
│       └── sun-earth-hero.jpg       # README Sun–Earth hero image
├── src/
│   ├── components/                 # Dashboard, canvas, charts and learning UI
│   ├── data/                       # Glossary, quiz and baseline data
│   ├── server/
│   │   └── spaceWeatherService.ts  # Shared NOAA/NASA/optional ISRO service
│   └── utils/                      # Feed parsing, classifications and tests
├── server.ts                       # Express and Vite server
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vercel.json                     # Vercel build and routing configuration
```

## 9. Run locally

### Prerequisites

- Node.js `>= 20.19.0`
- npm

### Install and start

```bash
git clone https://github.com/joshipriyanshi1409-blip/space-weather-dashboard.git
cd space-weather-dashboard
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The NOAA SWPC and NASA DONKI integrations are configured to work without user-supplied API keys. ISRO integration is optional and requires a separately configured endpoint.

### Available commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Express + Vite development server on port 3000 |
| `npm run build` | Build the frontend into `dist/` |
| `npm run start` | Run the production Express server |
| `npm test` | Run the utility test files with the Node.js test runner |
| `npm run lint` | Run the TypeScript compiler in no-emit mode |

## 10. Optional ISRO configuration

The ISRO integration is disabled unless an endpoint is configured on the server. Add configuration through your local environment or your hosting provider's server-side environment-variable settings:

```env
ISRO_SPACEWEATHER_API_URL=https://your-authorised-endpoint.example/api
ISRO_API_TOKEN=your_server_side_token
```

Use an endpoint you are authorised to access. Never commit `.env` files, API tokens or other secrets to the public repository. The frontend should not receive server-side credentials.

## 11. Deployment

The repository includes Vercel configuration. To deploy:

1. Import `joshipriyanshi1409-blip/space-weather-dashboard` into Vercel.
2. Allow Vercel to use the repository's `vercel.json` configuration.
3. Add the optional ISRO environment variables only if that integration is being used.
4. Deploy and verify the live `/api/space-weather` endpoint and dashboard.

**Live application:** https://space-weather-dashboard-one.vercel.app/

## 12. Assumptions, limitations and responsible use

- **Feed availability:** NOAA, NASA and optional ISRO services are external dependencies. They can be delayed, rate-limited, unavailable or changed by their providers.
- **Freshness:** A cached response can be older than the current time. Stale data must be interpreted using its source status and last-successful timestamp, not as a new observation.
- **Forecasts:** Forecast products represent the provider's forecast, not a guarantee of future conditions.
- **Visualisation:** The Sun–Earth canvas is an educational visual abstraction. It is not a physically scaled particle simulation, magnetohydrodynamic model or operational forecast model.
- **Preview modes:** Normal and Elevated preview modes illustrate scenarios and should not be confused with live measurements.
- **Impact descriptions:** The satellite, GPS, radio and power views describe possible areas of impact. They are educational context, not a prediction that a specific asset or service will fail.
- **ISRO integration:** The optional feed depends on a valid endpoint, the endpoint's response format and any required authorisation.
- **Browser preferences:** Alert preferences are stored in the current browser's `localStorage`; they are not an account-based or cross-device profile.
- **Not an operational warning service:** This project is for monitoring, exploration and education. It does not replace official alerts, domain experts or operational decision-making.

## 13. Testing and verification

Run the repository's checks locally:

```bash
npm test
npm run lint
npm run build
```

These commands run the checked-in unit tests, TypeScript type-check and production frontend build. Test results depend on the exact commit and environment in which the commands are run; no passing result is implied by this README.

## 14. Data sources and useful references

- [NOAA Space Weather Prediction Center](https://www.swpc.noaa.gov/)
- [NOAA SWPC JSON and product services](https://services.swpc.noaa.gov/)
- [NASA CCMC DONKI](https://ccmc.gsfc.nasa.gov/DONKI/)
- [ISRO](https://www.isro.gov.in/) — optional integration only when a permitted endpoint is configured

## 15. Project links

- **Live dashboard:** https://space-weather-dashboard-one.vercel.app/
- **GitHub repository:** https://github.com/joshipriyanshi1409-blip/space-weather-dashboard

---

*SpaceWeather Hub — explore the Sun–Earth connection, understand the measurements, and learn why space weather matters.* ☀️🌍
