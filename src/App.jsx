import { useMemo, useState, useRef, useEffect } from 'react'
import * as turf from '@turf/turf'
import { useCSVData } from './hooks/useCSVData'
import Header from './components/Header'
import NavBar from './components/NavBar'
import SummaryBand from './components/SummaryBand'
import FuelMap from './components/FuelMap'
import RankedTable from './components/RankedTable'
import SpendBarChart from './components/SpendBarChart'
import ComingSoonPanel from './components/ComingSoonPanel'
import AddressSearch from './components/AddressSearch'
import FacilityPanel from './components/FacilityPanel'
import CSVUpload from './components/CSVUpload'
import AnalyticsView from './components/analytics/AnalyticsView'
import ReportView from './components/report/ReportView'

const BASE_FUEL_PRICE = 1350
const BAND_OPTIONS = ['All', 'Very High', 'High', 'Medium', 'Lower']
const TYPE_OPTIONS  = ['All', 'Clinic', 'School', 'Maternity', 'SME', 'Household']
const BAND_STYLE = {
  'Very High': 'bg-red-100 text-red-700 border-red-300',
  'High':      'bg-orange-100 text-orange-700 border-orange-300',
  'Medium':    'bg-yellow-100 text-yellow-700 border-yellow-300',
  'Lower':     'bg-green-100 text-green-700 border-green-300',
  'All':       'bg-navy text-white border-navy',
}
const TYPE_ICON = {All:'⚡',Clinic:'🏥',School:'🏫',Maternity:'🤱',SME:'🏢',Household:'🏠'}

function SectionCard({ title, children, action }) {
  return (
    <section className="bg-white rounded-2xl shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-navy uppercase tracking-wide">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export default function App() {
  const { data: csvData, loading, error } = useCSVData('/data.csv')

  const [view, setView]                         = useState('dashboard')
  const [filterBand, setFilterBand]             = useState('All')
  const [filterType, setFilterType]             = useState('All')
  const [fuelPrice, setFuelPrice]               = useState(BASE_FUEL_PRICE)
  const [selectedNeighbourhood, setSelected]    = useState(null)
  const [selectedFacility, setSelectedFacility] = useState(null)
  const [addressGeo, setAddressGeo]             = useState(null)
  const [drawnZone, setDrawnZone]               = useState(null)
  const [drawActive, setDrawActive]             = useState(false)
  const [uploadedData, setUploadedData]         = useState(null)
  const [showUpload, setShowUpload]             = useState(false)

  const tableRef = useRef(null)

  // Restore uploaded data from sessionStorage on mount
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('circool_data')
      if (stored) setUploadedData(JSON.parse(stored))
    } catch {}
  }, [])

  const data = uploadedData ?? csvData

  const adjustSpend = (base) => Math.round(base * (fuelPrice / BASE_FUEL_PRICE))

  const filteredData = useMemo(() => {
    let d = data
    if (filterBand !== 'All') d = d.filter(r => r.dependence_band === filterBand)
    if (filterType !== 'All') d = d.filter(r => r.facility_type  === filterType)
    return d
  }, [data, filterBand, filterType])

  const adjustedData = useMemo(() =>
    filteredData.map(r => ({ ...r, avg_monthly_fuel_spend_ngn: adjustSpend(r.avg_monthly_fuel_spend_ngn) })),
    [filteredData, fuelPrice] // eslint-disable-line react-hooks/exhaustive-deps
  )

  // Zone-filtered data — used for map, table, and chart when a drawn zone is active
  const zoneFilteredData = useMemo(() => {
    if (!drawnZone) return adjustedData
    return adjustedData.filter(r => {
      try {
        return turf.booleanPointInPolygon([r.longitude, r.latitude], drawnZone)
      } catch { return false }
    })
  }, [adjustedData, drawnZone])

  const activeData = zoneFilteredData

  const totalHouseholds = useMemo(() => activeData.reduce((s,r) => s+(r.household_count||0), 0), [activeData])
  const totalSpend      = useMemo(() => activeData.reduce((s,r) => s+(r.avg_monthly_fuel_spend_ngn||0), 0), [activeData])
  const totalCO2e       = useMemo(() => data.reduce((s,r) => s+(r.annual_co2e_tonnes||0), 0).toFixed(1), [data])
  const highestDepArea  = useMemo(() =>
    data.reduce((max,r) => (r.generator_dependence_score||0) > max.score
      ? { name: r.neighbourhood, score: r.generator_dependence_score } : max,
      { name:'', score:-Infinity }),
    [data])

  const sorted = useMemo(() =>
    [...activeData].sort((a,b) => b.avg_monthly_fuel_spend_ngn - a.avg_monthly_fuel_spend_ngn),
    [activeData])

  const top10 = useMemo(() => sorted.slice(0,10), [sorted])

  // Zone summary stats
  const zoneSpend = useMemo(() => activeData.reduce((s,r) => s+(r.avg_monthly_fuel_spend_ngn||0), 0), [activeData])
  const zoneCO2e  = useMemo(() => activeData.reduce((s,r) => s+(r.annual_co2e_tonnes||0), 0).toFixed(1), [activeData])

  const handleSelect = (row) => {
    if (!row) {
      setSelectedFacility(null)
      setSelected(null)
      return
    }
    setSelectedFacility(row)
    setSelected(row.neighbourhood)
    if (tableRef.current) {
      const el = tableRef.current.querySelector(`[data-neighbourhood="${row.neighbourhood}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  const handleAddressResult = (res) => {
    setAddressGeo(res.geo)
    if (res.facility) setSelected(res.facility.neighbourhood)
  }

  const handleDataLoaded = (rows) => {
    setUploadedData(rows)
    try { sessionStorage.setItem('circool_data', JSON.stringify(rows)) } catch {}
    setSelectedFacility(null)
    setSelected(null)
    setDrawnZone(null)
    setDrawActive(false)
  }

  const clearUploadedData = () => {
    setUploadedData(null)
    try { sessionStorage.removeItem('circool_data') } catch {}
  }

  const handleZoneDrawn = (geojson) => {
    setDrawnZone(geojson)
    setDrawActive(false)
  }

  if (loading) return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-navy font-medium">Loading fuel spend data…</p>
      </div>
    </div>
  )

  if (error) return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="bg-white border-2 border-red-200 rounded-2xl p-8 max-w-md text-center shadow">
        <div className="text-4xl mb-3">⚠️</div>
        <h2 className="text-navy font-bold text-lg mb-2">Data Load Failed</h2>
        <p className="text-gray-500 text-sm mb-4">Could not load <code className="bg-gray-100 px-1 rounded">public/data.csv</code>.</p>
        <p className="text-red-500 text-xs font-mono bg-red-50 p-2 rounded">{error.message}</p>
      </div>
    </div>
  )

  const priceChange = ((fuelPrice - BASE_FUEL_PRICE) / BASE_FUEL_PRICE * 100).toFixed(0)

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <Header />
      <NavBar view={view} setView={setView} />

      {/* ── DASHBOARD VIEW ── */}
      {view === 'dashboard' && (
        <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">

          {/* Address search */}
          <AddressSearch
            data={data}
            onResult={handleAddressResult}
            onClear={() => { setAddressGeo(null); setSelected(null) }}
          />

          {/* Controls bar */}
          <div className="bg-white rounded-2xl shadow-sm px-5 py-4 space-y-3">
            <div className="flex flex-wrap items-center gap-4">

              {/* Band filter */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Band</span>
                {BAND_OPTIONS.map(b => (
                  <button key={b} onClick={() => setFilterBand(b)}
                    className={`text-xs font-semibold px-3 py-1 rounded-full border transition-all ${
                      filterBand === b
                        ? (b==='All' ? BAND_STYLE.All : BAND_STYLE[b]+' ring-2 ring-offset-1 ring-current')
                        : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                    }`}>{b}</button>
                ))}
              </div>

              <div className="hidden sm:block h-6 w-px bg-gray-200" />

              {/* Type filter */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Type</span>
                {TYPE_OPTIONS.map(t => (
                  <button key={t} onClick={() => setFilterType(t)}
                    className={`text-xs font-semibold px-3 py-1 rounded-full border transition-all ${
                      filterType === t
                        ? 'bg-navy text-white border-navy ring-2 ring-offset-1 ring-navy'
                        : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                    }`}>{TYPE_ICON[t]} {t}</button>
                ))}
              </div>

              {/* Right-side controls */}
              <div className="ml-auto flex items-center gap-2">
                {uploadedData && (
                  <span className="flex items-center gap-1.5 text-xs bg-green-50 border border-green-200 text-green-700 font-semibold px-2.5 py-1 rounded-full">
                    Custom data · {uploadedData.length} facilities
                    <button onClick={clearUploadedData} className="text-green-500 hover:text-green-800 font-bold leading-none ml-0.5">✕</button>
                  </span>
                )}
                <button
                  onClick={() => setShowUpload(true)}
                  className="text-xs font-semibold px-3 py-1.5 bg-navy text-white rounded-full hover:bg-navy/80 transition-colors flex items-center gap-1.5"
                >
                  📂 Upload Data
                </button>
              </div>
            </div>

            {/* Fuel price slider */}
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest whitespace-nowrap">Fuel Price / L</span>
              <input type="range" min={900} max={2500} step={50} value={fuelPrice}
                onChange={e => setFuelPrice(Number(e.target.value))}
                className="flex-1 max-w-xs accent-brand cursor-pointer" />
              <div className="min-w-[100px]">
                <span className="text-sm font-bold text-navy">₦{fuelPrice.toLocaleString()}/L</span>
                <span className={`ml-2 text-xs font-semibold ${Number(priceChange)>0?'text-red-500':Number(priceChange)<0?'text-green-600':'text-gray-400'}`}>
                  {Number(priceChange)>0?'+':''}{priceChange}%
                </span>
              </div>
              <div className="ml-auto hidden lg:flex items-center gap-1.5 text-xs text-gray-400">
                Showing <span className="font-semibold text-navy">{activeData.length}</span> of
                <span className="font-semibold text-navy">{data.length}</span> facilities
              </div>
            </div>
          </div>

          {/* Summary */}
          <SummaryBand
            totalHouseholds={totalHouseholds}
            totalSpend={totalSpend}
            neighbourhoods={activeData.length}
            highestDepArea={highestDepArea}
            totalCO2e={totalCO2e}
          />

          {/* Map + Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard
              title="⚡ Generator Dependence Map"
              action={
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setDrawActive(v => !v)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                      drawActive
                        ? 'bg-gold text-navy border-gold'
                        : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
                    }`}
                  >
                    ✏ {drawActive ? 'Drawing…' : 'Draw Zone'}
                  </button>
                  {drawnZone && (
                    <button
                      onClick={() => { setDrawnZone(null); setDrawActive(false) }}
                      className="text-xs font-semibold px-2.5 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-full hover:bg-red-100 transition-colors"
                    >
                      ✕ Clear Zone
                    </button>
                  )}
                </div>
              }
            >
              {/* Zone info bar */}
              {drawnZone && (
                <div className="mb-3 px-3 py-2 bg-gold/10 border border-gold/30 rounded-lg text-xs font-semibold text-navy flex items-center gap-3 flex-wrap">
                  <span>📍 Zone: <strong>{activeData.length}</strong> facilities</span>
                  <span className="text-gold">·</span>
                  <span>₦{zoneSpend.toLocaleString()}/mo</span>
                  <span className="text-gold">·</span>
                  <span>{zoneCO2e} tCO₂e/yr</span>
                </div>
              )}
              <FuelMap
                data={zoneFilteredData}
                selectedNeighbourhood={selectedNeighbourhood}
                onSelect={handleSelect}
                addressGeo={addressGeo}
                drawActive={drawActive}
                onZoneDrawn={handleZoneDrawn}
                drawnZone={drawnZone}
              />
            </SectionCard>

            <SectionCard title="📊 Facilities Ranked by Fuel Spend">
              <div ref={tableRef}>
                <RankedTable
                  data={sorted}
                  selectedNeighbourhood={selectedNeighbourhood}
                  onSelect={handleSelect}
                />
              </div>
            </SectionCard>
          </div>

          {/* Bar chart */}
          <SectionCard
            title="🏆 Top 10 Facilities — Avg Monthly Spend"
            action={fuelPrice !== BASE_FUEL_PRICE && (
              <span className="text-xs bg-gold/20 text-navy font-semibold px-2 py-1 rounded-lg">
                @ ₦{fuelPrice.toLocaleString()}/L
              </span>
            )}
          >
            <SpendBarChart data={top10} />
          </SectionCard>

          <ComingSoonPanel />

          <footer className="text-center text-xs text-gray-400 pb-6">
            Circool · Fuel Spend Intelligence &nbsp;|&nbsp; Powered by Solarcorp Technologies &nbsp;|&nbsp;
            Base: ₦1,350/L · 2.68 kg CO₂e/L · Source: Circool FSI Workbook
          </footer>
        </main>
      )}

      {/* ── ANALYTICS VIEW ── */}
      {view === 'analytics' && <AnalyticsView data={data} />}

      {/* ── REPORT VIEW ── */}
      {view === 'report' && <ReportView data={data} />}

      {/* ── FACILITY DEEP-DIVE PANEL ── */}
      {selectedFacility && (
        <FacilityPanel
          facility={selectedFacility}
          onClose={() => setSelectedFacility(null)}
          allData={data}
        />
      )}

      {/* ── CSV UPLOAD MODAL ── */}
      {showUpload && (
        <CSVUpload
          onDataLoaded={handleDataLoaded}
          onClose={() => setShowUpload(false)}
        />
      )}
    </div>
  )
}
