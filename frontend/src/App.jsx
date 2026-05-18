import { useState, useEffect } from 'react'
import UploadZone from './components/UploadZone'
import DiagnosisReport from './components/DiagnosisReport'
import SeverityBadge from './components/SeverityBadge'
import { getScenarios, runDemo, diagnoseFiles } from './services/api'

const DRIFT_COLORS = {
  concept_drift: 'text-red-400',
  data_drift:    'text-blue-400',
  pipeline_bug:  'text-amber-400',
  label_shift:   'text-purple-400',
  mixed:         'text-orange-400',
}

export default function App() {
  const [tab, setTab]             = useState('demo')   // 'demo' | 'upload'
  const [scenarios, setScenarios] = useState([])
  const [activeScenario, setActiveScenario] = useState(null)
  const [report, setReport]       = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState(null)
  const [trainFile, setTrainFile] = useState(null)
  const [prodFile, setProdFile]   = useState(null)

  useEffect(() => {
    getScenarios().then(setScenarios).catch(() => {})
  }, [])

  async function handleRunDemo(id) {
    setActiveScenario(id)
    setReport(null)
    setError(null)
    setLoading(true)
    try {
      const r = await runDemo(id)
      setReport(r)
    } catch (e) {
      setError(e.response?.data?.detail ?? e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleUploadDiagnose() {
    if (!trainFile || !prodFile) return
    setReport(null)
    setError(null)
    setLoading(true)
    try {
      const r = await diagnoseFiles(trainFile, prodFile)
      setReport(r)
    } catch (e) {
      setError(e.response?.data?.detail ?? e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">

      {/* Nav */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-red-600 flex items-center justify-center text-white text-xs font-bold">M</div>
          <span className="font-semibold text-gray-100">ModelAutopsy</span>
          <span className="text-gray-600 text-sm hidden sm:block">— ML model degradation diagnostics</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">

        {/* Hero */}
        <div className="text-center space-y-3 pb-4">
          <h1 className="text-3xl font-semibold text-gray-100">
            Why is your model <span className="text-red-400">degrading?</span>
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto">
            Upload training + production data. Get a plain-English diagnosis — drift type, root cause, affected segments, and a ranked retraining plan.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-800">
          {['demo', 'upload'].map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); setReport(null); setError(null) }}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px
                ${tab === t
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-300'}`}
            >
              {t === 'demo' ? 'Try a demo scenario' : 'Upload your own data'}
            </button>
          ))}
        </div>

        {/* Demo tab */}
        {tab === 'demo' && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              {scenarios.map(s => (
                <button
                  key={s.id}
                  onClick={() => handleRunDemo(s.id)}
                  disabled={loading}
                  className={`
                    text-left p-5 rounded-xl border transition-all
                    ${activeScenario === s.id && !loading
                      ? 'border-blue-600 bg-blue-950/30'
                      : 'border-gray-800 bg-gray-900 hover:border-gray-600'}
                    ${loading && activeScenario === s.id ? 'opacity-60 cursor-wait' : ''}
                  `}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-medium text-gray-200 text-sm">{s.name}</p>
                    <SeverityBadge severity={s.severity} />
                  </div>
                  <p className="text-gray-500 text-xs leading-relaxed mb-3">{s.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">{s.domain}</span>
                    <span className={`text-xs font-medium mono ${DRIFT_COLORS[s.expected_drift_type]}`}>
                      {s.expected_drift_type.replace('_', ' ')}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Upload tab */}
        {tab === 'upload' && (
          <div className="space-y-6 max-w-2xl">
            <div className="grid md:grid-cols-2 gap-4">
              <UploadZone
                label="Training data"
                sublabel="CSV — the data your model was trained on"
                onFile={setTrainFile}
                file={trainFile}
              />
              <UploadZone
                label="Production data"
                sublabel="CSV — recent data from your live system"
                onFile={setProdFile}
                file={prodFile}
              />
            </div>
            <button
              onClick={handleUploadDiagnose}
              disabled={!trainFile || !prodFile || loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium transition-colors"
            >
              {loading ? 'Diagnosing...' : 'Run diagnosis'}
            </button>
            <p className="text-gray-600 text-xs">
              Both files must be CSVs with overlapping column names. No data is stored.
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center gap-4 py-12">
            <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">Running statistical analysis and generating diagnosis...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-950/40 border border-red-800 rounded-xl p-4 text-red-300 text-sm">
            <span className="font-medium">Error: </span>{error}
          </div>
        )}

        {/* Report */}
        {report && !loading && (
          <div className="border-t border-gray-800 pt-8">
            <DiagnosisReport report={report} />
          </div>
        )}

      </main>

      <footer className="border-t border-gray-800 mt-20 py-6 text-center text-gray-700 text-xs">
        ModelAutopsy — open source ML drift diagnostics
      </footer>
    </div>
  )
}
