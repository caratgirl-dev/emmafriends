// ------------------------------------------------------------
//  Sons du site, entièrement synthétisés (WebAudio) :
//  aucune musique ni aucun fichier audio externe.
//  - Boîte à musique : « Auld Lang Syne » (air traditionnel, domaine public)
//  - Bruitages : clavier, ronron, miaou, papier, notifications…
// ------------------------------------------------------------

const NOTE = (n) => 440 * 2 ** ((n - 69) / 12);
// notes MIDI utiles
const N = { G2: 43, F2: 41, A2: 45, C3: 48, E3: 52, G3: 55, A4: 69, G4: 67, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, C6: 84, E6: 88, G6: 91 };

// Mélodie [note, durée en temps] — pickup + 8 mesures
const MELODIE = [
  ["G4", 1],
  ["C5", 1.5], ["C5", 0.5], ["C5", 1], ["E5", 1],
  ["D5", 1.5], ["C5", 0.5], ["D5", 1], ["E5", 0.5], ["D5", 0.5],
  ["C5", 1.5], ["C5", 0.5], ["E5", 1], ["G5", 1],
  ["A5", 3], ["A5", 1],
  ["G5", 1.5], ["E5", 0.5], ["E5", 1], ["C5", 1],
  ["D5", 1.5], ["C5", 0.5], ["D5", 1], ["E5", 0.5], ["D5", 0.5],
  ["C5", 1.5], ["A4", 0.5], ["A4", 1], ["G4", 1],
  ["C5", 3], [null, 3],
];
const BASSES = [["C3", "G3"], ["G2", "G3"], ["C3", "E3"], ["F2", "A2"], ["C3", "G3"], ["G2", "G3"], ["F2", "C3"], ["C3", "G3"]];
const TEMPO = 0.78; // secondes par temps

let ctx = null, maitre = null, gMusique = null, gEffets = null, bruitBuf = null;
let actif = false, minuteur = null, prochain = 0;

const pref = {
  get() { try { return localStorage.getItem("son"); } catch { return null; } },
  set(v) { try { localStorage.setItem("son", v); } catch {} },
};

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(ctx.destination);

  // petite réverbération (bruit qui décroît) pour un son « boîte à musique dans une chambre »
  const rev = ctx.createConvolver();
  const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
  rev.buffer = ir;
  const humide = ctx.createGain(); humide.gain.value = 0.32;
  rev.connect(humide).connect(maitre);

  gMusique = ctx.createGain(); gMusique.gain.value = 0.55;
  gMusique.connect(maitre); gMusique.connect(rev);
  gEffets = ctx.createGain(); gEffets.gain.value = 0.8;
  gEffets.connect(maitre); gEffets.connect(rev);

  bruitBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = bruitBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// ---------- briques de base ----------
function clochette(freq, t, { dur = 1.6, vol = 0.18, sortie = gEffets } = {}) {
  [[1, 1], [2.005, 0.35], [3.01, 0.12], [4.2, 0.05]].forEach(([m, a]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = freq * m;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * a, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.5);
    o.connect(g).connect(sortie);
    o.start(t); o.stop(t + dur + 0.1);
  });
}
function bruit(t, { dur = 0.2, vol = 0.2, type = "bandpass", f = 2000, q = 1, f2 = null, attaque = 0.005 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = bruitBuf;
  const filtre = ctx.createBiquadFilter(); filtre.type = type; filtre.frequency.setValueAtTime(f, t); filtre.Q.value = q;
  if (f2) filtre.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(filtre).connect(g).connect(gEffets);
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
  return g;
}
function ton(freq, t, { dur = 0.15, vol = 0.12, type = "sine", f2 = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(gEffets); o.start(t); o.stop(t + dur + 0.05);
}

// ---------- musique ----------
function planifierBoucle(t0) {
  let t = t0;
  MELODIE.forEach(([n, d]) => { if (n) clochette(NOTE(N[n]), t, { dur: 2.2, vol: 0.16, sortie: gMusique }); t += d * TEMPO; });
  BASSES.forEach((b, mesure) => {
    const debut = t0 + (1 + mesure * 4) * TEMPO;
    clochette(NOTE(N[b[0]] + 12), debut, { dur: 2.8, vol: 0.07, sortie: gMusique });
    clochette(NOTE(N[b[1]] + 12), debut + 2 * TEMPO, { dur: 2.4, vol: 0.05, sortie: gMusique });
  });
  return t; // fin de la boucle
}
function lancerMusique() {
  if (minuteur) return;
  prochain = ctx.currentTime + 0.3;
  const suite = () => {
    if (ctx.currentTime > prochain - 2) prochain = planifierBoucle(prochain);
    minuteur = setTimeout(suite, 500);
  };
  suite();
}
function arreterMusique() { clearTimeout(minuteur); minuteur = null; }

// ---------- bruitages ----------
const EFFETS = {
  bip(i = 0) { ton(620 + i * 70, ctx.currentTime, { dur: 0.09, vol: 0.1, type: "triangle" }); },
  ouvert() { const t = ctx.currentTime; [N.C5, N.E5, N.G5, N.C6, N.E6].forEach((n, i) => clochette(NOTE(n), t + i * 0.08, { vol: 0.16 })); },
  erreur() { const t = ctx.currentTime; ton(330, t, { dur: 0.18, vol: 0.12, type: "triangle", f2: 300 }); ton(247, t + 0.2, { dur: 0.3, vol: 0.12, type: "triangle", f2: 220 }); },
  notif() { const t = ctx.currentTime; clochette(NOTE(N.E6), t, { vol: 0.12, dur: 1 }); clochette(NOTE(N.G6) * 1.0, t + 0.09, { vol: 0.1, dur: 1.2 }); },
  pop() { const t = ctx.currentTime; bruit(t, { dur: 0.12, vol: 0.25, type: "highpass", f: 1500 }); ton(900, t, { dur: 0.12, vol: 0.08, f2: 300 }); },
  confettis() { const t = ctx.currentTime; for (let i = 0; i < 5; i++) bruit(t + i * 0.05, { dur: 0.08, vol: 0.12, type: "highpass", f: 3000 + i * 500 }); [N.G5, N.C6, N.E6].forEach((n, i) => clochette(NOTE(n), t + 0.1 + i * 0.07, { vol: 0.08 })); },
  fanfare() { const t = ctx.currentTime; [N.C5, N.E5, N.G5, N.C6, N.G5, N.C6, N.E6, N.G6].forEach((n, i) => clochette(NOTE(n), t + i * 0.09, { vol: 0.14, dur: 2 })); },
  papier() { const t = ctx.currentTime; for (let i = 0; i < 6; i++) bruit(t + i * 0.035 + Math.random() * 0.02, { dur: 0.06, vol: 0.18, f: 2500 + Math.random() * 2500, q: 0.8 }); },
  whoosh() { bruit(ctx.currentTime, { dur: 0.45, vol: 0.16, type: "bandpass", f: 400, f2: 3000, q: 0.7, attaque: 0.15 }); },
  clic() { const t = ctx.currentTime; bruit(t, { dur: 0.03, vol: 0.3, type: "highpass", f: 2000 }); ton(140, t, { dur: 0.06, vol: 0.12 }); },
  plume() { bruit(ctx.currentTime, { dur: 0.05, vol: 0.035, type: "bandpass", f: 4000 + Math.random() * 2000, q: 2 }); },
  gratte() { bruit(ctx.currentTime, { dur: 0.07, vol: 0.06, type: "highpass", f: 5000 }); },
  jauge(p = 0) { ton(380 + p * 7, ctx.currentTime, { dur: 0.06, vol: 0.05, type: "triangle" }); },
  scintille() { const t = ctx.currentTime; for (let i = 0; i < 6; i++) clochette(NOTE(N.C6 + [0, 4, 7, 12, 16, 19][i]), t + i * 0.06 + Math.random() * 0.03, { vol: 0.07, dur: 1.2 }); },
  feuxArtifice() { const t = ctx.currentTime; for (let i = 0; i < 3; i++) { ton(200, t + i * 0.35, { dur: 0.3, vol: 0.05, f2: 1200 }); bruit(t + i * 0.35 + 0.3, { dur: 0.6, vol: 0.18, type: "lowpass", f: 1200 }); } },
  miaou() {
    const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(880, t + 0.18); o.frequency.linearRampToValueAtTime(600, t + 0.6);
    f.type = "bandpass"; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.2); f.frequency.linearRampToValueAtTime(1000, t + 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.setValueAtTime(0.12, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    o.connect(f).connect(g).connect(gEffets); o.start(t); o.stop(t + 0.7);
  },
  ronron(dur = 1.8) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = bruitBuf; f.type = "lowpass"; f.frequency.value = 260;
    lfo.frequency.value = 23; lg.gain.value = 0.11; lfo.connect(lg).connect(g.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.25); g.gain.setValueAtTime(0.13, t + dur - 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(gEffets); s.start(t); lfo.start(t); s.stop(t + dur); lfo.stop(t + dur);
  },
};

export const son = {
  get actif() { return actif; },
  get coupe() { return pref.get() === "off"; },
  async activer() {
    init();
    if (!ctx) return;
    try { await ctx.resume(); } catch {}
    actif = true; pref.set("on");
    maitre.gain.cancelScheduledValues(ctx.currentTime);
    maitre.gain.setTargetAtTime(0.9, ctx.currentTime, 0.3);
    lancerMusique();
  },
  couper() {
    actif = false; pref.set("off");
    if (!ctx) return;
    maitre.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => { if (!actif) arreterMusique(); }, 600);
  },
  jouer(nom, ...args) {
    if (!actif || !ctx || ctx.state !== "running") return;
    try { EFFETS[nom]?.(...args); } catch {}
  },
  // baisse la boîte à musique (pendant une chanson ou un vocal)
  sourdine(oui) {
    if (!ctx) return;
    gMusique.gain.setTargetAtTime(oui ? 0 : 0.55, ctx.currentTime, 0.4);
  },
};
