const META = {
  data_drift:    { label: 'Data Drift',    color: 'text-blue-400',   bg: 'bg-blue-500/10'   },
  concept_drift: { label: 'Concept Drift', color: 'text-red-400',    bg: 'bg-red-500/10'    },
  pipeline_bug:  { label: 'Pipeline Bug',  color: 'text-amber-400',  bg: 'bg-amber-500/10'  },
  label_shift:   { label: 'Label Shift',   color: 'text-purple-400', bg: 'bg-purple-500/10' },
  mixed:         { label: 'Mixed Drift',   color: 'text-orange-400', bg: 'bg-orange-500/10' },
  stable:        { label: 'Stable',        color: 'text-emerald-400',bg: 'bg-emerald-500/10'},
}
export default function DriftTypeBadge({ type, size = 'md' }) {
  const m = META[type] ?? META.stable
  const pad = size === 'lg' ? 'px-4 py-1.5 text-sm' : 'px-3 py-1 text-xs'
  return (
    <span className={`inline-block rounded-full font-semibold mono ${m.color} ${m.bg} ${pad}`}>
      {m.label}
    </span>
  )
}
