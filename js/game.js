const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");

canvas.width = CONFIG.LARGURA_ARENA;
canvas.height = CONFIG.ALTURA_ARENA;

const player = new Lutador({ nome: "Você", x: 500, y: 460, cor: "#00e5ff", isBot: false });
const bot = new Lutador({ nome: "Bot", x: 740, y: 270, cor: "#ef4444", isBot: true });

let modoJogo = "INTRO";
let arenaAtual = CONFIG.ARENAS[0];
let abaLojaAtual = "luvas";
let particulas = [];
let tremor = 0;
let jogoPausado = false;
let timerKnockdown = 0;
let lutadorCaido = null;
let iaTimerDecisao = 0;

let esquivaPerfeitaAtiva = false;
let timerEsquivaPerfeita = 0;

function executarTransicao(callbackMeio) {
  const trans = document.getElementById("transicao-tela");
  trans.classList.add("ativa");
  tocarSom("dash");

  setTimeout(() => {
    if (callbackMeio) callbackMeio();
    setTimeout(() => {
      trans.classList.remove("ativa");
    }, 180);
  }, 320);
}

setTimeout(() => {
  const intro = document.getElementById("intro-screen");
  if (intro) {
    intro.style.opacity = "0";
    setTimeout(() => {
      intro.classList.add("escondido");
      executarTransicao(() => {
        modoJogo = "LOBBY";
        aplicarDadosSalvosNoPlayer();
      });
    }, 700);
  } else {
    modoJogo = "LOBBY";
    aplicarDadosSalvosNoPlayer();
  }
}, 2000);

function aplicarDadosSalvosNoPlayer() {
  const estiloAtual = SAVE.slotsEstilos[SAVE.slotEquipado] || CONFIG.ESTILOS_ROLETA[0];
  player.estilo = estiloAtual;

  const luvaObj = CONFIG.CATALOGO_LUVAS.find(l => l.id === SAVE.luvaEquipada) || CONFIG.CATALOGO_LUVAS[0];
  player.corLuvaCosmetica = luvaObj.cor;

  document.getElementById("nome-estilo-atual").textContent = estiloAtual.nome;
  document.getElementById("hud-estilo-luta").textContent = estiloAtual.nome;
  document.getElementById("hud-dinheiro").textContent = SAVE.dinheiro;
  document.getElementById("hud-spins-normais").textContent = SAVE.spinsNormais;
  document.getElementById("hud-spins-lucky").textContent = SAVE.spinsLucky;

  const isDavid = estiloAtual.nome === "DAVID MARTINEZ";
  document.getElementById("sande-hud").classList.toggle("escondido", !isDavid);
  document.getElementById("mob-sande").classList.toggle("escondido", !isDavid);
}

const slotLuva = document.getElementById("slot-luva");
function alternarLuvas() {
  player.luvasEquipadas = !player.luvasEquipadas;
  slotLuva.classList.toggle("equipada", player.luvasEquipadas);
  if (!player.luvasEquipadas && player.estado === "DEFENDENDO") {
    player.estado = "LIVRE";
  }
  tocarSom("defesa");
}
slotLuva.addEventListener("click", alternarLuvas);

document.querySelectorAll(".btn-fechar-modal").forEach(btn => {
  btn.addEventListener("click", () => {
    const idModal = btn.dataset.fechar;
    executarTransicao(() => {
      document.getElementById(idModal).classList.add("escondido");
      aplicarDadosSalvosNoPlayer();
    });
  });
});

document.getElementById("btn-abrir-estilos").addEventListener("click", () => {
  executarTransicao(() => {
    renderizarModalEstilos();
    document.getElementById("modal-estilos").classList.remove("escondido");
  });
});

function renderizarModalEstilos() {
  const atual = SAVE.slotsEstilos[SAVE.slotEquipado] || CONFIG.ESTILOS_ROLETA[0];
  document.getElementById("preview-estilo-nome").textContent = atual.nome;
  const tag = document.getElementById("preview-estilo-raridade");
  tag.textContent = `${atual.raridade} • Dano ${Math.round(atual.multDano * 100)}%`;
  tag.className = `tag-raridade ${atual.classe}`;

  document.getElementById("preview-luva-esq").style.background = atual.corLuva;
  document.getElementById("preview-luva-dir").style.background = atual.corLuva;
  document.getElementById("btn-qtd-normal").textContent = SAVE.spinsNormais;
  document.getElementById("btn-qtd-lucky").textContent = SAVE.spinsLucky;

  const grid = document.getElementById("slots-estilos-grid");
  grid.innerHTML = "";
  SAVE.slotsEstilos.forEach((st, idx) => {
    const card = document.createElement("div");
    card.className = `estilo-slot-card ${idx === SAVE.slotEquipado ? "selecionado" : ""}`;
    card.innerHTML = `
      <h4>SLOT ${idx + 1}</h4>
      <span>${st ? st.nome : "Vazio"}</span>
      <span>${st ? st.raridade : "Clique e gire"}</span>
    `;
    card.addEventListener("click", () => {
      SAVE.slotEquipado = idx;
      if (!SAVE.slotsEstilos[idx]) SAVE.slotsEstilos[idx] = CONFIG.ESTILOS_ROLETA[0];
      salvarProgresso();
      renderizarModalEstilos();
      aplicarDadosSalvosNoPlayer();
    });
    grid.appendChild(card);
  });
}

function girarRoletaEstilo(isLucky) {
  if (isLucky && SAVE.spinsLucky <= 0) return alert("Sem Lucky Spins!");
  if (!isLucky && SAVE.spinsNormais <= 0) return alert("Sem Spins Normais!");

  if (isLucky) SAVE.spinsLucky--;
  else SAVE.spinsNormais--;

  const totalPeso = CONFIG.ESTILOS_ROLETA.reduce((acc, s) => acc + (isLucky ? s.chanceLucky : s.chanceNormal), 0);
  let rand = Math.random() * totalPeso;
  let escolhido = CONFIG.ESTILOS_ROLETA[0];

  for (const st of CONFIG.ESTILOS_ROLETA) {
    const peso = isLucky ? st.chanceLucky : st.chanceNormal;
    if (rand < peso) { escolhido = st; break; }
    rand -= peso;
  }

  SAVE.slotsEstilos[SAVE.slotEquipado] = escolhido;
  salvarProgresso();
  tocarSom("sandevistan");
  renderizarModalEstilos();
  aplicarDadosSalvosNoPlayer();
}

document.getElementById("btn-spin-normal").addEventListener("click", () => girarRoletaEstilo(false));
document.getElementById("btn-spin-lucky").addEventListener("click", () => girarRoletaEstilo(true));

document.getElementById("btn-abrir-inventario").addEventListener("click", () => {
  executarTransicao(() => {
    renderizarLojaInventario();
    document.getElementById("modal-inventario").classList.remove("escondido");
  });
});

document.querySelectorAll(".aba-loja-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".aba-loja-btn").forEach(b => b.classList.remove("ativa"));
    btn.classList.add("ativa");
    abaLojaAtual = btn.dataset.aba;
    renderizarLojaInventario();
  });
});

function renderizarLojaInventario() {
  document.getElementById("loja-dinheiro").textContent = SAVE.dinheiro;
  const grid = document.getElementById("grid-itens-loja");
  grid.innerHTML = "";

  const lista = abaLojaAtual === "luvas" ? CONFIG.CATALOGO_LUVAS : CONFIG.CATALOGO_MAPAS;
  const comprados = abaLojaAtual === "luvas" ? SAVE.luvasCompradas : SAVE.mapasComprados;
  const equipado = abaLojaAtual === "luvas" ? SAVE.luvaEquipada : SAVE.mapaEquipado;

  lista.forEach(item => {
    const jaTem = comprados.includes(item.id);
    const estaEquipado = equipado === item.id;

    const card = document.createElement("div");
    card.className = "item-loja-card";
    card.innerHTML = `
      <div>
        <h4 style="color:${item.cor || '#00e5ff'}">${item.nome}</h4>
        <p>${item.desc}</p>
      </div>
      <button class="btn-item-acao ${estaEquipado ? 'equipado' : (jaTem ? 'equipar' : '')}">
        ${estaEquipado ? "EQUIPADO" : (jaTem ? "EQUIPAR" : `COMPRAR ($${item.preco})`)}
      </button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      if (estaEquipado) return;
      if (jaTem) {
        if (abaLojaAtual === "luvas") SAVE.luvaEquipada = item.id;
        else SAVE.mapaEquipado = item.id;
      } else {
        if (SAVE.dinheiro < item.preco) return alert("Dinheiro insuficiente!");
        SAVE.dinheiro -= item.preco;
        comprados.push(item.id);
        if (abaLojaAtual === "luvas") SAVE.luvaEquipada = item.id;
        else SAVE.mapaEquipado = item.id;
      }
      salvarProgresso();
      tocarSom("m1");
      renderizarLojaInventario();
      aplicarDadosSalvosNoPlayer();
    });
    grid.appendChild(card);
  });
}
document.getElementById("btn-abrir-missoes").addEventListener("click", () => {
  executarTransicao(() => {
    renderizarMissoesDiarias();
    document.getElementById("modal-missoes").classList.remove("escondido");
  });
});

function renderizarMissoesDiarias() {
  const lista = document.getElementById("lista-missoes");
  lista.innerHTML = "";

  const defs = [
    { chave: "socos", titulo: "Acertar Socos no Oponente", desc: "Bata no oponente dentro da arena." },
    { chave: "defesas", titulo: "Defender Golpes (Tecla F)", desc: "Bloqueie ataques com a guarda." },
    { chave: "esquivas", titulo: "Esquivas Perfeitas (Dash)", desc: "Desvie no frame exato do golpe." }
  ];

  defs.forEach(d => {
    const m = SAVE.missoes[d.chave];
    const meta = m.concluidaHoje ? 1000 : CONFIG.DEGRAUS_MISSOES[m.nivel];
    const premio = 150 + m.nivel * 100;

    const card = document.createElement("div");
    card.className = "missao-card";
    card.innerHTML = `
      <div class="missao-info">
        <h4>${d.titulo} (${Math.min(m.atual, meta)} / ${meta})</h4>
        <p>${m.concluidaHoje ? "Meta máxima de 1000 concluída hoje! Volte amanhã." : d.desc}</p>
      </div>
      <div class="missao-recompensa">
        ${m.concluidaHoje ? "CONCLUÍDO" : `+$${premio} & +1 Spin`}
      </div>
    `;
    lista.appendChild(card);
  });
}

document.getElementById("btn-abrir-codigo").addEventListener("click", () => {
  document.getElementById("modal-codigo").classList.remove("escondido");
  document.getElementById("msg-codigo").textContent = "";
  document.getElementById("input-codigo-secreto").value = "";
});

document.getElementById("btn-confirmar-codigo").addEventListener("click", () => {
  const code = document.getElementById("input-codigo-secreto").value.trim().toUpperCase();
  const msg = document.getElementById("msg-codigo");

  if (!code) return;

  if (code === CONFIG.SENHA_DAVID) {
    SAVE.slotsEstilos[SAVE.slotEquipado] = CONFIG.ESTILO_DAVID;
    salvarProgresso();
    aplicarDadosSalvosNoPlayer();
    msg.style.color = "#4ade80";
    msg.textContent = "ESTILO DAVID MARTINEZ EQUIPADO NO SLOT ATUAL!";
    tocarSom("sandevistan");
    return;
  }

  if (CONFIG.CODIGOS_PROMO[code]) {
    if (SAVE.codigosUsados.includes(code)) {
      msg.style.color = "#ef4444";
      msg.textContent = "Você já resgatou este código!";
      return;
    }
    const recompensa = CONFIG.CODIGOS_PROMO[code];
    SAVE.codigosUsados.push(code);
    SAVE.spinsNormais += recompensa.normal;
    SAVE.spinsLucky += recompensa.lucky;
    SAVE.dinheiro += recompensa.dinheiro;
    salvarProgresso();
    aplicarDadosSalvosNoPlayer();
    msg.style.color = "#4ade80";
    msg.textContent = `Resgatado! +${recompensa.normal} Spins, +${recompensa.lucky} Lucky e +$${recompensa.dinheiro}!`;
    tocarSom("sino");
  } else {
    msg.style.color = "#ef4444";
    msg.textContent = "Código inválido.";
  }
});

const teclas = {};
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  teclas[k] = true;

  if (modoJogo === "INTRO") return;
  if (k === "1") alternarLuvas();
  if (k === "t" && modoJogo === "ARENA") alternarCamera3D();

  if (jogoPausado) return;
  if (k === "z") player.ativarSandevistan();
  if (k === "e" && modoJogo === "ARENA") {
    tentarAtivarUltimate(player, bot, acionarKnockdown, criarParticulas, (t) => tremor = t);
  }
  if (k === "f") player.setDefesa(true);
  if (k === "j") player.iniciarAtaque("M1");
  if (k === "k") player.iniciarAtaque("M2");
  if (k === " " || e.key === "Shift") tentarDashComEsquivaPerfeita();
});

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  teclas[k] = false;
  if (k === "f") player.setDefesa(false);
});

canvas.addEventListener("mousedown", (e) => {
  if (modoJogo !== "ARENA" || jogoPausado) return;
  if (e.button === 0) player.iniciarAtaque("M1");
  if (e.button === 2) player.iniciarAtaque("M2");
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

let joyX = 0, joyY = 0;
const joyBase = document.getElementById("joystick-base");
const joyStick = document.getElementById("joystick-stick");

joyBase.addEventListener("touchmove", (e) => {
  e.preventDefault();
  const rect = joyBase.getBoundingClientRect();
  const touch = e.touches[0];
  let dx = touch.clientX - (rect.left + rect.width / 2);
  let dy = touch.clientY - (rect.top + rect.height / 2);
  const maxDist = rect.width / 2;
  const dist = Math.hypot(dx, dy);
  if (dist > maxDist) { dx = (dx / dist) * maxDist; dy = (dy / dist) * maxDist; }
  joyStick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joyX = dx / maxDist;
  joyY = dy / maxDist;
});

joyBase.addEventListener("touchend", () => {
  joyX = 0; joyY = 0;
  joyStick.style.transform = "translate(-50%, -50%)";
});

document.getElementById("mob-cam").addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (modoJogo === "ARENA") alternarCamera3D();
});
document.getElementById("mob-m1").addEventListener("touchstart", (e) => { e.preventDefault(); player.iniciarAtaque("M1"); });
document.getElementById("mob-m2").addEventListener("touchstart", (e) => { e.preventDefault(); player.iniciarAtaque("M2"); });
document.getElementById("mob-sande").addEventListener("touchstart", (e) => { e.preventDefault(); player.ativarSandevistan(); });
document.getElementById("mob-ult").addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (modoJogo === "ARENA") tentarAtivarUltimate(player, bot, acionarKnockdown, criarParticulas, (t) => tremor = t);
});
document.getElementById("mob-dash").addEventListener("touchstart", (e) => { e.preventDefault(); tentarDashComEsquivaPerfeita(); });

const btnMobDefesa = document.getElementById("mob-defesa");
btnMobDefesa.addEventListener("touchstart", (e) => { e.preventDefault(); player.setDefesa(true); });
btnMobDefesa.addEventListener("touchend", (e) => { e.preventDefault(); player.setDefesa(false); });

function obterDirecaoInput() {
  let dx = joyX, dy = joyY;
  if (teclas["w"] || teclas["arrowup"]) dy -= 1;
  if (teclas["s"] || teclas["arrowdown"]) dy += 1;
  if (teclas["a"] || teclas["arrowleft"]) dx -= 1;
  if (teclas["d"] || teclas["arrowright"]) dx += 1;
  const mag = Math.hypot(dx, dy);
  if (mag > 1) { dx /= mag; dy /= mag; }

  // Na câmera 3D, W/S avança e recua na direção do oponente, A/D contorna lateralmente
  if (modoJogo === "ARENA" && camera3D.ativa && (dx !== 0 || dy !== 0)) {
    const frenteX = Math.cos(player.angulo);
    const frenteY = Math.sin(player.angulo);
    const ladoX = -frenteY;
    const ladoY = frenteX;
    const avanco = -dy;
    return {
      dx: frenteX * avanco + ladoX * dx,
      dy: frenteY * avanco + ladoY * dx
    };
  }
  return { dx, dy };
}
function tentarDashComEsquivaPerfeita() {
  const { dx, dy } = obterDirecaoInput();
  const deuDash = player.iniciarDash(dx, dy);

  if (deuDash && modoJogo === "ARENA" && !esquivaPerfeitaAtiva) {
    const dist = Math.hypot(bot.x - player.x, bot.y - player.y);
    if (bot.estado === "ATACANDO" && (bot.faseAtaque === "STARTUP" || bot.faseAtaque === "ATIVO") && dist < 115) {
      ativarEsquivaPerfeita();
    }
  }
}

function ativarEsquivaPerfeita() {
  esquivaPerfeitaAtiva = true;
  timerEsquivaPerfeita = 0.95;
  bot.estado = "STUN";
  bot.timerEstado = 0.95;
  tocarSom("esquiva_perfeita");
  registrarProgressoMissao("esquivas", 1);

  if (player.sandeCooldown > 0) {
    player.sandeCooldown = Math.max(0, player.sandeCooldown - CONFIG.SANDE_REDUCAO_ESQUIVA);
    if (player.sandeCooldown === 0 && player.sandeCargas === 0) {
      player.sandeCargas = CONFIG.SANDE_CARGAS_MAX;
    }
  }
}

function encerrarEsquivaPerfeita() {
  esquivaPerfeitaAtiva = false;
  timerEsquivaPerfeita = 0;
  if (bot.estado === "STUN") bot.estado = "LIVRE";
}

function entrarNaArena(arenaEscolhida) {
  arenaAtual = arenaEscolhida;
  executarTransicao(() => {
    modoJogo = "ARENA";
    document.getElementById("hud-lobby").classList.add("escondido");
    document.getElementById("lobby-dica").classList.add("escondido");
    document.getElementById("hud-combate").classList.remove("escondido");
    document.getElementById("nome-arena-atual").textContent = arenaAtual.nome;
    document.getElementById("nome-arena-atual").style.color = arenaAtual.cor;

    player.vidasRestantes = CONFIG.VIDAS_TOTAIS;
    player.quedasSofridas = 0;
    player.ultCarga = 0;
    player.resetarParaRound(260, 290);

    bot.vidasRestantes = CONFIG.VIDAS_TOTAIS;
    bot.quedasSofridas = 0;
    bot.resetarParaRound(740, 290);

    tocarSom("sino");
  });
}

document.getElementById("btn-voltar-lobby").addEventListener("click", () => {
  executarTransicao(() => {
    document.getElementById("overlay-status").classList.add("escondido");
    document.getElementById("hud-combate").classList.add("escondido");
    document.getElementById("hud-lobby").classList.remove("escondido");
    document.getElementById("lobby-dica").classList.remove("escondido");
    encerrarEsquivaPerfeita();
    finalizarUltimate(player);
    camera3D.ativa = false;
    player.sandeAtivo = false;
    player.x = 500;
    player.y = 475;
    jogoPausado = false;
    modoJogo = "LOBBY";
    aplicarDadosSalvosNoPlayer();
  });
});

function criarParticulas(x, y, cor, qtd = 14) {
  for (let i = 0; i < qtd; i++) {
    const ang = Math.random() * Math.PI * 2;
    const vel = 80 + Math.random() * 240;
    particulas.push({ x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, vida: 0.25 + Math.random() * 0.2, cor });
  }
}

function verificarGolpes(atacante, defensor) {
  if (atacante.jaAcertouGolpe) return;
  const hitbox = atacante.obterHitboxPunho();
  if (!hitbox || defensor.estado === "DASH") return;

  const dist = Math.hypot(hitbox.x - defensor.x, hitbox.y - defensor.y);
  if (dist <= hitbox.raio + defensor.raio) {
    atacante.jaAcertouGolpe = true;
    atacante.podeFintar = true;
    const isPesado = atacante.tipoAtaque === "M2";
    const multSande = atacante.sandeAtivo ? 1.35 : 1.0;
    const multTotal = atacante.estilo.multDano * multSande;

    if (defensor.estado === "DEFENDENDO") {
      if (!defensor.isBot) registrarProgressoMissao("defesas", 1);

      if (isPesado) {
        defensor.guarda -= CONFIG.DANO_GUARDA_M2 * multTotal;
        const danoReal = CONFIG.DANO_M2 * 0.65 * multTotal;
        defensor.vida -= danoReal;
        if (!atacante.isBot) atacante.ganharCargaUlt(danoReal * 1.1);
        if (!defensor.isBot) defensor.ganharCargaUlt(danoReal * 0.45);
        criarParticulas(hitbox.x, hitbox.y, "#ff6d00", 18);
        tremor = 0.18;
        if (defensor.guarda <= 0) { defensor.guarda = 0; defensor.estado = "STUN"; defensor.timerEstado = 1.4; }
      } else {
        defensor.guarda -= CONFIG.DANO_GUARDA_M1 * multTotal;
        defensor.vida -= CONFIG.DANO_CHIP_DEFESA;
        if (!atacante.isBot) atacante.ganharCargaUlt(4);
        criarParticulas(hitbox.x, hitbox.y, "#facc15", 8);
        if (defensor.guarda <= 0) { defensor.guarda = 0; defensor.estado = "STUN"; defensor.timerEstado = 1.2; }
      }
    } else {
      const dano = (isPesado ? CONFIG.DANO_M2 : CONFIG.DANO_M1) * multTotal;
      defensor.vida -= dano;
      defensor.flashDano = 0.1;
      defensor.x += Math.cos(atacante.angulo) * (isPesado ? 26 : 10);
      defensor.y += Math.sin(atacante.angulo) * (isPesado ? 26 : 10);

      if (!atacante.isBot) {
        atacante.ganharCargaUlt(dano * 1.25);
        registrarProgressoMissao("socos", 1);
      }
      if (!defensor.isBot) {
        defensor.ganharCargaUlt(dano * 0.45);
      }

      criarParticulas(hitbox.x, hitbox.y, isPesado ? "#ff6d00" : "#00e5ff", isPesado ? 22 : 12);
      tremor = isPesado ? 0.22 : 0.09;
    }

    if (!atacante.isBot && esquivaPerfeitaAtiva) encerrarEsquivaPerfeita();

    if (defensor.vida <= 0) {
      defensor.vida = 0;
      acionarKnockdown(defensor);
    }
  }
}

function acionarKnockdown(caido) {
  encerrarEsquivaPerfeita();
  finalizarUltimate(player);
  caido.vidasRestantes--;
  caido.quedasSofridas++;
  caido.estado = "CAIDO";
  jogoPausado = true;
  lutadorCaido = caido;
  tocarSom("sino");

  const overlay = document.getElementById("overlay-status");
  const titulo = document.getElementById("titulo-overlay");
  const sub = document.getElementById("subtitulo-overlay");
  const btnLobby = document.getElementById("btn-voltar-lobby");
  overlay.classList.remove("escondido");

  if (caido.vidasRestantes <= 0) {
    if (caido.isBot) {
      SAVE.dinheiro += 250;
      salvarProgresso();
    }
    titulo.textContent = caido.isBot ? "VITÓRIA POR NOCAUTE! (+$250)" : "NOCAUTEADO!";
    titulo.style.color = caido.isBot ? "#22c55e" : "#ff3b3b";
    sub.textContent = `${caido.nome} perdeu todas as 3 barras de vida!`;
    btnLobby.classList.remove("escondido");
    timerKnockdown = 0;
  } else {
    timerKnockdown = CONFIG.TEMPO_KNOCKDOWN[caido.quedasSofridas - 1];
    titulo.textContent = "KNOCKDOWN!";
    titulo.style.color = "#facc15";
    btnLobby.classList.add("escondido");
  }
}
function atualizarBot(dt) {
  if (esquivaPerfeitaAtiva || gerenciadorUlt.ativa) return;
  const dist = Math.hypot(player.x - bot.x, player.y - bot.y);
  iaTimerDecisao -= dt;

  if (iaTimerDecisao <= 0) {
    iaTimerDecisao = 0.26 + Math.random() * 0.25;
    bot.setDefesa(false);
    if (dist > 82) {
      bot.vx = Math.cos(bot.angulo);
      bot.vy = Math.sin(bot.angulo);
    } else {
      bot.vx = 0; bot.vy = 0;
      const acao = Math.random();
      if (acao < 0.45) bot.iniciarAtaque("M1");
      else if (acao < 0.65 && player.estado === "DEFENDENDO") bot.iniciarAtaque("M2");
      else if (acao < 0.85) bot.setDefesa(true);
      else bot.iniciarDash(0, 0);
    }
  }
}

function desenharLobby() {
  const gradCeu = ctx.createLinearGradient(0, 0, 0, 160);
  gradCeu.addColorStop(0, "#020617");
  gradCeu.addColorStop(1, "#0f172a");
  ctx.fillStyle = gradCeu;
  ctx.fillRect(0, 0, canvas.width, 160);

  ctx.fillStyle = "#0b0f19";
  ctx.fillRect(0, 160, canvas.width, canvas.height - 160);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 160); ctx.lineTo(x, canvas.height); ctx.stroke();
  }

  CONFIG.ARENAS.forEach(arena => {
    ctx.beginPath();
    ctx.arc(arena.x, arena.y, arena.raio, 0, Math.PI * 2);
    ctx.fillStyle = arena.fundo;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = arena.cor;
    ctx.stroke();

    ctx.fillStyle = arena.cor;
    ctx.font = "bold 11px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(arena.nome, arena.x, arena.y + 4);
  });
}

function desenharArenaLuta() {
  if (SAVE.mapaEquipado === "night_city") {
    ctx.fillStyle = "#070514";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
    ctx.strokeStyle = "rgba(0, 229, 255, 0.18)";
    ctx.lineWidth = 2;
    for (let i = 60; i < canvas.width; i += 80) {
      ctx.beginPath(); ctx.moveTo(i, 24); ctx.lineTo(i, canvas.height - 24); ctx.stroke();
    }
  } else if (SAVE.mapaEquipado === "sonic") {
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(250, 204, 21, 0.08)";
    for (let x = 24; x < canvas.width - 24; x += 48) {
      for (let y = 24; y < canvas.height - 24; y += 48) {
        if (((x + y) / 48) % 2 === 0) ctx.fillRect(x, y, 48, 48);
      }
    }
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  } else {
    ctx.fillStyle = arenaAtual.fundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = arenaAtual.cor;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  }

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 95, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function atualizarHUD() {
  canvas.classList.toggle("filtro-esquiva-perfeita", esquivaPerfeitaAtiva);
  canvas.classList.toggle("filtro-sandevistan", player.sandeAtivo && !esquivaPerfeitaAtiva);

  if (modoJogo !== "ARENA") return;

  document.getElementById("vida-player").style.width = `${(player.vida / CONFIG.VIDA_MAX) * 100}%`;
  document.getElementById("stamina-player").style.width = `${(player.stamina / CONFIG.STAMINA_MAX) * 100}%`;
  document.getElementById("guarda-player").style.width = `${(player.guarda / CONFIG.GUARDA_MAX) * 100}%`;
  document.getElementById("vidas-player").textContent = "❤️".repeat(player.vidasRestantes) + "🖤".repeat(CONFIG.VIDAS_TOTAIS - player.vidasRestantes);

  const ultPct = Math.floor(player.ultCarga);
  document.getElementById("ult-player").style.width = `${ultPct}%`;
  const ultLabel = document.getElementById("ult-texto");
  const mobUlt = document.getElementById("mob-ult");
  if (ultPct >= 100) {
    ultLabel.textContent = "ULT PRONTA [E]!";
    ultLabel.classList.add("pronta");
    mobUlt.classList.remove("escondido");
  } else {
    ultLabel.textContent = `ULT: ${ultPct}%`;
    ultLabel.classList.remove("pronta");
    mobUlt.classList.add("escondido");
  }

  document.getElementById("vida-bot").style.width = `${(bot.vida / CONFIG.VIDA_MAX) * 100}%`;
  document.getElementById("stamina-bot").style.width = `${(bot.stamina / CONFIG.STAMINA_MAX) * 100}%`;
  document.getElementById("guarda-bot").style.width = `${(bot.guarda / CONFIG.GUARDA_MAX) * 100}%`;
  document.getElementById("vidas-bot").textContent = "❤️".repeat(bot.vidasRestantes) + "🖤".repeat(CONFIG.VIDAS_TOTAIS - bot.vidasRestantes);

  if (player.estilo.nome === "DAVID MARTINEZ") {
    document.getElementById("sande-cargas").textContent = `⚡ SANDEVISTAN: ${player.sandeCargas}/3`;
    if (player.sandeAtivo) {
      document.getElementById("sande-cooldown").textContent = `ATIVO (${player.sandeTimer.toFixed(1)}s)`;
    } else if (player.sandeCooldown > 0) {
      const min = Math.floor(player.sandeCooldown / 60);
      const seg = Math.ceil(player.sandeCooldown % 60);
      document.getElementById("sande-cooldown").textContent = `RECARGA: ${min}:${String(seg).padStart(2, "0")}`;
    } else {
      document.getElementById("sande-cooldown").textContent = "PRONTO [Z]";
    }
  }
}

let ultimoTempo = performance.now();
const INTERVALO_MIN_FRAME = 1000 / CONFIG.FPS_MAX;
let framesContados = 0;
let timerFps = 0;

function loop(agora) {
  requestAnimationFrame(loop);

  const deltaMs = agora - ultimoTempo;
  if (deltaMs < INTERVALO_MIN_FRAME) return;

  const dt = Math.min(deltaMs / 1000, 1 / CONFIG.FPS_MIN);
  ultimoTempo = agora - (deltaMs % INTERVALO_MIN_FRAME);

  framesContados++;
  timerFps += deltaMs;
  if (timerFps >= 500) {
    const fpsAtual = Math.min(120, Math.round((framesContados * 1000) / timerFps));
    document.getElementById("fps-counter").textContent = `${fpsAtual} FPS`;
    framesContados = 0;
    timerFps = 0;
  }

  if (modoJogo === "INTRO") return;

  if (jogoPausado) {
    if (timerKnockdown > 0 && lutadorCaido) {
      timerKnockdown -= dt;
      document.getElementById("subtitulo-overlay").textContent =
        `${lutadorCaido.nome} levantando em ${Math.max(0, timerKnockdown).toFixed(1)}s...`;
      if (timerKnockdown <= 0) {
        document.getElementById("overlay-status").classList.add("escondido");
        player.resetarParaRound(260, 290);
        bot.resetarParaRound(740, 290);
        jogoPausado = false;
        lutadorCaido = null;
        tocarSom("sino");
      }
    }
    atualizarHUD();
    return;
  }

  const { dx, dy } = obterDirecaoInput();
  player.vx = dx;
  player.vy = dy;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (modoJogo === "LOBBY") {
    player.atualizar(dt, null, canvas.width, canvas.height, true);
    desenharLobby();
    player.desenhar(ctx);

    const dica = document.getElementById("lobby-dica");
    let sobreArena = null;
    CONFIG.ARENAS.forEach(arena => {
      if (Math.hypot(player.x - arena.x, player.y - arena.y) < arena.raio) sobreArena = arena;
    });

    if (sobreArena) {
      if (player.luvasEquipadas) {
        entrarNaArena(sobreArena);
      } else {
        dica.textContent = "Aperte [1] ou clique na LUVA embaixo para equipar e entrar na arena!";
        dica.style.color = "#facc15";
      }
    } else {
      dica.textContent = "Equipe as luvas [1] e caminhe até uma das 5 arenas para lutar!";
      dica.style.color = "#cbd5e1";
    }
  } else if (modoJogo === "ARENA") {
    if (esquivaPerfeitaAtiva) {
      timerEsquivaPerfeita -= dt;
      if (timerEsquivaPerfeita <= 0) encerrarEsquivaPerfeita();
    }

    if (gerenciadorUlt.ativa) {
      atualizarUltimate(dt, player, bot, acionarKnockdown, criarParticulas, (t) => tremor = t);
    } else {
      atualizarBot(dt);
      player.atualizar(dt, bot, canvas.width, canvas.height, false, 1.0);
      bot.atualizar(dt, player, canvas.width, canvas.height, false, esquivaPerfeitaAtiva ? 0.15 : 1.0);
      verificarGolpes(player, bot);
      verificarGolpes(bot, player);
    }

    if (tremor > 0) tremor -= dt;
    particulas.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt; });
    particulas = particulas.filter(p => p.vida > 0);

    ctx.save();
    if (tremor > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);

    if (camera3D.ativa) {
      desenharCena3D(ctx, player, bot, arenaAtual, SAVE.mapaEquipado, particulas);
    } else {
      desenharArenaLuta();
      bot.desenhar(ctx);
      player.desenhar(ctx);
      particulas.forEach(p => { ctx.fillStyle = p.cor; ctx.fillRect(p.x, p.y, 5, 5); });
    }

    ctx.restore();
  }

  atualizarHUD();
}

requestAnimationFrame(loop);
  atualizarHUD();
}

requestAnimationFrame(loop);
