import { useEffect, useState, useRef } from 'react'
import TopBar from './components/TopBar'
import SensorGrid from './components/SensorGrid'
import RealtimeCharts from './components/RealtimeCharts'
import InsightsPanel from './components/InsightsPanel'
import ControlPanel from './components/ControlPanel'
import ScenarioSimulation from './components/ScenarioSimulation'

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname)

  useEffect(() => {
    const handleLocationChange = () => setCurrentPath(window.location.pathname)
    window.addEventListener('popstate', handleLocationChange)
    return () => window.removeEventListener('popstate', handleLocationChange)
  }, [])

  const navigate = (path) => {
    window.history.pushState({}, '', path)
    setCurrentPath(path)
  }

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

  useEffect(() => {
    connectWS()
    
    const connChecker = setInterval(() => {
      const diff = Date.now() - lastReceivedTime.current
      if (diff > 4000) {
        setConnectionStatus(prev => prev !== "Disconnected" ? "Disconnected" : prev)
      } else if (diff < 3000) {
        setConnectionStatus(prev => prev !== "Connected" ? "Connected" : prev)
      }
    }, 1000)
    
    fetch('http://localhost:8000/control-state')
      .then(res => res.json())
      .then(res => setControlState(res))
      .catch(err => console.error("Control fetch error:", err))

    const interval = setInterval(() => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        fetch('http://localhost:8000/latest')
          .then(res => res.json())
          .then(res => {
            if (res && res.status && res.health_score > 0) {
              lastValidInsights.current = res
              setInsights(res)
            }
          })
          .catch(err => console.error("Polling error:", err))
      }
    }, 1000)
    
    return () => {
      clearInterval(interval)
      clearInterval(connChecker)
    }
  }, [])
  
  const connectWS = () => {
    const ws = new WebSocket('ws://localhost:8000/ws')
    wsRef.current = ws
    
    ws.onmessage = (event) => {
      lastReceivedTime.current = Date.now()
      setConnectionStatus(prev => prev !== "Connected" ? "Connected" : prev)

      const payload = JSON.parse(event.data)
      if (payload.data && Object.keys(payload.data).length > 0) {
        setData(payload.data)
        setHistory(prev => {
          const newHist = [...prev, { time: new Date().toLocaleTimeString(), ...payload.data }]
          if (newHist.length > 20) newHist.shift()
          return newHist
        })
      }
      
      console.log("WS Received:", payload.insights)
      if (payload.insights) {
        if (payload.insights.health_score > 0 && payload.insights.status) {
          lastValidInsights.current = payload.insights
          setInsights(payload.insights)
        } else if (payload.insights.status === 'Critical') {
          // Explicitly allowed 0 if it's watchdog sensor disconnect
          lastValidInsights.current = payload.insights
          setInsights(payload.insights)
        } else if (lastValidInsights.current) {
          // Fallback logic
          setInsights(lastValidInsights.current)
        }
      }

      if (payload.control) {
        setControlState(payload.control)
      }
    }
    
    ws.onclose = () => {
      setTimeout(connectWS, 2000)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-gray-200 pb-10">
      <TopBar insights={insights || { status: 'Loading', system_mode: '-', latency_ms: 0 }} connectionStatus={connectionStatus} navigate={navigate} currentPath={currentPath} />
      
      {currentPath === '/scenarios' ? (
        <ScenarioSimulation navigate={navigate} />
      ) : (
        <main className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            <SensorGrid data={data} previousData={history[history.length - 2] || data} />
            <RealtimeCharts history={history} />
          </div>
          <div className="xl:col-span-1 space-y-6">
            <ControlPanel controlState={controlState} setControlState={setControlState} />
            {insights ? (
              <InsightsPanel insights={insights} />
            ) : (
              <div className="bg-white border text-center border-gray-200 rounded-2xl p-6 shadow-sm text-gray-500 font-medium">
                <span className="inline-block animate-pulse">Waiting for sensor data...</span>
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  )
}
