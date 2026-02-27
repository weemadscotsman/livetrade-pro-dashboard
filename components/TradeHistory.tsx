import React from 'react';
import { Trade } from '../types';

interface TradeHistoryProps {
  trades: Trade[];
  onClose: (id: string) => void;
}

const TradeHistory: React.FC<TradeHistoryProps> = ({ trades, onClose }) => {
  return (
    <div className="h-full bg-gray-900 rounded-lg border border-gray-800 flex flex-col font-mono text-xs">
       <div className="bg-gray-850 px-3 py-2 border-b border-gray-800 text-gray-400 font-bold uppercase flex justify-between">
           <span>Positions & History</span>
           <span>Total: {trades.length}</span>
       </div>
       <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left border-collapse">
              <thead className="bg-gray-800/50 text-gray-500 sticky top-0 z-10">
                  <tr>
                      <th className="p-2 font-normal">Time</th>
                      <th className="p-2 font-normal">Side</th>
                      <th className="p-2 font-normal">Entry</th>
                      <th className="p-2 font-normal">Current</th>
                      <th className="p-2 font-normal text-right">PnL (Net)</th>
                      <th className="p-2 font-normal text-right">Action</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                  {trades.length === 0 && (
                      <tr>
                          <td colSpan={6} className="text-center py-8 text-gray-600 italic">No trades executed yet.</td>
                      </tr>
                  )}
                  {trades.map(trade => {
                      const isProfit = trade.netPnL >= 0;
                      return (
                        <tr key={trade.id} className={`hover:bg-gray-800/50 transition-colors ${trade.status === 'CLOSED' ? 'opacity-50' : ''}`}>
                            <td className="p-2 text-gray-400">{new Date(trade.timestamp).toLocaleTimeString()}</td>
                            <td className={`p-2 font-bold ${trade.side === 'LONG' ? 'text-green-500' : 'text-red-500'}`}>
                                {trade.side}
                            </td>
                            <td className="p-2 text-gray-300">{trade.entryPrice.toFixed(2)}</td>
                            <td className="p-2 text-gray-300">
                                {trade.status === 'OPEN' ? trade.currentPrice.toFixed(2) : trade.exitPrice?.toFixed(2)}
                            </td>
                            <td className={`p-2 text-right font-bold ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
                                {trade.netPnL > 0 ? '+' : ''}{trade.netPnL.toFixed(2)}
                            </td>
                            <td className="p-2 text-right">
                                {trade.status === 'OPEN' ? (
                                    <button 
                                        onClick={() => onClose(trade.id)}
                                        className="bg-gray-700 hover:bg-gray-600 text-white px-2 py-0.5 rounded text-[10px]"
                                    >
                                        CLOSE
                                    </button>
                                ) : (
                                    <span className="text-gray-600 text-[10px]">CLOSED</span>
                                )}
                            </td>
                        </tr>
                      );
                  })}
              </tbody>
          </table>
       </div>
    </div>
  );
};

export default TradeHistory;
