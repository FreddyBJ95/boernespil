// ===== Mod: Minibaner =====
// Byg din egen forhindringsbane med flag (de ligger under 🧩 i inventaret, og man går lige igennem dem):
//  Startflag (grønt)   stopuret går i gang, når man løber igennem det første. Sæt flere grønne flag ude på banen:
//                      de er checkpoints — falder man ned eller rammer lava, starter man fra det sidste, man nåede
//  Målflag (ternet)    uret stopper — og er tiden den bedste, bliver den husket som rekord
// Mens uret går, kan man ikke flyve. ↩ sender en tilbage til sidste checkpoint, ✖ stopper banen.
import { hudFelt } from "../mods.js";

export function start(api) {
  const { sp, verden, BLOKKE, gemt, Lyd, besked, E } = api;
  const felt = hudFelt("top", "mod-bane"), rekorder = gemt.modBaner ??= {};
  felt.innerHTML = `<span class="mod-ur"></span> <button class="mc lille" data-b="tilbage" aria-label="Tilbage til checkpoint">↩</button> <button class="mc lille" data-b="stop" aria-label="Stop banen">✖</button>`;
  felt.style.display = "none";
  const ur = felt.querySelector(".mod-ur");
  let kører = false, t = 0, startNøgle = "", tjek = null, sidstFlag = "", pause = 0, vist = "";
  const tid = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
  const tilbage = () => { if (!tjek) return; sp.pos.set(tjek[0] + 0.5, tjek[1] + 0.05, tjek[2] + 0.5); sp.vel.set(0, 0, 0); Lyd.modLyd("flag"); };
  const stop = () => { kører = false; felt.style.display = "none"; };
  felt.querySelector('[data-b="tilbage"]').addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); tilbage(); });
  felt.querySelector('[data-b="stop"]').addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); stop(); besked("🏁 Banen er stoppet", 1500); });

  function flag(b, x, y, z) {
    const k = `${x},${y},${z}`;
    if (k === sidstFlag) return;
    sidstFlag = k;
    if (b.bane === "start" && kører && k !== startNøgle) {            // et grønt flag ude på banen: checkpoint
      tjek = [x, y, z]; Lyd.modLyd("flag");
      const p = api.tilSkærm({ x: x + 0.5, y: y + 1, z: z + 0.5 }); E.tekstPop(p.x, p.y, "✔ Checkpoint", { s: 32 });
    } else if (b.bane === "start") {
      api.kerne.kald("ståAf");                                       // ned fra dragen: banen skal løbes
      if (sp.flyver) api.skiftFlyv();
      kører = true; t = 0; startNøgle = k; tjek = [x, y, z]; felt.style.display = "";
      Lyd.modLyd("flag"); besked(`🏁 Af sted! ${rekorder[k] ? `Rekorden er ${tid(rekorder[k])}` : "Find målflaget"}`, 2500);
    } else if (b.bane === "mål" && kører) {
      stop();
      const før = rekorder[startNøgle], ny = !før || t < før;
      if (ny) { rekorder[startNøgle] = Math.round(t * 10) / 10; api.gemSnart(); }
      Lyd.modLyd("sejr"); E.konfetti(window.innerWidth / 2, window.innerHeight / 3, { antal: 80 });
      besked(ny ? `🏆 I MÅL på ${tid(t)} — NY REKORD!` : `🏁 I mål på ${tid(t)} · rekorden er ${tid(før)}`, 6000);
    }
  }
  return {
    måFlyve() { if (!kører) return true; besked("🏁 Man kan ikke flyve, mens uret går", 1800); return false; },
    varme() { if (kører) tilbage(); },
    opdater(dt) {
      // står man i et flag? (fødderne eller kroppen)
      let fundet = false;
      for (const dy of [0.1, 1]) {
        const x = Math.floor(sp.pos.x), y = Math.floor(sp.pos.y + dy), z = Math.floor(sp.pos.z), b = BLOKKE[verden.hent(x, y, z)];
        if (b?.bane) { flag(b, x, y, z); fundet = true; break; }
      }
      if (!fundet && (pause -= dt) <= 0) { pause = 0.4; sidstFlag = ""; }
      if (!kører) return;
      t += dt;
      const nyt = `⏱ ${tid(t)}`;
      if (nyt !== vist) { vist = nyt; ur.textContent = nyt; }
      if (sp.flyver) api.skiftFlyv();
      if (tjek && sp.pos.y < tjek[1] - 14) tilbage();                // faldet af banen: tilbage til checkpointet
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `.mod-bane { font-size: 26px; top: 122px; display: flex; gap: 8px; align-items: center; white-space: nowrap; }`;
document.head.appendChild(stil);
