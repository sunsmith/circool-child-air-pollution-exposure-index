import { useState } from 'react'
import { geocodeAddress, nearestFacility } from '../utils/geocode'

const FACILITY_ICON = {
  Clinic:    '🏥',
  School:    '🏫',
  Maternity: '🤱',
  SME:       '🏢',
  Household: '🏠',
}

const BAND_STYLE = {
  'Very High': 'bg-red-100 text-red-700 border-red-300',
  'High':      'bg-orange-100 text-orange-700 border-orange-300',
  'Medium':    'bg-yellow-100 text-yellow-700 border-yellow-300',
  'Lower':     'bg-green-100 text-green-700 border-green-300',
}

export default function AddressSearch({ data, onResult, onClear }) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true); setError(null); setResult(null)
    try {
      const geo = await geocodeAddress(query)
      const facility = nearestFacility(geo.lat, geo.lng, data)
      const res = { geo, facility }
      setResult(res)
      onResult && onResult(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setQuery(''); setResult(null); setError(null)
    onClear && onClear()
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">📍</span>
        <h2 className="text-base font-semibold text-navy">Address Lookup</h2>
        <span className="text-xs bg-blue-50 text-brand border border-brand/20 px-2 py-0.5 rounded-full font-medium">
          Geocoded via OpenStreetMap
        </span>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder='e.g. 15 Inabere Street Lagos Island'
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand transition"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="bg-brand text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Searching…
            </span>
          ) : 'Search'}
        </button>
        {result && (
          <button
            type="button"
            onClick={handleClear}
            className="text-gray-400 hover:text-gray-600 px-2 transition-colors"
          >
            ✕
          </button>
        )}
      </form>

      {error && (
        <p className="mt-3 text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">
          ⚠ {error} — Try adding more detail, e.g. "Lagos Island" or the LGA name.
        </p>
      )}

      {result && (
        <div className="mt-4 flex flex-col sm:flex-row gap-4">
          {/* Geocoded address */}
          <div className="flex-1 bg-blue-50/60 border border-brand/15 rounded-xl p-3.5">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Geocoded Location</p>
            <p className="text-sm text-navy font-medium leading-snug">{result.geo.displayName}</p>
            <p className="text-xs text-gray-400 mt-1 font-mono">
              {result.geo.lat.toFixed(5)}, {result.geo.lng.toFixed(5)}
            </p>
          </div>

          {/* Nearest facility */}
          {result.facility && (
            <div className="flex-1 bg-navy/5 border border-navy/10 rounded-xl p-3.5">
              <div className="flex items-start justify-between mb-1">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Nearest Circool Facility
                  <span className="ml-1.5 font-normal text-gray-400">
                    ({result.facility.dist < 1
                      ? Math.round(result.facility.dist * 1000) + 'm'
                      : result.facility.dist.toFixed(1) + 'km'} away)
                  </span>
                </p>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${BAND_STYLE[result.facility.dependence_band] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                  {result.facility.dependence_band}
                </span>
              </div>
              <p className="text-sm font-bold text-navy">
                {FACILITY_ICON[result.facility.facility_type]} {result.facility.facility_name}
              </p>
              <p className="text-xs text-gray-500 mt-0.5 mb-2">{result.facility.street_address}</p>
              <div className="grid grid-cols-3 gap-2 mt-2">
                <div>
                  <p className="text-xs text-gray-400">Monthly Spend</p>
                  <p className="text-sm font-bold text-navy">₦{result.facility.avg_monthly_fuel_spend_ngn?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Annual CO₂e</p>
                  <p className="text-sm font-bold text-navy">{result.facility.annual_co2e_tonnes} t</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Priority Score</p>
                  <p className="text-sm font-bold text-navy">{result.facility.exposure_priority_score}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
