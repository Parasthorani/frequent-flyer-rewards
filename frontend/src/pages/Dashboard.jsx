import { useEffect, useState } from 'react';
import { Coins, TrendingUp, Clock, CalendarDays } from 'lucide-react';
import { useFlyer } from '../context/FlyerContext';
import { api } from '../api/client';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function Dashboard() {
  const { selectedFlyerId, selectedFlyer } = useFlyer();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getPointStatus(selectedFlyerId)
      .then(setStatus)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedFlyerId]);

  if (loading) return <LoadingSpinner message="Loading point status..." />;
  if (error) return <ErrorAlert message={error} />;
  if (!status) return <ErrorAlert message="No data found for this member." />;

  return (
    <div>
      <header className="mb-8">
        <p className="text-accent text-sm font-medium uppercase tracking-widest mb-1">
          Member Dashboard
        </p>
        <h2 className="font-display text-3xl font-bold text-white">
          Welcome back, {status.FullName?.split(' ')[0]}
        </h2>
        <p className="text-slate-400 mt-1">
          Member ID #{status.FlyerID} · {selectedFlyer?.Email}
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard
          icon={Coins}
          label="Points Balance"
          value={Number(status.PointsCurrentlyHeld)}
          subtext="Currently held"
          accent="gold"
        />
        <StatCard
          icon={TrendingUp}
          label="Earned This Year"
          value={Number(status.PointsEarnedThisYear)}
          subtext={`${new Date().getFullYear()} activity`}
          accent="emerald"
        />
        <StatCard
          icon={Clock}
          label="Expiring Next Quarter"
          value={Number(status.PointsExpiringNextQuarter)}
          subtext="Within 3 months"
          accent="accent"
        />
        <StatCard
          icon={CalendarDays}
          label="Already Expired"
          value={Number(status.PointsAlreadyExpired)}
          subtext={`Account expires ${formatDate(status.AccountExpiryDate)}`}
          accent="rose"
        />
      </div>

      <div className="rounded-2xl bg-sky-900/50 border border-sky-800/60 p-6">
        <h3 className="font-display text-lg font-semibold text-white mb-4">
          Point Summary
        </h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            ['Member Name', status.FullName],
            ['Flyer ID', `#${status.FlyerID}`],
            ['Current Balance', `${Number(status.PointsCurrentlyHeld).toLocaleString()} pts`],
            ['Earned This Year', `${Number(status.PointsEarnedThisYear).toLocaleString()} pts`],
            ['Expired (Lifetime)', `${Number(status.PointsAlreadyExpired).toLocaleString()} pts`],
            ['Expiring Next Quarter', `${Number(status.PointsExpiringNextQuarter).toLocaleString()} pts`],
            ['Account Expiry', formatDate(status.AccountExpiryDate)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between py-2 border-b border-sky-800/40">
              <dt className="text-sm text-slate-400">{label}</dt>
              <dd className="text-sm font-medium text-white">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
