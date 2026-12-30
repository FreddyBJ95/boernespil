// ===== Gæt og leg =====
// Én trækker et kort og leger det, der er på. De andre gætter. Alle samler stjerner sammen.
import { BUNKER, FÆRDIGE_BILLEDER } from "./kort.js";

const $ = id => document.getElementById(id);
const TID = 60;   // sekunder, når uret er slået til

// ---------- Det, der huskes til næste gang ----------
const hent = (navn, ellers) => { try { return JSON.parse(localStorage.getItem("gaetogleg-" + navn)) ?? ellers; } catch (_) { return ellers; } };
const gem = (navn, værdi) => { try { localStorage.setItem("gaetogleg-" + navn, JSON.stringify(værdi)); } catch (_) {} };

const gemteBunker = hent("bunker", null);
let valgte = new Set(BUNKER.map(b => b.id).filter(id => !Array.isArray(gemteBunker) || gemteBunker.includes(id)));
if (!valgte.size) valgte = new Set(BUNKER.map(b => b.id));
let medUr = hent("ur", false) === true;
let stjerner = 0, bunke = [], kort = null, tilbage = 0, urTimer = 0;

// ---------- Oplæsning på dansk (tablettens egen stemme) ----------
let stemme = null;
const findStemme = () => { stemme = speechSynthesis.getVoices().find(v => /^da/i.test(v.lang)) || null; };
if ("speechSynthesis" in window) { findStemme(); speechSynthesis.onvoiceschanged = findStemme; }
function sig(tekst) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tekst);
  u.lang = "da-DK"; if (stemme) u.voice = stemme;
  u.rate = 0.9; u.pitch = 1.1;
  speechSynthesis.speak(u);
}

// ---------- Billedet på et kort: ChatGPT's billede, eller tegnet indtil det er klar ----------
function visBillede(felt, k) {
  const tegn = document.createElement("span");
  tegn.className = "tegn" + ([...k.tegn].length > 2 || k.tegn.length > 3 ? " to" : "");
  tegn.textContent = k.tegn;
  felt.replaceChildren(tegn);
  felt.dataset.kort = k.id;
  if (!FÆRDIGE_BILLEDER.has(k.id)) return;
  const img = new Image();
  img.alt = ""; img.onload = () => { if (felt.dataset.kort === k.id && felt.contains(tegn)) felt.replaceChildren(img); };   // et sent billede må ikke lande på et nyt kort
  img.src = `billeder/${k.id}.webp`;
}

// ---------- Skærmene ----------
function vis(navn) {
  for (const s of ["start", "kort", "leg", "svar"]) $("s-" + s).hidden = s !== navn;
}

// ---------- Bunkerne ----------
const mulige = () => BUNKER.filter(b => valgte.has(b.id)).flatMap(b => b.kort);
function bland(liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
for (const b of BUNKER) {
  const knap = document.createElement("button"), tegn = document.createElement("span");
  knap.className = "bunke"; tegn.textContent = b.tegn;
  knap.append(tegn, b.navn);
  knap.setAttribute("aria-pressed", valgte.has(b.id));
  knap.addEventListener("click", () => {
    if (valgte.has(b.id) && valgte.size === 1) return Effekter.fejl();   // mindst én bunke skal være tændt
    valgte.has(b.id) ? valgte.delete(b.id) : valgte.add(b.id);
    knap.setAttribute("aria-pressed", valgte.has(b.id));
    bunke = []; gem("bunker", [...valgte]); Effekter.pop();
  });
  $("bunker").appendChild(knap);
}

// ---------- Træk et kort. Alle kort kommer, før det samme kommer igen ----------
function træk() {
  stopUr();
  const forrige = kort;
  if (!bunke.length) {
    bunke = bland(mulige());
    if (bunke.at(-1) === forrige) bunke.reverse();
  }
  kort = bunke.pop();
  if (FÆRDIGE_BILLEDER.has(kort.id)) new Image().src = `billeder/${kort.id}.webp`;   // hentes, mens kortet ligger med bagsiden op
  tilbage = TID;
  $("valg").hidden = true; $("scene").hidden = false; $("hjaelp").hidden = false;
  visKort();
}

// Kortet ligger altid med bagsiden op først, så de andre kan nå at kigge væk
function visKort() {
  stopUr();
  $("kort").classList.remove("vendt");
  $("kortBillede").replaceChildren(); $("kortNavn").textContent = ""; $("kortLeg").textContent = "";
  $("kortBesked").textContent = "Kun dig må kigge! Tryk på kortet";
  $("klar").hidden = $("andet").hidden = true;
  vis("kort"); Effekter.pop();
}
$("kort").addEventListener("click", () => {
  if ($("kort").classList.contains("vendt")) return;
  visBillede($("kortBillede"), kort);
  $("kortNavn").textContent = kort.navn; $("kortLeg").textContent = kort.leg;
  $("kort").classList.add("vendt");
  $("kortBesked").textContent = "Leg det her!";
  $("klar").hidden = false; $("andet").hidden = !$("valg").hidden;   // efter hjælpen må kortet ikke byttes
  Effekter.pop();
});

// ---------- Der leges ----------
$("klar").addEventListener("click", () => { vis("leg"); Effekter.ding(); sig("Hvad er det?"); startUr(); });
$("kig").addEventListener("click", visKort);

// Hjælp til de små: fire billeder, hvor det ene er rigtigt
$("hjaelp").addEventListener("click", () => {
  const andre = bland(mulige().filter(k => k !== kort)).slice(0, 3);
  $("valg").replaceChildren(...bland([kort, ...andre]).map(k => {
    const knap = document.createElement("button"), felt = document.createElement("span");
    felt.className = "billede"; knap.setAttribute("aria-label", k.navn); knap.appendChild(felt);
    visBillede(felt, k);
    knap.addEventListener("click", () => {
      if (k === kort) return svar(true);
      knap.classList.add("forkert"); knap.disabled = true; Effekter.fejl();
    });
    return knap;
  }));
  $("valg").hidden = false; $("scene").hidden = true; $("hjaelp").hidden = true;
  Effekter.pop();
});
$("gaettet").addEventListener("click", () => svar(true));

// ---------- Svaret ----------
function svar(gættet) {
  if ($("s-leg").hidden) return;   // et dobbelttryk giver kun én stjerne
  stopUr();
  visBillede($("svarBillede"), kort);
  $("svarNavn").textContent = kort.navn;
  $("svarBesked").textContent = gættet ? "Ja! Det var" : "Tiden er gået. Det var";
  vis("svar");
  if (gættet) { $("stjerner").textContent = `⭐ ${++stjerner}`; Effekter.fest(); } else Effekter.ding();
  sig((gættet ? "Ja! Det var " : "Det var ") + kort.navn);
}

// ---------- Uret ----------
function visUr() {
  const kører = urTimer !== 0;
  $("ur").setAttribute("aria-pressed", medUr);
  $("ur").textContent = kører ? `⏱️ ${tilbage}` : "⏱️";
  $("ur").classList.toggle("snart", kører && tilbage <= 10);
}
function startUr() {
  stopUr();
  if (!medUr) return;
  urTimer = setInterval(() => { tilbage--; if (tilbage <= 0) svar(false); else visUr(); }, 1000);
  visUr();
}
function stopUr() { clearInterval(urTimer); urTimer = 0; visUr(); }
$("ur").addEventListener("click", () => {
  medUr = !medUr; gem("ur", medUr); Effekter.pop();
  if (!$("s-leg").hidden) { tilbage = TID; startUr(); } else visUr();
});

// ---------- De sidste knapper ----------
for (const id of ["traek", "andet", "naeste"]) $(id).addEventListener("click", træk);
$("bunkerKnap").addEventListener("click", () => { vis("start"); Effekter.pop(); });
visUr();
