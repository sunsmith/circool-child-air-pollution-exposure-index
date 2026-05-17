const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⚡' },
  { id: 'analytics', label: 'Analytics', icon: '📈' },
  { id: 'report',    label: 'Report',    icon: '📋' },
]

export default function NavBar({ view, setView }) {
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-16 z-40 shadow-sm">
      <div className="max-w-screen-2xl mx-auto px-6 flex items-center gap-1">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setView(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors duration-150 ${
              view === tab.id
                ? 'border-brand text-brand'
                : 'border-transparent text-gray-500 hover:text-navy hover:border-gray-300'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  )
}
