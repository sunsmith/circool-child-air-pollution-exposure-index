import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet-draw'

/**
 * Mounts a Leaflet.Draw polygon tool imperatively inside a MapContainer.
 * When a polygon is drawn, calls onZoneDrawn(geojsonFeature).
 * drawActive: boolean — when true, programmatically activates draw mode.
 */
export default function DrawZone({ drawActive, onZoneDrawn, drawnZone }) {
  const map = useMap()
  const drawnItems = useRef(new L.FeatureGroup())
  const drawHandler = useRef(null)

  useEffect(() => {
    const fg = drawnItems.current
    map.addLayer(fg)

    // Listen for draw:created
    const onCreate = (e) => {
      fg.clearLayers()
      fg.addLayer(e.layer)
      const geojson = e.layer.toGeoJSON()
      onZoneDrawn(geojson)
    }

    map.on(L.Draw.Event.CREATED, onCreate)
    return () => {
      map.off(L.Draw.Event.CREATED, onCreate)
      map.removeLayer(fg)
    }
  }, [map, onZoneDrawn])

  // Start / stop draw mode
  useEffect(() => {
    if (drawActive) {
      drawHandler.current = new L.Draw.Polygon(map, {
        shapeOptions: {
          color: '#FFBF39',
          fillColor: '#FFBF39',
          fillOpacity: 0.15,
          weight: 2,
          dashArray: '6 4',
        },
        showArea: false,
        repeatMode: false,
      })
      drawHandler.current.enable()
    } else {
      if (drawHandler.current) {
        drawHandler.current.disable()
        drawHandler.current = null
      }
    }
  }, [drawActive, map])

  // Clear drawn layer when zone is cleared externally
  useEffect(() => {
    if (!drawnZone) {
      drawnItems.current.clearLayers()
    }
  }, [drawnZone])

  return null
}
