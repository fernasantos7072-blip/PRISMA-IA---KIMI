// ============================================================
// PRISMA IA ENGINE v3.0 - ULTRA
// Sistema de Confluência PRISMA + FODA
// Sinais apenas quando ambos concordam na mesma vela
// ============================================================

import { CandleData } from './oracle-engine';

// ── TIPOS PRISMA ────────────────────────────────────────────
export type PrismaSignal = {
  signal: 'COMPRA' | 'VENDA' | 'AGUARDAR';
  confidence: number;
  reason: string;
  type: 'CONFLUENCIA' | 'PRISMA' | 'FODA' | 'NONE';
  details: string[];
  entryTime: number; // Timestamp para entrada
  candleColor: string;
};

export type PrismaAnalysis = {
  // Médias
  sma: number;
  ema: number;
  tma: number;
  
  // Direção das médias
  smaUp: boolean;
  emaUp: boolean;
  tmaUp: boolean;
  trendUp: boolean;
  trendDown: boolean;
  
  // Dados da vela
  range: number;
  body: number;
  bodyPercent: number;
  bullCandle: boolean;
  bearCandle: boolean;
  upperWick: number;
  lowerWick: number;
  upperWickPercent: number;
  lowerWickPercent: number;
  
  // Pullback
  pullbackUp: boolean;
  pullbackDown: boolean;
  
  // Exaustão
  exhaustBuy: boolean;
  exhaustSell: boolean;
  noTradeZone: boolean;
  
  // Força PRISMA
  bullPercent: number;
  bearPercent: number;
  
  // Padrões FODA
  engolfoBuy: boolean;
  engolfoSell: boolean;
  haramiBuy: boolean;
  haramiSell: boolean;
  fodaBuy: boolean;
  fodaSell: boolean;
  
  // Sinais individuais
  prismaBuy: boolean;
  prismaSell: boolean;
  
  // Confluência
  confluenciaBuy: boolean;
  confluenciaSell: boolean;
};

// ── CONFIGURAÇÕES PRISMA ───────────────────────────────────
export const PRISMA_CONFIG = {
  smaPeriod: 20,
  emaPeriod: 5,
  tmaPeriod: 18,
  lookback: 20,
  
  // Thresholds
  pullbackBodyMax: 60,
  exhaustWickMin: 0.55,
  exhaustBodyMax: 40,
  farFromMAFactor: 1.2,
  prismaThreshold: 80,
  
  // Timing
  signalAtSecond: 58, // Gerar sinal aos 58s
  entryDelay: 2000,   // Delay para entrada (ms)
};

// ── CÁLCULO DE MÉDIAS ──────────────────────────────────────
function calculateSMA(values: number[], period: number): number {
  if (values.length < period) return values[values.length - 1] || 0;
  const sum = values.slice(-period).reduce((a, b) => a + b, 0);
  return sum / period;
}

function calculateEMA(values: number[], period: number): number {
  if (values.length < period) return values[values.length - 1] || 0;
  
  const multiplier = 2 / (period + 1);
  let ema = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = period; i < values.length; i++) {
    ema = (values[i] - ema) * multiplier + ema;
  }
  
  return ema;
}

function calculateTMA(values: number[], period: number): number {
  if (values.length < period) return values[values.length - 1] || 0;
  
  const halfPeriod = Math.floor(period / 2) + 1;
  const innerSMA = calculateSMA(values, halfPeriod);
  const innerValues = values.slice(-halfPeriod);
  innerValues[innerValues.length - 1] = innerSMA;
  
  return calculateSMA(innerValues, halfPeriod);
}

// ── ANÁLISE PRISMA COMPLETA ────────────────────────────────
export function analyzePrisma(candles: CandleData[]): PrismaAnalysis {
  if (candles.length < PRISMA_CONFIG.lookback + 2) {
    return getDefaultAnalysis();
  }
  
  const closes = candles.map(c => c.close);
  const opens = candles.map(c => c.open);
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  
  const current = candles.length - 1;
  const prev = current - 1;
  const prev2 = current - 2;
  
  // Médias
  const sma = calculateSMA(closes, PRISMA_CONFIG.smaPeriod);
  const ema = calculateEMA(closes, PRISMA_CONFIG.emaPeriod);
  const tma = calculateTMA(closes, PRISMA_CONFIG.tmaPeriod);
  
  // Direção das médias
  const smaUp = sma > calculateSMA(closes.slice(0, -1), PRISMA_CONFIG.smaPeriod);
  const emaUp = ema > calculateEMA(closes.slice(0, -1), PRISMA_CONFIG.emaPeriod);
  const tmaUp = tma > calculateTMA(closes.slice(0, -1), PRISMA_CONFIG.tmaPeriod);
  
  const trendUp = tmaUp && smaUp && emaUp;
  const trendDown = !tmaUp && !smaUp && !emaUp;
  
  // Dados da vela atual
  const range = Math.max(highs[current] - lows[current], 0.0001);
  const body = Math.abs(closes[current] - opens[current]);
  const bodyPercent = (body / range) * 100;
  
  const bullCandle = closes[current] > opens[current];
  const bearCandle = closes[current] < opens[current];
  
  const upperWick = highs[current] - Math.max(opens[current], closes[current]);
  const lowerWick = Math.min(opens[current], closes[current]) - lows[current];
  const upperWickPercent = (upperWick / range) * 100;
  const lowerWickPercent = (lowerWick / range) * 100;
  
  // Pullback válido
  const pullbackUp = trendUp && 
                     bearCandle && 
                     lowerWick > upperWick && 
                     bodyPercent < PRISMA_CONFIG.pullbackBodyMax;
  
  const pullbackDown = trendDown && 
                       bullCandle && 
                       upperWick > lowerWick && 
                       bodyPercent < PRISMA_CONFIG.pullbackBodyMax;
  
  // Exaustão (bloqueador)
  const distEMA = Math.abs(closes[current] - ema);
  const farFromMA = distEMA > (range * PRISMA_CONFIG.farFromMAFactor);
  
  const exhaustBuy = trendUp && 
                     upperWick > (range * PRISMA_CONFIG.exhaustWickMin) && 
                     bodyPercent < PRISMA_CONFIG.exhaustBodyMax && 
                     farFromMA;
  
  const exhaustSell = trendDown && 
                      lowerWick > (range * PRISMA_CONFIG.exhaustWickMin) && 
                      bodyPercent < PRISMA_CONFIG.exhaustBodyMax && 
                      farFromMA;
  
  const noTradeZone = exhaustBuy || exhaustSell;
  
  // Cálculo de Força PRISMA
  let bull = 0;
  let bear = 0;
  
  // Corpo
  if (bullCandle) {
    bull += bodyPercent;
  } else {
    bear += bodyPercent;
  }
  
  // EMA direção
  if (emaUp) bull += 25; else bear += 25;
  
  // SMA direção
  if (smaUp) bull += 25; else bear += 25;
  
  // Rompimento
  const resistance = Math.max(...highs.slice(prev - PRISMA_CONFIG.lookback + 1, prev + 1));
  const support = Math.min(...lows.slice(prev - PRISMA_CONFIG.lookback + 1, prev + 1));
  
  if (closes[current] > resistance) bull += 50;
  if (closes[current] < support) bear += 50;
  
  const total = bull + bear || 1;
  const bullPercent = (bull / total) * 100;
  const bearPercent = (bear / total) * 100;
  
  // Padrões FODA (confirmados - não repintam)
  // Engolfo de Alta: vela anterior bear, atual bull, atual fecha acima da abertura anterior
  const engolfoBuy = closes[prev] > opens[prev] && 
                     closes[prev2] < opens[prev2] && 
                     closes[prev] > opens[prev2] && 
                     closes[prev] > closes[prev2];
  
  // Engolfo de Baixa: vela anterior bull, atual bear, atual fecha abaixo da abertura anterior
  const engolfoSell = closes[prev] < opens[prev] && 
                      closes[prev2] > opens[prev2] && 
                      closes[prev] < opens[prev2] && 
                      closes[prev] < closes[prev2];
  
  // Harami de Alta: vela anterior bear, atual dentro do range da anterior
  const haramiBuy = highs[prev] < highs[prev2] && 
                    lows[prev] > lows[prev2] && 
                    closes[prev2] < opens[prev2];
  
  // Harami de Baixa: vela anterior bull, atual dentro do range da anterior
  const haramiSell = highs[prev] < highs[prev2] && 
                     lows[prev] > lows[prev2] && 
                     closes[prev2] > opens[prev2];
  
  const fodaBuy = engolfoBuy || haramiBuy;
  const fodaSell = engolfoSell || haramiSell;
  
  // Sinais PRISMA individuais
  const allowBuy = trendUp && !noTradeZone && (pullbackUp || bullPercent > PRISMA_CONFIG.prismaThreshold);
  const allowSell = trendDown && !noTradeZone && (pullbackDown || bearPercent > PRISMA_CONFIG.prismaThreshold);
  
  const prismaBuy = bullPercent >= 100 && allowBuy;
  const prismaSell = bearPercent >= 100 && allowSell;
  
  // CONFLUÊNCIA (ambos na mesma vela)
  const confluenciaBuy = prismaBuy && fodaBuy;
  const confluenciaSell = prismaSell && fodaSell;
  
  return {
    sma, ema, tma,
    smaUp, emaUp, tmaUp,
    trendUp, trendDown,
    range, body, bodyPercent,
    bullCandle, bearCandle,
    upperWick, lowerWick,
    upperWickPercent, lowerWickPercent,
    pullbackUp, pullbackDown,
    exhaustBuy, exhaustSell,
    noTradeZone,
    bullPercent, bearPercent,
    engolfoBuy, engolfoSell,
    haramiBuy, haramiSell,
    fodaBuy, fodaSell,
    prismaBuy, prismaSell,
    confluenciaBuy, confluenciaSell,
  };
}

function getDefaultAnalysis(): PrismaAnalysis {
  return {
    sma: 0, ema: 0, tma: 0,
    smaUp: false, emaUp: false, tmaUp: false,
    trendUp: false, trendDown: false,
    range: 0, body: 0, bodyPercent: 0,
    bullCandle: false, bearCandle: false,
    upperWick: 0, lowerWick: 0,
    upperWickPercent: 0, lowerWickPercent: 0,
    pullbackUp: false, pullbackDown: false,
    exhaustBuy: false, exhaustSell: false,
    noTradeZone: false,
    bullPercent: 0, bearPercent: 0,
    engolfoBuy: false, engolfoSell: false,
    haramiBuy: false, haramiSell: false,
    fodaBuy: false, fodaSell: false,
    prismaBuy: false, prismaSell: false,
    confluenciaBuy: false, confluenciaSell: false,
  };
}

// ── GERADOR DE SINAL PRISMA ────────────────────────────────
export function generatePrismaSignal(
  candles: CandleData[],
  currentSecond: number
): PrismaSignal {
  const analysis = analyzePrisma(candles);
  const details: string[] = [];
  
  // Verificar se estamos no timing correto (58s)
  const isSignalTime = currentSecond >= PRISMA_CONFIG.signalAtSecond;
  
  // Adicionar detalhes da análise
  details.push(`Tendência: ${analysis.trendUp ? 'ALTA' : analysis.trendDown ? 'BAIXA' : 'NEUTRA'}`);
  details.push(`Força PRISMA: ${analysis.bullCandle ? analysis.bullPercent.toFixed(1) : analysis.bearPercent.toFixed(1)}%`);
  details.push(`Corpo: ${analysis.bodyPercent.toFixed(1)}%`);
  
  if (analysis.engolfoBuy) details.push('Padrão: ENGOLFO DE ALTA');
  if (analysis.engolfoSell) details.push('Padrão: ENGOLFO DE BAIXA');
  if (analysis.haramiBuy) details.push('Padrão: HARAMI DE ALTA');
  if (analysis.haramiSell) details.push('Padrão: HARAMI DE BAIXA');
  
  if (analysis.noTradeZone) {
    details.push('ZONA DE EXAUSTÃO - AGUARDAR');
  }
  
  // SÓ GERAR SINAL DE CONFLUÊNCIA
  if (analysis.confluenciaBuy && isSignalTime) {
    return {
      signal: 'COMPRA',
      confidence: Math.min(95, analysis.bullPercent),
      reason: 'CONFLUÊNCIA PRISMA + FODA - COMPRA',
      type: 'CONFLUENCIA',
      details,
      entryTime: Date.now() + PRISMA_CONFIG.entryDelay,
      candleColor: '#00ff91',
    };
  }
  
  if (analysis.confluenciaSell && isSignalTime) {
    return {
      signal: 'VENDA',
      confidence: Math.min(95, analysis.bearPercent),
      reason: 'CONFLUÊNCIA PRISMA + FODA - VENDA',
      type: 'CONFLUENCIA',
      details,
      entryTime: Date.now() + PRISMA_CONFIG.entryDelay,
      candleColor: '#f70202',
    };
  }
  
  // Se PRISMA está próximo mas FODA não confirmou
  if (analysis.prismaBuy && !analysis.fodaBuy && isSignalTime) {
    details.push('PRISMA ativo - aguardando FODA');
  }
  
  if (analysis.prismaSell && !analysis.fodaSell && isSignalTime) {
    details.push('PRISMA ativo - aguardando FODA');
  }
  
  return {
    signal: 'AGUARDAR',
    confidence: 0,
    reason: analysis.noTradeZone ? 'ZONA DE EXAUSTÃO' : 'AGUARDANDO CONFLUÊNCIA...',
    type: 'NONE',
    details,
    entryTime: 0,
    candleColor: '#808080',
  };
}

// ── STATUS DO PRISMA ───────────────────────────────────────
export function getPrismaStatus(candles: CandleData[]): {
  status: 'CONFLUENCIA' | 'PRISMA_ATIVO' | 'FODA_ATIVO' | 'AGUARDANDO' | 'EXAUSTAO';
  message: string;
  color: string;
} {
  const analysis = analyzePrisma(candles);
  
  if (analysis.noTradeZone) {
    return {
      status: 'EXAUSTAO',
      message: 'ZONA DE EXAUSTÃO - EVITAR ENTRADAS',
      color: '#FFD700',
    };
  }
  
  if (analysis.confluenciaBuy || analysis.confluenciaSell) {
    return {
      status: 'CONFLUENCIA',
      message: 'CONFLUÊNCIA DETECTADA!',
      color: analysis.confluenciaBuy ? '#00ff91' : '#f70202',
    };
  }
  
  if (analysis.prismaBuy || analysis.prismaSell) {
    return {
      status: 'PRISMA_ATIVO',
      message: `PRISMA ${analysis.prismaBuy ? 'COMPRA' : 'VENDA'} - Aguardando FODA`,
      color: analysis.prismaBuy ? '#00AA00' : '#AA0000',
    };
  }
  
  if (analysis.fodaBuy || analysis.fodaSell) {
    return {
      status: 'FODA_ATIVO',
      message: `FODA ${analysis.fodaBuy ? 'COMPRA' : 'VENDA'} - Aguardando PRISMA`,
      color: analysis.fodaBuy ? '#008800' : '#880000',
    };
  }
  
  return {
    status: 'AGUARDANDO',
    message: 'Analisando mercado...',
    color: '#808080',
  };
}

// ── CONTADOR REGRESSIVO ────────────────────────────────────
export function getCountdown(currentSecond: number): {
  secondsLeft: number;
  canSignal: boolean;
  message: string;
} {
  const secondsLeft = 60 - currentSecond;
  const canSignal = currentSecond >= PRISMA_CONFIG.signalAtSecond;
  
  let message = '';
  if (canSignal) {
    message = 'PRONTO PARA SINAL';
  } else if (secondsLeft <= 5) {
    message = 'PREPARE-SE...';
  } else {
    message = `Aguardando ${secondsLeft}s`;
  }
  
  return { secondsLeft, canSignal, message };
}
