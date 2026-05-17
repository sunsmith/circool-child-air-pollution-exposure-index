import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, ScatterChart, Scatter, ZAxis,
} from 'recharts'

const FACILITY_COLOURS = {
  Clinic:    '#2563EB',
  School:    '#FFBF39',
  Maternity: '#8b5cf6',
  SME:       '#f97316',
  Household: '#94a3b8',
}
const BAND_COLOURS = {
  'Very High': '#ef4444',
  'High':      '#f97316',
  'Medium':    '#facc15',
  'Lower':     '#22c55e',
}
const FACILITY_ICON = {Clinic:'🏥',School:'🏫',Maternity:'🤱',SME:'🏢',Household:'🏠'}

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5">
      <h3 className="text-sm font-bold text-navy mb-4 uppercase tracking-wide">{title}</h3>
      {children}
    </div>
  )
}

const NairaTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-navy text-white px-3 py-2 rounded-lg shadow text-xs">
      <p className="font-semibold mb-0.5">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color || '#FFBF39' }}>
          {p.name}: {typeof p.value === 'number' && p.name?.includes('₦')
            ? '₦' + p.value.toLocaleString()
            : p.name?.includes('CO') ? p.value + ' t' : p.value.toLocaleString()}
        </p>
      ))}
    </div>
  )
}

export default function AnalyticsView({ data }) {
  // ── By LGA ──────────────────────────────────────────────────────────
  const byLGA = useMemo(() => {
    const map = {}
    data.forEach(r => {
      if (!map[r.lga]) map[r.lga] = { lga: r.lga, totalSpend: 0, totalCO2e: 0, count: 0, children: 0 }
      map[r.lga].totalSpend += r.avg_monthly_fuel_spend_ngn || 0
      map[r.lga].totalCO2e  += r.annual_co2e_tonnes || 0
      map[r.lga].count      += 1
      map[r.lga].children   += r.children_served || 0
    })
    return Object.values(map).sort((a, b) => b.totalSpend - a.totalSpend)
  }, [data])

  // ── By Facility Type ────────────────────────────────────────────────
  const byType = useMemo(() => {
    const map = {}
    data.forEach(r => {
      if (!map[r.facility_type]) map[r.facility_type] = { type: r.facility_type, count: 0, totalSpend: 0, totalCO2e: 0 }
      map[r.facility_type].count      += 1
      map[r.facility_type].totalSpend += r.avg_monthly_fuel_spend_ngn || 0
      map[r.facility_type].totalCO2e  += r.annual_co2e_tonnes || 0
    })
    return Object.values(map).sort((a, b) => b.totalSpend - a.totalSpend)
  }, [data])

  // ── Top CO2e emitters ───────────────────────────────────────────────
  const topCO2 = useMemo(() =>
    [...data].sort((a, b) => b.annual_co2e_tonnes - a.annual_co2e_tonnes).slice(0, 10),
    [data]
  )

  // ── Children served totals ──────────────────────────────────────────
  const totalChildren = useMemo(() => data.reduce((s, r) => s + (r.children_served || 0), 0), [data])
  const totalCO2e     = useMemo(() => data.reduce((s, r) => s + (r.annual_co2e_tonnes || 0), 0).toFixed(1), [data])
  const totalSpend    = useMemo(() => data.reduce((s, r) => s + (r.avg_monthly_fuel_spend_ngn || 0), 0), [data])
  const avgScore      = useMemo(() => (data.reduce((s,r) => s + (r.exposure_priority_score||0), 0) / (data.length||1)).toFixed(0), [data])

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">

      {/* KPI bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Monthly Spend', value: '₦' + (totalSpend/1_000_000).toFixed(1) + 'M', sub: 'across all facilities', color: 'border-brand' },
          { label: 'Annual CO₂ Emissions', value: totalCO2e + ' tCO₂e', sub: 'from generator use', color: 'border-red-400' },
          { label: 'Children at Risk', value: totalChildren.toLocaleString(), sub: 'served by generator-dep. facilities', color: 'border-gold' },
          { label: 'Avg Priority Score', value: avgScore + '/100', sub: 'exposure risk index', color: 'border-purple-400' },
        ].map(k => (
          <div key={k.label} className={`bg-white rounded-2xl shadow-sm p-5 border-l-4 ${k.color}`}>
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">{k.label}</p>
            <p className="text-2xl font-bold text-navy">{k.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* LGA spend + CO2e comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="📊 Monthly Spend by LGA">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byLGA} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
              <XAxis type="number" tickFormatter={v => '₦'+(v/1000).toFixed(0)+'k'} tick={{ fill:'#6b7280', fontSize:10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="lga" width={100} tick={{ fill:'#374151', fontSize:11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<NairaTooltip />} cursor={{ fill:'rgba(37,99,235,0.05)' }} />
              <Bar dataKey="totalSpend" name="Monthly ₦" radius={[0,6,6,0]} maxBarSize={24}>
                {byLGA.map(d => <Cell key={d.lga} fill={BAND_COLOURS[d.lga === 'Oshodi Isolo' || d.lga === 'Alimosho' ? 'Very High' : d.lga === 'Lagos Island' ? 'Lower' : 'High'] || '#2563EB'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="☁️ Annual CO₂e Emissions by LGA">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byLGA} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
              <XAxis type="number" tickFormatter={v => v.toFixed(0)+'t'} tick={{ fill:'#6b7280', fontSize:10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="lga" width={100} tick={{ fill:'#374151', fontSize:11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<NairaTooltip />} cursor={{ fill:'rgba(239,68,68,0.05)' }} />
              <Bar dataKey="totalCO2e" name="CO₂e (t)" fill="#ef4444" radius={[0,6,6,0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Facility type breakdown + children count */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="🏗 Facility Type Distribution">
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={180} height={180}>
              <PieChart>
                <Pie data={byType} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={80} innerRadius={46}>
                  {byType.map(d => <Cell key={d.type} fill={FACILITY_COLOURS[d.type] || '#94a3b8'} />)}
                </Pie>
                <Tooltip formatter={(v, name) => [v + ' facilities', name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 flex-1">
              {byType.map(d => (
                <div key={d.type} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: FACILITY_COLOURS[d.type] }} />
                    <span className="text-sm text-gray-700">{FACILITY_ICON[d.type]} {d.type}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-navy">{d.count}</span>
                    <span className="text-xs text-gray-400 ml-1">({((d.count/data.length)*100).toFixed(0)}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="👶 Children Served by Facility Type">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={byType.filter(d => d.type !== 'SME' && d.type !== 'Household')}
              margin={{ left: 8, right: 16, top: 4, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="type" tick={{ fill:'#374151', fontSize:11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:'#6b7280', fontSize:10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<NairaTooltip />} />
              <Bar dataKey="count" name="Facilities" fill="#162038" radius={[6,6,0,0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
          <p className="text-center text-sm text-gray-500 mt-2">
            <span className="font-bold text-navy">{totalChildren.toLocaleString()}</span> children served by generator-dependent facilities
          </p>
        </Card>
      </div>

      {/* Top CO2e emitters */}
      <Card title="🔥 Top 10 CO₂e Emitters">
        <div className="overflow-auto rounded-lg border border-gray-100 text-xs">
          <table className="w-full text-left">
            <thead className="bg-navy text-white uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5 w-8">#</th>
                <th className="px-4 py-2.5">Facility</th>
                <th className="px-4 py-2.5">LGA</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5 text-right">Annual CO₂e</th>
                <th className="px-4 py-2.5 text-right">Annual Spend</th>
                <th className="px-4 py-2.5 text-right">Children</th>
              </tr>
            </thead>
            <tbody>
              {topCO2.map((row, i) => (
                <tr key={row.record_id || i}
                  className={`border-b border-gray-100 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                  <td className="px-4 py-2.5 text-gray-400 font-mono">{i+1}</td>
                  <td className="px-4 py-2.5 font-semibold text-navy max-w-[180px] truncate">
                    {FACILITY_ICON[row.facility_type]} {row.facility_name}
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{row.lga}</td>
                  <td className="px-4 py-2.5 text-gray-600">{row.facility_type}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="font-bold text-red-600">{row.annual_co2e_tonnes}</span>
                    <span className="text-gray-400 ml-0.5">tCO₂e</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-gray-700">
                    ₦{(row.annual_fuel_spend_ngn||0).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right text-gray-600">{(row.children_served||0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  )
}
