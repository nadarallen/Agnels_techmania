import { ShieldCheck, ShieldAlert, Zap, AlertTriangle, Crosshair } from 'lucide-react'

export default function InsightsPanel({ insights }) {
  
  const hColor = insights.health_score > 80 ? 'text-green-600' : insights.health_score >= 50 ? 'text-yellow-500' : 'text-red-600'
  const strokeColor = insights.health_score > 80 ? '#16a34a' : insights.health_score >= 50 ? '#eab308' : '#dc2626'

  return (
    <div className="space-y-6">
      
      {/* Data Label Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
        <h3 className="text-blue-800 text-sm font-semibold uppercase tracking-wide">Signal Status</h3>
        <p className="text-sm font-bold text-blue-900 bg-white rounded-lg p-2 border border-blue-200">
          Actively Polling Live Source
        </p>
      </div>

      {/* Health Score */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center relative shadow-sm">
        <h3 className="text-gray-900 text-sm font-semibold mb-6">Motor Health Score</h3>
        <div className="relative flex items-center justify-center">
          <svg className="w-32 h-32 transform -rotate-90">
            <circle cx="64" cy="64" r="60" stroke="#f3f4f6" strokeWidth="6" fill="transparent" />
            <circle cx="64" cy="64" r="60" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" fill="transparent" strokeDasharray="377" strokeDashoffset={377 - (377 * insights.health_score) / 100} className="transition-all duration-1000 ease-out" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-5xl font-light tracking-tighter ${hColor}`}>{insights.health_score}</span>
          </div>
        </div>
      </div>

      {/* Prediction Logic */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm border-t-2 border-t-black">
        <h3 className="text-gray-800 text-sm font-semibold mb-4 flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-gray-400" /> AI Prediction
        </h3>
        
        {insights.predicted_fault !== "None" ? (
          <div className="bg-gray-50 border border-gray-300 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-black mt-0.5 shrink-0" strokeWidth={2} />
              <div className="w-full">
                <h4 className="text-black font-bold text-lg mb-1 leading-tight">{insights.predicted_fault}</h4>
                <div className="flex items-center gap-3 mt-3 w-full">
                  <div className="flex-1 bg-gray-200 rounded-full h-1">
                    <div className="bg-black h-1 rounded-full" style={{ width: `${insights.confidence}%` }}></div>
                  </div>
                  <span className="text-xs font-bold text-gray-600">{Math.round(insights.confidence)}%</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-gray-400 shrink-0" strokeWidth={1.5} />
            <div>
              <h4 className="text-gray-900 font-medium">No Faults Predicted</h4>
              <p className="text-xs text-gray-500 mt-0.5">System operating normally</p>
            </div>
          </div>
        )}
      </div>

      {/* Alerts */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-gray-800 text-sm font-semibold mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-gray-400" /> Active Alerts
        </h3>
        {insights.alerts?.length > 0 ? (
          <div className="space-y-2">
            {insights.alerts.map((alert, i) => (
              <div key={i} className="flex flex-col gap-1 p-3 rounded-lg bg-gray-50 border border-gray-200 border-l-2 border-l-black">
                <div className="flex items-start gap-2">
                  <span className="text-sm font-medium text-black leading-tight">{alert}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-gray-400 p-3 text-center border border-dashed border-gray-200 rounded-lg">No active alerts</div>
        )}
      </div>

      {/* Actions */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-gray-800 text-sm font-semibold mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-gray-400" /> Recommended Actions
        </h3>
        {insights.recommended_action?.length > 0 ? (
          <ul className="space-y-2">
            {insights.recommended_action.map((action, i) => (
              <li key={i} className="bg-white text-gray-700 text-sm py-2 px-3 rounded-lg border border-gray-200 flex gap-3 items-center">
                <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                <span className="font-medium">{action}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-sm text-gray-400">No actions required</div>
        )}
      </div>

    </div>
  )
}
