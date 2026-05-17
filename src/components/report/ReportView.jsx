import { useMemo } from 'react'

const BAND_COLOUR = {
  'Very High': 'text-red-600',
  'High':      'text-orange-500',
  'Medium':    'text-yellow-600',
  'Lower':     'text-green-600',
}
const FACILITY_ICON = {Clinic:'🏥',School:'🏫',Maternity:'🤱',SME:'🏢',Household:'🏠'}

export default function ReportView({ data }) {
  const now = new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' })

  const byLGA = useMemo(() => {
    const map = {}
    data.forEach(r => {
      if (!map[r.lga]) map[r.lga] = {
        lga: r.lga, band: r.dependence_band, count: 0,
        totalSpend: 0, totalCO2e: 0, totalChildren: 0, gensets: r.gensets_owned,
      }
      map[r.lga].count       += 1
      map[r.lga].totalSpend  += r.avg_monthly_fuel_spend_ngn || 0
      map[r.lga].totalCO2e   += r.annual_co2e_tonnes || 0
      map[r.lga].totalChildren += r.children_served || 0
    })
    return Object.values(map).sort((a,b) => b.totalSpend - a.totalSpend)
  }, [data])

  const totalSpend    = useMemo(() => data.reduce((s,r) => s+(r.avg_monthly_fuel_spend_ngn||0), 0), [data])
  const totalCO2e     = useMemo(() => data.reduce((s,r) => s+(r.annual_co2e_tonnes||0), 0).toFixed(1), [data])
  const totalChildren = useMemo(() => data.reduce((s,r) => s+(r.children_served||0), 0), [data])
  const topRisk       = useMemo(() => [...data].sort((a,b) => (b.exposure_priority_score||0)-(a.exposure_priority_score||0)).slice(0,5), [data])
  const topEmitters   = useMemo(() => [...data].sort((a,b) => b.annual_co2e_tonnes-a.annual_co2e_tonnes).slice(0,5), [data])

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-4">

      {/* Print button */}
      <div className="flex justify-end gap-3 print:hidden">
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 bg-navy text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-navy/90 transition-colors shadow"
        >
          🖨 Print / Save PDF
        </button>
        <button
          onClick={() => {
            const csv = [
              ['LGA','Dependence Band','Gensets Owned','Facilities','Monthly Spend (NGN)','Annual CO2e (t)','Children at Risk'],
              ...byLGA.map(r => [r.lga, r.band, r.gensets, r.count, r.totalSpend, r.totalCO2e.toFixed(1), r.totalChildren]),
            ].map(row => row.join(',')).join('\n')
            const blob = new Blob([csv], { type: 'text/csv' })
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
            a.download = `circool-fsi-report-${Date.now()}.csv`; a.click()
          }}
          className="flex items-center gap-2 bg-white border border-gray-200 text-navy text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-gray-50 transition-colors shadow-sm"
        >
          ⬇ Export CSV
        </button>
      </div>

      {/* Report content */}
      <div className="bg-white rounded-2xl shadow-sm print:shadow-none">

        {/* Report header */}
        <div className="bg-navy rounded-t-2xl px-8 py-6 flex items-center justify-between print:rounded-none">
          <div className="flex items-center gap-4">
            <img src="/circool-logo-white.png" alt="Circool" className="h-10 object-contain" />
            <div>
              <p className="text-white/60 text-xs uppercase tracking-widest">Intelligence Report</p>
              <h1 className="text-white text-xl font-bold">Fuel Spend Intelligence — Lagos</h1>
            </div>
          </div>
          <div className="text-right">
            <p className="text-white/60 text-xs">Generated</p>
            <p className="text-gold font-semibold text-sm">{now}</p>
            <p className="text-white/40 text-xs mt-0.5">Powered by Solarcorp Technologies</p>
          </div>
        </div>

        <div className="px-8 py-6 space-y-8">

          {/* Executive Summary */}
          <section>
            <h2 className="text-base font-bold text-navy border-b border-gray-200 pb-2 mb-4">Executive Summary</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {[
                { label: 'Facilities Tracked', value: data.length.toString() },
                { label: 'Total Monthly Spend', value: '₦' + (totalSpend/1_000_000).toFixed(1) + 'M' },
                { label: 'Annual CO₂ Emissions', value: totalCO2e + ' tCO₂e' },
                { label: 'Children at Risk', value: totalChildren.toLocaleString() },
              ].map(k => (
                <div key={k.label} className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">{k.label}</p>
                  <p className="text-2xl font-bold text-navy">{k.value}</p>
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">
              This report presents Circool's Fuel Spend Intelligence findings across {data.length} facilities
              in {byLGA.length} Lagos Local Government Areas. Generator dependence remains critically high in
              Oshodi Isolo and Alimosho, which together account for the largest share of fuel expenditure and
              carbon emissions. These LGAs represent Priority 1 (P1) intervention targets, particularly given
              the density of child-serving facilities (clinics, schools, maternity homes) operating on
              generator power. Collective monthly fuel spend stands at ₦{(totalSpend/1_000_000).toFixed(1)}M,
              translating to <strong>{totalCO2e} tonnes of CO₂e annually</strong> — a significant and avoidable
              emissions burden driven by grid unreliability.
            </p>
          </section>

          {/* LGA Performance Table */}
          <section>
            <h2 className="text-base font-bold text-navy border-b border-gray-200 pb-2 mb-4">LGA Performance Rankings</h2>
            <div className="overflow-auto rounded-lg border border-gray-200 text-xs">
              <table className="w-full text-left">
                <thead className="bg-navy text-white uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">LGA</th>
                    <th className="px-4 py-3">Band</th>
                    <th className="px-4 py-3 text-right">Gensets (2024)</th>
                    <th className="px-4 py-3 text-right">Facilities</th>
                    <th className="px-4 py-3 text-right">Monthly Spend</th>
                    <th className="px-4 py-3 text-right">Annual CO₂e</th>
                    <th className="px-4 py-3 text-right">Children at Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {byLGA.map((row, i) => (
                    <tr key={row.lga} className={`border-b border-gray-100 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                      <td className="px-4 py-3 font-semibold text-navy">{row.lga}</td>
                      <td className={`px-4 py-3 font-bold text-xs ${BAND_COLOUR[row.band]||'text-gray-600'}`}>{row.band}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{(row.gensets||0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{row.count}</td>
                      <td className="px-4 py-3 text-right font-semibold">₦{row.totalSpend.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600">{row.totalCO2e.toFixed(1)} t</td>
                      <td className="px-4 py-3 text-right text-gray-600">{row.totalChildren.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Top Risk + Top Emitters */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section>
              <h2 className="text-base font-bold text-navy border-b border-gray-200 pb-2 mb-4">Top Priority Facilities</h2>
              <div className="space-y-2">
                {topRisk.map((row, i) => (
                  <div key={row.record_id||i} className="flex items-start gap-3 p-3 bg-red-50/50 border border-red-100 rounded-xl">
                    <div className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{i+1}</div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy truncate">
                        {FACILITY_ICON[row.facility_type]} {row.facility_name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{row.street_address}</p>
                      <div className="flex gap-3 mt-1 text-xs">
                        <span className="text-gray-500">Score: <strong className="text-red-600">{row.exposure_priority_score}</strong></span>
                        <span className="text-gray-500">₦{(row.avg_monthly_fuel_spend_ngn||0).toLocaleString()}/mo</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-navy border-b border-gray-200 pb-2 mb-4">Highest CO₂ Emitters</h2>
              <div className="space-y-2">
                {topEmitters.map((row, i) => (
                  <div key={row.record_id||i} className="flex items-start gap-3 p-3 bg-orange-50/50 border border-orange-100 rounded-xl">
                    <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{i+1}</div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy truncate">
                        {FACILITY_ICON[row.facility_type]} {row.facility_name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{row.street_address}</p>
                      <div className="flex gap-3 mt-1 text-xs">
                        <span className="font-bold text-orange-600">{row.annual_co2e_tonnes} tCO₂e/yr</span>
                        <span className="text-gray-500">{row.lga}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Recommendations */}
          <section>
            <h2 className="text-base font-bold text-navy border-b border-gray-200 pb-2 mb-4">Recommendations</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { n:'1', title:'Prioritise P1 LGAs', body:'Deploy solar + storage at Oshodi Isolo and Alimosho first. With 501k and 473k gensets respectively, these LGAs represent the largest fuel cost and emission reduction opportunity.', color:'border-red-400 bg-red-50/30' },
                { n:'2', title:'Target Child-Serving Facilities', body:'Clinics, schools and maternity homes account for the highest per-facility spend and directly impact children\'s health. These should receive financing priority under the UNICEF mandate.', color:'border-gold bg-yellow-50/30' },
                { n:'3', title:'Activate Carbon Credits', body:`With ${totalCO2e} tCO₂e of annual emissions across the mapped facilities, Circool\'s solar transition pipeline is eligible for Verra/Gold Standard carbon credit certification — a significant revenue layer.`, color:'border-green-400 bg-green-50/30' },
              ].map(r => (
                <div key={r.n} className={`border-l-4 rounded-xl p-4 ${r.color}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-5 h-5 bg-navy text-white rounded-full flex items-center justify-center text-xs font-bold">{r.n}</span>
                    <p className="text-sm font-bold text-navy">{r.title}</p>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{r.body}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Footer */}
          <div className="border-t border-gray-100 pt-4 text-xs text-gray-400 flex justify-between">
            <span>Circool · Fuel Spend Intelligence · Powered by Solarcorp Technologies</span>
            <span>Data is illustrative · Base: ₦1,350/L · 2.68 kg CO₂e/L</span>
          </div>
        </div>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body { background: white !important; }
          .print\\:hidden { display: none !important; }
          .print\\:shadow-none { box-shadow: none !important; }
          .sticky { position: static !important; }
        }
      `}</style>
    </div>
  )
}
