export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-navy shadow-lg">
      <div className="max-w-screen-2xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Real Circool logo */}
          <img
            src="/circool-logo-white.png"
            alt="Circool"
            className="h-9 w-auto object-contain"
          />
          <div className="hidden sm:flex items-center">
            <span className="text-gold mx-2 font-light text-lg">·</span>
            <span className="text-white/80 font-medium text-base">Fuel Spend Intelligence</span>
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <p className="text-gold/90 text-xs font-semibold tracking-wide uppercase">
            Powered by
          </p>
          <p className="text-white/70 text-sm font-medium">
            Solarcorp Technologies
          </p>
        </div>
      </div>
    </header>
  )
}
