import { useEffect, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const BAND_COLOUR = {
  'Very High': '#ef4444',
  'High':      '#f97316',
  'Medium':    '#facc15',
  'Lower':     '#22c55e',
}
const BAND_STYLE = {
  'Very High': 'bg-red-100 text-red-700',
  'High':      'bg-orange-100 text-orange-700',
  'Medium':    'bg-yellow-100 text-yellow-700',
  'Lower':     'bg-green-100 text-green-700',
}
const FACILITY_ICON = { Clinic:'🏥', School:'🏫', Maternity:'🤱', SME:'🏢', Household:'🏠' }
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun']

/** Deterministic pseudo-random from a string seed */
function seededRand(seed, i) {
  const h = [...(seed + i)].reduce((a, c) => Math.imul(31, a) + c.charCodeAt(0) | 0, 0)
  return Math.abs(h % 100) / 100
}

export default function FacilityPanel({ facility: f, onClose, allData }) {
  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  // Simulated 6-month spend trend (stable per record_id)
  const trendData = useMemo(() => {
    if (!f) return []
    const base = f.avg_monthly_fuel_spend_ngn || 0
    return MONTHS.map((month, i) => ({
      month,
      spend: Math.round(base * (0.82 + seededRand(f.record_id || f.facility_name, i) * 0.36)),
    }))
  }, [f])

  // CO₂e gauge — compare vs LGA average
  const lgaMax = useMemo(() => {
    if (!allData || !f) return f?.annual_co2e_tonnes || 1
    const lga = allData.filter(r => r.lga === f.lga)
    return Math.max(...lga.map(r => r.annual_co2e_tonnes || 0))
  }, [allData, f])

  const lgaAvg = useMemo(() => {
    if (!allData || !f) return f?.annual_co2e_tonnes || 1
    const lga = allData.filter(r => r.lga === f.lga)
    return lga.reduce((s, r) => s + (r.annual_co2e_tonnes || 0), 0) / (lga.length || 1)
  }, [allData, f])

  if (!f) return null

  // Solar savings
  const monthlySavings   = Math.round((f.avg_monthly_fuel_spend_ngn || 0) * 0.80)
  const annualSavings    = monthlySavings * 12
  const systemKwp        = Math.max(1, Math.round((f.litres_per_month || 0) / 148))
  const systemCostNGN    = systemKwp * 600000
  const paybackMonths    = monthlySavings > 0 ? Math.round(systemCostNGN / monthlySavings) : 0

  const co2ePct  = lgaMax > 0 ? Math.min(100, ((f.annual_co2e_tonnes || 0) / lgaMax) * 100) : 0
  const vsAvg    = lgaAvg > 0 ? (((f.annual_co2e_tonnes || 0) - lgaAvg) / lgaAvg * 100).toFixed(0) : 0

  const isChildFacility = ['Clinic', 'School', 'Maternity'].includes(f.facility_type)

  const whatsappText = encodeURIComponent(
    `*Circool FSI — ${f.facility_name}*\n` +
    `📍 ${f.street_address}\n` +
    `⚡ Band: ${f.dependence_band}\n` +
    `💰 Monthly Spend: ₦${(f.avg_monthly_fuel_spend_ngn||0).toLocaleString()}\n` +
    `☁️ Annual CO₂e: ${f.annual_co2e_tonnes} tCO₂e\n` +
    `☀️ Est. Solar Savings: ₦${monthlySavings.toLocaleString()}/mo\n` +
    `⏱ Payback: ${paybackMonths} months`
  )

  const bandFill = BAND_COLOUR[f.dependence_band] || '#94a3b8'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-[420px] max-w-full bg-white shadow-2xl z-50 overflow-y-auto flex flex-col">

        {/* Header */}
        <div className="bg-navy px-5 py-4 flex-shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">{FACILITY_ICON[f.facility_type]}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${BAND_STYLE[f.dependence_band] || 'bg-gray-100 text-gray-600'}`}>
                  {f.dependence_band}
                </span>
                <span className="text-xs text-white/50 bg-white/10 px-2 py-0.5 rounded-full">{f.facility_type}</span>
              </div>
              <h2 className="text-white font-bold text-base leading-snug">{f.facility_name}</h2>
              <p className="text-white/60 text-xs mt-0.5">{f.lga} LGA &nbsp;·&nbsp; Score {f.exposure_priority_score}</p>
            </div>
            <button onClick={onClose} className="text-white/60 hover:text-white text-xl leading-none flex-shrink-0 mt-0.5">✕</button>
          </div>
          <p className="text-white/50 text-xs mt-2">📍 {f.street_address}</p>
        </div>

        <div className="flex-1 overflow-y-auto">

          {/* Spend Overview */}
          <div className="px-5 py-4 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Fuel Spend Overview</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Monthly Spend',   value: '₦' + (f.avg_monthly_fuel_spend_ngn||0).toLocaleString() },
                { label: 'Annual Spend',    value: '₦' + (f.annual_fuel_spend_ngn||0).toLocaleString() },
                { label: 'Litres / Month',  value: (f.litres_per_month||0).toLocaleString() + ' L' },
                { label: 'Weekly Spend',    value: '₦' + (f.weekly_fuel_spend_ngn||0).toLocaleString() },
              ].map(k => (
                <div key={k.label} className="bg-slate-50 rounded-xl p-3">
                  <p className="text-[10px] text-gray-400 mb-0.5">{k.label}</p>
                  <p className="text-sm font-bold text-navy">{k.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 6-Month Trend */}
          <div className="px-5 py-4 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">6-Month Spend Trend</p>
            <ResponsiveContainer width="100%" height={110}>
              <BarChart data={trendData} margin={{ top: 0, right: 4, left: 4, bottom: 0 }}>
                <XAxis dataKey="month" tick={{ fill:'#6b7280', fontSize:10 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(v) => ['₦' + v.toLocaleString(), 'Spend']}
                  contentStyle={{ fontSize: 11, borderRadius: 8 }}
                />
                <Bar dataKey="spend" radius={[4,4,0,0]} maxBarSize={32}>
                  {trendData.map((_, i) => (
                    <Cell key={i} fill={i === 5 ? bandFill : bandFill + '80'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* CO₂e Gauge */}
          <div className="px-5 py-4 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">CO₂e Emissions</p>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xl font-bold text-navy">{f.annual_co2e_tonnes} <span className="text-sm font-normal text-gray-400">tCO₂e/yr</span></span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${Number(vsAvg) > 0 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                {Number(vsAvg) > 0 ? '▲' : '▼'} {Math.abs(Number(vsAvg))}% vs LGA avg
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${co2ePct}%`, backgroundColor: bandFill }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-gray-400 mt-1">
              <span>0</span>
              <span>LGA max: {lgaMax.toFixed(1)} t</span>
            </div>
          </div>

          {/* Solar Savings */}
          <div className="px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">☀️ Solar Savings Estimate</p>
              <span className="text-[10px] text-brand bg-blue-50 border border-brand/20 px-1.5 py-0.5 rounded font-medium">80% displacement</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Monthly Savings',   value: '₦' + monthlySavings.toLocaleString(), accent: true },
                { label: 'Annual Savings',    value: '₦' + annualSavings.toLocaleString(),  accent: true },
                { label: 'Est. System Size',  value: systemKwp + ' kWp' },
                { label: 'Payback Period',    value: paybackMonths + ' months' },
              ].map(k => (
                <div key={k.label} className={`rounded-xl p-3 ${k.accent ? 'bg-green-50 border border-green-200' : 'bg-slate-50'}`}>
                  <p className="text-[10px] text-gray-400 mb-0.5">{k.label}</p>
                  <p className={`text-sm font-bold ${k.accent ? 'text-green-700' : 'text-navy'}`}>{k.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Children at Risk — child facilities only */}
          {isChildFacility && f.children_served > 0 && (
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">👶 Children at Risk</p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                <p className="text-2xl font-bold text-navy">{f.children_served.toLocaleString()}</p>
                <p className="text-xs text-gray-500 mt-0.5">children served by this generator-dependent {f.facility_type.toLowerCase()}</p>
              </div>
            </div>
          )}

          {/* CTAs */}
          <div className="px-5 py-5 space-y-2.5">
            <button
              onClick={() => alert(`✅ ${f.facility_name} added to your pipeline!\n\nPipeline Kanban view coming soon.`)}
              className="w-full bg-brand text-white font-semibold text-sm py-2.5 rounded-xl hover:bg-blue-700 transition-colors"
            >
              + Add to Pipeline
            </button>
            <a
              href={`https://wa.me/?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-green-500 text-white font-semibold text-sm py-2.5 rounded-xl hover:bg-green-600 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.122.554 4.113 1.523 5.84L.057 23.882l6.221-1.434A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.368l-.36-.214-3.713.856.939-3.616-.235-.373A9.818 9.818 0 1121.818 12 9.818 9.818 0 0112 21.818z"/></svg>
              Share via WhatsApp
            </a>
          </div>

        </div>
      </div>
    </>
  )
}
