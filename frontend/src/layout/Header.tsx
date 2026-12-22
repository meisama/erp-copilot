import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/rfqs', label: 'RFQs' },
  { to: '/quotes', label: 'Quotes' },
  { to: '/catalog', label: 'Parts Catalog' },
  { to: '/customers', label: 'Customers' },
]

export default function Header() {
  return (
    <header className="no-print flex items-center gap-6 bg-navy text-white px-5 py-2.5">
      <div className="flex items-center gap-2.5">
        <span className="flex items-center justify-center w-8 h-8 rounded-md bg-accent2 font-extrabold text-sm tracking-wide">
          PM
        </span>
        <div className="leading-tight">
          <div className="font-bold text-sm">RFQ Copilot</div>
          <div className="text-[11px] text-slate-400">PrecisionMotion GmbH &middot; Application Engineering</div>
        </div>
      </div>

      <nav className="flex items-center gap-1 ml-2">
        {navItems.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive ? 'bg-navy-light text-white' : 'text-slate-300 hover:bg-navy-light hover:text-white'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-accent text-white text-xs font-semibold flex items-center justify-center">
            JB
          </div>
          <div className="leading-tight">
            <div className="text-xs font-medium text-white">J. Bauer</div>
            <div className="text-[10px] text-slate-400">Sales Engineering</div>
          </div>
        </div>
      </div>
    </header>
  )
}
