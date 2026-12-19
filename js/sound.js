const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function tocarSom(tipo) {
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const agora = audioCtx.currentTime;

  if (tipo === "m1") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(240, agora);
    osc.frequency.exponentialRampToValueAtTime(75, agora + 0.09);
    gain.gain.setValueAtTime(0.25, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.09);
    osc.start(agora); osc.stop(agora + 0.09);
  } else if (tipo === "m2") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, agora);
    osc.frequency.exponentialRampToValueAtTime(35, agora + 0.22);
    gain.gain.setValueAtTime(0.4, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.22);
    osc.start(agora); osc.stop(agora + 0.22);
  } else if (tipo === "defesa") {
    osc.type = "square";
    osc.frequency.setValueAtTime(310, agora);
    osc.frequency.exponentialRampToValueAtTime(170, agora + 0.07);
    gain.gain.setValueAtTime(0.15, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.07);
    osc.start(agora); osc.stop(agora + 0.07);
  } else if (tipo === "dash") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, agora);
    osc.frequency.exponentialRampToValueAtTime(120, agora + 0.12);
    gain.gain.setValueAtTime(0.16, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.12);
    osc.start(agora); osc.stop(agora + 0.12);
  } else if (tipo === "esquiva_perfeita") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, agora);
    osc.frequency.exponentialRampToValueAtTime(320, agora + 0.35);
    gain.gain.setValueAtTime(0.35, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.35);
    osc.start(agora); osc.stop(agora + 0.35);
  } else if (tipo === "sandevistan") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(180, agora);
    osc.frequency.exponentialRampToValueAtTime(920, agora + 0.45);
    gain.gain.setValueAtTime(0.3, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.45);
    osc.start(agora); osc.stop(agora + 0.45);
  } else if (tipo === "ult") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, agora);
    osc.frequency.exponentialRampToValueAtTime(680, agora + 0.55);
    gain.gain.setValueAtTime(0.45, agora);
    gain.gain.exponentialRampToValueAtTime(0.01, agora + 0.55);
    osc.start(agora); osc.stop(agora + 0.55);
  } else if (tipo === "sino") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, agora);
    osc.frequency.exponentialRampToValueAtTime(640, agora + 0.6);
    gain.gain.setValueAtTime(0.35, agora);
    gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.6);
    osc.start(agora); osc.stop(agora + 0.6);
  }
}
