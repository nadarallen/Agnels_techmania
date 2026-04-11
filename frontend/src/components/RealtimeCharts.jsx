import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function RealtimeCharts({ history }) {
  
  const customTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 p-3 rounded-lg shadow-lg outline-none">
          <p className="text-gray-400 text-xs mb-2 font-medium">{label}</p>
          {payload.map((p, i) => (
            <div key={i} className="flex flex-col">
              <span className="text-sm font-semibold text-gray-900">
                {p.name}: {p.value.toFixed(1)}
              </span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* Temp vs Vib Chart */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-gray-900 font-semibold mb-5 tracking-wide text-sm">Temperature & Vibration</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={history} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} tick={{fill: '#9ca3af'}} tickMargin={10} minTickGap={30} axisLine={false} tickLine={false} />
              <YAxis stroke="#9ca3af" fontSize={10} tick={{fill: '#9ca3af'}} axisLine={false} tickLine={false} />
              <Tooltip content={customTooltip} />
              {/* Solid black for Temp, dashed grey for Vib */}
              <Line type="monotone" dataKey="temperature" name="Temp" stroke="#000000" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="vibration" name="Vib" stroke="#9ca3af" strokeWidth={2} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-6 mt-2">
            <div className="flex items-center gap-2"><div className="w-3 h-0.5 bg-black"></div><span className="text-xs text-gray-500 font-medium">Temp</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-0.5 border-t-2 border-dashed border-gray-400"></div><span className="text-xs text-gray-500 font-medium">Vibration</span></div>
        </div>
      </div>

      {/* Current vs RPM Chart */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-gray-900 font-semibold mb-5 tracking-wide text-sm">Current & RPM Impact</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={history} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} tick={{fill: '#9ca3af'}} tickMargin={10} minTickGap={30} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" stroke="#9ca3af" fontSize={10} tick={{fill: '#9ca3af'}} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" stroke="#9ca3af" fontSize={10} tick={{fill: '#9ca3af'}} axisLine={false} tickLine={false} />
              <Tooltip content={customTooltip} />
              <Line yAxisId="left" type="monotone" dataKey="current" name="Current" stroke="#000000" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line yAxisId="right" type="monotone" dataKey="rpm" name="RPM" stroke="#d1d5db" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-6 mt-2">
            <div className="flex items-center gap-2"><div className="w-3 h-0.5 bg-black"></div><span className="text-xs text-gray-500 font-medium">Current</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-0.5 bg-gray-300"></div><span className="text-xs text-gray-500 font-medium">RPM</span></div>
        </div>
      </div>

    </div>
  )
}
