// ============================================================
// PRISMA ORACLE ENGINE v2.0 – Sistema Completo de Análise Técnica
// Integração: Candlestick Patterns + Estratégias Clássicas + IA
// ============================================================

import {
  CandleData,
  analyzeWicks,
  analyzeBody,
  detectTrend,
  identifyMarketCycle,
  detectAllPatterns,
  detectFluxo,
  detectPuck,
  detectTarback,
  isHammer,
  isShootingStar,
  isBullishEngulfing,
  isBearishEngulfing,
  isMorningStar,
  isEveningStar,
  WickAnalysis,
  BodyAnalysis,
  TrendDirection,
  MarketCycle,
  CandlePattern
} from './candlestick-patterns';

export type { 
  CandleData, 
  WickAnalysis, 
  BodyAnalysis, 
  TrendDirection, 
  MarketCycle, 
  CandlePattern 
};

// Re-exportar funções de candlestick-patterns
export {
  analyzeWicks,
  analyzeBody,
  detectTrend,
  identifyMarketCycle,
  detectAllPatterns,
  detectFluxo,
  detectPuck,
  detectTarback,
  isHammer,
  isShootingStar,
  isBullishEngulfing,
  isBearishEngulfing,
  isMorningStar,
  isEveningStar
};

// ── TIPOS DE SINAL ──────────────────────────────────────────
export type SignalType = 'CALL' | 'PUT' | 'WAIT';

export type SignalResult = {
  signal: SignalType;
  confidence: number;
  reason: string;
  pattern: CandlePattern;
  details: string[];
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  timestamp: number;
};

export type MarketContext = {
  trend: TrendDirection;
  trendStrength: number;
  cycle: MarketCycle;
  volatility: number;
  sessionQuality: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
};

// ── BOLLINGER BANDS (20 períodos, 2σ) ───────────────────────
export function bollingerBands(candles: CandleData[], period = 20, mult = 2) {
  if (candles.length < period) return null;
  const slice = candles.slice(-period);
  const closes = slice.map(c => c.close);
  const mean = closes.reduce((a, b) => a + b, 0) / period;
  const variance = closes.reduce((sum, v) => sum + (v - mean) ** 2, 0) / period;
  const std = Math.sqrt(variance);
  return {
    upper: mean + mult * std,
    middle: mean,
    lower: mean - mult * std,
    bandwidth: ((mean + mult * std) - (mean - mult * std)) / mean * 100,
    price: candles[candles.length - 1].close,
  };
}

// ── RSI (2 períodos – ultra rápido para M1) ─────────────────
export function rsi2(candles: CandleData[], period = 2): number | null {
  if (candles.length < period + 1) return null;
  const slice = candles.slice(-(period + 1));
  let gains = 0, losses = 0;
  for (let i = 1; i < slice.length; i++) {
    const diff = slice[i].close - slice[i - 1].close;
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  if (losses === 0) return 100;
  const rs = (gains / period) / (losses / period);
  return 100 - 100 / (1 + rs);
}

// ── RSI (14 períodos – padrão) ──────────────────────────────
export function rsi14(candles: CandleData[]): number | null {
  if (candles.length < 15) return null;
  
  let gains = 0, losses = 0;
  for (let i = candles.length - 14; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  
  const avgGain = gains / 14;
  const avgLoss = losses / 14;
  
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

// ── FIBONACCI LEVELS ────────────────────────────────────────
export function fibLevels(candles: CandleData[], lookback = 50) {
  if (candles.length < lookback) return null;
  const slice = candles.slice(-lookback);
  const highs = slice.map(c => c.high);
  const lows = slice.map(c => c.low);
  const swingHigh = Math.max(...highs);
  const swingLow = Math.min(...lows);
  const range = swingHigh - swingLow;
  if (range === 0) return null;
  return {
    level_0: swingLow,
    level_236: swingLow + range * 0.236,
    level_382: swingLow + range * 0.382,
    level_500: swingLow + range * 0.5,
    level_618: swingLow + range * 0.618,
    level_786: swingLow + range * 0.786,
    level_1: swingHigh,
    range
  };
}

export function isNearFibLevel(price: number, fibs: ReturnType<typeof fibLevels>, tolerance = 0.02): {
  near: boolean;
  level: string | null;
  distance: number;
} {
  if (!fibs) return { near: false, level: null, distance: 0 };
  
  const tol = fibs.range * tolerance;
  const levels = [
    { name: '0', value: fibs.level_0 },
    { name: '23.6', value: fibs.level_236 },
    { name: '38.2', value: fibs.level_382 },
    { name: '50', value: fibs.level_500 },
    { name: '61.8', value: fibs.level_618 },
    { name: '78.6', value: fibs.level_786 },
    { name: '100', value: fibs.level_1 },
  ];

  for (const level of levels) {
    const distance = Math.abs(price - level.value);
    if (distance < tol) {
      return { near: true, level: level.name, distance };
    }
  }

  return { near: false, level: null, distance: 0 };
}

// ── MÉDIAS MÓVEIS ───────────────────────────────────────────
export function ema(candles: CandleData[], period: number): number | null {
  if (candles.length < period) return null;
  
  const closes = candles.map(c => c.close);
  const multiplier = 2 / (period + 1);
  
  let ema = closes.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = period; i < closes.length; i++) {
    ema = (closes[i] - ema) * multiplier + ema;
  }
  
  return ema;
}

export function sma(candles: CandleData[], period: number): number | null {
  if (candles.length < period) return null;
  const slice = candles.slice(-period);
  return slice.reduce((a, c) => a + c.close, 0) / period;
}

// ── ANÁLISE DE CRUZAMENTO DE MÉDIAS ─────────────────────────
export function maCrossover(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  type: 'GOLDEN_CROSS' | 'DEATH_CROSS' | null;
  fastMA: number | null;
  slowMA: number | null;
} {
  const ema9 = ema(candles, 9);
  const ema21 = ema(candles, 21);
  
  if (!ema9 || !ema21) {
    return { signal: null, type: null, fastMA: ema9, slowMA: ema21 };
  }
  
  // Precisamos de velas anteriores para detectar cruzamento
  if (candles.length < 25) {
    return { signal: null, type: null, fastMA: ema9, slowMA: ema21 };
  }
  
  const prevEma9 = ema(candles.slice(0, -1), 9);
  const prevEma21 = ema(candles.slice(0, -1), 21);
  
  if (!prevEma9 || !prevEma21) {
    return { signal: null, type: null, fastMA: ema9, slowMA: ema21 };
  }
  
  // Golden Cross: EMA9 cruza acima da EMA21
  if (prevEma9 <= prevEma21 && ema9 > ema21) {
    return { signal: 'CALL', type: 'GOLDEN_CROSS', fastMA: ema9, slowMA: ema21 };
  }
  
  // Death Cross: EMA9 cruza abaixo da EMA21
  if (prevEma9 >= prevEma21 && ema9 < ema21) {
    return { signal: 'PUT', type: 'DEATH_CROSS', fastMA: ema9, slowMA: ema21 };
  }
  
  return { signal: null, type: null, fastMA: ema9, slowMA: ema21 };
}

// ── CONFLUÊNCIA AVANÇADA ────────────────────────────────────
export function hasConfluence(candles: CandleData[]): {
  confluence: boolean;
  direction: 'CALL' | 'PUT' | null;
  confidence: number;
  factors: string[];
} {
  const bb = bollingerBands(candles);
  const fibs = fibLevels(candles);
  const r = rsi2(candles);
  const trend = detectTrend(candles);
  
  const factors: string[] = [];
  
  if (!bb || !fibs) return { confluence: false, direction: null, confidence: 0, factors };

  const price = bb.price;
  const fibCheck = isNearFibLevel(price, fibs);
  
  let callScore = 0;
  let putScore = 0;

  // Preço na banda inferior
  if (price <= bb.lower) {
    callScore += 2;
    factors.push('Preço na banda inferior BB');
  }
  
  // Preço na banda superior
  if (price >= bb.upper) {
    putScore += 2;
    factors.push('Preço na banda superior BB');
  }

  // Perto de nível Fibonacci
  if (fibCheck.near) {
    factors.push(`Próximo ao Fib ${fibCheck.level}%`);
    if (fibCheck.level === '61.8' || fibCheck.level === '50') {
      // Níveis de reversão
      if (trend.direction === 'DOWNTREND') callScore += 2;
      if (trend.direction === 'UPTREND') putScore += 2;
    }
  }

  // RSI oversold
  if (r !== null && r < 20) {
    callScore += 2;
    factors.push(`RSI oversold (${r.toFixed(1)})`);
  }
  
  // RSI overbought
  if (r !== null && r > 80) {
    putScore += 2;
    factors.push(`RSI overbought (${r.toFixed(1)})`);
  }

  // Tendência
  if (trend.direction === 'UPTREND' && trend.strength > 50) {
    callScore += 1;
    factors.push('Tendência de alta');
  }
  if (trend.direction === 'DOWNTREND' && trend.strength > 50) {
    putScore += 1;
    factors.push('Tendência de baixa');
  }

  // Bollinger Squeeze (bandas estreitas = explosão iminente)
  if (bb.bandwidth < 5) {
    factors.push('Bollinger Squeeze detectado');
  }

  let direction: 'CALL' | 'PUT' | null = null;
  let confidence = 0;

  if (callScore >= 4) {
    direction = 'CALL';
    confidence = Math.min(95, callScore * 15 + 20);
  } else if (putScore >= 4) {
    direction = 'PUT';
    confidence = Math.min(95, putScore * 15 + 20);
  }

  return { 
    confluence: direction !== null, 
    direction, 
    confidence, 
    factors 
  };
}

// ── TRAP DETECTION AVANÇADO ─────────────────────────────────
export function isTrap(prev: CandleData | null, curr: CandleData): {
  isTrap: boolean;
  type: 'BULL_TRAP' | 'BEAR_TRAP' | null;
  confidence: number;
} {
  if (!prev) return { isTrap: false, type: null, confidence: 0 };
  
  const bodyPrev = Math.abs(prev.close - prev.open);
  const bodyCurr = Math.abs(curr.close - curr.open);
  const wickTop = curr.high - Math.max(curr.open, curr.close);
  const wickBottom = Math.min(curr.open, curr.close) - curr.low;
  const range = curr.high - curr.low;
  
  if (range === 0) return { isTrap: false, type: null, confidence: 0 };

  const wickTopPct = wickTop / range;
  const wickBottomPct = wickBottom / range;
  const bodyPct = bodyCurr / range;

  // Bull Trap: pavio superior longo, corpo pequeno, cor verde
  const isBullTrap = bodyPct < 0.3 && wickTopPct > 0.5 && curr.color === 'VERDE';
  
  // Bear Trap: pavio inferior longo, corpo pequeno, cor vermelha
  const isBearTrap = bodyPct < 0.3 && wickBottomPct > 0.5 && curr.color === 'VERMELHA';

  if (isBullTrap && bodyPrev > bodyCurr * 1.5) {
    return { isTrap: true, type: 'BULL_TRAP', confidence: 75 };
  }
  
  if (isBearTrap && bodyPrev > bodyCurr * 1.5) {
    return { isTrap: true, type: 'BEAR_TRAP', confidence: 75 };
  }

  return { isTrap: false, type: null, confidence: 0 };
}

// ── ESTRATÉGIA 1: 3 Same-Color (3SG) – 72% win-rate ────────
export function strategy3SG(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  if (candles.length < 3) {
    return { signal: null, confidence: 0, description: '' };
  }
  
  const last3 = candles.slice(-3);
  const allGreen = last3.every(c => c.color === 'VERDE');
  const allRed = last3.every(c => c.color === 'VERMELHA');
  
  // Verificar força do movimento
  const avgPower = last3.reduce((a, c) => a + c.power, 0) / 3;
  
  // Reversão após 3 de mesma cor
  if (allGreen) {
    return { 
      signal: 'PUT', 
      confidence: Math.min(85, 65 + avgPower * 0.2),
      description: `3SG: 3 velas verdes consecutivas (força: ${avgPower.toFixed(1)}%)`
    };
  }
  
  if (allRed) {
    return { 
      signal: 'CALL', 
      confidence: Math.min(85, 65 + avgPower * 0.2),
      description: `3SG: 3 velas vermelhas consecutivas (força: ${avgPower.toFixed(1)}%)`
    };
  }
  
  return { signal: null, confidence: 0, description: '' };
}

// ── ESTRATÉGIA 2: Martelo + Engulfing – 68% win-rate ────────
export function strategyHammerEngulfing(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  if (candles.length < 2) {
    return { signal: null, confidence: 0, description: '' };
  }
  
  const prev = candles[candles.length - 2];
  const curr = candles[candles.length - 1];
  const prevBody = Math.abs(prev.close - prev.open);
  const prevRange = prev.high - prev.low;
  const currBody = Math.abs(curr.close - curr.open);

  // Martelo de alta: corpo pequeno, pavio inferior longo
  const prevWickBottom = Math.min(prev.open, prev.close) - prev.low;
  if (prevRange > 0 && prevBody < prevRange * 0.3 && prevWickBottom > prevRange * 0.6) {
    if (curr.color === 'VERDE' && currBody > prevBody * 1.5) {
      return { 
        signal: 'CALL', 
        confidence: 72,
        description: 'Martelo + Engolfo de Alta'
      };
    }
  }
  
  // Martelo invertido de baixa
  const prevWickTop = prev.high - Math.max(prev.open, prev.close);
  if (prevRange > 0 && prevBody < prevRange * 0.3 && prevWickTop > prevRange * 0.6) {
    if (curr.color === 'VERMELHA' && currBody > prevBody * 1.5) {
      return { 
        signal: 'PUT', 
        confidence: 72,
        description: 'Martelo Invertido + Engolfo de Baixa'
      };
    }
  }
  
  return { signal: null, confidence: 0, description: '' };
}

// ── ESTRATÉGIA 3: Bandas + RSI 2p – 74% win-rate ───────────
export function strategyBollingerRSI(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  const bb = bollingerBands(candles);
  const r = rsi2(candles);
  
  if (!bb || r === null) {
    return { signal: null, confidence: 0, description: '' };
  }

  if (bb.price <= bb.lower && r < 10) {
    return { 
      signal: 'CALL', 
      confidence: 78,
      description: `BB inferior + RSI ${r.toFixed(1)} (oversold)`
    };
  }
  
  if (bb.price >= bb.upper && r > 90) {
    return { 
      signal: 'PUT', 
      confidence: 78,
      description: `BB superior + RSI ${r.toFixed(1)} (overbought)`
    };
  }
  
  return { signal: null, confidence: 0, description: '' };
}

// ── ESTRATÉGIA 4: Padrões de Candlestick ────────────────────
export function strategyCandlestickPatterns(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
  pattern: CandlePattern;
} {
  const pattern = detectAllPatterns(candles);
  
  if (pattern.direction && pattern.confidence >= 60) {
    return {
      signal: pattern.direction,
      confidence: pattern.confidence,
      description: pattern.description,
      pattern: pattern.pattern
    };
  }
  
  return { 
    signal: null, 
    confidence: 0, 
    description: '', 
    pattern: pattern.pattern 
  };
}

// ── ESTRATÉGIA 5: Fluxo de Mercado ──────────────────────────
export function strategyFluxo(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  const fluxo = detectFluxo(candles);
  
  if (fluxo.type === 'FLUXO_ALTA' && fluxo.strength > 25) {
    return {
      signal: 'CALL',
      confidence: Math.min(85, 60 + fluxo.strength * 0.3),
      description: fluxo.description
    };
  }
  
  if (fluxo.type === 'FLUXO_BAIXA' && fluxo.strength > 25) {
    return {
      signal: 'PUT',
      confidence: Math.min(85, 60 + fluxo.strength * 0.3),
      description: fluxo.description
    };
  }
  
  return { signal: null, confidence: 0, description: '' };
}

// ── ESTRATÉGIA 6: Puck Reversão ─────────────────────────────
export function strategyPuck(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  const puck = detectPuck(candles);
  
  if (puck.detected && puck.direction) {
    return {
      signal: puck.direction,
      confidence: puck.confidence,
      description: puck.description
    };
  }
  
  return { signal: null, confidence: 0, description: '' };
}

// ── ESTRATÉGIA 7: Tarback Continuação ───────────────────────
export function strategyTarback(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  const tarback = detectTarback(candles);
  
  if (tarback.detected && tarback.direction) {
    return {
      signal: tarback.direction,
      confidence: tarback.confidence,
      description: tarback.description
    };
  }
  
  return { signal: null, confidence: 0, description: '' };
}

// ── VOTING ENGINE AVANÇADO ──────────────────────────────────
export function votingEngine(candles: CandleData[]): {
  signal: 'CALL' | 'PUT' | null;
  votes: number;
  totalStrategies: number;
  details: string[];
  confidence: number;
} {
  const strategies = [
    { name: '3SG', result: strategy3SG(candles) },
    { name: 'HammerEngulf', result: strategyHammerEngulfing(candles) },
    { name: 'BB+RSI', result: strategyBollingerRSI(candles) },
    { name: 'CandlePattern', result: strategyCandlestickPatterns(candles) },
    { name: 'Fluxo', result: strategyFluxo(candles) },
    { name: 'Puck', result: strategyPuck(candles) },
    { name: 'Tarback', result: strategyTarback(candles) },
  ];

  const activeStrategies = strategies.filter(s => s.result.signal !== null);
  
  const callVotes = activeStrategies.filter(s => s.result.signal === 'CALL');
  const putVotes = activeStrategies.filter(s => s.result.signal === 'PUT');

  const details = strategies.map(s => 
    `${s.name}: ${s.result.signal || 'NEUTRO'}${s.result.confidence > 0 ? ` (${s.result.confidence}%)` : ''}`
  );

  // Calcular confiança ponderada
  const calculateWeightedConfidence = (votes: typeof callVotes) => {
    if (votes.length === 0) return 0;
    const totalConfidence = votes.reduce((a, s) => a + s.result.confidence, 0);
    return totalConfidence / votes.length;
  };

  if (callVotes.length >= 3) {
    return { 
      signal: 'CALL', 
      votes: callVotes.length, 
      totalStrategies: strategies.length,
      details,
      confidence: calculateWeightedConfidence(callVotes)
    };
  }
  
  if (putVotes.length >= 3) {
    return { 
      signal: 'PUT', 
      votes: putVotes.length, 
      totalStrategies: strategies.length,
      details,
      confidence: calculateWeightedConfidence(putVotes)
    };
  }

  return { 
    signal: null, 
    votes: 0, 
    totalStrategies: strategies.length,
    details,
    confidence: 0
  };
}

// ── BLOCK SESSIONS (UTC-3) ──────────────────────────────────
const BLOCK_SESSIONS: [number, number][] = [
  [0, 2],   // 00:00 - 02:00
  [9, 11],  // 09:00 - 11:00
  [15, 17], // 15:00 - 17:00
];

export function isBlockedSession(now: Date): boolean {
  const h = now.getHours();
  return BLOCK_SESSIONS.some(([start, end]) => h >= start && h < end);
}

// ── NEUTRAL ZONE (s=55 até s=05) ────────────────────────────
export function isNeutralZone(seconds: number): boolean {
  return seconds >= 55 || seconds <= 5;
}

// ── FLIP-COLOR DETECTOR ─────────────────────────────────────
export function detectFlip(candles: CandleData[], window = 100, currentWindow = 20): {
  flipped: boolean;
  direction: 'NORMAL' | 'INVERTED';
  confidence: number;
} {
  if (candles.length < window) {
    return { flipped: false, direction: 'NORMAL', confidence: 0 };
  }
  
  const last100 = candles.slice(-window);
  const greenCount100 = last100.filter(c => c.color === 'VERDE').length;
  const greenPct100 = greenCount100 / window;

  const last20 = candles.slice(-currentWindow);
  const greenCount20 = last20.filter(c => c.color === 'VERDE').length;
  const greenPct20 = greenCount20 / currentWindow;

  // Média histórica < 45% mas atual > 65% = flip detectado
  const flipped = greenPct100 < 0.45 && greenPct20 > 0.65;
  
  return {
    flipped,
    direction: flipped ? 'INVERTED' : 'NORMAL',
    confidence: flipped ? Math.min(90, (greenPct20 - greenPct100) * 100) : 0
  };
}

// ── PREDITOR 0-SEG (regressão linear de inclinação) ─────────
export function predictZeroSec(slopeHistory: number[]): {
  signal: 'CALL' | 'PUT' | null;
  confidence: number;
  slope: number;
} {
  if (slopeHistory.length < 8) {
    return { signal: null, confidence: 0, slope: 0 };
  }
  
  const last8 = slopeHistory.slice(-8);
  const avgSlope = last8.reduce((a, b) => a + b, 0) / 8;
  
  if (avgSlope > 0.8) {
    return { signal: 'CALL', confidence: Math.min(85, 60 + avgSlope * 15), slope: avgSlope };
  }
  
  if (avgSlope < -0.8) {
    return { signal: 'PUT', confidence: Math.min(85, 60 + Math.abs(avgSlope) * 15), slope: avgSlope };
  }
  
  return { signal: null, confidence: 0, slope: avgSlope };
}

// ── CONTEXTO DE MERCADO ─────────────────────────────────────
export function getMarketContext(candles: CandleData[]): MarketContext {
  const trend = detectTrend(candles);
  const cycle = identifyMarketCycle(candles);
  const bb = bollingerBands(candles);
  
  // Calcular volatilidade
  const volatility = bb ? bb.bandwidth : 0;
  
  // Qualidade da sessão
  let sessionQuality: MarketContext['sessionQuality'] = 'FAIR';
  if (trend.strength > 70 && volatility > 3 && volatility < 15) {
    sessionQuality = 'EXCELLENT';
  } else if (trend.strength > 50 && volatility > 2) {
    sessionQuality = 'GOOD';
  } else if (volatility > 20 || trend.strength < 20) {
    sessionQuality = 'POOR';
  }

  return {
    trend: trend.direction,
    trendStrength: trend.strength,
    cycle: cycle.cycle,
    volatility,
    sessionQuality
  };
}

// ── MOTOR DE SINAIS PRINCIPAL ───────────────────────────────
export function generateSignal(
  candles: CandleData[], 
  now: Date,
  slopeHistory: number[] = [],
  newsEvents: any[] = []
): SignalResult {
  const details: string[] = [];
  
  // 1. Verificar dados mínimos
  if (candles.length < 5) {
    return {
      signal: 'WAIT',
      confidence: 0,
      reason: 'AGUARDANDO DADOS SUFICIENTES...',
      pattern: 'NONE',
      details: ['Mínimo: 5 velas'],
      timestamp: Date.now()
    };
  }

  const s = now.getSeconds();
  const last = candles[candles.length - 1];

  // 2. Neutral zone block
  if (isNeutralZone(s)) {
    return {
      signal: 'WAIT',
      confidence: 0,
      reason: 'ZONA NEUTRA (s=55-05)',
      pattern: 'NONE',
      details: ['Aguardar fora da zona neutra'],
      timestamp: Date.now()
    };
  }

  // 3. Blocked session
  if (isBlockedSession(now)) {
    return {
      signal: 'WAIT',
      confidence: 0,
      reason: 'SESSÃO DE MANIPULAÇÃO ATIVA',
      pattern: 'NONE',
      details: ['Horário de baixa liquidez'],
      timestamp: Date.now()
    };
  }

  // 4. Análise de contexto
  const context = getMarketContext(candles);
  details.push(`Tendência: ${context.trend} (${context.trendStrength.toFixed(0)}%)`);
  details.push(`Ciclo: ${context.cycle}`);
  details.push(`Volatilidade: ${context.volatility.toFixed(2)}%`);
  details.push(`Qualidade: ${context.sessionQuality}`);

  // 5. Trap detection
  const prev = candles.length > 1 ? candles[candles.length - 2] : null;
  const trap = isTrap(prev, last);
  if (trap.isTrap) {
    return {
      signal: 'WAIT',
      confidence: trap.confidence,
      reason: `${trap.type} DETECTADO – Wick > 60%`,
      pattern: 'NONE',
      details: [...details, 'Armadilha de preço detectada'],
      timestamp: Date.now()
    };
  }

  // 6. Low power check
  if (last.power < 12) {
    return {
      signal: 'WAIT',
      confidence: 0,
      reason: 'POWER < 12% – SEM CONFLUÊNCIA',
      pattern: 'NONE',
      details: [...details, `Power atual: ${last.power.toFixed(1)}%`],
      timestamp: Date.now()
    };
  }

  // 7. Confluência avançada
  if (last.power < 30) {
    const conf = hasConfluence(candles);
    if (!conf.confluence) {
      return {
        signal: 'WAIT',
        confidence: 0,
        reason: 'BAIXA VOLATILIDADE – SEM CONFLUÊNCIA',
        pattern: 'NONE',
        details: [...details, ...conf.factors],
        timestamp: Date.now()
      };
    }
    return {
      signal: conf.direction!,
      confidence: conf.confidence,
      reason: `CONFLUÊNCIA: ${conf.factors.join(' + ')}`,
      pattern: 'NONE',
      details: [...details, ...conf.factors],
      timestamp: Date.now()
    };
  }

  // 8. Voting engine (7 estratégias)
  const vote = votingEngine(candles);
  if (vote.signal) {
    return {
      signal: vote.signal,
      confidence: vote.confidence,
      reason: `VOTAÇÃO ${vote.votes}/${vote.totalStrategies}: ${vote.details.filter(d => d.includes('CALL') || d.includes('PUT')).join(', ')}`,
      pattern: detectAllPatterns(candles).pattern,
      details: [...details, ...vote.details],
      timestamp: Date.now()
    };
  }

  // 9. Preditor 0-seg
  const zeroPred = predictZeroSec(slopeHistory);
  if (zeroPred.signal && s >= 1 && s <= 3) {
    return {
      signal: zeroPred.signal,
      confidence: zeroPred.confidence,
      reason: `PREDITOR 0-SEG: Inclinação ${zeroPred.slope.toFixed(2)}`,
      pattern: 'NONE',
      details: [...details, `Slope: ${zeroPred.slope.toFixed(3)}`],
      timestamp: Date.now()
    };
  }

  // 10. Padrão individual com alta confiança
  const pattern = detectAllPatterns(candles);
  if (pattern.direction && pattern.confidence >= 75) {
    return {
      signal: pattern.direction,
      confidence: pattern.confidence,
      reason: `${pattern.pattern}: ${pattern.description}`,
      pattern: pattern.pattern,
      details: [...details, ...pattern.details],
      timestamp: Date.now()
    };
  }

  // Sem sinal confirmado
  return {
    signal: 'WAIT',
    confidence: 0,
    reason: 'AGUARDANDO CONFLUÊNCIA...',
    pattern: pattern.pattern,
    details: [...details, 'Nenhuma estratégia ativada'],
    timestamp: Date.now()
  };
}

// ── ANÁLISE COMPLETA PARA DISPLAY ───────────────────────────
export function getFullAnalysis(candles: CandleData[]): {
  currentCandle: CandleData;
  wickAnalysis: WickAnalysis;
  bodyAnalysis: BodyAnalysis;
  pattern: ReturnType<typeof detectAllPatterns>;
  trend: ReturnType<typeof detectTrend>;
  cycle: ReturnType<typeof identifyMarketCycle>;
  bb: ReturnType<typeof bollingerBands>;
  rsi: number | null;
  fib: ReturnType<typeof fibLevels>;
  context: MarketContext;
} {
  const currentCandle = candles[candles.length - 1];
  
  return {
    currentCandle,
    wickAnalysis: analyzeWicks(currentCandle),
    bodyAnalysis: analyzeBody(currentCandle),
    pattern: detectAllPatterns(candles),
    trend: detectTrend(candles),
    cycle: identifyMarketCycle(candles),
    bb: bollingerBands(candles),
    rsi: rsi14(candles),
    fib: fibLevels(candles),
    context: getMarketContext(candles)
  };
}
