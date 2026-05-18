import { useState, useEffect, useRef } from 'react'
import UploadZone from './components/UploadZone'
import DiagnosisReport from './components/DiagnosisReport'
import { getScenarios, runDemo, diagnoseFiles } from './services/api'

const DRIFT_META = {
  concept_drift: { color: 'text-red-400',    bg: 'bg-red-500/10',    label: 'Concept Drift'  },
  data_drift:    { color: 'text-blue-400',   bg: 'bg-blue-500/10',   label: 'Data Drift'     },
  pipeline_bug:  { color: 'text-amber-400',  bg: 'bg-amber-500/10',  label: 'Pipeline Bug'   },
  label_shift:   { color: 'text-purple-400', bg: 'bg-purple-500/10', label: 'Label Shift'    },
  mixed:         { color: 'text-orange-400', bg: 'bg-orange-500/10', label: 'Mixed Drift'    },
  stable:        { color: 'text-emerald-400',bg: 'bg-emerald-500/10',label: 'Stable'         },
}

const SEV_META = {
  critical: { color: 'text-red-400',    dot: 'bg-red-400',     label: 'CRITICAL' },
  warning:  { color: 'text-amber-400',  dot: 'bg-amber-400',   label: 'WARNING'  },
  stable:   { color: 'text-emerald-400',dot: 'bg-emerald-400', label: 'STABLE'   },
}

function HowItWorks() {
  const steps = [
    { n: '01', icon: '↑', title: 'Upload your data',
      body: 'Drag in two CSV files — the data your model was trained on, and recent data from production. Same columns, different time periods.' },
    { n: '02', icon: '⚡', title: 'Statistical analysis runs',
      body: 'ModelAutopsy runs PSI, KS test, Jensen-Shannon divergence and Wasserstein distance across every feature. It automatically slices by segment to find hidden cohort failures.' },
    { n: '03', icon: '◎', title: 'Get a plain-English diagnosis',
      body: 'An AI reasoning layer reads the statistics and tells you exactly what drifted, why it matters to your business, which user segment is worst affected, and what to do next — in plain English.' },
  ]
  return (
    <div className="grid md:grid-cols-3 gap-6">
      {steps.map(s => (
        <div key={s.n} className="glass rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="mono text-xs text-slate-600">{s.n}</span>
            <span className="text-2xl">{s.icon}</span>
          </div>
          <h3 className="font-semibold text-slate-200 mb-2">{s.title}</h3>
          <p className="text-slate-500 text-sm leading-relaxed">{s.body}</p>
        </div>
      ))}
    </div>
  )
}

function WhySection() {
  const points = [
    { label: 'Detects', detail: 'Evidently, Arize, WhyLabs', verdict: 'So does ModelAutopsy — and more' },
    { label: 'Diagnoses root cause', detail: 'None of the above', verdict: 'ModelAutopsy does this' },
    { label: 'Finds hidden segment failures', detail: 'Paid enterprise tiers only', verdict: 'Free, always' },
    { label: 'Plain-English action plan', detail: 'Never', verdict: 'Every report' },
    { label: 'Zero setup, works in 30s', detail: 'Requires SDK + infra', verdict: 'Upload CSV and go' },
  ]
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="grid grid-cols-3 bg-slate-900/60 px-6 py-3 text-xs uppercase tracking-widest text-slate-600 font-medium">
        <span>Feature</span><span>Other tools</span><span>ModelAutopsy</span>
      </div>
      {points.map((p, i) => (
        <div key={i} className={`grid grid-cols-3 px-6 py-4 text-sm border-t border-white/5 ${i % 2 === 0 ? '' : 'bg-white/[.015]'}`}>
          <span className="text-slate-300 font-medium">{p.label}</span>
          <span className="text-slate-600">{p.detail}</span>
          <span className="text-emerald-400 font-medium">{p.verdict}</span>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [tab, setTab]     = useState('demo')
  const [scenarios, setScenarios] = useState([])
  const [active, setActive]       = useState(null)
  const [report, setReport]       = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState(null)
  const [trainFile, setTrainFile] = useState(null)
  const [prodFile, setProdFile]   = useState(null)
  const reportRef = useRef(null)

  useEffect(() => { getScenarios().then(setScenarios).catch(() => {}) }, [])

  async function runDemoScenario(id) {
    setActive(id); setReport(null); setError(null); setLoading(true)
    try {
      const r = await runDemo(id)
      setReport(r)
      setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch(e) { setError(e.response?.data?.detail ?? e.message) }
    finally { setLoading(false) }
  }

  async function runUpload() {
    if (!trainFile || !prodFile) return
    setReport(null); setError(null); setLoading(true)
    try {
      const r = await diagnoseFiles(trainFile, prodFile)
      setReport(r)
      setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch(e) { setError(e.response?.data?.detail ?? e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen" style={{background:'#080b12'}}>

      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-white/5" style={{background:'rgba(8,11,18,.85)',backdropFilter:'blur(16px)'}}>
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
            style={{background:'linear-gradient(135deg,#ef4444,#f97316)'}}>M</div>
          <span className="font-semibold text-slate-200 tracking-tight">ModelAutopsy</span>
          <span className="text-slate-700 text-sm hidden sm:block">/ ML drift diagnostics</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="pulse w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
            <span className="text-xs text-slate-600">live</span>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6">

        {/* Hero */}
        <section className="py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mono
            bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
            open source · no setup · free forever
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-tight">
            <span className="text-slate-100">Why is your model</span><br/>
            <span className="gradient-text">silently failing?</span>
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed">
            ML models degrade quietly — accuracy drops, but no error is thrown. Existing tools
            detect <em>that</em> something changed. ModelAutopsy tells you <strong className="text-slate-200">why</strong>,
            which customers are affected, and exactly what to do about it.
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-sm text-slate-500">
            {['PSI · KS test · Jensen-Shannon divergence','Segment autopsy','AI-powered root cause','Ranked action plan'].map(t => (
              <span key={t} className="px-3 py-1 rounded-full border border-white/8 glass mono text-xs">{t}</span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="pb-16 space-y-4">
          <h2 className="text-lg font-semibold text-slate-300">How it works</h2>
          <HowItWorks />
        </section>

        {/* Why different */}
        <section className="pb-16 space-y-4">
          <h2 className="text-lg font-semibold text-slate-300">Why this is different</h2>
          <WhySection />
        </section>

        {/* Tool */}
        <section className="pb-16 space-y-6" id="tool">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-300">Try it now</h2>
            <div className="h-px flex-1 bg-white/5"></div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 rounded-xl w-fit glass">
            {[['demo','Try a demo'],['upload','Upload your data']].map(([t,l]) => (
              <button key={t} onClick={() => { setTab(t); setReport(null); setError(null) }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${tab === t ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}>
                {l}
              </button>
            ))}
          </div>

          {/* Demo scenarios */}
          {tab === 'demo' && (
            <div className="space-y-4">
              <p className="text-slate-500 text-sm">
                Three real-world scenarios with synthetic data. Each demonstrates a different failure mode.
                Click any card to run the full diagnosis.
              </p>
              <div className="grid md:grid-cols-3 gap-4">
                {scenarios.map(s => {
                  const dm = DRIFT_META[s.expected_drift_type] ?? DRIFT_META.stable
                  const sm = SEV_META[s.severity] ?? SEV_META.stable
                  const isActive = active === s.id && loading
                  return (
                    <button key={s.id} onClick={() => runDemoScenario(s.id)} disabled={loading}
                      className={`glass card-hover rounded-2xl p-5 text-left w-full
                        ${active === s.id && !loading ? 'border-indigo-500/50 bg-indigo-500/5' : ''}
                        ${isActive ? 'opacity-70 cursor-wait' : ''}
                      `}>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="font-semibold text-slate-200 text-sm leading-snug">{s.name}</span>
                        <span className={`sev-${s.severity} text-xs px-2 py-0.5 rounded-full font-medium mono flex-shrink-0`}>
                          {sm.label}
                        </span>
                      </div>
                      <p className="text-slate-500 text-xs leading-relaxed mb-4">{s.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-700 text-xs">{s.domain}</span>
                        <span className={`text-xs font-semibold mono ${dm.color} ${dm.bg} px-2 py-0.5 rounded-md`}>
                          {dm.label}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Upload */}
          {tab === 'upload' && (
            <div className="space-y-5 max-w-2xl">
              <div className="glass rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">What CSV format do I need?</h3>
                <ul className="text-slate-500 text-sm space-y-1.5">
                  <li className="flex gap-2"><span className="text-indigo-400">→</span> Both files must have the same column names</li>
                  <li className="flex gap-2"><span className="text-indigo-400">→</span> Training file: the data your model was trained on</li>
                  <li className="flex gap-2"><span className="text-indigo-400">→</span> Production file: recent data your model is currently scoring</li>
                  <li className="flex gap-2"><span className="text-indigo-400">→</span> No labels required — ModelAutopsy works without ground truth</li>
                </ul>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <UploadZone label="Training data" sublabel="The data used to train your model" onFile={setTrainFile} file={trainFile} />
                <UploadZone label="Production data" sublabel="Recent live data your model is scoring" onFile={setProdFile} file={prodFile} />
              </div>
              <button onClick={runUpload} disabled={!trainFile || !prodFile || loading}
                className="w-full py-3 rounded-xl font-semibold text-white transition-all
                  bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed
                  shadow-lg shadow-indigo-500/20">
                {loading ? 'Analyzing...' : 'Run diagnosis →'}
              </button>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center gap-4 py-16">
              <div className="spinner"></div>
              <div className="text-center space-y-1">
                <p className="text-slate-300 font-medium">Running analysis</p>
                <p className="text-slate-600 text-sm">Statistical tests · Segment autopsy · AI diagnosis</p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-xl p-4 bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
              <span className="font-semibold">Error: </span>{error}
            </div>
          )}

          {/* Report */}
          {report && !loading && (
            <div ref={reportRef} className="border-t border-white/5 pt-10">
              <DiagnosisReport report={report} />
            </div>
          )}
        </section>

      </main>

      <footer className="border-t border-white/5 py-8 text-center text-slate-700 text-xs">
        ModelAutopsy — open source ML drift diagnostics ·{' '}
        <a href="https://github.com/Nsk246/modelautopsy" className="hover:text-slate-500 transition-colors">GitHub</a>
      </footer>
    </div>
  )
}
