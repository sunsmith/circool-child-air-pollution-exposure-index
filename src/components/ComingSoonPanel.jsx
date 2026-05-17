export default function ComingSoonPanel() {
  return (
    <div className="relative border-2 border-dashed border-brand rounded-2xl bg-blue-50/40 p-8">
      {/* UNICEF badge */}
      <div className="absolute top-4 right-4">
        <span className="inline-flex items-center gap-1.5 bg-gold text-navy text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
          </svg>
          Coming with UNICEF Funding
        </span>
      </div>

      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-brand" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
        </div>

        <div className="flex-1 pr-36">
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-lg font-bold text-navy">Child Air-Pollution Exposure Index</h2>
            <span className="inline-block bg-brand/10 text-brand text-xs font-semibold px-2 py-0.5 rounded-md border border-brand/20">
              In Development
            </span>
          </div>

          <p className="text-gray-600 text-sm leading-relaxed mb-4 max-w-2xl">
            This layer will fuse real-time satellite emissions data — NO₂ and PM2.5 readings from ESA's
            Sentinel-5P satellite — with the neighbourhood-level fuel-spend data visualised above. The result
            is a <strong className="text-navy">child-specific air-pollution exposure risk index</strong>, mapping
            where generator exhaust concentrations are highest relative to residential child populations.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { icon: '🛰️', title: 'Satellite Data', desc: 'ESA Sentinel-5P · NO₂ & PM2.5 layers' },
              { icon: '⚡', title: 'Generator Attribution', desc: 'Fuel spend intensity as proxy for exhaust output' },
              { icon: '👶', title: 'Child Risk Scoring', desc: 'Exposure index weighted by under-5 population density' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-white/70 border border-brand/15 rounded-xl p-3.5">
                <div className="text-xl mb-1">{icon}</div>
                <p className="text-xs font-semibold text-navy mb-0.5">{title}</p>
                <p className="text-xs text-gray-500 leading-snug">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
