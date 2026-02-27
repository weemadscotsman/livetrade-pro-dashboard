import React from 'react';
import { RegimePerformance, MarketRegime } from '../types';

interface RegimeMatrixProps {
  currentRegime: MarketRegime;
}

const regimes: MarketRegime[] = ['trending_up', 'trending_down', 'ranging', 'volatile', 'compression'];

const RegimeMatrix: React.FC<RegimeMatrixProps> = ({ currentRegime }) => {
  return (
    <div className="h-full bg-gray-900 rounded-lg border border-gray-800 p-3 overflow-y-auto">
      <h3 className="text-gray-400 text-xs font-mono font-bold uppercase mb-3">Market Regime Detection</h3>
      <div className="grid grid-cols-1 gap-2">
        {regimes.map((regime) => {
          const isActive = currentRegime === regime;
          return (
            <div 
              key={regime}
              className={`
                relative p-2 rounded border flex items-center justify-between transition-all duration-300
                ${isActive ? 'bg-blue-900/20 border-blue-500/50 shadow-[0_0_10px_rgba(59,130,246,0.2)]' : 'bg-gray-800/50 border-gray-700 text-gray-500'}
              `}
            >
              <div className="flex flex-col">
                <span className={`text-xs font-bold uppercase ${isActive ? 'text-blue-400' : ''}`}>
                  {regime.replace('_', ' ')}
                </span>
                <span className="text-[10px] opacity-70">
                    {isActive ? 'ACTIVE DETECTED' : 'INACTIVE'}
                </span>
              </div>
              {isActive && (
                <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse-fast"></div>
              )}
            </div>
          );
        })}
      </div>
      
      <div className="mt-4 pt-4 border-t border-gray-800">
        <h4 className="text-[10px] text-gray-500 uppercase mb-2">Model Confidence</h4>
        <div className="w-full bg-gray-800 rounded-full h-1.5 mb-1">
            <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '85%' }}></div>
        </div>
        <div className="flex justify-between text-[10px] text-gray-400">
            <span>Vision: 85%</span>
            <span>Pine: 92%</span>
        </div>
      </div>
    </div>
  );
};

export default RegimeMatrix;
