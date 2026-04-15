import { useState } from 'react'
import { Power, ArrowDownToLine, RefreshCw, Cpu } from 'lucide-react'

export default function ControlPanel({ isAuto, setControlState, addLog }) {
  const [sliderValue, setSliderValue] = useState(50.0);
  const [lastValid, setLastValid] = useState(50.0);
  
  const handleAction = (type) => {
    let frequency = 50.0
    let relay = 'Start'
    let actionTxt = ''
    
    if (type === 'Emergency Stop') {
      frequency = 0.0
      relay = 'Emergency Stop'
      actionTxt = 'Manual Override: EMERGENCY STOP'
    } else if (type === 'Reduce Speed') {
      frequency = 25.0
      relay = 'Start'
      actionTxt = 'Manual Override: Speed Reduced to 25Hz'
    } else if (type === 'Reset System') {
      frequency = 50.0
      relay = 'Start'
      actionTxt = 'Manual Override: System Reset (50Hz)'
    }
    
    const newState = { mode: 'Manual', frequency, relay, action: actionTxt }
    setControlState(newState)
    if (addLog) addLog(actionTxt)

    fetch('http://localhost:8000/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newState)
    })
    .then(async res => {
      if (!res.ok) {
        const errorData = await res.json()
        alert(`ACCESS DENIED: ${errorData.detail}`)
      }
    })
    .catch(err => console.error("Control update failed:", err))
  }

  const toggleAuto = () => {
    const nextMode = isAuto ? 'Manual' : 'Auto'
    const newState = { mode: nextMode, frequency: 50.0, relay: 'Start', action: `Switched to ${nextMode} Mode` }
    setControlState(newState)
    if (addLog) addLog(`Switched to ${nextMode} Mode`)

    fetch('http://localhost:8000/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newState)
    })
    .then(async res => {
      if (!res.ok) {
        const errorData = await res.json()
        alert(`ACCESS DENIED: ${errorData.detail}`)
      }
    })
  }

  const handleSliderChange = (e) => {
    setSliderValue(parseFloat(e.target.value));
  };

  const handleSliderRelease = () => {
    const newState = { mode: 'Manual', frequency: sliderValue, relay: 'Start', action: `Frequency Override: ${sliderValue} Hz` };
    setControlState(newState);
    if (addLog) addLog(newState.action);

    fetch('http://localhost:8000/control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newState)
    })
    .then(async res => {
      if (!res.ok) {
        const errorData = await res.json()
        alert(`ACCESS DENIED: ${errorData.detail}`)
        setSliderValue(lastValid); // Rollback
      } else {
        setLastValid(sliderValue);
      }
    })
    .catch(err => {
      console.error("Control update failed:", err);
      setSliderValue(lastValid);
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm h-full flex flex-col">
      <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-100">
        <h3 className="text-gray-900 text-sm font-black flex items-center gap-2 uppercase tracking-tight">
          <Cpu className="w-4 h-4 text-gray-500" /> Control Actions
        </h3>
        <button 
          onClick={toggleAuto}
          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border ${
            isAuto ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-gray-100 text-gray-600 border-gray-300'
          }`}
        >
          {isAuto ? 'Auto Mode Active' : 'Manual Mode'}
        </button>
      </div>

      <div className="mb-6 flex flex-col pt-2">
        <label className="text-[11px] font-black text-gray-500 uppercase tracking-widest flex justify-between mb-3">
          <span>Frequency Regulator</span>
          <span className={isAuto ? "text-gray-400" : sliderValue >= 45 ? "text-red-500" : "text-green-500"}>{sliderValue.toFixed(1)} Hz</span>
        </label>
        <input 
          type="range" 
          min="0" max="50" step="0.5" 
          value={sliderValue} 
          onChange={handleSliderChange} 
          onMouseUp={handleSliderRelease}
          onTouchEnd={handleSliderRelease}
          disabled={isAuto} 
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer ${isAuto ? 'bg-gray-200' : 'bg-gray-300 accent-blue-600'}`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1">
        <button 
          onClick={() => handleAction('Emergency Stop')}
          disabled={isAuto}
          className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all text-sm font-bold uppercase tracking-wide h-full ${
            isAuto ? 'bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed' : 'bg-red-50 hover:bg-red-100 text-red-700 border-red-200 shadow-sm'
          }`}
        >
          <Power className="w-5 h-5 mb-1" /> E-Stop
        </button>

        <button 
          onClick={() => handleAction('Reduce Speed')}
          disabled={isAuto}
          className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all text-sm font-bold uppercase tracking-wide h-full ${
            isAuto ? 'bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed' : 'bg-yellow-50 hover:bg-yellow-100 text-yellow-700 border-yellow-200 shadow-sm'
          }`}
        >
          <ArrowDownToLine className="w-5 h-5 mb-1" /> Reduce Spd
        </button>

        <button 
          onClick={() => handleAction('Reset System')}
          disabled={isAuto}
          className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all text-sm font-bold uppercase tracking-wide h-full ${
            isAuto ? 'bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 shadow-sm'
          }`}
        >
          <RefreshCw className="w-5 h-5 mb-1" /> Reset
        </button>
      </div>
    </div>
  )
}
