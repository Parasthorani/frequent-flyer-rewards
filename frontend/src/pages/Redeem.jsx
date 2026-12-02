import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, CheckCircle2, XCircle } from 'lucide-react';
import { useFlyer } from '../context/FlyerContext';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';

export default function Redeem() {
  const { selectedFlyerId, selectedFlyer, setSelectedFlyerId, flyers, refreshFlyers } = useFlyer();
  const location = useLocation();
  const prefill = location.state || {};

  const [sectors, setSectors] = useState([]);
  const [sectorId, setSectorId] = useState(prefill.sectorId || '');
  const [seatClass, setSeatClass] = useState(prefill.seatClass || 'Economy');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api
      .getSectors()
      .then(setSectors)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (prefill.sectorId) setSectorId(prefill.sectorId);
    if (prefill.seatClass) setSeatClass(prefill.seatClass);
  }, [prefill.sectorId, prefill.seatClass]);

  const selectedSector = sectors.find((s) => s.SectorID === Number(sectorId));
  const pointsMap = {
    Economy: selectedSector?.EconomyPoints,
    Business: selectedSector?.BusinessPoints,
    First: selectedSector?.FirstPoints,
  };
  const pointsRequired = pointsMap[seatClass];
  const canAfford = selectedFlyer && pointsRequired != null && selectedFlyer.TotalPoints >= pointsRequired;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const res = await api.redeem({
        flyerId: selectedFlyerId,
        sectorId: Number(sectorId),
        seatClass,
      });
      setResult(res);
      if (res.success) {
        await refreshFlyers();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner message="Loading sectors..." />;

  return (
    <div className="max-w-2xl">
      <header className="mb-8">
        <p className="text-accent text-sm font-medium uppercase tracking-widest mb-1">
          Redemption
        </p>
        <h2 className="font-display text-3xl font-bold text-white">
          Redeem Points for Flight
        </h2>
        <p className="text-slate-400 mt-1">
          Executes <code className="text-accent/80 text-sm">sp_RedeemPointsForFlight</code> on your database
        </p>
      </header>

      {error && <div className="mb-6"><ErrorAlert message={error} /></div>}

      {result && (
        <div
          className={`mb-6 flex items-start gap-3 p-5 rounded-2xl ring-1 ${
            result.success
              ? 'bg-emerald-500/10 ring-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 ring-rose-500/30 text-rose-300'
          }`}
        >
          {result.success ? (
            <CheckCircle2 className="w-6 h-6 shrink-0" />
          ) : (
            <XCircle className="w-6 h-6 shrink-0" />
          )}
          <div>
            <p className="font-medium">{result.message}</p>
            {result.success && (
              <p className="text-sm mt-1 opacity-80">
                −{result.pointsDeducted?.toLocaleString()} pts ·{' '}
                {result.pointsRemaining?.toLocaleString()} remaining
              </p>
            )}
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-sky-900/50 border border-sky-800/60 p-6 space-y-6"
      >
        <div>
          <label className="block text-sm text-slate-400 mb-2">Member</label>
          <select
            value={selectedFlyerId}
            onChange={(e) => setSelectedFlyerId(Number(e.target.value))}
            className="w-full px-4 py-3 rounded-xl bg-sky-800/50 border border-sky-700/50 text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            {flyers.map((f) => (
              <option key={f.FlyerID} value={f.FlyerID}>
                #{f.FlyerID} — {f.FullName} ({f.TotalPoints?.toLocaleString()} pts)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Route (Sector)</label>
          <select
            value={sectorId}
            onChange={(e) => setSectorId(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl bg-sky-800/50 border border-sky-700/50 text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            <option value="">Select a route...</option>
            {sectors.map((s) => (
              <option key={s.SectorID} value={s.SectorID}>
                #{s.SectorID} — {s.FromCity} → {s.ToCity}
                {s.DistanceKM ? ` (${s.DistanceKM} km)` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Seat Class</label>
          <div className="grid grid-cols-3 gap-3">
            {['Economy', 'Business', 'First'].map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setSeatClass(cls)}
                className={`py-3 rounded-xl text-sm font-medium transition-all ring-1 ${
                  seatClass === cls
                    ? 'bg-accent/20 text-accent ring-accent/40'
                    : 'bg-sky-800/30 text-slate-400 ring-sky-700/40 hover:text-white'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>

        {selectedSector && pointsRequired != null && (
          <div className="rounded-xl bg-sky-800/30 p-4 flex justify-between items-center">
            <span className="text-sm text-slate-400">Points required</span>
            <span className={`text-xl font-bold ${canAfford ? 'text-gold' : 'text-rose-400'}`}>
              {Number(pointsRequired).toLocaleString()} pts
            </span>
          </div>
        )}

        {!canAfford && pointsRequired != null && (
          <p className="text-sm text-rose-400">
            Insufficient points. You need{' '}
            {(pointsRequired - (selectedFlyer?.TotalPoints || 0)).toLocaleString()} more.
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !sectorId || !canAfford}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-accent-dark to-accent text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
        >
          <Sparkles className="w-5 h-5" />
          {submitting ? 'Processing...' : 'Confirm Redemption'}
        </button>
      </form>
    </div>
  );
}
