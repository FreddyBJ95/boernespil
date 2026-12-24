// ===== Lyde og musik til Broekraft — alt laves med Web Audio, ingen lydfiler =====

let ac = null, ud = null, musikG = null, ekko = null, støjBuf = null, musikTil = true, musikStil = "stille";

export function klar() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  ac = window.Effekter.audio();
  ud = ac.createGain(); ud.gain.value = 0.9;
  const komp = ac.createDynamicsCompressor();          // så store brag ikke skratter
  ud.connect(komp); komp.connect(ac.destination);
  musikG = ac.createGain(); musikG.gain.value = musikTil ? 1 : 0; musikG.connect(ud);
  // ekko til rum-musikken
  const forsink = ac.createDelay(1), tilbage = ac.createGain();
  ekko = ac.createGain(); ekko.gain.value = stemning.ekko ? 0.5 : 0;
  forsink.delayTime.value = 0.38; tilbage.gain.value = 0.4;
  musikG.connect(ekko); ekko.connect(forsink); forsink.connect(tilbage); tilbage.connect(forsink); forsink.connect(ud);
  støjBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = støjBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  (function musikLøkke() {
    if (musikTil && musikStil === "stille" && !document.hidden) frase();
    setTimeout(musikLøkke, stemning.pause[0] + Math.random() * (stemning.pause[1] - stemning.pause[0]));
  })();
  (function fugleLøkke() {
    setTimeout(() => { if (!document.hidden && (musikStil === "stille" || musikStil === "fra")) fugl(); fugleLøkke(); }, 6000 + Math.random() * 9000);
  })();
  if (SEKVENSER[musikStil]) startSekvens(musikStil);
}

export function sætMusik(til) {
  musikTil = til;
  if (musikG) musikG.gain.setTargetAtTime(til ? 1 : 0, ac.currentTime, 0.3);
}

// Vælg baggrundsmusik: "stille" (den rolige, der passer til verdenen), "hardstyle", "rock", "chip" (8-bit) eller "fra"
export const MUSIKSTILE = [
  { id: "stille", navn: "🎹 Stille" }, { id: "hardstyle", navn: "🔊 Hardstyle" }, { id: "rock", navn: "🎸 Rock" },
  { id: "chip", navn: "👾 8-bit" }, { id: "fra", navn: "🔇 Fra" },
];
export function sætMusikStil(stil) {
  musikStil = MUSIKSTILE.some(s => s.id === stil) ? stil : "stille";
  sætMusik(musikStil !== "fra");
  if (!ac) return;
  stopSekvens();
  if (SEKVENSER[musikStil]) startSekvens(musikStil);
}

// Når et andet barn taler i walkie-talkien, bliver spillets musik og lyde stille, så man kan høre det
export function dæmp(til) { if (ud) ud.gain.setTargetAtTime(til ? 0.3 : 0.9, ac.currentTime, 0.15); }

const nu = () => ac.currentTime;
function tone(f, t0, dur, type = "sine", vol = 0.2, slut, mål = ud) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (slut) o.frequency.exponentialRampToValueAtTime(slut, t0 + dur);
  o.connect(g); g.connect(mål);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
function sus(t0, dur, fra, til, vol, type = "bandpass", q = 1) {
  if (!ac) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = støjBuf;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(fra, t0);
  f.frequency.exponentialRampToValueAtTime(til, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(ud);
  s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
function glid(f0, f1, t0, dur, { type = "sine", vol = 0.25, vibHz = 0, vib = 0, filter = 0, q = 1 } = {}) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  if (vibHz) {
    const l = ac.createOscillator(), lg = ac.createGain();
    l.frequency.value = vibHz; lg.gain.value = vib;
    l.connect(lg); lg.connect(o.frequency);
    l.start(t0); l.stop(t0 + dur + 0.05);
  }
  let sidste = o;
  if (filter) {
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = filter; f.Q.value = q;
    o.connect(f); sidste = f;
  }
  sidste.connect(g); g.connect(ud);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
  g.gain.setValueAtTime(vol, t0 + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

// ---------- Musik der finder på sig selv — hver verden har sin stemning ----------
const STEMNINGER = {
  rolig: { skala: [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0], type: "sine", længde: 2.4, vol: 0.05, noder: 3, pause: [2600, 5200] },
  uhyggelig: { skala: [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7], type: "triangle", længde: 3.2, vol: 0.06, noder: 2, pause: [3000, 5500], klokke: true },
  glad: { skala: [523.3, 587.3, 659.3, 740.0, 784.0, 880.0, 987.8, 1046.5], type: "triangle", længde: 0.8, vol: 0.05, noder: 6, pause: [1600, 3200] },
  rum: { skala: [261.6, 293.7, 329.6, 370.0, 415.3, 466.2, 523.3, 587.3], type: "sine", længde: 4.5, vol: 0.045, noder: 2, pause: [3500, 6500], ekko: true },
  frost: { skala: [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5, 1174.7, 1318.5], type: "sine", længde: 3, vol: 0.04, noder: 4, pause: [2400, 4800], ekko: true, klokke: true },   // Frostlandet: klare, klingende toner
};
let stemning = STEMNINGER.rolig;
export function sætStemning(navn) {
  stemning = STEMNINGER[navn] || STEMNINGER.rolig;
  if (ekko) ekko.gain.value = stemning.ekko ? 0.5 : 0;
}
function klaver(f, t0, dur, vol) {
  tone(f, t0, dur, stemning.type, vol, null, musikG);
  tone(f * 2, t0, dur * 0.5, "triangle", vol * 0.25, null, musikG);
}
function frase() {
  if (!ac) return;
  const S = stemning.skala, t = nu() + 0.05, n = 1 + Math.floor(Math.random() * stemning.noder), trin = stemning.længde < 1 ? 0.2 : 0.5;
  let i = Math.floor(Math.random() * S.length);
  for (let k = 0; k < n; k++) {
    i = Math.max(0, Math.min(S.length - 1, i + Math.floor(Math.random() * 5) - 2));
    klaver(S[i], t + k * trin + Math.random() * 0.05, stemning.længde, stemning.vol);
  }
  if (Math.random() < 0.5) klaver(S[Math.floor(Math.random() * 4)] / 2, t, stemning.længde * 1.3, stemning.vol * 0.8);
  if (stemning.klokke && Math.random() < 0.3) tone(880, t + 0.3, 2.5, "sine", 0.03, null, musikG);   // fjern klokke
}

// ---------- Baggrundsmusik: hardstyle, rock og 8-bit ----------
// En lille sequencer spiller 16-dele efter et mønster. Instrumenterne er bygget af oscillatorer,
// støj og forvrængning. Nye numre: tilføj en stil i SEKVENSER med bpm og trin(i, tid, længde).
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
let sekvens = null, kæder = null;

// Forvrængning (tanh-kurve): højere mængde = mere smadder
function forvræng(mængde) {
  const n = 2048, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * mængde); }
  const w = ac.createWaveShaper(); w.curve = c; w.oversample = "2x";
  return w;
}
function filt(type, f, q = 0.7) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function forstærk(v) { const g = ac.createGain(); g.gain.value = v; return g; }
function kobl(...noder) { for (let i = 0; i < noder.length - 1; i++) noder[i].connect(noder[i + 1]); return noder[0]; }
// Faste effektkæder, som tonerne sendes ind i
function lavKæder() {
  if (kæder) return kæder;
  const lead = forstærk(1), ekkoL = ac.createDelay(1), igen = forstærk(0.3);
  ekkoL.delayTime.value = 0.3;
  lead.connect(musikG); lead.connect(ekkoL); ekkoL.connect(igen); igen.connect(ekkoL); igen.connect(musikG);
  kæder = {
    kick: kobl(forstærk(1), forvræng(9), filt("lowpass", 5000), filt("highpass", 30), forstærk(0.32), musikG),    // hardstyle-kick
    guitar: kobl(forstærk(1), forvræng(28), filt("lowpass", 3800), filt("highpass", 90), forstærk(0.11), musikG), // el-guitar
    lead,
  };
  return kæder;
}
function hylster(t, vol, anslag, hold, slip) {                    // lydstyrke: op, hold, ned
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + anslag);
  g.gain.setValueAtTime(vol, t + anslag + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + anslag + hold + slip);
  return g;
}
function osc(type, f, t, slut, mål, detune = 0) {
  const o = ac.createOscillator();
  if (typeof type === "string") o.type = type; else o.setPeriodicWave(type);
  o.frequency.value = f; o.detune.value = detune; o.connect(mål); o.start(t); o.stop(slut);
  return o;
}
function støj(t, varighed, type, f, vol, q = 0.8, mål = musikG) {
  const s = ac.createBufferSource(), g = hylster(t, vol, 0.002, 0, varighed);
  s.buffer = støjBuf; kobl(s, filt(type, f, q), g, mål);
  s.start(t, Math.random()); s.stop(t + varighed + 0.05);
}

// --- Trommer ---
function stortromme(t, vol = 0.8) {
  const g = hylster(t, vol, 0.002, 0.02, 0.25), o = osc("sine", 150, t, t + 0.3, g);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.1); g.connect(musikG);
}
function lilletromme(t, vol = 0.5) {
  støj(t, 0.16, "bandpass", 1900, vol, 0.7);
  const g = hylster(t, vol * 0.5, 0.002, 0, 0.1), o = osc("triangle", 200, t, t + 0.12, g);
  o.frequency.exponentialRampToValueAtTime(150, t + 0.1); g.connect(musikG);
}
function hihat(t, vol = 0.08, åben = false) { støj(t, åben ? 0.22 : 0.04, "highpass", 7500, vol, 0.7); }
function klap(t, vol = 0.35) { for (const d of [0, 0.011, 0.022]) støj(t + d, d === 0.022 ? 0.14 : 0.012, "bandpass", 1150, vol, 1.2); }
function bækken(t, vol = 0.2) { støj(t, 1.3, "highpass", 5000, vol, 0.5); }

// --- Hardstyle: et tungt, forvrænget kick med en tone i halen og en bred supersaw-melodi ---
function hardKick(t, grund) {
  const g = hylster(t, 1, 0.001, 0.16, 0.2), o = osc("sine", 260, t, t + 0.4, g);
  o.frequency.exponentialRampToValueAtTime(grund * 2.2, t + 0.025);
  o.frequency.exponentialRampToValueAtTime(grund, t + 0.1);
  g.connect(kæder.kick);
  støj(t, 0.012, "highpass", 3000, 0.25);                        // klik foran
}
function supersaw(t, midi, varighed, vol) {
  const g = hylster(t, vol, 0.008, varighed * 0.6, varighed * 0.4), lp = filt("lowpass", 5200);
  kobl(g, lp, kæder.lead);
  for (const d of [-22, -9, 0, 9, 22]) osc("sawtooth", mtof(midi), t, t + varighed + 0.05, g, d);
  osc("sawtooth", mtof(midi - 12), t, t + varighed + 0.05, g, 4);
}
// --- Rock: power chords (grundtone, kvint, oktav) gennem kraftig forvrængning ---
function guitar(t, midi, varighed, dæmpet) {
  const g = hylster(t, dæmpet ? 0.9 : 0.7, 0.004, varighed * 0.7, dæmpet ? 0.05 : varighed * 0.5), lp = filt("lowpass", dæmpet ? 900 : 3600);
  kobl(g, lp, kæder.guitar);
  for (const [iv, v] of [[0, 1], [7, 0.8], [12, 0.55]]) for (const d of [-7, 7]) {
    const og = forstærk(v); og.connect(g); osc("sawtooth", mtof(midi + iv), t, t + varighed + 0.3, og, d);
  }
}
function bas(t, midi, varighed, vol = 0.18) {
  const g = hylster(t, vol, 0.005, varighed * 0.7, varighed * 0.3), lp = filt("lowpass", 420);
  kobl(g, lp, musikG); osc("sawtooth", mtof(midi), t, t + varighed + 0.05, g);
}
// --- 8-bit: firkant- og trekantsbølger som i gamle spillemaskiner ---
let pulsBølge = null;
function puls() {                                                // smal firkantbølge (25 %) — den klassiske 8-bit-lyd
  if (!pulsBølge) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    pulsBølge = ac.createPeriodicWave(re, im);
  }
  return pulsBølge;
}
function chip(t, midi, varighed, bølge, vol) {
  const g = hylster(t, vol, 0.003, varighed * 0.5, varighed * 0.5);
  g.connect(musikG); osc(bølge === "puls" ? puls() : bølge, mtof(midi), t, t + varighed + 0.05, g);
}
function chipKick(t) { const g = hylster(t, 0.35, 0.001, 0.02, 0.08), o = osc("square", 180, t, t + 0.12, g); o.frequency.exponentialRampToValueAtTime(45, t + 0.08); kobl(g, filt("lowpass", 1200), musikG); }
function chipSnare(t) { støj(t, 0.09, "highpass", 1800, 0.22); chip(t, 60, 0.04, "square", 0.05); }

// --- Numrene ---
const HS = [                                                     // Am – F – C – G
  { rod: 45, melodi: [69, 72, 76, 72, 81, 79, 76, 72] },
  { rod: 41, melodi: [65, 69, 72, 69, 77, 76, 72, 69] },
  { rod: 48, melodi: [67, 72, 76, 72, 79, 76, 72, 67] },
  { rod: 43, melodi: [67, 71, 74, 71, 79, 74, 71, 74] },
];
const c = tone => ({ tone, lang: false }), l = tone => ({ tone, lang: true });
const RIFF = [                                                   // E-mol: tunge "chugs" og lange akkorder
  [c(40), c(40), c(40), null, c(40), c(40), l(43), null, c(40), c(40), l(45), null, c(40), c(40), c(46), c(45)],
  [c(40), c(40), c(40), null, c(40), c(40), l(38), null, c(40), c(40), l(43), null, l(42), null, c(40), c(40)],
];
const CHIP = [                                                   // C – G – Am – F, glad og hurtig
  { rod: 36, akkord: [60, 64, 67, 72], melodi: [76, 76, 79, 76, 72, 74, 76, null] },
  { rod: 43, akkord: [59, 62, 67, 71], melodi: [74, 74, 79, 74, 71, 72, 74, null] },
  { rod: 45, akkord: [57, 60, 64, 69], melodi: [72, 72, 76, 72, 69, 71, 72, 76] },
  { rod: 41, akkord: [57, 60, 65, 69], melodi: [77, 76, 74, 72, 74, 76, 72, null] },
];
const SEKVENSER = {
  hardstyle: { bpm: 150, trin(i, t, L) {
    const takt = Math.floor(i / 16) % 8, s = i % 16, a = HS[Math.floor(i / 16) % 4];
    const pause = takt === 7 && s >= 8;                          // et lille pust før næste runde
    if (s % 4 === 0 && !pause) hardKick(t, mtof(a.rod - 12));
    if (s % 4 === 2) hihat(t, 0.1, true);
    if ((s === 4 || s === 12) && !pause) klap(t);
    if (s % 2 === 0 && takt >= 2) { const n = a.melodi[s / 2]; if (n) supersaw(t, n, L * 1.8, 0.05); }
    if (takt < 2 && s === 0) supersaw(t, a.rod + 24, L * 14, 0.035);
    if (pause && s === 8) støj(t, L * 8, "bandpass", 800, 0.05, 0.5);   // sus op mod næste runde
  } },
  rock: { bpm: 138, trin(i, t, L) {
    const takt = Math.floor(i / 16) % 4, s = i % 16, n = RIFF[takt % 2][s];
    if ([0, 6, 8, 10].includes(s)) stortromme(t, 0.75);
    if (s === 4 || s === 12) lilletromme(t, 0.5);
    if (s % 2 === 0) hihat(t, 0.06);
    if (s === 0 && takt === 0) bækken(t);
    if (n) { const v = n.lang ? L * 2 : L * 0.9; guitar(t, n.tone, v, !n.lang); bas(t, n.tone - 12, v); }
  } },
  chip: { bpm: 160, trin(i, t, L) {
    const s = i % 16, a = CHIP[Math.floor(i / 16) % 4];
    if (s % 2 === 0) { const n = a.melodi[s / 2]; if (n) chip(t, n, L * 1.7, "puls", 0.06); }
    chip(t, a.akkord[s % 4] + 12, L * 0.8, "square", 0.018);
    if (s % 2 === 0) chip(t, a.rod + (s % 4 === 2 ? 12 : 0), L * 1.6, "triangle", 0.15);
    if (s % 8 === 0) chipKick(t);
    if (s % 8 === 4) chipSnare(t);
    if (s % 2 === 1) hihat(t, 0.03);
  } },
};
// Planlæg tonerne lidt forud, så rytmen holder, selv om spillet har travlt
function startSekvens(stil) {
  lavKæder();
  sekvens = { s: SEKVENSER[stil], i: 0, næste: ac.currentTime + 0.1, timer: setInterval(planlæg, 25) };
}
function stopSekvens() { if (sekvens) clearInterval(sekvens.timer); sekvens = null; }
function planlæg() {
  if (!sekvens || !ac) return;
  if (document.hidden || !musikTil || ac.state !== "running") { sekvens.næste = ac.currentTime + 0.1; return; }
  const L = 60 / sekvens.s.bpm / 4;
  if (sekvens.næste < ac.currentTime - 0.2) sekvens.næste = ac.currentTime + 0.05;    // efter en pause
  while (sekvens.næste < ac.currentTime + 0.12) { sekvens.s.trin(sekvens.i, sekvens.næste, L); sekvens.næste += L; sekvens.i++; }
}

// ---------- Blokke, skridt og bevægelse ----------
const MAT = {
  græs: { f: 900, q: 0.8, tone: 160 }, sten: { f: 2200, q: 1.5, tone: 260 }, træ: { f: 650, q: 2, tone: 190 },
  sand: { f: 1500, q: 0.5, tone: 150 }, glas: { f: 3500, q: 3, tone: 1400 }, uld: { f: 500, q: 0.7, tone: 140 },
  metal: { f: 3000, q: 6, tone: 1100 }, vand: { f: 700, q: 1.2, tone: 300 }, lava: { f: 400, q: 1, tone: 110 },
  ild: { f: 2500, q: 0.8, tone: 400 },
};
const mat = m => MAT[m] || MAT.græs;

export function sæt(m) {
  if (!ac) return;
  const M = mat(m);
  sus(nu(), 0.1, M.f * 1.2, M.f * 0.6, 0.35, "bandpass", M.q);
  tone(M.tone, nu(), 0.08, "sine", 0.3, M.tone * 0.6);
}
export function hak(m) {
  if (!ac) return;
  const M = mat(m);
  sus(nu(), 0.05, M.f * 1.5, M.f, 0.18, "bandpass", M.q);
}
export function knus(m) {
  if (!ac) return;
  const M = mat(m);
  sus(nu(), 0.25, M.f * 1.4, M.f * 0.4, 0.45, "bandpass", M.q);
  for (let i = 0; i < 3; i++) sus(nu() + 0.03 + i * 0.05, 0.05, M.f * 2, M.f, 0.2, "bandpass", M.q);
  if (m === "glas") [2600, 3300, 2900].forEach((f, i) => tone(f, nu() + i * 0.04, 0.2, "sine", 0.08));
}
export function skridt(m) {
  if (!ac) return;
  const M = mat(m);
  sus(nu(), 0.07, M.f, M.f * 0.7, 0.07, "bandpass", M.q);
}
export function hop() { if (ac) glid(260, 420, nu(), 0.12, { vol: 0.06 }); }
export function land() { if (ac) { tone(90, nu(), 0.12, "sine", 0.3, 50); sus(nu(), 0.1, 800, 300, 0.12, "lowpass"); } }
export function flyv(til) { if (ac) { sus(nu(), 0.5, til ? 400 : 2000, til ? 2200 : 400, 0.25, "bandpass", 1); tone(til ? 500 : 800, nu(), 0.3, "triangle", 0.1, til ? 900 : 400); } }
export function klik() { if (ac) tone(900, nu(), 0.05, "square", 0.05); }
export function vælg() { if (ac) tone(700, nu(), 0.07, "triangle", 0.15, 1000); }
export function æg() {
  if (!ac) return;
  tone(600, nu(), 0.09, "sine", 0.3, 200);
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, nu() + 0.1 + i * 0.07, 0.25, "triangle", 0.12));
}
export function puf() {           // zombier og spøgelser der forsvinder i konfetti
  if (!ac) return;
  sus(nu(), 0.3, 3000, 400, 0.4, "bandpass", 0.8);
  [1047, 1319, 1568].forEach((f, i) => tone(f, nu() + 0.08 + i * 0.06, 0.2, "triangle", 0.12));
}
// ---------- TNT ----------
export function tænd() { if (ac) sus(nu(), 0.35, 800, 5000, 0.25, "bandpass", 1.5); }
export function lunte() {
  if (!ac) return;
  sus(nu(), 0.09, 6000, 4000, 0.06, "highpass", 0.7);
  if (Math.random() < 0.3) tone(2000 + Math.random() * 1500, nu(), 0.02, "square", 0.03);
}
export function bum(afstand = 0) {
  if (!ac) return;
  const v = Math.max(0.25, 1 - afstand / 35), t = nu();
  sus(t, 1.4, 1500, 50, 0.9 * v, "lowpass", 0.6);
  tone(80, t, 0.7, "sine", 0.8 * v, 28);
  tone(45, t, 1.0, "sine", 0.5 * v, 25);
  for (let i = 0; i < 8; i++) sus(t + 0.05 + Math.random() * 0.6, 0.07, 3500, 1800, 0.18 * v, "bandpass", 1.2);
}
export function boing() { if (ac) glid(180, 620, nu(), 0.35, { vol: 0.22, vibHz: 14, vib: 50 }); }
export function bank(m) {         // hammerslag
  if (!ac) return;
  tone(160, nu(), 0.12, "square", 0.12, 70);
  knus(m);
}
export function fugl() {
  if (!ac) return;
  const f = 2400 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 3), t0 = nu();
  for (let i = 0; i < n; i++) tone(f * (1 + (i % 2) * 0.12), t0 + i * 0.12, 0.08, "sine", 0.035, f * 1.35);
}

// ---------- Vand, lava og ild ----------
const nær = afstand => Math.max(0, 1 - afstand / 24);
export function plask(afstand = 0) {       // man hopper i vandet eller hælder vand ud
  if (!ac) return;
  const v = nær(afstand), t = nu();
  if (v <= 0) return;
  sus(t, 0.45, 2500, 300, 0.4 * v, "bandpass", 0.7);
  for (let i = 0; i < 4; i++) glid(500 + Math.random() * 500, 1200 + Math.random() * 800, t + 0.05 + i * 0.06, 0.07, { vol: 0.08 * v });
}
export function blub(afstand = 0) {        // en boble i vandet eller i lavaen
  if (!ac) return;
  const v = nær(afstand);
  if (v > 0) glid(180 + Math.random() * 120, 520 + Math.random() * 200, nu(), 0.09, { vol: 0.16 * v });
}
export function tss(afstand = 0) {         // lava der møder vand bliver til sten
  if (!ac) return;
  const v = nær(afstand);
  if (v > 0) sus(nu(), 0.8, 7000, 2500, 0.3 * v, "highpass", 0.6);
}
export function knitre(afstand = 0) {      // ild der knitrer
  if (!ac) return;
  const v = nær(afstand), t = nu();
  if (v <= 0) return;
  for (let i = 0; i < 3; i++) sus(t + Math.random() * 0.25, 0.03, 3000 + Math.random() * 2000, 1500, 0.14 * v, "bandpass", 2);
  sus(t, 0.3, 500, 300, 0.05 * v, "lowpass");
}
// ---------- Brandmandsbyen ----------
// ---------- Piratøen ----------
export function skat() {                    // kling-kling: guldmønter springer ud af kisten
  if (!ac) return;
  const t = nu();
  [1568, 2093, 1760, 2349, 2637, 3136].forEach((f, i) => tone(f, t + i * 0.07, 0.25, "triangle", 0.09));
  sus(t, 0.6, 6000, 9000, 0.06, "highpass", 0.7);
}
// ---------- NUKE-banen ----------
export function atomBip() {                // atombomben bipper, mens lunten brænder
  if (!ac) return;
  tone(1250, nu(), 0.09, "square", 0.06);
}
export function atomBrag(afstand = 0, str = 1) {   // et kæmpe, dybt brag og en lang rumlen bagefter (str: 0.55 = lille, 1.5 = kæmpe)
  if (!ac) return;
  const v = Math.max(0.3, 1 - afstand / 160) * Math.min(1, 0.55 + str * 0.45), t = nu() + Math.min(0.5, afstand / 340), l = 0.6 + str * 0.4;
  sus(t, 0.35, 3000, 400, 0.35 * v, "lowpass", 0.7);
  tone(70, t, 1.8 * l, "sine", 0.45 * v, 28);
  sus(t + 0.1, 4 * l, 500, 40, 0.4 * v, "lowpass", 0.9);
  glid(55, 30, t + 0.2, 3.5 * l, { type: "sawtooth", vol: 0.1 * v, filter: 160, q: 1 });
}
export function nedtælling(n) {            // bip ved hvert tal — det sidste er lysest
  if (!ac) return;
  tone(n <= 1 ? 1320 : 880, nu(), 0.2, "square", 0.07);
  tone(n <= 1 ? 1760 : 1175, nu() + 0.02, 0.18, "sine", 0.06);
}
export function alarm() {                  // en blød sirene, der stiger og falder, når knappen trykkes
  if (!ac) return;
  const t = nu();
  for (let i = 0; i < 3; i++) glid(480, 880, t + i * 0.95, 0.9, { type: "triangle", vol: 0.09, vibHz: 3, vib: 20 });
}
export function missilStart(afstand = 0) { // missilet letter: en lang, dyb brølen
  if (!ac) return;
  const v = fjern(afstand), t = nu();
  sus(t, 2.8, 200, 1000, 0.45 * v, "lowpass", 0.8);
  glid(55, 120, t, 2.6, { type: "sawtooth", vol: 0.12 * v, filter: 320, q: 1 });
  sus(t + 0.3, 2.4, 1500, 4000, 0.12 * v, "bandpass", 0.7);
}
export function missilFløjt(afstand = 0) { // missilet hviner ned mod jorden
  if (!ac) return;
  glid(1900, 480, nu(), 1.3, { type: "sine", vol: 0.07 * fjern(afstand), vibHz: 9, vib: 18 });
}
export function atomkasterSkud() {        // plop — den lille atombombe flyver af sted
  if (!ac) return;
  tone(170, nu(), 0.22, "sine", 0.35, 70);
  sus(nu(), 0.45, 500, 2200, 0.22, "bandpass", 0.9);
  glid(760, 320, nu(), 0.25, { type: "triangle", vol: 0.08 });
}
export function genladet(afstand = 0) {    // et nyt missil står klar i siloen
  if (!ac) return;
  const v = nær(afstand * 0.5);
  if (v > 0) [659, 880, 1175].forEach((f, i) => tone(f, nu() + i * 0.09, 0.2, "triangle", 0.08 * v));
}
// ---------- Ildtornadoerne ----------
let vind = null, vindT = 0;
export function vindLyd(styrke) {          // tornadoens susen — jo tættere på, jo højere (0 = stille)
  if (!ac) return;
  if (!vind) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = støjBuf; s.loop = true;
    f.type = "bandpass"; f.Q.value = 0.8; f.frequency.value = 400; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(ud); s.start();
    vind = { f, g, sidste: 0 };
  }
  const t = ac.currentTime;
  if (t - vindT < 0.1 && !(styrke === 0 && vind.sidste > 0)) return;   // højst ti gange i sekundet (men stille med det samme)
  if (styrke === 0 && vind.sidste === 0) return;
  vindT = t; vind.sidste = styrke;
  vind.g.gain.setTargetAtTime(Math.min(0.45, styrke * 0.4), t, styrke > 0 ? 0.2 : 0.08);
  vind.f.frequency.setTargetAtTime(260 + styrke * 650 + Math.sin(t * 2.3) * 90, t, 0.25);
}
// ---------- Den uendelige verden: regn, torden, guld, spådamen, toget, ballonen og føniksen ----------
let regnKilde = null, regnT = 0;
export function regn(styrke) {              // regnen, der trommer blødt (0 = stille)
  if (!ac) return;
  if (!regnKilde) {
    if (styrke <= 0) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = støjBuf; s.loop = true; f.type = "highpass"; f.frequency.value = 1400; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(ud); s.start();
    regnKilde = { g, sidste: 0 };
  }
  const t = ac.currentTime;
  if (t - regnT < 0.25 || Math.abs(styrke - regnKilde.sidste) < 0.02) return;
  regnT = t; regnKilde.sidste = styrke;
  regnKilde.g.gain.setTargetAtTime(Math.min(0.12, styrke * 0.12), t, 0.4);
}
export function torden() {                  // stille rumlen langt væk
  if (!ac) return;
  const t = nu() + 0.6;
  sus(t, 2.6, 180, 60, 0.22, "lowpass", 0.7);
  tone(48, t, 2.2, "sine", 0.12, 32);
}
export function mønter(n = 8) {             // klinge-klang: guldmønter
  if (!ac) return;
  for (let i = 0; i < n; i++) tone(1800 + Math.random() * 1800, nu() + i * 0.06, 0.18, "triangle", 0.06);
}
export function guld() {                    // du fik guld! en lille fanfare og mønter
  if (!ac) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, nu() + i * 0.1, 0.3, "triangle", 0.14));
  mønter(10);
}
export function magi() {                    // spådamens krystalkugle
  if (!ac) return;
  [880, 1109, 1319, 1760, 2217].forEach((f, i) => tone(f, nu() + i * 0.08, 0.6, "sine", 0.07));
}
export function togFløjt() {                // tuut-tuut
  if (!ac) return;
  for (const d of [0, 0.5]) { tone(440, nu() + d, 0.4, "square", 0.05); tone(554, nu() + d, 0.4, "square", 0.04); }
}
export function togKør(fart) {              // tjuk-tjuk, hurtigere jo hurtigere toget kører
  if (!ac || fart < 0.5) return;
  sus(nu(), 0.08, 900, 400, 0.06 * Math.min(1, fart / 10), "bandpass", 1.5);
}
export function brænder() {                 // luftballonens brænder: fwoosh
  if (!ac) return;
  sus(nu(), 0.7, 300, 900, 0.2, "bandpass", 0.6);
}
export function fønix() {                   // Guld-føniksens kald
  if (!ac) return;
  glid(700, 1400, nu(), 0.5, { type: "triangle", vol: 0.18, vibHz: 7, vib: 30 });
  glid(1400, 900, nu() + 0.45, 0.7, { type: "triangle", vol: 0.16, vibHz: 6, vib: 25 });
  [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, nu() + 1 + i * 0.12, 0.8, "sine", 0.06));
}
export function melodi() {                  // Musikant Mads spiller en lille glad melodi på trommen og fløjten
  if (!ac) return;
  const t = nu();
  [[523, 0], [587, 0.2], [659, 0.4], [523, 0.6], [659, 0.8], [784, 1.0], [784, 1.3]].forEach(([f, d]) => tone(f, t + d, 0.22, "triangle", 0.09));
  [0, 0.4, 0.8, 1.2].forEach(d => glid(140, 60, t + d, 0.18, { type: "sine", vol: 0.3 }));
}
export function stenFundet() {              // en magisk sten!
  if (!ac) return;
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, nu() + i * 0.09, 1.2, "sine", 0.08); tone(f * 2, nu() + i * 0.09, 0.6, "sine", 0.03); });
}
export function bask() {                    // vinger, der basker — svup
  if (!ac) return;
  sus(nu(), 0.2, 380, 1300, 0.2, "bandpass", 1.4);
}
export function suget() {                  // wiii — man bliver suget op i tornadoen
  if (!ac) return;
  glid(260, 1150, nu(), 1.3, { type: "triangle", vol: 0.12, vibHz: 6, vib: 35 });
  sus(nu(), 1.3, 300, 2600, 0.2, "bandpass", 1);
}
export function slynget() {                // og så bliver man kastet blødt ud igen
  if (!ac) return;
  sus(nu(), 0.8, 2600, 300, 0.25, "bandpass", 0.8);
  glid(950, 420, nu(), 0.5, { type: "triangle", vol: 0.1 });
}
export function tornadoTænd(afstand = 0) { // tornadoen bliver til en ildtornado
  if (!ac) return;
  const v = Math.max(0.2, 1 - afstand / 50), t = nu();
  sus(t, 1, 200, 2600, 0.4 * v, "bandpass", 0.7);
  tone(90, t, 0.7, "sine", 0.25 * v, 50);
  knitre(afstand);
}
export function tornadoSlukket(afstand = 0) { // tsss — ildtornadoen er slukket, og en lille fanfare
  if (!ac) return;
  const v = Math.max(0.3, 1 - afstand / 40), t = nu();
  sus(t, 1.6, 5000, 700, 0.3 * v, "highpass", 0.6);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 0.4 + i * 0.1, 0.35, "triangle", 0.12 * v));
}
// ---------- Dinodalen ----------
export function vulkan(afstand = 0) {      // en dyb rumlen, når vulkanen går i udbrud
  if (!ac) return;
  const v = Math.max(0.15, 1 - afstand / 90), t = nu();
  sus(t, 2.2, 300, 60, 0.35 * v, "lowpass", 0.8);
  glid(70, 40, t, 2, { type: "sawtooth", vol: 0.12 * v, filter: 200, q: 1 });
}
// ---------- Bondegården ----------
export function groet(afstand = 0) {       // plop — spiren er blevet til en afgrøde
  if (!ac) return;
  const v = nær(afstand);
  if (v > 0) { glid(500, 1100, nu(), 0.15, { vol: 0.12 * v }); tone(1320, nu() + 0.12, 0.2, "triangle", 0.06 * v); }
}
export function sirene(afstand = 0) {      // ba-bu ba-bu — brandbilen er på vej
  if (!ac) return;
  const t = nu(), v = Math.max(0.12, 1 - afstand / 60);
  for (let i = 0; i < 6; i++) glid(i % 2 ? 660 : 880, i % 2 ? 659 : 879, t + i * 0.42, 0.4, { type: "triangle", vol: 0.1 * v });
}
export function motor() {                   // brum-brum — man sætter sig ind i bilen
  if (!ac) return;
  const t = nu();
  glid(55, 110, t, 0.5, { type: "sawtooth", vol: 0.14, filter: 400, q: 1 });
  glid(110, 80, t + 0.5, 0.5, { type: "sawtooth", vol: 0.1, filter: 350, q: 1 });
  sus(t, 0.8, 300, 900, 0.1, "bandpass", 1);
}
export function dyt() {                     // båt-båt — bilens horn
  if (!ac) return;
  const t = nu();
  for (const d of [0, 0.22]) { tone(392, t + d, 0.18, "square", 0.07); tone(494, t + d, 0.18, "square", 0.05); }
}
export function sprøjt() {                  // pssst — vand fra brandslangen
  if (!ac) return;
  sus(nu(), 0.24, 2600, 1700, 0.08, "bandpass", 0.9);
}
export function reddet() {                  // en lille fanfare: huset er reddet
  if (!ac) return;
  const t = nu();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.35, "triangle", 0.12));
}
export function portalTænd() {            // portalen åbner sig: en dyb brummen, der stiger, og klokker
  if (!ac) return;
  const t = nu();
  glid(70, 140, t, 1.6, { type: "sawtooth", vol: 0.16, vibHz: 7, vib: 6, filter: 380, q: 2 });
  sus(t, 1.4, 300, 2600, 0.22, "bandpass", 1.2);
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + 0.35 + i * 0.12, 0.7, "sine", 0.07));
}
export function portalSummen(afstand = 0) { // den stille, hvislende brummen tæt på en portal
  if (!ac) return;
  const v = nær(afstand * 2);
  if (v <= 0) return;
  glid(95 + Math.random() * 20, 80, nu(), 1.8, { type: "sawtooth", vol: 0.05 * v, vibHz: 5, vib: 5, filter: 300, q: 3 });
  sus(nu(), 1.6, 900, 500, 0.04 * v, "bandpass", 2);
}
export function portalRejse() {            // man står i portalen: lyden stiger og stiger
  if (!ac) return;
  const t = nu();
  glid(110, 880, t, 1.5, { type: "triangle", vol: 0.14, vibHz: 9, vib: 30 });
  sus(t, 1.5, 400, 6000, 0.18, "bandpass", 1);
}
export function portalAnkomst() {          // wuuusj — man er kommet frem
  if (!ac) return;
  const t = nu();
  sus(t, 0.9, 5000, 300, 0.25, "bandpass", 0.8);
  [1568, 1175, 988].forEach((f, i) => tone(f, t + 0.1 + i * 0.1, 0.5, "sine", 0.06));
}
export function tændIld() {                // wuusj — ilden blusser op
  if (!ac) return;
  sus(nu(), 0.5, 300, 1800, 0.35, "bandpass", 0.8);
  knitre(0);
}
export function av() {                     // lava eller ild: en lille hoppende tone, ingen skade
  if (!ac) return;
  const t = nu();
  glid(900, 500, t, 0.14, { type: "triangle", vol: 0.2 });
  glid(1000, 1500, t + 0.15, 0.18, { type: "triangle", vol: 0.18 });
  sus(t, 0.3, 5000, 2000, 0.12, "highpass", 0.6);
}

// ---------- Skydebanen (legetøjslyde) ----------
export function skud() {                   // pjuu — legetøjsgeværet
  if (!ac) return;
  glid(1500, 420, nu(), 0.11, { type: "square", vol: 0.06, filter: 3000 });
  sus(nu(), 0.05, 5000, 2500, 0.1, "highpass", 0.8);
}
export function bazookaSkud() {            // fuuusj — raketten flyver af sted
  if (!ac) return;
  sus(nu(), 0.7, 300, 1800, 0.35, "bandpass", 0.9);
  tone(130, nu(), 0.25, "sine", 0.3, 60);
}
export function kanonSkud() {              // en dyb "dunk" fra kampvognen
  if (!ac) return;
  tone(95, nu(), 0.35, "sine", 0.45, 40);
  sus(nu(), 0.35, 1400, 160, 0.35, "lowpass", 0.7);
}
// ---------- Frostlandet ----------
export function frys() {                    // frostsstaven: et klirrende, koldt sus
  if (!ac) return;
  sus(nu(), 0.35, 6000, 2200, 0.1, "bandpass", 4);
  [2093, 2637, 3136].forEach((f, i) => tone(f, nu() + i * 0.04, 0.18, "sine", 0.04));
}
export function isKnas() {                  // noget frosset springer i tusind stykker is
  if (!ac) return;
  sus(nu(), 0.4, 7000, 1800, 0.3, "bandpass", 1.5);
  [2637, 3520, 2349, 3136, 4186].forEach((f, i) => tone(f, nu() + i * 0.035, 0.12, "triangle", 0.06));
}
export function kast() {                    // en snebold suser af sted
  if (ac) sus(nu(), 0.2, 600, 2400, 0.12, "bandpass", 1.2);
}
export function pluf() {                    // en snebold rammer
  if (!ac) return;
  sus(nu(), 0.18, 1200, 250, 0.32, "lowpass", 1);
  sus(nu() + 0.03, 0.12, 3000, 1500, 0.08, "bandpass", 2);
}
export function slæde() {                   // slædeklokker: ding-ding-ding
  if (!ac) return;
  for (let i = 0; i < 8; i++) [2349, 2794].forEach(f => tone(f + Math.random() * 40, nu() + i * 0.11, 0.12, "triangle", 0.035));
  sus(nu(), 1, 1800, 700, 0.06, "bandpass", 1);
}
// --- Isøerne og sengene ---
export function lavine(afstand = 0) {       // en lavine buldrer ned ad bakken: dyb rumlen, sus og små knas
  if (!ac) return;
  const v = Math.max(0.2, 1 - afstand / 60), t = nu();
  sus(t, 3.2, 420, 70, 0.7 * v, "lowpass", 0.7);
  sus(t + 0.2, 2.6, 1600, 500, 0.18 * v, "bandpass", 0.8);
  tone(42, t, 3.0, "sine", 0.4 * v, 30);
  for (let i = 0; i < 14; i++) sus(t + Math.random() * 2.6, 0.06, 2600, 1200, 0.08 * v, "bandpass", 2);
}
export function raketStart() {              // raketten tænder og letter: et brøl, der stiger
  if (!ac) return;
  const t = nu();
  sus(t, 2.6, 200, 2400, 0.5, "bandpass", 0.7);
  sus(t, 2.6, 900, 120, 0.35, "lowpass", 0.8);
  glid(90, 420, t + 0.3, 2.2, { type: "sawtooth", vol: 0.08, filter: 700, q: 1 });
}
export function raketMotor() {              // et lille pust fra den flyvende raket
  if (ac) sus(nu(), 0.22, 900, 300, 0.12, "lowpass", 0.8);
}
export function skyl() {                    // tossetoilettet skyller ud: et sus, en hvirvel og en lille boblen
  if (!ac) return;
  const t = nu();
  sus(t, 1.4, 2200, 300, 0.32, "bandpass", 1.2);
  glid(700, 180, t + 0.2, 1.1, { vol: 0.12, vibHz: 9, vib: 60 });
  [0.9, 1.05, 1.2].forEach(d => glid(380, 900, t + d, 0.1, { vol: 0.08 }));
}
export function fnis() {                    // drillenissen fniser: hi-hi-hi!
  if (!ac) return;
  [0, 0.13, 0.26].forEach((d, i) => glid(1250 + i * 120, 1650 + i * 120, nu() + d, 0.09, { type: "triangle", vol: 0.12 }));
}
export function godnat() {                  // en lille vuggevise, når man lægger sig til at sove
  if (!ac) return;
  [659, 587, 523, 587, 659, 659, 659, 587, 587, 587, 659, 784].forEach((f, i) => tone(f, nu() + i * 0.32, 0.5, "triangle", 0.06));
}
export function godmorgen() {               // solen står op: en lys, glad trille
  if (!ac) return;
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, nu() + i * 0.09, 0.4, "triangle", 0.09));
  glid(1319, 1760, nu() + 0.5, 0.4, { vol: 0.05, vibHz: 8, vib: 20 });
}
export function nordlys() {                 // en nordlyskrystal: en blød, magisk akkord, der stiger
  if (!ac) return;
  [523, 659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, nu() + i * 0.1, 1.4 - i * 0.1, "sine", 0.06));
  glid(1568, 2093, nu() + 0.5, 1.2, { vol: 0.04, vibHz: 6, vib: 12 });
}

export function klask(styrke = 1) {        // en blød skumkugle eller malingsklat
  if (!ac) return;
  sus(nu(), 0.16, 900, 200, 0.35 * styrke, "lowpass", 1);
  glid(320, 130, nu(), 0.14, { vol: 0.14 * styrke });
}
export function ballon(afstand = 0) {      // ballonen springer
  if (!ac) return;
  const v = Math.max(0.2, 1 - afstand / 40);
  sus(nu(), 0.07, 6000, 1500, 0.45 * v, "bandpass", 0.6);
  tone(1100, nu(), 0.05, "square", 0.07 * v, 300);
}
export function point() { if (ac) [1319, 1760].forEach((f, i) => tone(f, nu() + i * 0.07, 0.12, "triangle", 0.1)); }

// ---------- Fyrværkeri ----------
const fjern = afstand => Math.max(0.15, 1 - afstand / 90);
export function fløjt(afstand = 0) {       // raketten hviner op
  if (!ac) return;
  const v = fjern(afstand);
  glid(500, 1800, nu(), 0.9, { type: "triangle", vol: 0.05 * v, vibHz: 16, vib: 25 });
  sus(nu(), 0.9, 2000, 6000, 0.07 * v, "highpass", 0.5);
}
export function fyrBrag(afstand = 0) {     // et blødt, dybt brag — ikke så højt som TNT
  if (!ac) return;
  const v = fjern(afstand), t = nu() + Math.min(0.4, afstand / 340);   // lyden kommer lidt efter lyset
  sus(t, 1.1, 900, 70, 0.45 * v, "lowpass", 0.6);
  tone(70, t, 0.5, "sine", 0.3 * v, 35);
}
export function fyrKnitre(afstand = 0) {   // gnister, der knitrer
  if (!ac) return;
  const v = fjern(afstand), t = nu() + 0.3;
  for (let i = 0; i < 16; i++) sus(t + Math.random() * 1.3, 0.025, 5000 + Math.random() * 3000, 2500, 0.12 * v, "highpass", 1);
}
export function droner() {                 // dronerne letter: en blød summen, der stiger
  if (!ac) return;
  const t = nu();
  glid(180, 360, t, 3, { type: "sawtooth", vol: 0.03, vibHz: 9, vib: 6, filter: 900, q: 2 });
  glid(240, 480, t, 3, { type: "triangle", vol: 0.04 });
}
export function figur() {                  // en figur er tegnet på himlen: en lille klokke
  if (!ac) return;
  const t = nu();
  [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.08, 0.5, "sine", 0.07));
}
export function gnistre() {                // stjernekasteren
  if (ac) sus(nu(), 0.06, 7000, 4000, 0.03, "highpass", 1);
}

// ---------- Dyrenes stemmer (vælges med "lyd" i dyr.js) ----------
export function dyrLyd(type, afstand = 0) {
  if (!ac) return;
  const v = Math.max(0.25, 1 - afstand / 14), t = nu();
  switch (type) {
    case "muh": glid(155, 110, t, 1.0, { type: "sawtooth", vol: 0.3 * v, vibHz: 5, vib: 4, filter: 600, q: 1.5 }); break;
    case "øf": for (const d of [0, 0.18]) glid(260, 190, t + d, 0.13, { type: "square", vol: 0.18 * v, filter: 900, q: 3 }); break;
    case "mæh": glid(430, 380, t, 0.7, { type: "sawtooth", vol: 0.22 * v, vibHz: 16, vib: 30, filter: 1300, q: 2 }); break;
    case "kluk": [0, 0.12, 0.24].forEach(d => glid(700, 520, t + d, 0.07, { type: "triangle", vol: 0.25 * v })); break;
    case "kvæk": for (const d of [0, 0.16]) glid(190, 140, t + d, 0.12, { type: "square", vol: 0.2 * v, filter: 700, q: 4 }); break;
    case "rap": for (const d of [0, 0.22]) glid(520, 330, t + d, 0.18, { type: "sawtooth", vol: 0.28 * v, filter: 1300, q: 2.5 }); break;
    case "wiii": glid(400, 1600, t, 0.6, { vol: 0.2 * v, vibHz: 20, vib: 40 }); sus(t, 0.8, 600, 3000, 0.2 * v, "bandpass", 1); break;
    case "uuuh": glid(220, 150, t, 1.1, { type: "sawtooth", vol: 0.22 * v, vibHz: 4, vib: 8, filter: 500, q: 2 }); break;
    case "buuh": glid(520, 330, t, 0.9, { vol: 0.2 * v, vibHz: 6, vib: 25 }); break;
    case "boing": glid(180, 620, t, 0.35, { vol: 0.22 * v, vibHz: 14, vib: 50 }); break;
    case "bipbop": [0, 0.1, 0.2, 0.3].forEach(d => tone(600 + Math.random() * 900, t + d, 0.08, "square", 0.08 * v)); break;
    case "pip": [0, 0.12].forEach(d => tone(2200, t + d, 0.06, "sine", 0.15 * v, 2800)); break;
    case "rawr": glid(340, 170, t, 0.45, { type: "sawtooth", vol: 0.2 * v, vibHz: 22, vib: 30, filter: 900, q: 2 }); sus(t, 0.35, 1200, 400, 0.12 * v, "bandpass", 1.5); break;
    case "vov": for (const d of [0, 0.22]) glid(520, 300, t + d, 0.14, { type: "square", vol: 0.16 * v, filter: 1000, q: 2 }); break;
    case "mjav": glid(600, 900, t, 0.25, { type: "sawtooth", vol: 0.13 * v, filter: 1500, q: 2 }); glid(900, 520, t + 0.25, 0.4, { type: "sawtooth", vol: 0.13 * v, vibHz: 7, vib: 20, filter: 1400, q: 2 }); break;
    case "kra": glid(1300, 850, t, 0.22, { type: "sawtooth", vol: 0.14 * v, filter: 1800, q: 2.5 }); glid(1400, 1000, t + 0.3, 0.16, { type: "sawtooth", vol: 0.12 * v, filter: 1800, q: 2.5 }); break;
    case "knips": [0, 0.12, 0.24].forEach(d => tone(2400, t + d, 0.04, "square", 0.08 * v)); break;
    case "blub": for (const d of [0, 0.15]) glid(380, 900, t + d, 0.12, { vol: 0.12 * v }); break;
    case "hval": glid(180, 120, t, 1.8, { type: "sine", vol: 0.25 * v, vibHz: 3, vib: 8 }); glid(240, 300, t + 1.2, 1.2, { type: "sine", vol: 0.15 * v, vibHz: 4, vib: 10 }); break;
    case "jip": [0, 0.14, 0.28].forEach(d => glid(900, 1400, t + d, 0.09, { type: "triangle", vol: 0.13 * v })); break;
    case "fønix": [988, 1319, 1568, 1319].forEach((f, i) => glid(f, f * 1.12, t + i * 0.13, 0.16, { type: "sine", vol: 0.12 * v, vibHz: 12, vib: 20 })); break;
    case "rasl": sus(t, 0.35, 3500, 1800, 0.18 * v, "bandpass", 1.5); sus(t + 0.18, 0.25, 3000, 1500, 0.12 * v, "bandpass", 1.5); break;
    case "vrinsk":glid(700, 1300, t, 0.3, { type: "triangle", vol: 0.14 * v, vibHz: 18, vib: 60 }); glid(1300, 600, t + 0.3, 0.5, { type: "triangle", vol: 0.12 * v, vibHz: 14, vib: 50 }); break;
    // natmonstrene i Den uendelige verden og landsbyboerne
    case "klapre": [0, 0.08, 0.16, 0.24, 0.32].forEach(d => { tone(700 + Math.random() * 500, t + d, 0.03, "square", 0.07 * v); sus(t + d, 0.04, 2600, 2200, 0.08 * v, "bandpass", 3); }); break;
    case "mumle": glid(170, 140, t, 0.55, { type: "triangle", vol: 0.24 * v, vibHz: 5, vib: 6, filter: 420, q: 1.2 }); glid(150, 120, t + 0.5, 0.7, { type: "triangle", vol: 0.2 * v, vibHz: 4, vib: 5, filter: 380, q: 1.2 }); break;
    case "hihi": [0, 0.13, 0.26, 0.39].forEach((d, i) => glid(950 - i * 40, 1250 - i * 60, t + d, 0.1, { type: "triangle", vol: 0.12 * v, vibHz: 18, vib: 25 })); break;
    case "slurp": glid(180, 720, t, 0.22, { type: "sine", vol: 0.24 * v }); glid(620, 220, t + 0.2, 0.22, { type: "sine", vol: 0.18 * v }); sus(t + 0.05, 0.25, 900, 400, 0.06 * v, "bandpass", 4); break;
    case "flagre": sus(t, 0.32, 1900, 900, 0.1 * v, "bandpass", 2); [0, 0.11].forEach(d => tone(3300, t + d, 0.04, "sine", 0.07 * v, 3900)); break;
    case "hoho": [0, 0.3].forEach(d => glid(155, 115, t + d, 0.24, { type: "sawtooth", vol: 0.2 * v, filter: 520, q: 2 })); break;
    case "hej": [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.09, 0.16, "triangle", 0.11 * v)); break;
    // Frostlandets dyr og monstre
    case "brum": glid(120, 95, t, 0.7, { type: "sawtooth", vol: 0.24 * v, vibHz: 7, vib: 6, filter: 380, q: 1.5 }); break;                         // isbjørnen brummer
    case "ark": [0, 0.2, 0.4].forEach(d => glid(520, 380, t + d, 0.12, { type: "square", vol: 0.12 * v, filter: 1100, q: 3 })); break;          // sælen gør
    case "hmf": glid(110, 80, t, 0.45, { type: "sawtooth", vol: 0.22 * v, filter: 300, q: 2 }); sus(t + 0.1, 0.3, 700, 300, 0.1 * v, "bandpass", 2); break;   // hvalrossen
    case "huhu": [0, 0.45].forEach(d => glid(440, 380, t + d, 0.3, { type: "sine", vol: 0.16 * v, vibHz: 5, vib: 6 })); break;                  // sneuglen
    case "knirk": sus(t, 0.4, 5200, 2600, 0.12 * v, "bandpass", 6); glid(140, 100, t + 0.05, 0.5, { type: "square", vol: 0.12 * v, filter: 420, q: 3 }); break;   // isgolemen knirker
    case "grr": [0, 0.22].forEach(d => glid(200, 160, t + d, 0.18, { type: "sawtooth", vol: 0.16 * v, vibHz: 24, vib: 14, filter: 650, q: 2 })); break;  // den gnavne snemand
    case "frostsus": glid(900, 1500, t, 0.8, { vol: 0.12 * v, vibHz: 8, vib: 40 }); sus(t, 0.9, 2600, 5200, 0.08 * v, "bandpass", 3); break;     // frostspøgelset
    case "plask": [0, 0.2].forEach(d => glid(260, 640, t + d, 0.14, { vol: 0.16 * v, vibHz: 18, vib: 40 })); sus(t + 0.1, 0.3, 1800, 600, 0.1 * v, "bandpass", 1.5); break;   // tossetoilettet
    case "fnis": [0, 0.12, 0.24].forEach((d, i) => glid(1200 + i * 110, 1600 + i * 110, t + d, 0.08, { type: "triangle", vol: 0.13 * v })); break;   // drillenissen
    case "uaah": glid(90, 160, t, 0.35, { type: "sawtooth", vol: 0.28 * v, filter: 520, q: 2 }); glid(160, 70, t + 0.35, 0.8, { type: "sawtooth", vol: 0.28 * v, vibHz: 6, vib: 10, filter: 480, q: 2 }); break;   // yetien
    default: tone(600, t, 0.1, "sine", 0.2 * v, 900);
  }
}
export function rutsj() {                   // wiii — ned ad rutsjebanen
  if (ac) { glid(330, 880, nu(), 0.55, { vol: 0.06 }); sus(nu(), 0.7, 600, 2400, 0.1, "bandpass", 1); }
}
export function dør(åben) {                 // knirk og klonk, når en dør går op eller i
  if (ac) { tone(åben ? 210 : 150, nu(), 0.1, "square", 0.05, åben ? 290 : 110); sus(nu(), 0.14, 1800, 500, 0.1, "bandpass", 2); }
}

// ---------- Lydene til mods (mods.js): monstre, våben, trylledrikke, strøm og vejr ----------
export function modLyd(type, afstand = 0) {
  if (!ac) return;
  const v = Math.max(0.2, 1 - afstand / 20), t = nu();
  switch (type) {
    case "støn": glid(130, 85, t, 1.3, { type: "sawtooth", vol: 0.26 * v, vibHz: 3, vib: 6, filter: 380, q: 2 }); sus(t + 0.2, 0.9, 500, 200, 0.07 * v, "bandpass", 2); break;        // en rigtig zombie
    case "hvæs": sus(t, 0.55, 5200, 2400, 0.2 * v, "bandpass", 3); sus(t + 0.1, 0.4, 7000, 3800, 0.1 * v, "highpass", 1); break;                                              // edderkoppen
    case "hyl": glid(300, 660, t, 0.5, { type: "sawtooth", vol: 0.16 * v, filter: 900, q: 3 }); glid(660, 560, t + 0.5, 1.5, { type: "sawtooth", vol: 0.18 * v, vibHz: 5, vib: 14, filter: 900, q: 3 }); break;   // varulven hyler
    case "knurr": glid(105, 85, t, 0.7, { type: "sawtooth", vol: 0.24 * v, vibHz: 28, vib: 12, filter: 420, q: 2 }); break;
    case "skrig": glid(700, 1500, t, 0.35, { type: "sine", vol: 0.14 * v, vibHz: 9, vib: 60 }); glid(1500, 500, t + 0.35, 0.9, { type: "sine", vol: 0.14 * v, vibHz: 7, vib: 70 }); sus(t, 1.2, 2400, 900, 0.06 * v, "bandpass", 4); break;   // spøgelset
    case "latter": [0, 0.14, 0.28, 0.42, 0.56].forEach((d, i) => glid(900 - i * 70, 1250 - i * 90, t + d, 0.11, { type: "sawtooth", vol: 0.11 * v, filter: 1600, q: 3 })); break;   // heksen
    case "brøl": glid(160, 55, t, 1.5, { type: "sawtooth", vol: 0.4 * v, vibHz: 18, vib: 16, filter: 420, q: 1.5 }); sus(t, 1.4, 900, 180, 0.22 * v, "lowpass", 1); tone(48, t, 1.3, "sine", 0.4 * v, 34); break;   // Stentrolden
    case "dunk": tone(70, t, 0.4, "sine", 0.5 * v, 32); sus(t, 0.35, 500, 90, 0.3 * v, "lowpass", 1); break;                                                           // han tramper
    case "splat": glid(420, 120, t, 0.16, { vol: 0.2 * v }); sus(t, 0.2, 1400, 400, 0.12 * v, "bandpass", 2); break;                                                    // slimklatten
    case "svirp": sus(t, 0.16, 900, 4200, 0.16, "bandpass", 2); break;                                                                                                 // sværdet svinger
    case "hug": sus(t, 0.09, 2600, 700, 0.22 * v, "bandpass", 1.5); tone(180, t, 0.09, "square", 0.1 * v, 90); break;                                                   // … og rammer
    case "klang": [1700, 2550, 3400].forEach((f, i) => tone(f, t + i * 0.008, 0.28, "triangle", 0.07)); break;                                                          // skjoldet tager slaget
    case "pil": sus(t, 0.2, 1500, 5200, 0.14 * v, "bandpass", 3); tone(260, t, 0.07, "triangle", 0.12 * v, 160); break;                                                 // buen skyder
    case "puf": sus(t, 0.5, 900, 200, 0.2 * v, "lowpass", 1); glid(240, 70, t, 0.4, { type: "triangle", vol: 0.14 * v }); break;                                        // et monster går op i røg
    case "død": [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.2, 0.3, "triangle", 0.14)); break;                                                             // man mistede alle hjerter
    case "sejr": [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.11, i === 4 ? 0.5 : 0.16, "triangle", 0.14)); break;
    case "hjerte": [784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.14, "sine", 0.14)); break;                                                                    // man får et hjerte
    case "gnask": [0, 0.13, 0.26].forEach(d => { sus(t + d, 0.07, 1400, 600, 0.16, "bandpass", 2); tone(160, t + d, 0.05, "square", 0.05, 110); }); break;              // man spiser
    case "glug": [0, 0.13, 0.26].forEach((d, i) => glid(300 + i * 50, 520 + i * 60, t + d, 0.1, { vol: 0.16 })); break;                                                 // man drikker
    case "bobl": for (let i = 0; i < 7; i++) glid(240 + Math.random() * 300, 620 + Math.random() * 500, t + i * 0.11, 0.09, { vol: 0.09 * v }); break;                // gryden bobler
    case "tryl": [659, 880, 1109, 1319, 1760].forEach((f, i) => tone(f, t + i * 0.06, 0.3, "sine", 0.08)); sus(t, 0.5, 3000, 7000, 0.05, "bandpass", 3); break;
    case "zap": tone(1400, t, 0.05, "square", 0.07 * v, 500); sus(t, 0.06, 5000, 2500, 0.07 * v, "bandpass", 2); break;                                                 // strømmen slår til
    case "klik": tone(520, t, 0.04, "square", 0.1 * v, 320); break;
    case "sus": sus(t, 0.7, 500, 2600, 0.16, "bandpass", 1); break;                                                                                                    // vinger og kost
    case "raket": sus(t, 0.5, 300, 2200, 0.24, "bandpass", 1); glid(140, 420, t, 0.45, { type: "sawtooth", vol: 0.12, filter: 800, q: 1 }); break;                      // raketstøvlerne
    case "flag": [784, 988, 1175].forEach((f, i) => tone(f, t + i * 0.07, 0.14, "square", 0.07)); break;                                                               // et checkpoint
    case "lyn": sus(t, 0.12, 7000, 2500, 0.4 * v, "highpass", 1); sus(t + 0.05, 1.6, 900, 70, 0.4 * v, "lowpass", 1); tone(60, t + 0.05, 1.2, "sine", 0.3 * v, 36); break;   // et lyn slår ned tæt på
    case "vov": for (const d of [0, 0.2]) glid(430, 250, t + d, 0.13, { type: "square", vol: 0.16 * v, filter: 900, q: 2 }); break;
    case "spind": glid(700, 900, t, 0.5, { type: "triangle", vol: 0.06 * v, vibHz: 26, vib: 30 }); break;                                                              // katten spinder
    case "ildpust": sus(t, 0.45, 600, 2600, 0.2 * v, "bandpass", 1); glid(520, 300, t, 0.3, { type: "sawtooth", vol: 0.08 * v, filter: 1200, q: 2 }); break;            // drageungen puster ild
    default: tone(500, t, 0.08, "sine", 0.15 * v, 700);
  }
}
