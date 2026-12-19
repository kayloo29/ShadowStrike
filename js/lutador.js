class Lutador {
  constructor({ nome, x, y, cor, isBot = false }) {
    this.nome = nome;
    this.x = x;
    this.y = y;
    this.raio = 25;
    this.cor = cor;
    this.isBot = isBot;

    this.luvasEquipadas = isBot;
    this.estilo = CONFIG.ESTILOS_ROLETA[0];
    this.corLuvaCosmetica = null;

    this.vidasRestantes = CONFIG.VIDAS_TOTAIS;
    this.quedasSofridas = 0;
    this.vida = CONFIG.VIDA_MAX;
    this.stamina = CONFIG.STAMINA_MAX;
    this.guarda = CONFIG.GUARDA_MAX;
    this.ultCarga = 0;

    this.angulo = isBot ? Math.PI : 0;
    this.estado = "LIVRE";
    this.tipoAtaque = null;
    this.faseAtaque = null;
    this.timerEstado = 0;
    this.cooldownDash = 0;
    this.jaAcertouGolpe = false;

    this.sandeAtivo = false;
    this.sandeTimer = 0;
    this.sandeCargas = CONFIG.SANDE_CARGAS_MAX;
    this.sandeCooldown = 0;
    this.aurasColoridas = [];
    this.hueAura = 0;

    this.vx = 0;
    this.vy = 0;
    this.dashDirX = 0;
    this.dashDirY = 0;
    this.flashDano = 0;
    this.comboM1 = 0;
    this.podeFintar = true;
  }

  resetarParaRound(x, y) {
    this.x = x;
    this.y = y;
    this.vida = CONFIG.VIDA_MAX;
    this.stamina = CONFIG.STAMINA_MAX;
    this.guarda = CONFIG.GUARDA_MAX;
    this.estado = "LIVRE";
    this.tipoAtaque = null;
    this.timerEstado = 0;
    this.sandeAtivo = false;
    this.sandeTimer = 0;
    this.podeFintar = true;
  }

  ganharCargaUlt(valor) {
    if (this.estado === "ULT_EXEC") return;
    this.ultCarga = Math.min(100, this.ultCarga + valor);
  }

  ativarSandevistan() {
    if (this.estilo.nome !== "DAVID MARTINEZ") return false;
    if (this.sandeAtivo || this.sandeCargas <= 0 || this.sandeCooldown > 0) return false;

    this.sandeAtivo = true;
    this.sandeTimer = CONFIG.SANDE_DURACAO;
    this.sandeCargas--;
    if (this.sandeCargas === 0) {
      this.sandeCooldown = CONFIG.SANDE_COOLDOWN_TOTAL;
    }
    tocarSom("sandevistan");
    return true;
  }

  iniciarAtaque(tipo) {
    if (!this.luvasEquipadas) return false;

    if (tipo === "M2" && this.estado === "ATACANDO" && this.tipoAtaque === "M1" && this.podeFintar) {
      if (this.stamina < CONFIG.CUSTO_M2) return false;
      this.stamina -= CONFIG.CUSTO_M2;
      this.podeFintar = false;
      this.tipoAtaque = "M2";
      this.faseAtaque = "STARTUP";
      this.jaAcertouGolpe = false;
      const fatorVel = this.sandeAtivo ? 0.55 : 1.0;
      this.timerEstado = CONFIG.STARTUP_M2 * 0.85 * fatorVel;
      tocarSom("dash");
      setTimeout(() => tocarSom("m2"), 120);
      return true;
    }

    if (this.estado !== "LIVRE") return false;
    const custo = tipo === "M1" ? CONFIG.CUSTO_M1 : CONFIG.CUSTO_M2;
    if (this.stamina < custo) return false;

    this.stamina -= custo;
    this.estado = "ATACANDO";
    this.tipoAtaque = tipo;
    this.faseAtaque = "STARTUP";
    this.jaAcertouGolpe = false;

    const fatorVel = this.sandeAtivo ? 0.55 : 1.0;
    this.timerEstado = (tipo === "M1" ? CONFIG.STARTUP_M1 : CONFIG.STARTUP_M2) * fatorVel;

    if (tipo === "M1") this.comboM1 = (this.comboM1 + 1) % 2;
    tocarSom(tipo === "M1" ? "m1" : "m2");
    return true;
  }

  iniciarDash(dirX, dirY) {
    if (!this.luvasEquipadas) return false;
    if (this.cooldownDash > 0 && !this.sandeAtivo) return false;
    if (this.estado !== "LIVRE" && this.estado !== "DEFENDENDO") return false;
    if (this.stamina < CONFIG.CUSTO_DASH) return false;

    this.stamina -= CONFIG.CUSTO_DASH;
    this.estado = "DASH";
    this.timerEstado = CONFIG.DURACAO_DASH;
    this.cooldownDash = this.sandeAtivo ? 0.18 : CONFIG.COOLDOWN_DASH;

    if (dirX === 0 && dirY === 0) {
      this.dashDirX = -Math.cos(this.angulo);
      this.dashDirY = -Math.sin(this.angulo);
    } else {
      const mag = Math.hypot(dirX, dirY);
      this.dashDirX = dirX / mag;
      this.dashDirY = dirY / mag;
    }
    tocarSom("dash");
    return true;
  }

  setDefesa(ativo) {
    if (!this.luvasEquipadas) return;
    if (ativo && this.estado === "LIVRE" && this.guarda > 5) {
      this.estado = "DEFENDENDO";
    } else if (!ativo && this.estado === "DEFENDENDO") {
      this.estado = "LIVRE";
    }
  }

  atualizar(dt, oponente, arenaW, arenaH, modoLobby = false, slowMotionAlvo = 1.0) {
    const dtEfetivo = dt * slowMotionAlvo;

    if (this.cooldownDash > 0) this.cooldownDash -= dtEfetivo;
    if (this.flashDano > 0) this.flashDano -= dtEfetivo;

    if (this.sandeAtivo) {
      this.sandeTimer -= dt;
      this.hueAura = (this.hueAura + 420 * dt) % 360;
      if (Math.hypot(this.vx, this.vy) > 0.1 || this.estado === "DASH" || this.estado === "ATACANDO" || this.estado === "ULT_EXEC") {
        this.aurasColoridas.push({ x: this.x, y: this.y, hue: this.hueAura, alpha: 0.6 });
      }
      if (this.sandeTimer <= 0) {
        this.sandeAtivo = false;
      }
    } else if (this.sandeCooldown > 0) {
      this.sandeCooldown = Math.max(0, this.sandeCooldown - dt);
      if (this.sandeCooldown === 0 && this.sandeCargas === 0) {
        this.sandeCargas = CONFIG.SANDE_CARGAS_MAX;
      }
    }

    this.aurasColoridas.forEach(a => a.alpha -= 2.8 * dt);
    this.aurasColoridas = this.aurasColoridas.filter(a => a.alpha > 0);

    if (!modoLobby && oponente && this.estado !== "CAIDO") {
      this.angulo = Math.atan2(oponente.y - this.y, oponente.x - this.x);
    } else if (modoLobby && (this.vx !== 0 || this.vy !== 0)) {
      this.angulo = Math.atan2(this.vy, this.vx);
    }

    if (this.estado === "LIVRE") {
      this.stamina = Math.min(CONFIG.STAMINA_MAX, this.stamina + CONFIG.REGEN_STAMINA_SEG * dtEfetivo);
      this.guarda = Math.min(CONFIG.GUARDA_MAX, this.guarda + CONFIG.REGEN_GUARDA_SEG * dtEfetivo);
    }

    const multSande = this.sandeAtivo ? 1.75 : 1.0;

    if (this.estado === "LIVRE" || this.estado === "DEFENDENDO") {
      const multVel = (this.estado === "DEFENDENDO" ? 0.5 : 1.0) * this.estilo.multVel * multSande;
      this.x += this.vx * CONFIG.VELOCIDADE_BASE * multVel * dtEfetivo;
      this.y += this.vy * CONFIG.VELOCIDADE_BASE * multVel * dtEfetivo;
    } else if (this.estado === "DASH") {
      this.x += this.dashDirX * CONFIG.VELOCIDADE_DASH * multSande * dtEfetivo;
      this.y += this.dashDirY * CONFIG.VELOCIDADE_DASH * multSande * dtEfetivo;
      this.timerEstado -= dtEfetivo;
      if (this.timerEstado <= 0) this.estado = "LIVRE";
    } else if (this.estado === "ATACANDO") {
      if (this.faseAtaque === "ATIVO") {
        const impulso = (this.tipoAtaque === "M2" ? 190 : 110) * multSande;
        this.x += Math.cos(this.angulo) * impulso * dtEfetivo;
        this.y += Math.sin(this.angulo) * impulso * dtEfetivo;
      }
      this.timerEstado -= dtEfetivo;
      if (this.timerEstado <= 0) {
        if (this.faseAtaque === "STARTUP") {
          this.faseAtaque = "ATIVO";
          this.timerEstado = (this.tipoAtaque === "M1" ? CONFIG.ATIVO_M1 : CONFIG.ATIVO_M2) / multSande;
        } else if (this.faseAtaque === "ATIVO") {
          this.faseAtaque = "RECOVERY";
          this.timerEstado = (this.tipoAtaque === "M1" ? CONFIG.RECOVERY_M1 : CONFIG.RECOVERY_M2) / multSande;
        } else {
          this.estado = "LIVRE";
          this.tipoAtaque = null;
          this.faseAtaque = null;
        }
      }
    } else if (this.estado === "STUN") {
      this.timerEstado -= dtEfetivo;
      if (this.timerEstado <= 0) this.estado = "LIVRE";
    }

    const margem = this.raio + 20;
    const topoMin = modoLobby ? 140 : margem;
    this.x = Math.max(margem, Math.min(arenaW - margem, this.x));
    this.y = Math.max(topoMin, Math.min(arenaH - margem, this.y));

    if (!modoLobby && oponente && this.estado !== "ULT_EXEC") {
      const dist = Math.hypot(oponente.x - this.x, oponente.y - this.y);
      const minDist = this.raio + oponente.raio;
      if (dist < minDist && dist > 0) {
        const sobreposicao = (minDist - dist) / 2;
        this.x += ((this.x - oponente.x) / dist) * sobreposicao;
        this.y += ((this.y - oponente.y) / dist) * sobreposicao;
      }
    }
  }

  obterHitboxPunho() {
    if (this.estado !== "ATACANDO" || this.faseAtaque !== "ATIVO") return null;
    const alcance = this.tipoAtaque === "M2" ? 56 : 48;
    const raioPunho = this.tipoAtaque === "M2" ? 20 : 15;
    return {
      x: this.x + Math.cos(this.angulo) * alcance,
      y: this.y + Math.sin(this.angulo) * alcance,
      raio: raioPunho
    };
  }

  desenhar(ctx) {
    this.aurasColoridas.forEach(a => {
      ctx.beginPath();
      ctx.arc(a.x, a.y, this.raio + 4, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${a.hue}, 100%, 55%, ${a.alpha})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    });

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angulo);

    if (this.estado === "STUN") {
      ctx.beginPath();
      ctx.arc(0, 0, this.raio + 10, 0, Math.PI * 2);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(0, 0, this.raio, 0, Math.PI * 2);
    ctx.fillStyle = this.flashDano > 0 ? "#ffffff" : this.cor;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0f172a";
    ctx.stroke();

    if (this.luvasEquipadas) {
      let luvaEsqX = 18, luvaEsqY = -18;
      let luvaDirX = 18, luvaDirY = 18;
      let corLuva = this.corLuvaCosmetica || this.estilo.corLuva;

      if (this.estado === "DEFENDENDO") {
        luvaEsqX = 24; luvaEsqY = -9;
        luvaDirX = 24; luvaDirY = 9;
        corLuva = "#facc15";
      } else if (this.estado === "ATACANDO") {
        if (this.tipoAtaque === "M1") {
          const avanco = this.faseAtaque === "ATIVO" ? 46 : 12;
          if (this.comboM1 === 0) { luvaEsqX = avanco; luvaEsqY = -6; }
          else { luvaDirX = avanco; luvaDirY = 6; }
        } else if (this.tipoAtaque === "M2") {
          const avanco = this.faseAtaque === "STARTUP" ? -10 : (this.faseAtaque === "ATIVO" ? 54 : 25);
          luvaDirX = avanco; luvaDirY = 4;
          corLuva = "#ff6d00";
        }
      }

      ctx.fillStyle = corLuva;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.arc(luvaEsqX, luvaEsqY, 11, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.arc(luvaDirX, luvaDirY, this.tipoAtaque === "M2" ? 14 : 11, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }
}
