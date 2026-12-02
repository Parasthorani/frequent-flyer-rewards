import { NavLink, Outlet } from 'react-router-dom';
import { Plane, LayoutDashboard, Gift, Sparkles, Zap } from 'lucide-react';
import { useFlyer } from '../context/FlyerContext';
import FlyerSelector from './FlyerSelector';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/rewards', icon: Gift, label: 'Flight Rewards' },
  { to: '/redeem', icon: Sparkles, label: 'Redeem Points' },
  { to: '/earn', icon: Zap, label: 'Earn Points' }, 
];

export default function Layout() {
  const { selectedFlyer } = useFlyer();

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 bg-sky-900/80 backdrop-blur border-r border-sky-800/60 flex flex-col">
        <div className="p-6 border-b border-sky-800/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-accent/15 ring-1 ring-accent/30">
              <Plane className="w-6 h-6 text-accent" />
            </div>
            <div>
              {/* Updated Branding Title Text Header */}
              <h1 className="font-display text-lg font-bold text-white leading-tight">
                Frequent Flyer
              </h1>
              <p className="text-xs text-slate-400">Rewards Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-accent/20 text-accent ring-1 ring-accent/30'
                    : 'text-slate-400 hover:text-white hover:bg-sky-800/50'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-sky-800/60">
          <FlyerSelector />
          {selectedFlyer && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-sky-800/40 text-xs text-slate-400">
              <span className="text-gold font-semibold">
                {selectedFlyer.TotalPoints?.toLocaleString()}
              </span>{' '}
              pts available
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] bg-gold/5 rounded-full blur-3xl" />
        </div>
        <div className="p-8 max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}