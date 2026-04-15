import { Activity, Zap, Cpu, Server, Clock } from 'lucide-react'

import { useEffect, useState } from 'react'

export default function TopBar({ insights, connectionStatus, lastReceivedTime }) {
  const [secondsAgo, setSecondsAgo] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsAgo(Math.floor((Date.now() - lastReceivedTime) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [lastReceivedTime])

  const getStatusColor = (status) => {
    switch(status) {
      case 'Normal': return 'text-green-700 bg-green-50 border-green-200 shadow-sm'
      case 'Warning': return 'text-yellow-700 bg-yellow-50 border-yellow-200 shadow-sm'
      case 'Critical': return 'text-red-700 bg-red-50 border-red-200 shadow-sm'
      default: return 'text-gray-400 bg-white border-gray-100'
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-gray-200 p-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white rounded-lg border border-gray-200 shadow-sm">
            <Cpu className="w-5 h-5 text-gray-800" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="font-semibold text-xl leading-tight tracking-tight text-gray-900">Motor Health Monitoring System</h1>
            <p className="text-xs text-gray-500 font-medium tracking-wide uppercase mt-0.5">Predictive Maintenance</p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-center">
          
          <div className={`px-4 py-1.5 rounded-full border flex items-center gap-2 ${getStatusColor(insights.status)}`}>
            {insights.status === 'Normal' && <Activity className="w-3.5 h-3.5" />}
            {insights.status === 'Warning' && <Zap className="w-3.5 h-3.5" />}
            {insights.status === 'Critical' && <Zap className="w-3.5 h-3.5 fill-current" />}
            <span className="text-sm font-semibold tracking-wide uppercase">{insights.status}</span>
          </div>

          <div className="px-4 py-1.5 rounded-full border border-gray-200 bg-white shadow-sm flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connectionStatus === 'Connected' ? 'bg-gray-800' : connectionStatus === 'Connecting...' ? 'bg-gray-400 animate-pulse' : 'bg-red-500 animate-ping'}`}></div>
            <span className="text-sm font-semibold text-gray-900">{connectionStatus}</span>
          </div>

          <div className="px-4 py-1.5 rounded-full border border-gray-200 bg-white shadow-sm flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-blue-500" strokeWidth={2} />
            <span className="text-sm font-semibold text-gray-900">Data Source: Firebase (Live)</span>
          </div>
          
          <div className="px-4 py-1.5 rounded-full border border-gray-200 bg-white shadow-sm flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.5} />
            <span className="text-sm font-medium text-gray-500">Last Updated: </span>
            <span className="text-sm font-semibold text-gray-900">
              {secondsAgo < 0 ? 0 : secondsAgo} sec ago
            </span>
          </div>
          
        </div>
      </div>
    </header>
  )
}
