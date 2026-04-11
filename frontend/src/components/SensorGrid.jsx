import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'

export default function SensorGrid({ data, previousData }) {
  const sensors = [
    { key: 'temperature', label: 'Temperature', unit: '°C', normal: 65, critical: 80 },
    { key: 'vibration', label: 'Vibration', unit: 'mm/s', normal: 2.5, critical: 3.5 },
    { key: 'current', label: 'Current', unit: 'A', normal: 12, critical: 15 },
    { key: 'voltage', label: 'Voltage', unit: 'V', normal: 215, critical: 200, inverse: true },
    { key: 'rpm', label: 'Speed', unit: 'RPM', normal: 1400, critical: 1200, inverse: true },
    { key: 'power_factor', label: 'Power Factor', unit: '', normal: 0.9, critical: 0.8, inverse: true },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      {sensors.map(s => {
        const value = data[s.key] || 0
        const prev = previousData ? previousData[s.key] : value
        
        let state = 'normal'
        if (s.inverse) {
          if (value < s.critical) state = 'critical'
          else if (value < s.normal) state = 'warning'
        } else {
          if (value > s.critical) state = 'critical'
          else if (value > s.normal) state = 'warning'
        }

        const bgColors = {
          normal: 'bg-white border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300',
          warning: 'bg-gray-50 border-gray-300 shadow-sm hover:shadow-md hover:border-gray-400',
          critical: 'bg-gray-100 border-gray-400 shadow-sm hover:shadow-md hover:border-gray-500'
        }

        const textColors = {
          normal: 'text-gray-900',
          warning: 'text-gray-900 font-bold',
          critical: 'text-black font-black tracking-tighter'
        }

        return (
          <div key={s.key} className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden ${bgColors[state]}`}>
            {state === 'critical' && <div className="absolute top-0 left-0 w-1 h-full bg-black"></div>}
            {state === 'warning' && <div className="absolute top-0 left-0 w-1 h-full bg-gray-400"></div>}
            
            <div className="text-gray-500 text-sm font-medium mb-1 pl-1">{s.label}</div>
            <div className="flex items-end gap-1.5 focus:outline-none pl-1">
              <div className={`text-4xl tracking-tight ${textColors[state]}`}>
                {value.toFixed(1)}
              </div>
              <div className="text-gray-400 text-sm font-medium mb-1.5">{s.unit}</div>
            </div>
            
            <div className="mt-4 flex items-center gap-1.5 border-t border-gray-100 pt-3 pl-1">
              {value > prev ? (
                <ArrowUpRight className="w-4 h-4 text-gray-900" strokeWidth={2.5} />
              ) : value < prev ? (
                <ArrowDownRight className="w-4 h-4 text-gray-500" strokeWidth={2.5} />
              ) : (
                <Minus className="w-4 h-4 text-gray-300" strokeWidth={2} />
              )}
              <span className="text-xs font-medium text-gray-500 tracking-wider">vs prev</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
