// ===== Skrivemaskinen: skriv bogstaver og ord, og hør dem læst op =====
// To lege: ✏️ skriv selv (alt bliver læst op) og 🎯 skriv ordet (billedet viser, hvad der skal stå).
import { tegnBlok, harBlok, MATERIALER } from "./blokskrift.js";
import { TASTELYD, SEJRSLYD } from "./lyd.js";

const Effekter = window.Effekter;
const $ = id => document.getElementById(id);
const ark = $("ark"), billede = $("billede"), hjælp = $("hjælp"), tastatur = $("tastatur");

// ---------- Temaerne: hvert tema har sine egne farver, sin skrifttype og sine ord ----------
const TEMAER = {
  broekraft: {
    navn: "Broekraft", ikon: "⛏️", skrift: "blokke", point: "💎", tastelyd: "klik", sejr: "brag", gnister: ["💥", "🧨", "🔥", "💎"], farver: ["#3f9a22", "#6b6b6b", "#12a9ae", "#d99a00", "#e0400f", "#8a5a2b"],
    ord: [["KO", "🐮"], ["TNT", "🧨"], ["ILD", "🔥"], ["SNE", "❄️"], ["HUS", "🏠"], ["TOG", "🚂"], ["FÅR", "🐑"], ["TRÆ", "🌳"], ["GRIS", "🐷"],
      ["STEN", "🪨"], ["LAVA", "🌋"], ["VAND", "💧"], ["HØNE", "🐔"], ["SENG", "🛏️"], ["BOMBE", "💣"], ["HAKKE", "⛏️"], ["SVÆRD", "🗡️"], ["RAKET", "🚀"], ["ZOMBIE", "🧟"], ["DIAMANT", "💎"], ["KAMPVOGN", "🪖"]],
  },
  fart: {
    navn: "Fuld fart", ikon: "🏎️", skrift: "ild", point: "🏆", tastelyd: "motor", sejr: "vroom", gnister: ["🔥", "💨", "🏁", "⚡"],
    farver: ["#ffb020", "#ff5a1f", "#fff200", "#ff2d2d", "#ffffff"],
    ord: [["BIL", "🚗"], ["FLY", "✈️"], ["TOG", "🚂"], ["HJUL", "🛞"], ["RACER", "🏎️"], ["MOTOR", "⚙️"], ["POKAL", "🏆"], ["GRAVKO", "🚜"],
      ["POLITI", "🚓"], ["LASTBIL", "🚚"], ["BRANDBIL", "🚒"], ["MOTORCYKEL", "🏍️"], ["HELIKOPTER", "🚁"], ["MONSTERTRUCK", "🛻"]],
  },
  dino: {
    navn: "Dinoland", ikon: "🦖", skrift: "tusch", point: "🦴", tastelyd: "tramp", sejr: "brøl", gnister: ["🦴", "🌋", "🔥", "🦖"],
    farver: ["#9be03a", "#ffb020", "#ff6a3d", "#5fe0c0", "#ffe14a"],
    ord: [["HAJ", "🦈"], ["ULV", "🐺"], ["ÆG", "🥚"], ["DINO", "🦖"], ["LØVE", "🦁"], ["ØGLE", "🦎"], ["TAND", "🦷"], ["TIGER", "🐯"], ["DRAGE", "🐉"],
      ["BJØRN", "🐻"], ["SLANGE", "🐍"], ["VULKAN", "🌋"], ["GORILLA", "🦍"], ["SKORPION", "🦂"], ["KROKODILLE", "🐊"]],
  },
  rummet: {
    navn: "Rummet", ikon: "🚀", skrift: "robot", point: "👽", tastelyd: "laser", sejr: "lasere", gnister: ["⚡", "💫", "🚀", "🛸"], farver: ["#7df3ff", "#ff7df0", "#b8ff6a", "#ffe14a", "#9fb4ff"],
    ord: [["SOL", "☀️"], ["UFO", "🛸"], ["MÅNE", "🌙"], ["JORD", "🌍"], ["RAKET", "🚀"], ["ROBOT", "🤖"], ["LASER", "🔫"], ["KOMET", "☄️"], ["PLANET", "🪐"],
      ["STJERNE", "⭐"], ["RUMVÆSEN", "👽"]],
  },
  enhjoerning: {
    navn: "Enhjørning", ikon: "🦄", skrift: "haand", point: "⭐", tastelyd: "pop", sejr: "fest", gnister: ["✨", "💖", "🌈", "⭐"], farver: ["#ff4fa8", "#b04cff", "#ff8a3d", "#2bb8ff", "#ff5c7a", "#8a5cff"],
    ord: [["FE", "🧚"], ["KAT", "🐱"], ["SLOT", "🏰"], ["KAGE", "🎂"], ["KRONE", "👑"], ["HJERTE", "💖"], ["BLOMST", "🌸"], ["STJERNE", "⭐"],
      ["REGNBUE", "🌈"], ["JORDBÆR", "🍓"], ["ENHJØRNING", "🦄"], ["SOMMERFUGL", "🦋"]],
  },
};

// ---------- Skrifttyperne (alle findes på iPad i forvejen, så de virker uden net) ----------
const SKRIFTER = [
  { id: "blokke", navn: "Blokke", ikon: "🧱" },
  { id: "ild", navn: "Ild", ikon: "🔥", familie: '"DIN Condensed", "Avenir Next Condensed", "Arial Narrow", Impact, sans-serif' },
  { id: "staal", navn: "Stål", ikon: "⚔️", familie: 'Copperplate, Rockwell, "Arial Black", serif' },
  { id: "robot", navn: "Robot", ikon: "🤖", familie: 'Menlo, "Courier New", monospace' },
  { id: "rund", navn: "Rund", familie: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif' },
  { id: "tusch", navn: "Tusch", familie: '"Marker Felt", "Comic Sans MS", fantasy' },
  { id: "kridt", navn: "Kridt", familie: 'Chalkduster, "Chalkboard SE", "Comic Sans MS", cursive', farver: ["#fff", "#ffe98a", "#ffb3d1", "#a8e9ff", "#b9f5a6"] },
  { id: "haand", navn: "Håndskrift", familie: '"Bradley Hand", Noteworthy, "Segoe Print", cursive' },
  { id: "skrivemaskine", navn: "Skrivemaskine", familie: '"American Typewriter", "Courier New", monospace' },
  { id: "eventyr", navn: "Eventyr", familie: 'Papyrus, "Luminari", fantasy' },
];
const BLOKKE = Object.keys(MATERIALER);     // græs, sten, diamant … skifter fra bogstav til bogstav

// Alle ord med billede, så et ord man selv skriver, også får sit billede
const BILLEDER = new Map(Object.values(TEMAER).flatMap(t => t.ord));

// ---------- Det spillet husker ----------
const gemt = (() => { try { return JSON.parse(localStorage.getItem("skrivemaskinen")) || {}; } catch (_) { return {}; } })();
let tema = TEMAER[gemt.tema] ? gemt.tema : "broekraft";
let skrift = SKRIFTER.find(s => s.id === gemt.skrift) || SKRIFTER[0];
let leg = gemt.leg === "ord" ? "ord" : "fri";
let stjerner = gemt.stjerner || 0;
let tekst = "";          // det, der er skrevet
let mål = null;          // ordet, der skal skrives i 🎯-legen: { ord, billede }
let venter = false;      // sandt mens der fejres, så man ikke skriver videre i det gamle ord
let ure = [];            // det, der skal ske lidt efter en fejring (stoppes, hvis man skifter leg imens)
const MAX = 120;

function gem() {
  try { localStorage.setItem("skrivemaskinen", JSON.stringify({ tema, skrift: skrift.id, leg, stjerner })); } catch (_) {}
}

// ---------- Oplæsning på dansk (tablettens egen stemme) ----------
let stemme = null;
const findStemme = () => { try { stemme = speechSynthesis.getVoices().find(v => /^da/i.test(v.lang)) || null; } catch (_) {} };
if ("speechSynthesis" in window) { findStemme(); speechSynthesis.onvoiceschanged = findStemme; }

function sig(ord) {
  try {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(ord.toLowerCase());   // små bogstaver, ellers staver stemmen ordet
    if (stemme) { u.voice = stemme; u.lang = stemme.lang; } else u.lang = "da-DK";
    u.rate = 0.85; u.pitch = 1.1;
    speechSynthesis.speak(u);
  } catch (_) {}
}

// Tegn, som stemmen skal have hjælp til at sige
const NAVNE = { "!": "udråbstegn", "?": "spørgsmålstegn", ".": "punktum", ",": "komma", W: "dobbelt-v" };
const sigTegn = tegn => sig(NAVNE[tegn] || tegn);

// ---------- Tastaturet (står som et rigtigt dansk tastatur) ----------
const RÆKKER = ["1234567890", "QWERTYUIOPÅ", "ASDFGHJKLÆØ", "ZXCVBNM,.!?"];
const taster = new Map();   // tegn → knap

function lavTast(tekstPåTast, klasse, vedTryk) {
  const t = document.createElement("button");
  t.className = "tast " + (klasse || "");
  t.textContent = tekstPåTast;
  t.addEventListener("pointerdown", e => {
    e.preventDefault();
    t.classList.add("tryk");
    setTimeout(() => t.classList.remove("tryk"), 120);
    vedTryk(t);
  });
  return t;
}

function bygTastatur() {
  RÆKKER.forEach((række, nr) => {
    const r = document.createElement("div");
    r.className = "række";
    for (const tegn of række) {
      const t = lavTast(tegn, "", () => skriv(tegn));
      taster.set(tegn, t);
      r.appendChild(t);
    }
    if (nr === 3) r.appendChild(lavTast("⌫", "særlig bred", slet));
    tastatur.appendChild(r);
  });
  const bund = document.createElement("div");
  bund.className = "række";
  bund.append(lavTast("🔊", "særlig bred", læsOp), lavTast("", "mellem", mellemrum), lavTast("🗑️", "særlig bred", ryd));
  bund.lastChild.id = "ryd";
  tastatur.appendChild(bund);
}

// Et rigtigt tastatur (fx et med Bluetooth) virker også
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tegn = e.key.toUpperCase();
  if (e.key === "Backspace") slet();
  else if (e.key === "Enter") læsOp();
  else if (e.key === " ") mellemrum();
  else if (taster.has(tegn)) skriv(tegn);
  else return;
  e.preventDefault();
});

// ---------- Det, der sker, når man trykker ----------
function skriv(tegn) {
  if (venter) return;
  if (leg === "ord") return skrivIOrd(tegn);
  if (tekst.length >= MAX) return Effekter.fejl();
  tekst += tegn;
  sigTegn(tegn);
  visTekst(true);
  smæk();
}

// 🎯-legen: kun det rigtige bogstav kommer på papiret
function skrivIOrd(tegn) {
  const rigtigt = mål.ord[tekst.length];
  if (tegn !== rigtigt) {
    const t = taster.get(tegn);
    t.classList.remove("forkert"); void t.offsetWidth; t.classList.add("forkert");
    Effekter.fejl();
    return;
  }
  tekst += tegn;
  visTekst(true);
  smæk();
  if (tekst === mål.ord) klaret(); else sigTegn(tegn);
}

// Bogstavet smækker ned på papiret med temaets lyd og et par gnister
function smæk() {
  TASTELYD[TEMAER[tema].tastelyd]();
  const r = ark.querySelector(".ny")?.getBoundingClientRect();
  if (r) Effekter.stjerner(r.left + r.width / 2, r.top + r.height / 2, { antal: 3, emojis: TEMAER[tema].gnister });
}

// Hele papiret ryster
function ryst() {
  const papir = ark.parentElement;
  papir.classList.remove("ryst"); void papir.offsetWidth; papir.classList.add("ryst");
}

const ROS = ["Sejt!", "Mega sejt!", "Bum! Sådan!", "Du er en mester!", "Vildt godt!", "Fuld fart frem!"];

function klaret() {
  venter = true;
  stjerner++;
  gem();
  visStjerner();
  const r = ark.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  Effekter.fest(x, y, { farve: "#ffb020" });
  Effekter.stjerner(x, y, { antal: 16, emojis: TEMAER[tema].gnister });
  SEJRSLYD[TEMAER[tema].sejr]();
  ryst();
  const ord = mål.ord, ros = ROS[Math.floor(Math.random() * ROS.length)];
  ure = [setTimeout(() => sig(`${ord}! ${ros}`), 700), setTimeout(nytOrd, 3400)];
}

function mellemrum() {
  if (venter || leg === "ord" || !tekst || tekst.endsWith(" ")) return;
  const ord = sidsteOrd();
  tekst += " ";
  Effekter.ding();
  if (ord) sig(ord);
  visBillede(ord);
  visTekst(false);
}

function slet() {
  if (venter || leg === "ord" || !tekst) return;
  tekst = tekst.slice(0, -1);
  Effekter.pop();
  visTekst(false);
}

// 🔊 læser det hele op (eller siger ordet igen i 🎯-legen)
function læsOp() {
  if (leg === "ord") return sig(mål.ord);
  if (!tekst.trim()) return sig("Skriv noget, så læser jeg det op");
  sig(tekst);
  visBillede(sidsteOrd());
  ark.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 500 });
}

// 🗑️ tømmer papiret (i 🎯-legen springer den til et nyt ord)
function ryd() {
  if (venter) return;
  if (leg === "ord") return nytOrd();
  tekst = "";
  try { speechSynthesis.cancel(); } catch (_) {}
  visTekst(false);
}

const sidsteOrd = () => tekst.trim().split(" ").pop().replace(/[^A-ZÆØÅ0-9]/g, "");

// Kender vi ordet, hopper dets billede op fra papiret
function visBillede(ord) {
  const b = BILLEDER.get(ord);
  if (!b) return;
  const r = ark.getBoundingClientRect();
  Effekter.tekstPop(r.left + r.width / 2, r.top + r.height / 2, b, { s: 110 });
  Effekter.stjerner(r.left + r.width / 2, r.top + r.height / 2, { antal: 8 });
}

// ---------- 🎯-legen: find et nyt ord ----------
function nytOrd() {
  venter = false;
  ure.forEach(clearTimeout);
  // Korte ord først; jo flere stjerner, jo længere ord kan der komme
  const længde = 3 + Math.floor(stjerner / 3);
  let mulige = TEMAER[tema].ord.filter(([ord]) => ord.length <= længde && ord !== mål?.ord);
  if (!mulige.length) mulige = TEMAER[tema].ord.filter(([ord]) => ord !== mål?.ord);
  const [ord, b] = mulige[Math.floor(Math.random() * mulige.length)];
  mål = { ord, billede: b };
  tekst = "";
  visTekst(false);
  sig(`Skriv ${ord}`);
}

// ---------- Papiret tegnes ----------
function lavTegn(tegn, nr) {
  if (tegn === " ") { const m = document.createElement("span"); m.className = "tegn mellemrum"; return m; }
  if (skrift.id === "blokke" && harBlok(tegn)) {
    const b = document.createElement("img");
    b.className = "tegn"; b.alt = tegn; b.draggable = false;
    b.src = tegnBlok(tegn, BLOKKE[nr % BLOKKE.length]);
    return b;
  }
  const s = document.createElement("span");
  const farver = skrift.farver || TEMAER[tema].farver;
  s.className = "tegn"; s.textContent = tegn; s.style.color = farver[nr % farver.length];
  return s;
}

function visTekst(nyt) {
  const alt = leg === "ord" ? mål.ord : tekst;
  ark.textContent = "";
  let ord = null;
  [...alt].forEach((tegn, nr) => {
    const el = lavTegn(tegn, nr);
    if (nr > tekst.length) el.classList.add("skygge");
    if (nr === tekst.length) el.classList.add("skygge", "næste");
    if (nyt && nr === tekst.length - 1) el.classList.add("ny");
    if (tegn === " ") { ark.appendChild(el); ord = null; return; }
    if (!ord) { ord = document.createElement("div"); ord.className = "ord"; ark.appendChild(ord); }
    ord.appendChild(el);
  });
  if (leg === "fri") {                       // den blinkende streg viser, hvor næste bogstav kommer
    const m = document.createElement("span");
    m.className = "markør";
    (ord || ark).appendChild(m);
  }
  billede.textContent = leg === "ord" ? mål.billede : "";
  hjælp.textContent = leg === "fri" && !tekst ? "Tryk på bogstaverne — jeg læser dem op! 🔊" : "";
  tilpasStørrelse();
  visNæsteTast();
}

// Bogstaverne er så store som muligt, men bliver mindre, når papiret er fyldt
function tilpasStørrelse() {
  let størrelse = Math.min(ark.parentElement.clientHeight * 0.55, 150);
  ark.style.fontSize = størrelse + "px";
  // højden af alle linjerne tilsammen: fra toppen af det første tegn til bunden af det sidste
  const fylder = () => ark.lastElementChild.getBoundingClientRect().bottom - ark.firstElementChild.getBoundingClientRect().top;
  // et ord må ikke være bredere end papiret
  const forBredt = () => [...ark.querySelectorAll(".ord")].some(o => o.scrollWidth > ark.clientWidth);
  ark.classList.remove("bryd");
  while (størrelse > 22 && ark.firstElementChild && (forBredt() || fylder() > ark.clientHeight - 30)) {
    størrelse *= 0.9;
    ark.style.fontSize = størrelse + "px";
  }
  if (forBredt()) ark.classList.add("bryd");
}

// I 🎯-legen lyser den tast, der skal trykkes på
function visNæsteTast() {
  taster.forEach(t => t.classList.remove("vis"));
  if (leg === "ord" && !venter) taster.get(mål.ord[tekst.length])?.classList.add("vis");
}

function visStjerner() { $("stjerner").textContent = TEMAER[tema].point + " " + stjerner; }

// ---------- Knapperne i toppen ----------
function vælgLeg(ny) {
  leg = ny; venter = false; tekst = "";
  ure.forEach(clearTimeout);
  $("leg-fri").classList.toggle("valgt", leg === "fri");
  $("leg-ord").classList.toggle("valgt", leg === "ord");
  $("ryd").textContent = leg === "ord" ? "⏭️" : "🗑️";
  gem();
  if (leg === "ord") nytOrd(); else { mål = null; visTekst(false); }
}

function vælgTema(nyt, medSkrift) {
  tema = nyt;
  document.body.dataset.tema = tema;
  document.querySelectorAll("[data-vælg-tema]").forEach(k => k.classList.toggle("valgt", k.dataset.vælgTema === tema));
  visStjerner();
  if (medSkrift) vælgSkrift(SKRIFTER.find(s => s.id === TEMAER[tema].skrift));
  gem();
}

function vælgSkrift(ny) {
  skrift = ny;
  document.body.dataset.skrift = skrift.id;
  ark.style.fontFamily = skrift.familie || "";
  const knap = $("skrift");
  knap.textContent = skrift.ikon || "Aa";
  knap.style.fontFamily = skrift.familie || "";
  gem();
}

function bygTop() {
  for (const [id, t] of Object.entries(TEMAER)) {
    const k = document.createElement("button");
    k.className = "knap"; k.textContent = t.ikon; k.dataset.vælgTema = id; k.setAttribute("aria-label", t.navn);
    k.addEventListener("click", () => {
      vælgTema(id, true);
      sig(t.navn);
      if (leg === "ord") nytOrd(); else visTekst(false);
    });
    $("temaer").appendChild(k);
  }
  $("leg-fri").addEventListener("click", () => { vælgLeg("fri"); sig("Skriv selv"); });
  $("leg-ord").addEventListener("click", () => vælgLeg("ord"));
  $("skrift").addEventListener("click", () => {
    vælgSkrift(SKRIFTER[(SKRIFTER.indexOf(skrift) + 1) % SKRIFTER.length]);
    sig(skrift.navn);
    visTekst(false);
  });
}

// ---------- Start ----------
bygTastatur();
bygTop();
vælgTema(tema, false);
vælgSkrift(skrift);
visStjerner();
vælgLeg(leg);
addEventListener("resize", () => visTekst(false));
