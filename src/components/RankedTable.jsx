const BAND_STYLE = {
  'Very High': 'bg-red-100 text-red-700',
  'High':      'bg-orange-100 text-orange-700',
  'Medium':    'bg-yellow-100 text-yellow-700',
  'Lower':     'bg-green-100 text-green-700',
}
const FACILITY_ICON = {
  Clinic:'🏥', School:'🏫', Maternity:'🤱', SME:'🏢', Household:'🏠',
}

export default function RankedTable({ data, selectedNeighbourhood, onSelect }) {
  const formatNaira = (n) => '₦' + (n||0).toLocaleString()

  if (!data.length) return (
    <div className="h-[480px] flex items-center justify-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
      <p className="text-gray-400 text-sm">No data matches the current filter</p>
    </div>
  )

  return (
    <div className="overflow-auto max-h-[480px] rounded-lg border border-gray-100 text-xs">
      <table className="w-full text-left">
        <thead className="sticky top-0 bg-navy text-white uppercase tracking-wider text-[10px]">
          <tr>
            <th className="px-3 py-2.5 w-8">#</th>
            <th className="px-3 py-2.5">Facility</th>
            <th className="px-3 py-2.5">Band</th>
            <th className="px-3 py-2.5 text-right">Monthly ₦</th>
            <th className="px-3 py-2.5 text-right">CO₂e/yr</th>
            <th className="px-3 py-2.5 text-center">Score</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => {
            const isSelected = selectedNeighbourhood === row.neighbourhood
            return (
              <tr
                key={row.record_id || i}
                data-neighbourhood={row.neighbourhood}
                onClick={() => onSelect && onSelect(isSelected ? null : row)}
                className={`border-b border-gray-100 cursor-pointer transition-colors duration-100 ${
                  isSelected
                    ? 'bg-brand/10 border-l-2 border-l-brand'
                    : i % 2 === 0 ? 'bg-white hover:bg-blue-50/40' : 'bg-gray-50/50 hover:bg-blue-50/40'
                }`}
              >
                <td className="px-3 py-2 text-gray-400 font-mono">{i + 1}</td>
                <td className="px-3 py-2">
                  <p className={`font-semibold truncate max-w-[160px] ${isSelected ? 'text-brand' : 'text-navy'}`}>
                    {FACILITY_ICON[row.facility_type]} {row.facility_name || row.neighbourhood}
                  </p>
                  <p className="text-gray-400 truncate max-w-[160px]">{row.neighbourhood} · {row.lga}</p>
                </td>
                <td className="px-3 py-2">
                  <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${BAND_STYLE[row.dependence_band] || 'bg-gray-100 text-gray-600'}`}>
                    {row.dependence_band}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-semibold text-gray-800">
                  {formatNaira(row.avg_monthly_fuel_spend_ngn)}
                </td>
                <td className="px-3 py-2 text-right">
                  <span className="font-semibold text-gray-700">{row.annual_co2e_tonnes}</span>
                  <span className="text-gray-400 ml-0.5">t</span>
                </td>
                <td className="px-3 py-2 text-center">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${BAND_STYLE[row.dependence_band] || 'bg-gray-100 text-gray-600'}`}>
                    {row.exposure_priority_score}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
