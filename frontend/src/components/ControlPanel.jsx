import { Power, StopCircle, Play, SlidersHorizontal, Cpu } from 'lucide-react'

export default function ControlPanel({ controlState, setControlState }) {
  const isAuto = controlState.mode === 'Auto'

  const updateBackend = (newState) => {
    fetch('http://localhost:8000/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newState)
    }).catch(err => console.error("Control update failed:", err))
  }

  const handleModeToggle = () => {
    const nextMode = isAuto ? 'Manual' : 'Auto'
    const newState = { ...controlState, mode: nextMode, action: `Switched to ${nextMode} Mode` }
    setControlState(newState)
    updateBackend(newState)
  }

  const handleRelay = (actionStr) => {
    if (isAuto) return
    const newState = { ...controlState, relay: actionStr, action: `Manual Relay Update: ${actionStr}` }
    setControlState(newState)
    updateBackend(newState)
  }

  const handleFrequency = (e) => {
    if (isAuto) return
    const val = parseFloat(e.target.value)
    const newState = { ...controlState, frequency: val, action: `Frequency adjusted to ${val}Hz` }
    setControlState(newState)
    updateBackend(newState)
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl text-white relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-gray-800/50 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="flex justify-between items-start mb-6 border-b border-gray-800 pb-4">
        <div className="z-10">
          <h3 className="text-gray-100 font-semibold tracking-wide flex items-center gap-2">
            <Cpu className="w-5 h-5 text-gray-400" /> Industrial Control Box
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-medium italic">{controlState.action}</p>
        </div>
        
        <button 
          onClick={handleModeToggle}
          className={`z-10 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border ${
            isAuto ? 'bg-blue-900/40 text-blue-400 border-blue-800' : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
          }`}
        >
          {isAuto ? 'Auto Mode' : 'Manual Mode'}
        </button>
      </div>

      <div className="space-y-6 z-10 relative">
        <div>
          <div className="flex justify-between items-center mb-3">
            <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Frequency
            </label>
            <span className="text-xl font-medium tracking-tighter text-white">{controlState.frequency.toFixed(1)} <span className="text-xs text-gray-500 font-normal">Hz</span></span>
          </div>
          <input 
            type="range" min="0" max="50" step="0.5" 
            value={controlState.frequency} 
            onChange={handleFrequency}
            disabled={isAuto}
            className={`w-full h-2 rounded-lg appearance-none cursor-pointer ${isAuto ? 'bg-gray-800 cursor-not-allowed' : 'bg-gray-700'}`}
          />
        </div>

        <div>
          <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-3 block">Drive Relays</label>
          <div className="grid grid-cols-3 gap-3">
            <button 
              disabled={isAuto}
              onClick={() => handleRelay('Start')}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-colors ${
                controlState.relay === 'Start' ? 'bg-white/10 border-white text-white shadow-[0_0_15px_rgba(255,255,255,0.2)]' : 'bg-gray-800/50 border-gray-700 text-gray-500'
              } ${isAuto ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800 text-gray-400'}`}
            >
              <Play className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Start</span>
            </button>
            <button 
              disabled={isAuto}
              onClick={() => handleRelay('Stop')}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-colors ${
                controlState.relay === 'Stop' ? 'bg-gray-600 border-gray-500 text-white' : 'bg-gray-800/50 border-gray-700 text-gray-500'
              } ${isAuto ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800 text-gray-400'}`}
            >
              <StopCircle className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Stop</span>
            </button>
            <button 
              disabled={isAuto}
              onClick={() => handleRelay('Emergency Stop')}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                controlState.relay === 'Emergency Stop' ? 'bg-red-600 border-red-500 text-white animate-[pulse_1s_ease-in-out_infinite]' : 'bg-gray-800/50 border-gray-700 text-gray-500'
              } ${isAuto ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-900/50 hover:border-red-900 hover:text-red-400 text-gray-400'}`}
            >
              <Power className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-center mt-0.5">E-Stop</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
