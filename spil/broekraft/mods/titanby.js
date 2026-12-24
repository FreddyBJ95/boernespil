// ===== Mod: Titanbyen =====
// En ny verden: en storby med høje huse, hvor toiletmonstrene kommer i bølger. Hver bølge er større end den forrige,
// og hver femte bølge kommer Kæmpetoilettet. Husene kan smadres — både af monstrene, af titanerne og af en selv.
// Tag Titanerne eller Byg din egen titan med: byen er bygget til kæmper.
import { Væsner, bossBjælke, bossTekst } from "./vaesner.js";

const GADE = 20, VEJ = 6, JORD = 8;                                 // hvert kvarter er 20 × 20, og vejene er 6 brede
export const verdener = [{
  id: "titanby", navn: "Titanbyen", ikon: "🏙️", tekst: "En storby med høje huse, hvor toiletmonstrene kommer i bølger. Byg en titan, og forsvar byen!",
  himmel: ["#5a9ae0", "#d8e8f8"], tåge: [34, 90], hav: null, sol: "#fff6b0", skyer: "#ffffff",
  lys: ["#ffffff", "#8a94a0", 2.2, 1.4], stemning: "rolig", tyngde: 28, størrelse: [124, 64, 124],
  startPos: (BX, BZ) => [Math.floor(BX / 2 / GADE) * GADE + VEJ / 2 + 0.5, JORD + 1, Math.floor(BZ / 2 / GADE) * GADE + VEJ / 2 + 0.5],
  dyr: ["ko"], antal: 0, point: true, egneMonstre: true,
  hotbar: ["Beton", "Glas", "v:titankerne", "v:titanfløjte", "v:sugekop", "Mursten", "v:tænder", "TNT", "Seng"],   // titan-tingene ligger klar, hvis de mods er slået til
  vis: ["Beton", "Glas", "Asfalt"],
  hent: ["Støber beton…", "Sætter ruder i…", "Maler vejstriber…", "Toiletterne varmer op…"],
  generer(a) {
    const { R, ID, BX, BZ } = a;
    const påVej = n => ((n % GADE) + GADE) % GADE < VEJ;
    a.terræn(() => JORD, (x, z, y) => (y === 0 ? ID.Bundsten : y < JORD - 2 ? ID.Sten : y < JORD ? ID.Jord
      : påVej(x) || påVej(z) ? ((x % GADE === VEJ / 2 && påVej(x) && z % 4 < 2) || (z % GADE === VEJ / 2 && påVej(z) && x % 4 < 2) ? ID.Vejstribe : ID.Asfalt) : ID.Fliser));
    const VÆGGE = [ID.Beton, ID.Mursten, ID["Hvid puds"], ID["Gul puds"], ID["Blå puds"], ID.Stålplade];
    // ét hus i hvert kvarter: vægge med vinduer, etager for hver fjerde blok og et fladt tag
    for (let gx = 0; gx + GADE <= BX; gx += GADE) for (let gz = 0; gz + GADE <= BZ; gz += GADE) {
      const x0 = gx + VEJ + 1, z0 = gz + VEJ + 1, x1 = gx + GADE - 2, z1 = gz + GADE - 2;
      if (R() < 0.14) {                                             // en lille park med et træ og lygter
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) a.sæt(x, JORD, z, ID["Græs"]);
        const tx = (x0 + x1) >> 1, tz = (z0 + z1) >> 1;
        for (let y = 1; y <= 5; y++) a.sæt(tx, JORD + y, tz, ID.Træstamme);
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 4; dy <= 7; dy++) if (Math.hypot(dx, dz) + Math.abs(dy - 5.5) < 3.4 && a.hent(tx + dx, JORD + dy, tz + dz) === 0) a.sæt(tx + dx, JORD + dy, tz + dz, ID.Blade);
        for (const [dx, dz] of [[x0, z0], [x1, z1]]) { a.sæt(dx, JORD + 1, dz, ID.Hegn); a.sæt(dx, JORD + 2, dz, ID.Lampe); }
        continue;
      }
      const etager = 2 + Math.floor(R() * R() * 11), høj = etager * 4, væg = VÆGGE[Math.floor(R() * VÆGGE.length)];
      for (let y = JORD + 1; y <= JORD + høj; y++) {
        const gulv = (y - JORD) % 4 === 0;
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
          const kant = x === x0 || x === x1 || z === z0 || z === z1;
          if (gulv) a.sæt(x, y, z, kant ? væg : ID.Beton);
          else if (kant) { const hjørne = (x === x0 || x === x1) && (z === z0 || z === z1), rude = (y - JORD) % 4 >= 2 && ((x + z) % 3 !== 0) && !hjørne; a.sæt(x, y, z, rude ? ID.Glas : væg); }
        }
      }
      const dx = (x0 + x1) >> 1;
      a.sæt(dx, JORD + 1, z0, 0); a.sæt(dx, JORD + 2, z0, 0);          // døren ud mod vejen
      a.sæt(dx, JORD + 2, z0 + 1, ID.Lampe);
      if (etager > 6) for (let y = 1; y <= 4; y++) a.sæt(x0 + 2, JORD + høj + y, z0 + 2, y === 4 ? ID["Rød lampe"] : ID.Stålplade);   // antenne på de høje huse
    }
  },
}];

export function start(api) {
  if (api.cfg.id !== "titanby") return null;
  const flok = Væsner.til(api), { sp, verden, besked, Lyd, E } = api;
  const felt = bossTekst(), bjælke = bossBjælke("🚽 Kæmpetoilettet");
  const rekord = api.gemt.modBølge | 0;
  let bølge = 0, pause = 12, mangler = 0, boss = null, vist = "";
  // Et sted på en vej et stykke fra en
  function sted() {
    for (let f = 0; f < 20; f++) {
      const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 16, x = Math.floor(sp.pos.x + Math.cos(a) * r), z = Math.floor(sp.pos.z + Math.sin(a) * r);
      if (verden.inde(x, 1, z) && (x % GADE < VEJ || z % GADE < VEJ) && !verden.hent(x, JORD + 1, z)) return [x + 0.5, JORD + 1, z + 0.5];
    }
    return null;
  }
  function næste() {
    bølge++; mangler = 3 + bølge * 2;
    Lyd.modLyd("flag"); besked(bølge % 5 === 0 ? `🚽 BØLGE ${bølge}: KÆMPETOILETTET KOMMER!` : `🚽 Bølge ${bølge}: ${mangler} toiletmonstre på vej!`, 3500);
    if (bølge % 5 === 0) { const s = sted(); if (s) { boss = flok.lav("kaempetoilet", ...s, { regel: "bølge" }); api.ryst(1.2); Lyd.modLyd("brøl"); } }
    if (bølge > rekord) { api.gemt.modBølge = bølge; api.gemSnart(); }
  }
  return {
    opdater(dt) {
      if (!api.iGang()) return;
      const levende = flok.alle.filter(v => v.regel === "bølge").length;
      if (boss?.død) boss = null;
      bjælke.vis(!!boss); if (boss) bjælke.sæt(boss.liv / boss.maksLiv);
      if (mangler > 0 && levende < 7 && (pause -= dt) <= 0) {            // de kommer et par ad gangen
        pause = 1.2; const s = sted();
        if (s) { const k = Math.random(); flok.lav(bølge >= 3 && k < 0.15 ? "toiletstor" : bølge >= 2 && k < 0.4 ? "toiletflyv" : "toilet", ...s, { regel: "bølge" }); mangler--; }
      } else if (mangler <= 0 && levende === 0 && (pause -= dt) <= 0) {
        if (bølge > 0 && pause > -1) { Lyd.modLyd("sejr"); E.konfetti(window.innerWidth / 2, window.innerHeight / 3, { antal: 50 }); besked(`✅ Bølge ${bølge} er klaret!`, 2500); pause = -1; return; }
        if (pause < -6 || bølge === 0) { pause = 1; næste(); }
      }
      const tekst = bølge ? `🚽 Bølge ${bølge} · ${levende + Math.max(0, mangler)} tilbage${rekord ? ` · rekord ${Math.max(rekord, bølge)}` : ""}` : "🏙️ Gør dig klar …";
      if (tekst !== vist) { vist = tekst; felt.textContent = tekst; }
    },
  };
}

