// ===== Mod: Hjerter og sult =====
// Barnet får ti hjerter og ti stykker mad. Monstre, lava, ild og høje fald koster hjerter, og man bliver langsomt sulten.
// Er man mæt, heler hjerterne af sig selv. Mister man alle hjerter, vågner man i den seng, man sidst har trykket på
// (ellers ved startstedet) — med fulde hjerter igen. Brød og kage gør en mæt.
import { hudFelt, glimt, modVindue } from "../mods.js";

const FULD = 20;                                                    // hjerter og mad tælles i halve
export const værktøj = {
  brød: { navn: "Brød", hold: 0.9,
    tegn(set) {
      for (let y = 5; y <= 12; y++) for (let x = 2; x <= 13; x++) {
        if ((y === 5 || y === 12) && (x < 4 || x > 11)) continue;
        set(x, y, y === 5 || x === 2 || x === 13 || y === 12 ? "#8a5a22" : y < 8 ? "#d8a04a" : "#c08a3a");
      }
      for (const x of [5, 8, 11]) { set(x, 6, "#f4d89a"); set(x - 1, 7, "#f4d89a"); }
    },
    byg(B, d) {
      B.kasse(0.95, 0.5, 0.55, "mat", "#c08a3a", [0, 0, 0], 0.2);
      for (const x of [-0.25, 0, 0.25]) B.kasse(0.08, 0.06, 0.4, "mat", "#f4d89a", [x, 0.26, 0], 0.02).rotation.y = 0.5;
      d.model.rotation.set(0.3, 0.6, 0.1);
    } },
};

export function start(api) {
  const { sp, gemt, verden, BLOKKE, ID, Lyd, besked, kerne } = api;
  const s = gemt.modLiv ??= { liv: FULD, mad: FULD };
  const felt = hudFelt("bund", "mod-liv");
  let sultT = 0, helT = 0, faldFart = 0, spisT = 0, vist = "", død = false;
  api.givEnGang("v:brød");

  function tegn() {
    const række = (n, fuld, halv, tom) => Array.from({ length: 10 }, (_, i) => (n >= i * 2 + 2 ? fuld : n === i * 2 + 1 ? halv : tom)).join("");
    const nyt = `<div>${række(s.liv, "❤️", "💔", "🖤")}</div><div>${række(s.mad, "🍗", "🦴", "▫️")}</div>`;
    if (nyt !== vist) { vist = nyt; felt.innerHTML = nyt; }
    felt.style.animation = s.liv <= 6 ? "modPuls .7s infinite" : "";
  }
  function mist(n) {
    if (død || n <= 0) return;
    s.liv = Math.max(0, s.liv - Math.round(n)); helT = 4;
    tegn(); api.gemSnart();
    if (s.liv <= 0) dø();
  }
  function hel(n) { if (død) return; s.liv = Math.min(FULD, s.liv + n); tegn(); glimt("rgba(60,220,90,.3)"); }
  function spis(n) { s.mad = Math.min(FULD, s.mad + n); Lyd.modLyd("gnask"); api.sving(1); tegn(); api.gemSnart(); }
  // Alle hjerter er væk: et vindue med en knap — og så vågner man i sengen igen
  function dø() {
    død = true; Lyd.modLyd("død");
    const w = modVindue("modDød", "💀 Du mistede alle dine hjerter");
    w.krop.innerHTML = `<div class="mod-linje">Bare rolig — du vågner i din seng igen, og du har stadig alle dine ting.</div>`;
    const knap = document.createElement("button"); knap.className = "mc mod-valg"; knap.innerHTML = "<b>🛏️</b>Prøv igen";
    const igen = () => {
      api.luk("modDød"); død = false; s.liv = FULD; s.mad = FULD; kerne.usårlig = 3;
      api.væsner?.rydFjender();
      const g = gemt.modSeng;
      if (sp.flyver) api.skiftFlyv();
      if (g && (!verden.hentet(g[0], g[2]) || BLOKKE[verden.hent(g[0], g[1], g[2])]?.seng)) { sp.pos.set(g[0] + 0.5, g[1] + 1.1, g[2] + 0.5); sp.vel.set(0, 0, 0); } else api.startSted();
      tegn(); api.gemSnart();
    };
    knap.addEventListener("click", igen); w.lukKnap.onclick = igen;
    w.krop.appendChild(knap);
    api.vis("modDød");
  }
  tegn();

  return {
    skade: mist,
    helbred: hel,
    varme() { mist(2); },
    tryk({ hit, valgt, værk }) {
      if (hit && BLOKKE[hit.id].seng) { gemt.modSeng = [hit.x, hit.y, hit.z]; return false; }   // her vågner man næste gang
      if (valgt.v === "brød") {
        if (s.mad >= FULD) besked("Du er helt mæt 🙂", 1500); else if (spisT <= 0) { spisT = 0.7; spis(6); }
        return true;
      }
      if (hit && hit.id === ID.Kage && !valgt.hammer && s.mad < FULD) { api.sæt(hit.x, hit.y, hit.z, 0); spis(10); return true; }   // mmm, kage
      return false;
    },
    opdater(dt) {
      spisT -= dt;
      // høje fald gør ondt (men ikke i vand, på en trampolin eller når man flyver)
      if (!sp.jord) faldFart = sp.flyver || api.kører() ? 0 : Math.min(faldFart, sp.vel.y);
      else {
        const fod = verden.hent(Math.floor(sp.pos.x), Math.floor(sp.pos.y + 0.1), Math.floor(sp.pos.z));
        if (faldFart < -17 && !verden.væske[fod] && !api.kraft.fald) { mist(Math.ceil((-faldFart - 15) / 2.5)); Lyd.av(); glimt("rgba(220,20,30,.4)"); }
        faldFart = 0;
      }
      // sult: langsomt — lidt hurtigere, når man løber
      sultT += dt * (Math.hypot(sp.vel.x, sp.vel.z) > 3 ? 1.5 : 1);
      if (sultT > 28) { sultT = 0; if (s.mad > 0) { s.mad--; tegn(); if (s.mad === 6) besked("🍗 Du er ved at være sulten — spis noget brød", 3000); } else if (s.liv > 2) mist(1); }
      // mæt = hjerterne heler
      if ((helT -= dt) <= 0 && s.liv < FULD && s.mad >= 12) { helT = 3.5; s.liv++; tegn(); }
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `.mod-liv { font-size: 17px; line-height: 1.15; letter-spacing: -1px; text-shadow: none; filter: drop-shadow(1px 1px 0 #000); }
  @keyframes modPuls { 50% { transform: translateX(-50%) scale(1.07); } }`;
document.head.appendChild(stil);
