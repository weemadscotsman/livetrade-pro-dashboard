import { LiveTradeFeed, Candle, OrderBook, OrderBookLevel } from '../types';
import { WS_BASE_URL, DEFAULT_SYMBOL } from '../constants';

type SubscriptionCallback = (data: any) => void;

export class BinanceService {
  private ws: WebSocket | null = null;
  private symbol: string = DEFAULT_SYMBOL;
  private callbacks: Map<string, SubscriptionCallback[]> = new Map();
  private reconnectAttempt = 0;
  private isIntentionalClose = false;

  private orderBookCache: { bids: Map<string, number>; asks: Map<string, number>; lastUpdateId: number } = {
    bids: new Map(),
    asks: new Map(),
    lastUpdateId: 0
  };

  constructor(symbol: string = DEFAULT_SYMBOL) {
    this.symbol = symbol.toLowerCase();
  }

  public connect() {
    this.isIntentionalClose = false;
    const streams = [
      `${this.symbol}@trade`,
      `${this.symbol}@kline_1m`,
      `${this.symbol}@depth20@100ms`, // 1000ms is too slow for real feel, 100ms is better
      `${this.symbol}@ticker`
    ].join('/');

    const url = `${WS_BASE_URL}/${streams}`;
    console.log(`Connecting to Binance WS: ${url}`);

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('Binance WS Connected');
      this.reconnectAttempt = 0;
      this.emit('connection', 'CONNECTED');
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.routeMessage(data);
    };

    this.ws.onerror = (error) => {
      console.error('Binance WS Error:', error);
      this.emit('connection', 'ERROR');
    };

    this.ws.onclose = () => {
      console.log('Binance WS Closed');
      if (!this.isIntentionalClose) {
        this.emit('connection', 'DISCONNECTED');
        this.reconnect();
      }
    };
  }

  public disconnect() {
    this.isIntentionalClose = true;
    if (this.ws) {
      this.ws.close();
    }
  }

  public subscribe(event: string, callback: SubscriptionCallback) {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event)?.push(callback);
  }

  public unsubscribe(event: string, callback: SubscriptionCallback) {
    const subs = this.callbacks.get(event);
    if (subs) {
      this.callbacks.set(event, subs.filter(cb => cb !== callback));
    }
  }

  private emit(event: string, data: any) {
    this.callbacks.get(event)?.forEach(cb => cb(data));
  }

  private reconnect() {
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempt), 30000);
    this.reconnectAttempt++;
    setTimeout(() => this.connect(), delay);
  }

  private routeMessage(data: any) {
    const eventType = data.e;

    switch (eventType) {
      case 'trade':
        this.handleTrade(data);
        break;
      case 'kline':
        this.handleKline(data);
        break;
      case 'depthUpdate':
      case undefined: // Snapshot often doesn't have event type in simple streams, but here we use stream syntax
         if (data.lastUpdateId) {
             // It's a depth update from the partial stream
             this.handleDepth(data);
         }
         break;
      case '24hrTicker':
         // Usually separate stream, but if we subscribed to @ticker
         this.handleTicker(data);
         break;
    }
  }

  private handleTrade(data: any) {
    const feed: LiveTradeFeed = {
      symbol: data.s,
      price: parseFloat(data.p),
      size: parseFloat(data.q),
      time: data.T,
      side: data.m ? 'sell' : 'buy', // m=true means maker was buy, so taker was sell
      exchange: 'Binance',
      timestamp: data.T,
      change24h: 0, // Updated by ticker
      volume24h: 0, // Updated by ticker
      bid: 0, // Updated by depth
      ask: 0, // Updated by depth
      spread: 0, // Calculated later
      orderBookDepth: 0 // Calculated later
    } as any; // Type casting for ease, merged in app

    this.emit('trade', feed);
  }

  private handleKline(data: any) {
    const k = data.k;
    const candle: Candle = {
      time: k.t,
      open: parseFloat(k.o),
      high: parseFloat(k.h),
      low: parseFloat(k.l),
      close: parseFloat(k.c),
      volume: parseFloat(k.v)
    };
    this.emit('kline', candle);
  }

  private handleDepth(data: any) {
    // For the @depth20 stream, we get a snapshot every time essentially
    // Bids: [price, qty]
    const bids: OrderBookLevel[] = data.bids.map((b: any) => ({ price: parseFloat(b[0]), quantity: parseFloat(b[1]), total: 0 }));
    const asks: OrderBookLevel[] = data.asks.map((a: any) => ({ price: parseFloat(a[0]), quantity: parseFloat(a[1]), total: 0 }));
    
    // Calculate totals
    let bidAcc = 0;
    bids.forEach(b => { bidAcc += b.quantity; b.total = bidAcc; });
    
    let askAcc = 0;
    asks.forEach(a => { askAcc += a.quantity; a.total = askAcc; });

    const book: OrderBook = {
      bids,
      asks,
      timestamp: Date.now()
    };

    this.emit('depth', book);
  }

  private handleTicker(data: any) {
      // 24hr ticker data
      this.emit('stats', {
          priceChangePercent: parseFloat(data.P),
          volume: parseFloat(data.v),
          high: parseFloat(data.h),
          low: parseFloat(data.l),
      });
  }
}
