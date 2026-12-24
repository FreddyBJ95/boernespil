// ===== Værktøjer i Broekraft: spande, tænder, våben og fyrværkeri =====
// Et værktøj ligger i hotbaren som { v: "vand" } osv. Ikonerne er små pixel-tegninger (16×16),
// og i hånden vises en lille 3D-model.
//  navn:  vises når man vælger det · blok: den kilde-blok spanden hælder ud (id fra blokke.js)
//  væske: farverne på indholdet [lys, mørk]
//  våben: skyder (skyd.js) · fyrværkeri: sender raketter op eller gnistrer (fyrvaerkeri.js)
//  tornado: laver en tornado (tornado.js)
//  hold:  hvor ofte der skydes, mens man holder fingeren nede (sekunder)
//  frost: isstaven fra Frostlandet (frost.js laver den kolde stråle)

import * as THREE from "./three.js";
import { ID } from "./blokke.js";

export const VÆRKTØJ = {
  vand: { navn: "Vandspand", blok: ID.Vand, væske: ["#8fc4ff", "#3a7fe0"] },
  lava: { navn: "Lavaspand", blok: ID.Lava, væske: ["#ffe066", "#f26a1b"] },
  tænder: { navn: "Tænder" },
  gevær: { navn: "Gevær", våben: "gevær", hold: 0.14 },
  bazooka: { navn: "Bazooka", våben: "bazooka", hold: 0.9 },
  maling: { navn: "Malingspistol", våben: "maling", hold: 0.18 },
  raket: { navn: "Fyrværkeri-raket", fyrværkeri: "raket", hold: 0.45 },
  stjernekaster: { navn: "Stjernekaster", fyrværkeri: "stjernekaster", hold: 0.12 },
  romerlys: { navn: "Romerlys", fyrværkeri: "romerlys", hold: 0.5 },
  lygte: { navn: "Ønskelygte", fyrværkeri: "lygte", hold: 1.2 },
  konfetti: { navn: "Konfettikanon", fyrværkeri: "konfetti", hold: 0.35 },
  brandslange: { navn: "Brandslange", slange: true, hold: 0.1 },    // slukker ild og gør lava til sten
  atomkaster: { navn: "Atomkaster", våben: "atom", hold: 1.6 },      // skyder en lille atombombe i en bue (skyd.js)
  tornado: { navn: "Tornadomager", tornado: true, hold: 1.5 },     // laver en tornado, der hvor man trykker (tornado.js)
  brandbil: { navn: "Brandbil", bil: "brandbil" },                 // sætter en bil, man kan køre i (biler.js)
  ambulance: { navn: "Ambulance", bil: "ambulance" },
  politibil: { navn: "Politibil", bil: "politi" },
  isstav: { navn: "Isstav", frost: true, hold: 0.12 },             // Frostlandet: fryser vand til is, lava til sten og monstre til isklodser
  snebold: { navn: "Snebolde", våben: "snebold", hold: 0.35 },     // Frostlandet: kast snebolde i en bue (skyd.js)
  kaelk: { navn: "Kælk", bil: "kaelk" },                            // sætter en kælk, der glider ned ad bakken (biler.js)
  snebombe: { navn: "Snebombe", våben: "snebombe", hold: 1.6 },    // Isøerne: en stor snebombe, der laver en lavine (lavine.js)
  israket: { navn: "Israket", bil: "israket" },                     // Isøerne: sætter en israket, man kan flyve i (biler.js)
};

// ---------- Ikoner (pixel-tegninger) ----------
const ikoner = {};
function tegn(tegner) {
  const k = document.createElement("canvas"); k.width = k.height = 64;
  const g = k.getContext("2d");
  tegner((x, y, farve) => { g.fillStyle = farve; g.fillRect(x * 4, y * 4, 4, 4); });
  return k.toDataURL();
}
// Spanden: grå metal med hank og væske i toppen
function spand(set, [lys, mørk]) {
  const KANT = "#3d4147", METAL = "#b8bec6", GLANS = "#e6eaee", HANK = "#6b7078";
  for (let x = 5; x <= 10; x++) set(x, 1, HANK);
  set(4, 2, HANK); set(11, 2, HANK); set(3, 3, HANK); set(12, 3, HANK);
  for (let x = 2; x <= 13; x++) set(x, 4, KANT);
  for (let x = 3; x <= 12; x++) { set(x, 5, lys); set(x, 6, mørk); }
  set(2, 5, KANT); set(13, 5, KANT); set(2, 6, KANT); set(13, 6, KANT);
  for (let y = 7; y <= 13; y++) {
    const ind = y >= 11 ? 4 : 3;                                  // spanden bliver smallere forneden
    set(ind, y, KANT); set(15 - ind, y, KANT);
    for (let x = ind + 1; x < 15 - ind; x++) set(x, y, x === ind + 2 ? GLANS : METAL);
  }
  for (let x = 4; x <= 11; x++) set(x, 14, KANT);
}
// Tænderen: en stor tændstik med rødt hoved og en flamme
function tænder(set) {
  for (let i = 0; i < 8; i++) { set(2 + i, 13 - i, "#e8c98a"); set(3 + i, 13 - i, "#c9a25e"); set(2 + i, 14 - i, "#b08a4a"); }
  for (const [x, y] of [[9, 5], [10, 5], [11, 5], [9, 6], [10, 6], [11, 6], [10, 4], [10, 7], [12, 5]]) set(x, y, "#e0302a");
  set(9, 5, "#ff6b5e");
  for (let y = 0; y <= 4; y++) for (let x = 10; x <= 15; x++) {
    const d = (x - 12.5) ** 2 / 2.6 + (y - 2) ** 2 / 4.5;
    if (d < 1) set(x, y, d < 0.35 ? "#fff3a0" : d < 0.7 ? "#ffd23f" : "#ff8c1a");
  }
}
// Legetøjsgevær (orange med blåt løb)
function gevær(set) {
  for (let x = 2; x <= 11; x++) for (let y = 5; y <= 8; y++) set(x, y, y === 5 ? "#ffb35a" : y === 8 ? "#d96a0a" : "#ff8a1e");
  for (let x = 12; x <= 15; x++) for (let y = 6; y <= 7; y++) set(x, y, "#3a7be0");
  set(15, 5, "#3a7be0"); set(15, 8, "#3a7be0");
  for (let y = 9; y <= 13; y++) for (let x = 3; x <= 5; x++) set(x, y, y === 13 ? "#111111" : "#2a2a2a");
  set(7, 9, "#2a2a2a"); set(7, 10, "#2a2a2a"); set(8, 10, "#2a2a2a"); set(6, 4, "#2a2a2a"); set(7, 4, "#2a2a2a");
  set(9, 6, "#ffe066"); set(10, 6, "#ffe066");
}
// Bazooka: grønt rør med en rød raket i spidsen
function bazooka(set) {
  for (let x = 0; x <= 12; x++) for (let y = 5; y <= 9; y++) set(x, y, y === 5 ? "#6fa044" : y === 9 ? "#3a5a22" : "#4f7a2e");
  for (let y = 5; y <= 9; y++) { set(3, y, "#2a2a2a"); set(9, y, "#2a2a2a"); }
  for (let y = 6; y <= 8; y++) { set(13, y, "#e0302a"); set(14, y, "#e0302a"); }
  set(15, 7, "#e0302a"); set(13, 5, "#ff6b5e"); set(13, 9, "#b82020");
  for (let y = 10; y <= 13; y++) { set(6, y, "#2a2a2a"); set(7, y, "#2a2a2a"); }
  set(5, 3, "#2a2a2a"); set(5, 4, "#2a2a2a"); set(6, 3, "#2a2a2a");
}
// Malingspistol: lyserød med en beholder fuld af farver
function maling(set) {
  for (let x = 2; x <= 11; x++) for (let y = 7; y <= 9; y++) set(x, y, y === 9 ? "#d94a92" : "#ff6fb5");
  for (let x = 12; x <= 15; x++) set(x, 8, "#9b4de0");
  set(15, 7, "#9b4de0"); set(15, 9, "#9b4de0");
  for (let y = 10; y <= 13; y++) for (let x = 3; x <= 5; x++) set(x, y, "#2a2a2a");
  for (let y = 1; y <= 6; y++) for (let x = 5; x <= 10; x++) { const d = Math.hypot(x - 7.5, y - 3.5); if (d < 3) set(x, y, d < 2.2 ? "#ffffff" : "#bfbfbf"); }
  set(6, 3, "#e03a3a"); set(8, 2, "#3a7be0"); set(9, 4, "#4cb748"); set(7, 5, "#f5d02a");
}
// Fyrværkeri-raket med pind
function raket(set) {
  for (let y = 4; y <= 11; y++) for (let x = 6; x <= 9; x++) set(x, y, x === 6 ? "#ff6b5e" : x === 9 ? "#a81e16" : "#e0302a");
  for (const y of [6, 9]) for (let x = 6; x <= 9; x++) set(x, y, "#ffe066");
  for (let x = 6; x <= 9; x++) set(x, 3, "#f5c542");
  set(7, 2, "#f5c542"); set(8, 2, "#f5c542"); set(7, 1, "#ffd23f"); set(8, 1, "#ffd23f");
  for (let y = 11; y <= 15; y++) set(10, y, "#8a5a2b");
  set(7, 13, "#ff8c1a"); set(8, 14, "#ffd23f"); set(6, 14, "#ffd23f");
}
// Stjernekaster: en tråd med et stort glimt
function stjernekaster(set) {
  for (let i = 0; i < 9; i++) set(2 + i, 14 - i, i < 4 ? "#6b7078" : "#9aa3ad");
  const glimt = [[0, 0, "#ffffff"], [1, 0, "#fff3a0"], [-1, 0, "#fff3a0"], [0, 1, "#fff3a0"], [0, -1, "#fff3a0"], [2, 0, "#ffd23f"], [-2, 0, "#ffd23f"],
    [0, 2, "#ffd23f"], [0, -2, "#ffd23f"], [1, 1, "#ffd23f"], [-1, -1, "#ffd23f"], [1, -1, "#ffd23f"], [-1, 1, "#ffd23f"], [3, -2, "#ff8c1a"], [-3, 2, "#ff8c1a"], [2, 3, "#ff8c1a"], [-2, -3, "#ff8c1a"]];
  for (const [dx, dy, f] of glimt) set(12 + dx, 3 + dy, f);
}
// Romerlys: et stribet rør, der skyder farvede kugler op
function romerlys(set) {
  for (let y = 4; y <= 15; y++) for (let x = 6; x <= 9; x++) set(x, y, (y + (x === 6 ? 1 : 0)) % 4 < 2 ? "#3a6fe0" : "#ffffff");
  for (const [x, y, f] of [[7, 2, "#ff3b5c"], [8, 0, "#ffd23f"], [10, 1, "#4cd964"], [5, 1, "#c86bff"], [7, 3, "#ff8c1a"]]) set(x, y, f);
}
// Ønskelygte: en glødende papirlygte
function lygte(set) {
  for (let y = 3; y <= 12; y++) { const b = y < 5 ? 3 : y > 10 ? 3 : 4; for (let x = 8 - b; x < 8 + b; x++) set(x, y, y === 3 || x === 8 - b || x === 8 + b - 1 ? "#e8891c" : y > 7 ? "#ffd23f" : "#ffb347"); }
  for (let x = 6; x <= 9; x++) set(x, 13, "#8a5a2b");
  set(7, 11, "#fff3a0"); set(8, 11, "#fff3a0"); set(7, 10, "#ffffff");
}
// Konfettikanon: en tragt, der sprøjter konfetti
function konfetti(set) {
  for (let i = 0; i < 9; i++) for (let j = -Math.floor(i / 3); j <= Math.floor(i / 3); j++) set(2 + i, 10 + j - Math.floor(i / 2), i < 3 ? "#9b4de0" : "#ff6fd0");
  for (let y = 11; y <= 14; y++) { set(3, y, "#2a2a2a"); set(4, y, "#2a2a2a"); }
  for (const [x, y, f] of [[12, 1, "#ff3b5c"], [14, 3, "#ffd23f"], [11, 3, "#4cd964"], [13, 6, "#3aa8ff"], [15, 1, "#ff8c1a"], [10, 0, "#c86bff"], [15, 6, "#ffffff"]]) set(x, y, f);
}
// Brandslange: en rød slange med et messingmundstykke, der sprøjter vand
function brandslange(set) {
  for (let i = 0; i <= 9; i++) {
    const x = 1 + i, y = 14 - Math.round(i * 0.65 + Math.sin(i / 9 * Math.PI) * 1.5);
    set(x, y, "#e0302a"); set(x, y + 1, "#a81e16");
  }
  for (let x = 10; x <= 12; x++) for (let y = 6; y <= 8; y++) set(x, y, y === 6 ? "#ffe27a" : "#d9a520");
  set(13, 7, "#b8860b");
  for (const [x, y] of [[14, 6], [15, 5], [14, 8], [15, 9], [15, 7], [13, 4], [12, 3], [14, 3], [15, 2]]) set(x, y, "#8fc4ff");
  set(15, 4, "#ffffff"); set(13, 2, "#3a7fe0");
}
// Atomkaster: et gråt rør med en lille gul atombombe foran
function atomkaster(set) {
  for (let x = 1; x <= 11; x++) for (let y = 6; y <= 10; y++) set(x, y, y === 6 ? "#b8c0c8" : y === 10 ? "#5a626c" : "#8a929c");
  for (let y = 6; y <= 10; y++) { set(4, y, "#3a4048"); set(8, y, "#3a4048"); }
  for (let y = 11; y <= 14; y++) { set(5, y, "#2a2a2a"); set(6, y, "#2a2a2a"); }
  for (let y = 4; y <= 12; y++) for (let x = 10; x <= 15; x++) {
    const d = Math.hypot(x - 12.5, y - 8);
    if (d < 3.3) set(x, y, d < 1 || Math.abs(y - 8) < 0.6 ? "#1a1a1a" : "#f5d02a");
  }
}
// Tornadomager: en lille, grå tornado, der snor sig
function tornado(set) {
  const FARVER = ["#e4e8ec", "#b8c0c8", "#8a929c"];
  for (let y = 1; y <= 14; y++) {
    const b = Math.max(1, Math.round(6.6 - (y - 1) * 0.42)), c = 8 + Math.round(Math.sin(y * 0.55) * 1.6 * (y / 14));
    for (let x = c - b; x < c + b; x++) set(x, y, FARVER[(x + y) % 3]);
  }
  for (const [x, y] of [[2, 3], [14, 5], [3, 9], [13, 11]]) set(x, y, "#8a6a3a");
}
// Biler set fra siden: krop, ruder, hjul og blinklys på taget
function bil(set, lak, stribe, lys, høj = false) {
  const top = høj ? 3 : 5;
  for (let x = 1; x <= 14; x++) for (let y = top; y <= 11; y++) {
    const førerhus = x >= 10;
    if (!høj && y < 7 && !førerhus) continue;                      // lav kasse bagved, højt førerhus foran
    set(x, y, y === 9 ? stribe : lak);
  }
  for (let y = top + 1; y <= top + 2; y++) for (let x = 11; x <= 13; x++) set(x, y, "#9fd8ff");
  for (const cx of [4, 12]) for (let x = cx - 1; x <= cx + 1; x++) for (let y = 11; y <= 13; y++) set(x, y, x === cx && y === 12 ? "#b8bec6" : "#2a2a2a");
  set(10, top - 1, lys[0]); set(11, top - 1, lys[1]);
}
const brandbil = set => { bil(set, "#d8262a", "#f4f4f0", ["#3a7bff", "#3a7bff"]); for (let x = 2; x <= 9; x++) set(x, 5, "#d0d6de"); for (let x = 2; x <= 9; x += 2) set(x, 6, "#d0d6de"); };
const ambulance = set => { bil(set, "#f4f4f0", "#e0302a", ["#3a7bff", "#ff5a4a"], true); for (const [x, y] of [[5, 5], [5, 6], [5, 7], [4, 6], [6, 6]]) set(x, y, "#e0302a"); };
const politibil = set => bil(set, "#f4f4f0", "#2a4ad8", ["#3a7bff", "#e0302a"]);
// Isstav: en lys stav med en blå iskrystal i toppen og små glimt
function isstav(set) {
  for (let i = 0; i <= 9; i++) { set(2 + i, 14 - i, i % 3 ? "#dfe9f4" : "#8fb8e0"); set(3 + i, 14 - i, "#6a88a8"); }
  for (const [x, y, f] of [[12, 3, "#ffffff"], [13, 2, "#bfefff"], [14, 3, "#7fdcff"], [13, 4, "#7fdcff"], [12, 2, "#e8fbff"], [14, 2, "#9fe8ff"],
    [13, 1, "#ffffff"], [15, 3, "#5ac8f0"], [13, 5, "#5ac8f0"], [11, 3, "#bfefff"], [13, 3, "#ffffff"]]) set(x, y, f);
  for (const [x, y] of [[10, 1], [15, 6], [9, 4], [15, 0], [11, 6]]) set(x, y, "#ffffff");
}
// Snebolde: en rund, hvid snebold med blå skygge og et par snefnug
function snebold(set) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 8.5);
    if (d < 6) set(x, y, d < 2.5 && x < 7 && y < 8 ? "#ffffff" : x + y > 18 ? "#bcd6ee" : "#eef6ff");
  }
  for (const [x, y] of [[5, 6], [9, 11], [10, 6]]) set(x, y, "#d6e8f8");
  for (const [x, y] of [[1, 1], [14, 2], [13, 14], [2, 13]]) set(x, y, "#9fd0f5");
}
// Kælk: en rød trækælk med blanke meder, der krummer op foran, og en snor
function kaelk(set) {
  for (let x = 2; x <= 12; x++) { set(x, 7, "#d8262a"); set(x, 8, x % 3 ? "#e8463a" : "#b81e22"); }     // sædet af brædder
  for (const x of [4, 7, 10]) for (let y = 9; y <= 10; y++) set(x, y, "#8a5a2a");                     // benene
  for (let x = 1; x <= 12; x++) set(x, 11, "#c8d2dc");                                                 // meden
  for (const [x, y] of [[13, 10], [14, 9], [14, 8], [13, 7]]) set(x, y, "#c8d2dc");                    // der krummer op foran
  for (const [x, y] of [[13, 6], [12, 5], [11, 4], [10, 4], [9, 5]]) set(x, y, "#f4e2b0");             // snoren
  for (const [x, y] of [[3, 7], [6, 7], [9, 7]]) set(x, y, "#ffd23f");
}
// Snebombe: en stor snebold med et blåt bånd og en lysende iskrystal på toppen
function snebombe(set) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 9);
    if (d < 6.6) set(x, y, y === 9 || y === 10 ? "#3a8ae8" : d < 2.8 && x < 7 && y < 8 ? "#ffffff" : x + y > 20 ? "#bcd6ee" : "#eef6ff");
  }
  for (const [x, y, f] of [[7, 1, "#bfefff"], [8, 1, "#7fe8ff"], [7, 2, "#7fe8ff"], [8, 2, "#ffffff"], [6, 2, "#bfefff"], [9, 2, "#bfefff"]]) set(x, y, f);
  for (const [x, y] of [[1, 3], [14, 2], [15, 13], [0, 12]]) set(x, y, "#9fd0f5");
}
// Israket: en lyseblå raket af is med glaskuppel, blå finner og en flamme
function israket(set) {
  for (let i = 0; i <= 8; i++) for (let j = -1; j <= 1; j++) set(4 + i + j, 11 - i + j, (i + j) % 4 ? "#bfe6ff" : "#dff3ff");   // kroppen på skrå
  for (const [x, y] of [[13, 2], [14, 1], [12, 2], [13, 3]]) set(x, y, "#f4fbff");                                             // næsen
  for (const [x, y] of [[9, 5], [10, 5], [9, 6]]) set(x, y, "#3a8ae8");                                                           // kuppelen
  for (const [x, y] of [[2, 10], [3, 10], [4, 14], [4, 13], [1, 11], [5, 14]]) set(x, y, "#3a8ae8");                              // finnerne
  for (const [x, y, f] of [[2, 13, "#ffb02e"], [1, 14, "#ffd23f"], [3, 12, "#fff4b0"], [0, 15, "#ffb02e"], [2, 14, "#ff7a2a"]]) set(x, y, f);   // flammen
}
const TEGNERE = { isstav, snebold, kaelk, snebombe, israket, tænder, gevær, bazooka, maling, raket, stjernekaster, romerlys, lygte, konfetti, brandslange, atomkaster, tornado, brandbil, ambulance, politibil };
export function værktøjIkon(id) {
  // (et værktøj fra et mod har sin egen tegner med: VÆRKTØJ[id].tegn — se mods.js)
  if (!ikoner[id]) ikoner[id] = tegn(set => (VÆRKTØJ[id].tegn ? VÆRKTØJ[id].tegn(set) : TEGNERE[id] ? TEGNERE[id](set) : spand(set, VÆRKTØJ[id].væske)));
  return ikoner[id];
}


// ---------- 3D-modellerne i hånden ----------
// Tingene i hånden er små legetøjsmodeller af afrundede klodser, rør, kugler og ringe: blank plastik, skinnende
// metal og dele, der lyser. De tegnes i en lille scene for sig med deres eget lys (se spil.js), så de altid står
// skarpt, men alligevel bliver mørke i en hule og farvede ved en lampe.
// Målene er i klodser (spil.js skalerer modellen og dens placering ned), og løbet peger frem (-z).

// En kasse med afrundede kanter: en kasse med tre felter på hver led, hvor de yderste felter bøjes rundt om kanten
function rundKasse(b, h, d, r) {
  const H = [b / 2, h / 2, d / 2], g = new THREE.BoxGeometry(b, h, d, 3, 3, 3);
  r = Math.min(r, H[0], H[1], H[2]) * 0.98;
  if (r < 0.002) return g;
  const p = g.attributes.position, n = g.attributes.normal, a = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    a[0] = p.getX(i); a[1] = p.getY(i); a[2] = p.getZ(i);
    for (let k = 0; k < 3; k++) {
      if (Math.abs(Math.abs(a[k]) - H[k] / 3) < 1e-5) a[k] = Math.sign(a[k]) * (H[k] - r);   // de indre linjer flyttes ud mod kanten
      c[k] = Math.max(r - H[k], Math.min(H[k] - r, a[k]));                                     // det nærmeste punkt i den indre kasse
    }
    const dx = a[0] - c[0], dy = a[1] - c[1], dz = a[2] - c[2], l = Math.hypot(dx, dy, dz) || 1;
    n.setXYZ(i, dx / l, dy / l, dz / l);
    p.setXYZ(i, c[0] + (dx / l) * r, c[1] + (dy / l) * r, c[2] + (dz / l) * r);
  }
  return g;
}

// Et blødt, rundt lysskær (en glorie om flammer og lamper): tegnes én gang og deles af alle modellerne
let glødTekstur = null;
function glød() {
  if (glødTekstur) return glødTekstur;
  const k = document.createElement("canvas"); k.width = k.height = 64;
  const g = k.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(0.35, "rgba(255,255,255,0.45)"); f.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  glødTekstur = new THREE.CanvasTexture(k);
  glødTekstur.colorSpace = THREE.SRGBColorSpace;
  return glødTekstur;
}

// Hvor blankt materialet er
const GLANS = { plast: { shininess: 70, specular: 0x3a3a3a }, metal: { shininess: 90, specular: 0xa8a8a8 }, glas: { shininess: 140, specular: 0xffffff } };

// Byggesættet til én model. Delene i en model deler materialerne (og de smides ud sammen med modellen, se spil.js).
//  art: "plast" blank plastik · "metal" skinnende metal · "glas" meget blankt · "mat" gummi, træ og papir
//       "lys" lyser selv · "plus" lyser og lægges oven i det bagved (flammer og glimt) · "glorie" et blødt lysskær
function byggesæt(model) {
  const M = new Map();
  const mat = (art, farve) => {
    const k = art + farve;
    if (M.has(k)) return M.get(k);
    const plus = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const m = art === "lys" ? new THREE.MeshBasicMaterial({ color: farve })
      : art === "plus" ? new THREE.MeshBasicMaterial({ color: farve, ...plus })
      : art === "glorie" ? new THREE.MeshBasicMaterial({ color: farve, map: glød(), side: THREE.DoubleSide, ...plus })
      : art === "mat" ? new THREE.MeshLambertMaterial({ color: farve })
      : new THREE.MeshPhongMaterial({ color: farve, ...GLANS[art] });
    M.set(k, m);
    return m;
  };
  const læg = (geo, art, farve, p, til = model) => {
    const m = new THREE.Mesh(geo, mat(art, farve));
    if (p) m.position.set(p[0], p[1], p[2]);
    til.add(m);
    return m;
  };
  return {
    mat, læg,
    kasse: (b, h, d, art, farve, p, r = 0.05, til) => læg(rundKasse(b, h, d, r), art, farve, p, til),
    // et rør langs z — rFor er radius forrest (mod -z), rBag bagerst
    rør: (rFor, rBag, l, art, farve, p, til, n = 16) => læg(new THREE.CylinderGeometry(rFor, rBag, l, n).rotateX(-Math.PI / 2), art, farve, p, til),
    // en lodret stang (rTop foroven)
    stang: (rTop, rBund, l, art, farve, p, til, n = 16) => læg(new THREE.CylinderGeometry(rTop, rBund, l, n), art, farve, p, til),
    kugle: (r, art, farve, p, til, n = 16) => læg(new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.75))), art, farve, p, til),
    // en ring rundt om z-aksen (drej den for at lægge den ned)
    ring: (r, t, art, farve, p, til, bue = Math.PI * 2) => læg(new THREE.TorusGeometry(r, t, 8, 28, bue), art, farve, p, til),
    kegle: (r, h, art, farve, p, til, n = 12) => læg(new THREE.ConeGeometry(r, h, n), art, farve, p, til),
    // et blødt lysskær, der vender mod en
    glorie: (r, farve, p, til) => læg(new THREE.PlaneGeometry(r * 2, r * 2), "glorie", farve, p, til),
  };
}

// ---------- Fælles dele ----------
// En flamme: tre lysende kegler og en kugle i hinanden (orange, gul og hvid) og en glorie — den blafrer (opdaterVærktøj)
function lavFlamme(B, til, str = 1) {
  const f = new THREE.Group();
  B.kegle(0.15, 0.5, "plus", "#ff6a10", [0, 0.2, 0], f);
  B.kugle(0.15, "plus", "#ff6a10", [0, -0.05, 0], f, 10);
  B.kegle(0.09, 0.32, "plus", "#ffc030", [0, 0.12, 0], f);
  B.kegle(0.045, 0.16, "plus", "#fff6d0", [0, 0.04, 0], f, 8);
  B.glorie(0.5, "#b84a10", [0, 0.08, 0], f);
  f.scale.setScalar(str);
  til.add(f);
  return f;
}
// Mundingsglimtet: en stjerne, en hvid kerne og en kegle af lys, der blinker et øjeblik ved hvert skud
function lavGlimt(B, til, z, str = 1, farve = "#ffc84a") {
  const g = new THREE.Group(), form = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const v = (i / 16) * Math.PI * 2, r = i % 2 ? 0.2 : i % 4 ? 0.46 : 0.78;
    if (i) form.lineTo(Math.cos(v) * r, Math.sin(v) * r); else form.moveTo(r, 0);
  }
  B.læg(new THREE.ShapeGeometry(form), "plus", farve, [0, 0, 0], g).material.side = THREE.DoubleSide;
  B.læg(new THREE.CircleGeometry(0.2, 12), "plus", "#ffffff", [0, 0, 0.01], g);
  B.læg(new THREE.ConeGeometry(0.28, 1.1, 10, 1, true).rotateX(Math.PI / 2), "plus", farve, [0, 0, -0.55], g);
  B.glorie(0.9, farve, [0, 0, 0.02], g);
  g.position.z = z; g.scale.setScalar(str); g.visible = false;
  til.add(g);
  return g;
}
// Atomtegnet: en prik og tre vinger — fladt, så det kan sidde på en bombe eller en skærm (det vender mod +z)
function atomTegn(B, til, farve, p, art = "mat") {
  const g = new THREE.Group();
  g.position.set(p[0], p[1], p[2]);
  B.læg(new THREE.CircleGeometry(0.028, 12), art, farve, [0, 0, 0.002], g);
  for (let i = 0; i < 3; i++) B.læg(new THREE.RingGeometry(0.045, 0.12, 10, 1, Math.PI / 3 + (i * Math.PI * 2) / 3, Math.PI / 3), art, farve, [0, 0, 0], g);
  til.add(g);
  return g;
}
// Et pistolgreb med riller og en aftrækker i en bøjle (z: hvor grebet sidder)
function pistolgreb(B, z, farve, rille, aftrækker, str = 1) {
  const greb = B.kasse(0.28 * str, 0.66 * str, 0.32 * str, "mat", farve, [0, -0.46 * str, z], 0.1 * str);
  greb.rotation.x = -0.28;
  for (let i = 0; i < 3; i++) B.kasse(0.3 * str, 0.045 * str, 0.34 * str, "plast", rille, [0, (-0.08 - i * 0.13) * str, 0], 0.02, greb);
  B.ring(0.13 * str, 0.028 * str, "metal", "#2b2f38", [0, -0.3 * str, z - 0.33 * str], undefined).rotation.y = Math.PI / 2;
  B.kasse(0.07 * str, 0.16 * str, 0.07 * str, "plast", aftrækker, [0, -0.29 * str, z - 0.36 * str], 0.02).rotation.x = 0.25;
  return greb;
}
// En rille-ring rundt om et rør (fx greb og bånd)
const bånd = (B, r, l, art, farve, z, til) => B.rør(r, r, l, art, farve, [0, 0, z], til, 20);

// ---------- Våbnene ----------
// Geværet: en orange skumblaster med kikkertsigte, en tromle med seks skumpile, der drejer ved hvert skud,
// et blåt løb med gul munding, forgreb, pistolgreb og kolbe — og tre grønne lamper på siden
function bygGevær(B, d) {
  const ORANGE = "#ff8a1e", GUL = "#ffd23f", BLÅ = "#3a7be0", MØRK = "#2b2f38";
  B.kasse(0.46, 0.5, 1.2, "plast", ORANGE, [0, 0, 0.15], 0.12);                      // kroppen
  B.kasse(0.48, 0.07, 1.02, "plast", GUL, [0, 0.07, 0.15], 0.03);                    // gul stribe langs siderne
  B.kasse(0.26, 0.08, 1.0, "metal", MØRK, [0, 0.28, 0.12], 0.03);                    // skinnen på toppen
  for (let i = 0; i < 5; i++) B.kasse(0.28, 0.05, 0.06, "metal", MØRK, [0, 0.33, -0.25 + i * 0.18], 0.01);
  // kikkertsigtet med en lysende linse
  B.kasse(0.1, 0.16, 0.08, "metal", MØRK, [0, 0.4, -0.12], 0.02);
  B.kasse(0.1, 0.16, 0.08, "metal", MØRK, [0, 0.4, 0.24], 0.02);
  B.rør(0.11, 0.11, 0.62, "metal", MØRK, [0, 0.5, 0.05]);
  B.rør(0.15, 0.12, 0.12, "metal", MØRK, [0, 0.5, -0.29]);
  B.rør(0.12, 0.15, 0.1, "metal", MØRK, [0, 0.5, 0.39]);
  B.rør(0.11, 0.11, 0.02, "lys", "#7fe8ff", [0, 0.5, -0.355]);
  B.rør(0.09, 0.09, 0.02, "lys", "#c8fff4", [0, 0.5, 0.445]);
  // tromlen med seks skumpile med røde spidser
  const tromle = new THREE.Group();
  tromle.position.set(0, 0.02, -0.6);
  d.model.add(tromle);
  B.rør(0.27, 0.27, 0.34, "plast", BLÅ, [0, 0, 0], tromle, 18);
  B.rør(0.28, 0.28, 0.05, "metal", "#c8d0d8", [0, 0, -0.15], tromle, 18);
  B.rør(0.28, 0.28, 0.05, "metal", "#c8d0d8", [0, 0, 0.15], tromle, 18);
  for (let i = 0; i < 6; i++) {
    const v = (i / 6) * Math.PI * 2, x = Math.cos(v) * 0.17, y = Math.sin(v) * 0.17;
    B.rør(0.06, 0.06, 0.36, "plast", GUL, [x, y, 0], tromle, 10);
    B.kugle(0.062, "plast", "#ff4a3a", [x, y, -0.19], tromle, 10);
  }
  // løbet med en gul munding
  B.rør(0.12, 0.13, 0.75, "metal", BLÅ, [0, 0.04, -1.1]);
  B.kasse(0.07, 0.08, 0.6, "metal", MØRK, [0, 0.19, -1.05], 0.02);
  B.rør(0.17, 0.17, 0.14, "plast", GUL, [0, 0.04, -1.47], undefined, 20);
  B.ring(0.15, 0.035, "plast", GUL, [0, 0.04, -1.54]);
  B.rør(0.1, 0.1, 0.02, "mat", "#141418", [0, 0.04, -1.545]);
  B.kasse(0.06, 0.12, 0.06, "metal", MØRK, [0, 0.25, -1.42], 0.02);                  // kornet
  // forgrebet under løbet med riller
  B.kasse(0.32, 0.2, 0.5, "plast", BLÅ, [0, -0.15, -1.0], 0.08);
  for (let i = 0; i < 3; i++) B.kasse(0.34, 0.16, 0.04, "mat", MØRK, [0, -0.16, -1.16 + i * 0.15], 0.02);
  pistolgreb(B, 0.45, MØRK, ORANGE, GUL);
  // kolben
  B.kasse(0.32, 0.38, 0.5, "plast", ORANGE, [0, -0.06, 0.95], 0.1);
  B.kasse(0.34, 0.44, 0.1, "mat", MØRK, [0, -0.08, 1.22], 0.04);
  // tre grønne lamper på siden: der er skud nok
  for (let i = 0; i < 3; i++) B.kasse(0.03, 0.07, 0.07, "lys", "#7dff6a", [-0.245, 0.18, 0.3 + i * 0.12], 0.01);
  d.glimt = lavGlimt(B, d.model, -1.6, 0.8);
  d.model.scale.setScalar(0.85);
  d.model.position.set(0, 0.03, -0.1);
  let mål = 0;
  d.opdater = (tid, dt, skud) => {
    if (skud) mål += Math.PI / 3;                                                     // tromlen drejer én pil frem
    tromle.rotation.z += (mål - tromle.rotation.z) * Math.min(1, dt * 18);
  };
  d.model.rotation.set(0.05, 0.12, 0);
}

// Malingspistolen: lyserød og lilla, med en tank med fire lag maling, en dyse med en dråbe og malingsklatter
function bygMaling(B, d) {
  const LYSERØD = "#ff6fb5", LILLA = "#9b4de0", MØRK = "#4a2a5a", METAL = "#c8d0d8";
  B.kasse(0.44, 0.48, 1.05, "plast", LYSERØD, [0, 0, 0.2], 0.14);
  B.kasse(0.46, 0.08, 0.92, "plast", "#ffffff", [0, 0.05, 0.2], 0.03);
  // tanken: fire lag maling bag glas, med metalringe og et blankt glimt
  ["#e8333a", "#ffd23f", "#3a8ae8", "#4cc94a"].forEach((f, i) => B.stang(0.23, 0.23, 0.12, "glas", f, [0, 0.36 + i * 0.12, 0.1], undefined, 20));
  B.stang(0.12, 0.14, 0.1, "metal", METAL, [0, 0.27, 0.1]);
  B.ring(0.235, 0.03, "metal", METAL, [0, 0.31, 0.1]).rotation.x = Math.PI / 2;
  B.ring(0.235, 0.03, "metal", METAL, [0, 0.79, 0.1]).rotation.x = Math.PI / 2;
  B.stang(0.17, 0.24, 0.1, "metal", METAL, [0, 0.85, 0.1], undefined, 20);
  B.kugle(0.07, "plast", LILLA, [0, 0.93, 0.1], undefined, 12);
  B.kasse(0.02, 0.4, 0.05, "lys", "#ffffff", [-0.232, 0.55, 0.04], 0.01);           // glimtet i glasset
  // dysen med en dråbe maling, der hænger
  B.rør(0.09, 0.14, 0.6, "plast", LILLA, [0, 0.02, -0.6]);
  B.rør(0.13, 0.1, 0.12, "plast", "#ffd23f", [0, 0.02, -0.95]);
  B.rør(0.07, 0.07, 0.02, "mat", "#2a1030", [0, 0.02, -1.015]);
  B.kugle(0.055, "glas", "#e8333a", [0, -0.1, -0.98], undefined, 10).scale.set(1, 1.4, 1);
  // pumpen under dysen
  B.kasse(0.3, 0.16, 0.45, "plast", LILLA, [0, -0.17, -0.55], 0.07);
  for (let i = 0; i < 3; i++) B.kasse(0.32, 0.12, 0.04, "mat", MØRK, [0, -0.17, -0.7 + i * 0.15], 0.02);
  pistolgreb(B, 0.48, MØRK, LYSERØD, "#ffd23f");
  // malingsklatter på siden
  for (const [f, y, z, r] of [["#e8333a", 0.1, 0.0, 0.07], ["#3a8ae8", -0.1, 0.38, 0.06], ["#ffd23f", 0.13, 0.52, 0.05], ["#4cc94a", -0.08, 0.06, 0.045]]) {
    B.kugle(r, "plast", f, [-0.215, y, z], undefined, 10).scale.set(0.35, 1, 1);
  }
  d.glimt = lavGlimt(B, d.model, -1.05, 0.55, "#ff8ad0");
  d.model.rotation.set(0.05, 0.12, 0);
  d.model.scale.setScalar(0.85);
  d.model.position.set(0, 0.04, -0.16);
}

// Bazookaen: et olivengrønt rør med kraver og bånd, et kikkertsigte med rød prik og en rød raket foran,
// der forsvinder ved skud og glider frem igen
function bygBazooka(B, d) {
  const OLIVEN = "#5d8a34", MØRK = "#2b2f38", GUL = "#ffd23f";
  B.rør(0.27, 0.27, 2.3, "plast", OLIVEN, [0, 0, 0], undefined, 24);
  B.rør(0.34, 0.3, 0.24, "metal", MØRK, [0, 0, -1.22], undefined, 24);              // forreste krave
  B.rør(0.27, 0.27, 0.02, "mat", "#121214", [0, 0, -1.345], undefined, 24);       // hullet foran
  B.rør(0.29, 0.39, 0.36, "metal", MØRK, [0, 0, 1.3], undefined, 24);               // tragten bagved
  B.rør(0.27, 0.27, 0.02, "mat", "#121214", [0, 0, 1.475], undefined, 24);
  for (const z of [-0.55, 0.15, 0.75]) bånd(B, 0.29, 0.07, "metal", MØRK, z);
  bånd(B, 0.285, 0.22, "plast", GUL, -0.9);                                          // gul-sort advarselsbånd
  for (const z of [-0.97, -0.9, -0.83]) bånd(B, 0.29, 0.025, "mat", "#1a1a1a", z);
  // raketten
  const raket = new THREE.Group();
  d.model.add(raket);
  B.rør(0.2, 0.2, 0.3, "plast", "#e0302a", [0, 0, -1.45], raket);
  B.rør(0.205, 0.205, 0.07, "plast", "#ffffff", [0, 0, -1.55], raket);
  B.rør(0.0, 0.2, 0.42, "plast", "#e0302a", [0, 0, -1.81], raket);
  B.kugle(0.04, "metal", "#e8ecf0", [0, 0, -2.01], raket, 8);
  // kikkertsigtet på venstre side, kornet på toppen
  B.kasse(0.12, 0.12, 0.1, "metal", MØRK, [-0.25, 0.1, -0.15], 0.02);
  B.kasse(0.2, 0.24, 0.55, "metal", MØRK, [-0.36, 0.17, -0.15], 0.06);
  B.rør(0.075, 0.075, 0.02, "lys", "#ff3a3a", [-0.36, 0.18, 0.135]);
  B.rør(0.08, 0.08, 0.02, "lys", "#7fe8ff", [-0.36, 0.18, -0.435]);
  B.kasse(0.06, 0.18, 0.06, "metal", MØRK, [0, 0.33, -1.1], 0.02);
  // greb foran og bagved, og skulderstøtten
  B.kasse(0.18, 0.5, 0.22, "mat", MØRK, [0, -0.45, -0.45], 0.07).rotation.x = 0.15;
  pistolgreb(B, 0.4, MØRK, OLIVEN, GUL, 0.9);
  B.kasse(0.36, 0.14, 0.5, "mat", "#3a3f48", [0, -0.3, 0.85], 0.06);
  d.glimt = lavGlimt(B, d.model, -1.3, 1.1, "#ffa040");
  let ny = 1;                                                                         // 0 lige efter skuddet, 1 når raketten er klar
  d.opdater = (tid, dt, skud) => {
    if (skud) ny = 0;
    ny = Math.min(1, ny + dt * 1.4);
    const k = Math.max(0, (ny - 0.35) / 0.65);                                        // den glider frem efter en lille pause
    raket.position.z = (1 - k * k * (3 - 2 * k)) * 0.9;
  };
  d.model.rotation.set(0.04, 0.26, 0);
  d.model.position.set(0.45, 0.9, 0.9);                                           // på skulderen
}

// Atomkasteren: et tykt metalrør med gul-sorte bånd, pulserende grønne ruder og en skærm med atomtegn —
// og en gul atombombe foran, der vokser frem igen efter hvert skud
function bygAtomkaster(B, d) {
  const GRÅ = "#8a929c", MØRK = "#2f343c", GUL = "#f5d02a", GRØN = "#8cff64";
  B.rør(0.32, 0.32, 1.9, "metal", GRÅ, [0, 0, 0], undefined, 24);
  B.rør(0.37, 0.34, 0.24, "metal", MØRK, [0, 0, -1.04], undefined, 24);
  B.rør(0.3, 0.3, 0.02, "mat", "#121214", [0, 0, -1.165], undefined, 24);        // hullet foran
  B.rør(0.34, 0.42, 0.3, "metal", MØRK, [0, 0, 1.08], undefined, 24);
  B.rør(0.3, 0.3, 0.02, "lys", GRØN, [0, 0, 1.235], undefined, 24);                 // den grønne kerne bagi
  for (const z of [-0.6, 0.5]) {
    bånd(B, 0.335, 0.2, "plast", GUL, z);
    for (const s of [-0.06, 0.06]) bånd(B, 0.34, 0.035, "mat", "#1a1a1a", z + s);
  }
  // de grønne ruder på siden (de pulserer) i en mørk ramme
  B.kasse(0.06, 0.2, 0.86, "metal", MØRK, [-0.3, 0.06, 0.0], 0.03);
  for (let i = 0; i < 4; i++) B.kasse(0.03, 0.13, 0.16, "lys", GRØN, [-0.335, 0.06, -0.3 + i * 0.2], 0.012);
  // skærmen på toppen med et lysende atomtegn
  B.kasse(0.34, 0.1, 0.4, "metal", MØRK, [0, 0.36, 0.25], 0.03);
  B.kasse(0.27, 0.02, 0.32, "lys", "#14301a", [0, 0.415, 0.25], 0.005);
  atomTegn(B, d.model, GRØN, [0, 0.428, 0.25], "lys").rotation.x = -Math.PI / 2;
  // bomben
  const bombe = new THREE.Group();
  bombe.position.z = -1.55;
  d.model.add(bombe);
  B.kugle(0.34, "plast", GUL, [0, 0, 0], bombe, 20).scale.set(1, 1, 1.25);
  B.ring(0.335, 0.04, "plast", "#1a1a1a", [0, 0, 0.05], bombe);
  B.kugle(0.07, "metal", "#c8d0d8", [0, 0, -0.42], bombe, 10);
  atomTegn(B, bombe, "#1a1a1a", [-0.335, 0, -0.1]).rotation.y = -Math.PI / 2;
  atomTegn(B, bombe, "#1a1a1a", [0, 0.335, -0.1]).rotation.x = -Math.PI / 2;
  // greb
  B.kasse(0.18, 0.5, 0.22, "mat", MØRK, [0, -0.48, -0.45], 0.07).rotation.x = 0.15;
  pistolgreb(B, 0.4, MØRK, GUL, GUL, 0.9);
  d.glimt = lavGlimt(B, d.model, -1.3, 1.2, "#b8ff70");
  const grøn = B.mat("lys", GRØN), GRUND = new THREE.Color(GRØN);
  let ny = 1;
  d.opdater = (tid, dt, skud) => {
    if (skud) ny = 0;
    ny = Math.min(1, ny + dt * 0.9);
    const k = Math.max(0, (ny - 0.25) / 0.75), s = k * k * (3 - 2 * k);
    bombe.scale.setScalar(0.01 + 0.99 * s);
    bombe.position.z = -1.0 - 0.55 * s;
    grøn.color.copy(GRUND).multiplyScalar(0.6 + 0.4 * Math.sin(tid * 5) ** 2);       // ruderne pulserer
  };
  d.model.rotation.set(0.04, 0.26, 0);
  d.model.position.set(0.45, 0.45, 0.9);
}

// ---------- Værktøjet ----------
// Tænderen: en lang, rød grilltænder med en metalhals og en flamme, der blafrer
function bygTænder(B, d) {
  const RØD = "#e0302a", GUL = "#ffd23f";
  B.kasse(0.3, 0.42, 0.9, "plast", RØD, [0, 0, 0.35], 0.12);
  const greb = B.kasse(0.26, 0.6, 0.3, "plast", RØD, [0, -0.38, 0.62], 0.1);
  greb.rotation.x = -0.3;
  for (let i = 0; i < 3; i++) B.kasse(0.28, 0.04, 0.32, "mat", "#2b2f38", [0, -0.06 - i * 0.12, 0], 0.015, greb);
  B.kasse(0.07, 0.2, 0.1, "plast", GUL, [0, -0.24, 0.28], 0.02).rotation.x = 0.2;    // aftrækkeren
  B.kasse(0.16, 0.06, 0.2, "plast", GUL, [0, 0.23, 0.45], 0.02);                     // sikringen på toppen
  B.kasse(0.02, 0.1, 0.32, "glas", "#9fd8ff", [-0.152, 0.06, 0.4], 0.008);           // ruden, hvor man ser gassen
  B.rør(0.1, 0.11, 0.1, "metal", "#9aa3ad", [0, 0.05, -0.12]);
  B.rør(0.065, 0.085, 1.2, "metal", "#c8d0d8", [0, 0.05, -0.75]);                    // den lange hals
  B.rør(0.075, 0.07, 0.14, "metal", "#6b7078", [0, 0.05, -1.4]);
  d.flamme = lavFlamme(B, d.model, 0.9);
  d.flamme.position.set(0, 0.17, -1.5);
  d.model.rotation.set(0.1, 0.15, 0);
}

// En spand: tilspidset metal med kant, bånd og hank — vandet er blankt, lavaen gløder og bobler
function bygSpand(B, d, [lys, mørk], lava) {
  const METAL = "#b8c0c8", MØRK = "#7a828c";
  B.læg(new THREE.CylinderGeometry(0.46, 0.36, 0.82, 24, 1, true), "metal", METAL).material.side = THREE.DoubleSide;   // åben foroven
  B.stang(0.36, 0.36, 0.02, "metal", MØRK, [0, -0.41, 0], undefined, 24);
  B.ring(0.46, 0.04, "metal", MØRK, [0, 0.41, 0]).rotation.x = Math.PI / 2;
  for (const [y, r] of [[-0.15, 0.393], [0.15, 0.43]]) B.ring(r, 0.022, "metal", MØRK, [0, y, 0]).rotation.x = Math.PI / 2;
  B.stang(0.43, 0.43, 0.04, lava ? "lys" : "glas", mørk, [0, 0.355, 0], undefined, 24);
  B.stang(lava ? 0.26 : 0.36, lava ? 0.26 : 0.36, 0.03, lava ? "lys" : "glas", lys, [0.03, 0.37, 0.03], undefined, 24);
  const bobler = [];
  if (lava) {
    for (const [x, z, r] of [[0.15, -0.1, 0.06], [-0.18, 0.12, 0.05], [0.05, 0.2, 0.045]]) bobler.push(B.kugle(r, "lys", "#fff0a0", [x, 0.38, z], undefined, 10));
    for (const [x, z] of [[-0.12, -0.2], [0.22, 0.12]]) B.kugle(0.07, "mat", "#5a1808", [x, 0.375, z], undefined, 10).scale.set(1, 0.25, 1);
    B.glorie(0.6, "#ff8a30", [0, 0.5, 0]);
  } else {
    B.kugle(0.06, "lys", "#ffffff", [-0.16, 0.38, -0.1], undefined, 8).scale.set(1.6, 0.2, 0.8);   // glimt i vandet
  }
  // hanken: en bue med et greb og nitter
  B.ring(0.45, 0.028, "metal", MØRK, [0, 0.42, 0], undefined, Math.PI);
  const greb = B.stang(0.06, 0.06, 0.32, "mat", "#2b2f38", [0, 0.87, 0], undefined, 10);
  greb.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) B.kugle(0.05, "metal", MØRK, [s * 0.455, 0.42, 0], undefined, 8);
  if (lava) d.opdater = tid => bobler.forEach((b, i) => b.scale.setScalar(0.5 + 0.6 * Math.abs(Math.sin(tid * (2.1 + i * 0.7) + i))));
  d.model.rotation.set(0.35, 0.6, 0);
}

// Brandslangen: en messingdyse med et rødt håndtag og en rød slange, der bugter sig bagud og ned
function bygBrandslange(B, d) {
  const MESSING = "#d9a520", MØRK = "#8a6a10";
  B.rør(0.09, 0.16, 0.7, "metal", MESSING, [0, 0, -0.45]);
  B.rør(0.12, 0.12, 0.1, "metal", MØRK, [0, 0, -0.85]);
  B.ring(0.1, 0.025, "metal", MØRK, [0, 0, -0.9]);
  B.rør(0.06, 0.06, 0.02, "mat", "#101418", [0, 0, -0.9]);
  for (let i = 0; i < 3; i++) bånd(B, 0.158 - i * 0.012, 0.04, "mat", "#2b2f38", -0.18 - i * 0.1);
  B.rør(0.2, 0.2, 0.2, "metal", MØRK, [0, 0, -0.02]);
  B.kasse(0.1, 0.06, 0.5, "plast", "#e0302a", [0, 0.2, -0.25], 0.02).rotation.x = 0.12;   // håndtaget, der åbner for vandet
  B.kasse(0.08, 0.14, 0.08, "metal", MØRK, [0, 0.13, -0.02], 0.02);
  pistolgreb(B, 0.25, "#2b2f38", "#e0302a", MESSING, 0.85);
  // slangen
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const kurve = new THREE.CatmullRomCurve3([V(0, 0, 0.1), V(0, -0.04, 0.5), V(0.1, -0.35, 0.95), V(0.25, -0.95, 1.15), V(0.35, -1.7, 1.1)]);
  B.læg(new THREE.TubeGeometry(kurve, 28, 0.13, 10), "plast", "#d8262a");
  B.rør(0.17, 0.17, 0.14, "metal", MESSING, [0, 0, 0.16]);
  d.model.rotation.set(0.05, 0.12, 0);
}

// ---------- Fyrværkeriet ----------
// Raketten: rød med guldbånd, hvide stjerner, finner, en gul næse og en lang pind
function bygRaket(B, d) {
  const RØD = "#e0302a", GULD = "#ffd23f";
  B.stang(0.22, 0.22, 1.0, "plast", RØD, [0, 0, 0], undefined, 20);
  for (const y of [-0.3, 0.05, 0.32]) B.stang(0.226, 0.226, 0.06, "metal", GULD, [0, y, 0], undefined, 20);
  for (const [y, v] of [[-0.12, 2.6], [0.2, 3.4], [-0.12, 3.9]]) B.læg(new THREE.OctahedronGeometry(0.06), "plast", "#ffffff", [Math.cos(v) * 0.22, y, Math.sin(v) * 0.22]);
  B.stang(0.0, 0.24, 0.45, "plast", GULD, [0, 0.72, 0], undefined, 20);
  B.kugle(0.05, "metal", "#ffffff", [0, 0.95, 0], undefined, 8);
  for (let i = 0; i < 4; i++) {
    const v = (i * Math.PI) / 2 + 0.4;
    B.kasse(0.2, 0.32, 0.04, "plast", GULD, [Math.cos(v) * 0.28, -0.4, Math.sin(v) * 0.28], 0.015).rotation.y = -v;
  }
  B.stang(0.035, 0.035, 1.5, "mat", "#a8743a", [0.25, -0.95, 0], undefined, 8);
  B.stang(0.02, 0.02, 0.16, "mat", "#2a2a2a", [0, -0.58, 0], undefined, 6);          // lunten
  d.model.rotation.set(0.2, 0.4, 0.25);
}
// Romerlyset: et rør med blå og hvide striber og en lyserød kugle i toppen, der blafrer
function bygRomerlys(B, d) {
  for (let i = 0; i < 6; i++) B.stang(0.17, 0.17, 0.22, "plast", i % 2 ? "#ffffff" : "#3a6fe0", [0, -0.55 + i * 0.22, 0], undefined, 18);
  B.stang(0.19, 0.19, 0.06, "metal", "#ffd23f", [0, 0.6, 0], undefined, 18);
  B.stang(0.19, 0.19, 0.06, "metal", "#ffd23f", [0, -0.66, 0], undefined, 18);
  B.stang(0.12, 0.12, 0.02, "mat", "#1a1a1a", [0, 0.635, 0], undefined, 14);
  B.stang(0.08, 0.1, 0.5, "mat", "#a8743a", [0, -0.92, 0], undefined, 10);
  d.flamme = new THREE.Group();
  d.flamme.position.y = 0.8;
  d.model.add(d.flamme);
  B.kugle(0.12, "plus", "#ff6fd0", [0, 0, 0], d.flamme, 12);
  B.kugle(0.06, "plus", "#ffffff", [0, 0, 0], d.flamme, 8);
  B.glorie(0.45, "#ff6fd0", [0, 0, 0], d.flamme);
  d.model.rotation.set(0.25, 0.3, 0.3);
}
// Ønskelygten: en rund papirlygte, der gløder lysest forneden, hvor flammen sidder
function bygLygte(B, d) {
  const profil = [[0.2, -0.5], [0.42, -0.36], [0.5, -0.05], [0.47, 0.28], [0.35, 0.48], [0.12, 0.56], [0, 0.57]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(profil, 20), p = geo.attributes.position, farver = [];
  const nede = new THREE.Color("#fff0a0"), oppe = new THREE.Color("#ff8a2a"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(nede).lerp(oppe, (p.getY(i) + 0.5) / 1.07); farver.push(c.r, c.g, c.b); }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(farver, 3));
  const skærm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  d.model.add(skærm);
  for (const [y, r] of [[-0.36, 0.425], [0.28, 0.475]]) B.ring(r, 0.02, "lys", "#d86a10", [0, y, 0]).rotation.x = Math.PI / 2;
  B.kasse(0.42, 0.03, 0.03, "mat", "#5a4030", [0, -0.5, 0], 0.01);
  B.kasse(0.03, 0.03, 0.42, "mat", "#5a4030", [0, -0.5, 0], 0.01);
  B.glorie(0.9, "#ffb050", [0, 0, 0.6]);
  d.flamme = lavFlamme(B, d.model, 0.5);
  d.flamme.position.y = -0.46;
  d.model.rotation.set(0.2, 0.5, 0);
}
// Konfettikanonen: en stribet kegle, der peger frem, fuld af konfetti, med et greb og en snor at trække i
function bygKonfetti(B, d) {
  const STRIBER = ["#ff6fd0", "#ffd23f", "#4fc8ff", "#7dff6a"];
  for (let i = 0; i < 4; i++) B.rør(0.12 + (i + 1) * 0.07, 0.12 + i * 0.07, 0.25, "plast", STRIBER[i], [0, 0.05, -0.12 - i * 0.25 - 0.125], undefined, 20);
  B.ring(0.4, 0.03, "metal", "#ffd23f", [0, 0.05, -1.12]);
  B.rør(0.36, 0.36, 0.01, "mat", "#3a2a4a", [0, 0.05, -1.126], undefined, 20);
  const FARVER = ["#ff3a6a", "#ffd23f", "#3a8ae8", "#4cc94a", "#ffffff", "#ff8a1e"];
  for (let i = 0; i < 16; i++) {
    const v = Math.random() * Math.PI * 2, r = Math.random() * 0.3;
    const s = B.kasse(0.09, 0.02, 0.06, "plast", FARVER[i % FARVER.length], [Math.cos(v) * r, 0.05 + Math.sin(v) * r, -1.12 - Math.random() * 0.12], 0.005);
    s.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  }
  B.kasse(0.3, 0.32, 0.5, "plast", "#9b4de0", [0, 0.02, 0.3], 0.08);
  pistolgreb(B, 0.45, "#2b2f38", "#9b4de0", "#ffd23f", 0.85);
  B.stang(0.015, 0.015, 0.3, "mat", "#ffffff", [0, 0.02, 0.7], undefined, 6).rotation.x = Math.PI / 2;   // snoren
  B.ring(0.07, 0.02, "plast", "#ffd23f", [0, 0.02, 0.88]).rotation.y = Math.PI / 2;
  d.model.rotation.set(0.05, 0.1, 0);
}
// Stjernekasteren: en tynd tråd med et lysende glimt i toppen, hvor gnisterne springer til alle sider
function bygStjernekaster(B, d) {
  B.stang(0.03, 0.03, 1.5, "metal", "#9aa3ad", [0, 0, 0], undefined, 6);
  B.stang(0.07, 0.07, 0.8, "mat", "#5a5f66", [0, 0.25, 0], undefined, 8);
  B.stang(0.05, 0.07, 0.08, "mat", "#2a2a2a", [0, 0.69, 0], undefined, 8);
  d.flamme = new THREE.Group();
  d.flamme.position.y = 0.76;
  d.model.add(d.flamme);
  B.kugle(0.1, "plus", "#fff3a0", [0, 0, 0], d.flamme, 10);
  B.glorie(0.5, "#ffd23f", [0, 0, 0], d.flamme);
  const gnister = new THREE.Group();
  d.flamme.add(gnister);
  for (let i = 0; i < 10; i++) {
    const l = 0.18 + Math.random() * 0.25, g = B.kasse(0.025, l, 0.025, "lys", i % 3 ? "#ffd23f" : "#ffffff", [0, 0, 0], 0, gnister);
    g.geometry.translate(0, l / 2 + 0.06, 0);
    g.rotation.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3);
  }
  d.opdater = () => gnister.children.forEach(g => { g.rotation.x += 2.2 + Math.random(); g.rotation.z += 1.3 + Math.random(); });
  d.model.rotation.set(0.3, 0.3, 0.5);
}

// Tornadomageren: en lille tornado af ringe, der snurrer og vugger, med småstykker, der flyver rundt
function bygTornado(B, d) {
  B.stang(0.22, 0.26, 0.12, "plast", "#5a6ab0", [0, -0.72, 0], undefined, 18);
  B.ring(0.24, 0.025, "lys", "#9fd8ff", [0, -0.66, 0]).rotation.x = Math.PI / 2;
  const hvirvel = new THREE.Group();
  d.model.add(hvirvel);
  const ringe = [];
  for (let i = 0; i < 9; i++) {
    const r = B.ring(0.06 + i * 0.065, 0.035 + i * 0.008, "mat", i % 2 ? "#c8ccd2" : "#9aa2ac", [0, -0.6 + i * 0.16, 0], hvirvel);
    r.rotation.x = Math.PI / 2;
    ringe.push(r);
  }
  const stykker = new THREE.Group();
  stykker.position.y = 0.3;
  d.model.add(stykker);
  for (const [v, f, y] of [[0, "#8a5a2b", 0], [2.1, "#4cb748", 0.25], [4.2, "#8a929c", -0.2]]) B.kasse(0.08, 0.08, 0.08, "plast", f, [Math.cos(v) * 0.62, y, Math.sin(v) * 0.62], 0.02, stykker);
  d.opdater = tid => {
    hvirvel.rotation.y = tid * 7;
    ringe.forEach((r, i) => { r.position.x = Math.sin(tid * 3 + i * 0.6) * 0.05 * (i / 8); r.position.z = Math.cos(tid * 2.6 + i * 0.5) * 0.04 * (i / 8); });
    stykker.rotation.y = tid * 4;
  };
  d.model.rotation.set(0.2, 0.3, 0.2);
}

// En legetøjsbil: rund karrosseri, ruder, hjul med fælge, lygter og en sirene, der blinker skiftevis
function bygBil(B, d, slags) {
  const [lak, stribe, sirene] = {
    brandbil: ["#d8262a", "#f4f4f0", ["#3a7bff", "#3a7bff"]],
    ambulance: ["#f4f4f0", "#e0302a", ["#3a7bff", "#ff4a3a"]],
    politi: ["#f4f4f0", "#2a4ad8", ["#3a7bff", "#ff4a3a"]],
  }[slags];
  const GLAS = "#9fd8ff";
  B.kasse(0.62, 0.32, 1.25, "plast", lak, [0, 0.12, 0], 0.08);                       // underdelen
  B.kasse(0.64, 0.07, 1.22, "plast", stribe, [0, 0.1, 0], 0.03);
  B.kasse(0.66, 0.08, 0.14, "metal", "#9aa3ad", [0, 0.02, -0.62], 0.03);             // kofangere
  B.kasse(0.66, 0.08, 0.14, "metal", "#9aa3ad", [0, 0.02, 0.62], 0.03);
  const [hz, hd, hh] = slags === "ambulance" ? [0.15, 0.9, 0.45] : slags === "brandbil" ? [-0.32, 0.5, 0.34] : [0.05, 0.6, 0.3];
  B.kasse(0.58, hh, hd, "plast", lak, [0, 0.28 + hh / 2, hz], 0.07);                 // førerhuset (ambulancen: den høje kasse)
  const ry = 0.28 + hh * 0.6, front = hz - hd / 2, sd = Math.min(0.3, hd * 0.7);
  B.kasse(0.6, hh * 0.42, sd, "glas", GLAS, [0, ry, front + sd / 2 + 0.05], 0.03);                // sideruderne
  B.kasse(0.5, hh * 0.42, 0.02, "glas", GLAS, [0, ry, front - 0.006], 0.008);                       // forruden
  // hjul med fælge
  for (const s of [-1, 1]) for (const z of [-0.4, 0.4]) {
    const dæk = B.stang(0.15, 0.15, 0.12, "mat", "#22252a", [s * 0.31, -0.06, z], undefined, 16);
    dæk.rotation.z = Math.PI / 2;
    B.stang(0.08, 0.08, 0.13, "metal", "#d8dee4", [s * 0.315, -0.06, z], undefined, 12).rotation.z = Math.PI / 2;
  }
  // forlygter og baglygter
  for (const x of [-0.2, 0.2]) {
    B.kasse(0.12, 0.08, 0.04, "lys", "#fff3a0", [x, 0.16, -0.63], 0.02);
    B.kasse(0.1, 0.07, 0.04, "lys", "#ff3a3a", [x, 0.16, 0.63], 0.02);
  }
  // sirenen på taget (hver lampe har sit eget materiale, så de kan blinke skiftevis)
  const tag = 0.28 + hh, lamper = sirene.map((f, i) => {
    const m = new THREE.Mesh(rundKasse(0.16, 0.08, 0.14, 0.03), new THREE.MeshBasicMaterial({ color: f }));
    m.position.set(i ? 0.1 : -0.1, tag + 0.04, hz + (slags === "ambulance" ? -0.3 : 0));
    m.userData.grund = new THREE.Color(f);
    d.model.add(m);
    return m;
  });
  if (slags === "brandbil") {                                                          // stigen ovenpå
    for (const x of [-0.14, 0.14]) B.kasse(0.04, 0.04, 0.66, "metal", "#d0d6de", [x, 0.31, 0.27], 0.01);
    for (let i = 0; i < 5; i++) B.kasse(0.28, 0.03, 0.03, "metal", "#d0d6de", [0, 0.31, 0.0 + i * 0.13], 0.01);
  } else if (slags === "ambulance") {                                                  // et rødt kors på siden
    B.kasse(0.02, 0.22, 0.07, "plast", "#e0302a", [-0.30, 0.52, 0.25], 0.005);
    B.kasse(0.02, 0.07, 0.22, "plast", "#e0302a", [-0.30, 0.52, 0.25], 0.005);
  }
  d.opdater = tid => {
    const t = Math.floor(tid * 5) % 2;
    lamper.forEach((m, i) => m.material.color.copy(m.userData.grund).multiplyScalar(i === t ? 1 : 0.2));
  };
  d.model.rotation.set(0.25, 0.8, 0);
}

// Hammeren: en klohammer med træskaft, gummigreb og et stålhoved med slagflade og klo
function bygHammer(B, d) {
  const STÅL = "#9aa3ad";
  B.stang(0.07, 0.085, 1.25, "mat", "#a8743a", [0, -0.05, 0], undefined, 12);
  B.stang(0.1, 0.1, 0.46, "plast", "#d8302a", [0, -0.45, 0], undefined, 14);
  for (let i = 0; i < 4; i++) B.ring(0.1, 0.018, "mat", "#2b2f38", [0, -0.62 + i * 0.11, 0]).rotation.x = Math.PI / 2;
  B.stang(0.11, 0.11, 0.05, "plast", "#2b2f38", [0, -0.69, 0], undefined, 14);
  B.kasse(0.2, 0.14, 0.2, "metal", "#6b7078", [0, 0.45, 0], 0.03);
  B.kasse(0.6, 0.24, 0.26, "metal", STÅL, [0.04, 0.6, 0], 0.05);
  B.stang(0.15, 0.15, 0.14, "metal", STÅL, [0.38, 0.6, 0], undefined, 16).rotation.z = Math.PI / 2;
  B.stang(0.155, 0.155, 0.05, "metal", "#d8dee4", [0.47, 0.6, 0], undefined, 16).rotation.z = Math.PI / 2;   // slagfladen
  for (const z of [-0.06, 0.06]) B.kasse(0.42, 0.09, 0.07, "metal", STÅL, [-0.4, 0.53, z], 0.03).rotation.z = 0.45;   // kløen
  d.model.rotation.set(0.2, 0.3, 0.5);
}

// Isstaven: en lys stav med blå bånd og en iskrystal i toppen, der drejer og gløder (mere, når den fryser)
function bygIsstav(B, d) {
  B.stang(0.05, 0.065, 1.3, "mat", "#dfe9f4", [0, -0.1, 0], undefined, 10);
  for (const y of [-0.55, -0.3, 0.45]) B.ring(0.068, 0.02, "metal", "#8fb8e0", [0, y, 0]).rotation.x = Math.PI / 2;
  B.kegle(0.12, 0.2, "metal", "#bcd8f0", [0, 0.62, 0]).rotation.x = Math.PI;      // holderen til krystallen
  const krystal = B.læg(new THREE.OctahedronGeometry(0.2), "glas", "#9fe8ff", [0, 0.88, 0]);
  krystal.scale.set(0.8, 1.5, 0.8);
  const kerne = B.læg(new THREE.OctahedronGeometry(0.09), "lys", "#ffffff", [0, 0.88, 0]);
  const glorie = B.glorie(0.45, "#7fdcff", [0, 0.88, 0]);
  for (const v of [0, 2.1, 4.2]) B.læg(new THREE.OctahedronGeometry(0.06), "glas", "#c8f4ff", [Math.cos(v) * 0.13, 0.7, Math.sin(v) * 0.13]).scale.set(0.7, 1.6, 0.7);
  let glød = 0;
  d.opdater = (tid, dt, skud) => {
    if (skud) glød = 1;
    glød = Math.max(0, glød - dt * 3);
    krystal.rotation.y = tid * 1.5; kerne.rotation.y = -tid * 2;
    glorie.scale.setScalar(0.85 + Math.sin(tid * 4) * 0.12 + glød * 0.5);
  };
  d.model.rotation.set(-0.55, 0.2, 0.15);
}
// Snebolden i hånden: en klump sne — en ny bliver klappet sammen efter hvert kast
function bygSnebold(B, d) {
  const g = new THREE.Group(); d.model.add(g);
  B.kugle(0.3, "mat", "#f8fcff", [0, 0, 0], g, 14);
  for (const [x, y, z, r] of [[0.18, 0.12, 0.14, 0.12], [-0.16, 0.16, -0.1, 0.11], [0.05, -0.2, 0.18, 0.1], [-0.2, -0.08, 0.15, 0.09]]) B.kugle(r, "mat", "#eaf4ff", [x, y, z], g, 8);
  let ny = 1;
  d.opdater = (tid, dt, skud) => { if (skud) ny = 0; ny = Math.min(1, ny + dt * 3); g.scale.setScalar(0.05 + 0.95 * ny); };
  d.model.rotation.set(0.2, 0.3, 0);
}

// En lille rød kælk i hånden: brædder, ben og meder, der krummer op foran, og en snor
function bygKælk(B, d) {
  const g = new THREE.Group(); d.model.add(g);
  for (const z of [-0.36, -0.12, 0.12, 0.36]) B.kasse(0.5, 0.05, 0.2, "plast", "#d8262a", [0, 0.1, z], 0.02, g);   // brædderne
  B.kasse(0.52, 0.02, 0.9, "plast", "#ffd23f", [0, 0.07, 0], 0.01, g);                                           // en gul kant
  for (const sx of [-1, 1]) {
    for (const z of [-0.3, 0, 0.3]) B.kasse(0.04, 0.1, 0.04, "mat", "#8a5a2a", [sx * 0.22, 0.02, z], 0.01, g);     // benene
    B.kasse(0.04, 0.03, 0.95, "metal", "#d0d8e0", [sx * 0.22, -0.04, 0], 0.01, g);                                 // meden
    B.kasse(0.04, 0.16, 0.04, "metal", "#d0d8e0", [sx * 0.22, 0.03, 0.5], 0.01, g);                                // der krummer op foran
    B.kasse(0.04, 0.04, 0.1, "metal", "#d0d8e0", [sx * 0.22, 0.11, 0.46], 0.01, g);
  }
  B.kasse(0.5, 0.04, 0.05, "mat", "#8a5a2a", [0, 0.13, 0.46], 0.01, g);                                          // stangen foran
  B.kasse(0.02, 0.02, 0.3, "mat", "#f4e2b0", [0, 0.16, 0.6], 0.01, g);                                           // snoren
  d.model.rotation.set(0.35, 0.5, 0.1);
  d.model.position.set(0, 0.02, -0.08);
}

// En stor snebombe i hånden: hvid kugle, blåt bånd og en lysende krystal
function bygSnebombe(B, d) {
  const g = new THREE.Group(); d.model.add(g);
  B.kugle(0.36, "mat", "#f8fcff", [0, 0, 0], g, 14);
  B.kasse(0.74, 0.1, 0.74, "plast", "#3a8ae8", [0, 0, 0], 0.04, g);
  B.kasse(0.1, 0.22, 0.1, "glas", "#7fe8ff", [0, 0.42, 0], 0.02, g);
  let ny = 1;
  d.opdater = (tid, dt, skud) => { if (skud) ny = 0; ny = Math.min(1, ny + dt * 1.2); g.scale.setScalar(0.05 + 0.95 * ny); g.rotation.y = tid * 0.8; };
  d.model.rotation.set(0.2, 0.3, 0);
}
// En lille israket i hånden: lyseblå krop, hvid næse og blå finner
function bygIsraket(B, d) {
  const g = new THREE.Group(); d.model.add(g);
  B.kasse(0.22, 0.22, 0.7, "plast", "#bfe6ff", [0, 0, 0], 0.08, g);
  B.kasse(0.14, 0.14, 0.18, "plast", "#f4fbff", [0, 0, 0.42], 0.05, g);
  B.kasse(0.12, 0.08, 0.18, "glas", "#7fdcff", [0, 0.13, 0.12], 0.03, g);
  for (const [x, y] of [[0.16, 0], [-0.16, 0], [0, -0.16]]) B.kasse(x ? 0.12 : 0.03, x ? 0.03 : 0.12, 0.16, "plast", "#3a8ae8", [x, y, -0.3], 0.01, g);
  d.model.rotation.set(0.5, 0.6, 0.1);
}

const MODELLER = {
  isstav: bygIsstav, snebold: bygSnebold, kaelk: bygKælk, snebombe: bygSnebombe, israket: bygIsraket,
  gevær: bygGevær, maling: bygMaling, bazooka: bygBazooka, atomkaster: bygAtomkaster, tænder: bygTænder, brandslange: bygBrandslange,
  raket: bygRaket, romerlys: bygRomerlys, lygte: bygLygte, konfetti: bygKonfetti, stjernekaster: bygStjernekaster, tornado: bygTornado, hammer: bygHammer,
};

// Svarer { model, flamme, glimt, opdater }: flammen blafrer, glimtet blinker ved hvert skud,
// og opdater(tid, dt, skud) bevæger resten (en tromle, der drejer, en sirene, der blinker, en tornado, der snurrer)
export function værktøjModel(id) {
  const model = new THREE.Group(), B = byggesæt(model);
  const d = { model, flamme: null, glimt: null, opdater: null };
  if (VÆRKTØJ[id]?.byg) VÆRKTØJ[id].byg(B, d);                   // et værktøj fra et mod bygger selv sin model (mods.js)
  else if (MODELLER[id]) MODELLER[id](B, d);
  else if (VÆRKTØJ[id]?.bil) bygBil(B, d, VÆRKTØJ[id].bil);
  else bygSpand(B, d, VÆRKTØJ[id]?.væske || ["#8fc4ff", "#3a7fe0"], id === "lava");
  return d;
}
// Hvert billede: flammen blafrer, glimtet vises et øjeblik efter et skud (drejet lidt tilfældigt), og resten bevæger sig
export function opdaterVærktøj(d, tid, dt = 0, skud = false) {
  if (!d) return;
  const { flamme, glimt } = d;
  if (flamme) flamme.scale.set(1 + Math.sin(tid * 23) * 0.12, 1 + Math.sin(tid * 17 + 1) * 0.2, 1 + Math.cos(tid * 19) * 0.12);
  if (glimt) {
    glimt.userData.t = skud ? 0.07 : Math.max(0, (glimt.userData.t || 0) - dt);
    glimt.visible = glimt.userData.t > 0;
    if (skud) { glimt.rotation.z = Math.random() * Math.PI; glimt.userData.s ??= glimt.scale.x; glimt.scale.setScalar(glimt.userData.s * (0.8 + Math.random() * 0.4)); }
  }
  d.opdater?.(tid, dt, skud);
}
