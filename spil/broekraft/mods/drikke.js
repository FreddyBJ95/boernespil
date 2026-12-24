// ===== Mod: Trylledrikke =====
// Sæt en heksegryde (den ligger under 🧩 i inventaret), tryk på den, og vælg en drik. Så ligger flasken i hotbaren:
// tryk for at drikke den. Virkningen varer et stykke tid og står i venstre side af skærmen.
import { hudFelt, modVindue, glimt } from "../mods.js";

//  tid: sekunder · kraft: det, drikken ændrer (kernen lægger kræfterne sammen hvert billede)
const DRIKKE = {
  usynlig: { navn: "Usynlighedsdrik", ikon: "👻", farve: "#c8d8ff", tid: 30, tekst: "Monstrene kan ikke se dig" },
  hop: { navn: "Kæmpehop-drik", ikon: "🦘", farve: "#5ae03a", tid: 40, tekst: "Hop dobbelt så højt" },
  fart: { navn: "Lynfart-drik", ikon: "⚡", farve: "#ffd23f", tid: 40, tekst: "Løb dobbelt så hurtigt" },
  natsyn: { navn: "Natsyn-drik", ikon: "🦉", farve: "#3ad8a8", tid: 60, tekst: "Se i mørke" },
  fjer: { navn: "Fjerdrik", ikon: "🪶", farve: "#f4f4ff", tid: 40, tekst: "Dal ned som en fjer" },
  liv: { navn: "Livsdrik", ikon: "❤️", farve: "#ff3a5a", tid: 0, tekst: "Alle hjerter igen" },
};
const flaske = farve => ({
  tegn(set) {
    const GLAS = "#d8ecf4", KANT = "#7a8a98";
    set(7, 1, "#8a5a2a"); set(8, 1, "#8a5a2a"); for (const y of [2, 3, 4]) { set(6, y, KANT); set(9, y, KANT); set(7, y, GLAS); set(8, y, GLAS); }
    for (let y = 5; y <= 13; y++) { const b = y === 5 || y === 13 ? 3 : 4; for (let x = 8 - b; x < 8 + b; x++) set(x, y, x === 8 - b || x === 7 + b || y === 13 ? KANT : y < 8 || !farve ? GLAS : farve); }
    if (farve) { set(6, 9, "#ffffff"); set(6, 10, "#ffffff"); }
  },
  byg(B, d) {
    B.stang(0.3, 0.3, 0.55, "plast", farve || "#d8ecf4", [0, -0.15, 0], undefined, 14);
    B.kugle(0.3, "plast", farve || "#d8ecf4", [0, 0.12, 0]);
    B.stang(0.1, 0.12, 0.3, "plast", "#d8ecf4", [0, 0.45, 0], undefined, 12); B.stang(0.09, 0.09, 0.1, "mat", "#8a5a2a", [0, 0.64, 0], undefined, 10);
    if (farve) B.glorie(0.5, farve, [0, 0, 0.1]);
    d.model.rotation.set(0.1, 0.3, 0.25); d.model.scale.setScalar(0.85);
  },
});
export const værktøj = { flaske: { navn: "Tom flaske", ...flaske(null) } };
for (const [id, d] of Object.entries(DRIKKE)) værktøj["drik_" + id] = { navn: d.navn, skjult: true, drik: id, ...flaske(d.farve) };

export function start(api) {
  const { gemt, BLOKKE, Lyd, besked, partikel, THREE, sp, kerne, kraft } = api;
  const felt = hudFelt("venstre", "mod-drik"), virker = {};           // id → sekunder tilbage
  let vist = "";
  api.givEnGang("v:flaske");
  const skiftTing = v => { if (gemt.valgt >= 0) { gemt.hotbar[gemt.valgt] = { v }; api.tegnHotbar(); api.opdaterHånd(); api.gemSnart(); } };

  // Gryden: vælg en drik — den bobler lidt, og så er flasken fuld
  function visGryde(hit) {
    const w = modVindue("modGryde", "🧪 Heksegryden: hvad vil du brygge?");
    w.lukKnap.onclick = () => api.luk("modGryde");
    w.krop.innerHTML = "";
    for (const [id, d] of Object.entries(DRIKKE)) {
      const k = document.createElement("button");
      k.className = "mc mod-valg"; k.innerHTML = `<b>${d.ikon}</b>${d.navn}<small>${d.tekst}${d.tid ? ` · ${d.tid} sek.` : ""}</small>`;
      k.addEventListener("click", () => {
        api.luk("modGryde"); Lyd.modLyd("bobl");
        const farve = new THREE.Color(d.farve);
        for (let i = 0; i < 26; i++) partikel(hit.x + 0.2 + Math.random() * 0.6, hit.y + 1, hit.z + 0.2 + Math.random() * 0.6, farve, (Math.random() - 0.5) * 0.8, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 0.8, 1, -0.06, 1.2);
        setTimeout(() => { const nr = gemt.hotbar.findIndex(s => s.v === "flaske"); if (nr >= 0) { gemt.valgt = nr; skiftTing("drik_" + id); } else api.givBlok("v:drik_" + id); Lyd.modLyd("tryl"); besked(`${d.ikon} ${d.navn} er klar. Tryk for at drikke den`, 3000); }, 900);
      });
      w.krop.appendChild(k);
    }
    api.vis("modGryde");
  }
  function drik(id) {
    const d = DRIKKE[id];
    Lyd.modLyd("glug"); api.sving(1); glimt(d.farve + "66");
    if (id === "liv") kerne.kald("helbred", 20); else virker[id] = d.tid;
    besked(`${d.ikon} ${d.tekst}${d.tid ? ` i ${d.tid} sekunder` : ""}!`, 2500);
    skiftTing("flaske");
  }
  return {
    tryk({ hit, valgt, værk }) {
      if (hit && BLOKKE[hit.id].gryde && !valgt.hammer) { visGryde(hit); return true; }
      if (værk?.drik) { drik(værk.drik); return true; }
      if (valgt.v === "flaske") { besked("🧪 Flasken er tom. Tryk på en heksegryde for at brygge en drik", 2500); return true; }
      return false;
    },
    opdater(dt) {
      let tekst = "";
      for (const id of Object.keys(virker)) {
        if ((virker[id] -= dt) <= 0) { delete virker[id]; besked(`${DRIKKE[id].ikon} ${DRIKKE[id].navn}en virker ikke mere`, 1800); continue; }
        tekst += `<div>${DRIKKE[id].ikon} ${Math.ceil(virker[id])}</div>`;
      }
      if (tekst !== vist) { vist = tekst; felt.innerHTML = tekst; }
      if (virker.usynlig) kraft.usynlig = true;
      if (virker.hop) { kraft.hop *= 1.9; kraft.fald = kraft.fald || 16; }
      if (virker.fart) kraft.fart *= 1.9;
      if (virker.fjer) kraft.fald = 2.6;
    },
    tegn() { if (virker.natsyn) kerne.lys.setRGB(0.42, 0.62, 0.5); },   // natsyn: alt lyser svagt grønt
  };
}
