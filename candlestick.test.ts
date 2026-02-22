import { describe, it, expect } from 'vitest';
import {
  analyzeWicks,
  analyzeBody,
  detectTrend,
  identifyMarketCycle,
  detectFluxo,
  detectPuck,
  detectTarback,
  isHammer,
  isShootingStar,
  isBullishEngulfing,
  isBearishEngulfing,
  isMorningStar,
  isEveningStar,
  CandleData,
} from '@/lib/candlestick-patterns';

// Helper para criar velas de teste
function createCandle(overrides: Partial<CandleData> = {}): CandleData {
  return {
    open: 100,
    close: 105,
    high: 110,
    low: 95,
    color: 'VERDE',
    power: 50,
    timestamp: Date.now(),
    pixelDelta: 1000,
    ...overrides,
  };
}

describe('Candlestick Analysis', () => {
  describe('analyzeWicks', () => {
    it('deve detectar martelo (hammer)', () => {
      const candle = createCandle({
        open: 100,
        close: 102,
        high: 103,
        low: 90,
        color: 'VERDE',
      });
      
      const result = analyzeWicks(candle);
      expect(result.lowerWickPct).toBeGreaterThan(0.5);
      expect(result.hasLongLowerWick).toBe(true);
    });

    it('deve detectar shooting star', () => {
      const candle = createCandle({
        open: 100,
        close: 98,
        high: 115,
        low: 97,
        color: 'VERMELHA',
      });
      
      const result = analyzeWicks(candle);
      expect(result.upperWickPct).toBeGreaterThan(0.5);
      expect(result.isShootingStar).toBe(true);
    });
  });

  describe('analyzeBody', () => {
    it('deve detectar Doji', () => {
      const candle = createCandle({
        open: 100,
        close: 100.1,
        high: 105,
        low: 95,
      });
      
      const result = analyzeBody(candle);
      expect(result.isDoji).toBe(true);
    });

    it('deve detectar corpo grande', () => {
      const candle = createCandle({
        open: 95,
        close: 110,
        high: 111,
        low: 94,
      });
      
      const result = analyzeBody(candle);
      expect(result.isLargeBody).toBe(true);
    });
  });

  describe('detectTrend', () => {
    it('deve detectar tendência de alta', () => {
      const candles: CandleData[] = [];
      for (let i = 0; i < 20; i++) {
        candles.push(createCandle({
          open: 100 + i * 2,
          close: 102 + i * 2,
          high: 103 + i * 2,
          low: 99 + i * 2,
          color: 'VERDE',
        }));
      }
      
      const result = detectTrend(candles);
      expect(result.direction).toBe('UPTREND');
      expect(result.strength).toBeGreaterThan(50);
    });

    it('deve detectar tendência de baixa', () => {
      const candles: CandleData[] = [];
      for (let i = 0; i < 20; i++) {
        candles.push(createCandle({
          open: 140 - i * 2,
          close: 138 - i * 2,
          high: 141 - i * 2,
          low: 137 - i * 2,
          color: 'VERMELHA',
        }));
      }
      
      const result = detectTrend(candles);
      expect(result.direction).toBe('DOWNTREND');
    });
  });

  describe('detectFluxo', () => {
    it('deve detectar fluxo de alta', () => {
      const candles: CandleData[] = [];
      for (let i = 0; i < 5; i++) {
        candles.push(createCandle({
          color: 'VERDE',
          power: 30,
        }));
      }
      
      const result = detectFluxo(candles);
      expect(result.type).toBe('FLUXO_ALTA');
      expect(result.count).toBeGreaterThanOrEqual(4);
    });

    it('deve detectar fluxo de baixa', () => {
      const candles: CandleData[] = [];
      for (let i = 0; i < 5; i++) {
        candles.push(createCandle({
          color: 'VERMELHA',
          power: 30,
        }));
      }
      
      const result = detectFluxo(candles);
      expect(result.type).toBe('FLUXO_BAIXA');
    });
  });

  describe('detectPuck', () => {
    it('deve detectar PUCK de reversão para CALL', () => {
      const candles: CandleData[] = [
        createCandle({ color: 'VERMELHA', close: 95, open: 100 }),
        createCandle({ color: 'VERMELHA', close: 93, open: 95 }),
        createCandle({ color: 'VERMELHA', close: 90, open: 93 }),
        // Martelo de reversão
        createCandle({ 
          color: 'VERDE', 
          open: 90, 
          close: 95, 
          high: 96, 
          low: 85 
        }),
      ];
      
      const result = detectPuck(candles);
      expect(result.detected).toBe(true);
      expect(result.direction).toBe('CALL');
    });
  });

  describe('isHammer', () => {
    it('deve identificar martelo corretamente', () => {
      const candles: CandleData[] = [
        createCandle({
          open: 100,
          close: 102,
          high: 103,
          low: 90,
          color: 'VERDE',
        }),
      ];
      
      expect(isHammer(candles)).toBe(true);
    });
  });

  describe('isBullishEngulfing', () => {
    it('deve identificar engolfo de alta', () => {
      const candles: CandleData[] = [
        createCandle({ 
          color: 'VERMELHA', 
          open: 105, 
          close: 100,
          high: 106,
          low: 99,
        }),
        createCandle({ 
          color: 'VERDE', 
          open: 99, 
          close: 107,
          high: 108,
          low: 98,
        }),
      ];
      
      expect(isBullishEngulfing(candles)).toBe(true);
    });
  });

  describe('isMorningStar', () => {
    it('deve identificar estrela da manhã', () => {
      const candles: CandleData[] = [
        createCandle({ 
          color: 'VERMELHA', 
          open: 110, 
          close: 100,
          high: 111,
          low: 99,
        }),
        createCandle({ 
          color: 'VERDE', 
          open: 100, 
          close: 101,
          high: 102,
          low: 99,
        }),
        createCandle({ 
          color: 'VERDE', 
          open: 101, 
          close: 108,
          high: 109,
          low: 100,
        }),
      ];
      
      expect(isMorningStar(candles)).toBe(true);
    });
  });
});
