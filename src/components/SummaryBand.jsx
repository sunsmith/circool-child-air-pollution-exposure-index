import SummaryCard from './SummaryCard'

export default function SummaryBand({ totalHouseholds, totalSpend, neighbourhoods, highestDepArea, totalCO2e }) {
  const fmt = (n) =>
    '₦' + (n >= 1_000_000_000 ? (n/1_000_000_000).toFixed(1)+'B'
         : n >= 1_000_000     ? (n/1_000_000).toFixed(1)+'M'
         : n.toLocaleString())

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      <SummaryCard label="Facilities Tracked"       value={neighbourhoods.toString()}          accentColor="border-brand" />
      <SummaryCard label="Total Monthly Spend"      value={fmt(totalSpend)} sub="across all facilities" accentColor="border-gold" />
      <SummaryCard label="Households / Sites"       value={totalHouseholds.toLocaleString()}   accentColor="border-brand" />
      <SummaryCard label="Annual CO₂ Emissions"     value={totalCO2e + ' t'} sub="tCO₂e from generators"  accentColor="border-red-400" />
      <SummaryCard label="Highest Dependence Area"  value={highestDepArea.name || 'Oshodi'} sub="Oshodi Isolo · Score 95 · P1" accentColor="border-red-500" />
    </div>
  )
}
