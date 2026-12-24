// ===== Mod: Tyngdeknappen =====
// En knap, der ændrer tyngdekraften for en selv. Hvert tryk skifter til den næste:
//  Jorden (som altid) → Månen (høje, langsomme hop) → Hoppebold (kæmpehop) → Fjerlet (man daler som en fjer)
import { hudFelt } from "../mods.js";

const TRIN = [
  { navn: "🌍 Jorden", hop: 1, fald: 0 }, { navn: "🌙 Månen", hop: 1.9, fald: 5 },
  { navn: "🏀 Hoppebold", hop: 3.2, fald: 14 }, { navn: "🪶 Fjerlet", hop: 1.4, fald: 1.8 },
];
export const værktøj = {
  tyngdeknap: { navn: "Tyngdeknap", hold: 0.4,
    tegn(set) {
      for (let x = 2; x <= 13; x++) for (let y = 9; y <= 13; y++) set(x, y, y === 13 ? "#3a3e48" : "#6a7480");
      for (let x = 4; x <= 11; x++) for (let y = 4; y <= 8; y++) if (Math.hypot(x - 7.5, (y - 8) * 1.3) < 4.4) set(x, y, y < 6 ? "#ff8a8a" : "#d8262a");
      set(7, 1, "#7ae8ff"); set(8, 1, "#7ae8ff"); set(7, 2, "#7ae8ff");
    },
    byg(B, d) {
      B.kasse(0.6, 0.2, 0.6, "metal", "#6a7480", [0, -0.1, 0], 0.05); B.stang(0.2, 0.22, 0.16, "plast", "#d8262a", [0, 0.08, 0], undefined, 16);
      d.model.rotation.set(0.5, 0.4, 0);
    } },
};

export function start(api) {
  const { kraft, Lyd, besked } = api, felt = hudFelt("venstre", "mod-tyngde");
  let nr = 0;
  api.givEnGang("v:tyngdeknap");
  return {
    tryk({ valgt }) {
      if (valgt.v !== "tyngdeknap") return false;
      nr = (nr + 1) % TRIN.length; Lyd.modLyd("klik"); api.sving(1);
      besked(`Tyngdekraft: ${TRIN[nr].navn}`, 1800); felt.textContent = nr ? TRIN[nr].navn : "";
      return true;
    },
    opdater() { const t = TRIN[nr]; kraft.hop *= t.hop; if (t.fald) kraft.fald = kraft.fald ? Math.min(kraft.fald, t.fald) : t.fald; },
  };
}

const stil = document.createElement("style");
stil.textContent = `.mod-tyngde { top: 150px; }`;
document.head.appendChild(stil);
