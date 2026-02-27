export type Side = 'buy' | 'sell';
export type PositionSide = 'LONG' | 'SHORT';
export type MarketRegime = 'trending_up' | 'trending_down' | 'ranging' | 'volatile' | 'breakout' | 'reversal' | 'compression';
export type ConnectionStatus = 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR';

export interface Trade {
  id: string;
  timestamp: number;
  symbol: string;
  side: PositionSide;
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  fees: {
    exchange: number;
    network: number;
    total: number;
  };
  slippage: number;
  netPnL: number;
  grossPnL: number;
  regime: MarketRegime;
  status: 'OPEN' | 'CLOSED';
  currentPrice: number;
}

export interface OrderBookLevel {
  price: number;
  quantity: number;
  total: number; // cumulative
}

export interface OrderBook {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  timestamp: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LiveTradeFeed {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  bid: number;
  ask: number;
  spread: number;
  orderBookDepth: number;
  timestamp: number;
  exchange: string;
  size: number;
  side: Side;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'info' | 'trade' | 'error' | 'success' | 'warning' | 'config';
}

export interface ExchangeConfig {
  name: string;
  makerFee: number;
  takerFee: number;
  slippageModel: 'orderbook' | 'fixed';
  availableBalance: number;
  connectionStatus: ConnectionStatus;
}

export interface SystemState {
  liveFeed: LiveTradeFeed | null;
  trades: Trade[];
  regimePerformance: RegimePerformance[];
  logs: LogEntry[];
  exchangeConfig: ExchangeConfig;
  positionSize: number; // in USDT
  currentRegime: MarketRegime;
}

export interface RegimePerformance {
  regime: MarketRegime;
  winRate: number;
  avgReturn: number;
  totalTrades: number;
  currentVolatility?: number;
}
