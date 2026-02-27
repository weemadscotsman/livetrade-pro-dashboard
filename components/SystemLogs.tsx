import React, { useRef, useEffect } from 'react';
import { LogEntry } from '../types';

interface SystemLogsProps {
  logs: LogEntry[];
}

const SystemLogs: React.FC<SystemLogsProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getTypeColor = (type: LogEntry['type']) => {
    switch(type) {
      case 'trade': return 'text-purple-400';
      case 'error': return 'text-red-500';
      case 'success': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'config': return 'text-blue-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="h-full bg-gray-950 rounded-lg border border-gray-800 flex flex-col font-mono text-xs overflow-hidden">
      <div className="bg-gray-900 px-3 py-1.5 border-b border-gray-800 flex justify-between items-center">
        <span className="text-gray-400 font-bold uppercase">System Terminal</span>
        <div className="flex gap-1.5">
           <div className="w-2 h-2 rounded-full bg-red-500"></div>
           <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
           <div className="w-2 h-2 rounded-full bg-green-500"></div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {logs.map((log) => (
          <div key={log.id} className="flex gap-2 hover:bg-gray-900/50 p-0.5 rounded">
            <span className="text-gray-600 shrink-0">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
            <span className={`${getTypeColor(log.type)} break-all`}>
                {log.type === 'trade' && '⚡ '}
                {log.message}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default SystemLogs;
