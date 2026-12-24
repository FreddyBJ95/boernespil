// ===== Mod: Skattejagt =====
// Et sted i verdenen står der en skattekiste. Kompasset nederst på skærmen viser, hvilken vej man skal gå, og hvor
// langt der er. Når man når hen til kisten, springer den op med stjerner — og lidt efter gemmer der sig en ny.
import { hudFelt } from "../mods.js";

const PILE = ["⬆️", "↗️", "➡️", "↘️", "⬇️", "↙️", "⬅️", "↖️"];
export function start(api) {
  const { sp, verden, cfg, ID, gemt, Lyd, besked, E } = api;
  if (cfg.undervand || cfg.id === "huler") return null;
  const felt = hudFelt("bund", "mod-kompas");
  let skat = gemt.modSkat || null, ventT = 6, vist = "";
  // Gem en ny kiste et stykke væk — på jorden, og ikke i vand
  function gemNy() {
    for (let f = 0; f < 30; f++) {
      const a = Math.random() * Math.PI * 2, r = 28 + Math.random() * 34, x = Math.floor(sp.pos.x + Math.cos(a) * r), z = Math.floor(sp.pos.z + Math.sin(a) * r);
      if (!verden.inde(x, 1, z) || !verden.hentet(x, z)) continue;
      const y = verden.topY(x, z) + 1;
      if (y < 2 || y >= verden.BY - 1 || verden.væske[verden.hent(x, y - 1, z)] || verden.hent(x, y, z)) continue;
      api.sæt(x, y, z, ID.Skattekiste); skat = gemt.modSkat = { x, y, z };
      besked("🧭 Der er gemt en skat! Følg pilen nederst på skærmen", 3500);
      return;
    }
    ventT = 5;
  }
  return {
    opdater(dt) {
      if (!api.iGang()) return;
      if (!skat) { if ((ventT -= dt) <= 0) gemNy(); if (vist) { vist = ""; felt.textContent = ""; } return; }
      const dx = skat.x + 0.5 - sp.pos.x, dz = skat.z + 0.5 - sp.pos.z, afst = Math.hypot(dx, dz);
      // pilen peger i forhold til den vej, man selv kigger
      const vinkel = Math.atan2(dx, dz) - (sp.yaw + Math.PI), nr = ((Math.round(-vinkel / (Math.PI / 4)) % 8) + 8) % 8;
      const tekst = `🧭 ${PILE[nr]} ${Math.round(afst)} m`;
      if (tekst !== vist) { vist = tekst; felt.textContent = tekst; }
      if (afst < 2.4 && Math.abs(sp.pos.y - skat.y) < 4) {
        if (verden.hent(skat.x, skat.y, skat.z) === ID.Skattekiste) api.sæt(skat.x, skat.y, skat.z, 0);
        const n = 5 + Math.floor(Math.random() * 8), antal = gemt.modSkatte = (gemt.modSkatte | 0) + 1;
        api.stjerne(n); Lyd.modLyd("sejr"); E.konfetti(window.innerWidth / 2, window.innerHeight / 2, { antal: 60 });
        besked(`💰 Du fandt skatten: ${n} stjerner! Det er din ${antal}. skat`, 4000);
        skat = gemt.modSkat = null; ventT = 15; api.gemSnart();
      }
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `.mod-kompas { font-size: 24px; bottom: calc(env(safe-area-inset-bottom, 0px) + 156px); }`;
document.head.appendChild(stil);
