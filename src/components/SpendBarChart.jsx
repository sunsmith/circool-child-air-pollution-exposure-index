import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-navy text-white px-4 py-2.5 rounded-lg shadow-lg text-sm">
        <p className="font-semibold mb-0.5">{label}</p>
        <p className="text-gold font-bold">₦{payload[0].value.toLocaleString()}</p>
        <p className="text-white/60 text-xs">Avg Monthly Spend</p>
      </div>
    )
  }
  return null
}

export default function SpendBarChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
        <XAxis
          type="number"
          tickFormatter={(v) => '₦' + (v >= 1000 ? Math.round(v / 1000) + 'k' : v)}
          tick={{ fill: '#6b7280', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="neighbourhood"
          width={130}
          tick={{ fill: '#374151', fontSize: 12, fontWeight: 500 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(37,99,235,0.06)' }} />
        <Bar
          dataKey="avg_monthly_fuel_spend_ngn"
          radius={[0, 6, 6, 0]}
          maxBarSize={28}
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={index === 0 ? '#2563EB' : '#FFBF39'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
