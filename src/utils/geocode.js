/**
 * Geocoding via OpenStreetMap Nominatim (free, no API key required).
 * Drop-in replacement: swap the fetch URL for Google Geocoding API if a key is available.
 */

const NOMINATIM = 'https://nominatim.openstreetmap.org/search'

export async function geocodeAddress(rawQuery) {
  const query = rawQuery.trim()
  if (!query) throw new Error('Address is empty')

  // Append Lagos, Nigeria context if not already present
  const fullQuery = /nigeria|lagos/i.test(query) ? query : `${query}, Lagos, Nigeria`

  const url = `${NOMINATIM}?q=${encodeURIComponent(fullQuery)}&format=json&limit=1&countrycodes=ng`
  const res = await fetch(url, {
    headers: { 'Accept-Language': 'en', 'User-Agent': 'Circool-FSI-Dashboard/1.0' },
  })
  if (!res.ok) throw new Error(`Geocode request failed: ${res.status}`)
  const json = await res.json()
  if (!json.length) throw new Error(`No results found for "${rawQuery}"`)

  return {
    lat: parseFloat(json[0].lat),
    lng: parseFloat(json[0].lon),
    displayName: json[0].display_name,
  }
}

/** Haversine distance in km between two lat/lng points */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Find the nearest record in `data` to the given lat/lng */
export function nearestFacility(lat, lng, data) {
  if (!data.length) return null
  return data.reduce((best, row) => {
    const d = haversineKm(lat, lng, row.latitude, row.longitude)
    return d < best.dist ? { ...row, dist: d } : best
  }, { ...data[0], dist: haversineKm(lat, lng, data[0].latitude, data[0].longitude) })
}
