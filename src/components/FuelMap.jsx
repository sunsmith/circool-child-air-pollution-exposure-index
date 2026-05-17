import { useMemo } from 'react'
import { MapContainer, TileLayer, CircleMarker, Tooltip, Marker, Popup, Polygon, useMap } from 'react-leaflet'
import L from 'leaflet'
import DrawZone from './DrawZone'

const BAND_COLOUR = {
  'Very High': '#ef4444',
  'High':      '#f97316',
  'Medium':    '#facc15',
  'Lower':     '#22c55e',
}
const LEGEND = [
  { label: 'Very High', color: '#ef4444' },
  { label: 'High',      color: '#f97316' },
  { label: 'Medium',    color: '#facc15' },
  { label: 'Lower',     color: '#22c55e' },
]
const FACILITY_ICON = { Clinic:'🏥', School:'🏫', Maternity:'🤱', SME:'🏢', Household:'🏠' }

function PulsingMarker({ position, label }) {
  const icon = L.divIcon({
    className: '',
    html: `<div style="width:18px;height:18px;background:#162038;border:3px solid #FFBF39;border-radius:50%;animation:pulse 1.5s ease-out infinite;"></div>`,
    iconSize: [18, 18], iconAnchor: [9, 9],
  })
  return <Marker position={position} icon={icon}><Popup>{label}</Popup></Marker>
}

function FlyTo({ center }) {
  const map = useMap()
  useMemo(() => { if (center) map.flyTo(center, 15, { duration: 1.2 }) }, [center, map]) // eslint-disable-line
  return null
}

/** Convert GeoJSON polygon coordinates to Leaflet latlng array */
function geojsonToLatLngs(geojson) {
  if (!geojson?.geometry?.coordinates?.[0]) return []
  return geojson.geometry.coordinates[0].map(([lng, lat]) => [lat, lng])
}

export default function FuelMap({ data, selectedNeighbourhood, onSelect, addressGeo, drawActive, onZoneDrawn, drawnZone }) {
  const center = useMemo(() => {
    if (!data.length) return [6.55, 3.35]
    return [
      data.reduce((s, r) => s + r.latitude, 0) / data.length,
      data.reduce((s, r) => s + r.longitude, 0) / data.length,
    ]
  }, [data])

  const zoneLatLngs = useMemo(() => geojsonToLatLngs(drawnZone), [drawnZone])

  return (
    <div className="relative">
      <style>{`@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(22,32,56,.5)}70%{box-shadow:0 0 0 14px rgba(22,32,56,0)}100%{box-shadow:0 0 0 0 rgba(22,32,56,0)}}`}</style>

      {data.length === 0 ? (
        <div className="h-[480px] flex items-center justify-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <p className="text-gray-400 text-sm">No data matches the current filter</p>
        </div>
      ) : (
        <MapContainer center={center} zoom={11} className="h-[480px] w-full rounded-xl z-0" scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Address search marker */}
          {addressGeo && (
            <>
              <FlyTo center={[addressGeo.lat, addressGeo.lng]} />
              <PulsingMarker position={[addressGeo.lat, addressGeo.lng]} label={addressGeo.displayName} />
            </>
          )}

          {/* Drawn zone polygon overlay */}
          {zoneLatLngs.length > 0 && (
            <Polygon
              positions={zoneLatLngs}
              pathOptions={{ color: '#FFBF39', fillColor: '#FFBF39', fillOpacity: 0.12, weight: 2, dashArray: '6 4' }}
            />
          )}

          {/* Draw zone tool */}
          <DrawZone drawActive={drawActive} onZoneDrawn={onZoneDrawn} drawnZone={drawnZone} />

          {/* Facility markers */}
          {data.map((row) => {
            const isSelected = selectedNeighbourhood === row.neighbourhood
            const fill = BAND_COLOUR[row.dependence_band] || '#94a3b8'
            return (
              <CircleMarker
                key={row.record_id || row.facility_name + row.latitude}
                center={[row.latitude, row.longitude]}
                radius={isSelected ? 13 : 7}
                pathOptions={{
                  fillColor: fill,
                  color: isSelected ? '#162038' : '#fff',
                  weight: isSelected ? 2.5 : 1,
                  fillOpacity: isSelected ? 1 : 0.82,
                }}
                eventHandlers={{ click: () => onSelect && onSelect(row) }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <div className="text-sm min-w-[200px]">
                    <p className="font-bold text-navy">{FACILITY_ICON[row.facility_type]} {row.facility_name || row.neighbourhood}</p>
                    <p className="text-gray-400 text-xs mt-0.5 mb-1.5">{row.street_address || row.neighbourhood}</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
                      <span className="text-gray-500">Monthly Spend</span>
                      <span className="font-semibold text-navy text-right">₦{(row.avg_monthly_fuel_spend_ngn||0).toLocaleString()}</span>
                      <span className="text-gray-500">Annual CO₂e</span>
                      <span className="font-semibold text-navy text-right">{row.annual_co2e_tonnes} t</span>
                      <span className="text-gray-500">Band</span>
                      <span className="font-semibold text-right" style={{ color: fill }}>{row.dependence_band}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1.5">Click to open deep-dive →</p>
                  </div>
                </Tooltip>
              </CircleMarker>
            )
          })}
        </MapContainer>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md text-xs">
        <p className="text-gray-500 font-semibold mb-1.5 uppercase tracking-wide text-[10px]">Dependence Band</p>
        {LEGEND.map(({ label, color }) => (
          <div key={label} className="flex items-center gap-1.5 mb-1">
            <span className="inline-block w-3 h-3 rounded-full border border-white/60 shadow-sm" style={{ backgroundColor: color }} />
            <span className="text-gray-600">{label}</span>
          </div>
        ))}
      </div>

      {/* Draw hint */}
      {drawActive && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-gold text-navy text-xs font-bold px-3 py-1.5 rounded-full shadow-lg animate-pulse">
          ✏ Click to place points · Double-click to close polygon
        </div>
      )}
    </div>
  )
}
