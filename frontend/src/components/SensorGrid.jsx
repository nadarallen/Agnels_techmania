import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'

export default function SensorGrid({ data, previousData }) {
  const sensors = [
    { key: 'temperature', label: 'Temperature', unit: '°C' },
    { key: 'vibration',   label: 'Vibration',   unit: 'mm/s' },
    { key: 'current',     label: 'Current',      unit: 'A' },
    { key: 'voltage',     label: 'Voltage',      unit: 'V' },
    { key: 'rpm',         label: 'Speed',        unit: 'RPM' },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      {sensors.map(s => {
        const value = data[s.key] || 0
        const prev = previousData ? previousData[s.key] : value
        
        let colorClass = 'bg-white border-gray-200 text-gray-900'
        let iconColor = 'text-gray-400'
        
        if (s.key === 'temperature') {
          if (value >= 60) { colorClass = 'bg-red-50 border-red-200 text-red-700'; iconColor = 'text-red-500'; }
          else { colorClass = 'bg-green-50 border-green-200 text-green-700'; iconColor = 'text-green-500'; }
        } else if (s.key === 'voltage') {
          if (value < 210 || value > 240) { colorClass = 'bg-red-50 border-red-200 text-red-700'; iconColor = 'text-red-500'; }
          else { colorClass = 'bg-green-50 border-green-200 text-green-700'; iconColor = 'text-green-500'; }
        } else if (s.key === 'current') {
          if (value >= 14) { colorClass = 'bg-red-50 border-red-200 text-red-700'; iconColor = 'text-red-500'; }
          else { colorClass = 'bg-green-50 border-green-200 text-green-700'; iconColor = 'text-green-500'; }
        } else if (s.key === 'vibration') {
          if (value >= 3.0) { colorClass = 'bg-red-50 border-red-200 text-red-700'; iconColor = 'text-red-500'; }
          else { colorClass = 'bg-green-50 border-green-200 text-green-700'; iconColor = 'text-green-500'; }
        }

        return (
          <div key={s.key} className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden ${colorClass}`}>
            
            <div className={`text-sm font-semibold mb-1 pl-1 opacity-70`}>{s.label}</div>
            <div className="flex items-end gap-1.5 focus:outline-none pl-1">
              <div className="text-4xl tracking-tight font-bold">
                {value.toFixed(1)}
              </div>
              <div className="text-sm font-semibold mb-1.5 opacity-60">{s.unit}</div>
            </div>
            
            <div className="mt-4 flex items-center gap-1.5 border-t border-black/5 pt-3 pl-1">
              {value > prev ? (
                <ArrowUpRight className={`w-4 h-4 ${iconColor}`} strokeWidth={2.5} />
              ) : value < prev ? (
                <ArrowDownRight className={`w-4 h-4 ${iconColor}`} strokeWidth={2.5} />
              ) : (
                <Minus className="w-4 h-4 opacity-50" strokeWidth={2} />
              )}
              <span className="text-xs font-semibold tracking-wider opacity-60">vs prev</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
