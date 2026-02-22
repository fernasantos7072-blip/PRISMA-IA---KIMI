import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  CandleData, analyzePrisma, generatePrismaSignal, getPrismaStatus, getCountdown,
  PRISMA_CONFIG, PrismaSignal, PrismaAnalysis
} from '@/lib/prisma-engine';
import { fetchHighImpactNews, isNearHighImpactNews, type NewsEvent } from '@/lib/news-calendar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, TrendingDown, Activity, Eye, 
  Target, Shield, Zap, BarChart3, CandlestickChart,
  Clock, AlertTriangle, CheckCircle, XCircle, Brain,
  Timer, ArrowUp, ArrowDown, Sparkles
} from 'lucide-react';

type SinalTipo = 'COMPRA' | 'VENDA' | 'AGUARDAR';
type SinalHistorico = { 
  sinal: SinalTipo; 
  confianca: number; 
  razao: string; 
  horario: string;
  timestamp: number;
};
type LogEntrada = { 
  msg: string; 
  hora: string; 
  tipo: 'info' | 'sinal' | 'analise' | 'confluencia' | 'aviso' 
};

// ── CORES PRISMA IA ─────────────────────────────────────────
const CORES_SINAL = {
  COMPRA: 'text-emerald-400',
  VENDA: 'text-rose-400',
  AGUARDAR: 'text-slate-400'
};

const BG_SINAL = {
  COMPRA: 'bg-emerald-500/10 border-emerald-500/30',
  VENDA: 'bg-rose-500/10 border-rose-500/30',
  AGUARDAR: 'bg-slate-500/10 border-slate-500/30'
};

export default function PrismaIAHack() {
  // ── REFS ───────────────────────────────────────────────────
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<ImageData | null>(null);
  const ultimoSinalRef = useRef<string>('');
  const sinalAtivoRef = useRef<boolean>(false);

  // ── STATE ──────────────────────────────────────────────────
  const [horario, setHorario] = useState(new Date());
  const [executando, setExecutando] = useState(false);
  const [prontoParaOperar, setProntoParaOperar] = useState(false);
  const [velas, setVelas] = useState<CandleData[]>([]);
  const [analise, setAnalise] = useState<PrismaSignal>({ 
    signal: 'AGUARDAR', 
    confidence: 0,
    reason: 'AGUARDANDO PRISMA IA...', 
    type: 'NONE',
    details: [],
    entryTime: 0,
    candleColor: '#808080'
  });
  const [analisePrisma, setAnalisePrisma] = useState<PrismaAnalysis | null>(null);
  const [historico, setHistorico] = useState<SinalHistorico[]>([]);
  const [insightIA, setInsightIA] = useState('');
  const [logs, setLogs] = useState<LogEntrada[]>([]);
  const [eventosNoticias, setEventosNoticias] = useState<NewsEvent[]>([]);
  const [brilhoSinal, setBrilhoSinal] = useState(false);
  const [contadorRegressivo, setContadorRegressivo] = useState({ segundos: 0, podeSinal: false, mensagem: '' });
  const [statusPrisma, setStatusPrisma] = useState({ status: 'AGUARDANDO' as const, message: '', color: '#808080' });

  // ── LOG HELPER ─────────────────────────────────────────────
  const adicionarLog = useCallback((msg: string, tipo: LogEntrada['tipo'] = 'info') => {
    const horaStr = new Date().toLocaleTimeString('pt-BR');
    setLogs(p => [{ msg, hora: horaStr, tipo }, ...p].slice(0, 15));
  }, []);

  // ── ORACLE ENGINE ──────────────────────────────────────────
  const oracle = useCallback((frame: ImageData, width: number, height: number): Omit<CandleData, 'timestamp'> => {
    let verde = 0, vermelho = 0;
    const meio = Math.floor(width / 2);
    const scanY = Math.floor(height * 0.1);
    const scanH = Math.floor(height * 0.8);

    for (let y = scanY; y < scanY + scanH; y++) {
      for (let x = meio - 2; x <= meio + 2; x++) {
        const idx = (y * width + x) * 4;
        const r = frame.data[idx], g = frame.data[idx + 1], b = frame.data[idx + 2];
        
        if (g > r * 1.4 && g > b * 1.2) verde++;
        if (r > g * 1.6 && r > b * 1.6) vermelho++;
      }
    }

    let pixelDelta = 0;
    if (prevFrameRef.current && prevFrameRef.current.data.length === frame.data.length) {
      const step = 16;
      for (let i = 0; i < frame.data.length; i += step * 4) {
        pixelDelta += Math.abs(frame.data[i] - prevFrameRef.current.data[i]);
        pixelDelta += Math.abs(frame.data[i + 1] - prevFrameRef.current.data[i + 1]);
      }
    }
    prevFrameRef.current = frame;

    const total = verde + vermelho || 1;
    const power = (Math.abs(verde - vermelho) / total) * 100;

    const rangeSimulado = scanH;
    const aberturaSim = scanY + scanH * 0.5;
    const fechamentoSim = verde > vermelho ? aberturaSim - power * 0.3 : aberturaSim + power * 0.3;
    const maximoSim = scanY;
    const minimoSim = scanY + scanH;

    return {
      color: verde > vermelho ? 'VERDE' : 'VERMELHA',
      power,
      pixelDelta,
      open: aberturaSim,
      close: fechamentoSim,
      high: maximoSim,
      low: minimoSim,
    };
  }, []);

  // ── VISION LOOP ────────────────────────────────────────────
  const visionLoop = useCallback(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!v || !c || v.readyState < 2) return;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const w = v.videoWidth / 3;
    const h = v.videoHeight / 3;
    c.width = w;
    c.height = h;
    ctx.drawImage(v, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    const dadosVela = oracle(img, w, h);
    const agora = Date.now();

    setVelas(p => {
      if (p.length > 0 && agora - p[p.length - 1].timestamp < 800) return p;
      return [...p.slice(-199), { ...dadosVela, timestamp: agora }];
    });

    if (dadosVela.power > 15) {
      adicionarLog(`${dadosVela.color} | Força: ${dadosVela.power.toFixed(0)}%`, 'analise');
    }
  }, [oracle, adicionarLog]);

  // ── MOTOR PRISMA IA ────────────────────────────────────────
  const motorPrisma = useCallback((lista: CandleData[], agora: Date): PrismaSignal => {
    const segundos = agora.getSeconds();
    const resultado = generatePrismaSignal(lista, segundos);
    
    // Atualizar análise PRISMA
    setAnalisePrisma(analyzePrisma(lista));
    
    // Atualizar status
    setStatusPrisma(getPrismaStatus(lista));
    
    // Atualizar contador regressivo
    setContadorRegressivo(getCountdown(segundos));
    
    return resultado;
  }, []);

  // ── MAIN CLOCK ─────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      const agora = new Date();
      setHorario(agora);
      
      if (!executando) return;
      visionLoop();

      const segundos = agora.getSeconds();
      
      if (!prontoParaOperar) {
        if (segundos % 15 === 0) adicionarLog('Sincronizando com gráfico M1...', 'info');
        return;
      }

      // Verificar notícias
      if (isNearHighImpactNews(eventosNoticias)) {
        adicionarLog('NOTÍCIA HIGH-IMPACT PRÓXIMA - AGUARDANDO', 'aviso');
        return;
      }

      // Motor PRISMA IA
      const res = motorPrisma(velas, agora);
      setAnalise(res);

      // Log de análise contínua
      if (analisePrisma) {
        if (analisePrisma.confluenciaBuy) {
          adicionarLog('CONFLUÊNCIA COMPRA DETECTADA!', 'confluencia');
        } else if (analisePrisma.confluenciaSell) {
          adicionarLog('CONFLUÊNCIA VENDA DETECTADA!', 'confluencia');
        } else if (analisePrisma.prismaBuy) {
          adicionarLog('PRISMA COMPRA - Aguardando FODA', 'analise');
        } else if (analisePrisma.prismaSell) {
          adicionarLog('PRISMA VENDA - Aguardando FODA', 'analise');
        } else if (analisePrisma.fodaBuy) {
          adicionarLog('FODA COMPRA - Aguardando PRISMA', 'analise');
        } else if (analisePrisma.fodaSell) {
          adicionarLog('FODA VENDA - Aguardando PRISMA', 'analise');
        }
      }

      // Novo sinal de CONFLUÊNCIA confirmado
      if (res.signal !== 'AGUARDAR' && res.type === 'CONFLUENCIA') {
        const chaveSinal = `${res.signal}-${res.reason}`;
        
        if (chaveSinal !== ultimoSinalRef.current && !sinalAtivoRef.current) {
          ultimoSinalRef.current = chaveSinal;
          sinalAtivoRef.current = true;
          
          const novoSinal: SinalHistorico = {
            sinal: res.signal,
            confianca: res.confidence,
            razao: res.reason,
            horario: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            timestamp: Date.now()
          };
          
          setHistorico(h => [novoSinal, ...h].slice(0, 20));
          setInsightIA(`CONFLUÊNCIA CONFIRMADA: ${res.signal} | ${res.confidence.toFixed(0)}% | Entrar na próxima vela`);
          adicionarLog(`SINAL ${res.signal} - ${res.confidence.toFixed(0)}% - ENTRAR NA PRÓXIMA VELA!`, 'sinal');
          setBrilhoSinal(true);
          setTimeout(() => setBrilhoSinal(false), 1000);
          
          // Resetar sinal ativo após entrada
          setTimeout(() => {
            sinalAtivoRef.current = false;
          }, 60000);
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [executando, prontoParaOperar, velas, visionLoop, motorPrisma, adicionarLog, eventosNoticias, analisePrisma]);

  // ── NEWS FETCH ─────────────────────────────────────────────
  useEffect(() => {
    if (!executando) return;
    const fetch = () => fetchHighImpactNews().then(setEventosNoticias);
    fetch();
    const id = setInterval(fetch, 30 * 60 * 1000);
    return () => clearInterval(id);
  }, [executando]);

  // ── SCREEN CAPTURE ─────────────────────────────────────────
  const iniciar = async () => {
    try {
      adicionarLog('Iniciando PRISMA IA v3.0 ULTRA...', 'info');
      const st = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' } as any,
        audio: false,
      });
      if (videoRef.current) videoRef.current.srcObject = st;
      streamRef.current = st;
      setExecutando(true);

      setTimeout(() => {
        setProntoParaOperar(true);
        adicionarLog('PRISMA IA online - Sincronização M1 completa', 'info');
        adicionarLog('Aguardando CONFLUÊNCIA PRISMA + FODA...', 'info');
      }, 15000);

      st.getVideoTracks()[0].onended = () => {
        setExecutando(false);
        setProntoParaOperar(false);
        adicionarLog('PRISMA IA offline', 'info');
      };
    } catch {
      adicionarLog('Falha ao capturar tela', 'aviso');
    }
  };

  const parar = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    setExecutando(false);
    setProntoParaOperar(false);
    adicionarLog('Análise interrompida', 'info');
  };

  // ── RENDER ─────────────────────────────────────────────────
  return (
    <div className="flex flex-col min-h-screen p-4 gap-4 bg-gradient-to-br from-slate-950 via-violet-950/20 to-slate-950">
      {/* TOP BAR */}
      <header className="flex justify-between items-center px-6 py-4 bg-slate-900/80 border border-slate-700/50 rounded-xl sticky top-0 z-50 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-violet-500/30 blur-xl rounded-full animate-pulse" />
            <Sparkles className="w-8 h-8 text-violet-400 relative" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-violet-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
              PRISMA IA
            </span>
            <span className="text-xs text-slate-500 ml-2">ULTRA v3.0</span>
          </div>
        </div>
        <div className="flex gap-6 items-center">
          <div className="flex items-center gap-2 text-slate-400">
            <Clock className="w-4 h-4" />
            <span className="font-mono font-medium">{horario.toLocaleTimeString('pt-BR')}</span>
          </div>
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4" style={{ color: contadorRegressivo.podeSinal ? '#00ff91' : '#808080' }} />
            <span className={`font-mono text-sm ${contadorRegressivo.podeSinal ? 'text-emerald-400' : 'text-slate-400'}`}>
              {contadorRegressivo.mensagem}
            </span>
          </div>
          <Badge 
            variant={prontoParaOperar ? 'default' : 'secondary'}
            className={`px-3 py-1.5 text-xs font-bold ${
              prontoParaOperar 
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' 
                : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50'
            }`}
          >
            {prontoParaOperar ? 'PRISMA-ON' : 'CALIBRANDO'}
          </Badge>
        </div>
      </header>

      {/* MAIN GRID */}
      <main className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4 flex-1">
        {/* LEFT COLUMN */}
        <section className="flex flex-col gap-4">
          {/* VIDEO STREAM */}
          <Card className="relative aspect-video bg-black border-slate-700/50 rounded-2xl overflow-hidden">
            <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            {!executando && (
              <div className="absolute inset-0 flex flex-col justify-center items-center bg-slate-900/95">
                <div className="text-center mb-6">
                  <Brain className="w-16 h-16 text-violet-400 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-white mb-2">PRISMA IA - ULTRA</h2>
                  <p className="text-slate-400">Sistema de Confluência PRISMA + FODA</p>
                  <p className="text-slate-500 text-sm mt-2">Sinais apenas quando ambos concordam</p>
                </div>
                <button
                  onClick={iniciar}
                  className="bg-gradient-to-r from-violet-600 to-pink-600 text-white px-8 py-4 font-bold rounded-xl shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:-translate-y-0.5 transition-all"
                >
                  <Eye className="w-5 h-5 inline mr-2" />
                  ATIVAR PRISMA IA
                </button>
              </div>
            )}
            {executando && (
              <button 
                onClick={parar} 
                className="absolute top-4 right-4 bg-rose-500/90 hover:bg-rose-600 text-white px-4 py-2 font-semibold rounded-lg z-10 transition-colors"
              >
                <XCircle className="w-4 h-4 inline mr-1" />
                PARAR
              </button>
            )}
          </Card>

          {/* FLUXO DE VELAS */}
          <Card className="h-24 bg-slate-900/50 border-slate-700/50 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <CandlestickChart className="w-3 h-3 inline mr-1" />
                Fluxo M1
              </span>
              <span className="text-xs text-slate-500">{velas.length} velas analisadas</span>
            </div>
            <div className="flex items-end gap-1 h-14 overflow-x-auto">
              {velas.slice(-40).map((v, i) => (
                <div
                  key={i}
                  className={`w-2 min-w-[8px] rounded-sm transition-all ${
                    v.color === 'VERDE'
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                      : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]'
                  }`}
                  style={{ height: `${Math.log10(v.power + 1) * 15 + 8}px` }}
                  title={`${v.color} | Força: ${v.power.toFixed(1)}%`}
                />
              ))}
            </div>
          </Card>

          {/* ANÁLISE PRISMA DETALHADA */}
          {analisePrisma && (
            <Card className="bg-slate-900/50 border-slate-700/50 p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <BarChart3 className="w-3 h-3 inline mr-1" />
                  Análise PRISMA IA
                </span>
                <Badge style={{ backgroundColor: statusPrisma.color + '20', color: statusPrisma.color, borderColor: statusPrisma.color }}>
                  {statusPrisma.message}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* Força Compra */}
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">Força Compra</div>
                  <div className={`text-lg font-bold ${analisePrisma.bullPercent > 80 ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {analisePrisma.bullPercent.toFixed(0)}%
                  </div>
                  <Progress value={analisePrisma.bullPercent} className="h-1 mt-1" />
                </div>

                {/* Força Venda */}
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">Força Venda</div>
                  <div className={`text-lg font-bold ${analisePrisma.bearPercent > 80 ? 'text-rose-400' : 'text-slate-400'}`}>
                    {analisePrisma.bearPercent.toFixed(0)}%
                  </div>
                  <Progress value={analisePrisma.bearPercent} className="h-1 mt-1" />
                </div>

                {/* Corpo */}
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">Corpo da Vela</div>
                  <div className="text-lg font-bold text-white">
                    {analisePrisma.bodyPercent.toFixed(0)}%
                  </div>
                  <div className="text-xs text-slate-400">
                    {analisePrisma.bullCandle ? 'ALTA' : 'BAIXA'}
                  </div>
                </div>

                {/* Pavios */}
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">Pavios</div>
                  <div className="text-sm text-slate-300">
                    <span className="text-slate-500">Sup:</span> {analisePrisma.upperWickPercent.toFixed(0)}%
                  </div>
                  <div className="text-sm text-slate-300">
                    <span className="text-slate-500">Inf:</span> {analisePrisma.lowerWickPercent.toFixed(0)}%
                  </div>
                </div>
              </div>

              {/* Médias e Padrões */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-2">Médias (SMA/EMA/TMA)</div>
                  <div className="flex gap-2">
                    <Badge className={analisePrisma.smaUp ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}>
                      SMA {analisePrisma.smaUp ? '↗' : '↘'}
                    </Badge>
                    <Badge className={analisePrisma.emaUp ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}>
                      EMA {analisePrisma.emaUp ? '↗' : '↘'}
                    </Badge>
                    <Badge className={analisePrisma.tmaUp ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}>
                      TMA {analisePrisma.tmaUp ? '↗' : '↘'}
                    </Badge>
                  </div>
                </div>

                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-2">Padrões FODA</div>
                  <div className="flex gap-2 flex-wrap">
                    {analisePrisma.engolfoBuy && <Badge className="bg-emerald-500/20 text-emerald-400">ENGOLFO COMPRA</Badge>}
                    {analisePrisma.engolfoSell && <Badge className="bg-rose-500/20 text-rose-400">ENGOLFO VENDA</Badge>}
                    {analisePrisma.haramiBuy && <Badge className="bg-emerald-500/20 text-emerald-400">HARAMI COMPRA</Badge>}
                    {analisePrisma.haramiSell && <Badge className="bg-rose-500/20 text-rose-400">HARAMI VENDA</Badge>}
                    {!analisePrisma.engolfoBuy && !analisePrisma.engolfoSell && !analisePrisma.haramiBuy && !analisePrisma.haramiSell && (
                      <span className="text-slate-500 text-sm">Nenhum padrão FODA</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          )}
        </section>

        {/* RIGHT COLUMN */}
        <aside className="flex flex-col gap-4">
          {/* SINAL CARD */}
          <Card className={`p-6 rounded-2xl border-2 transition-all duration-300 ${
            brilhoSinal ? 'shadow-[0_0_50px_rgba(139,92,246,0.5)]' : ''
          } ${BG_SINAL[analise.signal]}`}>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <Target className="w-3 h-3 inline mr-1" />
                Sinal de Confluência
              </span>
              <Badge variant="outline" className="text-xs">
                M1 / OTC
              </Badge>
            </div>
            
            <div className="text-center py-4">
              <div className={`text-6xl font-bold tracking-tight mb-2 ${CORES_SINAL[analise.signal]}`}>
                {analise.signal === 'COMPRA' && <ArrowUp className="w-12 h-12 inline mr-2" />}
                {analise.signal === 'VENDA' && <ArrowDown className="w-12 h-12 inline mr-2" />}
                {analise.signal}
              </div>
              
              {analise.signal !== 'AGUARDAR' && (
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Progress value={analise.confidence} className="w-32 h-2" />
                  <span className="text-sm text-slate-400">{analise.confidence.toFixed(0)}%</span>
                </div>
              )}
              
              <p className="text-sm text-slate-400 text-center leading-relaxed">
                {analise.reason}
              </p>
              
              {analise.type === 'CONFLUENCIA' && (
                <Badge className="mt-3 bg-violet-500/20 text-violet-300 border-violet-500/30">
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  CONFLUÊNCIA PRISMA + FODA
                </Badge>
              )}
            </div>

            {analise.details.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-700/50">
                <div className="text-xs text-slate-500 mb-2">Detalhes da Análise:</div>
                <div className="flex flex-wrap gap-1">
                  {analise.details.slice(0, 4).map((detail, i) => (
                    <span key={i} className="text-xs bg-slate-800/50 text-slate-400 px-2 py-1 rounded">
                      {detail}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* STATUS PRISMA */}
          <Card className="bg-slate-900/50 border-slate-700/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4" style={{ color: statusPrisma.color }} />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Status PRISMA IA
              </span>
            </div>
            <div 
              className="rounded-lg p-3 text-center font-bold"
              style={{ backgroundColor: statusPrisma.color + '15', color: statusPrisma.color, border: `1px solid ${statusPrisma.color}40` }}
            >
              {statusPrisma.message}
            </div>
          </Card>

          {/* CONSOLE */}
          <Card className="bg-slate-900/50 border-slate-700/50 p-4 flex-1">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Console do Sistema
              </span>
            </div>
            <div className="font-mono text-xs space-y-1 max-h-[200px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center text-slate-600 py-4">Aguardando dados...</div>
              ) : (
                logs.map((l, i) => (
                  <div key={i} className="flex gap-2 py-1 border-b border-slate-800/50">
                    <span className="text-slate-600 flex-shrink-0">{l.hora}</span>
                    <span className={`
                      ${l.tipo === 'sinal' ? 'text-emerald-400 font-bold' : ''}
                      ${l.tipo === 'confluencia' ? 'text-violet-400 font-bold' : ''}
                      ${l.tipo === 'analise' ? 'text-cyan-400' : ''}
                      ${l.tipo === 'aviso' ? 'text-yellow-400' : ''}
                      ${l.tipo === 'info' ? 'text-slate-400' : ''}
                    `}>
                      {l.msg}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* INSIGHT IA */}
          <Card className="bg-slate-900/50 border-slate-700/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Brain className="w-4 h-4 text-pink-400" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Inteligência PRISMA
              </span>
            </div>
            <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 p-3 rounded-lg border-l-4 border-violet-500">
              <p className="text-sm text-slate-300 leading-relaxed">
                {insightIA || 'Analisando padrões de confluência PRISMA + FODA...'}
              </p>
            </div>
          </Card>

          {/* HISTÓRICO */}
          <Card className="bg-slate-900/50 border-slate-700/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Histórico de Sinais
              </span>
            </div>
            <div className="space-y-2 max-h-[180px] overflow-y-auto">
              {historico.length === 0 ? (
                <div className="text-center text-slate-600 text-sm py-4">Aguardando sinais de confluência</div>
              ) : (
                historico.slice(0, 10).map((h, i) => (
                  <div
                    key={i}
                    className={`flex justify-between items-center px-3 py-2 rounded-lg text-sm ${
                      h.sinal === 'COMPRA'
                        ? 'bg-emerald-500/10 border border-emerald-500/30'
                        : 'bg-rose-500/10 border border-rose-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {h.sinal === 'COMPRA' ? (
                        <TrendingUp className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-rose-400" />
                      )}
                      <span className={h.sinal === 'COMPRA' ? 'text-emerald-400' : 'text-rose-400'}>
                        {h.sinal}
                      </span>
                      <span className="text-xs text-slate-500">{h.confianca.toFixed(0)}%</span>
                    </div>
                    <span className="font-mono text-xs text-slate-500">{h.horario}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </aside>
      </main>

      {/* FOOTER */}
      <footer className="py-4 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">
        <span className="text-emerald-400">SISTEMA DE CONFLUÊNCIA ATIVO</span>
        <span className="mx-2">|</span>
        <span>PRISMA IA ULTRA v3.0</span>
        <span className="mx-2">|</span>
        <span className="text-violet-400">Sinais aos 58s</span>
        <span className="mx-2">|</span>
        <span className="text-pink-400">PRISMA + FODA</span>
      </footer>
    </div>
  );
}
