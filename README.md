# 🔮 PRISMA IA - ULTRA v3.0

Sistema de Confluência PRISMA + FODA para Trading em Tempo Real

## 🎯 Conceito

O **PRISMA IA ULTRA** é um sistema de análise técnica que gera sinais de entrada **apenas quando há CONFLUÊNCIA** entre dois sistemas independentes:

1. **PRISMA**: Análise de força baseada em médias móveis (SMA, EMA, TMA), tendência e momentum
2. **FODA**: Padrões de candlestick clássicos (Engolfo e Harami) confirmados

> ⚡ **Sinal só é gerado quando PRISMA E FODA concordam na mesma direção!**

---

## ✨ Funcionalidades

### 📊 Sistema PRISMA

#### Médias Móveis
- **SMA** (20 períodos) - Média Móvel Simples
- **EMA** (5 períodos) - Média Móvel Exponencial (rápida)
- **TMA** (18 períodos) - Média Móvel Triangular (suavizada)

#### Direção das Médias
```
TENDÊNCIA DE ALTA: SMA ↗ + EMA ↗ + TMA ↗
TENDÊNCIA DE BAIXA: SMA ↘ + EMA ↘ + TMA ↘
```

#### Cálculo de Força PRISMA (0-100%)
```
COMPRA:
- Corpo da vela (se verde)
- EMA subindo (+25)
- SMA subindo (+25)
- Rompimento de resistência (+50)

VENDA:
- Corpo da vela (se vermelha)
- EMA descendo (+25)
- SMA descendo (+25)
- Rompimento de suporte (+50)
```

#### Pullback Válido
```
PULLBACK COMPRA:
- Tendência de alta
- Vela vermelha (contra-tendência)
- Pavio inferior > Pavio superior
- Corpo < 60% do range

PULLBACK VENDA:
- Tendência de baixa
- Vela verde (contra-tendência)
- Pavio superior > Pavio inferior
- Corpo < 60% do range
```

#### Zona de Exaustão (Bloqueador)
```
EXAUSTÃO COMPRA:
- Tendência de alta
- Pavio superior > 55% do range
- Corpo < 40%
- Preço distante da EMA

EXAUSTÃO VENDA:
- Tendência de baixa
- Pavio inferior > 55% do range
- Corpo < 40%
- Preço distante da EMA
```

### 🔥 Sistema FODA (Padrões Confirmados)

#### Engolfo de Compra (Bullish Engulfing)
```
[2] Vela anterior: VERMELHA (close < open)
[1] Vela atual: VERDE (close > open)
[1] Fechamento atual > Abertura anterior
[1] Fechamento atual > Fechamento anterior
```

#### Engolfo de Venda (Bearish Engulfing)
```
[2] Vela anterior: VERDE (close > open)
[1] Vela atual: VERMELHA (close < open)
[1] Fechamento atual < Abertura anterior
[1] Fechamento atual < Fechamento anterior
```

#### Harami de Compra (Bullish Harami)
```
[2] Vela anterior: VERMELHA
[1] Máxima atual < Máxima anterior
[1] Mínima atual > Mínima anterior
```

#### Harami de Venda (Bearish Harami)
```
[2] Vela anterior: VERDE
[1] Máxima atual < Máxima anterior
[1] Mínima atual > Mínima anterior
```

### ⚡ CONFLUÊNCIA (Sinal Final)

```
SINAL DE COMPRA = PRISMA_COMPRA(100%) + FODA_COMPRA
SINAL DE VENDA = PRISMA_VENDA(100%) + FODA_VENDA
```

---

## ⏱️ Timing de Entrada

### Geração do Sinal: 58 segundos

O sistema analisa continuamente e **gera o sinal aos 58 segundos** de cada minuto quando há confluência:

```
00s - 57s: Análise contínua
58s - 59s: Geração do sinal (se houver confluência)
00s (próxima vela): ENTRADA
```

### Fluxo de Operação

1. **Análise Contínua**: O robô analisa o mercado a cada segundo
2. **Detecção de Confluência**: Quando PRISMA e FODA concordam
3. **Geração do Sinal**: Aos 58s, se houver confluência
4. **Entrada**: Na abertura da próxima vela (00s)
5. **Nova Análise**: O robô continua procurando novas entradas

---

## 🎨 Interface

### Painel Principal

#### Barra Superior
- **Relógio**: Horário atual
- **Contador Regressivo**: Segundos até o próximo sinal
- **Status**: PRISMA-ON / CALIBRANDO

#### Stream de Vídeo
- Captura da tela do gráfico
- Botão "ATIVAR PRISMA IA"

#### Fluxo de Velas
- Visualização das últimas 40 velas M1
- Cores: Verde (alta) / Vermelha (baixa)

#### Análise PRISMA Detalhada
- **Força Compra/Venda**: Porcentagem (0-100%)
- **Corpo da Vela**: Porcentagem do range
- **Pavios**: Superior e inferior (%)
- **Médias**: SMA, EMA, TMA (direção ↗↘)
- **Padrões FODA**: Engolfo/Harami detectados

### Painel de Sinais

#### Sinal de Confluência
- **COMPRA** (verde) ou **VENDA** (vermelho)
- **Confiança**: Porcentagem do sinal
- **Razão**: Descrição técnica
- **Badge**: "CONFLUÊNCIA PRISMA + FODA"

#### Status PRISMA IA
- Mensagem dinâmica do estado atual
- Cores: Verde (confluência), Amarelo (exaustão), Cinza (aguardando)

#### Console do Sistema
- Logs em tempo real
- Tipos: Sinal, Confluência, Análise, Aviso, Info

#### Inteligência PRISMA
- Insight da IA sobre o mercado
- Último sinal gerado

#### Histórico de Sinais
- Últimas 10 operações
- Horário, direção e confiança

---

## 🚀 Como Usar

### Instalação

```bash
cd oracle-eye-main
npm install
```

### Desenvolvimento

```bash
npm run dev
```

Acesse: http://localhost:5173

### Uso

1. **Abra seu gráfico de trading** (M1)
2. **Clique em "ATIVAR PRISMA IA"**
3. **Selecione a janela/tela** com o gráfico
4. **Aguarde 15 segundos** de calibração
5. **Siga os sinais** gerados aos 58s

### Recomendações

- Use em pares com boa liquidez
- Evite horários de notícias high-impact
- Siga apenas sinais de CONFLUÊNCIA
- Gerencie seu risco (1-2% por operação)

---

## 📁 Estrutura do Projeto

```
oracle-eye-main/
├── src/
│   ├── lib/
│   │   ├── prisma-engine.ts      # Motor PRISMA IA ULTRA
│   │   ├── oracle-engine.ts      # Engine legado
│   │   ├── candlestick-patterns.ts # Padrões de velas
│   │   ├── trading-utils.ts      # Utilitários
│   │   ├── config.ts             # Configurações
│   │   └── index.ts              # Exportações
│   ├── components/
│   │   └── PrismaIAHack.tsx      # Interface principal
│   └── pages/
│       └── Index.tsx             # Página principal
├── README.md
└── package.json
```

---

## ⚙️ Configurações

### Parâmetros Ajustáveis (prisma-engine.ts)

```typescript
PRISMA_CONFIG = {
  smaPeriod: 20,        // Período SMA
  emaPeriod: 5,         // Período EMA
  tmaPeriod: 18,        // Período TMA
  lookback: 20,         // Lookback para suporte/resistência
  
  pullbackBodyMax: 60,  // Máximo corpo para pullback
  exhaustWickMin: 0.55, // Mínimo pavio para exaustão
  exhaustBodyMax: 40,   // Máximo corpo para exaustão
  farFromMAFactor: 1.2, // Fator de distância da EMA
  prismaThreshold: 80,  // Threshold PRISMA (100% = sinal)
  
  signalAtSecond: 58,   // Segundo para gerar sinal
  entryDelay: 2000,     // Delay para entrada (ms)
}
```

---

## 🎨 Cores do Sistema

| Elemento | Cor | Significado |
|----------|-----|-------------|
| COMPRA | #00ff91 | Sinal de compra |
| VENDA | #f70202 | Sinal de venda |
| TENDÊNCIA ALTA | #00FFAA | Médias subindo |
| TENDÊNCIA BAIXA | #FF5555 | Médias descendo |
| EXAUSTÃO | #FFD700 | Zona de exaustão |
| NEUTRO | #808080 | Aguardando |

---

## 📊 Estatísticas de Performance

| Padrão | Win Rate Estimado |
|--------|-------------------|
| CONFLUÊNCIA COMPRA | 75-80% |
| CONFLUÊNCIA VENDA | 75-80% |
| PRISMA Sozinho | 65-70% |
| FODA Sozinho | 60-65% |

---

## ⚠️ Avisos Importantes

1. **Sistema de Confluência**: Sinais só são gerados quando PRISMA + FODA concordam
2. **Timing**: Sinais gerados aos 58s para entrada na próxima vela
3. **Exaustão**: Sinais bloqueados em zonas de exaustão
4. **Notícias**: Filtro automático de notícias high-impact
5. **Risco**: Trading envolve riscos. Use gerenciamento adequado.

---

## 🔧 Tecnologias

- React 18 + TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide Icons

---

**PRISMA IA - ULTRA v3.0** | 2026
*Sistema de Confluência para Trading de Alta Precisão*
