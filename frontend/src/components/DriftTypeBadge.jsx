const LABELS = {
  data_drift:    'Data Drift',
  concept_drift: 'Concept Drift',
  pipeline_bug:  'Pipeline Bug',
  label_shift:   'Label Shift',
  mixed:         'Mixed Drift',
  stable:        'Stable',
}

export default function DriftTypeBadge({ type }) {
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold mono bg-gray-800 drift-${type}`}>
      {LABELS[type] ?? type}
    </span>
  )
}
