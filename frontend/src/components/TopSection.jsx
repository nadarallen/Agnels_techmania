import { useEffect, useState } from 'react'

export default function TopSection({ insights, connectionStatus, lastReceivedTime }) {
  const [secondsAgo, setSecondsAgo] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsAgo(Math.floor((Date.now() - lastReceivedTime) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [lastReceivedTime])

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm">
      <h1 className="text-base font-black tracking-tight text-gray-900 uppercase">Motor Control System</h1>
      <div className="flex items-center gap-4">
        <div className="text-sm font-medium text-gray-500">
          Last update: <span className="font-bold text-gray-900">{secondsAgo < 0 ? 0 : secondsAgo}s ago</span>
        </div>
        <div className={`px-3 py-1 rounded-full border flex items-center gap-2 text-xs font-bold ${
          connectionStatus === 'Connected' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            connectionStatus === 'Connected' ? 'bg-green-500' : 'bg-red-500 animate-pulse'
          }`} />
          {connectionStatus}
        </div>
      </div>
    </div>
  )
}
