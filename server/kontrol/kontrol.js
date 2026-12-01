import { verdensvalg, størrelsestekst } from "./verdensvalg.js";

// Panelet bruger textContent til verdensnavne og viser aldrig indtastninger som HTML.
const $ = s => document.querySelector(s);
let token, sidsteAdresser = "", sidsteVerdener = "", sidsteCertifikater = "", sidsteNetstatus = "";
const figurer = { gris: "🐷", ko: "🐮", faar: "🐑", hone: "🐔", fro: "🐸", and: "🦆", snegl: "🐌", zombie: "🧟" };
const tekst = (tag, indhold) => { const e = document.createElement(tag); e.textContent = indhold; return e; };
const DØGNVALG = [["dag", "☀️ Dag"], ["aften", "🌇 Aften"], ["nat", "🌙 Nat"], ["cyklus", "🔄 Går rundt"]];

// Brug spillets opskrifter, så nye verdener kommer med, og skjulte verdener altid udelades.
const typer = $("#opret [name=type]");
typer.replaceChildren(...verdensvalg().map(v => {
  const e = tekst("option", `${v.ikon} ${v.navn}`); e.value = v.id; return e;
}));
function visStørrelse() {
  const uendelig = typer.value === "uendelig";
  $("#størrelse").hidden = uendelig;
  $("#opret [name=bredde]").disabled = uendelig;
  $("#uden-kanter").hidden = !uendelig;
}
typer.onchange = visStørrelse;
visStørrelse();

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

function visVerdener(liste) {
  const nøgle = JSON.stringify(liste);
  if (nøgle === sidsteVerdener) return;
  sidsteVerdener = nøgle; $("#verdener").replaceChildren();
  for (const v of liste) {
    const e = document.createElement("article");
    e.append(tekst("h3", v.navn), tekst("p", `${størrelsestekst(v)} · ${v.spillere}/${v.maksSpillere} spillere · ${v.startet ? "Startet" : "Stoppet"}`));
    const mærkat = tekst("label", "🎤 Må tale sammen "), kontakt = document.createElement("input");
    mærkat.className = "flueben"; kontakt.type = "checkbox"; kontakt.checked = v.stemmer === true;
    kontakt.onchange = async () => {
      kontakt.disabled = true;
      try { await handling("stemmer", { id: v.id, til: kontakt.checked }); await opdater(); }
      catch (fejl) { kontakt.checked = v.stemmer === true; $("#besked").textContent = fejl.message; }
      finally { kontakt.disabled = false; }
    };
    mærkat.append(kontakt); e.append(mærkat, døgnvælger(v));
    e.append(knap(v.startet ? "Stop" : "Start", () => handling(v.startet ? "stop" : "start", { id: v.id })));
    e.append(knap("Backup", async () => { const b = await handling("backup", { id: v.id }); $("#besked").textContent = `Backup gemt i:\n${b.mappe}`; }));
    e.append(knap("Slet", async () => {
      if (!confirm(`Vil du slette ${v.navn}?`)) return;
      if (prompt("Sletningen kan ikke fortrydes. Skriv SLET for at bekræfte igen.") !== "SLET") return;
      await handling("slet", { id: v.id, bekræft: v.id, bekræftIgen: "SLET" });
    }));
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

async function opdater() {
  const svar = await fetch("/api/status"), b = await svar.json();
  if (!svar.ok) throw new Error(b.fejl || "Kan ikke hente status");
  token = b.token;
  visOpdatering(b.opdatering, b.version);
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
  $("#spillere").replaceChildren(...b.spillere.map(s => tekst("li", `${figurer[s.figur]} · ${s.verden}`)));
  $("#job").replaceChildren(...b.job.map(j => {
    const e = tekst("p", `${j.navn}: ${j.status === "fejl" ? j.fejl : j.status === "færdig" ? "Klar" : `${j.procent}%`}`);
    if (j.status === "arbejder") { const p = document.createElement("progress"); p.max = 100; p.value = j.procent; e.append(p); }
    return e;
  }));
  const arbejder = b.job.some(j => j.status === "arbejder");
  $("#opret button").disabled = arbejder;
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
  $("#opret button").disabled = true;
  try {
    const valg = { navn: f.get("navn"), type: f.get("type"), maksSpillere: Number(f.get("maksSpillere")), frø: f.get("frø"), ildBreder: f.has("ildBreder") };
    if (valg.type !== "uendelig") valg.bredde = Number(f.get("bredde"));
    await handling("opret", valg);
    $("#besked").textContent = OPRETTER; await opdater();
  } catch (fejl) { $("#besked").textContent = fejl.message; $("#opret button").disabled = false; }
};

// Vent på hvert svar før næste forespørgsel, også på en langsom computer.
async function følg() {
  try { await opdater(); } catch (fejl) { $("#besked").textContent = `Kontakt til serveren afbrudt: ${fejl.message}`; }
  setTimeout(følg, 1500);
}
følg();
