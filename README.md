# Free Award Flight Search Engine (PointPilot)

A full-featured, zero-dependency **Award Flight & Credit Card Points Search Engine** web app (inspired by Seats.aero and PointsYeah) that searches real award flight availability across 35+ airline loyalty programs and computes credit card transfer paths, active transfer bonuses, and personal wallet affordability.

## Features

- **Live Award Flight Search (Days 1–60 Free):** Connects to the official public **Seats.aero MCP API** (`https://seats.aero/mcp`) for live cached award inventory across 35+ mileage programs (`aeroplan`, `united`, `american`, `alaska`, `delta`, `flyingblue`, `british`, `virginatlantic`, `qatar`, `iberia`, `lifemiles`, `singapore`, `turkish`, `asiamiles`, `jal`, `jetblue`, `emirates`, and more) — up to 1,000 queries/day per IP with no paid API key required.
- **Hybrid 365-Day Free Mode (Days 61–365):** Unlocks searching up to **365 days out** for free using great-circle Haversine flight distances and published saver award charts across 16 loyalty programs, paired with live credit card transfer bonuses, My Wallet bookability checks, and 1-click pre-filled live search links to airline portals, Google Flights, PointsYeah, AwardTool, and Roame.
- **Credit Card Transfer Partner & Bonus Engine:** Real-time syncing of transfer ratios and active promotional transfer bonuses across major transferable currencies (`Chase UR`, `Amex MR`, `Capital One`, `Citi TYP`, `Bilt`, `Wells Fargo`, `Rove`, `U.S. Bank`), with an interactive Points Transfer Calculator and searchable Partner Matrix.
- **My Points Wallet:** Save credit card and airline mileage balances locally (`localStorage` + JSON import/export) to filter results by `Bookable with My Wallet` and see exact single-card, direct, or combined top-up calculations.
- **Explore Regions & Calendar Heatmap:** Multi-hub regional deal discovery (`EUR`, `TYO`, `ASA`, `CAR`, `LON`, `PAR`, `USA`, `MDE`, `OCE`, `SAM`) with per-cabin lowest points and a full monthly Availability Calendar Heatmap modal.
- **Flight Detail & CPP Calculator:** Segment-by-segment itinerary breakdown, seat/Wi-Fi amenities, transfer optimizer, and interactive Cents-Per-Point (`CPP`) calculator.
- **Optional Pro Mode:** Enter a **Seats.aero Pro Partner API** key in Settings (or `.env`) to unlock live cached Seats.aero inventory up to 365 days out.

## Requirements

- **Node.js `>= 12.13.0`** (uses only Node.js built-in modules — `npm install` is not required).

## Quick Start

```bash
# Start the web server (default port 3000)
npm start

# Run unit & live integration tests
npm test
```

Open `http://localhost:3000` in your browser.

### Optional Environment Variables

Copy `.env.example` to `.env` if you want to customize the port or configure a Seats.aero Pro key:

```env
PORT=3000
SEATS_AERO_API_KEY=
```

## Project Structure

- `server/index.js` — HTTP API & static file server (`/api/health`, `/api/capabilities`, `/api/programs`, `/api/airports`, `/api/search`, `/api/calendar`, `/api/explore`, `/api/flight/:flightRef`)
- `server/seatsClient.js` — Seats.aero MCP JSON-RPC & optional Partner API client with in-memory TTL caching
- `server/transferEngine.js` — Transfer bonus math, wallet affordability checks, CPP calculation, and daily heatmap aggregation
- `server/awardChartEngine.js` — 365-day published saver award charts & Haversine distance engine
- `server/programsData.js` — Airline/card metadata, metro & regional meta-codes, and deep-link URL builders
- `public/` — Zero-build SPA frontend (`index.html`, `styles.css`, `app.js`) with light & dark mode
- `tests/api.test.js` — Unit and live integration test suite
