// ===== Mod: Titanerne =====
// Titanfløjten kalder en kæmpe titan på ti blokkes højde, der kæmper på ens side: den følger en, slår monstrene
// (og alle dem, der står tæt på) og skyder efter dem. Man kan have to ad gangen.
//  Lyntitanen  skyder lyn fra armkanonerne      Ildtitanen  slår hårdest og kaster ild
//  Istitanen   er hurtigst og har to kæmpesværd
// Om natten kan Skyggetitanen dukke op — en ond titan med livsbjælke foroven. Den går efter ens egne titaner først.
import { modVindue } from "../mods.js";
import { Væsner, ARTER, bossBjælke } from "./vaesner.js";

const VALG = [["lyntitan", "⚡", "Skyder lyn"], ["ildtitan", "🔥", "Slår hårdest"], ["istitan", "❄️", "Hurtig med sværd"]];
export const værktøj = {
  titanfløjte: { navn: "Titanfløjte", hold: 0.5,
    tegn(set) {
      for (let x = 3; x <= 12; x++) for (let y = 6; y <= 9; y++) set(x, y, y === 6 ? "#ffe85a" : y === 9 ? "#b8860a" : "#f0c020");
      for (const [x, y] of [[13, 7], [13, 8], [14, 7], [14, 8]]) set(x, y, "#b8860a");
      for (const x of [5, 7, 9]) set(x, 7, "#16121c");
      for (const [x, y] of [[2, 3], [1, 5], [3, 1]]) set(x, y, "#7ae8ff");
    },
    byg(B, d) {
      B.stang(0.09, 0.11, 0.9, "metal", "#f0c020", [0, 0, 0], undefined, 12).rotation.x = Math.PI / 2;
      B.kasse(0.24, 0.1, 0.2, "metal", "#b8860a", [0, 0.1, 0.25], 0.03);
      B.glorie(0.4, "#7ae8ff", [0, 0, -0.5]);
      d.model.rotation.set(-0.2, 0.5, 0);
    } },
};

export function start(api) {
  const { sp, verden, cfg, dagNat, Lyd, besked } = api;
  if (cfg.undervand) return null;
  const flok = Væsner.til(api), bjælke = bossBjælke("👿 Skyggetitanen");
  api.givEnGang("v:titanfløjte");
  flok.regel({ id: "skygge", maks: 1, hver: 110, hvornår: () => dagNat.nat && !cfg.egneMonstre, typer: () => ["skyggetitan"] });
  const mine = () => flok.alle.filter(v => v.ven && v.art.stor);
  let skygge = null;

  function kald(art) {
    if (mine().length >= 2) { besked("🤖 Du har allerede to titaner. Send én hjem først", 2500); return; }
    const x = Math.floor(sp.pos.x - Math.sin(sp.yaw) * 9), z = Math.floor(sp.pos.z - Math.cos(sp.yaw) * 9);
    if (!verden.inde(x, 1, z)) { besked("🤖 Der er ikke plads til en titan her", 2200); return; }
    const v = flok.lav(art, x + 0.5, Math.min(verden.BY - 12, sp.pos.y + 14), z + 0.5, { regel: "titan" });   // den lander fra himlen
    Lyd.modLyd("brøl"); api.ryst(0.8); besked(`${ARTER[art].navn} er landet og passer på dig!`, 3500);
    return v;
  }
  function visMenu() {
    const w = modVindue("modTitan", "🤖 Hvilken titan vil du kalde på?");
    w.lukKnap.onclick = () => api.luk("modTitan");
    w.krop.innerHTML = "";
    for (const [art, ikon, tekst] of VALG) {
      const k = document.createElement("button");
      k.className = "mc mod-valg"; k.innerHTML = `<b>${ikon}</b>${ARTER[art].navn}<small>${tekst}</small>`;
      k.addEventListener("click", () => { api.luk("modTitan"); kald(art); });
      w.krop.appendChild(k);
    }
    if (mine().length) {
      const k = document.createElement("button");
      k.className = "mc mod-valg"; k.innerHTML = `<b>👋</b>Send titanerne hjem`;
      k.addEventListener("click", () => { api.luk("modTitan"); for (const v of mine()) flok.dø(v, true); });
      w.krop.appendChild(k);
    }
    api.vis("modTitan");
  }
  return {
    tryk({ valgt }) { if (valgt.v !== "titanfløjte") return false; Lyd.modLyd("tryl"); visMenu(); return true; },
    opdater() {
      const s = flok.alle.find(v => v.art.id === "skyggetitan");
      if (s && s !== skygge) { skygge = s; Lyd.modLyd("brøl"); api.ryst(0.8); besked("👿 SKYGGETITANEN KOMMER! Kald på dine titaner med fløjten", 4500); }
      if (!s) skygge = null;
      else if (s.pos.distanceTo(sp.pos) > 90) { flok.fjern(s); skygge = null; bjælke.vis(false); return; }   // den gav op og gik hjem
      bjælke.vis(!!s); if (s) bjælke.sæt(s.liv / s.maksLiv);
    },
    monsterVæk(v) {
      if (v.art.id === "skyggetitan") { Lyd.modLyd("sejr"); besked("🏆 Skyggetitanen er besejret!", 5000); }
      else if (v.ven && v.art.stor) besked(`💥 ${v.art.navn} er slået ud. Kald på en ny med fløjten`, 3500);
    },
  };
}
