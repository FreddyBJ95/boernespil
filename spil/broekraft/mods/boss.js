// ===== Mod: Kæmpemonstret =====
// Blæs i monsterhornet, så kommer Stentrolden: en kæmpe trold af sten med masser af liv (livsbjælken står foroven).
// Tæt på tramper han, så jorden ryster (hop, lige når han tramper!), og på afstand kaster han kampesten.
// Står noget i vejen, smadrer han det. Når han har mistet halvdelen af sit liv, bliver han vred og hurtigere.
import { hudFelt } from "../mods.js";
import { Væsner } from "./vaesner.js";

export const værktøj = {
  monsterhorn: { navn: "Monsterhorn",
    tegn(set) {
      const BEN = "#e8dcc0", SKYG = "#b8a888";
      for (let i = 0; i < 11; i++) { const y = 12 - Math.round(i * 0.9), b = 1 + Math.floor(i / 3); for (let k = 0; k < b; k++) set(2 + i, y - k, k === 0 ? SKYG : BEN); }
      set(13, 2, "#f0c020"); set(13, 3, "#f0c020"); set(13, 4, "#f0c020"); set(13, 5, "#f0c020"); set(1, 13, "#f0c020"); set(2, 13, "#f0c020");
    },
    byg(B, d) {
      B.kegle(0.3, 1.3, "plast", "#e8dcc0", [0, 0, 0], undefined, 14).rotation.x = Math.PI / 2;
      B.ring(0.3, 0.05, "metal", "#f0c020", [0, 0, 0.65]); B.ring(0.1, 0.035, "metal", "#f0c020", [0, 0, -0.35]);
      d.model.rotation.set(-0.9, 0.9, 0.2); d.model.scale.setScalar(0.75);
    } },
};

export function start(api) {
  const { sp, verden, cfg, Lyd, besked, E } = api;
  if (cfg.undervand) return null;
  const flok = Væsner.til(api), bjælke = hudFelt("top", "mod-boss");
  bjælke.innerHTML = `<div>👹 Stentrolden</div><div class="mod-bossbar"><div class="mod-bossfyld"></div></div>`;
  bjælke.style.display = "none";
  const fyld = bjælke.querySelector(".mod-bossfyld");
  let trold = null, pause = 0;
  api.givEnGang("v:monsterhorn");

  function kald() {
    if (trold) { besked("👹 Stentrolden er her allerede!", 1800); return; }
    if (pause > 0) { besked(`👹 Stentrolden sover. Prøv igen om ${Math.ceil(pause)} sekunder`, 2000); return; }
    const x = Math.floor(sp.pos.x - Math.sin(sp.yaw) * 13), z = Math.floor(sp.pos.z - Math.cos(sp.yaw) * 13);
    if (!verden.inde(x, 1, z)) { besked("👹 Der er ikke plads til trolden her — gå længere ind i verdenen", 2500); return; }
    let y = Math.min(verden.BY - 6, Math.floor(sp.pos.y) + 8); while (y > 1 && !verden.erFast(x, y - 1, z)) y--;
    trold = flok.lav("trold", x + 0.5, y, z + 0.5, { regel: "boss" });
    Lyd.modLyd("brøl"); api.ryst(1.2); api.himmelBlink?.(new api.THREE.Color("#ff8a20"), 1.5);
    besked("👹 STENTROLDEN KOMMER! Hop, når han tramper — og slå igen", 4500);
    bjælke.style.display = "";
  }
  return {
    tryk({ valgt }) { if (valgt.v !== "monsterhorn") return false; api.sving(1); kald(); return true; },
    opdater(dt) {
      pause = Math.max(0, pause - dt);
      if (!trold) return;
      if (trold.død) { trold = null; bjælke.style.display = "none"; return; }
      fyld.style.width = Math.max(0, trold.liv / trold.maksLiv * 100) + "%";
      if (!trold.vred && trold.liv < trold.maksLiv / 2) { trold.vred = true; Lyd.modLyd("brøl"); api.ryst(0.8); besked("👹 Stentrolden er blevet VRED!", 3000); fyld.classList.add("vred"); }
      if (trold.pos.distanceTo(sp.pos) > 70) { flok.fjern(trold); besked("👹 Stentrolden gav op og gik hjem", 2500); pause = 5; }
    },
    monsterVæk(v) {
      if (v !== trold) return;
      const n = api.gemt.modBoss = (api.gemt.modBoss | 0) + 1;
      pause = 20; fyld.classList.remove("vred");
      Lyd.modLyd("sejr"); E.fest?.(window.innerWidth / 2, window.innerHeight / 2);
      besked(`🏆 DU BESEJREDE STENTROLDEN! ${n > 1 ? `Det er ${n}. gang` : "Saml stjernerne op"}`, 6000);
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `.mod-boss { font-size: 22px; top: 62px; }
  .mod-bossbar { width: min(60vw, 420px); height: 18px; background: #200808; border: 3px solid #111; margin-top: 4px; }
  .mod-bossfyld { height: 100%; width: 100%; background: linear-gradient(#ff8a3a, #c8261a); transition: width .2s; }
  .mod-bossfyld.vred { background: linear-gradient(#ff3ad8, #a01ac8); }`;
document.head.appendChild(stil);
