import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { readFileSync, existsSync } from 'fs'
import { parse } from 'csv-parse/sync'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import * as turf from '@turf/turf'

const __dirname = dirname(fileURLToPath(import.meta.url))

const PORT      = process.env.PORT      || 3001
const DATA_FILE = process.env.DATA_FILE
  ? resolve(process.env.DATA_FILE)
  : resolve(__dirname, '../public/data.csv')

// ── Data loader ────────────────────────────────────────────────────────────────

function loadData() {
  if (!existsSync(DATA_FILE)) {
    console.error(`[FSI] Data file not found: ${DATA_FILE}`)
    return []
  }
  const raw = readFileSync(DATA_FILE, 'utf-8')
  const rows = parse(raw, { columns: true, cast: true, skip_empty_lines: true })
  console.log(`[FSI] Loaded ${rows.length} facilities from ${DATA_FILE}`)
  return rows
}

let facilities = loadData()

// ── Helpers ────────────────────────────────────────────────────────────────────

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function applyFilters(data, q) {
  let d = data
  if (q.band   && q.band   !== 'All') d = d.filter(r => r.dependence_band === q.band)
  if (q.type   && q.type   !== 'All') d = d.filter(r => r.facility_type   === q.type)
  if (q.lga    && q.lga    !== 'All') d = d.filter(r => r.lga             === q.lga)
  if (q.search) {
    const s = q.search.toLowerCase()
    d = d.filter(r =>
      (r.facility_name   || '').toLowerCase().includes(s) ||
      (r.neighbourhood   || '').toLowerCase().includes(s) ||
      (r.street_address  || '').toLowerCase().includes(s)
    )
  }
  return d
}

function applySortAndPage(data, q) {
  const SORTABLE = [
    'avg_monthly_fuel_spend_ngn', 'annual_fuel_spend_ngn', 'annual_co2e_tonnes',
    'exposure_priority_score', 'generator_dependence_score', 'litres_per_month',
  ]
  const sort  = SORTABLE.includes(q.sort) ? q.sort : 'avg_monthly_fuel_spend_ngn'
  const order = q.order === 'asc' ? 1 : -1
  const sorted = [...data].sort((a, b) => ((a[sort] || 0) - (b[sort] || 0)) * order)

  const limit  = Math.min(Math.max(parseInt(q.limit  || 100), 1), 500)
  const offset = Math.max(parseInt(q.offset || 0), 0)

  return {
    total:  sorted.length,
    limit,
    offset,
    data:   sorted.slice(offset, offset + limit),
  }
}

// ── App ────────────────────────────────────────────────────────────────────────

const app = express()

app.use(cors())
app.use(express.json({ limit: '2mb' }))

// Rate limiter — 200 req / 15 min per IP
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please slow down.' },
}))

// ── Routes ─────────────────────────────────────────────────────────────────────

/**
 * GET /api/v1/health
 * Returns service status and loaded facility count.
 */
app.get('/api/v1/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    facilities_loaded: facilities.length,
    data_file: DATA_FILE,
    timestamp: new Date().toISOString(),
  })
})

/**
 * POST /api/v1/reload
 * Hot-reload the CSV from disk without restarting the server.
 * Useful when you update data.csv on a running instance.
 */
app.post('/api/v1/reload', (_req, res) => {
  facilities = loadData()
  res.json({ message: `Reloaded ${facilities.length} facilities`, timestamp: new Date().toISOString() })
})

/**
 * GET /api/v1/facilities
 * List facilities with optional filtering, sorting, and pagination.
 *
 * Query params:
 *   band    - "Very High" | "High" | "Medium" | "Lower"
 *   type    - "Clinic" | "School" | "Maternity" | "SME" | "Household"
 *   lga     - LGA name (exact match)
 *   search  - free-text search across name, neighbourhood, address
 *   sort    - field to sort by (default: avg_monthly_fuel_spend_ngn)
 *   order   - "asc" | "desc" (default: desc)
 *   limit   - max rows (default: 100, max: 500)
 *   offset  - rows to skip (default: 0)
 */
app.get('/api/v1/facilities', (req, res) => {
  const filtered = applyFilters(facilities, req.query)
  res.json(applySortAndPage(filtered, req.query))
})

/**
 * GET /api/v1/facilities/nearest
 * Return the N facilities closest to a lat/lng point.
 * IMPORTANT: this route must be declared before /:id
 *
 * Query params:
 *   lat    - decimal latitude  (required)
 *   lng    - decimal longitude (required)
 *   limit  - number of results (default: 1, max: 20)
 *   band / type / lga - optional pre-filters
 */
app.get('/api/v1/facilities/nearest', (req, res) => {
  const lat   = parseFloat(req.query.lat)
  const lng   = parseFloat(req.query.lng)
  const limit = Math.min(Math.max(parseInt(req.query.limit || 1), 1), 20)

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: '`lat` and `lng` query params are required and must be numbers.' })
  }

  const filtered = applyFilters(facilities, req.query)
  const ranked = filtered
    .map(r => ({ ...r, distance_km: parseFloat(haversineKm(lat, lng, r.latitude, r.longitude).toFixed(3)) }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, limit)

  res.json({ query: { lat, lng, limit }, total: filtered.length, data: ranked })
})

/**
 * GET /api/v1/facilities/:id
 * Fetch a single facility by its record_id.
 */
app.get('/api/v1/facilities/:id', (req, res) => {
  const f = facilities.find(r => String(r.record_id) === req.params.id)
  if (!f) return res.status(404).json({ error: `Facility with record_id "${req.params.id}" not found.` })
  res.json(f)
})

/**
 * POST /api/v1/facilities/zone
 * Return all facilities whose coordinates fall inside a GeoJSON polygon.
 *
 * Body (JSON):
 *   { "geojson": <GeoJSON Feature or Geometry of type Polygon/MultiPolygon> }
 *
 * Optional query params: band, type, lga, sort, order, limit, offset
 */
app.post('/api/v1/facilities/zone', (req, res) => {
  const { geojson } = req.body
  if (!geojson) {
    return res.status(400).json({
      error: 'Request body must include a `geojson` field containing a GeoJSON Polygon Feature or Geometry.',
    })
  }

  try {
    const filtered = applyFilters(facilities, req.query)
    const inside = filtered.filter(r => {
      try {
        return turf.booleanPointInPolygon([r.longitude, r.latitude], geojson)
      } catch {
        return false
      }
    })
    res.json(applySortAndPage(inside, req.query))
  } catch (err) {
    res.status(400).json({ error: 'Invalid GeoJSON.', detail: err.message })
  }
})

/**
 * GET /api/v1/summary
 * Aggregate stats for the (optionally filtered) dataset.
 *
 * Query params: band, type, lga (same as /facilities)
 */
app.get('/api/v1/summary', (req, res) => {
  const d = applyFilters(facilities, req.query)

  const totalSpend    = d.reduce((s, r) => s + (r.avg_monthly_fuel_spend_ngn || 0), 0)
  const totalAnnual   = d.reduce((s, r) => s + (r.annual_fuel_spend_ngn      || 0), 0)
  const totalCO2e     = d.reduce((s, r) => s + (r.annual_co2e_tonnes         || 0), 0)
  const totalChildren = d.reduce((s, r) => s + (r.children_served            || 0), 0)
  const totalLitres   = d.reduce((s, r) => s + (r.litres_per_month           || 0), 0)

  const byBand = {}
  for (const band of ['Very High', 'High', 'Medium', 'Lower']) {
    const group = d.filter(r => r.dependence_band === band)
    byBand[band] = {
      count: group.length,
      total_monthly_spend_ngn: group.reduce((s, r) => s + (r.avg_monthly_fuel_spend_ngn || 0), 0),
    }
  }

  const byType = {}
  for (const r of d) {
    const t = r.facility_type || 'Unknown'
    if (!byType[t]) byType[t] = { count: 0, total_monthly_spend_ngn: 0 }
    byType[t].count++
    byType[t].total_monthly_spend_ngn += r.avg_monthly_fuel_spend_ngn || 0
  }

  res.json({
    total_facilities:           d.length,
    total_monthly_spend_ngn:    totalSpend,
    total_annual_spend_ngn:     totalAnnual,
    total_annual_co2e_tonnes:   parseFloat(totalCO2e.toFixed(2)),
    total_children_served:      totalChildren,
    total_litres_per_month:     totalLitres,
    by_band:                    byBand,
    by_type:                    byType,
  })
})

/**
 * GET /api/v1/lgas
 * Per-LGA aggregate breakdown, sorted by total monthly spend descending.
 */
app.get('/api/v1/lgas', (req, res) => {
  const map = {}
  for (const r of facilities) {
    const lga = r.lga || 'Unknown'
    if (!map[lga]) {
      map[lga] = {
        lga,
        facility_count:           0,
        total_monthly_spend_ngn:  0,
        total_annual_co2e_tonnes: 0,
        children_served:          0,
      }
    }
    map[lga].facility_count++
    map[lga].total_monthly_spend_ngn  += r.avg_monthly_fuel_spend_ngn || 0
    map[lga].total_annual_co2e_tonnes += r.annual_co2e_tonnes         || 0
    map[lga].children_served          += r.children_served            || 0
  }

  const data = Object.values(map)
    .sort((a, b) => b.total_monthly_spend_ngn - a.total_monthly_spend_ngn)
    .map(r => ({ ...r, total_annual_co2e_tonnes: parseFloat(r.total_annual_co2e_tonnes.toFixed(2)) }))

  res.json({ total: data.length, data })
})

/**
 * GET /api/v1/bands
 * Summary counts and spend per dependence band.
 */
app.get('/api/v1/bands', (_req, res) => {
  const bands = ['Very High', 'High', 'Medium', 'Lower']
  const data = bands.map(band => {
    const group = facilities.filter(r => r.dependence_band === band)
    return {
      band,
      facility_count:          group.length,
      total_monthly_spend_ngn: group.reduce((s, r) => s + (r.avg_monthly_fuel_spend_ngn || 0), 0),
      total_annual_co2e_tonnes: parseFloat(
        group.reduce((s, r) => s + (r.annual_co2e_tonnes || 0), 0).toFixed(2)
      ),
    }
  })
  res.json({ data })
})

// ── 404 catch-all ──────────────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found.',
    endpoints: [
      'GET  /api/v1/health',
      'GET  /api/v1/facilities',
      'GET  /api/v1/facilities/:id',
      'GET  /api/v1/facilities/nearest?lat=&lng=',
      'POST /api/v1/facilities/zone',
      'GET  /api/v1/summary',
      'GET  /api/v1/lgas',
      'GET  /api/v1/bands',
      'POST /api/v1/reload',
    ],
  })
})

// ── Start ──────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`Circool FSI API  →  http://localhost:${PORT}`)
  console.log(`Health check     →  http://localhost:${PORT}/api/v1/health`)
})
