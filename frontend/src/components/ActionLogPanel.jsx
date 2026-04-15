import { useEffect, useRef } from 'react'
import { Terminal } from 'lucide-react'

export default function ActionLogPanel({ logPairs }) {
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logPairs])

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm h-full flex flex-col max-h-[300px]">
      <h3 className="text-gray-900 text-sm font-black mb-3 flex items-center gap-2 uppercase tracking-tight">
        <Terminal className="w-4 h-4 text-blue-600" /> System Actions Log
      </h3>
      
      <div ref={scrollRef} className="flex-1 overflow-y-auto pr-2 space-y-2 mt-2 scroll-smooth">
        {logPairs.map((log) => (
          <div key={log.id} className="text-sm bg-gray-50 p-2.5 rounded-lg border border-gray-100 flex items-start gap-3">
            <span className="text-xs font-mono text-gray-400 mt-0.5 shrink-0 whitespace-nowrap">{log.time}</span>
            <span className="font-medium text-gray-800 leading-snug">{log.text}</span>
          </div>
        ))}
        {logPairs.length === 0 && (
          <div className="text-gray-400 font-medium text-sm text-center italic mt-4">Awaiting system actions...</div>
        )}
      </div>
    </div>
  )
}
