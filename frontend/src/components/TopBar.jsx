import { Activity, Zap, Cpu, Server, Clock } from 'lucide-react'

export default function TopBar({ insights, connectionStatus, navigate, currentPath }) {
  const getStatusColor = (status) => {
    switch(status) {
      case 'Normal': return 'text-gray-500 bg-white border-gray-200 shadow-sm'
      case 'Warning': return 'text-gray-900 bg-gray-100 border-gray-300 shadow-sm'
      case 'Critical': return 'text-black bg-gray-200 border-gray-400 shadow-sm'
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
            <Server className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.5} />
            <span className="text-sm font-medium text-gray-500">Mode: </span>
            <span className="text-sm font-semibold text-gray-900 capitalize">{insights.system_mode}</span>
          </div>
          
          <div className="px-4 py-1.5 rounded-full border border-gray-200 bg-white shadow-sm flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.5} />
            <span className="text-sm font-medium text-gray-500">Latency: </span>
            <span className="text-sm font-semibold text-gray-900">
              {insights.latency_ms}ms
            </span>
          </div>

          {currentPath !== '/scenarios' && navigate && (
            <button 
              onClick={() => navigate('/scenarios')}
              className="px-4 py-1.5 rounded-full bg-gray-900 text-white shadow-sm flex items-center gap-2 font-semibold text-sm hover:bg-black transition-colors ml-2"
            >
              Test Scenarios
            </button>
          )}
          
        </div>
      </div>
    </header>
  )
}
