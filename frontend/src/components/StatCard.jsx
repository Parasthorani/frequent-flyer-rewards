export default function StatCard({ icon: Icon, label, value, subtext, accent = 'accent' }) {
  const accentMap = {
    accent: 'from-accent/20 to-accent/5 ring-accent/20 text-accent',
    gold: 'from-gold/20 to-gold/5 ring-gold/20 text-gold',
    emerald: 'from-emerald-500/20 to-emerald-500/5 ring-emerald-500/20 text-emerald-400',
    rose: 'from-rose-500/20 to-rose-500/5 ring-rose-500/20 text-rose-400',
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${accentMap[accent]} ring-1 p-6`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400 mb-1">{label}</p>
          <p className="text-3xl font-bold text-white tracking-tight">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {subtext && (
            <p className="text-xs text-slate-500 mt-2">{subtext}</p>
          )}
        </div>
        {Icon && (
          <div className="p-3 rounded-xl bg-white/5">
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </div>
  );
}
