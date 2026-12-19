const CONFIG = {
  FPS_MIN: 90,
  FPS_MAX: 120,
  LARGURA_ARENA: 1000,
  ALTURA_ARENA: 540,

  VIDA_MAX: 100,
  VIDAS_TOTAIS: 3,
  STAMINA_MAX: 100,
  GUARDA_MAX: 100,
  VELOCIDADE_BASE: 255,

  CUSTO_M1: 9,
  CUSTO_M2: 24,
  CUSTO_DASH: 20,
  REGEN_STAMINA_SEG: 22,
  REGEN_GUARDA_SEG: 14,

  DANO_M1: 8,
  DANO_M2: 22,
  DANO_CHIP_DEFESA: 1.5,
  DANO_GUARDA_M1: 14,
  DANO_GUARDA_M2: 45,

  STARTUP_M1: 0.11,
  ATIVO_M1: 0.12,
  RECOVERY_M1: 0.16,

  STARTUP_M2: 0.35,
  ATIVO_M2: 0.15,
  RECOVERY_M2: 0.32,

  DURACAO_DASH: 0.16,
  VELOCIDADE_DASH: 780,
  COOLDOWN_DASH: 0.5,

  TEMPO_KNOCKDOWN: [5.0, 7.0, 0],

  // Senha exclusiva do estilo David Martinez
  SENHA_DAVID: "DAVID2077",

  // Códigos promocionais (uso único)
  CODIGOS_PROMO: {
    "BETA": { normal: 10, lucky: 5, dinheiro: 500 },
    "SANDEVISTAN": { normal: 10, lucky: 5, dinheiro: 500 },
    "SHADOWSTRIKE": { normal: 10, lucky: 5, dinheiro: 500 }
  },

  // Sandevistan [Z]
  SANDE_CARGAS_MAX: 3,
  SANDE_DURACAO: 6.0,
  SANDE_COOLDOWN_TOTAL: 90.0,
  SANDE_REDUCAO_ESQUIVA: 4.0,

  // 5 Arenas do Lobby
  ARENAS: [
    { id: 1, nome: "ARENA AZUL", x: 160, y: 240, raio: 56, cor: "#00e5ff", fundo: "#0a192f" },
    { id: 2, nome: "ARENA VERMELHA", x: 330, y: 390, raio: 56, cor: "#ef4444", fundo: "#2a0a0a" },
    { id: 3, nome: "ARENA ROXA", x: 500, y: 230, raio: 56, cor: "#a855f7", fundo: "#1c0a2e" },
    { id: 4, nome: "ARENA DOURADA", x: 670, y: 390, raio: 56, cor: "#facc15", fundo: "#292006" },
    { id: 5, nome: "ARENA ESMERALDA", x: 840, y: 240, raio: 56, cor: "#22c55e", fundo: "#062614" }
  ],

  // Estilos da Roleta (com raridade e chance)
  ESTILOS_ROLETA: [
    { nome: "BÁSICO", raridade: "COMUM", classe: "comum", chanceNormal: 45, chanceLucky: 15, multDano: 1.0, multVel: 1.0, corLuva: "#0284c7" },
    { nome: "SLUGGER", raridade: "RARO", classe: "raro", chanceNormal: 28, chanceLucky: 30, multDano: 1.15, multVel: 0.94, corLuva: "#ef4444" },
    { nome: "HITMAN", raridade: "ÉPICO", classe: "epico", chanceNormal: 18, chanceLucky: 30, multDano: 1.08, multVel: 1.08, corLuva: "#a855f7" },
    { nome: "GHOST", raridade: "MÍTICO", classe: "mitico", chanceNormal: 9, chanceLucky: 25, multDano: 1.12, multVel: 1.16, corLuva: "#facc15" }
  ],

  ESTILO_DAVID: {
    nome: "DAVID MARTINEZ",
    raridade: "SECRETO",
    classe: "secreto",
    chanceNormal: 0,
    chanceLucky: 0,
    multDano: 1.25,
    multVel: 1.25,
    corLuva: "#22c55e"
  },

  // Loja de Luvas
  CATALOGO_LUVAS: [
    { id: "padrao", nome: "Luvas de Treino", preco: 0, cor: "#0284c7", desc: "Luvas padrão do ginásio." },
    { id: "carmesim", nome: "Punho Carmesim", preco: 300, cor: "#ef4444", desc: "Acabamento vermelho intenso." },
    { id: "cyber_neon", nome: "Cyber Edgerunner", preco: 750, cor: "#22c55e", desc: "Inspiradas em Night City." },
    { id: "ouro_real", nome: "Campeão Dourado", preco: 1500, cor: "#facc15", desc: "Brilho dourado de campeão." }
  ],

  // Loja de Mapas de Arena
  CATALOGO_MAPAS: [
    { id: "padrao", nome: "Ringue Clássico", preco: 0, tipo: "padrao", desc: "Usa a cor da arena escolhida no lobby." },
    { id: "night_city", nome: "Night City 2077", preco: 800, tipo: "night_city", desc: "Asfalto chuvoso com néons ciano e magenta." },
    { id: "green_hill", nome: "Sonic Zone", preco: 1200, tipo: "sonic", desc: "Piso quadriculado clássico e anéis dourados." }
  ],

  // Degraus das Missões Diárias (10 -> 50 -> 150 -> 300 -> 600 -> 1000)
  DEGRAUS_MISSOES: [10, 50, 150, 300, 600, 1000]
};
