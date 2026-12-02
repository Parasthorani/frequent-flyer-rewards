import { useFlyer } from '../context/FlyerContext';
import { User } from 'lucide-react';

export default function FlyerSelector() {
  const { flyers, selectedFlyerId, setSelectedFlyerId, loading } = useFlyer();

  if (loading) {
    return (
      <div className="h-10 rounded-lg bg-sky-800/40 animate-pulse" />
    );
  }

  return (
    <div>
      <label className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 uppercase tracking-wider">
        <User className="w-3 h-3" />
        Member Account
      </label>
      <select
        value={selectedFlyerId}
        onChange={(e) => setSelectedFlyerId(Number(e.target.value))}
        className="w-full px-3 py-2 rounded-lg bg-sky-800/60 border border-sky-700/50 text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
      >
        {flyers.map((f) => (
          <option key={f.FlyerID} value={f.FlyerID}>
            #{f.FlyerID} — {f.FullName}
          </option>
        ))}
      </select>
    </div>
  );
}
