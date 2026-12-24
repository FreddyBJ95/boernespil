// ===== Mod: Ridderhæren =====
// Ridderbanneret kalder en ridder i rustning, der følger en og slås mod monstrene. Man kan have fem ad gangen —
// en hel lille hær. Tryk på en ridder for "bliv her" eller "følg med".
import { Væsner } from "./vaesner.js";

export const værktøj = {
  ridderbanner: { navn: "Ridderbanner", hold: 1.1,
    tegn(set) {
      for (let y = 1; y <= 14; y++) set(4, y, "#8a5a2a");
      for (let x = 5; x <= 12; x++) for (let y = 2; y <= 8; y++) if (y < 7 || (x + y) % 2) set(x, y, x === 8 || x === 9 || y === 4 || y === 5 ? "#f0c020" : "#d8262a");
      set(4, 0, "#f0c020");
    },
    byg(B, d) {
      B.stang(0.035, 0.035, 1.5, "mat", "#8a5a2a", [0, 0.2, 0], undefined, 8);
      B.kasse(0.6, 0.5, 0.03, "plast", "#d8262a", [0.33, 0.65, 0], 0.01); B.kasse(0.6, 0.1, 0.04, "plast", "#f0c020", [0.33, 0.65, 0], 0.01);
      B.kugle(0.06, "metal", "#f0c020", [0, 0.98, 0]);
      d.model.rotation.set(0, 0.4, 0.1);
    } },
};

export function start(api) {
  const { sp, verden, cfg, Lyd, besked } = api;
  if (cfg.undervand) return null;
  const flok = Væsner.til(api), MAKS = 5;
  api.givEnGang("v:ridderbanner");
  const mine = () => flok.alle.filter(v => v.art.id === "ridder");
  return {
    tryk({ ray, hit, valgt }) {
      const r = flok.ramt(ray, Math.min(5 + api.kraft.række, hit ? hit.t + 0.4 : 99), v => v.art.id === "ridder");
      if (r && valgt.v !== "ridderbanner") { r.v.sidder = !r.v.sidder; Lyd.modLyd("klang"); besked(r.v.sidder ? "🛡️ Ridderen holder vagt her" : "🛡️ Ridderen følger med", 1600); return true; }
      if (valgt.v !== "ridderbanner") return false;
      api.sving(1);
      if (mine().length >= MAKS) { besked("🛡️ Din hær er fuld: fem riddere", 2000); return true; }
      const a = Math.random() * Math.PI * 2, x = sp.pos.x + Math.cos(a) * 2.5, z = sp.pos.z + Math.sin(a) * 2.5;
      if (!verden.inde(Math.floor(x), 1, Math.floor(z))) return true;
      flok.lav("ridder", x, sp.pos.y + 0.3, z, { regel: "ridder" });
      Lyd.modLyd("klang"); besked(`🛡️ En ridder melder sig! Du har ${mine().length} af ${MAKS}`, 2200);
      return true;
    },
  };
}
