import SeverityBadge from './SeverityBadge'

function ScoreBar({ value }) {
  const pct = Math.min(value * 100, 100)
  const color = value > 0.5 ? 'bg-red-500' : value > 0.2 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className="flex items-center gap-2">
      <span className="mono text-xs text-slate-400 w-10 text-right">{value.toFixed(3)}</span>
      <div className="flex-1 bg-slate-800 rounded-full h-1.5 min-w-[60px]">
        <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function FeatureTable({ features }) {
  if (!features?.length) return null
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/7">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/7 text-xs uppercase tracking-widest text-slate-600">
            <th className="text-left px-5 py-3">Feature</th>
            <th className="text-left px-5 py-3">Type</th>
            <th className="text-right px-5 py-3">PSI</th>
            <th className="text-right px-5 py-3">KS</th>
            <th className="text-right px-5 py-3">JS div</th>
            <th className="px-5 py-3 w-40">Score</th>
            <th className="text-left px-5 py-3">Severity</th>
          </tr>
        </thead>
        <tbody>
          {features.map((f, i) => (
            <tr key={f.feature}
              className={`border-t border-white/5 transition-colors hover:bg-white/[.02]
                ${f.severity === 'critical' ? 'bg-red-500/[.03]' : ''}`}>
              <td className="px-5 py-3 font-medium text-slate-200 mono text-xs">{f.feature}</td>
              <td className="px-5 py-3">
                <span className="text-xs text-slate-600 bg-slate-800 px-2 py-0.5 rounded-md">{f.feature_type}</span>
              </td>
              <td className="px-5 py-3 text-right mono text-slate-400 text-xs">{f.psi?.toFixed(3) ?? '—'}</td>
              <td className="px-5 py-3 text-right mono text-slate-400 text-xs">{f.ks_statistic?.toFixed(3) ?? '—'}</td>
              <td className="px-5 py-3 text-right mono text-slate-400 text-xs">{f.js_divergence?.toFixed(3) ?? '—'}</td>
              <td className="px-5 py-3"><ScoreBar value={f.drift_score} /></td>
              <td className="px-5 py-3"><SeverityBadge severity={f.severity} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
