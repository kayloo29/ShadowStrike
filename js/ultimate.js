const gerenciadorUlt = {
  ativa: false,
  tipo: null, // "DAVID" ou "PADRAO"
  timer: 0,
  timerSocoLeve: 0,
  anguloOrbita: 0,
  socoPesadoAplicado: false
};

function tentarAtivarUltimate(player, bot, callbackKnockdown, callbackParticulas, callbackTremor) {
  if (gerenciadorUlt.ativa) return false;
  if (!player.luvasEquipadas || player.estado !== "LIVRE") return false;
  if (player.ultCarga < 100) return false;

  const dist = Math.hypot(bot.x - player.x, bot.y - player.y);
  if (dist > 135) return false; // Precisa acertar o alcance da ult [E]

  // Zera a porcentagem da ult imediatamente ao ativar
  player.ultCarga = 0;
  gerenciadorUlt.ativa = true;
  gerenciadorUlt.socoPesadoAplicado = false;

  const isDavid = player.estilo.nome === "DAVID MARTINEZ";
  gerenciadorUlt.tipo = isDavid ? "DAVID" : "PADRAO";
  gerenciadorUlt.timer = isDavid ? 3.2 : 0.75; // David dura ~3s de rajada + golpe final
  gerenciadorUlt.timerSocoLeve = 0;
  gerenciadorUlt.anguloOrbita = Math.atan2(player.y - bot.y, player.x - bot.x);

  player.estado = "ULT_EXEC";
  bot.estado = "STUN";
  bot.timerEstado = gerenciadorUlt.timer + 0.3;

  // Ativa Sandevistan automaticamente na ult do David Martinez
  if (isDavid) {
    player.sandeAtivo = true;
    player.sandeTimer = 3.5;
    tocarSom("sandevistan");
  } else {
    tocarSom("ult");
  }

  // Exibir Cutscene Rápida
  const cutsceneEl = document.getElementById("cutscene-ult");
  const cutsceneNome = document.getElementById("cutscene-nome");
  cutsceneEl.classList.toggle("david", isDavid);
  cutsceneNome.textContent = isDavid ? "SANDEVISTAN OVERDRIVE!" : `${player.estilo.nome} SMASH!`;
  cutsceneEl.classList.remove("escondido");

  setTimeout(() => {
    cutsceneEl.classList.add("escondido");
  }, 650);

  return true;
}

function atualizarUltimate(dt, player, bot, callbackKnockdown, callbackParticulas, callbackTremor) {
  if (!gerenciadorUlt.ativa) return;

  gerenciadorUlt.timer -= dt;

  if (gerenciadorUlt.tipo === "DAVID") {
    // Fase 1 (primeiros 2.6 segundos): Arrodeia o oponente dando vários socos leves
    if (gerenciadorUlt.timer > 0.6) {
      gerenciadorUlt.anguloOrbita += 7.5 * dt;
      const raioOrbita = 58;
      player.x = bot.x + Math.cos(gerenciadorUlt.anguloOrbita) * raioOrbita;
      player.y = bot.y + Math.sin(gerenciadorUlt.anguloOrbita) * raioOrbita;

      gerenciadorUlt.timerSocoLeve -= dt;
      if (gerenciadorUlt.timerSocoLeve <= 0) {
        gerenciadorUlt.timerSocoLeve = 0.16;
        player.comboM1 = (player.comboM1 + 1) % 2;
        bot.vida = Math.max(1, bot.vida - 2.2);
        bot.flashDano = 0.06;
        tocarSom("m1");
        callbackParticulas(bot.x, bot.y, "#22c55e", 6);
        callbackTremor(0.06);
      }
    } 
    // Fase 2 (últimos 0.6 segundos): Vai para trás do oponente e dá um soco pesado final
    else if (!gerenciadorUlt.socoPesadoAplicado) {
      gerenciadorUlt.socoPesadoAplicado = true;
      const atrasX = bot.x - Math.cos(bot.angulo) * 56;
      const atrasY = bot.y - Math.sin(bot.angulo) * 56;
      player.x = atrasX;
      player.y = atrasY;

      bot.vida = Math.max(0, bot.vida - 26);
      bot.flashDano = 0.18;
      bot.x += Math.cos(bot.angulo) * 45;
      tocarSom("m2");
      callbackParticulas(bot.x, bot.y, "#ff6d00", 28);
      callbackTremor(0.28);

      if (bot.vida <= 0) {
        finalizarUltimate(player);
        callbackKnockdown(bot);
        return;
      }
    }
  } else {
    // Ultimate dos outros estilos: Socão muito forte que joga para trás e o jogador recua
    if (gerenciadorUlt.timer <= 0.35 && !gerenciadorUlt.socoPesadoAplicado) {
      gerenciadorUlt.socoPesadoAplicado = true;
      bot.vida = Math.max(0, bot.vida - 34);
      bot.flashDano = 0.2;

      const dirX = Math.cos(player.angulo);
      const dirY = Math.sin(player.angulo);
      bot.x += dirX * 95;
      bot.y += dirY * 95;
      player.x -= dirX * 55;
      player.y -= dirY * 55;

      tocarSom("m2");
      callbackParticulas(bot.x, bot.y, "#00e5ff", 30);
      callbackTremor(0.32);

      if (bot.vida <= 0) {
        finalizarUltimate(player);
        callbackKnockdown(bot);
        return;
      }
    }
  }

  if (gerenciadorUlt.timer <= 0) {
    finalizarUltimate(player);
  }
}

function finalizarUltimate(player) {
  gerenciadorUlt.ativa = false;
  player.estado = "LIVRE";
}
