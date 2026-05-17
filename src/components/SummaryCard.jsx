export default function SummaryCard({ label, value, sub, accentColor = 'border-brand' }) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm p-5 border-l-4 ${accentColor} hover:shadow-md transition-shadow duration-200`}>
      <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">{label}</p>
      <p className="text-2xl font-bold text-navy leading-tight">{value}</p>
      {sub && <p className="text-sm text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}
