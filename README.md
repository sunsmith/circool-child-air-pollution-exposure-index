# Circool — Fuel Spend Intelligence Dashboard

An open-source, single-page intelligence dashboard for mapping and analysing generator fuel dependency across facilities and communities. Built with React + Vite, Leaflet, Recharts, and Tailwind CSS. No backend required — everything runs in the browser from a CSV file.

Originally developed for Lagos, Nigeria by [Solarcorp Technologies / Circool](https://circool.io), and open-sourced for any city, country, or organisation to adapt.

---

## What it does

- **Interactive map** — plots facilities colour-coded by fuel dependence band (Very High → Lower)
- **Draw Zone Analysis** — draw a polygon on the map to filter all data to that area
- **Facility Deep-Dive Panel** — click any marker or table row to see full spend breakdown, 6-month trend, CO₂e gauge, and solar savings estimate
- **CSV Upload** — drag-and-drop your own data to replace the demo dataset (persists across page refreshes via sessionStorage)
- **Address Search** — geocode any street address and highlight the nearest facility
- **Fuel Price Slider** — model spend at different fuel prices in real time
- **Band & Type Filters** — filter by dependence band or facility type
- **Analytics View** — LGA comparisons, facility type breakdown, top emitters
- **Report View** — printable / PDF-exportable executive report with rankings and recommendations

---

## Live Demo

> Deploy your own in one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/sunsmith/circool-child-air-pollution-exposure-index)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/sunsmith/circool-child-air-pollution-exposure-index)

---

## Getting Started

### Prerequisites
- Node.js 18 or later
- npm 9 or later

### Install & run

```bash
git clone https://github.com/sunsmith/circool-child-air-pollution-exposure-index.git
cd circool-fsi-dashboard
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Build for production

```bash
npm run build
npm run preview   # optional local preview of the built output
```

The `dist/` folder is a fully static site — drop it on any web host (Netlify, Vercel, GitHub Pages, S3, etc.).

---

## Using Your Own Data

### Option A — Replace the demo CSV (permanent)

Swap out `public/data.csv` with your own file. The dashboard loads it on startup.

### Option B — Upload at runtime (temporary)

Click **📂 Upload Data** in the controls bar, drag-and-drop your CSV, and confirm. The data persists in `sessionStorage` for the browser session. Click the green **Custom data · N facilities ✕** chip to revert to demo data.

### CSV Column Reference

| Column | Required | Type | Description |
|--------|----------|------|-------------|
| `neighbourhood` | ✅ | string | Area / zone name |
| `latitude` | ✅ | number | Decimal degrees |
| `longitude` | ✅ | number | Decimal degrees |
| `avg_monthly_fuel_spend_ngn` | ✅ | number | Average monthly fuel spend (local currency) |
| `dependence_band` | ✅ | string | `Very High` \| `High` \| `Medium` \| `Lower` |
| `facility_name` | recommended | string | Human-readable name |
| `facility_type` | recommended | string | `Clinic` \| `School` \| `Maternity` \| `SME` \| `Household` |
| `lga` | recommended | string | Local government / district name |
| `street_address` | recommended | string | Full street address |
| `annual_fuel_spend_ngn` | optional | number | Annual spend |
| `weekly_fuel_spend_ngn` | optional | number | Weekly spend |
| `litres_per_month` | optional | number | Fuel volume consumed per month |
| `annual_co2e_tonnes` | optional | number | Annual CO₂ equivalent (tonnes) |
| `children_served` | optional | number | Children served (shown for Clinic/School/Maternity) |
| `generator_dependence_score` | optional | number | 0–100 dependence score |
| `exposure_priority_score` | optional | number | 0–100 priority/risk score |
| `gensets_owned` | optional | number | Number of generators |
| `household_count` | optional | number | Households in catchment area |
| `record_id` | optional | string | Unique row identifier |

A complete example is at [`public/data.csv`](public/data.csv).

### Adapting currency and units

The dashboard renders `₦` (Nigerian Naira) and CO₂e in tonnes. To adapt for another currency or unit system, search for `₦` in `src/` and replace with your symbol, and adjust the CO₂e calculation constant in `src/hooks/useCSVData.js` if needed.

---

## Project Structure

```
circool-fsi-dashboard/
├── public/
│   ├── data.csv                 # Demo dataset (replace with your own)
│   ├── circool-logo-white.png   # Header logo (replace with yours)
│   └── favicon.svg
├── src/
│   ├── App.jsx                  # Root component — all state lives here
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── NavBar.jsx
│   │   ├── SummaryBand.jsx      # KPI cards at top of dashboard
│   │   ├── FuelMap.jsx          # Leaflet map with markers and zone overlay
│   │   ├── DrawZone.jsx         # Leaflet-draw polygon tool
│   │   ├── RankedTable.jsx      # Sortable facility table
│   │   ├── SpendBarChart.jsx    # Top-10 horizontal bar chart
│   │   ├── FacilityPanel.jsx    # Slide-in deep-dive panel
│   │   ├── CSVUpload.jsx        # Drag-and-drop CSV upload modal
│   │   ├── AddressSearch.jsx    # Geocoded address search
│   │   ├── ComingSoonPanel.jsx
│   │   ├── analytics/
│   │   │   └── AnalyticsView.jsx
│   │   └── report/
│   │       └── ReportView.jsx
│   ├── hooks/
│   │   └── useCSVData.js        # PapaParse CSV loader
│   └── utils/
│       ├── colourScale.js       # Band colour helpers
│       └── geocode.js           # Nominatim geocoding + haversine
```

---

## Tech Stack

| Library | Version | Purpose |
|---------|---------|---------|
| React | 19 | UI framework |
| Vite | 8 | Build tool / dev server |
| Tailwind CSS | 3 | Utility-first styling |
| react-leaflet | 5 | Interactive map |
| leaflet-draw | 1 | Polygon draw tool |
| @turf/turf | 7 | Point-in-polygon zone filtering |
| Recharts | 3 | Bar charts and visualisations |
| PapaParse | 5 | CSV parsing |

Geocoding uses the free [OpenStreetMap Nominatim API](https://nominatim.org/) — no API key required.

---

## REST API

A companion Node.js/Express API is included in the [`api/`](api/) directory. It serves the same CSV dataset over HTTP so external tools, mobile apps, or other dashboards can plug into the data.

```bash
cd api && npm install && npm run dev
# → http://localhost:3001
```

**Endpoints:**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/health` | Service status |
| GET | `/api/v1/facilities` | List facilities (filter, sort, paginate) |
| GET | `/api/v1/facilities/:id` | Single facility by record_id |
| GET | `/api/v1/facilities/nearest?lat=&lng=` | Nearest facility to a coordinate |
| POST | `/api/v1/facilities/zone` | Facilities inside a GeoJSON polygon |
| GET | `/api/v1/summary` | Aggregate stats |
| GET | `/api/v1/lgas` | Per-LGA breakdown |
| GET | `/api/v1/bands` | Per-band breakdown |

See the full [API README](api/README.md) for request/response examples, deployment guides (Railway, Render, Fly.io, Docker), and how to connect the dashboard to it.

---

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

Ideas for extensions:
- Add more facility types and icons
- Build a pipeline Kanban board (the "Add to Pipeline" CTA is already stubbed)
- Connect a real database (Supabase, Firebase) instead of CSV
- Add user authentication for multi-org deployments
- Internationalise currency and units via a config file
- Add time-series support (monthly CSV uploads with date column)
- Build a mobile-responsive layout

---

## License

[MIT](LICENSE) — free to use, modify, and distribute. Attribution appreciated but not required.

---

## Acknowledgements

Built by [Solarcorp Technologies](https://circool.io) to support clean-energy transition intelligence in sub-Saharan Africa. Data model and solar savings methodology developed in collaboration with field teams across Lagos, Nigeria.

Map tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
