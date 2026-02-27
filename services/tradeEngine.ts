import { OrderBook, Side, Trade, MarketRegime, PositionSide } from '../types';

export class TradeEngine {
  
  /**
   * Calculates the weighted average price based on order book depth.
   */
  public static calculateSlippage(
    orderBook: OrderBook | null, 
    side: Side, 
    quantityUSD: number,
    currentPrice: number
  ): { executedPrice: number; slippagePercent: number; quantityAsset: number } {
    
    // Fallback if no order book
    if (!orderBook) {
      const simulatedSlippage = 0.0005; // 0.05% default
      const price = side === 'buy' ? currentPrice * (1 + simulatedSlippage) : currentPrice * (1 - simulatedSlippage);
      return {
        executedPrice: price,
        slippagePercent: simulatedSlippage,
        quantityAsset: quantityUSD / price
      };
    }

    // Determine relevant side of book
    const levels = side === 'buy' ? orderBook.asks : orderBook.bids;
    
    let remainingUSD = quantityUSD;
    let totalAsset = 0;
    let totalCost = 0;

    // Walk the book
    for (const level of levels) {
        const levelCost = level.price * level.quantity;
        
        if (remainingUSD <= levelCost) {
            // Fill remaining at this price
            const fillQty = remainingUSD / level.price;
            totalAsset += fillQty;
            totalCost += remainingUSD;
            remainingUSD = 0;
            break;
        } else {
            // Consume entire level
            totalAsset += level.quantity;
            totalCost += levelCost;
            remainingUSD -= levelCost;
        }
    }

    // If order book not deep enough, fill rest at last price (or penalty)
    if (remainingUSD > 0) {
        const lastPrice = levels[levels.length - 1].price;
        const fillQty = remainingUSD / lastPrice;
        totalAsset += fillQty;
        totalCost += remainingUSD;
    }

    const executedPrice = totalCost / totalAsset;
    const bestPrice = levels[0].price;
    const slippagePercent = Math.abs(executedPrice - bestPrice) / bestPrice;

    return {
        executedPrice,
        slippagePercent,
        quantityAsset: totalAsset
    };
  }

  public static calculateFees(amountUSD: number, type: 'maker' | 'taker' = 'taker'): number {
      const feeRate = type === 'maker' ? 0.001 : 0.001; // Binance standard 0.1%
      return amountUSD * feeRate;
  }

  public static detectRegime(candles: any[]): MarketRegime {
      if (candles.length < 20) return 'ranging';
      
      const closes = candles.slice(-20).map(c => c.close);
      const first = closes[0];
      const last = closes[closes.length - 1];
      const change = (last - first) / first;
      
      // Simple volatility
      const highs = candles.slice(-20).map(c => c.high);
      const lows = candles.slice(-20).map(c => c.low);
      let rangeSum = 0;
      for(let i=0; i<20; i++) rangeSum += (highs[i] - lows[i]);
      const avgRange = rangeSum / 20;

      if (Math.abs(change) < 0.002 && avgRange / last < 0.001) return 'compression';
      if (change > 0.01) return 'trending_up';
      if (change < -0.01) return 'trending_down';
      if (avgRange / last > 0.005) return 'volatile';
      
      return 'ranging';
  }
}
