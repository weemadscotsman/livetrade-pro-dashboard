import React from 'react';
import { OrderBook as IOrderBook } from '../types';

interface OrderBookProps {
  data: IOrderBook | null;
}

const OrderBook: React.FC<OrderBookProps> = ({ data }) => {
  if (!data) return <div className="flex items-center justify-center h-full text-gray-500 font-mono text-sm">Loading Book...</div>;

  const maxTotal = Math.max(
    data.bids[data.bids.length - 1]?.total || 0,
    data.asks[data.asks.length - 1]?.total || 0
  );

  return (
    <div className="h-full bg-gray-900 rounded-lg border border-gray-800 flex flex-col overflow-hidden font-mono text-xs">
      <div className="grid grid-cols-3 p-2 bg-gray-850 text-gray-500 font-bold border-b border-gray-800">
        <div className="text-left">Price</div>
        <div className="text-right">Size</div>
        <div className="text-right">Total</div>
      </div>
      
      <div className="flex-1 overflow-y-auto relative no-scrollbar">
        {/* Asks (Sells) - Red - Reverse order to show lowest ask at bottom */}
        <div className="flex flex-col-reverse">
            {data.asks.slice(0, 15).map((ask, i) => (
            <div key={`ask-${i}`} className="grid grid-cols-3 relative hover:bg-gray-800 cursor-pointer">
                {/* Depth Visualizer */}
                <div 
                    className="absolute top-0 right-0 bottom-0 bg-red-900 opacity-20 transition-all duration-200"
                    style={{ width: `${(ask.total / maxTotal) * 100}%` }}
                />
                <div className="relative z-10 text-red-500 pl-2 py-0.5">{ask.price.toFixed(2)}</div>
                <div className="relative z-10 text-gray-300 text-right py-0.5">{ask.quantity.toFixed(4)}</div>
                <div className="relative z-10 text-gray-500 text-right pr-2 py-0.5">{ask.total.toFixed(2)}</div>
            </div>
            ))}
        </div>
        
        {/* Spread Info */}
        <div className="py-1 bg-gray-800 text-center text-gray-400 border-y border-gray-700 my-0.5">
           Spread: {(data.asks[0].price - data.bids[0].price).toFixed(2)} 
           <span className="text-xs ml-2 opacity-50">
               ({((data.asks[0].price - data.bids[0].price)/data.asks[0].price * 100).toFixed(3)}%)
           </span>
        </div>

        {/* Bids (Buys) - Green */}
        <div>
            {data.bids.slice(0, 15).map((bid, i) => (
            <div key={`bid-${i}`} className="grid grid-cols-3 relative hover:bg-gray-800 cursor-pointer">
                <div 
                    className="absolute top-0 right-0 bottom-0 bg-green-900 opacity-20 transition-all duration-200"
                    style={{ width: `${(bid.total / maxTotal) * 100}%` }}
                />
                <div className="relative z-10 text-green-500 pl-2 py-0.5">{bid.price.toFixed(2)}</div>
                <div className="relative z-10 text-gray-300 text-right py-0.5">{bid.quantity.toFixed(4)}</div>
                <div className="relative z-10 text-gray-500 text-right pr-2 py-0.5">{bid.total.toFixed(2)}</div>
            </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default OrderBook;
