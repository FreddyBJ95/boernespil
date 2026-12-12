import { verdensvalg, størrelsestekst, baneFor } from "./verdensvalg.js";

// Panelet bruger textContent til verdensnavne og viser aldrig indtastninger som HTML.
const $ = s => document.querySelector(s);
let token, sidsteAdresser = "", sidsteVerdener = "", sidsteCertifikater = "", sidsteNetstatus = "", lukket = false;
const figurer = { gris: "🐷", ko: "🐮", faar: "🐑", hone: "🐔", fro: "🐸", and: "🦆", snegl: "🐌", zombie: "🧟" };
const tekst = (tag, indhold) => { const e = document.createElement(tag); e.textContent = indhold; return e; };
const DØGNVALG = [["dag", "☀️ Dag"], ["aften", "🌇 Aften"], ["nat", "🌙 Nat"], ["cyklus", "🔄 Går rundt"]];
const himmel = bane => `--himmel1:${bane.himmel?.[0] || "#4a9df5"};--himmel2:${bane.himmel?.[1] || "#cde8ff"}`;

// Banerne: et kort for hver verdenstype med et eksempel set ovenfra. Brug spillets opskrifter,
// så nye verdener kommer med, og skjulte verdener altid udelades. Den skjulte liste bærer formularens værdi.
const typer = $("#opret [name=type]");
typer.replaceChildren(...verdensvalg().map(v => {
  const e = tekst("option", `${v.ikon} ${v.navn}`); e.value = v.id; return e;
}));
const banekort = verdensvalg().map(v => {
  const kort = document.createElement("button"), top = document.createElement("span"), billede = document.createElement("img");
  kort.type = "button"; kort.className = "bane"; top.className = "himmel";
  kort.setAttribute("style", himmel(v)); kort.setAttribute("aria-pressed", "false");
  billede.src = `/api/eksempelkort?type=${encodeURIComponent(v.id)}`; billede.alt = ""; billede.loading = "lazy";
  billede.width = billede.height = 128;
  top.append(billede);
  kort.append(top, tekst("b", `${v.ikon} ${v.navn}`), tekst("small", v.tekst || ""));
  kort.onclick = () => { typer.value = v.id; visValg(); };
  return { type: v.id, kort };
});
$("#typekort").replaceChildren(...banekort.map(b => b.kort));

// Verdener uden kanter (Den uendelige verden, Frostlandet) har ingen størrelse at vælge
const udenKanterType = type => baneFor(type).uendelig === true;

// Vis det valgte kort, og skjul størrelsen ved verdener uden kanter
function visValg() {
  for (const { type, kort } of banekort) kort.setAttribute("aria-pressed", String(type === typer.value));
  const uendelig = udenKanterType(typer.value);
  $("#størrelse").hidden = uendelig;
  $("#opret [name=bredde]").disabled = uendelig;
  $("#uden-kanter").hidden = !uendelig;
}
typer.onchange = visValg;
visValg();

async function handling(navn, data) {
  const svar = await fetch(`/api/${navn}`, { method: "POST", headers: { "content-type": "application/json", "x-broekraft-token": token }, body: JSON.stringify(data) });
  const b = await svar.json();
  if (!svar.ok) throw new Error(b.fejl || "Handlingen mislykkedes");
  return b;
}

function knap(navn, opgave) {
  const e = tekst("button", navn);
  e.onclick = async () => {
    e.disabled = true;
    try { await opgave(); await opdater(); }
    catch (fejl) { $("#besked").textContent = fejl.message; }
    finally { e.disabled = false; }
  };
  return e;
}

// Kortene over verdenerne genbruges mellem opdateringer, så de ikke blinker; startede verdener tegnes igen hvert 15. sekund
const kortBilleder = new Map();
let sidsteKort = Date.now();
const kortAdresse = id => `/api/kort?id=${encodeURIComponent(id)}&t=${Date.now()}`;
function kortFor(v) {
  let k = kortBilleder.get(v.id);
  if (!k) {
    const billede = document.createElement("img"), ramme = document.createElement("button");
    billede.src = kortAdresse(v.id); billede.alt = `Kort over ${v.navn}`; billede.width = billede.height = 128;
    ramme.type = "button"; ramme.className = "kort"; ramme.title = "Se kortet i stor størrelse";
    ramme.append(billede);
    k = { ramme, billede }; kortBilleder.set(v.id, k);
  }
  k.startet = v.startet; k.navn = v.navn;
  k.ramme.setAttribute("style", himmel(baneFor(v.type)));
  k.ramme.onclick = () => visStortKort(v.id);
  return k.ramme;
}
function opfriskKort() {
  if (Date.now() - sidsteKort < 15000) return;
  sidsteKort = Date.now();
  for (const [id, k] of kortBilleder) if (k.startet) k.billede.src = kortAdresse(id);
}
// Stort kort i et vindue oven på panelet
function visStortKort(id) {
  const k = kortBilleder.get(id), vindue = $("#kortvindue");
  if (!k || !vindue?.showModal) return;
  $("#kortTitel").textContent = `🗺️ ${k.navn}`;
  $("#kortStort").src = kortAdresse(id); $("#kortStort").alt = `Kort over ${k.navn}`;
  vindue.showModal();
}

function visVerdener(liste) {
  const nøgle = JSON.stringify(liste);
  if (nøgle === sidsteVerdener) return;
  sidsteVerdener = nøgle; $("#verdener").replaceChildren();
  for (const [id] of kortBilleder) if (!liste.some(v => v.id === id)) kortBilleder.delete(id);
  for (const v of liste) {
    const e = document.createElement("article"), indhold = document.createElement("div"), bane = baneFor(v.type);
    e.className = "verden"; indhold.className = "indhold";
    const baneTekst = tekst("p", `${bane.ikon} ${bane.navn}`); baneTekst.className = "banenavn";
    indhold.append(baneTekst, tekst("h3", v.navn), tekst("p", `${størrelsestekst(v)} · ${v.spillere}/${v.maksSpillere} spillere · ${v.startet ? "Startet" : "Stoppet"}`));
    const mærkat = tekst("label", "🎤 Må tale sammen "), kontakt = document.createElement("input");
    mærkat.className = "flueben"; kontakt.type = "checkbox"; kontakt.checked = v.stemmer === true;
    kontakt.onchange = async () => {
      kontakt.disabled = true;
      try { await handling("stemmer", { id: v.id, til: kontakt.checked }); await opdater(); }
      catch (fejl) { kontakt.checked = v.stemmer === true; $("#besked").textContent = fejl.message; }
      finally { kontakt.disabled = false; }
    };
    mærkat.append(kontakt); indhold.append(mærkat, døgnvælger(v));
    const knapper = document.createElement("div"); knapper.className = "knapper";
    knapper.append(knap(v.startet ? "Stop" : "Start", () => handling(v.startet ? "stop" : "start", { id: v.id })));
    knapper.append(knap("Backup", async () => { const b = await handling("backup", { id: v.id }); $("#besked").textContent = `Backup gemt i:\n${b.mappe}`; }));
    knapper.append(knap("Slet", async () => {
      if (!confirm(`Vil du slette ${v.navn}?`)) return;
      if (prompt("Sletningen kan ikke fortrydes. Skriv SLET for at bekræfte igen.") !== "SLET") return;
      await handling("slet", { id: v.id, bekræft: v.id, bekræftIgen: "SLET" });
    }));
    indhold.append(knapper);
    e.append(kortFor(v), indhold);
    $("#verdener").append(e);
  }
  if (!liste.length) $("#verdener").append(tekst("p", "Opret den første verden ovenfor."));
}

// Døgnet for hele verdenen: tablets i verdenen skifter med det samme, og valget huskes
function døgnvælger(v) {
  const gruppe = document.createElement("div");
  gruppe.className = "døgn"; gruppe.setAttribute("role", "group"); gruppe.setAttribute("aria-label", `Døgn i ${v.navn}`);
  gruppe.append(tekst("span", "Døgn:"));
  for (const [tilstand, navn] of DØGNVALG) {
    const b = tekst("button", navn);
    b.type = "button"; b.setAttribute("aria-pressed", String(v.døgn === tilstand));
    b.onclick = async () => {
      const knapper = gruppe.querySelectorAll("button");
      for (const k of knapper) k.disabled = true;
      try { await handling("doegn", { id: v.id, tilstand }); await opdater(); }
      catch (fejl) { $("#besked").textContent = fejl.message; }
      finally { for (const k of knapper) k.disabled = false; }
    };
    gruppe.append(b);
  }
  return gruppe;
}

// Ny udgave på GitHub? Vis den gule boks øverst og udgaven nederst
function visOpdatering(o, version) {
  const ny = o?.status === "ny" && typeof o.adresse === "string" && o.adresse.startsWith("https://github.com/");
  $("#opdatering").hidden = !ny;
  if (ny) {
    $("#opdateringTekst").textContent = `Du har udgave ${o.udgave}. Den nye udgave er ${o.nyeste}.`;
    $("#opdateringLink").href = o.adresse;
  }
  const tjek = ny ? `udgave ${o.nyeste} er klar` : o?.status === "nyeste" ? "du har den nyeste udgave" : "kunne ikke tjekke for nye udgaver";
  $("#udgave").textContent = `Broekraft Server ${version} · ${tjek}`;
}

// Programmet på computeren: kører det i et vindue eller i baggrunden (Windows), og hvordan lukkes det
function visProgram(b) {
  $("#vindueTekst").textContent = b.vindue
    ? "Lad programmets vindue være åbent, mens børnene spiller."
    : "Serveren kører i baggrunden — der er intet sort vindue. Den kører videre, selv om du lukker denne side.";
  $("#programTekst").textContent = b.vindue
    ? "Serveren kører i det vindue, du startede den fra. Luk den dér med Ctrl+C eller her med knappen. Alle verdener gemmes først."
    : "Serveren kører i baggrunden, også når denne side er lukket. Start Broekraft Server igen for at få siden frem. Luk serveren her, når I er færdige — alle verdener gemmes først.";
  $("#lukKnap").hidden = !b.kanLukkes;
  $("#genvejKnap").hidden = !b.genvej;
}

async function opdater() {
  const svar = await fetch("/api/status"), b = await svar.json();
  if (!svar.ok) throw new Error(b.fejl || "Kan ikke hente status");
  token = b.token;
  visOpdatering(b.opdatering, b.version);
  visProgram(b);
  visNetværk(b.netværk, b.tabletSet);
  $("#aftryk").textContent = b.aftryk || "Certifikatet er ikke klar.";
  if (JSON.stringify(b.certifikatAdresser) !== sidsteCertifikater) {
    sidsteCertifikater = JSON.stringify(b.certifikatAdresser);
    $("#certifikat-adresser").replaceChildren();
    for (const adresse of b.certifikatAdresser || []) {
      const e = document.createElement("div"), a = tekst("a", "Hent certifikat til tablet"); a.href = adresse;
      const qr = globalThis.qrcode(0, "M"); qr.addData(adresse); qr.make();
      const billede = document.createElement("div"); billede.innerHTML = qr.createSvgTag({ scalable: true, margin: 4 });
      e.append(billede, a); $("#certifikat-adresser").append(e);
    }
  }
  $("#lagring").textContent = `Verdener gemmes i: ${b.datamappe}`;
  if (JSON.stringify(b.adresser) !== sidsteAdresser) {
    sidsteAdresser = JSON.stringify(b.adresser); $("#adresser").replaceChildren();
    for (const adresse of b.adresser) {
      const e = document.createElement("div"), a = tekst("a", adresse); a.href = adresse;
      const qr = globalThis.qrcode(0, "M"); qr.addData(adresse); qr.make();
      // SVG kommer alene fra den medfølgende QR-generator og en serveradresse.
      const billede = document.createElement("div"); billede.innerHTML = qr.createSvgTag({ scalable: true, margin: 4 });
      e.append(billede, a); $("#adresser").append(e);
    }
    if (!b.adresser.length) $("#adresser").append(tekst("p", "Intet privat netværk fundet. Tilslut wifi og genstart serveren."));
  }
  visVerdener(b.verdener);
  opfriskKort();
  $("#spillere").replaceChildren(...b.spillere.map(s => tekst("li", `${figurer[s.figur]} · ${s.verden}`)));
  $("#job").replaceChildren(...b.job.map(j => {
    const e = tekst("p", `${j.navn}: ${j.status === "fejl" ? j.fejl : j.status === "færdig" ? "Klar" : `${j.procent}%`}`);
    if (j.status === "arbejder") { const p = document.createElement("progress"); p.max = 100; p.value = j.procent; e.append(p); }
    return e;
  }));
  const arbejder = b.job.some(j => j.status === "arbejder");
  $("#opretKnap").disabled = arbejder;
  // Når verdenen er klar, forsvinder "bliver oprettet…" igen (listen ovenfor viser "Klar")
  if (!arbejder && $("#besked").textContent === OPRETTER) $("#besked").textContent = "";
}

// Privat Windows-profil er ikke en garanti for adgang gennem firewallen.
function visNetværk(netværk, tabletSet) {
  const offentlige = (netværk?.profiler || []).filter(p => p.profil === "Public");
  const tekst = offentlige.length
    ? `Windows bruger Offentligt netværk ved ${offentlige.flatMap(p => p.adresser).join(", ")}. Det kan blokere tabletten. Se hjælpen nedenfor.`
    : netværk?.status === "klar"
    ? "Windows-netværksprofilen er kontrolleret. Ingen af serverens fundne forbindelser står som Offentlig. Hvis tabletten stadig venter, se firewall-hjælpen nedenfor."
    : netværk?.status === "ikke-windows"
    ? "Det automatiske netværkstjek er til Windows. Brug hjælpen nedenfor, hvis tabletten ikke kan forbinde."
    : "Netværksprofilen kunne ikke læses. Serveren kan stadig bruges. Kontrollér wifi og firewall med hjælpen nedenfor.";
  $("#netstatus").textContent = tekst;
  if (offentlige.length && tekst !== sidsteNetstatus) $("#netguide").open = true;
  sidsteNetstatus = tekst;
  $("#tabletstatus").textContent = tabletSet
    ? "En anden enhed på netværket har nået serveren siden opstart."
    : "Serveren har endnu ikke modtaget besøg fra en anden enhed på netværket.";
}

const OPRETTER = "Verdenen bliver oprettet…";
$("#opret").onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  $("#opretKnap").disabled = true;
  try {
    const valg = { navn: f.get("navn"), type: f.get("type"), maksSpillere: Number(f.get("maksSpillere")), frø: f.get("frø"), ildBreder: f.has("ildBreder") };
    if (!udenKanterType(valg.type)) valg.bredde = Number(f.get("bredde"));
    await handling("opret", valg);
    $("#besked").textContent = OPRETTER; await opdater();
  } catch (fejl) { $("#besked").textContent = fejl.message; $("#opretKnap").disabled = false; }
};

// Genvej med græsblok-ikonet på skrivebordet og i Start-menuen (kun Windows-programmet)
$("#genvejKnap").onclick = async () => {
  $("#genvejKnap").disabled = true;
  try { await handling("genvej", {}); $("#besked").textContent = "📌 Broekraft Server ligger nu på skrivebordet og i Start-menuen."; }
  catch (fejl) { $("#besked").textContent = fejl.message; }
  finally { $("#genvejKnap").disabled = false; }
};

// Luk hele serveren: alle verdener gemmes, børnene kobles af, og programmet slutter
$("#lukKnap").onclick = async () => {
  if (!confirm("Luk serveren? Børnene bliver koblet af, og alle verdener bliver gemt først.")) return;
  $("#lukKnap").disabled = true;
  try {
    await handling("luk", {});
    lukket = true;
    $("#vindueTekst").textContent = "Serveren er lukket.";
    const slut = document.createElement("section");
    slut.append(tekst("h2", "⏻ Serveren er lukket"), tekst("p", "Alle verdener er gemt. Start Broekraft Server igen, når I vil spille sammen. Du kan lukke denne side."));
    $("main").replaceChildren(slut);
  } catch (fejl) { $("#besked").textContent = fejl.message; $("#lukKnap").disabled = false; }
};

// Vent på hvert svar før næste forespørgsel, også på en langsom computer.
async function følg() {
  if (lukket) return;
  try { await opdater(); } catch (fejl) { if (!lukket) $("#besked").textContent = `Kontakt til serveren afbrudt: ${fejl.message}`; }
  setTimeout(følg, 1500);
}
følg();
