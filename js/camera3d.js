const camera3D = {
  ativa: false
};

function alternarCamera3D() {
  camera3D.ativa = !camera3D.ativa;
  const btnCam = document.getElementById("mob-cam");
  if (btnCam) btnCam.classList.toggle("ativa", camera3D.ativa);
  tocarSom("defesa");
}

function desenharCena3D(ctx, player, bot, arenaAtual, mapaEquipado, particulas) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const horizonteY = H * 0.36;

  // 1. Céu / Teto da Arena
  const gradTeto = ctx.createLinearGradient(0, 0, 0, horizonteY);
  if (mapaEquipado === "night_city") {
    gradTeto.addColorStop(0, "#050214");
    gradTeto.addColorStop(1, "#1e1b4b");
  } else if (mapaEquipado === "sonic") {
    gradTeto.addColorStop(0, "#0284c7");
    gradTeto.addColorStop(1, "#38bdf8");
  } else {
    gradTeto.addColorStop(0, "#020617");
    gradTeto.addColorStop(1, arenaAtual.fundo);
  }
  ctx.fillStyle = gradTeto;
  ctx.fillRect(0, 0, W, horizonteY);

  // 2. Piso do Ringue em Perspectiva 3D
  const gradPiso = ctx.createLinearGradient(0, horizonteY, 0, H);
  if (mapaEquipado === "night_city") {
    gradPiso.addColorStop(0, "#0f0728");
    gradPiso.addColorStop(1, "#1e1035");
  } else if (mapaEquipado === "sonic") {
    gradPiso.addColorStop(0, "#15803d");
    gradPiso.addColorStop(1, "#166534");
  } else {
    gradPiso.addColorStop(0, "#090d16");
    gradPiso.addColorStop(1, arenaAtual.fundo);
  }
  ctx.fillStyle = gradPiso;
  ctx.fillRect(0, horizonteY, W, H - horizonteY);

  // Linhas de profundidade no chão do ringue
  const corLinha = mapaEquipado === "night_city" ? "#ec4899" : (mapaEquipado === "sonic" ? "#facc15" : arenaAtual.cor);
  ctx.strokeStyle = corLinha;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;

  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 55, horizonteY);
    ctx.lineTo(W / 2 + i * 240, H);
    ctx.stroke();
  }
  for (let row = 1; row <= 5; row++) {
    const t = Math.pow(row / 5, 1.6);
    const yLinha = horizonteY + t * (H - horizonteY);
    ctx.beginPath();
    ctx.moveTo(0, yLinha);
    ctx.lineTo(W, yLinha);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  // Cordas do fundo do ringue
  for (let c = 1; c <= 3; c++) {
    const yCorda = horizonteY - c * 18;
    ctx.strokeStyle = corLinha;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, yCorda);
    ctx.lineTo(W - 60, yCorda);
    ctx.stroke();
  }

  // 3. Calcular posição relativa do Bot na frente da câmera (atrás do Player)
  const dx = bot.x - player.x;
  const dy = bot.y - player.y;
  const distReal = Math.max(45, Math.hypot(dx, dy));

  // Ângulo relativo entre para onde o player olha e onde o bot está
  const anguloParaBot = Math.atan2(dy, dx);
  let diffAngulo = anguloParaBot - player.angulo;
  while (diffAngulo > Math.PI) diffAngulo -= Math.PI * 2;
  while (diffAngulo < -Math.PI) diffAngulo += Math.PI * 2;

  // Escala 3D baseada na distância (quanto mais perto, maior o oponente aparece)
  const escala = Math.max(0.32, Math.min(1.65, 220 / distReal));
  const botTelaX = W / 2 + Math.sin(diffAngulo) * 420;
  const botTelaY = horizonteY + 45 + escala * 115;

  // Desenhar Oponente (Bot) em 3D
  desenharBoneco3D(ctx, bot, botTelaX, botTelaY, escala);

  // Partículas de impacto na altura do oponente
  particulas.forEach(p => {
    ctx.fillStyle = p.cor;
    ctx.fillRect(botTelaX + (p.x - bot.x) * escala, botTelaY - 40 * escala + (p.y - bot.y) * escala, 6 * escala, 6 * escala);
  });

  // 4. Desenhar o Jogador em 3ª Pessoa (Costas / Ombros + Luvas em Primeiro Plano)
  desenharPlayerCostas3D(ctx, player, W, H);
}

function desenharBoneco3D(ctx, lutador, cx, cy, escala) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(escala, escala);

  // Sombra no chão
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 58, 36, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (lutador.estado === "CAIDO") {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = lutador.cor;
    ctx.beginPath();
    ctx.roundRect(-24, -45, 48, 90, 14);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Corpo (Tronco)
  ctx.fillStyle = lutador.flashDano > 0 ? "#ffffff" : lutador.cor;
  ctx.beginPath();
  ctx.roundRect(-28, -32, 56, 85, 14);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#090d16";
  ctx.stroke();

  // Cabeça
  ctx.fillStyle = lutador.flashDano > 0 ? "#ffffff" : "#f8fafc";
  ctx.beginPath();
  ctx.arc(0, -52, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Olhos / Visor
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-12, -56, 24, 6);

  // Luvas do Oponente
  let luvaY = -18;
  let luvaEsqX = -34, luvaDirX = 34;
  let tamLuva = 15;

  if (lutador.estado === "DEFENDENDO") {
    luvaEsqX = -14; luvaDirX = 14; luvaY = -36;
  } else if (lutador.estado === "ATACANDO" && lutador.faseAtaque === "ATIVO") {
    tamLuva = lutador.tipoAtaque === "M2" ? 26 : 21;
    if (lutador.tipoAtaque === "M2") { luvaDirX = 10; luvaY = -28; }
    else if (lutador.comboM1 === 0) { luvaEsqX = -12; luvaY = -28; }
    else { luvaDirX = 12; luvaY = -28; }
  }

  ctx.fillStyle = lutador.estado === "DEFENDENDO" ? "#facc15" : (lutador.tipoAtaque === "M2" ? "#ff6d00" : "#dc2626");
  ctx.beginPath(); ctx.arc(luvaEsqX, luvaY, tamLuva, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(luvaDirX, luvaY, tamLuva, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (lutador.estado === "STUN") {
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -82, 24, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function desenharPlayerCostas3D(ctx, player, W, H) {
  const baseX = W / 2;
  const baseY = H - 20;

  ctx.save();
  // Silhueta translúcida dos ombros/costas (para não tampar o inimigo)
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = player.cor;
  ctx.beginPath();
  ctx.roundRect(baseX - 75, baseY - 95, 150, 110, 36);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#090d16";
  ctx.stroke();

  // Cabeça vista de trás
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.arc(baseX, baseY - 122, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Luvas em 3ª pessoa na frente
  if (player.luvasEquipadas) {
    let esqX = baseX - 95, esqY = baseY - 110;
    let dirX = baseX + 95, dirY = baseY - 110;
    let corLuva = player.corLuvaCosmetica || player.estilo.corLuva;
    let raioEsq = 24, raioDir = 24;

    if (player.estado === "DEFENDENDO") {
      esqX = baseX - 36; esqY = baseY - 140;
      dirX = baseX + 36; dirY = baseY - 140;
      corLuva = "#facc15";
    } else if (player.estado === "ATACANDO") {
      if (player.tipoAtaque === "M1") {
        if (player.comboM1 === 0) {
          esqX = baseX - 25; esqY = baseY - 195; raioEsq = 18;
        } else {
          dirX = baseX + 25; dirY = baseY - 195; raioDir = 18;
        }
      } else if (player.tipoAtaque === "M2") {
        corLuva = "#ff6d00";
        if (player.faseAtaque === "STARTUP") {
          dirX = baseX + 125; dirY = baseY - 85; raioDir = 28;
        } else {
          dirX = baseX + 15; dirY = baseY - 210; raioDir = 20;
        }
      }
    }

    ctx.fillStyle = corLuva;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;

    ctx.beginPath(); ctx.arc(esqX, esqY, raioEsq, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(dirX, dirY, raioDir, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}
