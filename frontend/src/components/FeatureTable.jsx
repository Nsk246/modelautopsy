import SeverityBadge from './SeverityBadge'

function Bar({ value, max = 1, color }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div className="w-full bg-gray-800 rounded-full h-1.5 mt-1">
      <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export default function FeatureTable({ features }) {
  if (!features?.length) return null

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-900 text-gray-400 text-xs uppercase tracking-wide">
            <th className="text-left px-4 py-3">Feature</th>
            <th className="text-left px-4 py-3">Type</th>
            <th className="text-right px-4 py-3">PSI</th>
            <th className="text-right px-4 py-3">KS stat</th>
            <th className="text-right px-4 py-3">JS div</th>
            <th className="text-left px-4 py-3 w-32">Drift score</th>
            <th className="text-left px-4 py-3">Severity</th>
          </tr>
        </thead>
        <tbody>
          {features.map((f, i) => {
            const barColor =
              f.severity === 'critical' ? 'bg-red-500' :
              f.severity === 'warning'  ? 'bg-amber-500' : 'bg-emerald-500'
            return (
              <tr key={f.feature} className={`border-t border-gray-800 ${i % 2 === 0 ? 'bg-gray-900/30' : ''}`}>
                <td className="px-4 py-3 font-medium text-gray-200 mono">{f.feature}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{f.feature_type}</td>
                <td className="px-4 py-3 text-right mono text-gray-300">{f.psi?.toFixed(3) ?? '—'}</td>
                <td className="px-4 py-3 text-right mono text-gray-300">{f.ks_statistic?.toFixed(3) ?? '—'}</td>
                <td className="px-4 py-3 text-right mono text-gray-300">{f.js_divergence?.toFixed(3) ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className="mono text-xs text-gray-300">{f.drift_score.toFixed(3)}</span>
                  <Bar value={f.drift_score} color={barColor} />
                </td>
                <td className="px-4 py-3"><SeverityBadge severity={f.severity} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
