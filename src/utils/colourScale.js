/**
 * Maps a value in [min, max] to a CSS rgb colour on a
 * green → yellow → orange → red heat scale.
 */
export function getColourForSpend(value, min, max) {
  if (max === min) return '#22c55e'
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)))

  const stops = [
    { t: 0.00, r: 34,  g: 197, b: 94  }, // green
    { t: 0.33, r: 250, g: 204, b: 21  }, // yellow
    { t: 0.66, r: 249, g: 115, b: 22  }, // orange
    { t: 1.00, r: 239, g: 68,  b: 68  }, // red
  ]

  let lo = stops[0], hi = stops[stops.length - 1]
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i].t && t <= stops[i + 1].t) {
      lo = stops[i]
      hi = stops[i + 1]
      break
    }
  }

  const range = hi.t - lo.t
  const frac  = range === 0 ? 0 : (t - lo.t) / range
  const r = Math.round(lo.r + frac * (hi.r - lo.r))
  const g = Math.round(lo.g + frac * (hi.g - lo.g))
  const b = Math.round(lo.b + frac * (hi.b - lo.b))

  return `rgb(${r},${g},${b})`
}

/**
 * Returns a Tailwind class string for a dependence score badge.
 * Assumes score is 0–1 or 0–100; detects range automatically.
 */
export function getDependenceBadgeClass(score) {
  const normalised = score > 1 ? score / 100 : score
  if (normalised < 0.25) return 'bg-green-100 text-green-800'
  if (normalised < 0.50) return 'bg-yellow-100 text-yellow-800'
  if (normalised < 0.75) return 'bg-orange-100 text-orange-800'
  return 'bg-red-100 text-red-800'
}
