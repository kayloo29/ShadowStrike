const CHAVE_SAVE_SS = "shadowstrike_save_v1";

function obterDataHojeStr() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${hoje.getMonth() + 1}-${hoje.getDate()}`;
}

function criarSavePadrao() {
  return {
    dataDiaria: obterDataHojeStr(),
    dinheiro: 200,
    spinsNormais: 2,
    spinsLucky: 0,
    codigosUsados: [],
    slotsEstilos: [
      CONFIG.ESTILOS_ROLETA[0],
      null,
      null
    ],
    slotEquipado: 0,
    luvasCompradas: ["padrao"],
    luvaEquipada: "padrao",
    mapasComprados: ["padrao"],
    mapaEquipado: "padrao",
    missoes: {
      socos: { atual: 0, nivel: 0, concluidaHoje: false },
      defesas: { atual: 0, nivel: 0, concluidaHoje: false },
      esquivas: { atual: 0, nivel: 0, concluidaHoje: false }
    }
  };
}

let SAVE = carregarSave();

function carregarSave() {
  const raw = localStorage.getItem(CHAVE_SAVE_SS);
  let dados = raw ? JSON.parse(raw) : criarSavePadrao();

  // Reseta as missões diárias se virou o dia (10 -> 50 -> ... -> 1000)
  const hoje = obterDataHojeStr();
  if (dados.dataDiaria !== hoje) {
    dados.dataDiaria = hoje;
    dados.missoes = {
      socos: { atual: 0, nivel: 0, concluidaHoje: false },
      defesas: { atual: 0, nivel: 0, concluidaHoje: false },
      esquivas: { atual: 0, nivel: 0, concluidaHoje: false }
    };
    salvarProgresso(dados);
  }
  return dados;
}

function salvarProgresso(dados = SAVE) {
  localStorage.setItem(CHAVE_SAVE_SS, JSON.stringify(dados));
}

function registrarProgressoMissao(tipo, qtd = 1) {
  const m = SAVE.missoes[tipo];
  if (!m || m.concluidaHoje) return;

  m.atual += qtd;
  const metaAtual = CONFIG.DEGRAUS_MISSOES[m.nivel];

  if (m.atual >= metaAtual) {
    // Recompensa por subir de degrau na missão diária
    const premioDinheiro = 150 + m.nivel * 100;
    SAVE.dinheiro += premioDinheiro;
    SAVE.spinsNormais += 1;
    if (m.nivel >= 3) SAVE.spinsLucky += 1;

    m.nivel++;
    if (m.nivel >= CONFIG.DEGRAUS_MISSOES.length) {
      m.atual = 1000;
      m.concluidaHoje = true; // Para no 1000 e só volta no outro dia
    }
  }
  salvarProgresso();
}
