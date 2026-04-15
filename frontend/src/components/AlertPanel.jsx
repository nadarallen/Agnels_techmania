import { AlertTriangle, Clock } from 'lucide-react'

export default function AlertPanel({ insights }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm h-full flex flex-col transition-all duration-300">
      <h3 className="text-gray-900 text-sm font-black mb-4 flex items-center gap-2 uppercase tracking-tight">
        <AlertTriangle className="w-4 h-4 text-orange-500" /> Active Alerts
      </h3>
      
      <div className="flex-1">
        {insights.alerts?.length > 0 ? (
          <ul className="space-y-3">
            {insights.alerts.map((alert, i) => (
              <li key={i} className="flex items-start gap-3 p-3 bg-red-50 border border-red-100 rounded-lg text-red-900 text-sm font-semibold">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></div>
                {alert}
              </li>
            ))}
          </ul>
        ) : (
          <div className="h-20 flex items-center justify-center border-2 border-dashed border-gray-100 rounded-xl text-sm font-semibold text-gray-400">
            No active alerts
          </div>
        )}
      </div>
    </div>
  )
}
