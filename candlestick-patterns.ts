// ============================================================
// PRISMA CANDLESTICK PATTERNS ENGINE
// Análise completa de padrões de velas japonesas
// Inclui: corpo, pavios, padrões clássicos e modernos
// ============================================================

import { CandleData } from './oracle-engine';

// ── TIPOS DE ANÁLISE ─────────────────────────────────────────
export type WickAnalysis = {
  upperWick: number;      // Tamanho do pavio superior (0-1)
  lowerWick: number;      // Tamanho do pavio inferior (0-1)
  upperWickPct: number;   // % do range total
  lowerWickPct: number;   // % do range total
  hasLongUpperWick: boolean;
  hasLongLowerWick: boolean;
  isInvertedHammer: boolean;
  isShootingStar: boolean;
  isDragonfly: boolean;
  isGravestone: boolean;
};

export type BodyAnalysis = {
  bodySize: number;       // Tamanho absoluto do corpo
  bodyPct: number;        // % do range total (0-1)
  isSmallBody: boolean;   // Corpo pequeno (< 30%)
  isMediumBody: boolean;  // Corpo médio (30-70%)
  isLargeBody: boolean;   // Corpo grande (> 70%)
  isDoji: boolean;        // Corpo muito pequeno (< 5%)
  direction: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
};

export type CandlePattern = 
  | 'HAMMER' 
  | 'INVERTED_HAMMER'
  | 'SHOOTING_STAR'
  | 'DRAGONFLY_DOJI'
  | 'GRAVESTONE_DOJI'
  | 'LONG_LEGGED_DOJI'
  | 'SPINNING_TOP'
  | 'MARUBOZU_BULLISH'
  | 'MARUBOZU_BEARISH'
  | 'ENGULFING_BULLISH'
  | 'ENGULFING_BEARISH'
  | 'PIERCING_LINE'
  | 'DARK_CLOUD_COVER'
  | 'MORNING_STAR'
  | 'EVENING_STAR'
  | 'THREE_WHITE_SOLDIERS'
  | 'THREE_BLACK_CROWS'
  | 'HARAMI_BULLISH'
  | 'HARAMI_BEARISH'
  | 'TWEETZER_TOP'
  | 'TWEETZER_BOTTOM'
  | 'BELT_HOLD_BULLISH'
  | 'BELT_HOLD_BEARISH'
  | 'KICKING_BULLISH'
  | 'KICKING_BEARISH'
  | 'FLUXO_ALTA'
  | 'FLUXO_BAIXA'
  | 'PUCK_REVERSAO'
  | 'TARBACK'
  | 'REVERSAO_FORTE'
  | 'REVERSAO_FRACA'
  | 'CONTINUACAO'
  | 'INDECISAO'
  | 'NONE';

export type TrendDirection = 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS' | 'UNDEFINED';

export type MarketCycle = 
  | 'ACUMULACAO'
  | 'MARKUP'
  | 'DISTRIBUICAO'
  | 'MARKDOWN'
  | 'CONSOLIDACAO'
  | 'UNDEFINED';

// ── ANÁLISE DE PAVIOS ───────────────────────────────────────
export function analyzeWicks(candle: CandleData): WickAnalysis {
  const range = candle.high - candle.low;
  if (range === 0) {
    return {
      upperWick: 0, lowerWick: 0,
      upperWickPct: 0, lowerWickPct: 0,
      hasLongUpperWick: false, hasLongLowerWick: false,
      isInvertedHammer: false, isShootingStar: false,
      isDragonfly: false, isGravestone: false
    };
  }

  const bodyTop = Math.max(candle.open, candle.close);
  const bodyBottom = Math.min(candle.open, candle.close);
  
  const upperWick = candle.high - bodyTop;
  const lowerWick = bodyBottom - candle.low;
  
  const upperWickPct = upperWick / range;
  const lowerWickPct = lowerWick / range;
  
  const bodySize = bodyTop - bodyBottom;
  const bodyPct = bodySize / range;

  return {
    upperWick,
    lowerWick,
    upperWickPct,
    lowerWickPct,
    hasLongUpperWick: upperWickPct > 0.5 && bodyPct < 0.3,
    hasLongLowerWick: lowerWickPct > 0.5 && bodyPct < 0.3,
    isInvertedHammer: upperWickPct > 0.6 && lowerWickPct < 0.1 && bodyPct < 0.25,
    isShootingStar: upperWickPct > 0.6 && lowerWickPct < 0.15 && bodyPct < 0.3,
    isDragonfly: lowerWickPct > 0.6 && upperWickPct < 0.1,
    isGravestone: upperWickPct > 0.6 && lowerWickPct < 0.1
  };
}

// ── ANÁLISE DE CORPO ────────────────────────────────────────
export function analyzeBody(candle: CandleData): BodyAnalysis {
  const range = candle.high - candle.low;
  const bodySize = Math.abs(candle.close - candle.open);
  
  if (range === 0) {
    return {
      bodySize: 0, bodyPct: 0,
      isSmallBody: true, isMediumBody: false, isLargeBody: false,
      isDoji: true, direction: 'NEUTRAL'
    };
  }

  const bodyPct = bodySize / range;
  const direction = candle.close > candle.open ? 'BULLISH' : 
                   candle.close < candle.open ? 'BEARISH' : 'NEUTRAL';

  return {
    bodySize,
    bodyPct,
    isSmallBody: bodyPct < 0.3,
    isMediumBody: bodyPct >= 0.3 && bodyPct <= 0.7,
    isLargeBody: bodyPct > 0.7,
    isDoji: bodyPct < 0.05,
    direction
  };
}

// ── DETECÇÃO DE TENDÊNCIA ───────────────────────────────────
export function detectTrend(candles: CandleData[], lookback = 20): {
  direction: TrendDirection;
  strength: number;  // 0-100
  slope: number;
  highs: number[];
  lows: number[];
} {
  if (candles.length < lookback) {
    return { direction: 'UNDEFINED', strength: 0, slope: 0, highs: [], lows: [] };
  }

  const slice = candles.slice(-lookback);
  const closes = slice.map(c => c.close);
  const highs = slice.map(c => c.high);
  const lows = slice.map(c => c.low);

  // Regressão linear para slope
  const n = closes.length;
  const sumX = closes.reduce((a, _, i) => a + i, 0);
  const sumY = closes.reduce((a, b) => a + b, 0);
  const sumXY = closes.reduce((a, y, i) => a + i * y, 0);
  const sumXX = closes.reduce((a, _, i) => a + i * i, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

  // Análise de topos e fundos
  const higherHighs = highs.every((h, i) => i === 0 || h >= highs[i - 1] * 0.99);
  const higherLows = lows.every((l, i) => i === 0 || l >= lows[i - 1] * 0.99);
  const lowerHighs = highs.every((h, i) => i === 0 || h <= highs[i - 1] * 1.01);
  const lowerLows = lows.every((l, i) => i === 0 || l <= lows[i - 1] * 1.01);

  // Força da tendência (0-100)
  const priceRange = Math.max(...highs) - Math.min(...lows);
  const avgPrice = closes.reduce((a, b) => a + b, 0) / n;
  const volatility = priceRange / avgPrice * 100;
  const strength = Math.min(100, Math.abs(slope) * 1000 + volatility * 2);

  let direction: TrendDirection = 'SIDEWAYS';
  if (higherHighs && higherLows && slope > 0) direction = 'UPTREND';
  else if (lowerHighs && lowerLows && slope < 0) direction = 'DOWNTREND';

  return { direction, strength, slope, highs, lows };
}

// ── IDENTIFICAÇÃO DE CICLO DE MERCADO ───────────────────────
export function identifyMarketCycle(candles: CandleData[]): {
  cycle: MarketCycle;
  confidence: number;
  description: string;
} {
  if (candles.length < 50) {
    return { cycle: 'UNDEFINED', confidence: 0, description: 'Dados insuficientes' };
  }

  const trend20 = detectTrend(candles, 20);
  const trend50 = detectTrend(candles, 50);
  
  const recent = candles.slice(-20);
  const older = candles.slice(-50, -20);
  
  const recentVolatility = calculateVolatility(recent);
  const olderVolatility = calculateVolatility(older);
  
  const recentVolume = recent.reduce((a, c) => a + c.pixelDelta, 0) / 20;
  const olderVolume = older.reduce((a, c) => a + c.pixelDelta, 0) / 30;

  let cycle: MarketCycle = 'UNDEFINED';
  let confidence = 50;
  let description = '';

  // Acumulação: baixa volatilidade, volume diminuindo, tendência lateral
  if (recentVolatility < olderVolatility * 0.8 && 
      trend20.direction === 'SIDEWAYS' && 
      trend50.direction === 'DOWNTREND') {
    cycle = 'ACUMULACAO';
    confidence = 70;
    description = 'Smart money acumulando posições. Preparação para movimento de alta.';
  }
  // Markup: tendência de alta forte, volume aumentando
  else if (trend20.direction === 'UPTREND' && trend20.strength > 60 &&
           recentVolume > olderVolume * 1.2) {
    cycle = 'MARKUP';
    confidence = 80;
    description = 'Tendência de alta em andamento. Follow-through positivo.';
  }
  // Distribuição: alta volatilidade, topos duplos, volume alto
  else if (recentVolatility > olderVolatility * 1.3 &&
           trend20.direction === 'SIDEWAYS' &&
           trend50.direction === 'UPTREND' &&
           recentVolume > olderVolume * 1.3) {
    cycle = 'DISTRIBUICAO';
    confidence = 75;
    description = 'Smart money distribuindo. Cuidado com reversão.';
  }
  // Markdown: tendência de baixa forte
  else if (trend20.direction === 'DOWNTREND' && trend20.strength > 60) {
    cycle = 'MARKDOWN';
    confidence = 80;
    description = 'Tendência de baixa dominante. Evitar compras.';
  }
  // Consolidação: movimento lateral
  else if (trend20.direction === 'SIDEWAYS' && trend20.strength < 40) {
    cycle = 'CONSOLIDACAO';
    confidence = 65;
    description = 'Mercado em consolidação. Aguardar breakout.';
  }

  return { cycle, confidence, description };
}

function calculateVolatility(candles: CandleData[]): number {
  if (candles.length < 2) return 0;
  const ranges = candles.map(c => c.high - c.low);
  const avgRange = ranges.reduce((a, b) => a + b, 0) / ranges.length;
  const closes = candles.map(c => c.close);
  const avgClose = closes.reduce((a, b) => a + b, 0) / closes.length;
  return (avgRange / avgClose) * 100;
}

// ── PADRÕES CLÁSSICOS DE CANDLESTICK ────────────────────────

// Martelo (Hammer)
export function isHammer(candles: CandleData[], index: number = candles.length - 1): boolean {
  if (index < 0 || index >= candles.length) return false;
  const c = candles[index];
  const wick = analyzeWicks(c);
  const body = analyzeBody(c);
  
  return wick.hasLongLowerWick && 
         !wick.hasLongUpperWick && 
         body.isSmallBody &&
         c.color === 'VERDE';
}

// Martelo Invertido
export function isInvertedHammer(candles: CandleData[], index: number = candles.length - 1): boolean {
  if (index < 0 || index >= candles.length) return false;
  const c = candles[index];
  const wick = analyzeWicks(c);
  const body = analyzeBody(c);
  
  return wick.isInvertedHammer && body.isSmallBody;
}

// Estrela Cadente (Shooting Star)
export function isShootingStar(candles: CandleData[], index: number = candles.length - 1): boolean {
  if (index < 0 || index >= candles.length) return false;
  const c = candles[index];
  const wick = analyzeWicks(c);
  const body = analyzeBody(c);
  
  return wick.isShootingStar && 
         c.color === 'VERMELHA';
}

// Engolfo de Alta (Bullish Engulfing)
export function isBullishEngulfing(candles: CandleData[]): boolean {
  if (candles.length < 2) return false;
  const prev = candles[candles.length - 2];
  const curr = candles[candles.length - 1];
  
  const prevBody = Math.abs(prev.close - prev.open);
  const currBody = Math.abs(curr.close - curr.open);
  
  return prev.color === 'VERMELHA' && 
         curr.color === 'VERDE' &&
         currBody > prevBody * 1.2 &&
         curr.close > prev.open &&
         curr.open < prev.close;
}

// Engolfo de Baixa (Bearish Engulfing)
export function isBearishEngulfing(candles: CandleData[]): boolean {
  if (candles.length < 2) return false;
  const prev = candles[candles.length - 2];
  const curr = candles[candles.length - 1];
  
  const prevBody = Math.abs(prev.close - prev.open);
  const currBody = Math.abs(curr.close - curr.open);
  
  return prev.color === 'VERDE' && 
         curr.color === 'VERMELHA' &&
         currBody > prevBody * 1.2 &&
         curr.close < prev.open &&
         curr.open > prev.close;
}

// Estrela da Manhã (Morning Star)
export function isMorningStar(candles: CandleData[]): boolean {
  if (candles.length < 3) return false;
  const first = candles[candles.length - 3];
  const second = candles[candles.length - 2];
  const third = candles[candles.length - 1];
  
  const secondBody = analyzeBody(second);
  
  return first.color === 'VERMELHA' &&
         first.close < first.open &&
         secondBody.isSmallBody &&
         third.color === 'VERDE' &&
         third.close > (first.open + first.close) / 2;
}

// Estrela da Noite (Evening Star)
export function isEveningStar(candles: CandleData[]): boolean {
  if (candles.length < 3) return false;
  const first = candles[candles.length - 3];
  const second = candles[candles.length - 2];
  const third = candles[candles.length - 1];
  
  const secondBody = analyzeBody(second);
  
  return first.color === 'VERDE' &&
         first.close > first.open &&
         secondBody.isSmallBody &&
         third.color === 'VERMELHA' &&
         third.close < (first.open + first.close) / 2;
}

// Três Soldados Brancos (Three White Soldiers)
export function isThreeWhiteSoldiers(candles: CandleData[]): boolean {
  if (candles.length < 3) return false;
  const c1 = candles[candles.length - 3];
  const c2 = candles[candles.length - 2];
  const c3 = candles[candles.length - 1];
  
  return c1.color === 'VERDE' && c2.color === 'VERDE' && c3.color === 'VERDE' &&
         c1.close > c1.open && c2.close > c2.open && c3.close > c3.open &&
         c2.open > c1.open && c2.close > c1.close &&
         c3.open > c2.open && c3.close > c2.close;
}

// Três Corvos Negros (Three Black Crows)
export function isThreeBlackCrows(candles: CandleData[]): boolean {
  if (candles.length < 3) return false;
  const c1 = candles[candles.length - 3];
  const c2 = candles[candles.length - 2];
  const c3 = candles[candles.length - 1];
  
  return c1.color === 'VERMELHA' && c2.color === 'VERMELHA' && c3.color === 'VERMELHA' &&
         c1.close < c1.open && c2.close < c2.open && c3.close < c3.open &&
         c2.open < c1.open && c2.close < c1.close &&
         c3.open < c2.open && c3.close < c2.close;
}

// Harami de Alta
export function isBullishHarami(candles: CandleData[]): boolean {
  if (candles.length < 2) return false;
  const mother = candles[candles.length - 2];
  const baby = candles[candles.length - 1];
  
  const motherBody = Math.abs(mother.close - mother.open);
  const babyBody = Math.abs(baby.close - baby.open);
  
  return mother.color === 'VERMELHA' &&
         baby.color === 'VERDE' &&
         motherBody > babyBody * 2 &&
         baby.close < mother.open &&
         baby.open > mother.close;
}

// Harami de Baixa
export function isBearishHarami(candles: CandleData[]): boolean {
  if (candles.length < 2) return false;
  const mother = candles[candles.length - 2];
  const baby = candles[candles.length - 1];
  
  const motherBody = Math.abs(mother.close - mother.open);
  const babyBody = Math.abs(baby.close - baby.open);
  
  return mother.color === 'VERDE' &&
         baby.color === 'VERMELHA' &&
         motherBody > babyBody * 2 &&
         baby.close > mother.open &&
         baby.open < mother.close;
}

// Tweezer Top
export function isTweezerTop(candles: CandleData[]): boolean {
  if (candles.length < 2) return false;
  const c1 = candles[candles.length - 2];
  const c2 = candles[candles.length - 1];
  
  const c1High = c1.high;
  const c2High = c2.high;
  const tolerance = (c1.high - c1.low) * 0.02;
  
  return Math.abs(c1High - c2High) < tolerance &&
         c1.color === 'VERDE' &&
         c2.color === 'VERMELHA';
}

// Tweezer Bottom
export function isTweezerBottom(candles: CandleData[]): boolean {
  if (candles.length < 2) return false;
  const c1 = candles[candles.length - 2];
  const c2 = candles[candles.length - 1];
  
  const c1Low = c1.low;
  const c2Low = c2.low;
  const tolerance = (c1.high - c1.low) * 0.02;
  
  return Math.abs(c1Low - c2Low) < tolerance &&
         c1.color === 'VERMELHA' &&
         c2.color === 'VERDE';
}

// ── PADRÕES ESPECIAIS (FLUXO, PUCK, TARBACK) ────────────────

// Fluxo de Vela (Flow) - sequência de velas na mesma direção com momentum
export function detectFluxo(candles: CandleData[]): {
  type: 'FLUXO_ALTA' | 'FLUXO_BAIXA' | null;
  strength: number;
  count: number;
  description: string;
} {
  if (candles.length < 5) {
    return { type: null, strength: 0, count: 0, description: '' };
  }

  const last5 = candles.slice(-5);
  const greens = last5.filter(c => c.color === 'VERDE').length;
  const reds = last5.filter(c => c.color === 'VERMELHA').length;
  
  // Fluxo de alta: 4+ velas verdes consecutivas ou com força
  if (greens >= 4) {
    const avgPower = last5
      .filter(c => c.color === 'VERDE')
      .reduce((a, c) => a + c.power, 0) / greens;
    
    return {
      type: 'FLUXO_ALTA',
      strength: avgPower,
      count: greens,
      description: `Fluxo de alta com ${greens}/5 velas verdes. Momentum comprador forte.`
    };
  }
  
  // Fluxo de baixa: 4+ velas vermelhas consecutivas
  if (reds >= 4) {
    const avgPower = last5
      .filter(c => c.color === 'VERMELHA')
      .reduce((a, c) => a + c.power, 0) / reds;
    
    return {
      type: 'FLUXO_BAIXA',
      strength: avgPower,
      count: reds,
      description: `Fluxo de baixa com ${reds}/5 velas vermelhas. Momentum vendedor forte.`
    };
  }

  return { type: null, strength: 0, count: 0, description: '' };
}

// Puck - padrão de reversão súbita após movimento forte
export function detectPuck(candles: CandleData[]): {
  detected: boolean;
  direction: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  if (candles.length < 4) {
    return { detected: false, direction: null, confidence: 0, description: '' };
  }

  const last4 = candles.slice(-4);
  const c1 = last4[0];
  const c2 = last4[1];
  const c3 = last4[2];
  const c4 = last4[3]; // vela atual

  // Puck de reversão para CALL: 3 velas vermelhas fortes seguidas de martelo/engolfo
  if (c1.color === 'VERMELHA' && c2.color === 'VERMELHA' && c3.color === 'VERMELHA') {
    const isHammerC4 = isHammer(candles, candles.length - 1);
    const isBullishEngulfC4 = isBullishEngulfing(candles);
    
    if ((isHammerC4 || isBullishEngulfC4) && c4.color === 'VERDE') {
      return {
        detected: true,
        direction: 'CALL',
        confidence: 75,
        description: 'PUCK REVERSÃO: 3 quedas + sinal de reversão. Oportunidade de compra.'
      };
    }
  }

  // Puck de reversão para PUT: 3 velas verdes fortes seguidas de shooting star/engolfo
  if (c1.color === 'VERDE' && c2.color === 'VERDE' && c3.color === 'VERDE') {
    const isShootingStarC4 = isShootingStar(candles, candles.length - 1);
    const isBearishEngulfC4 = isBearishEngulfing(candles);
    
    if ((isShootingStarC4 || isBearishEngulfC4) && c4.color === 'VERMELHA') {
      return {
        detected: true,
        direction: 'PUT',
        confidence: 75,
        description: 'PUCK REVERSÃO: 3 altas + sinal de reversão. Oportunidade de venda.'
      };
    }
  }

  return { detected: false, direction: null, confidence: 0, description: '' };
}

// Tarback - pullback para área de valor seguido de continuação
export function detectTarback(candles: CandleData[]): {
  detected: boolean;
  direction: 'CALL' | 'PUT' | null;
  confidence: number;
  description: string;
} {
  if (candles.length < 5) {
    return { detected: false, direction: null, confidence: 0, description: '' };
  }

  const last5 = candles.slice(-5);
  const trend = detectTrend(candles.slice(0, -2), 10);
  
  // Tarback CALL: tendência de alta, pullback de 2-3 velas, continuação
  if (trend.direction === 'UPTREND') {
    const c1 = last5[0];
    const c2 = last5[1];
    const pullback = last5.slice(1, 4);
    const lastCandle = last5[4];
    
    const pullbackReds = pullback.filter(c => c.color === 'VERMELHA').length;
    
    if (pullbackReds >= 2 && lastCandle.color === 'VERDE' && lastCandle.power > 20) {
      return {
        detected: true,
        direction: 'CALL',
        confidence: 70,
        description: 'TARBACK CALL: Pullback em tendência de alta + continuação.'
      };
    }
  }
  
  // Tarback PUT: tendência de baixa, pullback de 2-3 velas, continuação
  if (trend.direction === 'DOWNTREND') {
    const pullback = last5.slice(1, 4);
    const lastCandle = last5[4];
    
    const pullbackGreens = pullback.filter(c => c.color === 'VERDE').length;
    
    if (pullbackGreens >= 2 && lastCandle.color === 'VERMELHA' && lastCandle.power > 20) {
      return {
        detected: true,
        direction: 'PUT',
        confidence: 70,
        description: 'TARBACK PUT: Pullback em tendência de baixa + continuação.'
      };
    }
  }

  return { detected: false, direction: null, confidence: 0, description: '' };
}

// ── DETECTOR MASTER DE PADRÕES ──────────────────────────────
export function detectAllPatterns(candles: CandleData[]): {
  pattern: CandlePattern;
  confidence: number;
  direction: 'CALL' | 'PUT' | null;
  description: string;
  details: string[];
} {
  if (candles.length < 2) {
    return { 
      pattern: 'NONE', 
      confidence: 0, 
      direction: null, 
      description: 'Aguardando dados...',
      details: []
    };
  }

  const last = candles[candles.length - 1];
  const wick = analyzeWicks(last);
  const body = analyzeBody(last);
  const trend = detectTrend(candles);
  
  const details: string[] = [];
  
  // Adicionar análise de corpo e pavios aos detalhes
  details.push(`Corpo: ${(body.bodyPct * 100).toFixed(1)}% do range`);
  details.push(`Pavio Sup: ${(wick.upperWickPct * 100).toFixed(1)}%`);
  details.push(`Pavio Inf: ${(wick.lowerWickPct * 100).toFixed(1)}%`);
  details.push(`Tendência: ${trend.direction} (${trend.strength.toFixed(0)}%)`);

  // Verificar padrões especiais primeiro (mais específicos)
  const fluxo = detectFluxo(candles);
  if (fluxo.type) {
    return {
      pattern: fluxo.type,
      confidence: fluxo.strength,
      direction: fluxo.type === 'FLUXO_ALTA' ? 'CALL' : 'PUT',
      description: fluxo.description,
      details: [...details, `Momentum: ${fluxo.strength.toFixed(1)}%`]
    };
  }

  const puck = detectPuck(candles);
  if (puck.detected) {
    return {
      pattern: 'PUCK_REVERSAO',
      confidence: puck.confidence,
      direction: puck.direction,
      description: puck.description,
      details
    };
  }

  const tarback = detectTarback(candles);
  if (tarback.detected) {
    return {
      pattern: 'TARBACK',
      confidence: tarback.confidence,
      direction: tarback.direction,
      description: tarback.description,
      details
    };
  }

  // Padrões clássicos de 3 velas
  if (isMorningStar(candles)) {
    return {
      pattern: 'MORNING_STAR',
      confidence: 80,
      direction: 'CALL',
      description: 'Estrela da Manhã: Reversão de baixa para alta',
      details
    };
  }

  if (isEveningStar(candles)) {
    return {
      pattern: 'EVENING_STAR',
      confidence: 80,
      direction: 'PUT',
      description: 'Estrela da Noite: Reversão de alta para baixa',
      details
    };
  }

  if (isThreeWhiteSoldiers(candles)) {
    return {
      pattern: 'THREE_WHITE_SOLDIERS',
      confidence: 75,
      direction: 'CALL',
      description: 'Três Soldados Brancos: Continuação de alta forte',
      details
    };
  }

  if (isThreeBlackCrows(candles)) {
    return {
      pattern: 'THREE_BLACK_CROWS',
      confidence: 75,
      direction: 'PUT',
      description: 'Três Corvos Negros: Continuação de baixa forte',
      details
    };
  }

  // Padrões de 2 velas
  if (isBullishEngulfing(candles)) {
    return {
      pattern: 'ENGULFING_BULLISH',
      confidence: 78,
      direction: 'CALL',
      description: 'Engolfo de Alta: Reversão bullish',
      details
    };
  }

  if (isBearishEngulfing(candles)) {
    return {
      pattern: 'ENGULFING_BEARISH',
      confidence: 78,
      direction: 'PUT',
      description: 'Engolfo de Baixa: Reversão bearish',
      details
    };
  }

  if (isBullishHarami(candles)) {
    return {
      pattern: 'HARAMI_BULLISH',
      confidence: 65,
      direction: 'CALL',
      description: 'Harami de Alta: Possível reversão',
      details
    };
  }

  if (isBearishHarami(candles)) {
    return {
      pattern: 'HARAMI_BEARISH',
      confidence: 65,
      direction: 'PUT',
      description: 'Harami de Baixa: Possível reversão',
      details
    };
  }

  if (isTweezerTop(candles)) {
    return {
      pattern: 'TWEETZER_TOP',
      confidence: 70,
      direction: 'PUT',
      description: 'Tweezer Top: Reversão no topo',
      details
    };
  }

  if (isTweezerBottom(candles)) {
    return {
      pattern: 'TWEETZER_BOTTOM',
      confidence: 70,
      direction: 'CALL',
      description: 'Tweezer Bottom: Reversão no fundo',
      details
    };
  }

  // Padrões de 1 vela
  if (isHammer(candles)) {
    return {
      pattern: 'HAMMER',
      confidence: 72,
      direction: 'CALL',
      description: 'Martelo: Reversão de baixa no fundo',
      details
    };
  }

  if (isInvertedHammer(candles)) {
    return {
      pattern: 'INVERTED_HAMMER',
      confidence: 68,
      direction: 'CALL',
      description: 'Martelo Invertido: Possível reversão',
      details
    };
  }

  if (isShootingStar(candles)) {
    return {
      pattern: 'SHOOTING_STAR',
      confidence: 72,
      direction: 'PUT',
      description: 'Estrela Cadente: Reversão no topo',
      details
    };
  }

  if (wick.isDragonfly) {
    return {
      pattern: 'DRAGONFLY_DOJI',
      confidence: 60,
      direction: 'CALL',
      description: 'Doji Libélula: Indecisão com viés de alta',
      details
    };
  }

  if (wick.isGravestone) {
    return {
      pattern: 'GRAVESTONE_DOJI',
      confidence: 60,
      direction: 'PUT',
      description: 'Doji Lápide: Indecisão com viés de baixa',
      details
    };
  }

  if (body.isDoji) {
    return {
      pattern: 'LONG_LEGGED_DOJI',
      confidence: 50,
      direction: null,
      description: 'Doji: Indecisão do mercado',
      details
    };
  }

  if (body.isSmallBody && wick.upperWickPct > 0.2 && wick.lowerWickPct > 0.2) {
    return {
      pattern: 'SPINNING_TOP',
      confidence: 45,
      direction: null,
      description: 'Pião: Indecisão, possível reversão',
      details
    };
  }

  if (body.isLargeBody && wick.upperWickPct < 0.05 && wick.lowerWickPct < 0.05) {
    return {
      pattern: last.color === 'VERDE' ? 'MARUBOZU_BULLISH' : 'MARUBOZU_BEARISH',
      confidence: 70,
      direction: last.color === 'VERDE' ? 'CALL' : 'PUT',
      description: `Marubozu ${last.color === 'VERDE' ? 'de Alta' : 'de Baixa'}: Força extrema`,
      details
    };
  }

  // Sem padrão claro
  return {
    pattern: 'NONE',
    confidence: 0,
    direction: null,
    description: 'Nenhum padrão claro detectado',
    details
  };
}

// ── ANÁLISE COMPLETA DA VELA ATUAL ──────────────────────────
export function analyzeCurrentCandle(candles: CandleData[]): {
  candle: CandleData;
  wickAnalysis: WickAnalysis;
  bodyAnalysis: BodyAnalysis;
  pattern: ReturnType<typeof detectAllPatterns>;
  trend: ReturnType<typeof detectTrend>;
  cycle: ReturnType<typeof identifyMarketCycle>;
  recommendation: string;
} {
  if (candles.length === 0) {
    throw new Error('Nenhuma vela disponível para análise');
  }

  const currentCandle = candles[candles.length - 1];
  const wickAnalysis = analyzeWicks(currentCandle);
  const bodyAnalysis = analyzeBody(currentCandle);
  const pattern = detectAllPatterns(candles);
  const trend = detectTrend(candles);
  const cycle = identifyMarketCycle(candles);

  // Gerar recomendação
  let recommendation = 'AGUARDAR';
  
  if (pattern.direction && pattern.confidence >= 70) {
    recommendation = `ENTRADA ${pattern.direction} - ${pattern.pattern}`;
  } else if (pattern.confidence >= 60) {
    recommendation = `OBSERVAR - ${pattern.pattern} (${pattern.confidence}%)`;
  } else if (trend.strength > 70) {
    recommendation = `TENDÊNCIA ${trend.direction} - Seguir fluxo`;
  }

  return {
    candle: currentCandle,
    wickAnalysis,
    bodyAnalysis,
    pattern,
    trend,
    cycle,
    recommendation
  };
}
