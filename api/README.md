# Circool FSI — REST API

A lightweight Node.js/Express REST API that serves the Circool Fuel Spend Intelligence dataset. Point it at any CSV that follows the [data format](../README.md#csv-column-reference) and all endpoints work automatically.

---

## Quick Start

```bash
cd api
npm install
npm run dev          # development (auto-restarts on file change)
npm start            # production
```

The server starts on **http://localhost:3001** by default.

---

## Configuration

Copy `.env.example` to `.env` and edit:

```env
PORT=3001
DATA_FILE=/absolute/path/to/your/facilities.csv
```

If `DATA_FILE` is not set, the API reads `../public/data.csv` (the dashboard demo dataset).

---

## Deploy

### Railway (recommended — free tier available)
1. Push this repo to GitHub
2. Create a new Railway project → "Deploy from GitHub repo"
3. Set the root directory to `api/`
4. Add `PORT` env variable (Railway sets this automatically)
5. Done — Railway gives you a public URL

### Render
1. New Web Service → connect repo
2. Root directory: `api`
3. Build command: `npm install`
4. Start command: `npm start`

### Fly.io
```bash
cd api
fly launch
fly deploy
```

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json .
RUN npm install --production
COPY . .
EXPOSE 3001
CMD ["node", "index.js"]
```

---

## Endpoints

Base URL: `https://your-deployment.com` (or `http://localhost:3001` locally)

---

### `GET /api/v1/health`

Service status and loaded facility count.

```bash
curl https://your-api/api/v1/health
```

```json
{
  "status": "ok",
  "version": "1.0.0",
  "facilities_loaded": 228,
  "timestamp": "2025-05-17T12:00:00.000Z"
}
```

---

### `GET /api/v1/facilities`

List facilities with optional filtering, sorting, and pagination.

**Query parameters**

| Param | Type | Description |
|-------|------|-------------|
| `band` | string | Filter by dependence band: `Very High` \| `High` \| `Medium` \| `Lower` |
| `type` | string | Filter by facility type: `Clinic` \| `School` \| `Maternity` \| `SME` \| `Household` |
| `lga` | string | Filter by LGA name (exact match) |
| `search` | string | Free-text search across name, neighbourhood, address |
| `sort` | string | Sort field (default: `avg_monthly_fuel_spend_ngn`) |
| `order` | string | `asc` or `desc` (default: `desc`) |
| `limit` | number | Max rows (default: `100`, max: `500`) |
| `offset` | number | Rows to skip for pagination (default: `0`) |

```bash
# All Very High band clinics, highest spend first
curl "https://your-api/api/v1/facilities?band=Very%20High&type=Clinic"

# Search by name
curl "https://your-api/api/v1/facilities?search=lagos+island"

# Page 2 (rows 100–199)
curl "https://your-api/api/v1/facilities?limit=100&offset=100"

# Sort by CO₂e ascending
curl "https://your-api/api/v1/facilities?sort=annual_co2e_tonnes&order=asc"
```

```json
{
  "total": 23,
  "limit": 100,
  "offset": 0,
  "data": [
    {
      "record_id": "FSI-001",
      "facility_name": "Isolo General Hospital",
      "facility_type": "Clinic",
      "lga": "Oshodi Isolo",
      "neighbourhood": "Isolo",
      "latitude": 6.5358,
      "longitude": 3.3175,
      "avg_monthly_fuel_spend_ngn": 487000,
      "dependence_band": "Very High",
      ...
    }
  ]
}
```

---

### `GET /api/v1/facilities/:id`

Fetch a single facility by its `record_id`.

```bash
curl https://your-api/api/v1/facilities/FSI-001
```

---

### `GET /api/v1/facilities/nearest`

Return the N facilities closest to a coordinate point. Accepts the same `band`, `type`, `lga` filters to narrow the search pool.

**Query parameters**

| Param | Type | Description |
|-------|------|-------------|
| `lat` | number | Decimal latitude **(required)** |
| `lng` | number | Decimal longitude **(required)** |
| `limit` | number | Number of results (default: `1`, max: `20`) |
| `band` / `type` / `lga` | string | Optional pre-filters |

```bash
# Nearest facility to Lagos Island
curl "https://your-api/api/v1/facilities/nearest?lat=6.4531&lng=3.3958"

# 5 nearest Very High band facilities
curl "https://your-api/api/v1/facilities/nearest?lat=6.55&lng=3.35&limit=5&band=Very%20High"
```

```json
{
  "query": { "lat": 6.4531, "lng": 3.3958, "limit": 1 },
  "total": 228,
  "data": [
    {
      "record_id": "FSI-042",
      "facility_name": "Marina Maternity Centre",
      "distance_km": 0.412,
      ...
    }
  ]
}
```

---

### `POST /api/v1/facilities/zone`

Return all facilities whose coordinates fall inside a GeoJSON polygon. Ideal for map-based zone queries.

**Body** (JSON):
```json
{
  "geojson": <GeoJSON Feature or Geometry of type Polygon>
}
```

Optional query params: `band`, `type`, `lga`, `sort`, `order`, `limit`, `offset`

```bash
curl -X POST https://your-api/api/v1/facilities/zone \
  -H "Content-Type: application/json" \
  -d '{
    "geojson": {
      "type": "Feature",
      "geometry": {
        "type": "Polygon",
        "coordinates": [[
          [3.30, 6.50],
          [3.40, 6.50],
          [3.40, 6.60],
          [3.30, 6.60],
          [3.30, 6.50]
        ]]
      }
    }
  }'
```

```json
{
  "total": 14,
  "limit": 100,
  "offset": 0,
  "data": [ ... ]
}
```

> **Tip:** The dashboard's "Draw Zone" button produces exactly this GeoJSON format — you can copy the polygon from the UI and send it directly to this endpoint.

---

### `GET /api/v1/summary`

Aggregate statistics for the full dataset (or a filtered subset).

**Query parameters:** `band`, `type`, `lga` (same as `/facilities`)

```bash
# Overall summary
curl https://your-api/api/v1/summary

# Summary for Ikeja LGA only
curl "https://your-api/api/v1/summary?lga=Ikeja"
```

```json
{
  "total_facilities": 228,
  "total_monthly_spend_ngn": 72286000,
  "total_annual_spend_ngn": 867432000,
  "total_annual_co2e_tonnes": 1721.8,
  "total_children_served": 48200,
  "total_litres_per_month": 214050,
  "by_band": {
    "Very High": { "count": 52, "total_monthly_spend_ngn": 29800000 },
    "High":      { "count": 71, "total_monthly_spend_ngn": 22100000 },
    "Medium":    { "count": 68, "total_monthly_spend_ngn": 14200000 },
    "Lower":     { "count": 37, "total_monthly_spend_ngn":  6186000 }
  },
  "by_type": {
    "SME":       { "count": 87, "total_monthly_spend_ngn": 26100000 },
    "Household": { "count": 73, "total_monthly_spend_ngn": 18250000 },
    ...
  }
}
```

---

### `GET /api/v1/lgas`

Per-LGA aggregate breakdown, sorted by total monthly spend.

```bash
curl https://your-api/api/v1/lgas
```

```json
{
  "total": 6,
  "data": [
    {
      "lga": "Oshodi Isolo",
      "facility_count": 52,
      "total_monthly_spend_ngn": 18200000,
      "total_annual_co2e_tonnes": 412.3,
      "children_served": 14200
    },
    ...
  ]
}
```

---

### `GET /api/v1/bands`

Summary counts and spend per dependence band.

```bash
curl https://your-api/api/v1/bands
```

---

### `POST /api/v1/reload`

Hot-reload the CSV from disk without restarting the server. Useful when you update `data.csv` on a running instance.

```bash
curl -X POST https://your-api/api/v1/reload
```

```json
{ "message": "Reloaded 312 facilities", "timestamp": "2025-05-17T14:30:00.000Z" }
```

---

## Connecting the Dashboard to This API

By default the dashboard reads `public/data.csv` directly in the browser. To point it at this API instead, edit `src/hooks/useCSVData.js` and replace the PapaParse download with a `fetch` call:

```js
// src/hooks/useCSVData.js
import { useState, useEffect } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export function useCSVData() {
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    fetch(`${API}/api/v1/facilities?limit=500`)
      .then(r => r.json())
      .then(j => { setData(j.data); setLoading(false) })
      .catch(e => { setError(e); setLoading(false) })
  }, [])

  return { data, loading, error }
}
```

Then set `VITE_API_URL=https://your-api-url` in your frontend `.env`.

---

## Rate Limiting

The API applies a limit of **200 requests per 15 minutes per IP** to prevent abuse. For higher limits, self-host and remove or adjust the `express-rate-limit` configuration in `index.js`.

---

## Data Format

See the [CSV Column Reference](../README.md#csv-column-reference) in the main README. The API reads any CSV that matches that schema — swap `DATA_FILE` to point at your own data.

---

## License

[MIT](../LICENSE)
