// ===== Skrivemaskinen: skriv bogstaver og ord, og hør dem læst op =====
// Tre lege: ✏️ skriv selv (alt bliver læst op), 🎯 skriv ordet (billedet viser, hvad der skal stå)
// og 🔎 find bogstavet (stemmen siger et bogstav, og man finder det på tastaturet).
import { tegnBlok, harBlok, MATERIALER } from "./blokskrift.js";
import { TASTELYD, SEJRSLYD } from "./lyd.js";
import { TEMAER, SKRIFTER, EKSTRA, TRYLLEORD } from "./ord.js";

const Effekter = window.Effekter;
const $ = id => document.getElementById(id);
const ark = $("ark"), billede = $("billede"), hjælp = $("hjælp"), tastatur = $("tastatur");
const BLOKKE = Object.keys(MATERIALER);     // græs, sten, diamant … skifter fra bogstav til bogstav
const tilfældigFra = liste => liste[Math.floor(Math.random() * liste.length)];

// Alle ord med billede, så et ord man selv skriver, også får sit billede
const ALLE_ORD = [...Object.values(TEMAER).flatMap(t => t.ord), ...EKSTRA];
const BILLEDER = new Map(ALLE_ORD);
// Ordene sorteret efter første bogstav: "B som i BIL" i 🔎-legen
const ORD_MED = new Map();
for (const par of ALLE_ORD) ORD_MED.set(par[0][0], [...(ORD_MED.get(par[0][0]) || []), par]);

// ---------- Det spillet husker ----------
const gemt = (() => { try { return JSON.parse(localStorage.getItem("skrivemaskinen")) || {}; } catch (_) { return {}; } })();
let tema = TEMAER[gemt.tema] ? gemt.tema : "broekraft";
let skrift = SKRIFTER.find(s => s.id === gemt.skrift) || SKRIFTER[0];
let leg = ["fri", "ord", "find"].includes(gemt.leg) ? gemt.leg : "fri";
let stjerner = gemt.stjerner || 0;
let små = !!gemt.små;                         // vises bogstaverne som små (abc) eller store (ABC)?
const fundne = new Set(gemt.fundne || []);    // klistermærkebogen: de ord, man har skrevet
let tekst = "";          // det, der er skrevet
let mål = null;          // opgaven i 🎯 og 🔎: { ord, billede } og i 🔎 også { tegn, forsøg, fundet }
let venter = false;      // sandt mens der fejres, så man ikke skriver videre i den gamle opgave
let ure = [];            // det, der skal ske lidt efter en fejring (stoppes, hvis man skifter leg imens)
const MAX = 120;

function gem() {
  try {
    localStorage.setItem("skrivemaskinen", JSON.stringify({ tema, skrift: skrift.id, leg, stjerner, små, fundne: [...fundne] }));
  } catch (_) {}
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
const navn = tegn => NAVNE[tegn] || tegn;
const sigTegn = tegn => sig(navn(tegn));

// ---------- Tastaturet (står som et rigtigt dansk tastatur) ----------
const RÆKKER = ["1234567890", "QWERTYUIOPÅ", "ASDFGHJKLÆØ", "ZXCVBNM,.!?"];
const taster = new Map();   // tegn → knap
const vist = tegn => små ? tegn.toLowerCase() : tegn;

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
      t.dataset.tegn = tegn;
      taster.set(tegn, t);
      r.appendChild(t);
    }
    if (nr === 3) r.appendChild(lavTast("⌫", "særlig bred", slet));
    tastatur.appendChild(r);
  });
  const bund = document.createElement("div");
  bund.className = "række";
  bund.append(lavTast("🔊", "særlig bred", læsOp), lavTast("", "mellem", mellemrum), lavTast("🗑️", "særlig bred", ryd));
  bund.children[1].id = "mellemrum";
  bund.lastChild.id = "ryd";
  tastatur.appendChild(bund);
}

// Et rigtigt tastatur (fx et med Bluetooth) virker også
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if ($("panel").classList.contains("vis")) { if (e.key === "Escape") lukPanel(); return; }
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
  if (leg === "find") return skrivIFind(tegn);
  if (tekst.length >= MAX) return Effekter.fejl();
  tekst += tegn;
  sigTegn(tegn);
  visTekst(true);
  smæk();
}

// En forkert tast ryster lidt
function forkertTast(tegn) {
  const t = taster.get(tegn);
  t.classList.remove("forkert"); void t.offsetWidth; t.classList.add("forkert");
  Effekter.fejl();
}

// 🎯-legen: kun det rigtige bogstav kommer på papiret
function skrivIOrd(tegn) {
  if (tegn !== mål.ord[tekst.length]) return forkertTast(tegn);
  tekst += tegn;
  visTekst(true);
  smæk();
  if (tekst === mål.ord) klaret(); else sigTegn(tegn);
}

// 🔎-legen: stemmen har sagt et bogstav — er det den rigtige tast?
function skrivIFind(tegn) {
  if (tegn !== mål.tegn) {
    mål.forsøg++;                              // første fejl viser bogstavet på papiret, anden fejl lyser tasten op
    forkertTast(tegn);
    sig(`Det var ${navn(tegn)}. Find ${navn(mål.tegn)}`);
    return visTekst(false);
  }
  mål.fundet = true; venter = true;
  givPoint();
  visTekst(true);
  smæk();
  Effekter.ding();
  const { x, y } = midtPåArket();
  Effekter.stjerner(x, y, { antal: 12, emojis: TEMAER[tema].gnister });
  sig(`${navn(tegn)} som i ${mål.ord}`);
  ure = [setTimeout(nyOpgave, 3400)];
}

function givPoint() { stjerner++; gem(); visStjerner(); }

function midtPåArket() {
  const r = ark.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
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

// 🎯-legen: hele ordet er skrevet
function klaret() {
  venter = true;
  givPoint();
  const { x, y } = midtPåArket();
  Effekter.fest(x, y, { farve: "#ffb020" });
  Effekter.stjerner(x, y, { antal: 16, emojis: TEMAER[tema].gnister });
  SEJRSLYD[TEMAER[tema].sejr]();
  ryst();
  const ord = mål.ord, nyt = saml(ord);
  const ros = nyt ? "Et nyt klistermærke!" : tilfældigFra(ROS);
  ure = [setTimeout(() => sig(`${ord}! ${ros}`), 700), setTimeout(nyOpgave, 3400)];
}

function mellemrum() {
  if (venter || leg !== "fri" || !tekst || tekst.endsWith(" ")) return;
  const ord = sidsteOrd();
  tekst += " ";
  Effekter.ding();
  if (ord) sig(ord);
  visBillede(ord);
  visTekst(false);
}

function slet() {
  if (venter || leg !== "fri" || !tekst) return;
  tekst = tekst.slice(0, -1);
  Effekter.pop();
  visTekst(false);
}

// 🔊 læser det hele op (eller siger opgaven igen i 🎯 og 🔎)
function læsOp() {
  if (leg === "ord") return sig(mål.ord);
  if (leg === "find") return sig(mål.fundet ? mål.ord : `Find ${navn(mål.tegn)}`);
  if (!tekst.trim()) return sig("Skriv noget, så læser jeg det op");
  sig(tekst);
  if (!tekst.endsWith(" ")) visBillede(sidsteOrd());
  ark.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 500 });
}

// 🗑️ tømmer papiret (i 🎯 og 🔎 springer den til en ny opgave)
function ryd() {
  if (venter) return;
  if (leg !== "fri") return nyOpgave();
  tekst = "";
  try { speechSynthesis.cancel(); } catch (_) {}
  visTekst(false);
}

const sidsteOrd = () => tekst.trim().split(" ").pop().replace(/[^A-ZÆØÅ0-9]/g, "");

// Kender vi ordet, hopper dets billede op fra papiret — og trylleord giver lyd og rystelser
function visBillede(ord) {
  const b = BILLEDER.get(ord);
  if (!b) return;
  const { x, y } = midtPåArket();
  Effekter.tekstPop(x, y, b, { s: 110 });
  Effekter.stjerner(x, y, { antal: 8 });
  saml(ord);
  const tryl = TRYLLEORD[ord];
  if (tryl) { SEJRSLYD[tryl](); ryst(); Effekter.stjerner(x, y, { antal: 10, emojis: [b, "💥", "✨"] }); }
}

// ---------- Klistermærkebogen ----------
// Lægger ordet i bogen. Giver sandt tilbage, hvis det er et nyt klistermærke.
function saml(ord) {
  if (fundne.has(ord) || !BILLEDER.has(ord)) return false;
  fundne.add(ord);
  gem();
  const r = $("bog").getBoundingClientRect();
  Effekter.tekstPop(r.left + r.width / 2, r.bottom + 30, BILLEDER.get(ord), { s: 50 });
  $("bog").animate([{ transform: "scale(1)" }, { transform: "scale(1.5) rotate(-12deg)" }, { transform: "scale(1)" }], { duration: 600 });
  return true;
}

// ---------- En ny opgave i 🎯 eller 🔎 ----------
function nyOpgave() {
  venter = false;
  ure.forEach(clearTimeout);
  tekst = "";
  if (leg === "ord") nytOrd();
  if (leg === "find") nytBogstav();
  visTekst(false);
}

function nytOrd() {
  // Korte ord først; jo flere point, jo længere ord kan der komme
  const længde = 3 + Math.floor(stjerner / 3);
  let mulige = TEMAER[tema].ord.filter(([ord]) => ord.length <= længde && ord !== mål?.ord);
  if (!mulige.length) mulige = TEMAER[tema].ord.filter(([ord]) => ord !== mål?.ord);
  const [ord, b] = tilfældigFra(mulige);
  mål = { ord, billede: b };
  sig(`Skriv ${ord}`);
}

function nytBogstav() {
  const tegn = tilfældigFra([...ORD_MED.keys()].filter(b => b !== mål?.tegn));
  const iTemaet = TEMAER[tema].ord.filter(([ord]) => ord[0] === tegn && ord.length > 1);      // helst et ord fra det tema, man er i
  const alle = iTemaet.length ? iTemaet : ORD_MED.get(tegn);
  const lange = alle.filter(([ord]) => ord.length > 1);                       // "Ø som i ØGLE" er bedre end "Ø som i Ø"
  const [ord, b] = tilfældigFra(lange.length ? lange : alle);
  mål = { tegn, ord, billede: b, forsøg: 0, fundet: false };
  sig(`Find ${navn(tegn)}`);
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
  s.className = "tegn"; s.textContent = vist(tegn); s.style.color = farver[nr % farver.length];
  return s;
}

// Hvad står der på papiret, og hvor mange af tegnene er skrevet (resten er skygger)?
function påPapiret() {
  if (leg === "fri") return { alt: tekst, skrevet: tekst.length };
  if (leg === "ord") return { alt: mål.ord, skrevet: tekst.length };
  if (mål.fundet) return { alt: mål.ord, skrevet: mål.ord.length };
  return { alt: mål.forsøg ? mål.tegn : "?", skrevet: 0 };
}

function visTekst(nyt) {
  const { alt, skrevet } = påPapiret();
  const nyNr = leg === "find" ? 0 : skrevet - 1;        // det tegn, der lige er kommet til
  ark.textContent = "";
  let ord = null;
  [...alt].forEach((tegn, nr) => {
    const el = lavTegn(tegn, nr);
    if (nr > skrevet) el.classList.add("skygge");
    if (nr === skrevet) el.classList.add("skygge", "næste");
    if (nyt && nr === nyNr) el.classList.add("ny");
    if (leg === "find" && mål.fundet && nr > 0) el.classList.add("resten");
    if (tegn === " ") { ark.appendChild(el); ord = null; return; }
    if (!ord) { ord = document.createElement("div"); ord.className = "ord"; ark.appendChild(ord); }
    ord.appendChild(el);
  });
  if (leg === "fri") {                       // den blinkende streg viser, hvor næste bogstav kommer
    const m = document.createElement("span");
    m.className = "markør";
    (ord || ark).appendChild(m);
  }
  billede.textContent = leg === "ord" || (leg === "find" && mål.fundet) ? mål.billede : leg === "find" ? "🔎" : "";
  hjælp.textContent = leg === "fri" && !tekst ? "Tryk på bogstaverne — jeg læser dem op! 🔊"
    : leg === "find" && !mål.fundet ? "Lyt godt efter — hvor er bogstavet? 🔊" : "";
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

// Den tast, der skal trykkes på, lyser: altid i 🎯, og i 🔎 efter to forkerte forsøg
function visNæsteTast() {
  taster.forEach(t => t.classList.remove("vis"));
  if (venter) return;
  if (leg === "ord") taster.get(mål.ord[tekst.length])?.classList.add("vis");
  if (leg === "find" && mål.forsøg >= 2) taster.get(mål.tegn).classList.add("vis");
}

function visStjerner() { $("stjerner").textContent = TEMAER[tema].point + " " + stjerner; }

// ---------- Valgene: leg, tema, skrifttype og store/små bogstaver ----------
function vælgLeg(ny) {
  leg = ny;
  for (const l of ["fri", "ord", "find"]) $("leg-" + l).classList.toggle("valgt", leg === l);
  $("ryd").textContent = leg === "fri" ? "🗑️" : "⏭️";
  gem();
  mål = null;
  nyOpgave();
}

function vælgTema(nyt, medSkrift) {
  tema = nyt;
  document.body.dataset.tema = tema;
  $("tema").textContent = TEMAER[tema].ikon;
  visStjerner();
  if (medSkrift) vælgSkrift(SKRIFTER.find(s => s.id === TEMAER[tema].skrift));
  gem();
}

function vælgSkrift(ny) {
  ark.classList.remove("s-" + skrift.id);
  skrift = ny;
  ark.classList.add("s-" + skrift.id);
  document.body.dataset.skrift = skrift.id;
  ark.style.fontFamily = skrift.familie || "";
  $("skrift").textContent = skrift.ikon;
  gem();
}

function vælgStørrelse(nySmå) {
  små = nySmå;
  $("store").textContent = små ? "abc" : "ABC";
  taster.forEach((t, tegn) => { t.textContent = vist(tegn); });
  gem();
}

// ---------- Panelet: vælg tema, vælg skrifttype og klistermærkebogen ----------
function åbnPanel(titel, byg) {
  $("panel-titel").textContent = titel;
  const indhold = $("panel-indhold");
  indhold.textContent = "";
  byg(indhold);
  indhold.scrollTop = 0;
  $("panel").classList.add("vis");
}
function lukPanel() { $("panel").classList.remove("vis"); }

function lavKort(valgt, vedTryk) {
  const k = document.createElement("button");
  k.className = "kort" + (valgt ? " valgt" : "");
  k.addEventListener("click", vedTryk);
  return k;
}
function lavDel(klasse, tekstIDel) {
  const d = document.createElement("div");
  d.className = klasse; d.textContent = tekstIDel;
  return d;
}

function visTemaer() {
  åbnPanel("Vælg tema", indhold => {
    const gitter = lavDel("gitter", "");
    for (const [id, t] of Object.entries(TEMAER)) {
      const k = lavKort(id === tema, () => {
        vælgTema(id, true);
        lukPanel();
        if (leg === "fri") { visTekst(false); sig(t.navn); } else { mål = null; nyOpgave(); }
      });
      k.dataset.tema = id;
      k.append(lavDel("stort", t.ikon), lavDel("lille", t.navn));
      gitter.appendChild(k);
    }
    indhold.appendChild(gitter);
  });
}

// En lille prøve på skrifttypen: A B C
function lavPrøve(s) {
  const prøve = lavDel("prøve s-" + s.id, "");
  prøve.style.fontFamily = s.familie || "";
  [..."ABC"].forEach((tegn, nr) => {
    if (s.id === "blokke") {
      const b = document.createElement("img");
      b.className = "tegn"; b.alt = tegn; b.src = tegnBlok(tegn, BLOKKE[nr]);
      return prøve.appendChild(b);
    }
    const t = document.createElement("span");
    t.className = "tegn"; t.textContent = vist(tegn); t.style.color = (s.farver || ["#e8472b", "#1c7fd6", "#1f9d4d"])[nr];
    prøve.appendChild(t);
  });
  return prøve;
}

function visSkrifter() {
  åbnPanel("Vælg skrifttype", indhold => {
    const gitter = lavDel("gitter", "");
    for (const s of SKRIFTER) {
      const k = lavKort(s === skrift, () => { vælgSkrift(s); lukPanel(); sig(s.navn); visTekst(false); });
      if (s.id === "kridt") k.classList.add("tavle");
      k.append(lavPrøve(s), lavDel("lille", s.ikon + " " + s.navn));
      gitter.appendChild(k);
    }
    indhold.appendChild(gitter);
  });
}

// Bogen viser alle ordene. Dem, man har skrevet, er klistermærker; resten er spørgsmålstegn.
function visBog() {
  åbnPanel(`Klistermærker: ${fundne.size} af ${BILLEDER.size}`, indhold => {
    const sider = [...Object.values(TEMAER).map(t => [t.ikon + " " + t.navn, t.ord]), ["🎁 Hemmelige ord", EKSTRA]];
    for (const [titel, ord] of sider) {
      indhold.appendChild(lavDel("side-titel", `${titel} — ${ord.filter(([o]) => fundne.has(o)).length} af ${ord.length}`));
      const side = lavDel("maerker", "");
      for (const [o, b] of ord) {
        const har = fundne.has(o);
        const m = lavKort(false, () => { if (har) sig(o); else Effekter.fejl(); });
        m.className = "maerke" + (har ? "" : " mangler");
        m.append(lavDel("stort", har ? b : "❔"), lavDel("lille", har ? vist(o) : "?"));
        side.appendChild(m);
      }
      indhold.appendChild(side);
    }
  });
}

function bygTop() {
  $("leg-fri").addEventListener("click", () => { vælgLeg("fri"); sig("Skriv selv"); });
  $("leg-ord").addEventListener("click", () => vælgLeg("ord"));
  $("leg-find").addEventListener("click", () => vælgLeg("find"));
  $("tema").addEventListener("click", visTemaer);
  $("skrift").addEventListener("click", visSkrifter);
  $("store").addEventListener("click", () => { vælgStørrelse(!små); sig(små ? "Små bogstaver" : "Store bogstaver"); visTekst(false); });
  $("bog").addEventListener("click", visBog);
  $("panel-luk").addEventListener("click", lukPanel);
  $("panel").addEventListener("click", e => { if (e.target === $("panel")) lukPanel(); });
}

// ---------- Start ----------
bygTastatur();
bygTop();
vælgTema(tema, false);
vælgSkrift(skrift);
vælgStørrelse(små);
vælgLeg(leg);
addEventListener("resize", () => visTekst(false));
