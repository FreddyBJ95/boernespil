// ===== Landsbyboerne i Den uendelige verden (og i Frostlandet: FROSTBOER) =====
// Seks forskellige landsbyboere bor i husene i landsbyerne: Bager Bent, Bonde Birthe, Fisker Frits, Smeden Sune,
// Blomster-Bella og Musikant Mads. Tre af dem går også en tur ad stierne ved pladsen derhjemme.
//   · De går frem og tilbage mellem deres hus og brønden — og står og snakker lidt ved begge ender.
//   · Om natten går de ind og sover (så er det monstrenes tur).
//   · Tryk på en landsbybo: den vender sig om, vinker, siger noget sødt og giver en lille gave.
// Sammen: alle tablets regner landsbyboernes vej ud fra det fælles ur (det samme som døgnet), så de står
// det samme sted hos alle — uden at der sendes noget over nettet.

import * as THREE from "./three.js";
import { byggDyr, lavSkygge, placerSkygge, øjne } from "./dyr.js";
import { MIDT, HJEMHØJDE } from "./uendelig.js";

// ---------- Sådan ser de ud (klodser som dyrene i dyr.js: 16 pixels = 1 blok, +z er forrest) ----------
// person() bygger en krop med ben, arme (der svinger) og et hoved med ansigt — resten er tøj, hatte og ting i hænderne.
function person({ hud = "#f1c28d", trøje, bukser, sko = "#4a3020", hår = "#6b4a2b", krop = [], hoved = [], venstre = [], højre = [], langtHår = false }) {
  const næse = new THREE.Color(hud).multiplyScalar(0.9).getStyle();
  return [
    { s: [8, 10, 5], p: [0, 15, 0], f: trøje, m: "stof", børn: krop },
    ...[-2, 2].map((x, i) => ({ s: [3.6, 10, 3.6], p: [x, 5, 0], f: bukser, m: "stof", rolle: "ben", fase: i * Math.PI,
      børn: [{ s: [3.8, 2, 4.8], p: [x, 1, 0.6], f: sko }] })),
    { s: [3, 9, 3], p: [-5.5, 15.5, 0], f: trøje, m: "stof", rolle: "skulder", fase: Math.PI,
      børn: [{ s: [2.8, 2.6, 2.8], p: [-5.5, 10.2, 0], f: hud, m: "hud" }, ...venstre] },
    { s: [3, 9, 3], p: [5.5, 15.5, 0], f: trøje, m: "stof", rolle: "skulder", fase: 0,
      børn: [{ s: [2.8, 2.6, 2.8], p: [5.5, 10.2, 0], f: hud, m: "hud" }, ...højre] },
    { s: [8, 8, 8], p: [0, 24, 0], f: hud, m: "hud", rolle: "hoved", børn: [
      ...øjne(1.9, 24.8, 4.1, 1.8),
      { s: [1.2, 1.4, 0.6], p: [0, 23.4, 4.3], f: næse },
      { s: [2.6, 0.8, 0.4], p: [0, 21.9, 4.1], f: "#b5433b" },
      { s: [1.4, 0.9, 0.4], p: [-2.8, 22.8, 4.05], f: "#ff9e9e" }, { s: [1.4, 0.9, 0.4], p: [2.8, 22.8, 4.05], f: "#ff9e9e" },
      { s: [8.4, 2, 8.4], p: [0, 28.1, 0], f: hår },
      { s: [8.4, langtHår ? 10 : 5, 1.2], p: [0, langtHår ? 23.1 : 25.6, -3.8], f: hår },
      { s: [1.2, 3, 7], p: [-4.1, 26, -0.4], f: hår }, { s: [1.2, 3, 7], p: [4.1, 26, -0.4], f: hår },
      ...hoved,
    ] },
  ];
}

export const LANDSBYBOER = [
  { id: "bager", navn: "Bager Bent", ikon: "🧑‍🍳", gave: ["Kage", "Honningkage"], boble: "🍰",
    linjer: ["Hej! Jeg er Bager Bent. Mine kager er de bedste i hele landet!", "Mmm, kan du dufte det friske brød?", "Jeg står op, før solen gør, og bager boller."],
    gaveTekst: "Værsgo, en kage til dig!",
    dele: person({ trøje: "#f4f0e8", bukser: "#4a4a5a", hår: "#7a4a22",
      krop: [{ s: [1, 1, 0.5], p: [0, 17.5, 2.6], f: "#3a3a4a" }, { s: [1, 1, 0.5], p: [0, 14.5, 2.6], f: "#3a3a4a" }, { s: [8.4, 1.4, 5.4], p: [0, 10.8, 0], f: "#d8d0c0" }],
      hoved: [{ s: [3.6, 0.9, 0.5], p: [0, 22.8, 4.4], f: "#6b4a2b" }, { s: [8, 2, 8], p: [0, 28.6, 0], f: "#ffffff", m: "stof" }, { s: [9, 5, 9], p: [0, 31.8, 0], f: "#ffffff", m: "uld" }],
      venstre: [{ s: [1.8, 1.8, 8], p: [-5.5, 10.2, 2.8], f: "#e0a050", m: "træ" }] }) },
  { id: "bonde", navn: "Bonde Birthe", ikon: "👩‍🌾", gave: ["Gulerod", "Hvede"], boble: "🥕",
    linjer: ["Goddag! Jeg passer mine gulerødder og mine dyr.", "Har du set min ko? Hun er lyserød med hvide prikker!", "Hønsene har lagt hele ti æg i dag."],
    gaveTekst: "Her er en sprød gulerod til dig!",
    dele: person({ trøje: "#e05a4a", bukser: "#3a6ad8", sko: "#5a3a1a", hår: "#c8642a", langtHår: true,
      krop: [{ s: [6.4, 5, 0.5], p: [0, 13, 2.7], f: "#3a6ad8", m: "stof" }, { s: [1.2, 5, 0.5], p: [-2.4, 17.5, 2.7], f: "#3a6ad8" }, { s: [1.2, 5, 0.5], p: [2.4, 17.5, 2.7], f: "#3a6ad8" }],
      hoved: [{ s: [13, 0.8, 13], p: [0, 28.8, 0], f: "#e8c85a", m: "træ" }, { s: [7.4, 3, 7.4], p: [0, 30.6, 0], f: "#e8c85a", m: "træ" }, { s: [7.6, 0.9, 7.6], p: [0, 29.6, 0], f: "#d83a3a" }],
      højre: [{ s: [0.8, 15, 0.8], p: [5.5, 12, 2], f: "#8a5a30", m: "træ" }, { s: [3.2, 0.8, 0.8], p: [5.5, 19.4, 2], f: "#a8a8b0" },
        ...[4.3, 5.5, 6.7].map(x => ({ s: [0.6, 2.6, 0.6], p: [x, 21, 2], f: "#a8a8b0" }))] }) },
  { id: "fisker", navn: "Fisker Frits", ikon: "🎣", gave: ["Havlygte", "Tang"], boble: "🐟",
    linjer: ["Ahoj! Jeg har fanget hundrede fisk i dag!", "Havet er stort og blåt, og der bor en hval derude.", "Når det regner, tager jeg min gule regnfrakke på."],
    gaveTekst: "Jeg fandt en havlygte på havets bund. Den må du få!",
    dele: person({ trøje: "#ffd23f", bukser: "#2a4a6a", sko: "#2a5a3a", hår: "#d8d8d8",
      krop: [{ s: [1, 1, 0.5], p: [0, 17, 2.6], f: "#c89a1a" }, { s: [1, 1, 0.5], p: [0, 14, 2.6], f: "#c89a1a" }],
      hoved: [{ s: [7, 3.2, 1.2], p: [0, 21.3, 4.4], f: "#e8e8e8", m: "uld" }, { s: [9, 2.6, 9], p: [0, 28.9, 0], f: "#ffd23f", m: "stof" }, { s: [10.4, 0.6, 10.4], p: [0, 27.8, -0.4], f: "#f2c22a" }],
      højre: [{ s: [0.7, 17, 0.7], p: [5.5, 17, 2.2], f: "#8a5a30", m: "træ" }],
      venstre: [{ s: [1.6, 4, 3], p: [-5.5, 7, 1.2], f: "#5aa0d8", m: "skæl" }, { s: [1.4, 1.6, 2], p: [-5.5, 4.4, 1.2], f: "#3a80c8" }] }) },
  { id: "smed", navn: "Smeden Sune", ikon: "🔨", gave: ["Lanterne", "Jernblok"], boble: "🔨",
    linjer: ["Bonk, bonk! Jeg er smeden. Jeg laver lamper, døre og hestesko.", "Min ild er varm som en drage!", "Pas på, min hammer er tung!"],
    gaveTekst: "Her er en lanterne, jeg lige har lavet!",
    dele: person({ trøje: "#8a8a90", bukser: "#3a3030", sko: "#2a2020", hår: "#2a1a10",
      krop: [{ s: [7, 9, 0.5], p: [0, 13.5, 2.7], f: "#7a4a22", m: "træ" }],
      hoved: [{ s: [7, 4.2, 1.4], p: [0, 21, 4.5], f: "#2a1a10", m: "uld" }, { s: [8.6, 1, 8.6], p: [0, 26.4, 0], f: "#c0283a" }],
      højre: [{ s: [0.8, 6, 0.8], p: [5.5, 10, 2.5], f: "#8a5a30", m: "træ" }, { s: [3.2, 2.2, 2.2], p: [5.5, 13.2, 2.5], f: "#5a5a64", m: "metal" }] }) },
  { id: "blomst", navn: "Blomster-Bella", ikon: "🌷", gave: ["Tulipan", "Solsikke", "Regnbueblomst", "Lavendel"], boble: "🌷",
    linjer: ["Hej! Jeg elsker blomster i alle regnbuens farver.", "Vidste du, at bierne elsker blomster ligesom mig?", "Jeg har plantet tusind tulipaner!"],
    gaveTekst: "Her, en blomst til dig!",
    dele: person({ trøje: "#4caa5a", bukser: "#f1c28d", sko: "#ff5fa2", hår: "#f0b040", langtHår: true,
      krop: [{ s: [9.2, 6, 6.2], p: [0, 10.6, 0], f: "#4caa5a", m: "stof" }, { s: [9.4, 1, 6.4], p: [0, 8, 0], f: "#ffffff" }],
      hoved: ["#ff5fa2", "#ffd23f", "#ffffff", "#7ec8ff", "#ff5fa2", "#ffd23f"].map((f, i) => {
        const a = (i / 6) * Math.PI * 2;
        return { s: [1.6, 1.6, 1.6], p: [Math.sin(a) * 3.8, 29.4, Math.cos(a) * 3.8], f };
      }),
      venstre: [{ s: [3.4, 2.4, 3.4], p: [-5.5, 8.6, 1.6], f: "#c8964a", m: "træ" }, { s: [1, 1, 1], p: [-6.3, 10.3, 1], f: "#ff3b5c" }, { s: [1, 1, 1], p: [-4.7, 10.3, 2.2], f: "#ffd23f" }, { s: [1, 1, 1], p: [-5.5, 10.4, 2.4], f: "#b48aff" }] }) },
  { id: "musikant", navn: "Musikant Mads", ikon: "🥁", gave: ["Lyskæde", "Fyrværkeri"], boble: "🎵",
    linjer: ["Tralala! Jeg spiller musik for hele landsbyen.", "Kan du danse? Så dans med!", "Bum, bum, bum — hør min tromme!"],
    gaveTekst: "Her er noget festligt til dig!", spiller: true,
    dele: person({ trøje: "#ff5fa2", bukser: "#ffd23f", sko: "#8a3ad8", hår: "#3a2a1a",
      krop: [{ s: [4.2, 10.2, 5.2], p: [2, 15, 0], f: "#3a86ff", m: "stof" },
        { s: [5, 4, 4], p: [0, 12.4, 4.6], f: "#e63946", m: "træ" }, { s: [5.2, 0.6, 4.2], p: [0, 14.6, 4.6], f: "#f4f0e8" }, { s: [5.2, 0.8, 4.2], p: [0, 10.6, 4.6], f: "#ffd23f" }],
      hoved: [{ s: [8.6, 2, 8.6], p: [0, 28.6, 0], f: "#8a3ad8", m: "stof" }, { s: [2, 4, 2], p: [-3.4, 31, 0], f: "#8a3ad8" }, { s: [2, 4, 2], p: [3.4, 31, 0], f: "#ffd23f" },
        { s: [1.4, 1.4, 1.4], p: [-3.4, 33.6, 0], f: "#ffd23f" }, { s: [1.4, 1.4, 1.4], p: [3.4, 33.6, 0], f: "#8a3ad8" }],
      højre: [{ s: [0.7, 0.7, 4], p: [5.5, 10, 2.4], f: "#c8a070", m: "træ" }],
      venstre: [{ s: [0.7, 0.7, 4], p: [-5.5, 10, 2.4], f: "#c8a070", m: "træ" }] }) },
].map(b => ({ ...b, skala: 1 }));

// ---------- Frostlandets landsbyboere: de bor i iglooerne og bjælkehytterne ----------
export const FROSTBOER = [
  { id: "iskunstner", navn: "Iskunstner Isa", ikon: "🧊", gave: ["Blåis", "Iskrystal"], boble: "🧊",
    linjer: ["Hej! Jeg laver figurer af is. I går lavede jeg en isbjørn!", "Is er ligesom glas — bare koldt!", "Når solen skinner på isen, glimter den i alle farver."],
    gaveTekst: "Her er en klump klar blåis. Byg noget flot med den!",
    dele: person({ trøje: "#3a86d8", bukser: "#2a3a5a", sko: "#f4f4f4", hår: "#f0d890", langtHår: true,
      krop: [{ s: [8.6, 1.4, 5.6], p: [0, 10.8, 0], f: "#ffffff", m: "uld" }, { s: [0.8, 9, 0.5], p: [0, 15, 2.6], f: "#cfe6ff" }],
      hoved: [{ s: [9, 3, 9], p: [0, 28.8, 0], f: "#ffffff", m: "uld" }, { s: [2.4, 2.4, 2.4], p: [0, 31.4, 0], f: "#7ec8ff", m: "uld" }],
      højre: [{ s: [0.8, 0.8, 5], p: [5.5, 10, 2.6], f: "#c8ccd4", m: "metal" }],
      venstre: [{ s: [2.4, 3, 2.4], p: [-5.5, 8.4, 2], f: "#bfe8ff" }] }) },
  { id: "kakao", navn: "Kakao-Karl", ikon: "☕", gave: ["Chokolade", "Honningkage"], boble: "☕",
    linjer: ["Vil du have en kop varm kakao? Den varmer helt ned i tæerne!", "Brrr, det er koldt i dag! Godt jeg har mit halstørklæde.", "Jeg putter altid en skumfidus i min kakao."],
    gaveTekst: "Værsgo — lidt chokolade til at varme dig!",
    dele: person({ trøje: "#c0392b", bukser: "#5a3a22", sko: "#3a2414", hår: "#3a2414",
      krop: [{ s: [1.2, 1.2, 0.5], p: [-2, 16.6, 2.6], f: "#ffffff" }, { s: [1.2, 1.2, 0.5], p: [2, 16.6, 2.6], f: "#ffffff" }, { s: [1.2, 1.2, 0.5], p: [0, 13.6, 2.6], f: "#ffffff" },
        { s: [8.6, 1.6, 5.6], p: [0, 19.4, 0], f: "#ffd23f", m: "uld" }, { s: [2, 5, 0.8], p: [2.4, 16.4, 2.9], f: "#ffd23f", m: "uld" }],
      hoved: [{ s: [7, 3, 1.2], p: [0, 21.2, 4.5], f: "#3a2414", m: "uld" }, { s: [8.6, 3, 8.6], p: [0, 28.6, 0], f: "#2a9d8f", m: "uld" }, { s: [2.6, 2.6, 2.6], p: [0, 31.2, 0], f: "#ffffff", m: "uld" }],
      højre: [{ s: [2.6, 3, 2.6], p: [5.5, 8.8, 2.4], f: "#f4f0e8" }, { s: [2.2, 0.4, 2.2], p: [5.5, 10.4, 2.4], f: "#6b3a1a" }, { s: [0.6, 1.4, 0.6], p: [5.5, 11.8, 2.4], f: "#ffffff" }] }) },
  { id: "isfisker", navn: "Isfisker Frida", ikon: "🎣", gave: ["Havlygte", "Lanterne"], boble: "🐟",
    linjer: ["Hys! Jeg fisker gennem et hul i isen. Ellers svømmer fiskene væk!", "Under isen bor der sæler og fisk og en stor hvalros.", "I dag fangede jeg en fisk så stor som en sko!"],
    gaveTekst: "Jeg fandt en lysende havlygte under isen. Den må du få!",
    dele: person({ trøje: "#ff8c1a", bukser: "#2a4a6a", sko: "#2a2a2a", hår: "#8a3a1a", langtHår: true,
      krop: [{ s: [8.6, 1.4, 5.6], p: [0, 10.8, 0], f: "#e8e2d2", m: "uld" }],
      hoved: [{ s: [8.6, 2.4, 8.6], p: [0, 28.6, 0], f: "#3a6fd8", m: "uld" }, { s: [1.2, 4, 3], p: [-4.3, 24.5, 0], f: "#3a6fd8", m: "uld" }, { s: [1.2, 4, 3], p: [4.3, 24.5, 0], f: "#3a6fd8", m: "uld" }],
      højre: [{ s: [0.6, 15, 0.6], p: [5.5, 16.5, 2.6], f: "#8a5a30", m: "træ" }],
      venstre: [{ s: [1.4, 3.6, 2.6], p: [-5.5, 7, 1.2], f: "#9ad0e8", m: "skæl" }, { s: [1.2, 1.4, 1.8], p: [-5.5, 4.6, 1.2], f: "#7ab0d8" }] }) },
  { id: "slaede", navn: "Slæde-Sofus", ikon: "🛷", gave: ["Lyskæde", "Gave"], boble: "🛷",
    linjer: ["Hohoho! Jeg kører slæde med mine rensdyr hele vinteren.", "Kan du høre klokkerne? Ding-ding-ding!", "Min slæde er den hurtigste i hele Frostlandet."],
    gaveTekst: "Her er en lille gave fra min slæde!",
    dele: person({ trøje: "#2a8a4a", bukser: "#7a2a2a", sko: "#2a1a10", hår: "#e8e8e8",
      krop: [{ s: [8.4, 1.2, 5.4], p: [0, 12.4, 0], f: "#2a1a10" }, { s: [1.6, 1.2, 0.5], p: [0, 12.4, 2.8], f: "#ffd23f" }, { s: [8.6, 1.4, 5.6], p: [0, 10.8, 0], f: "#ffffff", m: "uld" }],
      hoved: [{ s: [7, 4, 1.4], p: [0, 21, 4.5], f: "#f4f4f4", m: "uld" }, { s: [8.4, 2.4, 8.4], p: [0, 28.6, 0], f: "#2a8a4a", m: "stof" }, { s: [5, 3, 5], p: [0, 30.8, 0], f: "#2a8a4a", m: "stof" }, { s: [1.6, 1.6, 1.6], p: [0, 33, 0], f: "#ffd23f", m: "metal" }],
      højre: [{ s: [0.6, 6, 0.6], p: [5.5, 7, 2.4], f: "#8a5a30" }, { s: [1.2, 1.2, 1.2], p: [5.5, 4.2, 2.4], f: "#ffd23f", m: "metal" }, { s: [1.2, 1.2, 1.2], p: [5.5, 6.2, 2.4], f: "#ffd23f", m: "metal" }] }) },
  { id: "nordlys", navn: "Nordlys-Nora", ikon: "🌌", gave: ["Iskrystal", "Glimmerguld"], boble: "🌌",
    linjer: ["Om natten danser nordlyset på himlen. Grønt, blåt og lilla!", "Der findes seks nordlyskrystaller ude i landet. Spådamen ved, hvor de er.", "Når alle seks krystaller er hjemme i isslottet, holder vi nordlysfest!"],
    gaveTekst: "Her er en lysende iskrystal. Den gløder om natten!",
    dele: person({ trøje: "#6a3ad8", bukser: "#2aa88a", sko: "#1a1a3a", hår: "#e8f4ff", langtHår: true,
      krop: [{ s: [9.2, 6, 6.2], p: [0, 10.6, 0], f: "#6a3ad8", m: "stof" }, { s: [1, 1, 0.5], p: [-2, 16, 2.6], f: "#ffd23f" }, { s: [1, 1, 0.5], p: [2.4, 13, 3.2], f: "#ffd23f" }, { s: [1, 1, 0.5], p: [-1, 9, 3.2], f: "#7ff5c4" }],
      hoved: [{ s: [1.2, 3, 1.2], p: [-2.6, 29.6, 0], f: "#7ff5c4", lys: true }, { s: [1.2, 4, 1.2], p: [0, 30.1, 0], f: "#5ae0ff", lys: true }, { s: [1.2, 3, 1.2], p: [2.6, 29.6, 0], f: "#c48cff", lys: true }],
      højre: [{ s: [0.8, 16, 0.8], p: [5.5, 14, 2.2], f: "#c8a070", m: "træ" }, { s: [2, 2.4, 2], p: [5.5, 23, 2.2], f: "#8affd0", lys: true }] }) },
  { id: "skoejte", navn: "Skøjte-Sigrid", ikon: "⛸️", gave: ["Snemursten", "Pakis"], boble: "⛸️",
    linjer: ["Wiii! Jeg kan skøjte baglæns på isen!", "Prøv at løbe på isen — man glider helt af sig selv!", "Jeg har øvet mig i at lave en pirouette. Rundt og rundt!"],
    gaveTekst: "Her er nogle sneklodser. Byg din egen igloo!",
    dele: person({ trøje: "#ff5fa2", bukser: "#3a3a5a", sko: "#ffffff", hår: "#ffd84d", langtHår: true,
      krop: [{ s: [8.6, 1.6, 5.6], p: [0, 19.4, 0], f: "#ffffff", m: "uld" }, { s: [8.4, 1, 5.4], p: [0, 13, 0], f: "#ffffff", m: "uld" }],
      hoved: [{ s: [8.8, 1, 1.6], p: [0, 28.4, 0], f: "#ff9ecb" }, { s: [1.6, 3, 3], p: [-4.4, 24.6, 0], f: "#ff9ecb", m: "uld" }, { s: [1.6, 3, 3], p: [4.4, 24.6, 0], f: "#ff9ecb", m: "uld" }] }) },
].map(b => ({ ...b, skala: 1 }));

// ---------- Isøernes landsbyboere: de bor i ishusene i Isbyen på Raketøen ----------
// Gaver med "v:" foran er værktøj (snebomben, israketten) — resten er blokke
export const ISØBOER = [
  { id: "raketrut", navn: "Raket-Rut", ikon: "🚀", gave: ["v:israket", "Glødeis"], boble: "🚀",
    linjer: ["Jeg er pilot! Jeg flyver raketten frem og tilbage til Frostlandet.", "3 … 2 … 1 … LETTE! Det kilder helt nede i maven!", "Fra raketten kan man se alle fire øer på én gang."],
    gaveTekst: "Her er din helt egen israket! Hold ⬆ inde, så flyver den!",
    dele: person({ trøje: "#e8eef4", bukser: "#e8eef4", sko: "#3a4a5a", hår: "#2a1a10", langtHår: true,
      krop: [{ s: [8.6, 1.4, 5.6], p: [0, 10.8, 0], f: "#3a8ae8" }, { s: [2, 2, 0.5], p: [-2, 17, 2.6], f: "#d8262a" }, { s: [1.6, 1, 0.5], p: [2, 17, 2.6], f: "#3a8ae8" }],
      hoved: [{ s: [9, 3, 9], p: [0, 28.6, 0], f: "#ffffff" }, { s: [7, 2.2, 1], p: [0, 26.6, 4.6], f: "#7fdcff", gennemsigtig: 0.6 }],
      højre: [{ s: [2.6, 2.6, 2.6], p: [5.5, 8.8, 2], f: "#bfe6ff" }] }) },
  { id: "lavinelotte", navn: "Lavine-Lotte", ikon: "🏔️", gave: ["v:snebombe", "Sne"], boble: "💥",
    linjer: ["Har du set Lavinebjerget? Det er det højeste bjerg på Isøerne!", "Når man kaster en snebombe på bjerget, buldrer sneen ned. BRRRUMM!", "Sneen fra en lavine er den bedste sne til snemænd."],
    gaveTekst: "Her er en snebombe! Kast den op på et bjerg — så kommer der en KÆMPE lavine!",
    dele: person({ trøje: "#ff8c1a", bukser: "#3a3a5a", sko: "#2a2a2a", hår: "#8a3a1a", langtHår: true,
      krop: [{ s: [8.6, 1.6, 5.6], p: [0, 19.4, 0], f: "#ffffff", m: "uld" }, { s: [8.4, 1, 5.4], p: [0, 13, 0], f: "#3a3a5a" }],
      hoved: [{ s: [8.8, 2.4, 8.8], p: [0, 28.6, 0], f: "#d8262a", m: "uld" }, { s: [2.4, 2.4, 2.4], p: [0, 31, 0], f: "#ffffff", m: "uld" }, { s: [7.4, 1.4, 1.2], p: [0, 26.2, 4.4], f: "#ffd23f", gennemsigtig: 0.7 }],
      højre: [{ s: [3.2, 3.2, 3.2], p: [5.5, 8.6, 2], f: "#f8fcff" }, { s: [3.6, 0.6, 3.6], p: [5.5, 8.6, 2], f: "#3a8ae8" }] }) },
  { id: "roerlaegger", navn: "Rørlægger Rasmus", ikon: "🚽", gave: ["Glødeis", "Blåis"], boble: "🚽",
    linjer: ["Jeg passer på tossetoiletterne på Toiletøen. De hopper hele tiden væk fra mig!", "Tryk på et tossetoilet, så skyller det ud. SKYL!", "Tossetoiletterne er lavet af is. Så er de i hvert fald kolde at sidde på — brrr!"],
    gaveTekst: "Her er en klump glødeis. Den lyser, når det bliver mørkt!",
    dele: person({ trøje: "#2a6ad8", bukser: "#2a6ad8", sko: "#3a2414", hår: "#c8641a",
      krop: [{ s: [8.6, 1.2, 5.6], p: [0, 12.4, 0], f: "#3a2414" }, { s: [1.2, 6, 0.5], p: [-2.4, 16.5, 2.6], f: "#1a4aa8" }, { s: [1.2, 6, 0.5], p: [2.4, 16.5, 2.6], f: "#1a4aa8" }],
      hoved: [{ s: [8.6, 2.2, 8.6], p: [0, 28.4, 0], f: "#d8262a" }, { s: [8.6, 0.8, 3], p: [0, 27.6, 5], f: "#d8262a" }, { s: [5, 1.4, 1], p: [0, 21.6, 4.4], f: "#c8641a" }],
      højre: [{ s: [0.8, 6, 0.8], p: [5.5, 9, 2.4], f: "#c8a070", m: "træ" }, { s: [3, 2, 3], p: [5.5, 5.6, 2.4], f: "#d8262a" }] }) },
  { id: "nissenis", navn: "Nisse-Nis", ikon: "🧝", gave: ["Gave", "Honningkage"], boble: "🎁",
    linjer: ["Drillenisserne er mine små fætre. De kaster snebolde efter alle!", "Hvis du trykker på en drillenisse, har du fanget den. Så fniser den!", "Nisserne bor på Nisseøen. Det er dem, der laver alle gaverne."],
    gaveTekst: "Her er en gave fra Nisseøen. Hihi!",
    dele: person({ trøje: "#d8262a", bukser: "#5a6a7a", sko: "#5a3a22", hår: "#e8e8e8",
      krop: [{ s: [8.4, 1.2, 5.4], p: [0, 12.4, 0], f: "#2a1a10" }, { s: [1.6, 1.2, 0.5], p: [0, 12.4, 2.8], f: "#ffd23f" }],
      hoved: [{ s: [7, 4, 1.4], p: [0, 21, 4.5], f: "#f4f4f4", m: "uld" }, { s: [8.6, 2.4, 8.6], p: [0, 28.6, 0], f: "#d8262a", m: "uld" }, { s: [5.4, 3, 5.4], p: [0, 31, -0.6], f: "#d8262a", m: "uld" },
        { s: [3, 3, 3], p: [0, 33.6, -1.8], f: "#d8262a", m: "uld" }, { s: [2.4, 2.4, 2.4], p: [0, 35.4, -3.2], f: "#ffffff", m: "uld" }],
      venstre: [{ s: [3, 3, 3], p: [-5.5, 8.6, 2], f: "#2a8a4a" }, { s: [3.2, 0.6, 0.6], p: [-5.5, 10.2, 2], f: "#ffd23f" }] }) },
  { id: "dynedorthe", navn: "Dyne-Dorthe", ikon: "🛏️", gave: ["Seng", "Isseng"], boble: "😴",
    linjer: ["Gaaab … Når det bliver nat, lægger jeg mig i min isseng. Den er dejlig blød!", "Tryk på en seng om aftenen eller om natten, så sover du til det bliver morgen.", "Når man spiller sammen, skal alle sove — så står solen op for alle på én gang."],
    gaveTekst: "Her er en seng til dig! Sæt den i dit hus, og sov godt.",
    dele: person({ trøje: "#9a7ad8", bukser: "#9a7ad8", sko: "#ff9ecb", hår: "#ffd84d", langtHår: true,
      krop: [{ s: [1.2, 1.2, 0.5], p: [-2, 17, 2.6], f: "#ffd23f" }, { s: [1.2, 1.2, 0.5], p: [2, 14, 2.6], f: "#ffd23f" }, { s: [1.2, 1.2, 0.5], p: [-1, 11, 2.6], f: "#ffd23f" }],
      hoved: [{ s: [8.6, 2.4, 8.6], p: [0, 28.6, 0], f: "#9a7ad8", m: "uld" }, { s: [3.4, 3, 3.4], p: [1.6, 30.6, -1.6], f: "#9a7ad8", m: "uld" }, { s: [2, 2, 2], p: [3, 32, -3], f: "#ffffff", m: "uld" }],
      højre: [{ s: [3.6, 2.6, 1.6], p: [5.5, 8.6, 2], f: "#ffffff", m: "uld" }] }) },
].map(b => ({ ...b, skala: 1 }));

// En boble med et emoji, der svæver over hovedet et øjeblik (👋, når man kommer tæt på — gaven, når man trykker)
const bobler = new Map();
function boble(tekst) {
  if (bobler.has(tekst)) return bobler.get(tekst);
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 58, 52, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(50, 104); g.lineTo(78, 104); g.lineTo(64, 124); g.closePath(); g.fill();
  g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,.2)"; g.beginPath(); g.arc(64, 58, 52, 0, Math.PI * 2); g.stroke();
  g.font = "62px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tekst, 64, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false });
  bobler.set(tekst, m);
  return m;
}

// Et fast "tilfældigt" tal mellem 0 og 1 for hver landsby og hvert hus (det samme på alle tablets)
function hash(a, b, c) {
  let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const FART = 1.3;                                   // blokke i sekundet, når de går

// ---------- Én landsbybo: går ad sin sti, vinker og snakker ----------
class Landsbybo {
  // vej: { ox, oz (brønden eller pladsen), dx, dz (retning ud mod huset), rStart, rMaks, y (højden ca.) }
  constructor(type, vej, nøgle, s) {
    this.type = type; this.vej = vej; this.nøgle = nøgle; this.s = s;
    this.model = byggDyr(type);
    this.model.userData.landsbybo = this;
    s.scene.add(this.model);
    this.skygge = lavSkygge(s.scene, 0.7, 0.55);
    this.sprite = new THREE.Sprite(boble("👋")); this.sprite.scale.setScalar(0.8); this.sprite.visible = false; this.sprite.renderOrder = 20;
    s.scene.add(this.sprite);
    const h = n => hash(Math.round(vej.ox * 7 + vej.dx * 13), Math.round(vej.oz * 7 + vej.dz * 13), n);
    this.ventHjemme = 5 + h(1) * 7; this.ventBrønd = 6 + h(2) * 8; this.forskyd = h(3) * 1000;
    this.pos = new THREE.Vector3(vej.ox, vej.y, vej.oz); this.yaw = 0; this.fase = 0; this.t = h(4) * 10;
    this.hilser = 0; this.hilst = false; this.spil = 0; this.grænseTid = 0; this.rSlut = vej.rStart; this.nyPlaceret = true;
  }

  // Hvor langt ud ad stien kan den gå, før der er et træ, et hul eller en stejl kant i vejen?
  findGrænse() {
    const { ox, oz, dx, dz, rStart, rMaks } = this.vej;
    let sidst = null;
    for (let r = rStart; r <= rMaks; r += 0.5) {
      const y = this.grund(ox + dx * r, oz + dz * r, sidst ?? this.vej.y);
      if (y === null || (sidst !== null && Math.abs(y - sidst) > 1.1)) return Math.max(rStart, r - 0.7);
      sidst = y;
    }
    return rMaks;
  }
  // Den første jord, man kan stå på, med plads til hovedet (søger lidt over og under højden ref)
  grund(x, z, ref) {
    const v = this.s.verden, bx = Math.floor(x), bz = Math.floor(z), r = Math.round(ref);
    for (let y = r + 3; y >= r - 5; y--) if (v.erFast(bx, y - 1, bz) && !v.erFast(bx, y, bz) && !v.erFast(bx, y + 1, bz)) return y;
    return null;
  }

  // Hvor skal den være lige nu? Regnes ud fra det fælles ur: hjemme → gå ind mod brønden → snak → gå hjem
  mål(tSek) {
    const L = Math.max(0, this.rSlut - this.vej.rStart), gå = L / FART, P = this.ventHjemme + this.ventBrønd + 2 * gå;
    const τ = (((tSek + this.forskyd) % P) + P) % P;
    let r, går = false, ind = true;
    if (τ < this.ventHjemme) r = this.rSlut;
    else if (τ < this.ventHjemme + gå) { r = this.rSlut - (τ - this.ventHjemme) * FART; går = true; }
    else if (τ < this.ventHjemme + gå + this.ventBrønd) r = this.vej.rStart;
    else { r = this.vej.rStart + (τ - this.ventHjemme - gå - this.ventBrønd) * FART; går = true; ind = false; }
    return { r, går, ind };
  }

  opdater(dt, tSek, nat, spiller) {
    const v = this.vej, u = this.model.userData;
    this.t += dt;
    if ((this.grænseTid -= dt) <= 0) { this.grænseTid = 3; this.rSlut = this.findGrænse(); }
    const synlig = !nat && this.pos.distanceTo(spiller) < 90;
    this.model.visible = synlig; this.skygge.visible = synlig;
    if (!synlig) { this.sprite.visible = false; this.nyPlaceret = true; return; }

    // hvor skal den hen — og står den stille og hilser, så venter den
    const m = this.mål(tSek), tx = v.ox + v.dx * m.r, tz = v.oz + v.dz * m.r;
    const tilX = spiller.x - this.pos.x, tilZ = spiller.z - this.pos.z, afst = Math.hypot(tilX, tilZ);
    let går = m.går, målYaw = Math.atan2(m.ind ? -v.dx : v.dx, m.ind ? -v.dz : v.dz);
    this.hilser = Math.max(0, this.hilser - dt); this.spil = Math.max(0, this.spil - dt);
    if (this.hilser > 0) { går = false; målYaw = Math.atan2(tilX, tilZ); }
    else {
      const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
      if (this.nyPlaceret || d > 8) { this.pos.x = tx; this.pos.z = tz; this.nyPlaceret = false; }
      else if (d > 0.01) { const k = Math.min(1, (FART * 1.8 * dt) / d); this.pos.x += dx * k; this.pos.z += dz * k; går = går || d > 0.3; }
    }
    const y = this.grund(this.pos.x, this.pos.z, this.pos.y || v.y);
    if (y !== null) this.pos.y += (y - this.pos.y) * Math.min(1, dt * 12);
    let dy = målYaw - this.yaw; dy = ((dy + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    this.yaw += dy * Math.min(1, dt * 6);

    // kroppen: benene går, armene svinger med — og vinker eller trommer, når man har trykket
    this.fase += (går ? FART : 0) * dt * 5;
    const sving = går ? 1 : 0;
    for (const b of u.ben) b.rotation.x = Math.sin(this.fase + b.userData.fase) * 0.6 * sving;
    for (const a of u.skulder) {
      a.rotation.set(Math.sin(this.fase + a.userData.fase) * 0.5 * sving, 0, 0);
      if (this.spil > 0) a.rotation.x = -0.9 + Math.sin(this.t * 14 + a.userData.side) * 0.35;           // musikanten trommer
      else if (this.hilser > 0 && a.userData.side > 0) a.rotation.z = 2.5 + Math.sin(this.t * 12) * 0.35;  // vinker med højre hånd
    }
    let kig = Math.sin(this.t * 0.6) * 0.35;
    if (afst < 7) { kig = Math.atan2(tilX, tilZ) - this.yaw; kig = ((kig + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; kig = Math.max(-0.9, Math.min(0.9, kig)); }
    for (const h of u.hoved) h.rotation.y += (kig - h.rotation.y) * Math.min(1, dt * 5);
    const hop = går ? Math.abs(Math.sin(this.fase)) * 0.04 : 0;
    this.model.position.set(this.pos.x, this.pos.y + hop, this.pos.z);
    this.model.rotation.y = this.yaw;
    placerSkygge(this.skygge, this.s.verden, this.pos, true, this.yaw);

    // en lille 👋, første gang man kommer tæt på — og gaven over hovedet, når man har trykket
    if (afst < 4.5 && !this.hilst) { this.hilst = true; this.visBoble("👋", 2.2); this.s.lyd.dyrLyd("hej", afst); }
    if (afst > 12) this.hilst = false;
    if ((this.bobleTid = (this.bobleTid || 0) - dt) <= 0) this.sprite.visible = false;
    this.sprite.position.set(this.pos.x, this.pos.y + 2.55 + Math.sin(this.t * 3) * 0.05, this.pos.z);
  }
  visBoble(tekst, sek) { this.sprite.material = boble(tekst); this.sprite.visible = true; this.bobleTid = sek; }

  // Tryk: vend dig om, vink, sig noget — og giv en gave (højst hvert 20. sekund pr. landsbybo)
  tryk(nu) {
    const t = this.type, s = this.s;
    this.hilser = 3; this.hilst = true;
    s.lyd.dyrLyd("hej");
    const gave = !this.gaveTid || nu - this.gaveTid > 20000;
    const linje = gave ? t.gaveTekst : t.linjer[Math.floor(Math.random() * t.linjer.length)];
    s.besked(`${t.ikon} ${t.navn}: »${linje}«`, 4000);
    s.sig(`${linje}`);
    this.visBoble(gave ? t.boble : "😊", 3);
    if (t.spiller) { this.spil = 3; s.lyd.melodi?.(); }
    if (gave) { this.gaveTid = nu; s.givBlok(t.gave[Math.floor(Math.random() * t.gave.length)]); s.fest(); }
  }

  fjern() {
    this.s.scene.remove(this.model); this.s.scene.remove(this.skygge); this.s.scene.remove(this.sprite);
    this.model.traverse(c => { if (c.material) c.material.dispose(); });
  }
}

// ---------- Alle landsbyboerne: dem i landsbyerne tæt ved, og dem ved pladsen ----------
export class Landsbyboere {
  // s: { scene, verden, land, sp, lyd, besked, sig, givBlok, fest, ur() → millisekunder (fælles), nat() → true om natten, vedHilsen(type),
  //      liste (FROSTBOER i Frostlandet — ellers LANDSBYBOER), hjemme: [id, id, id] (de tre, der går ved pladsen) }
  constructor(s) {
    this.s = s;
    this.liste = s.liste || LANDSBYBOER;
    this.boere = new Map();                          // nøgle → Landsbybo
    this.tjekTid = 0;
    // tre af dem går en tur ad stierne ved pladsen derhjemme: mod nord, vest og syd
    const [a, b, c] = s.hjemme || ["bager", "blomst", "musikant"];
    this.hjemme = [[a, 0, -1], [b, -1, 0], [c, 0, 1]].map(([id, dx, dz]) => ({
      nøgle: `hjem:${id}`, type: this.liste.find(x => x.id === id),
      vej: { ox: MIDT + 0.5, oz: MIDT + 0.5, dx, dz, rStart: 6.5, rMaks: 15.5, y: HJEMHØJDE + 1 },
    }));
  }

  // Hvilke landsbyboere bor tæt ved lige nu? (hvert sekund: nye kommer til, dem langt væk forsvinder)
  hvemErHer() {
    const p = this.s.sp.pos, ønsket = new Map();
    for (const h of this.hjemme) if (Math.hypot(p.x - MIDT, p.z - MIDT) < 120) ønsket.set(h.nøgle, h);
    for (const l of this.s.land.landsbyer(p.x - 130, p.z - 130, p.x + 130, p.z + 130)) {
      const liste = l.isby ? ISØBOER : this.liste;               // i Isbyen bor Isøernes egne landsbyboere
      const start = Math.floor(hash(l.x, l.z, 31) * liste.length);
      l.huse.forEach((b, i) => {
        if (b.telt) return;                          // i teltet bor spådamen (eventyr.js)
        const ux = b.x + 0.5 + b.dør[0] * 3.2, uz = b.z + 0.5 + b.dør[1] * 3.2;   // lige uden for døren
        const ox = l.x + 0.5, oz = l.z + 0.5, L = Math.hypot(ux - ox, uz - oz);
        if (L < 4) return;
        ønsket.set(`${l.x},${l.z}:${i}`, {
          type: liste[(start + i) % liste.length],
          vej: { ox, oz, dx: (ux - ox) / L, dz: (uz - oz) / L, rStart: 2.8, rMaks: L, y: l.h + 1 },
        });
      });
    }
    for (const [n, bo] of this.boere) if (!ønsket.has(n)) { bo.fjern(); this.boere.delete(n); }
    for (const [n, h] of ønsket) if (!this.boere.has(n)) this.boere.set(n, new Landsbybo(h.type, h.vej, n, this.s));
  }

  opdater(dt) {
    if ((this.tjekTid -= dt) <= 0) { this.tjekTid = 1; this.hvemErHer(); }
    const tSek = this.s.ur() / 1000, nat = this.s.nat();
    for (const bo of this.boere.values()) bo.opdater(dt, tSek, nat, this.s.sp.pos);
  }

  // Rammer strålen en landsbybo? Så hilser den
  tryk(ray) {
    let bedst = null;
    for (const bo of this.boere.values()) {
      if (!bo.model.visible) continue;
      const h = ray.intersectObject(bo.model, true)[0];
      if (h && h.distance < 9 && (!bedst || h.distance < bedst.d)) bedst = { bo, d: h.distance };
    }
    if (!bedst) return false;
    if (!bedst.bo.taget) { bedst.bo.taget = true; this.s.vedHilsen?.(bedst.bo.type); }
    bedst.bo.tryk(this.s.ur());
    return true;
  }
}
