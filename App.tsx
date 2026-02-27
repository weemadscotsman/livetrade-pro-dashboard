import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BinanceService } from './services/binanceService';
import { TradeEngine } from './services/tradeEngine';
import PriceChart from './components/PriceChart';
import OrderBook from './components/OrderBook';
import TradeHistory from './components/TradeHistory';
import SystemLogs from './components/SystemLogs';
import RegimeMatrix from './components/RegimeMatrix';
import { 
    SystemState, 
    LiveTradeFeed, 
    Trade, 
    Candle, 
    OrderBook as OrderBookType,
    LogEntry
} from './types';
import { INITIAL_BALANCE } from './constants';

const App: React.FC = () => {
  // --- State ---
  const [liveFeed, setLiveFeed] = useState<LiveTradeFeed | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [orderBook, setOrderBook] = useState<OrderBookType | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [connectionStatus, setConnectionStatus] = useState<'CONNECTED'|'CONNECTING'|'DISCONNECTED'|'ERROR'>('CONNECTING');
  
  // Refs for data that updates too fast for React state (optimization)
  const binanceService = useRef<BinanceService | null>(null);
  
  // Helper to add logs
  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
      const newLog = {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: Date.now(),
          message,
          type
      };
      setLogs(prev => [...prev.slice(-100), newLog]);
  }, []);

  // --- Initialization ---
  useEffect(() => {
    binanceService.current = new BinanceService('btcusdt');
    const svc = binanceService.current;

    svc.subscribe('connection', (status: any) => {
        setConnectionStatus(status);
        addLog(`Binance Connection: ${status}`, status === 'CONNECTED' ? 'success' : 'warning');
    });

    svc.subscribe('trade', (feed: LiveTradeFeed) => {
        setLiveFeed(prev => ({ ...prev, ...feed }));
    });

    svc.subscribe('kline', (candle: Candle) => {
        setCandles(prev => {
            const last = prev[prev.length - 1];
            if (last && last.time === candle.time) {
                // Update current candle
                const newCandles = [...prev];
                newCandles[newCandles.length - 1] = candle;
                return newCandles;
            } else {
                // New candle
                return [...prev.slice(-100), candle];
            }
        });
    });

    svc.subscribe('depth', (book: OrderBookType) => {
        setOrderBook(book);
    });

    svc.subscribe('stats', (stats: any) => {
        setLiveFeed(prev => prev ? ({ ...prev, change24h: stats.priceChangePercent, volume24h: stats.volume }) : null);
    });

    svc.connect();
    
    addLog('System Initialized. Connecting to Live Feeds...', 'info');

    return () => {
        svc.disconnect();
    };
  }, [addLog]);

  // --- Live PnL Updates ---
  useEffect(() => {
      if (!liveFeed?.price) return;
      
      setTrades(prevTrades => prevTrades.map(trade => {
          if (trade.status === 'CLOSED') return trade;
          
          const currentPrice = liveFeed.price;
          const pnlPerUnit = trade.side === 'LONG' 
            ? (currentPrice - trade.entryPrice)
            : (trade.entryPrice - currentPrice);
            
          const grossPnL = pnlPerUnit * trade.quantity;
          const netPnL = grossPnL - trade.fees.total;
          
          return {
              ...trade,
              currentPrice,
              grossPnL,
              netPnL
          };
      }));
  }, [liveFeed?.price]);

  // --- Handlers ---
  const handleTrade = (side: 'buy' | 'sell') => {
      if (!liveFeed || !orderBook) {
          addLog('Cannot execute: No Data Feed', 'error');
          return;
      }

      const amountUSD = 10000; // Fixed size for demo
      const positionSide = side === 'buy' ? 'LONG' : 'SHORT';

      // 1. Calculate Slippage
      const { executedPrice, slippagePercent, quantityAsset } = TradeEngine.calculateSlippage(
          orderBook,
          side,
          amountUSD,
          liveFeed.price
      );

      // 2. Fees
      const fees = TradeEngine.calculateFees(amountUSD);

      // 3. Create Trade Object
      const newTrade: Trade = {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: Date.now(),
          symbol: 'BTCUSDT',
          side: positionSide,
          entryPrice: executedPrice,
          quantity: quantityAsset,
          fees: { exchange: fees, network: 0, total: fees },
          slippage: slippagePercent,
          netPnL: -fees, // Starts negative due to fees
          grossPnL: 0,
          regime: TradeEngine.detectRegime(candles),
          status: 'OPEN',
          currentPrice: executedPrice
      };

      setTrades(prev => [newTrade, ...prev]);
      setBalance(prev => prev - fees);
      addLog(`Executed ${positionSide} @ ${executedPrice.toFixed(2)} (Slippage: ${(slippagePercent*100).toFixed(4)}%)`, 'trade');
  };

  const handleClosePosition = (id: string) => {
      const trade = trades.find(t => t.id === id);
      if (!trade || !liveFeed || trade.status === 'CLOSED') return;

      const side = trade.side === 'LONG' ? 'sell' : 'buy';
      
      // Calculate Exit Slippage
      const { executedPrice } = TradeEngine.calculateSlippage(
        orderBook,
        side,
        trade.quantity * liveFeed.price,
        liveFeed.price
      );

      // Close Fees
      const closeFees = TradeEngine.calculateFees(trade.quantity * executedPrice);

      setTrades(prev => prev.map(t => {
          if (t.id !== id) return t;
          
          const pnl = t.side === 'LONG'
            ? (executedPrice - t.entryPrice) * t.quantity
            : (t.entryPrice - executedPrice) * t.quantity;

          return {
              ...t,
              status: 'CLOSED',
              exitPrice: executedPrice,
              grossPnL: pnl,
              netPnL: pnl - t.fees.total - closeFees
          };
      }));
      
      setBalance(prev => prev - closeFees);
      addLog(`Position Closed. Exit: ${executedPrice.toFixed(2)}`, 'info');
  };

  const currentRegime = TradeEngine.detectRegime(candles);

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-200 overflow-hidden font-sans">
      {/* Header */}
      <header className="h-12 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${connectionStatus === 'CONNECTED' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <h1 className="font-bold text-gray-100 tracking-wide text-sm">LIVE<span className="text-blue-500">TRADE</span> PRO</h1>
            <span className="text-xs bg-gray-800 px-2 py-0.5 rounded text-gray-400 font-mono">BTCUSDT</span>
        </div>
        <div className="flex items-center gap-6 text-xs font-mono">
            <div>
                <span className="text-gray-500 mr-2">BALANCE</span>
                <span className="text-white font-bold">${balance.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
            </div>
            <div>
                <span className="text-gray-500 mr-2">UNREALIZED PNL</span>
                <span className={`${trades.reduce((a,b) => a + (b.status ==='OPEN' ? b.netPnL : 0), 0) >= 0 ? 'text-green-500' : 'text-red-500'} font-bold`}>
                    ${trades.reduce((a,b) => a + (b.status ==='OPEN' ? b.netPnL : 0), 0).toFixed(2)}
                </span>
            </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 grid grid-cols-12 grid-rows-12 gap-2 p-2 min-h-0">
          
          {/* Left Column: Order Book & Regime */}
          <div className="col-span-3 row-span-12 flex flex-col gap-2 min-h-0">
             <div className="flex-[2] min-h-0">
                 <OrderBook data={orderBook} />
             </div>
             <div className="flex-1 min-h-0">
                 <RegimeMatrix currentRegime={currentRegime} />
             </div>
          </div>

          {/* Center Column: Chart & Controls */}
          <div className="col-span-6 row-span-12 flex flex-col gap-2 min-h-0">
              <div className="flex-[3] min-h-0">
                  <PriceChart data={candles} currentPrice={liveFeed?.price || null} />
              </div>
              <div className="h-32 bg-gray-900 border border-gray-800 rounded-lg p-3 grid grid-cols-2 gap-4 shrink-0">
                  <button 
                    onClick={() => handleTrade('buy')}
                    className="bg-green-600 hover:bg-green-500 text-white font-bold rounded flex flex-col items-center justify-center transition-all active:scale-95"
                  >
                      <span className="text-lg">LONG / BUY</span>
                      <span className="text-xs opacity-75 font-mono">MARKET @ {liveFeed?.price.toFixed(2)}</span>
                  </button>
                  <button 
                    onClick={() => handleTrade('sell')}
                    className="bg-red-600 hover:bg-red-500 text-white font-bold rounded flex flex-col items-center justify-center transition-all active:scale-95"
                  >
                      <span className="text-lg">SHORT / SELL</span>
                      <span className="text-xs opacity-75 font-mono">MARKET @ {liveFeed?.price.toFixed(2)}</span>
                  </button>
              </div>
              <div className="flex-[2] min-h-0">
                  <TradeHistory trades={trades} onClose={handleClosePosition} />
              </div>
          </div>

          {/* Right Column: Logs & Stats */}
          <div className="col-span-3 row-span-12 flex flex-col gap-2 min-h-0">
              <div className="h-48 shrink-0 bg-gray-900 border border-gray-800 rounded-lg p-3">
                  <h3 className="text-xs font-mono font-bold text-gray-500 mb-2 uppercase">24h Statistics</h3>
                  <div className="space-y-3 font-mono text-sm">
                      <div className="flex justify-between">
                          <span className="text-gray-400">Change</span>
                          <span className={liveFeed?.change24h && liveFeed.change24h >= 0 ? 'text-green-500' : 'text-red-500'}>
                              {liveFeed?.change24h ? `${liveFeed.change24h}%` : '--'}
                          </span>
                      </div>
                      <div className="flex justify-between">
                          <span className="text-gray-400">Volume</span>
                          <span className="text-gray-200">{liveFeed?.volume24h ? parseInt(liveFeed.volume24h.toString()).toLocaleString() : '--'}</span>
                      </div>
                      <div className="flex justify-between">
                          <span className="text-gray-400">High</span>
                          <span className="text-gray-200">{candles.length > 0 ? Math.max(...candles.map(c=>c.high)).toFixed(2) : '--'}</span>
                      </div>
                       <div className="flex justify-between">
                          <span className="text-gray-400">Low</span>
                          <span className="text-gray-200">{candles.length > 0 ? Math.min(...candles.map(c=>c.low)).toFixed(2) : '--'}</span>
                      </div>
                  </div>
              </div>
              <div className="flex-1 min-h-0">
                  <SystemLogs logs={logs} />
              </div>
          </div>

      </main>
    </div>
  );
};

export default App;
