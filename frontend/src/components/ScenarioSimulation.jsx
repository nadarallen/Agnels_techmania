import { useState, useEffect } from 'react'
import { Activity, AlertTriangle, Zap, ArrowLeft, ShieldAlert } from 'lucide-react'

export default function ScenarioSimulation({ navigate }) {
  const [status, setStatus] = useState({ active: false, scenario: null, remaining_time: 0 })
  const [errorMsg, setErrorMsg] = useState(null)

  const scenarios = [
    { id: 'Short Circuit', icon: Zap },
    { id: 'Overload', icon: Activity },
    { id: 'Low Voltage', icon: AlertTriangle },
    { id: 'High Voltage', icon: Zap },
    { id: 'Bearing Fault', icon: ShieldAlert },
    { id: 'Overheating', icon: AlertTriangle },
    { id: 'Overspeed', icon: Activity },
  ]

  useEffect(() => {
    const fetchStatus = () => {
      fetch('http://localhost:8000/scenario-status')
        .then(res => res.json())
        .then(data => {
            setStatus(data)
            if (!data.active) setErrorMsg(null)
        })
        .catch(err => console.error(err))
    }
    
    fetchStatus()
    const interval = setInterval(fetchStatus, 1000)
    return () => clearInterval(interval)
  }, [])

  const triggerScenario = async (scenario_name) => {
    setErrorMsg(null)
    try {
      const res = await fetch('http://localhost:8000/inject-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: scenario_name, duration: 5 })
      })
      if (!res.ok) {
        const error = await res.json()
        setErrorMsg(error.detail || "Failed to inject scenario")
      } else {
        setStatus({ active: true, scenario: scenario_name, remaining_time: 5 })
      }
    } catch (e) {
      setErrorMsg("Network error contacting API")
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8">
      <button 
        onClick={() => navigate('/')} 
        className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-10 shadow-sm">
        <h2 className="text-2xl font-semibold tracking-tight text-gray-900 mb-2">Scenario Simulation Panel</h2>
        <p className="text-gray-500 font-light mb-8">
          Inject mathematical fault conditions directly into the backend processing pipeline. These bypass the raw edge hardware to test AI Auto-Override rules instantaneously.
        </p>

        {errorMsg && (
          <div className="bg-red-50 text-red-800 border border-red-200 rounded-xl p-4 mb-6 font-medium text-sm flex items-center gap-3">
            <AlertTriangle className="w-5 h-5" /> {errorMsg}
          </div>
        )}

        {status.active && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 md:p-10 shadow-xl text-white mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden relative">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-red-900/30 rounded-full blur-3xl pointer-events-none"></div>
            <div className="flex items-center gap-5 z-10">
              <div className="relative flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500"></span>
              </div>
              <div>
                <h3 className="text-gray-400 text-sm font-semibold uppercase tracking-wider mb-1">Active Test Target</h3>
                <p className="text-2xl font-bold tracking-tight">{status.scenario}</p>
              </div>
            </div>
            <div className="text-left md:text-right z-10">
               <span className="text-5xl font-light tracking-tighter text-white">{status.remaining_time}</span>
               <span className="text-gray-500 font-medium ml-2 uppercase text-sm tracking-widest">sec remaining</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {scenarios.map((s) => {
            const Icon = s.icon
            return (
              <button
                key={s.id}
                disabled={status.active}
                onClick={() => triggerScenario(s.id)}
                className={`flex flex-col items-center justify-center p-6 rounded-xl border transition-all ${
                  status.active 
                    ? 'opacity-40 cursor-not-allowed bg-gray-50 border-gray-100 text-gray-400'
                    : 'bg-white border-gray-200 hover:border-gray-900 hover:shadow-md text-gray-800'
                }`}
              >
                <Icon className={`w-8 h-8 mb-3 ${status.active ? 'text-gray-300' : 'text-gray-900'}`} strokeWidth={1.5} />
                <span className="font-semibold text-sm text-center leading-tight">{s.id}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
