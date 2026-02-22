// ============================================================
// PRISMA TRADING UTILITIES
// Funções auxiliares para análise e trading
// ============================================================

import { CandleData } from './oracle-engine';

// ── CÁLCULO DE POSIÇÃO ──────────────────────────────────────
export type PositionSize = {
  size: number;
  riskAmount: number;
  stopLoss: number;
  takeProfit: number;
  riskReward: number;
};

export function calculatePositionSize(
  accountBalance: number,
  riskPercent: number,
  entryPrice: number,
  stopLossPrice: number,
  takeProfitPrice: number
): PositionSize {
  const riskAmount = accountBalance * (riskPercent / 100);
  const priceRisk = Math.abs(entryPrice - stopLossPrice);
  const size = riskAmount / priceRisk;
  
  const reward = Math.abs(takeProfitPrice - entryPrice);
  const riskReward = reward / priceRisk;
  
  return {
    size: Math.floor(size * 100) / 100,
    riskAmount: Math.floor(riskAmount * 100) / 100,
    stopLoss: stopLossPrice,
    takeProfit: takeProfitPrice,
    riskReward: Math.floor(riskReward * 100) / 100,
  };
}

// ── CÁLCULO DE PONTOS (PIPS) ────────────────────────────────
export function calculatePips(entryPrice: number, exitPrice: number, decimalPlaces: number = 5): number {
  const multiplier = Math.pow(10, decimalPlaces);
  return Math.abs(exitPrice - entryPrice) * multiplier;
}

export function pipsToPrice(pips: number, decimalPlaces: number = 5): number {
  const divisor = Math.pow(10, decimalPlaces);
  return pips / divisor;
}

// ── SUPPORT & RESISTANCE ───────────────────────────────────
export type SupportResistance = {
  supports: number[];
  resistances: number[];
  nearestSupport: number | null;
  nearestResistance: number | null;
  pivotPoints: {
    pivot: number;
    r1: number;
    r2: number;
    r3: number;
    s1: number;
    s2: number;
    s3: number;
  } | null;
};

export function findSupportResistance(
  candles: CandleData[],
  lookback: number = 20,
  tolerance: number = 0.001
): SupportResistance {
  if (candles.length < lookback) {
    return {
      supports: [],
      resistances: [],
      nearestSupport: null,
      nearestResistance: null,
      pivotPoints: null,
    };
  }

  const slice = candles.slice(-lookback);
  const highs = slice.map(c => c.high);
  const lows = slice.map(c => c.low);
  const closes = slice.map(c => c.close);
  
  const currentPrice = closes[closes.length - 1];
  
  // Encontrar níveis de suporte (fundos)
  const supports: number[] = [];
  for (let i = 1; i < lows.length - 1; i++) {
    if (lows[i] < lows[i - 1] && lows[i] < lows[i + 1]) {
      supports.push(lows[i]);
    }
  }
  
  // Encontrar níveis de resistência (topos)
  const resistances: number[] = [];
  for (let i = 1; i < highs.length - 1; i++) {
    if (highs[i] > highs[i - 1] && highs[i] > highs[i + 1]) {
      resistances.push(highs[i]);
    }
  }
  
  // Agrupar níveis próximos
  const groupLevels = (levels: number[]): number[] => {
    if (levels.length === 0) return [];
    
    const grouped: number[][] = [];
    let currentGroup: number[] = [levels[0]];
    
    for (let i = 1; i < levels.length; i++) {
      const avgCurrent = currentGroup.reduce((a, b) => a + b, 0) / currentGroup.length;
      if (Math.abs(levels[i] - avgCurrent) / avgCurrent < tolerance) {
        currentGroup.push(levels[i]);
      } else {
        grouped.push(currentGroup);
        currentGroup = [levels[i]];
      }
    }
    grouped.push(currentGroup);
    
    return grouped.map(g => g.reduce((a, b) => a + b, 0) / g.length);
  };
  
  const groupedSupports = groupLevels(supports.sort((a, b) => b - a));
  const groupedResistances = groupLevels(resistances.sort((a, b) => a - b));
  
  // Encontrar mais próximos
  const nearestSupport = groupedSupports.find(s => s < currentPrice) || null;
  const nearestResistance = groupedResistances.find(r => r > currentPrice) || null;
  
  // Calcular Pivot Points
  const high = Math.max(...highs);
  const low = Math.min(...lows);
  const close = closes[closes.length - 1];
  const pivot = (high + low + close) / 3;
  
  return {
    supports: groupedSupports.slice(0, 3),
    resistances: groupedResistances.slice(0, 3),
    nearestSupport,
    nearestResistance,
    pivotPoints: {
      pivot,
      r1: 2 * pivot - low,
      r2: pivot + (high - low),
      r3: high + 2 * (pivot - low),
      s1: 2 * pivot - high,
      s2: pivot - (high - low),
      s3: low - 2 * (high - pivot),
    },
  };
}

// ── VOLUME PROFILE ─────────────────────────────────────────
export type VolumeProfile = {
  poc: number;           // Point of Control (preço com maior volume)
  valueAreaHigh: number;
  valueAreaLow: number;
  valueArea: number[];
};

export function calculateVolumeProfile(
  candles: CandleData[],
  rows: number = 12
): VolumeProfile {
  if (candles.length === 0) {
    return { poc: 0, valueAreaHigh: 0, valueAreaLow: 0, valueArea: [] };
  }
  
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const volumes = candles.map(c => c.pixelDelta);
  
  const maxHigh = Math.max(...highs);
  const minLow = Math.min(...lows);
  const range = maxHigh - minLow;
  const rowSize = range / rows;
  
  // Distribuir volume em rows
  const volumeByPrice: { price: number; volume: number }[] = [];
  
  for (let i = 0; i < rows; i++) {
    const rowLow = minLow + i * rowSize;
    const rowHigh = rowLow + rowSize;
    const rowPrice = (rowLow + rowHigh) / 2;
    
    let rowVolume = 0;
    for (let j = 0; j < candles.length; j++) {
      const c = candles[j];
      if (c.low <= rowHigh && c.high >= rowLow) {
        rowVolume += volumes[j];
      }
    }
    
    volumeByPrice.push({ price: rowPrice, volume: rowVolume });
  }
  
  // Encontrar POC
  const poc = volumeByPrice.reduce((max, v) => v.volume > max.volume ? v : max, volumeByPrice[0]);
  
  // Calcular Value Area (70% do volume)
  const totalVolume = volumeByPrice.reduce((a, v) => a + v.volume, 0);
  const targetVolume = totalVolume * 0.7;
  
  const sortedByVolume = [...volumeByPrice].sort((a, b) => b.volume - a.volume);
  let accumulatedVolume = 0;
  const valueArea: number[] = [];
  
  for (const v of sortedByVolume) {
    if (accumulatedVolume < targetVolume) {
      valueArea.push(v.price);
      accumulatedVolume += v.volume;
    }
  }
  
  return {
    poc: poc.price,
    valueAreaHigh: Math.max(...valueArea),
    valueAreaLow: Math.min(...valueArea),
    valueArea,
  };
}

// ── ATR (Average True Range) ───────────────────────────────
export function atr(candles: CandleData[], period: number = 14): number | null {
  if (candles.length < period + 1) return null;
  
  const trueRanges: number[] = [];
  
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevC = candles[i - 1];
    
    const tr1 = c.high - c.low;
    const tr2 = Math.abs(c.high - prevC.close);
    const tr3 = Math.abs(c.low - prevC.close);
    
    trueRanges.push(Math.max(tr1, tr2, tr3));
  }
  
  const slice = trueRanges.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

// ── STOP LOSS DINÂMICO ─────────────────────────────────────
export type StopLossResult = {
  stopLoss: number;
  type: 'ATR' | 'SUPPORT' | 'FIXED';
  distance: number;
};

export function calculateDynamicStopLoss(
  candles: CandleData[],
  entryPrice: number,
  direction: 'CALL' | 'PUT',
  atrMultiplier: number = 1.5
): StopLossResult {
  const atrValue = atr(candles, 14);
  const sr = findSupportResistance(candles);
  
  if (direction === 'CALL') {
    // Para CALL: usar suporte mais próximo ou ATR
    if (sr.nearestSupport) {
      const distance = entryPrice - sr.nearestSupport;
      if (distance > 0 && distance < (atrValue || Infinity) * atrMultiplier) {
        return {
          stopLoss: sr.nearestSupport,
          type: 'SUPPORT',
          distance,
        };
      }
    }
    
    if (atrValue) {
      const distance = atrValue * atrMultiplier;
      return {
        stopLoss: entryPrice - distance,
        type: 'ATR',
        distance,
      };
    }
  } else {
    // Para PUT: usar resistência mais próxima ou ATR
    if (sr.nearestResistance) {
      const distance = sr.nearestResistance - entryPrice;
      if (distance > 0 && distance < (atrValue || Infinity) * atrMultiplier) {
        return {
          stopLoss: sr.nearestResistance,
          type: 'SUPPORT',
          distance,
        };
      }
    }
    
    if (atrValue) {
      const distance = atrValue * atrMultiplier;
      return {
        stopLoss: entryPrice + distance,
        type: 'ATR',
        distance,
      };
    }
  }
  
  // Fallback: 1% fixo
  const distance = entryPrice * 0.01;
  return {
    stopLoss: direction === 'CALL' ? entryPrice - distance : entryPrice + distance,
    type: 'FIXED',
    distance,
  };
}

// ── MOMENTUM ───────────────────────────────────────────────
export function calculateMomentum(candles: CandleData[], period: number = 10): number | null {
  if (candles.length < period) return null;
  
  const current = candles[candles.length - 1].close;
  const past = candles[candles.length - period].close;
  
  return ((current - past) / past) * 100;
}

// ── RATE OF CHANGE (ROC) ───────────────────────────────────
export function roc(candles: CandleData[], period: number = 10): number | null {
  if (candles.length < period + 1) return null;
  
  const current = candles[candles.length - 1].close;
  const past = candles[candles.length - period - 1].close;
  
  return ((current - past) / past) * 100;
}

// ── STOCHASTIC OSCILLATOR ───────────────────────────────────
export type StochasticResult = {
  k: number;  // %K
  d: number;  // %D (média de %K)
};

export function stochastic(
  candles: CandleData[],
  kPeriod: number = 14,
  dPeriod: number = 3
): StochasticResult | null {
  if (candles.length < kPeriod + dPeriod) return null;
  
  const kValues: number[] = [];
  
  for (let i = kPeriod - 1; i < candles.length; i++) {
    const slice = candles.slice(i - kPeriod + 1, i + 1);
    const highestHigh = Math.max(...slice.map(c => c.high));
    const lowestLow = Math.min(...slice.map(c => c.low));
    const currentClose = candles[i].close;
    
    const range = highestHigh - lowestLow;
    if (range === 0) {
      kValues.push(50);
    } else {
      kValues.push(((currentClose - lowestLow) / range) * 100);
    }
  }
  
  const k = kValues[kValues.length - 1];
  const dSlice = kValues.slice(-dPeriod);
  const d = dSlice.reduce((a, b) => a + b, 0) / dPeriod;
  
  return { k, d };
}

// ── MACD ────────────────────────────────────────────────────
export type MacdResult = {
  macd: number;
  signal: number;
  histogram: number;
};

export function macd(
  candles: CandleData[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): MacdResult | null {
  if (candles.length < slowPeriod + signalPeriod) return null;
  
  const closes = candles.map(c => c.close);
  
  // EMA helper
  const calculateEMA = (data: number[], period: number): number[] => {
    const multiplier = 2 / (period + 1);
    const ema: number[] = [];
    
    // Primeiro EMA é SMA
    let sum = 0;
    for (let i = 0; i < period; i++) {
      sum += data[i];
    }
    ema.push(sum / period);
    
    // Calcular EMAs restantes
    for (let i = period; i < data.length; i++) {
      ema.push((data[i] - ema[ema.length - 1]) * multiplier + ema[ema.length - 1]);
    }
    
    return ema;
  };
  
  const fastEMA = calculateEMA(closes, fastPeriod);
  const slowEMA = calculateEMA(closes, slowPeriod);
  
  // Alinhar arrays
  const alignedFast = fastEMA.slice(fastEMA.length - slowEMA.length);
  
  // MACD Line
  const macdLine = alignedFast.map((fast, i) => fast - slowEMA[i]);
  
  // Signal Line (EMA do MACD)
  const signalLine = calculateEMA(macdLine, signalPeriod);
  
  // Histogram
  const alignedMacd = macdLine.slice(macdLine.length - signalLine.length);
  const histogram = alignedMacd.map((m, i) => m - signalLine[i]);
  
  return {
    macd: alignedMacd[alignedMacd.length - 1],
    signal: signalLine[signalLine.length - 1],
    histogram: histogram[histogram.length - 1],
  };
}

// ── DIVERGÊNCIAS ────────────────────────────────────────────
export type Divergence = {
  type: 'BULLISH' | 'BEARISH' | null;
  strength: number;
  description: string;
};

export function detectDivergence(candles: CandleData[]): Divergence {
  if (candles.length < 10) {
    return { type: null, strength: 0, description: 'Dados insuficientes' };
  }
  
  const closes = candles.map(c => c.close);
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  
  // Encontrar topos e fundos recentes
  const last5Highs = highs.slice(-5);
  const last5Lows = lows.slice(-5);
  const last5Closes = closes.slice(-5);
  
  const maxHigh = Math.max(...last5Highs);
  const minLow = Math.min(...last5Lows);
  const maxClose = Math.max(...last5Closes);
  const minClose = Math.min(...last5Closes);
  
  const maxHighIndex = last5Highs.indexOf(maxHigh);
  const minLowIndex = last5Lows.indexOf(minLow);
  
  // Divergência de alta: preço faz fundo mais baixo, RSI/indicator faz fundo mais alto
  if (minLowIndex < 3) {
    const prevLows = lows.slice(-10, -5);
    const prevMinLow = Math.min(...prevLows);
    
    if (minLow < prevMinLow * 1.01) {
      return {
        type: 'BULLISH',
        strength: 60,
        description: 'Possível divergência de alta - fundo descendente',
      };
    }
  }
  
  // Divergência de baixa: preço faz topo mais alto, RSI/indicator faz topo mais baixo
  if (maxHighIndex < 3) {
    const prevHighs = highs.slice(-10, -5);
    const prevMaxHigh = Math.max(...prevHighs);
    
    if (maxHigh > prevMaxHigh * 0.99) {
      return {
        type: 'BEARISH',
        strength: 60,
        description: 'Possível divergência de baixa - topo ascendente',
      };
    }
  }
  
  return { type: null, strength: 0, description: 'Sem divergência detectada' };
}

// ── HEATMAP DE SINAIS ──────────────────────────────────────
export type SignalHeatmap = {
  overall: 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
  score: number;  // -100 a 100
  factors: { name: string; contribution: number }[];
};

export function generateSignalHeatmap(candles: CandleData[]): SignalHeatmap {
  const factors: { name: string; contribution: number }[] = [];
  let score = 0;
  
  // Tendência
  const last3 = candles.slice(-3);
  const greens = last3.filter(c => c.color === 'VERDE').length;
  const reds = last3.filter(c => c.color === 'VERMELHA').length;
  
  if (greens >= 2) {
    factors.push({ name: 'Momentum Curto Prazo', contribution: 15 });
    score += 15;
  } else if (reds >= 2) {
    factors.push({ name: 'Momentum Curto Prazo', contribution: -15 });
    score -= 15;
  }
  
  // Power
  const lastPower = candles[candles.length - 1]?.power || 0;
  if (lastPower > 50) {
    const contribution = lastPower > 70 ? 20 : 10;
    factors.push({ name: 'Power da Vela', contribution });
    score += contribution;
  }
  
  // Determinar overall
  let overall: SignalHeatmap['overall'] = 'NEUTRAL';
  if (score >= 50) overall = 'STRONG_BUY';
  else if (score >= 20) overall = 'BUY';
  else if (score <= -50) overall = 'STRONG_SELL';
  else if (score <= -20) overall = 'SELL';
  
  return { overall, score, factors };
}

// ── ESTATÍSTICAS DE PERFORMANCE ────────────────────────────
export type PerformanceStats = {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  expectancy: number;
};

export function calculatePerformanceStats(signals: { signal: 'CALL' | 'PUT'; result?: 'WIN' | 'LOSS' | 'PENDING' }[]): PerformanceStats {
  const completed = signals.filter(s => s.result && s.result !== 'PENDING');
  const wins = completed.filter(s => s.result === 'WIN');
  const losses = completed.filter(s => s.result === 'LOSS');
  
  const totalTrades = completed.length;
  const winningTrades = wins.length;
  const losingTrades = losses.length;
  
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  
  // Valores simulados (em um sistema real, viriam de dados históricos)
  const avgWin = 8.5;
  const avgLoss = 5.2;
  
  const profitFactor = losingTrades > 0 
    ? (winningTrades * avgWin) / (losingTrades * avgLoss)
    : winningTrades > 0 ? Infinity : 0;
  
  const expectancy = (winRate / 100 * avgWin) - ((100 - winRate) / 100 * avgLoss);
  
  return {
    totalTrades,
    winningTrades,
    losingTrades,
    winRate,
    avgWin,
    avgLoss,
    profitFactor,
    expectancy,
  };
}
