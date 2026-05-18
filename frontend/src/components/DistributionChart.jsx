import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

function makeHistogram(values, bins = 20) {
  if (!values?.length) return { labels: [], train: [], prod: [] }
  const min = Math.min(...values.flat())
  const max = Math.max(...values.flat())
  const step = (max - min) / bins || 1
  const labels = Array.from({ length: bins }, (_, i) =>
    (min + i * step).toFixed(1)
  )
  const bucket = (v) => Math.min(Math.floor((v - min) / step), bins - 1)
  const counts = (arr) => {
    const c = new Array(bins).fill(0)
    arr.forEach(v => c[bucket(v)]++)
    const total = arr.length
    return c.map(x => +(x / total).toFixed(4))
  }
  return { labels, counts }
}

export default function DistributionChart({ feature }) {
  if (feature.feature_type === 'categorical') {
    const trainVals = feature.train_top_values || {}
    const prodVals  = feature.prod_top_values  || {}
    const allKeys = [...new Set([...Object.keys(trainVals), ...Object.keys(prodVals)])]
    const data = {
      labels: allKeys,
      datasets: [
        {
          label: 'Training',
          data: allKeys.map(k => trainVals[k] ?? 0),
          backgroundColor: 'rgba(59,130,246,0.6)',
          borderColor: 'rgba(59,130,246,1)',
          borderWidth: 1,
        },
        {
          label: 'Production',
          data: allKeys.map(k => prodVals[k] ?? 0),
          backgroundColor: 'rgba(239,68,68,0.6)',
          borderColor: 'rgba(239,68,68,1)',
          borderWidth: 1,
        },
      ],
    }
    return <Bar data={data} options={chartOptions(`${feature.feature} distribution`)} />
  }

  // Numeric: show mean shift as a simple 2-bar chart
  const data = {
    labels: ['Training mean', 'Production mean'],
    datasets: [{
      label: feature.feature,
      data: [feature.train_mean, feature.prod_mean],
      backgroundColor: ['rgba(59,130,246,0.6)', 'rgba(239,68,68,0.6)'],
      borderColor:     ['rgba(59,130,246,1)',   'rgba(239,68,68,1)'],
      borderWidth: 1,
    }],
  }
  return <Bar data={data} options={chartOptions(`${feature.feature} mean shift`)} />
}

const chartOptions = (title) => ({
  responsive: true,
  plugins: {
    legend: { labels: { color: '#9ca3af', font: { size: 11 } } },
    title: { display: false },
    tooltip: { backgroundColor: '#1f2937', titleColor: '#f9fafb', bodyColor: '#d1d5db' },
  },
  scales: {
    x: { ticks: { color: '#6b7280', font: { size: 10 } }, grid: { color: '#1f2937' } },
    y: { ticks: { color: '#6b7280', font: { size: 10 } }, grid: { color: '#1f2937' } },
  },
})
