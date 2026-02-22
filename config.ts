// ============================================================
// PRISMA ORACLE ENGINE - CONFIGURAÇÕES PERSONALIZÁVEIS
// Ajuste os parâmetros conforme sua estratégia
// ============================================================

// ── CONFIGURAÇÕES GERAIS ───────────────────────────────────
export const CONFIG = {
  // Tempo de calibração inicial (ms)
  CALIBRATION_TIME: 15000,
  
  // Intervalo de atualização (ms)
  UPDATE_INTERVAL: 1000,
  
  // Máximo de velas no histórico
  MAX_CANDLES: 200,
  
  // Máximo de logs no console
  MAX_LOGS: 10,
  
  // Máximo de operações no histórico
  MAX_HISTORY: 30,
};

// ── CONFIGURAÇÕES DE SINAL ─────────────────────────────────
export const SIGNAL_CONFIG = {
  // Power mínimo para considerar vela válida
  MIN_POWER: 12,
  
  // Power para confluência avançada
  CONFLUENCE_POWER: 30,
  
  // Confiança mínima para sinal
  MIN_CONFIDENCE: 60,
  
  // Confiança para sinal forte
  STRONG_CONFIDENCE: 75,
  
  // Votos mínimos no voting engine
  MIN_VOTES: 3,
};

// ── CONFIGURAÇÕES DE PADRÕES ────────────────────────────────
export const PATTERN_CONFIG = {
  // Threshold para corpo pequeno
  SMALL_BODY_THRESHOLD: 0.3,
  
  // Threshold para corpo grande
  LARGE_BODY_THRESHOLD: 0.7,
  
  // Threshold para Doji
  DOJI_THRESHOLD: 0.05,
  
  // Threshold para pavio longo
  LONG_WICK_THRESHOLD: 0.5,
  
  // Threshold para martelo (pavio inferior)
  HAMMER_WICK_THRESHOLD: 0.6,
  
  // Mínimo de velas para detectar padrões
  MIN_CANDLES_FOR_PATTERN: 3,
  
  // Máximo de velas para lookback
  MAX_LOOKBACK: 50,
};

// ── CONFIGURAÇÕES DE TENDÊNCIA ─────────────────────────────
export const TREND_CONFIG = {
  // Período para análise de tendência
  TREND_PERIOD: 20,
  
  // Força mínima para considerar tendência forte
  STRONG_TREND_THRESHOLD: 60,
  
  // Força mínima para considerar tendência definida
  TREND_THRESHOLD: 40,
};

// ── CONFIGURAÇÕES DE INDICADORES ───────────────────────────
export const INDICATOR_CONFIG = {
  // Bollinger Bands
  BB_PERIOD: 20,
  BB_MULTIPLIER: 2,
  BB_SQUEEZE_THRESHOLD: 5, // %
  
  // RSI
  RSI_PERIOD: 14,
  RSI_FAST_PERIOD: 2,
  RSI_OVERSOLD: 20,
  RSI_OVERBOUGHT: 80,
  RSI_EXTREME_OVERSOLD: 10,
  RSI_EXTREME_OVERBOUGHT: 90,
  
  // EMA
  EMA_FAST: 9,
  EMA_SLOW: 21,
  
  // Fibonacci
  FIB_LOOKBACK: 50,
  FIB_TOLERANCE: 0.02,
};

// ── CONFIGURAÇÕES DE FILTROS ───────────────────────────────
export const FILTER_CONFIG = {
  // Zona neutra (segundos)
  NEUTRAL_ZONE_START: 55,
  NEUTRAL_ZONE_END: 5,
  
  // Sessões bloqueadas [hora início, hora fim] (UTC-3)
  BLOCKED_SESSIONS: [
    [0, 2],   // 00:00 - 02:00
    [9, 11],  // 09:00 - 11:00
    [15, 17], // 15:00 - 17:00
  ],
  
  // Tolerância para notícias (minutos)
  NEWS_TOLERANCE_MIN: 5,
  
  // Período de atualização de notícias (ms)
  NEWS_UPDATE_INTERVAL: 30 * 60 * 1000, // 30 minutos
  
  // Flip-color
  FLIP_WINDOW: 100,
  FLIP_CURRENT_WINDOW: 20,
  FLIP_DURATION: 20, // velas
  
  // Trap detection
  TRAP_BODY_THRESHOLD: 0.3,
  TRAP_WICK_THRESHOLD: 0.6,
};

// ── CONFIGURAÇÕES DE ESTRATÉGIAS ───────────────────────────
export const STRATEGY_CONFIG = {
  // 3SG
  SG_MIN_VELAS: 3,
  SG_CONFIDENCE_BASE: 65,
  
  // Hammer + Engulfing
  HAMMER_BODY_THRESHOLD: 0.3,
  HAMMER_WICK_RATIO: 0.6,
  ENGULFING_RATIO: 1.5,
  
  // Bollinger + RSI
  BB_RSI_CONFIDENCE: 78,
  
  // Fluxo
  FLUXO_MIN_VELAS: 4,
  FLUXO_MIN_POWER: 25,
  
  // PUCK
  PUCK_MIN_VELAS: 4,
  PUCK_PREV_VELAS: 3,
  PUCK_CONFIDENCE: 75,
  
  // TARBACK
  TARBACK_MIN_VELAS: 5,
  TARBACK_PULLBACK_MIN: 2,
  TARBACK_PULLBACK_MAX: 3,
  TARBACK_CONFIDENCE: 70,
};

// ── CONFIGURAÇÕES DE PREDITOR ──────────────────────────────
export const PREDICTOR_CONFIG = {
  // 0-Segundo
  ZERO_SEC_MIN_HISTORY: 8,
  ZERO_SEC_SLOPE_THRESHOLD: 0.8,
  ZERO_SEC_VALID_SECONDS: [1, 2, 3],
  
  // Slope
  SLOPE_HISTORY_SIZE: 20,
};

// ── CONFIGURAÇÕES DE CORES ─────────────────────────────────
export const COLOR_CONFIG = {
  // Cores de sinal
  CALL: '#10b981',      // emerald-500
  PUT: '#f43f5e',       // rose-500
  WAIT: '#64748b',      // slate-500
  
  // Cores de padrão
  PATTERN: '#8b5cf6',   // violet-500
  
  // Cores de tendência
  UPTREND: '#10b981',
  DOWNTREND: '#f43f5e',
  SIDEWAYS: '#64748b',
  
  // Cores de confiança
  HIGH_CONFIDENCE: '#10b981',
  MEDIUM_CONFIDENCE: '#eab308',
  LOW_CONFIDENCE: '#64748b',
};

// ── FUNÇÃO DE AJUDA ────────────────────────────────────────
export function getConfigSummary(): string {
  return `
========================================
PRISMA ORACLE ENGINE - CONFIGURAÇÕES
========================================

SINAL:
  - Power mínimo: ${SIGNAL_CONFIG.MIN_POWER}%
  - Confiança mínima: ${SIGNAL_CONFIG.MIN_CONFIDENCE}%
  - Votos mínimos: ${SIGNAL_CONFIG.MIN_VOTES}

PADRÕES:
  - Corpo pequeno: < ${PATTERN_CONFIG.SMALL_BODY_THRESHOLD * 100}%
  - Corpo grande: > ${PATTERN_CONFIG.LARGE_BODY_THRESHOLD * 100}%
  - Pavio longo: > ${PATTERN_CONFIG.LONG_WICK_THRESHOLD * 100}%

INDICADORES:
  - BB Período: ${INDICATOR_CONFIG.BB_PERIOD}
  - RSI Oversold: < ${INDICATOR_CONFIG.RSI_OVERSOLD}
  - RSI Overbought: > ${INDICATOR_CONFIG.RSI_OVERBOUGHT}

FILTROS:
  - Zona neutra: ${FILTER_CONFIG.NEUTRAL_ZONE_START}s - ${FILTER_CONFIG.NEUTRAL_ZONE_END}s
  - Notícias: ±${FILTER_CONFIG.NEWS_TOLERANCE_MIN}min

========================================
  `;
}

// Exportar configuração completa
export default {
  CONFIG,
  SIGNAL_CONFIG,
  PATTERN_CONFIG,
  TREND_CONFIG,
  INDICATOR_CONFIG,
  FILTER_CONFIG,
  STRATEGY_CONFIG,
  PREDICTOR_CONFIG,
  COLOR_CONFIG,
  getConfigSummary,
};
