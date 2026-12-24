// ===== Skrivemaskinens seje lyde: brag, laser, motor og dinobrøl — alle lavet med kode =====
const lydkort = () => window.Effekter.audio();

// En tone, der glider fra én højde til en anden og dør ud
function tone(form, fra, til, tid, styrke, forsinket = 0) {
  const a = lydkort(), n = a.currentTime + forsinket, o = a.createOscillator(), g = a.createGain();
  o.type = form;
  o.frequency.setValueAtTime(fra, n);
  o.frequency.exponentialRampToValueAtTime(til, n + tid);
  g.gain.setValueAtTime(styrke, n);
  g.gain.exponentialRampToValueAtTime(0.001, n + tid);
  o.connect(g); g.connect(a.destination);
  o.start(n); o.stop(n + tid);
}

// Sus (hvid støj) gennem et filter: bruges til brag og tramp
function sus(tid, styrke, filterHz) {
  const a = lydkort(), n = a.currentTime;
  const buffer = a.createBuffer(1, Math.floor(a.sampleRate * tid), a.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const kilde = a.createBufferSource(), filter = a.createBiquadFilter(), g = a.createGain();
  kilde.buffer = buffer; filter.type = "lowpass"; filter.frequency.value = filterHz; g.gain.value = styrke;
  kilde.connect(filter); filter.connect(g); g.connect(a.destination);
  kilde.start(n);
}

// Lyden, når man trykker på en tast
export const TASTELYD = {
  klik: () => { tone("square", 320, 140, 0.06, 0.12); sus(0.05, 0.25, 1800); },          // en blok, der sættes
  laser: () => tone("sawtooth", 1400, 220, 0.14, 0.1),                                    // pju!
  motor: () => tone("sawtooth", 90, 190, 0.13, 0.16),                                     // et lille gasstød
  tramp: () => { tone("sine", 130, 45, 0.2, 0.4); sus(0.12, 0.3, 500); },                 // et dinotrin
  pop: () => window.Effekter.pop(),
};

// Lyden, når et helt ord er skrevet
export const SEJRSLYD = {
  brag: () => { sus(0.9, 0.9, 900); tone("sine", 110, 28, 0.7, 0.7); },                   // TNT!
  lasere: () => [0, 0.12, 0.24].forEach(f => tone("sawtooth", 1800, 160, 0.2, 0.12, f)),
  vroom: () => { tone("sawtooth", 70, 260, 0.45, 0.25); tone("sawtooth", 260, 80, 0.5, 0.22, 0.45); sus(0.9, 0.2, 600); },
  brøl: () => { tone("sawtooth", 140, 60, 0.9, 0.3); tone("square", 95, 45, 0.9, 0.18); sus(0.9, 0.5, 400); },
  prut: () => { tone("sawtooth", 130, 60, 0.5, 0.35); tone("square", 75, 50, 0.45, 0.2, 0.05); },   // hi hi
  fest: () => {},
};
