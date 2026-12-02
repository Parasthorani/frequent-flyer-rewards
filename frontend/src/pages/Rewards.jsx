import { useEffect, useState } from 'react';
import { Plane, ArrowRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFlyer } from '../context/FlyerContext';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';

const classColors = {
  Economy: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
  Business: 'bg-accent/15 text-accent ring-accent/30',
  First: 'bg-gold/15 text-gold ring-gold/30',
};

export default function Rewards() {
  const { selectedFlyerId, selectedFlyer } = useFlyer();
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  const [classFilter, setClassFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getRewards(selectedFlyerId)
      .then(setRewards)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedFlyerId]);

  const filtered = rewards.filter((r) => {
    const route = `${r.FromCity} ${r.ToCity}`.toLowerCase();
    const matchSearch = !filter || route.includes(filter.toLowerCase());
    const matchClass = classFilter === 'all' || r.SeatClass === classFilter;
    return matchSearch && matchClass;
  });

  if (loading) return <LoadingSpinner message="Finding available rewards..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div>
      <header className="mb-8">
        <p className="text-accent text-sm font-medium uppercase tracking-widest mb-1">
          Query 2 — Redeemable Rewards
        </p>
        <h2 className="font-display text-3xl font-bold text-white">
          Available Flight Rewards
        </h2>
        <p className="text-slate-400 mt-1">
          {selectedFlyer?.FullName} has{' '}
          <span className="text-gold font-semibold">
            {Number(selectedFlyer?.TotalPoints || 0).toLocaleString()}
          </span>{' '}
          points — {rewards.length} reward{rewards.length !== 1 ? 's' : ''} available
        </p>
      </header>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by city..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-sky-900/50 border border-sky-800/60 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-sky-900/50 border border-sky-800/60 text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
        >
          <option value="all">All Classes</option>
          <option value="Economy">Economy</option>
          <option value="Business">Business</option>
          <option value="First">First</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-sky-900/30 border border-sky-800/40">
          <Plane className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No matching rewards found.</p>
          <p className="text-sm text-slate-500 mt-1">
            Try a different member or earn more points.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((r, i) => (
            <div
              key={`${r.SectorID}-${r.SeatClass}-${i}`}
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-sky-900/40 border border-sky-800/50 hover:border-accent/30 hover:bg-sky-900/60 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/10 ring-1 ring-accent/20">
                  <Plane className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-white font-medium">
                    <span>{r.FromCity}</span>
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                    <span>{r.ToCity}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sector #{r.SectorID}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-6">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ring-1 ${classColors[r.SeatClass]}`}
                >
                  {r.SeatClass}
                </span>
                <div className="text-right">
                  <p className="text-gold font-bold">
                    {Number(r.PointsRequired).toLocaleString()} pts
                  </p>
                  <p className="text-xs text-slate-500">
                    {Number(r.PointsLeftAfterRedeem).toLocaleString()} left after
                  </p>
                </div>
                <Link
                  to="/redeem"
                  state={{ sectorId: r.SectorID, seatClass: r.SeatClass }}
                  className="px-4 py-2 rounded-lg bg-accent/20 text-accent text-sm font-medium ring-1 ring-accent/30 hover:bg-accent/30 transition-colors"
                >
                  Redeem
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
