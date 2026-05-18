import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Tooltip, Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const opts = (title) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, boxWidth: 10, padding: 8 },
    },
    tooltip: {
      backgroundColor: '#0f172a',
      borderColor: 'rgba(255,255,255,.08)',
      borderWidth: 1,
      titleColor: '#f1f5f9',
      bodyColor: '#94a3b8',
      padding: 10,
    },
  },
  scales: {
    x: {
      ticks: { color: '#475569', font: { size: 9 }, maxRotation: 45, maxTicksLimit: 6 },
      grid: { color: 'rgba(255,255,255,.04)' },
    },
    y: {
      ticks: { color: '#475569', font: { size: 9 } },
      grid: { color: 'rgba(255,255,255,.04)' },
    },
  },
})

export default function DistributionChart({ feature }) {
  if (feature.feature_type === 'numeric' && feature.train_histogram) {
    const { bins, values: trainVals } = feature.train_histogram
    const prodVals = feature.prod_histogram?.values ?? []
    const labels = bins.map(b => b.toFixed(1))
    const data = {
      labels,
      datasets: [
        { label: 'Training', data: trainVals, backgroundColor: 'rgba(99,102,241,.5)', borderColor: 'rgba(99,102,241,.8)', borderWidth: 1 },
        { label: 'Production', data: prodVals, backgroundColor: 'rgba(239,68,68,.4)', borderColor: 'rgba(239,68,68,.7)', borderWidth: 1 },
      ],
    }
    return (
      <div style={{ height: 160 }}>
        <Bar data={data} options={opts(feature.feature)} />
      </div>
    )
  }

  if (feature.feature_type !== 'numeric' && feature.train_top_values) {
    const allKeys = [...new Set([...Object.keys(feature.train_top_values), ...Object.keys(feature.prod_top_values ?? {})])]
    const data = {
      labels: allKeys,
      datasets: [
        { label: 'Training',   data: allKeys.map(k => feature.train_top_values[k] ?? 0), backgroundColor: 'rgba(99,102,241,.5)', borderColor: 'rgba(99,102,241,.8)', borderWidth: 1 },
        { label: 'Production', data: allKeys.map(k => (feature.prod_top_values ?? {})[k] ?? 0), backgroundColor: 'rgba(239,68,68,.4)', borderColor: 'rgba(239,68,68,.7)', borderWidth: 1 },
      ],
    }
    return (
      <div style={{ height: 160 }}>
        <Bar data={data} options={opts(feature.feature)} />
      </div>
    )
  }

  return <p className="text-slate-600 text-xs text-center py-8">No chart data available</p>
}
