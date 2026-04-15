import { Brain, FileSearch } from 'lucide-react'

export default function PredictionPanel({ insights }) {
  const getReason = (fault) => {
    switch(fault) {
      case 'Overload': return 'Parameter Trend: Current spiking while RPM dropping'
      case 'Overheating': return 'Parameter Trend: Consistent extreme temperature rise logged'
      case 'Bearing Fault': return 'Parameter Trend: High vibration coupled with moderate temperature rise'
      case 'Undervoltage': return 'Parameter Trend: Significant voltage drop accompanied by current pull'
      case 'Overvoltage': return 'Parameter Trend: Input supply voltage exceeding max bounds'
      default: return 'Sensors are reading within expected boundaries'
    }
  }

  const hasFault = insights.predicted_fault !== "None" && insights.predicted_fault !== "Signal Lost"

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm transition-all duration-300">
      <h3 className="text-gray-900 text-sm font-black mb-4 flex items-center gap-2 uppercase tracking-tight">
        <Brain className="w-4 h-4 text-purple-600" /> Prediction Engine
      </h3>

      {hasFault ? (
        <div className="space-y-4">
          <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
            <span className="block text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">Predicted Fault</span>
            <span className="block text-xl font-black text-purple-900">{insights.predicted_fault}</span>
            <div className="flex items-center gap-3 mt-3 w-full">
              <div className="flex-1 bg-purple-200 rounded-full h-1.5">
                <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: `${insights.confidence}%` }}></div>
              </div>
              <span className="text-xs font-bold text-purple-800">{Math.round(insights.confidence)}%</span>
            </div>
          </div>
          
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
            <span className="flex items-center gap-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2"><FileSearch className="w-3.5 h-3.5" /> Logical Reason</span>
            <p className="text-sm font-semibold text-gray-800 leading-snug">{getReason(insights.predicted_fault)}</p>
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center text-center h-32">
          <span className="font-bold text-gray-800 text-lg mb-1">System Healthy</span>
          <span className="text-sm font-medium text-gray-500">No fault trajectories detected</span>
        </div>
      )}
    </div>
  )
}
