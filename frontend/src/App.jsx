import { useEffect, useState, useRef } from 'react'
import TopSection from './components/TopSection'
import SensorGrid from './components/SensorGrid'
import AlertPanel from './components/AlertPanel'
import PredictionPanel from './components/PredictionPanel'
import ControlPanel from './components/ControlPanel'
import ActionLogPanel from './components/ActionLogPanel'
import RealtimeCharts from './components/RealtimeCharts'
import ScenarioSimulation from './components/ScenarioSimulation'

export default function App() {
  const [data, setData] = useState({
    temperature: 0, vibration: 0, current: 0,
    voltage: 0, rpm: 0, power_factor: 0
  })
  
  const [insights, setInsights] = useState(null)
  const lastValidInsights = useRef(null)

  const [controlState, setControlState] = useState({
    mode: "Auto", frequency: 50.0, relay: "Start", action: "System Initialized"
  })
  
  const [history, setHistory] = useState([])
  const wsRef = useRef(null)
  
  const [connectionStatus, setConnectionStatus] = useState("Connecting...")
  const lastReceivedTime = useRef(Date.now())

  const [logPairs, setLogPairs] = useState([])
  let logIdCounter = useRef(0)

  const addLog = (text) => {
    setLogPairs(prev => {
      const newLog = { id: logIdCounter.current++, time: new Date().toLocaleTimeString(), text }
      const newArray = [...prev, newLog]
      if (newArray.length > 30) newArray.shift() // Keep last 30 logs globally
      return newArray
    })
  }

  useEffect(() => {
    connectWS()
    fetch('http://localhost:8000/control-state')
      .then(res => res.json())
      .then(res => {
        setControlState(res)
        addLog(res.action || 'System State Fetched')
      })
      .catch(err => console.error("Control fetch error:", err))

    const connChecker = setInterval(() => {
      const diff = Date.now() - lastReceivedTime.current
      if (diff > 4000) {
        setConnectionStatus(prev => prev !== "Disconnected" ? "Disconnected" : prev)
      } else if (diff < 3000) {
        setConnectionStatus(prev => prev !== "Connected" ? "Connected" : prev)
      }
    }, 1000)
    
    return () => clearInterval(connChecker)
  }, [])
  
  const connectWS = () => {
    const ws = new WebSocket('ws://localhost:8000/ws')
    wsRef.current = ws
    
    ws.onmessage = (event) => {
      lastReceivedTime.current = Date.now()
      setConnectionStatus(prev => prev !== "Connected" ? "Connected" : prev)

      const payload = JSON.parse(event.data)
      
      // Since backend payload was flattened, 'payload' itself contains the telemetry
      if (payload.temperature !== undefined) {
        const telemetry = {
          temperature: payload.temperature,
          vibration: payload.vibration,
          current: payload.current,
          voltage: payload.voltage,
          rpm: payload.rpm
        }
        setData(telemetry)
        setHistory(prev => {
          const newHist = [...prev, { time: new Date().toLocaleTimeString(), ...telemetry }]
          if (newHist.length > 20) newHist.shift()
          return newHist
        })
      }
      
      if (payload.status) {
        if (payload.health_score > 0) {
          lastValidInsights.current = payload
          setInsights(payload)
        } else if (payload.status === 'Critical') {
          // Explicitly allowed 0 if it's watchdog sensor disconnect
          lastValidInsights.current = payload
          setInsights(payload)
        } else if (lastValidInsights.current) {
          setInsights(lastValidInsights.current)
        }
      }

      if (payload.control_state) {
        setControlState(prev => {
          if (prev.action !== payload.control_state.action) {
            addLog(payload.control_state.action)
          }
          return payload.control_state
        })
      }
    }
    
    ws.onclose = () => {
      setTimeout(connectWS, 2000)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-gray-200 pb-10">
      
      {insights ? (
        <TopSection insights={insights} connectionStatus={connectionStatus} lastReceivedTime={lastReceivedTime.current} />
      ) : (
        <div className="bg-white border-b border-gray-200 p-6 flex items-center gap-6 shadow-sm animate-pulse">
          <div className="w-20 h-20 bg-gray-200 rounded-full"></div>
          <div>
            <div className="w-48 h-6 bg-gray-200 rounded mb-2"></div>
            <div className="w-32 h-4 bg-gray-100 rounded"></div>
          </div>
        </div>
      )}

      <main className="p-4 md:p-6 lg:p-8 max-w-screen-2xl mx-auto">
        <div className="flex flex-col xl:flex-row gap-6">

          {/* ── LEFT / CENTRE: Health + Prediction + Alerts + Control ── */}
          <div className="xl:w-[480px] flex-shrink-0 flex flex-col gap-6">
            {insights ? (
              <>
                {/* Motor Health card */}
                {(() => {
                  const s = insights.health_score
                  const stroke = s > 80 ? '#16a34a' : s >= 50 ? '#ca8a04' : '#dc2626'
                  const bg = insights.status === 'Normal' ? 'bg-green-50 border-green-200' : insights.status === 'Warning' ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200'
                  const textColor = insights.status === 'Normal' ? 'text-green-700' : insights.status === 'Warning' ? 'text-yellow-700' : 'text-red-700'
                  return (
                    <div className={`rounded-2xl border p-5 flex items-center gap-6 ${bg}`}>
                      <div className="relative flex-shrink-0">
                        <svg className="w-20 h-20 -rotate-90">
                          <circle cx="40" cy="40" r="36" stroke="#e5e7eb" strokeWidth="5" fill="transparent" />
                          <circle cx="40" cy="40" r="36" stroke={stroke} strokeWidth="5" strokeLinecap="round"
                            fill="transparent" strokeDasharray="226"
                            strokeDashoffset={226 - (226 * s) / 100}
                            className="transition-all duration-1000 ease-out" />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold" style={{ color: stroke }}>{s}</span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Motor Health</div>
                        <div className={`text-3xl font-black uppercase tracking-wide ${textColor}`}>{insights.status}</div>
                        <div className="text-xs text-gray-400 mt-1 font-medium">Industrial Diagnostics</div>
                      </div>
                    </div>
                  )
                })()}

                <PredictionPanel insights={insights} />
                <AlertPanel insights={insights} />
                <ControlPanel isAuto={controlState.mode === 'Auto'} setControlState={setControlState} addLog={addLog} />
                <ScenarioSimulation addLog={addLog} />
              </>
            ) : (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 text-center text-gray-400 animate-pulse">
                Waiting for data...
              </div>
            )}
          </div>

          {/* ── RIGHT: Charts (top) + Sensor Grid + Action Logs ── */}
          <div className="flex-1 min-w-0 flex flex-col gap-6">
            {history.length > 0 && <RealtimeCharts history={history} />}
            <SensorGrid data={data} previousData={history[history.length - 2] || data} />
            <ActionLogPanel logPairs={logPairs} />
          </div>

        </div>
      </main>
    </div>
  )
}

