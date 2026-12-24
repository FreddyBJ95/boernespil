// ===== Væsnerne i mods: rigtige monstre, der jager en — og kæledyr, der følger en =====
// Monstrene er bygget af klodser ligesom dyrene (dyr.js), men de har deres egen hjerne: de har liv, de går efter
// barnet, de slår, skyder eller hopper — og de kan besejres med sværd, bue, hammer, gevær eller TNT.
// Flere mods bruger den samme flok: Væsner.til(api) giver den (og laver den første gang).
//
// En art:  navn · liv · skade (halve hjerter) · fart (blokke pr. sekund) · når: hvor tæt den skal på for at slå
//  syn:    hvor langt væk den får øje på en · sol: true = brænder op i dagslys
//  flyver: flyver frit (flagermus) · svæver: svæver gennem vægge (spøgelse) · hopper: bevæger sig i hop (slim)
//  spring: springer frem mod en (edderkop) · skyder: { hver, fart, skade, farve, bue } = skyder efter en på afstand
//  deler:  bliver til to af en anden art, når den dør · drop: [[ting, chance]] · boss: har livsbjælke foroven
//  ven:    et kæledyr (følger barnet) · kæmper: går efter monstre · ild: puster ild efter monstre (drageungen)
//  stor:   en titan (drejer og går tungt, og monstrene går efter den) · nærkamp: slår, selv om den også kan skyde
//  slagR:  et slag rammer alle monstre så tæt på · højde: hvor højt over sit mål en flyver holder sig
//  lyd:    en lyd fra lyd.js (modLyd eller dyrLyd) · b, h: hvor bred og høj den er (til sammenstød)

import * as THREE from "../three.js";
import { byggDyr, lavSkygge, placerSkygge } from "../dyr.js";

const PI = Math.PI;
// Et menneskelignende monster: to ben, krop, to arme (frem = strakt frem som en zombie) og et hoved med ekstra dele
export function menneske({ hud, tøj, bukser, frem = true, arm = 4, ben = 4, hoved = [], ekstra = [] }) {
  const a = arm / 2 + 4, armDel = frem
    ? s => ({ s: [arm, arm, 12], p: [s * a, 22, 4], f: hud, rolle: "arm" })
    : s => ({ s: [arm, 12, arm], p: [s * a, 18, 0], f: hud, rolle: "skulder", fase: s > 0 ? 0 : PI });
  return [
    { s: [8, 12, 4], p: [0, 18, 0], f: tøj },
    { s: [ben, 12, ben], p: [-2, 6, 0], f: bukser, rolle: "ben", fase: 0 },
    { s: [ben, 12, ben], p: [2, 6, 0], f: bukser, rolle: "ben", fase: PI },
    armDel(-1), armDel(1),
    { s: [8, 8, 8], p: [0, 28, 0], f: hud, rolle: "hoved", børn: hoved },
    ...ekstra,
  ];
}
// To øjne, der lyser i mørket
export const glødøjne = (x, y, z, farve, str = 2) => [-1, 1].map(s => ({ s: [str, str, 0.5], p: [s * x, y, z], f: farve, lys: true }));
const fireBen = (s, x, y, z, f) => [[-1, 1, 0], [1, 1, PI], [-1, -1, PI], [1, -1, 0]].map(([a, b, fase]) => ({ s, p: [a * x, y, b * z], f, rolle: "ben", fase }));

export const ARTER = {
  zombie: { navn: "Zombie", liv: 6, skade: 2, fart: 1.7, sol: true, lyd: "støn", skala: 0.9, drop: [["stjerne", 1], ["hjerte", 0.25]], dele: menneske({
    hud: "#4f7a4a", tøj: "#5a4636", bukser: "#2a2c3e",
    hoved: [...glødøjne(2, 29, 4.1, "#ff3a20"), { s: [5, 2, 0.4], p: [0, 25.5, 4.1], f: "#1a0c0c" }, { s: [1, 1, 0.5], p: [-1, 26, 4.2], f: "#e8e0c8" }, { s: [1, 1, 0.5], p: [1.2, 25.2, 4.2], f: "#e8e0c8" },
      { s: [3, 2, 0.4], p: [-2.5, 31.5, 4.1], f: "#3a5a36" }, { s: [8.2, 2, 8.2], p: [0, 31.5, 0], f: "#2a3a26" }],
    ekstra: [{ s: [3, 4, 0.4], p: [-1.5, 16, 2.1], f: "#3a2c22" }, { s: [2, 3, 0.4], p: [2.5, 21, 2.1], f: "#4f7a4a" }],
  }) },
  skelet: { navn: "Skelet", liv: 5, skade: 2, fart: 1.9, sol: true, lyd: "klapre", skala: 0.9, hud: "hud", hold: 8, drop: [["stjerne", 1], ["hjerte", 0.2]],
    skyder: { hver: 2.4, fart: 15, skade: 2, farve: "#e8e0c8", bue: 0.25 }, dele: [
      { s: [6, 3, 2], p: [0, 22.5, 0], f: "#e8e4d4" }, { s: [2, 12, 2], p: [0, 18, 0], f: "#d8d4c4" },
      { s: [6, 1.5, 3], p: [0, 19.5, 0], f: "#e8e4d4" }, { s: [6, 1.5, 3], p: [0, 16.5, 0], f: "#e8e4d4" }, { s: [5, 2, 2], p: [0, 12.5, 0], f: "#d8d4c4" },
      { s: [2, 12, 2], p: [-2, 6, 0], f: "#e8e4d4", rolle: "ben", fase: 0 }, { s: [2, 12, 2], p: [2, 6, 0], f: "#e8e4d4", rolle: "ben", fase: PI },
      { s: [2, 2, 11], p: [-5, 22, 4], f: "#e8e4d4", rolle: "arm", børn: [{ s: [1, 14, 1], p: [-5, 22, 10], f: "#6a4a2a" }, { s: [0.5, 12, 0.5], p: [-5, 22, 8.6], f: "#f4f4f4" }] },
      { s: [2, 2, 9], p: [5, 22, 3], f: "#e8e4d4", rolle: "arm" },
      { s: [8, 8, 8], p: [0, 28, 0], f: "#f0ecdc", rolle: "hoved", børn: [
        { s: [2.4, 2.4, 0.4], p: [-2, 29, 4.1], f: "#16121c" }, { s: [2.4, 2.4, 0.4], p: [2, 29, 4.1], f: "#16121c" }, ...glødøjne(2, 29, 4.2, "#ff5030", 0.9),
        { s: [1, 1.5, 0.4], p: [0, 26.8, 4.1], f: "#16121c" }, { s: [5, 1, 0.4], p: [0, 25, 4.1], f: "#16121c" },
        ...[-2, -0.7, 0.7, 2].map(x => ({ s: [0.8, 1, 0.5], p: [x, 25, 4.2], f: "#f0ecdc" })),
      ] },
    ] },
  edderkop: { navn: "Kæmpeedderkop", liv: 4, skade: 1, fart: 3.3, lyd: "hvæs", skala: 1.1, spring: true, b: 0.55, h: 0.8, drop: [["stjerne", 1], ["hjerte", 0.15]], dele: [
    { s: [10, 8, 12], p: [0, 9, -6], f: "#1c1a26" }, { s: [4, 1, 6], p: [0, 13.2, -6], f: "#a01818" },
    { s: [8, 6, 7], p: [0, 8, 4], f: "#2a2634", rolle: "hoved", børn: [
      ...glødøjne(2.2, 9.5, 7.6, "#ff2020", 1.6), ...glødøjne(1, 11.4, 7.6, "#ff2020", 1), ...glødøjne(3.4, 11, 7.4, "#ff2020", 0.8),
      { s: [1, 3, 1], p: [-1.6, 5.5, 7.5], f: "#e8e0c8" }, { s: [1, 3, 1], p: [1.6, 5.5, 7.5], f: "#e8e0c8" },
    ] },
    ...[-1, 1].flatMap(s => [5, 2, -1, -4].map((z, i) => ({ s: [11, 2, 2], p: [s * 8.5, 7, z], f: "#14121c", rolle: "vinge", fase: i * 1.6 + (s > 0 ? PI : 0) }))),
  ] },
  spøgelse: { navn: "Spøgelse", liv: 4, skade: 1, fart: 2.1, lyd: "skrig", skala: 1, svæver: true, drop: [["stjerne", 1], ["hjerte", 0.25]], dele: [
    { s: [10, 12, 7], p: [0, 16, 0], f: "#dfe8ff", gennemsigtig: 0.55 }, { s: [8, 4, 6], p: [0, 24, 0], f: "#eef2ff", gennemsigtig: 0.55 },
    ...[-4, -1.3, 1.3, 4].map((x, i) => ({ s: [2.2, 4 + (i % 2) * 2, 6], p: [x, 8 - (i % 2), 0], f: "#c8d4f4", gennemsigtig: 0.45 })),
    { s: [2.6, 3.4, 0.5], p: [-2.2, 21, 3.6], f: "#10101c" }, { s: [2.6, 3.4, 0.5], p: [2.2, 21, 3.6], f: "#10101c" }, ...glødøjne(2.2, 20.6, 3.8, "#9ad8ff", 1),
    { s: [3, 4, 0.5], p: [0, 15.5, 3.6], f: "#10101c" },
    { s: [3, 3, 9], p: [-6.5, 18, 4], f: "#dfe8ff", gennemsigtig: 0.5, rolle: "arm" }, { s: [3, 3, 9], p: [6.5, 18, 4], f: "#dfe8ff", gennemsigtig: 0.5, rolle: "arm" },
  ] },
  varulv: { navn: "Varulv", liv: 10, skade: 3, fart: 3.9, lyd: "hyl", skala: 1.05, syn: 30, drop: [["stjerne", 2], ["hjerte", 0.4]], dele: [
    { s: [10, 12, 6], p: [0, 19, 0], f: "#5a4e48" }, { s: [8, 5, 5], p: [0, 22, 2.4], f: "#8a7c70" },
    { s: [4, 12, 4], p: [-2.5, 6, 0], f: "#4a403a", rolle: "ben", fase: 0 }, { s: [4, 12, 4], p: [2.5, 6, 0], f: "#4a403a", rolle: "ben", fase: PI },
    ...[-1, 1].map(s => ({ s: [4, 13, 4], p: [s * 7, 18.5, 1], f: "#5a4e48", rolle: "skulder", fase: s > 0 ? 0 : PI, børn: [...[-1, 0, 1].map(k => ({ s: [0.8, 2, 0.8], p: [s * 7 + k * 1.3, 11, 1.5], f: "#f0ead8" }))] })),
    { s: [2, 2, 9], p: [0, 15, -6], f: "#4a403a", rolle: "hale" },
    { s: [8, 8, 8], p: [0, 29, 1], f: "#5a4e48", rolle: "hoved", børn: [
      { s: [4, 4, 5], p: [0, 27.5, 7], f: "#6a5c54" }, { s: [2, 1.5, 1], p: [0, 29, 9.6], f: "#16121c" }, { s: [4, 1, 4], p: [0, 25.3, 7], f: "#2a0c0c" },
      ...[-1.4, 1.4].map(x => ({ s: [0.8, 1.6, 0.8], p: [x, 25.6, 9], f: "#f4f0e0" })),
      ...glødøjne(2.2, 30.5, 5.1, "#ffd020", 1.8), { s: [2, 4, 2], p: [-3, 34.5, 0], f: "#4a403a" }, { s: [2, 4, 2], p: [3, 34.5, 0], f: "#4a403a" },
    ] },
  ] },
  flagermus: { navn: "Flagermus", liv: 2, skade: 1, fart: 4.2, lyd: "flagre", skala: 1, flyver: true, b: 0.3, h: 0.5, drop: [["stjerne", 1]], dele: [
    { s: [4, 5, 4], p: [0, 5, 0], f: "#2c2236" }, { s: [1.5, 2.5, 1], p: [-1.5, 8.5, 0], f: "#2c2236" }, { s: [1.5, 2.5, 1], p: [1.5, 8.5, 0], f: "#2c2236" },
    ...glødøjne(1, 6, 2.1, "#ff3030", 1), { s: [0.6, 1, 0.5], p: [-0.6, 4, 2.1], f: "#ffffff" }, { s: [0.6, 1, 0.5], p: [0.6, 4, 2.1], f: "#ffffff" },
    { s: [8, 5, 1], p: [-6, 5.5, 0], f: "#3c2e4a", rolle: "vinge" }, { s: [8, 5, 1], p: [6, 5.5, 0], f: "#3c2e4a", rolle: "vinge" },
  ] },
  slim: { navn: "Slimklat", liv: 4, skade: 1, fart: 2.4, lyd: "splat", skala: 1, hopper: true, deler: "slimlille", hud: "glat", b: 0.42, h: 0.75, drop: [["stjerne", 1]], dele: [
    { s: [13, 11, 13], p: [0, 5.5, 0], f: "#5ae03a", gennemsigtig: 0.6 }, { s: [7, 6, 7], p: [0, 5, 0], f: "#2a8a2a" },
    ...glødøjne(2.6, 7.5, 6.6, "#f4ffe0", 2.4), { s: [1.2, 1.2, 0.5], p: [-2.6, 7.3, 6.8], f: "#10200c" }, { s: [1.2, 1.2, 0.5], p: [2.6, 7.3, 6.8], f: "#10200c" }, { s: [5, 1, 0.5], p: [0, 3.5, 6.6], f: "#10200c" },
  ] },
  slimlille: { navn: "Lille slimklat", liv: 1, skade: 1, fart: 2.8, lyd: "splat", skala: 0.5, hopper: true, hud: "glat", b: 0.25, h: 0.4, drop: [["stjerne", 0.5]], dele: null },
  mumie: { navn: "Mumie", liv: 16, skade: 3, fart: 1.3, lyd: "mumle", skala: 1, hud: "stof", drop: [["stjerne", 3], ["hjerte", 0.6]], dele: menneske({
    hud: "#d8ccb0", tøj: "#d8ccb0", bukser: "#cfc2a4",
    hoved: [{ s: [8.3, 1, 8.3], p: [0, 30, 0], f: "#a89a7c" }, { s: [8.3, 1, 8.3], p: [0, 26, 0], f: "#a89a7c" }, { s: [5, 2.4, 0.4], p: [0.5, 28.6, 4.1], f: "#16121c" },
      ...glødøjne(2, 28.6, 4.2, "#ffe040", 1.4), { s: [1, 5, 1], p: [3.6, 25, 4], f: "#cfc2a4" }],
    ekstra: [{ s: [8.3, 1, 4.3], p: [0, 21, 0], f: "#a89a7c" }, { s: [8.3, 1, 4.3], p: [0, 17, 0], f: "#a89a7c" }, { s: [8.3, 1, 4.3], p: [0, 14, 0], f: "#a89a7c" }, { s: [1, 6, 1], p: [-3, 9, 2.4], f: "#cfc2a4" }],
  }) },
  heks: { navn: "Heks", liv: 8, skade: 2, fart: 1.6, lyd: "latter", skala: 0.95, hud: "stof", hold: 7, drop: [["stjerne", 3], ["hjerte", 0.5]],
    skyder: { hver: 2.8, fart: 11, skade: 2, farve: "#6aff4a", bue: 1.2, str: 0.22 }, dele: menneske({
      hud: "#6ab04a", tøj: "#3a1a4a", bukser: "#2a1236", frem: false,
      hoved: [...glødøjne(2, 29, 4.1, "#ffe040", 1.6), { s: [1.6, 1.6, 3], p: [0, 27.5, 5.5], f: "#5a9a3a" }, { s: [0.8, 0.8, 0.8], p: [0.6, 27.2, 7.2], f: "#3a6a2a" }, { s: [4, 1, 0.4], p: [0, 25.2, 4.1], f: "#1a0c1a" },
        { s: [14, 1.5, 14], p: [0, 32.5, 0], f: "#241032" }, { s: [8, 4, 8], p: [0, 35, 0], f: "#241032" }, { s: [5, 4, 5], p: [0, 39, 0], f: "#241032" }, { s: [3, 3, 3], p: [0.5, 42, -0.5], f: "#241032" },
        { s: [8.4, 1.4, 8.4], p: [0, 33.7, 0], f: "#8a4ad8" }, { s: [1.5, 8, 1], p: [-4.4, 26, 0], f: "#d8d8e0" }, { s: [1.5, 8, 1], p: [4.4, 26, 0], f: "#d8d8e0" }],
      ekstra: [{ s: [10, 6, 6], p: [0, 10, 0], f: "#3a1a4a" }],
    }) },
  trold: { navn: "Stentrolden", liv: 80, skade: 4, fart: 2.2, lyd: "brøl", skala: 2.3, hud: "hud", boss: true, smadrer: true, når: 3.2, syn: 60, b: 0.9, h: 4.6, tramp: true,
    skyder: { hver: 3.6, fart: 13, skade: 3, farve: "#7a7a82", bue: 1.6, str: 0.6, afstand: 9 }, drop: [["stjerne", 25], ["hjerte", 1], ["hjerte", 1], ["hjerte", 1]], dele: [
      { s: [16, 14, 10], p: [0, 20, 0], f: "#6c6c74" }, { s: [12, 4, 8], p: [0, 11, 0], f: "#5c5c64" }, { s: [6, 3, 0.6], p: [-3, 24, 5.2], f: "#4a7a3a" }, { s: [4, 4, 0.6], p: [4, 18, 5.2], f: "#4a7a3a" },
      { s: [6, 10, 6], p: [-4, 5, 0], f: "#5c5c64", rolle: "ben", fase: 0 }, { s: [6, 10, 6], p: [4, 5, 0], f: "#5c5c64", rolle: "ben", fase: PI },
      ...[-1, 1].map(s => ({ s: [6, 18, 6], p: [s * 11, 17, 0], f: "#74747c", rolle: "skulder", fase: s > 0 ? 0 : PI, børn: [{ s: [7.5, 6, 7.5], p: [s * 11, 6.5, 0], f: "#5c5c64" }] })),
      { s: [9, 8, 8], p: [0, 31, 1], f: "#74747c", rolle: "hoved", børn: [
        ...glødøjne(2.4, 32, 5.1, "#ff8a20", 2.2), { s: [7, 1.4, 0.5], p: [0, 34, 5.1], f: "#3c3c44" }, { s: [6, 2, 0.5], p: [0, 28.6, 5.1], f: "#24181c" },
        ...[-2, 0, 2].map(x => ({ s: [1.2, 1.6, 0.6], p: [x, 28.2, 5.3], f: "#e8e0c8" })), { s: [2, 3, 2], p: [-3.5, 36.5, 0], f: "#4a7a3a" }, { s: [3, 2, 3], p: [2, 36, 1], f: "#5c5c64" },
      ] },
    ] },
  // ---------- Kæledyrene (mods/kaeledyr.js) ----------
  ulv: { navn: "Ulv", liv: 14, skade: 3, fart: 5.2, lyd: "vov", skala: 0.85, ven: true, kæmper: true, b: 0.35, h: 0.9, dele: [
    { s: [7, 7, 15], p: [0, 11, 0], f: "#9a9aa4" }, { s: [8, 8, 6], p: [0, 11.5, 5], f: "#b4b4bc" }, ...fireBen([3, 8, 3], 2.5, 4, 5.5, "#84848e"),
    { s: [2.4, 2.4, 9], p: [0, 12, -11.5], f: "#84848e", rolle: "hale" },
    { s: [7, 7, 6], p: [0, 15, 10], f: "#b4b4bc", rolle: "hoved", børn: [
      { s: [4, 3.4, 4], p: [0, 13.6, 14.5], f: "#e4e4ea" }, { s: [1.6, 1.4, 1], p: [0, 14.6, 16.6], f: "#16121c" }, ...glødøjne(1.8, 16.2, 13.1, "#7ad8ff", 1.4),
      { s: [2, 3, 1.4], p: [-2.4, 19.6, 9.5], f: "#84848e" }, { s: [2, 3, 1.4], p: [2.4, 19.6, 9.5], f: "#84848e" }, { s: [7.3, 1.4, 4], p: [0, 10.8, 8], f: "#d8262a" },
    ] },
  ] },
  kat: { navn: "Kat", liv: 8, skade: 0, fart: 4.6, lyd: "mjav", skala: 0.8, ven: true, skræmmer: "edderkop", b: 0.25, h: 0.6, dele: [
    { s: [5, 5, 11], p: [0, 7.5, 0], f: "#e88a2a" }, { s: [5.2, 5.2, 2], p: [0, 7.5, -2], f: "#b8641a" }, { s: [5.2, 5.2, 2], p: [0, 7.5, 2], f: "#b8641a" }, ...fireBen([2, 5, 2], 1.6, 2.5, 4, "#e88a2a"),
    { s: [1.6, 9, 1.6], p: [0, 13, -6], f: "#e88a2a", rolle: "hale" },
    { s: [6, 5, 5], p: [0, 11.5, 7], f: "#e88a2a", rolle: "hoved", børn: [
      { s: [3, 2, 1], p: [0, 10.2, 9.8], f: "#fff0dc" }, { s: [1, 0.8, 0.6], p: [0, 10.8, 10.4], f: "#ff8ab0" }, ...glødøjne(1.6, 12.4, 9.6, "#8aff5a", 1.3),
      { s: [1.6, 2.4, 1], p: [-2, 15, 7], f: "#e88a2a" }, { s: [1.6, 2.4, 1], p: [2, 15, 7], f: "#e88a2a" },
    ] },
  ] },
  drageunge: { navn: "Drageunge", liv: 12, skade: 2, fart: 5, lyd: "ildpust", skala: 0.8, hud: "skæl", ven: true, flyver: true, ild: true, b: 0.35, h: 0.8, dele: [
    { s: [7, 7, 11], p: [0, 8, 0], f: "#3aa84a" }, { s: [5, 5, 9], p: [0, 6.6, 0.5], f: "#f4d85a" }, ...fireBen([2.4, 4, 2.4], 2.6, 2, 3.5, "#2a8a3a"),
    { s: [3, 3, 9], p: [0, 8, -9.5], f: "#3aa84a", rolle: "hale", børn: [{ s: [1, 3, 3], p: [0, 9, -14.5], f: "#e85a2a" }] },
    { s: [10, 1, 7], p: [-8, 12, -1], f: "#e85a2a", rolle: "vinge" }, { s: [10, 1, 7], p: [8, 12, -1], f: "#e85a2a", rolle: "vinge" },
    { s: [6, 6, 7], p: [0, 13, 7.5], f: "#3aa84a", rolle: "hoved", børn: [
      { s: [4, 3, 4], p: [0, 11.6, 12.5], f: "#4ac85a" }, { s: [0.8, 0.8, 0.5], p: [-1, 12.4, 14.6], f: "#16121c" }, { s: [0.8, 0.8, 0.5], p: [1, 12.4, 14.6], f: "#16121c" },
      ...glødøjne(1.8, 14.4, 11.1, "#ffd020", 1.6), { s: [1.2, 3, 1.2], p: [-2, 17.4, 6], f: "#f4f0e0" }, { s: [1.2, 3, 1.2], p: [2, 17.4, 6], f: "#f4f0e0" },
    ] },
  ] },
};

// ---------- Toiletmonstrene (mods/toiletter.js): et toilet med et fjollet hoved, der stikker op af kummen ----------
const PORCELÆN = "#f4f4f0", KANT = "#c8ccd4";
const toiletDele = (hår = "#3ad84a", ekstra = []) => [
  { s: [8, 5, 10], p: [0, 2.5, 0], f: KANT }, { s: [12, 7, 13], p: [0, 8.5, 1], f: PORCELÆN }, { s: [12.6, 1.2, 13.6], p: [0, 12.4, 1], f: KANT },
  { s: [9, 0.6, 9], p: [0, 12.6, 1.5], f: "#5ab8f0" }, { s: [11, 12, 4], p: [0, 14, -7.5], f: PORCELÆN }, { s: [12, 1.5, 5], p: [0, 20.5, -7.5], f: KANT },
  { s: [2.4, 1, 2.4], p: [3, 21.6, -7.5], f: "#b8bcc8" },
  { s: [7, 8, 7], p: [0, 17, 1.5], f: "#f0b890", rolle: "hoved", børn: [
    { s: [2.6, 2.6, 0.5], p: [-1.8, 18.6, 5.1], f: "#ffffff" }, { s: [2.6, 2.6, 0.5], p: [1.8, 18.6, 5.1], f: "#ffffff" },
    { s: [1.1, 1.1, 0.5], p: [-1.4, 18.4, 5.3], f: "#16121c" }, { s: [1.1, 1.1, 0.5], p: [1.4, 18.9, 5.3], f: "#16121c" },
    { s: [5, 2, 0.5], p: [0, 15.2, 5.1], f: "#2a0c0c" }, ...[-1.6, 0, 1.6].map(x => ({ s: [1.2, 1, 0.5], p: [x, 15.8, 5.3], f: "#ffffff" })),
    { s: [2, 1.4, 1.4], p: [0.6, 14.2, 5.4], f: "#ff7aa0" },
    { s: [3, 3, 3], p: [0, 22.2, 1.5], f: hår }, { s: [1.5, 2.5, 1.5], p: [-1.5, 23.6, 1], f: hår }, { s: [1.5, 3.5, 1.5], p: [1.2, 24, 2], f: hår },
  ] },
  ...ekstra,
];
const toiletDrop = n => [["stjerne", 1], ...Array(n).fill(["stjerne", 0.6]), ["hjerte", 0.25]];
Object.assign(ARTER, {
  toilet: { navn: "Toiletmonster", liv: 5, skade: 1, fart: 2.6, lyd: "glug", skala: 0.9, hud: "glat", hopper: true, b: 0.4, h: 1.4, drop: toiletDrop(0), dele: toiletDele() },
  toiletflyv: { navn: "Flyvetoilet", liv: 4, skade: 1, fart: 4, lyd: "glug", skala: 0.8, hud: "glat", flyver: true, højde: 2.2, b: 0.4, h: 1.3, drop: toiletDrop(1),
    skyder: { hver: 3, fart: 11, skade: 1, farve: "#5ab8f0", bue: 0.3, str: 0.2 }, hold: 6,
    dele: toiletDele("#ff5ad8", [{ s: [1, 5, 1], p: [0, 24, -7.5], f: "#5a5a62" }, { s: [12, 0.8, 2.4], p: [-6, 26.5, -7.5], f: "#d8262a", rolle: "vinge" }, { s: [12, 0.8, 2.4], p: [6, 26.5, -7.5], f: "#d8262a", rolle: "vinge" }]) },
  toiletstor: { navn: "Stort toiletmonster", liv: 22, skade: 3, fart: 2.2, lyd: "glug", skala: 2.4, hud: "glat", hopper: true, syn: 34, når: 2.6, b: 0.95, h: 3.6, drop: toiletDrop(5),
    skyder: { hver: 3.2, fart: 12, skade: 2, farve: "#f4f4f0", bue: 1.2, str: 0.4, afstand: 6 }, nærkamp: true, dele: toiletDele("#ffd23f") },
  kaempetoilet: { navn: "Kæmpetoilettet", liv: 160, skade: 5, fart: 2.4, lyd: "brøl", skala: 5.2, hud: "glat", boss: true, smadrer: true, tramp: true, syn: 80, når: 5.5, b: 1.9, h: 7.8,
    skyder: { hver: 2.6, fart: 14, skade: 3, farve: "#5ab8f0", bue: 1.5, str: 0.8, afstand: 10 }, drop: [["stjerne", 40], ["hjerte", 1], ["hjerte", 1], ["hjerte", 1], ["hjerte", 1]], dele: toiletDele("#d8262a") },
});

// ---------- Titanerne (mods/titaner.js og mintitan.js): kæmper på ti blokkes højde, bygget af valgfri dele ----------
//  valg: { farve, hoved: hjelm | horn | krone | robot, arme: næver | kanoner | klør | sværd, øje: lysets farve }
export function titanDele({ farve = "#3a6ad8", hoved = "hjelm", arme = "næver", øje = "#7ae8ff" } = {}) {
  const c = new THREE.Color(farve), mørk = "#" + c.clone().multiplyScalar(0.55).getHexString(), lys = "#" + c.clone().lerp(new THREE.Color("#ffffff"), 0.45).getHexString();
  const hånd = s => ({
    næver: [{ s: [6.4, 5.5, 6.8], p: [s * 8.5, 9, 0], f: mørk }],
    kanoner: [{ s: [5.4, 7, 5.4], p: [s * 8.5, 9, 0], f: "#3a3e48" }, { s: [3, 1, 3], p: [s * 8.5, 5.2, 0], f: øje, lys: true }],
    klør: [{ s: [5, 3, 5.4], p: [s * 8.5, 10.5, 0], f: mørk }, ...[-1.6, 0, 1.6].map(k => ({ s: [1.1, 5, 1.1], p: [s * 8.5 + k, 7, 1.5], f: "#f0ead8" }))],
    sværd: [{ s: [5, 3.5, 5.4], p: [s * 8.5, 10, 0], f: mørk }, { s: [1.2, 3, 17], p: [s * 8.5, 9.5, 10], f: lys }, { s: [4, 4, 1.2], p: [s * 8.5, 9.5, 2.4], f: "#f0c020" }],
  }[arme] || []);
  const top = {
    hjelm: [{ s: [8.6, 3.4, 8.6], p: [0, 32.2, 0.5], f: mørk }, { s: [7, 2, 0.6], p: [0, 29.6, 4.7], f: "#16121c" }, { s: [1.4, 4, 5], p: [0, 35, 0.5], f: lys }],
    horn: [{ s: [2, 2, 2], p: [-4.5, 33, 0.5], f: "#f0ead8" }, { s: [1.4, 3, 1.4], p: [-5.6, 35, 0.5], f: "#f0ead8" }, { s: [2, 2, 2], p: [4.5, 33, 0.5], f: "#f0ead8" }, { s: [1.4, 3, 1.4], p: [5.6, 35, 0.5], f: "#f0ead8" },
      { s: [5, 1.4, 0.6], p: [0, 27, 4.7], f: "#16121c" }],
    krone: [{ s: [8.8, 1.6, 8.8], p: [0, 34, 0.5], f: "#f0c020" }, ...[-3.4, 0, 3.4].flatMap(x => [-3.4, 3.4].map(z => ({ s: [1.6, 2.6, 1.6], p: [x, 36, 0.5 + z], f: "#f0c020" }))), { s: [1.4, 1.4, 0.6], p: [0, 34, 5], f: "#d8262a", lys: true }],
    robot: [{ s: [1, 4, 1], p: [0, 35.5, 0.5], f: "#9aa3ad" }, { s: [2, 2, 2], p: [0, 38, 0.5], f: øje, lys: true }, { s: [1.6, 4, 3], p: [-4.8, 29.5, 0.5], f: "#9aa3ad" }, { s: [1.6, 4, 3], p: [4.8, 29.5, 0.5], f: "#9aa3ad" },
      { s: [6, 1.4, 0.6], p: [0, 27, 4.7], f: øje, lys: true }],
  }[hoved] || [];
  return [
    { s: [12, 12, 7], p: [0, 19, 0], f: farve }, { s: [9, 3, 6], p: [0, 12, 0], f: mørk }, { s: [4, 4, 0.6], p: [0, 20, 3.7], f: øje, lys: true },
    { s: [10, 1.6, 7.4], p: [0, 15, 0], f: mørk }, { s: [3, 10, 3], p: [0, 19, -4.5], f: mørk },
    ...[-1, 1].map(s => ({ s: [4.6, 11, 5], p: [s * 3, 5.5, 0], f: farve, rolle: "ben", fase: s > 0 ? PI : 0, børn: [{ s: [5.6, 2.6, 7.4], p: [s * 3, 1.3, 1], f: mørk }, { s: [5, 2.4, 0.8], p: [s * 3, 7, 2.6], f: lys }] })),
    ...[-1, 1].map(s => ({ s: [4.6, 12, 5], p: [s * 8.5, 18, 0], f: farve, rolle: "skulder", fase: s > 0 ? 0 : PI, børn: [{ s: [6.6, 3.4, 7], p: [s * 8.8, 24.6, 0], f: mørk }, ...hånd(s)] })),
    { s: [8, 8, 8], p: [0, 29.5, 0.5], f: lys, rolle: "hoved", børn: [...glødøjne(2, 30.2, 4.7, øje, 2), ...top] },
  ];
}
const titan = (navn, valg, mere) => ({ navn, liv: 120, skade: 8, fart: 3.4, lyd: "brøl", slagLyd: "dunk", skala: 4.6, hud: "hud", stor: true, ven: true, kæmper: true, nærkamp: true,
  syn: 30, når: 4.8, slagR: 5, b: 1.5, h: 9.6, dele: titanDele(valg), ...mere });
Object.assign(ARTER, {
  lyntitan: titan("Lyntitanen", { farve: "#3a6ad8", hoved: "robot", arme: "kanoner", øje: "#ffe85a" }, { skyder: { hver: 1.6, fart: 26, skade: 6, farve: "#ffe85a", bue: 0, str: 0.5 } }),
  ildtitan: titan("Ildtitanen", { farve: "#c8361a", hoved: "horn", arme: "næver", øje: "#ffb02e" }, { skade: 11, skyder: { hver: 2.6, fart: 15, skade: 5, farve: "#ff8c1a", bue: 0, str: 0.7, ild: true } }),
  istitan: titan("Istitanen", { farve: "#7ad0e8", hoved: "krone", arme: "sværd", øje: "#ffffff" }, { fart: 4.2, skade: 9, slagR: 7 }),
  skyggetitan: { ...titan("Skyggetitanen", { farve: "#2a2434", hoved: "horn", arme: "klør", øje: "#ff2a2a" }), ven: false, kæmper: false, boss: true, tramp: true, smadrer: true, liv: 110, skade: 4, fart: 2.6, syn: 60,
    skyder: { hver: 3, fart: 15, skade: 3, farve: "#ff2a2a", bue: 0, str: 0.5, afstand: 9 }, drop: [["stjerne", 30], ["hjerte", 1], ["hjerte", 1], ["hjerte", 1]] },
  // ---------- Ridderne (mods/riddere.js) ----------
  ridder: { navn: "Ridder", liv: 16, skade: 4, fart: 4.4, lyd: "klang", slagLyd: "klang", skala: 0.95, hud: "hud", ven: true, kæmper: true, når: 1.8, syn: 14, dele: menneske({
    hud: "#b8c0cc", tøj: "#9aa3ad", bukser: "#6a7480", frem: false,
    hoved: [{ s: [8.4, 3, 8.4], p: [0, 31, 0], f: "#8a94a0" }, { s: [6, 1.4, 0.5], p: [0, 28.6, 4.1], f: "#16121c" }, { s: [1.4, 5, 3], p: [0, 34.5, -1], f: "#d8262a" }],
    ekstra: [{ s: [5, 6, 0.5], p: [0, 19, 2.2], f: "#d8262a" }, { s: [1, 3, 14], p: [6, 13.5, 6], f: "#eef2f6" }, { s: [1.4, 9, 7], p: [-7.4, 18, 1], f: "#3a6ad8" }],
  }) },
  // ---------- Ufoen (mods/ufo.js): en flyvende tallerken, der skyder grønne stråler ----------
  ufo: { navn: "Ufo", liv: 14, skade: 2, fart: 5, lyd: "tryl", skala: 1.5, hud: "glat", flyver: true, højde: 6, hold: 5, syn: 40, b: 1.3, h: 1.2,
    skyder: { hver: 2.2, fart: 16, skade: 2, farve: "#6aff4a", bue: 0, str: 0.25 }, drop: [["stjerne", 6], ["hjerte", 0.5]], dele: [
      { s: [26, 3, 26], p: [0, 5, 0], f: "#9aa3ad" }, { s: [18, 3, 18], p: [0, 2.5, 0], f: "#6a7480" }, { s: [20, 2, 20], p: [0, 7.5, 0], f: "#b8c0cc" },
      { s: [10, 6, 10], p: [0, 11, 0], f: "#7ae8ff", gennemsigtig: 0.55 }, { s: [4, 4, 4], p: [0, 10.5, 0], f: "#5ae03a" }, ...glødøjne(1, 11, 2.1, "#16121c", 1),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ s: [2, 1.4, 2], p: [Math.cos(i / 8 * PI * 2) * 11, 5, Math.sin(i / 8 * PI * 2) * 11], f: i % 2 ? "#ffe85a" : "#ff5ad8", lys: true })),
      { s: [5, 1, 5], p: [0, 0.6, 0], f: "#6aff4a", lys: true },
    ] },
});
// ---------- Dragen, man kan ride på (mods/drage.js): drageungen som voksen ----------
ARTER.drage = { ...ARTER.drageunge, navn: "Drage", skala: 2.6, liv: 40, skade: 5, fart: 6, b: 0.9, h: 2.2, syn: 20 };
ARTER.slimlille.dele = ARTER.slim.dele;
for (const [id, a] of Object.entries(ARTER)) a.id = id;

const RØG = new THREE.Color("#2a2a30"), ILD = ["#fff3a0", "#ffd23f", "#ff8c1a", "#ff4d2e"].map(f => new THREE.Color(f)), RØD = new THREE.Color("#ff5050");
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), kasse = new THREE.Box3();
const drejMod = (nu, mål, k) => nu + Math.atan2(Math.sin(mål - nu), Math.cos(mål - nu)) * k;

// ---------- Ét væsen ----------
class Væsen {
  constructor(art, flok) {
    const { scene, verden } = flok.api;
    this.art = art; this.flok = flok; this.v = verden;
    this.model = byggDyr(art);
    scene.add(this.model);
    const str = new THREE.Box3().setFromObject(this.model).getSize(new THREE.Vector3());
    this.b = art.b ?? Math.min(0.45, Math.max(0.2, Math.max(str.x, str.z) * 0.3));
    this.h = art.h ?? Math.min(2, Math.max(0.4, str.y * 0.92));
    this.skygge = lavSkygge(scene, str.x * 0.7 + 0.15, str.z * 0.7 + 0.15);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.skub = new THREE.Vector3();
    this.yaw = Math.random() * PI * 2; this.liv = this.maksLiv = art.liv; this.jord = false;
    this.t = Math.random() * 10; this.fase = 0; this.angrebT = 1; this.skudT = 1 + Math.random() * 2; this.hopT = Math.random(); this.lydT = 2 + Math.random() * 6;
    this.rød = 0; this.slår = 0; this.vandrT = 0; this.vandrYaw = this.yaw; this.brænder = 0; this.ven = !!art.ven; this.vild = false; this.sidder = false; this.død = false;
    // alle materialer (til det røde glimt, når det bliver ramt)
    this.mat = []; this.model.traverse(c => { if (c.material && !this.mat.includes(c.material)) this.mat.push(c.material); });
    this.grund = this.mat.map(m => m.color.getHex());
    this.bjælke = null;
  }
  // En lille livsbjælke over hovedet, når det er blevet ramt
  visLiv() {
    if (this.art.boss) return;
    if (!this.bjælke) {
      const bag = new THREE.Sprite(new THREE.SpriteMaterial({ color: "#200808", depthTest: false })), for_ = new THREE.Sprite(new THREE.SpriteMaterial({ color: "#ff3a3a", depthTest: false }));
      bag.scale.set(0.9, 0.11, 1); for_.center.set(0, 0.5); bag.renderOrder = 5; for_.renderOrder = 6;
      this.bjælke = { bag, for_, t: 0 }; this.flok.api.scene.add(bag, for_);
    }
    this.bjælke.t = 3;
  }
  fjern() {
    const { scene } = this.flok.api;
    scene.remove(this.model); scene.remove(this.skygge);
    if (this.bjælke) scene.remove(this.bjælke.bag, this.bjælke.for_);
    for (const m of this.mat) m.dispose();
    this.død = true;
  }
}

// ---------- Hele flokken ----------
export class Væsner {
  // Den fælles flok: laves første gang et mod beder om den, og får selv sine kroge i kernen
  static til(api) {
    if (!api.væsner) { api.væsner = new Væsner(api); api.kerne.aktive.unshift(api.væsner); }
    return api.væsner;
  }
  constructor(api) {
    this.api = api; this.id = "væsner"; this.alle = []; this.skud = []; this.fund = []; this.regler = [];
    this.lykke = 1; this.mængde = 1;                              // Blodmånen skruer op for begge
    this.skudGeo = new THREE.BoxGeometry(1, 1, 1);
    this.fundGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.fundMat = { stjerne: new THREE.MeshBasicMaterial({ color: "#ffe040" }), hjerte: new THREE.MeshBasicMaterial({ color: "#ff3a4a" }) };
  }
  get fjender() { return this.alle.filter(v => !v.ven && !v.vild); }

  // Lav et væsen (ekstra: { ven, vild, regel … })
  lav(artId, x, y, z, ekstra = {}) {
    const art = ARTER[artId];
    if (!art) return null;
    const v = new Væsen(art, this);
    v.pos.set(x, y, z);
    if (!art.svæver) for (let i = 0; i < 6 && this.api.verden.kolliderer(v.pos, v.b, v.h); i++) v.pos.y += 1;
    Object.assign(v, ekstra);
    this.alle.push(v);
    return v;
  }
  fjern(v) { const i = this.alle.indexOf(v); if (i >= 0) this.alle.splice(i, 1); v.fjern(); }
  rydFjender() { for (const v of this.fjender) this.fjern(v); }

  // ---------- Hvornår kommer der monstre? Hvert mod kan lægge en regel ----------
  // regel: { id, typer: () => [art …], maks, hver (sekunder), hvornår: () => true/false, inde: 0–1 (hvor tit under tag) }
  regel(r) { r.t = r.hver; this.regler = this.regler.filter(x => x.id !== r.id); this.regler.push(r); }
  kommer(dt) {
    const { sp, verden } = this.api;
    for (const r of this.regler) {
      if ((r.t -= dt) > 0) continue;
      r.t = r.hver / this.mængde * (0.6 + Math.random() * 0.8);
      if (!r.hvornår() || this.alle.filter(v => v.regel === r.id).length >= Math.round(r.maks * this.mængde)) continue;
      const typer = r.typer(), art = typer[Math.floor(Math.random() * typer.length)];
      const sted = Math.random() < (r.inde || 0) ? this.stedInde(ARTER[art]) : this.stedUde(ARTER[art]);
      if (sted) this.lav(art, sted.x, sted.y, sted.z, { regel: r.id, ...r.ekstra });
    }
  }
  // Et sted på jorden et stykke fra barnet (ikke i vand, og ikke lige i hovedet på en)
  stedUde(art) {
    const { sp, verden } = this.api;
    for (let f = 0; f < 8; f++) {
      const a = Math.random() * PI * 2, r = 14 + Math.random() * 12, x = Math.floor(sp.pos.x + Math.cos(a) * r), z = Math.floor(sp.pos.z + Math.sin(a) * r);
      if (!verden.inde(x, 1, z) || !verden.hentet(x, z)) continue;
      const y = verden.topY(x, z);
      if (y < 1 || verden.væske[verden.hent(x, y + 1, z)] || Math.abs(y + 1 - sp.pos.y) > 14) continue;
      return { x: x + 0.5, y: y + 1 + (art.flyver || art.svæver ? 2 : 0), z: z + 0.5 };
    }
    return null;
  }
  // Et sted under tag (i en hule eller en sal): et tomt felt med gulv under, i nogenlunde samme højde som barnet
  stedInde(art) {
    const { sp, verden } = this.api;
    for (let f = 0; f < 24; f++) {
      const a = Math.random() * PI * 2, r = 9 + Math.random() * 14, x = Math.floor(sp.pos.x + Math.cos(a) * r), z = Math.floor(sp.pos.z + Math.sin(a) * r);
      const y0 = Math.floor(sp.pos.y) + Math.floor(Math.random() * 9) - 4;
      if (!verden.inde(x, y0, z) || !verden.hentet(x, z)) continue;
      for (let y = y0; y > y0 - 5 && y > 1; y--) {
        if (verden.erFast(x, y - 1, z) && !verden.hent(x, y, z) && !verden.hent(x, y + 1, z)) {
          return art.svæver || verden.topY(x, z) > y + 1 ? { x: x + 0.5, y: y + (art.flyver ? 1 : 0), z: z + 0.5 } : null;
        }
      }
    }
    return this.stedUde(art);
  }

  // ---------- Krogene fra kernen ----------
  opdater(dt, tid) {
    this.kommer(dt);
    for (const v of [...this.alle]) this.tænk(v, dt);
    this.flytSkud(dt); this.flytFund(dt); this.gevær();
  }
  tegn(dt) { for (const v of this.alle) this.vis(v, dt); }
  // Barnet trykker: rammer strålen et monster, får det et slag (sværdet slår hårdere og rammer flere)
  tryk({ ray, hit, valgt, værk }) {
    if (værk && !værk.slag && (værk.våben || værk.mod)) return false;         // gevær, bue og drikke passer sig selv
    const slag = værk?.slag || (valgt.hammer ? 2 : 1), nå = (værk?.nå || 4.2) + this.api.kraft.række;   // længere, når kameraet er ude
    const ramt = this.ramt(ray, Math.min(nå, hit ? hit.t + 0.4 : nå));
    if (!ramt) return false;
    const { sp, Lyd } = this.api;
    if (ramt.v.ven || ramt.v.vild) return false;                              // kæledyr klarer deres eget mod
    Lyd.modLyd(værk?.slag ? "hug" : "hug");
    this.skad(ramt.v, slag, sp.pos, værk?.skub ?? 5);
    if (værk?.fej) for (const v of this.fjender) {                           // sværdet fejer: alle tæt på foran en får også et slag
      if (v !== ramt.v && v.pos.distanceTo(ramt.v.pos) < 2.2) this.skad(v, Math.ceil(slag / 2), sp.pos, 4);
    }
    return true;
  }
  ramt(ray, maks, filter = v => !v.ven) {
    let bedst = null;
    for (const v of this.alle) {
      if (!filter(v) || v.pos.distanceTo(ray.ray.origin) > maks + 4) continue;
      const h = ray.intersectObject(v.model, true)[0];
      if (h && h.distance < maks && (!bedst || h.distance < bedst.afst)) bedst = { v, afst: h.distance };
    }
    return bedst;
  }
  // TNT og bazooka: monstre tæt på braget bliver ramt og kastet væk
  brag(x, y, z, R) {
    for (const v of [...this.alle]) {
      const d = v.pos.distanceTo(tmp.set(x, y, z));
      if (d < R + 2.5 && !v.ven) this.skad(v, Math.ceil((1 - d / (R + 2.5)) * 14), tmp, 9);
    }
  }
  // Skud fra geværet, sneboldene og kanonen (skyd.js) rammer også monstrene
  gevær() {
    const skud = this.api.skyd?.skud;
    if (!skud?.length) return;
    for (const p of skud) {
      if (p.afsender === "fjende" || p.afsender === "andre" || p.liv <= 0) continue;
      for (const v of this.alle) {
        if (v.ven || v.vild || Math.hypot(p.pos.x - v.pos.x, p.pos.z - v.pos.z) > v.b + 0.3 || p.pos.y < v.pos.y - 0.1 || p.pos.y > v.pos.y + v.h + 0.2) continue;
        this.skad(v, p.type === "snebold" || p.type === "maling" ? 1 : 2, tmp.copy(p.pos).addScaledVector(p.vel, -0.1), 3);
        p.liv = 0; break;
      }
    }
  }

  // ---------- Skade og død ----------
  skad(v, n, fra, skub = 5) {
    if (v.død || n <= 0) return;
    v.liv -= n; v.rød = 0.18; v.visLiv();
    if (fra) { tmp2.set(v.pos.x - fra.x, 0, v.pos.z - fra.z).normalize(); v.skub.set(tmp2.x * skub, 0, tmp2.z * skub); if (v.jord && !v.art.boss) v.vel.y = 4.5; }
    const { partikel, Lyd, sp } = this.api;
    for (let i = 0; i < 6; i++) partikel(v.pos.x, v.pos.y + v.h * 0.6, v.pos.z, RØD, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.4, 0.8, 0.6);
    if (v.liv <= 0) this.dø(v);
    else if (v.lydT > 1) { v.lydT = 3; this.lyd(v); }
  }
  dø(v, stille = false) {
    const { partikel, Lyd, sp, kerne } = this.api;
    for (let i = 0; i < 22; i++) partikel(v.pos.x + (Math.random() - 0.5) * v.b * 2, v.pos.y + Math.random() * v.h, v.pos.z + (Math.random() - 0.5) * v.b * 2,
      i % 3 ? RØG : RØD, (Math.random() - 0.5) * 2.5, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 2.5, 0.9, -0.05, 1.6 * (v.art.boss ? 3 : 1));
    Lyd.modLyd("puf", v.pos.distanceTo(sp.pos));
    if (!stille) {
      for (const [ting, chance] of v.art.drop || []) for (let k = 0; k < this.lykke; k++) if (Math.random() < chance) this.tab(ting, v.pos.x, v.pos.y + v.h * 0.5, v.pos.z);
      if (v.art.deler) for (const s of [-1, 1]) { const u = this.lav(v.art.deler, v.pos.x + s * 0.4, v.pos.y + 0.2, v.pos.z, { regel: v.regel }); if (u) u.vel.set(s * 3, 5, 0); }
      kerne.kald("monsterVæk", v);
    }
    this.fjern(v);
  }

  // ---------- Det, monstrene taber: stjerner og hjerter, der flyver hen til en ----------
  tab(ting, x, y, z) {
    const m = new THREE.Mesh(this.fundGeo, this.fundMat[ting] || this.fundMat.stjerne);
    m.position.set(x, y, z); this.api.scene.add(m);
    this.fund.push({ ting, m, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 4 + Math.random() * 2, (Math.random() - 0.5) * 3), liv: 40 });
  }
  flytFund(dt) {
    const { sp, verden, Lyd, kerne, tilSkærm, E } = this.api;
    for (let i = this.fund.length - 1; i >= 0; i--) {
      const f = this.fund[i], p = f.m.position;
      f.liv -= dt; f.m.rotation.y += dt * 3;
      tmp.set(sp.pos.x, sp.pos.y + 0.8, sp.pos.z).sub(p);
      const d = tmp.length();
      if (d < 4.5) f.vel.addScaledVector(tmp.normalize(), dt * 40); else f.vel.y -= 18 * dt;
      f.vel.multiplyScalar(1 - Math.min(1, dt * 3));
      const ny = tmp2.copy(p).addScaledVector(f.vel, dt);
      if (verden.erFast(Math.floor(ny.x), Math.floor(ny.y - 0.15), Math.floor(ny.z))) { f.vel.y = Math.max(0, f.vel.y); ny.y = p.y; }
      p.copy(ny);
      if (d < 0.9) {
        if (f.ting === "hjerte") { Lyd.modLyd("hjerte"); kerne.kald("helbred", 2); } else this.api.stjerne(1);
        const s = tilSkærm(p); E.tekstPop(s.x, s.y, f.ting === "hjerte" ? "❤️" : "⭐", { s: 30 });
      }
      if (d < 0.9 || f.liv <= 0) { this.api.scene.remove(f.m); this.fund.splice(i, 1); }
    }
  }

  // ---------- Pile, sten, heksedrik og ild, der flyver ----------
  skyd(fra, retning, { fart = 14, skade = 2, farve = "#e8e0c8", bue = 0.3, str = 0.14, ven = false, ild = false, liv = 4 } = {}) {
    const m = new THREE.Mesh(this.skudGeo, new THREE.MeshBasicMaterial({ color: farve }));
    m.scale.set(str, str, ild ? str : str * 3.2); m.position.copy(fra);
    this.api.scene.add(m);
    const vel = retning.clone().normalize().multiplyScalar(fart); vel.y += bue * 3;
    this.skud.push({ m, vel, skade, ven, ild, liv, tyngde: bue > 0 ? 9 : 0, farve: new THREE.Color(farve) });
  }
  flytSkud(dt) {
    const { sp, verden, partikel, kerne } = this.api;
    for (let i = this.skud.length - 1; i >= 0; i--) {
      const s = this.skud[i], p = s.m.position;
      s.vel.y -= s.tyngde * dt; p.addScaledVector(s.vel, dt); s.liv -= dt;
      s.m.lookAt(tmp.copy(p).add(s.vel));
      if (s.ild && Math.random() < 0.8) partikel(p.x, p.y, p.z, ILD[Math.floor(Math.random() * 4)], (Math.random() - 0.5), Math.random(), (Math.random() - 0.5), 0.35, -0.1, 1.2);
      let væk = s.liv <= 0 || verden.erFast(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
      if (!væk && s.ven) {
        for (const v of this.alle) if (!v.ven && !v.vild && Math.hypot(p.x - v.pos.x, p.z - v.pos.z) < v.b + 0.25 && p.y > v.pos.y - 0.1 && p.y < v.pos.y + v.h + 0.2) { this.skad(v, s.skade, tmp.copy(p).addScaledVector(s.vel, -0.05), 4); væk = true; break; }
      } else if (!væk && Math.hypot(p.x - sp.pos.x, p.z - sp.pos.z) < 0.5 && p.y > sp.pos.y && p.y < sp.pos.y + 1.8) { this.api.skadSpiller(s.skade, tmp.copy(p).addScaledVector(s.vel, -0.1)); væk = true; }
      if (væk) {
        for (let k = 0; k < 6; k++) partikel(p.x, p.y, p.z, s.farve, (Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3, 0.4, 0.8, 0.6);
        this.api.scene.remove(s.m); s.m.material.dispose(); this.skud.splice(i, 1);
      }
    }
  }

  lyd(v) {
    const { Lyd, sp } = this.api, afst = v.pos.distanceTo(sp.pos), l = v.art.lyd;
    if (["klapre", "mumle", "flagre", "mjav"].includes(l)) Lyd.dyrLyd(l, afst); else Lyd.modLyd(l, afst);
  }

  // ---------- Hjernen: hvad gør væsnet i dette billede? ----------
  tænk(v, dt) {
    const { sp, verden, dagNat, kraft, partikel } = this.api, a = v.art;
    v.t += dt; v.angrebT -= dt; v.skudT -= dt; v.hopT -= dt; v.slår = Math.max(0, v.slår - dt * 3);
    const afstSp = Math.hypot(sp.pos.x - v.pos.x, sp.pos.z - v.pos.z);
    if (afstSp > 80 && !v.ven && !a.boss) { this.fjern(v); return; }                    // for langt væk: glem det
    if (!verden.hentet(Math.floor(v.pos.x), Math.floor(v.pos.z))) return;
    if (v.frossen > 0) { v.frossen -= dt; v.gårNu = 0; return; }                         // frosset til is (Superkræfter)
    if ((v.lydT -= dt) <= 0) { v.lydT = 6 + Math.random() * 9; if (afstSp < 18 && !v.sidder) this.lyd(v); }

    // Hvem går det efter? Monstre: barnet. Kæledyr: det nærmeste monster — ellers følger de barnet.
    let mål = null, målAfst = Infinity, fjende = null, målV = null;
    if (v.ven) {
      if (a.kæmper || a.ild) for (const u of this.alle) { if (u.ven || u.vild) continue; const d = u.pos.distanceTo(v.pos); if (d < (a.syn || 11) && d < målAfst) { fjende = u; målAfst = d; } }
      mål = fjende ? fjende.pos : v.sidder ? null : sp.pos; if (!fjende) målAfst = afstSp;
      if (afstSp > 28 && !v.sidder && !this.api.kører()) { v.pos.set(sp.pos.x - Math.sin(sp.yaw) * -1.5, sp.pos.y + 0.5, sp.pos.z - Math.cos(sp.yaw) * -1.5); v.vel.set(0, 0, 0); }   // kom her!
    } else if (!v.vild && !kraft.usynlig && afstSp < (a.syn || 22) && Math.abs(sp.pos.y - v.pos.y) < 14) { mål = sp.pos; målAfst = afstSp; }
    if (!v.ven && !v.vild) for (const u of this.alle) {                                  // monstrene går efter en titan, hvis den er nærmere
      if (!u.ven || !u.art.stor) continue;
      const d = Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z);
      if (d < (a.syn || 22) && d < målAfst) { mål = u.pos; målAfst = d; målV = u; }
    }
    if (v.bange > 0) v.bange -= dt;

    // Hvor vil det hen?
    let fart = a.fart * (v.vred ? 1.4 : 1), gåYaw = v.yaw, gå = false;
    if (mål) {
      gåYaw = Math.atan2(mål.x - v.pos.x, mål.z - v.pos.z);
      const hold = (målV?.b || fjende?.b || 0) + (v.ven && !fjende ? 2.6 + v.b * 2 : a.skyder && !a.tramp && !a.nærkamp ? a.hold || 7 : a.ild && fjende ? 4.5 : Math.max(1.05, (a.når || 1.5) * 0.8));
      gå = målAfst > hold;
      if (a.skyder && !a.tramp && !a.nærkamp && målAfst < hold - 2.5) { gåYaw += PI; gå = true; }        // skytter trækker sig lidt væk
      if (v.bange > 0) { gåYaw += PI; gå = true; }
      if (v.ven && !fjende && målAfst < 6) fart *= 0.55;
    } else if (!v.sidder) {                                                                 // ingen at gå efter: lunt rundt
      if ((v.vandrT -= dt) <= 0) { v.vandrT = 2 + Math.random() * 4; v.vandrYaw = Math.random() * PI * 2; v.vandrer = Math.random() < 0.6; }
      gåYaw = v.vandrYaw; gå = v.vandrer; fart *= 0.4;
    }
    v.yaw = drejMod(v.yaw, gåYaw, Math.min(1, dt * (a.boss || a.stor ? 2.5 : 6)));
    const vx = gå ? Math.sin(v.yaw) * fart : 0, vz = gå ? Math.cos(v.yaw) * fart : 0;

    // Bevægelsen: svæv gennem vægge, flyv, hop — eller gå og hop op ad trin
    v.skub.multiplyScalar(Math.max(0, 1 - dt * 5));
    if (a.svæver) {
      const my = (mål ? mål.y : v.pos.y) + 0.4 + Math.sin(v.t * 1.6) * 0.3;
      v.pos.x += (vx + v.skub.x) * dt; v.pos.z += (vz + v.skub.z) * dt; v.pos.y += Math.max(-2, Math.min(2, my - v.pos.y)) * dt;
      v.jord = false;
    } else {
      if (a.flyver) {
        const my = mål ? mål.y + (a.højde ?? (v.ven && !fjende ? 1.6 : 0.9)) + Math.sin(v.t * 3) * 0.4 : v.pos.y + Math.sin(v.t) * 0.3;
        v.vel.set(vx + Math.sin(v.t * 2.3) * 0.6, Math.max(-3, Math.min(3, (my - v.pos.y) * 2)), vz + Math.cos(v.t * 1.9) * 0.6);
      } else {
        const greb = v.jord ? 10 : 2;
        if (!a.hopper || !v.jord) { v.vel.x += (vx - v.vel.x) * Math.min(1, dt * greb); v.vel.z += (vz - v.vel.z) * Math.min(1, dt * greb); }
        else { v.vel.x *= 0.5; v.vel.z *= 0.5; }
        v.vel.y = Math.max(-30, v.vel.y - verden.tyngde * dt);
        if (a.hopper && v.jord && gå && v.hopT <= 0) { v.hopT = 0.7 + Math.random() * 0.5; v.vel.set(Math.sin(v.yaw) * fart * 1.6, 7, Math.cos(v.yaw) * fart * 1.6); }
        if (a.spring && v.jord && mål && målAfst > 2.5 && målAfst < 6.5 && v.hopT <= 0) { v.hopT = 2 + Math.random(); v.vel.set(Math.sin(v.yaw) * 8, 6.5, Math.cos(v.yaw) * 8); }
      }
      const r = verden.bevæg(v.pos, tmp.set(v.vel.x + v.skub.x, v.vel.y, v.vel.z + v.skub.z).multiplyScalar(dt), v.b, v.h);
      if (r.jord) v.vel.y = 0;
      if (r.loft) v.vel.y = Math.min(0, v.vel.y);
      if (r.væg && r.jord && gå && !a.flyver) v.vel.y = a.boss || a.stor ? 11 : 8.2;                 // hop op ad trinnet
      if (a.smadrer && r.væg && gå) { if ((v.fastT = (v.fastT || 0) + dt) > 0.7) { v.fastT = 0; this.smadr(v); } } else v.fastT = 0;
      v.jord = r.jord;
      if (v.pos.y < -12) { this.fjern(v); return; }
    }
    v.gårNu = gå ? Math.hypot(vx, vz) : 0;

    // Angreb: slag tæt på, skud på afstand, trolden tramper
    if (mål && v.angrebT <= 0 && !v.vild) {
      const nå = a.når || 1.5, højde = Math.abs(mål.y - v.pos.y);
      if (v.ven) {
        if (fjende && a.ild && målAfst < 8 && v.skudT <= 0) { v.skudT = 1.3; this.skyd(tmp.copy(v.pos).setY(v.pos.y + v.h * 0.7), tmp2.copy(fjende.pos).setY(fjende.pos.y + fjende.h * 0.5).sub(tmp), { fart: 12, skade: 3, farve: "#ff8c1a", bue: 0, str: 0.25, ven: true, ild: true, liv: 1 }); this.api.Lyd.modLyd("ildpust", afstSp); }
        else if (fjende && a.kæmper && målAfst < (a.når || 1.5) + fjende.b && højde < Math.max(2, v.h)) {
          v.angrebT = a.stor ? 1.3 : 0.9; v.slår = 1; this.skad(fjende, a.skade, v.pos, a.stor ? 9 : 4); this.api.Lyd.modLyd(a.slagLyd || "vov", afstSp);
          if (a.slagR) { for (const u of this.fjender) if (u !== fjende && u.pos.distanceTo(fjende.pos) < a.slagR) this.skad(u, Math.ceil(a.skade / 2), v.pos, 7); if (afstSp < 20) this.api.ryst(0.3); }
        } else if (fjende && a.skyder && v.skudT <= 0 && målAfst > 3 && målAfst < 18) {                      // titanens stråle
          v.skudT = a.skyder.hver; v.slår = 1;
          this.skyd(tmp.copy(v.pos).setY(v.pos.y + v.h * 0.8), tmp2.copy(fjende.pos).setY(fjende.pos.y + fjende.h * 0.5).sub(tmp), { ...a.skyder, ven: true });
          this.api.Lyd.modLyd("zap", afstSp);
        }
      } else if (målAfst < nå + (målV?.b || 0) && højde < (a.boss ? 4 : 2)) {
        v.angrebT = a.boss ? 1.6 : 1.1; v.slår = 1;
        if (målV) { this.skad(målV, a.skade, v.pos, 1); if (a.tramp) this.tramp(v); }
        else if (a.tramp) this.tramp(v); else this.api.skadSpiller(a.skade, v.pos);
      } else if (a.skyder && !målV && v.skudT <= 0 && målAfst > (a.skyder.afstand || 3) && målAfst < 20) {
        v.skudT = a.skyder.hver * (0.8 + Math.random() * 0.4) * (v.vred ? 0.55 : 1); v.slår = 1;
        tmp.copy(v.pos).setY(v.pos.y + v.h * 0.75);
        const t = målAfst / a.skyder.fart;                                                 // sigt lidt foran barnet
        tmp2.set(sp.pos.x + sp.vel.x * t * 0.6, sp.pos.y + 1.1 + a.skyder.bue * t * 2.5, sp.pos.z + sp.vel.z * t * 0.6).sub(tmp);
        this.skyd(tmp, tmp2, a.skyder);
        this.api.Lyd.modLyd(a.boss ? "dunk" : "pil", afstSp);
      }
    }
    if (a.skræmmer) for (const u of this.alle) if (u.art.id === a.skræmmer && u.pos.distanceTo(v.pos) < 7) u.bange = 2;   // edderkopper er bange for katte

    // Solen: zombier og skeletter brænder op i dagslys
    if (a.sol && dagNat.dag && !this.api.cfg.altidNat && verden.topY(Math.floor(v.pos.x), Math.floor(v.pos.z)) < v.pos.y) {
      if ((v.brænder += dt) > 0.4) { v.brænder = 0; v.liv -= 1; v.rød = 0.2; if (v.liv <= 0) { this.dø(v, true); return; } }
      if (Math.random() < dt * 20) partikel(v.pos.x + (Math.random() - 0.5) * 0.5, v.pos.y + Math.random() * v.h, v.pos.z + (Math.random() - 0.5) * 0.5, ILD[Math.floor(Math.random() * 4)], 0, 1.5 + Math.random(), 0, 0.5, -0.1, 0.9);
    }
  }
  // Trolden sidder fast: han smadrer det, der står i vejen foran ham
  smadr(v) {
    const { verden, BLOKKE, sæt, stykker, atlas, Lyd, sp, ryst } = this.api;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    let n = 0;
    for (let d = 1; d <= 2; d++) for (let s = -1; s <= 1; s++) for (let y = 0; y < Math.ceil(v.h); y++) {
      const x = Math.floor(v.pos.x + fx * d - fz * s), z = Math.floor(v.pos.z + fz * d + fx * s), yy = Math.floor(v.pos.y) + y, id = verden.hent(x, yy, z);
      if (!id || !verden.inde(x, yy, z) || BLOKKE[id].uknuselig || BLOKKE[id].væske) continue;
      sæt(x, yy, z, 0); if (n++ < 6) stykker(x + 0.5, yy + 0.5, z + 0.5, atlas.farve(id), 8, 5);
    }
    if (n) { Lyd.modLyd("dunk", v.pos.distanceTo(sp.pos)); ryst(0.4); }
  }
  // Trolden tramper: jorden ryster, og er barnet tæt på og står på jorden, bliver det ramt (hop for at undgå det!)
  tramp(v) {
    const { sp, Lyd, partikel, ryst, verden } = this.api, d = Math.hypot(sp.pos.x - v.pos.x, sp.pos.z - v.pos.z);
    Lyd.modLyd("dunk", d); ryst(0.9);
    for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; partikel(v.pos.x + Math.cos(a) * 1.2, v.pos.y + 0.2, v.pos.z + Math.sin(a) * 1.2, RØG, Math.cos(a) * 7, 1.5, Math.sin(a) * 7, 0.6, 0.4, 1.8); }
    if (d < 5 && sp.jord) this.api.skadSpiller(v.art.skade, v.pos);
  }

  // ---------- Tegn væsnet: ben, arme og vinger bevæger sig, og det bliver rødt et øjeblik, når det bliver ramt ----------
  vis(v, dt) {
    const u = v.model.userData, a = v.art, fart = v.gårNu || 0;
    v.fase += fart * dt * (a.boss || a.stor ? 1.6 : 4.5);
    for (const b of u.ben) b.rotation.x = Math.sin(v.fase + b.userData.fase) * 0.7 * Math.min(1, fart);
    for (const s of u.skulder) s.rotation.x = Math.sin(v.fase + s.userData.fase) * 0.6 * Math.min(1, fart) - v.slår * 1.5;
    for (const r of u.arm) r.rotation.x = Math.sin(v.t * 2.5 + r.userData.side) * 0.12 - v.slår * 0.9;
    for (const h of u.hale) h.rotation.y = Math.sin(v.t * (v.ven ? 9 : 4)) * 0.4;
    for (const w of u.vinge) {
      if (a.spring) w.rotation.y = Math.sin(v.fase * 2 + w.userData.fase) * 0.35 * Math.min(1, fart + 0.15);       // edderkoppens ben
      else w.rotation.z = w.userData.side * (Math.sin(v.t * 18) * 0.7 - 0.1);
    }
    for (const h of u.hoved) h.rotation.x = Math.sin(v.t * 2) * 0.05 - v.slår * 0.3;
    v.rød = Math.max(0, v.rød - dt);
    if (v.rød > 0 !== v.erRød) { v.erRød = v.rød > 0; v.mat.forEach((m, i) => m.color.setHex(v.erRød ? 0xff6060 : v.grund[i])); }
    const k = v.skala ?? (a.skala || 1), sid = v.sidder ? 0.82 : 1, hop = a.hopper ? (v.jord ? 0.85 : 1.15) : 1;
    v.model.scale.set(k / Math.sqrt(hop), k * hop * sid, k / Math.sqrt(hop));
    v.model.position.copy(v.pos);
    if (a.svæver) v.model.position.y += Math.sin(v.t * 2) * 0.08;
    v.model.rotation.set(a.svæver ? 0.12 : 0, v.yaw, 0);
    placerSkygge(v.skygge, v.v, v.pos, v.jord, v.yaw);
    if (v.bjælke) {
      const B = v.bjælke; B.t -= dt;
      B.bag.visible = B.for_.visible = B.t > 0;
      if (B.t > 0) {
        B.bag.position.set(v.pos.x, v.pos.y + v.h + 0.45, v.pos.z);
        this.api.kamera.getWorldDirection(tmp); tmp2.crossVectors(tmp, this.api.kamera.up).normalize();
        B.for_.position.copy(B.bag.position).addScaledVector(tmp2, -0.43); B.for_.scale.set(0.86 * Math.max(0, v.liv / v.maksLiv), 0.07, 1);
      }
    }
  }
}

// Monstrene kommer om natten: står verdenen på "altid dag", sættes døgnet til at gå rundt — én gang i hver verden
export function natKlar(api, tekst) {
  const { dagNat, gemt, cfg } = api;
  if (cfg.altidNat || dagNat.tilstand !== "dag" || gemt.modNat) return;
  gemt.modNat = true; api.sætDøgn("cyklus"); api.gemSnart();
  setTimeout(() => api.besked(tekst, 5500), 7000);
}


// ---------- Fælles hjælpere til de mods, der har en boss eller lyn ----------
// Livsbjælken foroven til en boss (Stentrolden har sin egen i boss.js)
export function bossBjælke(tekst) {
  let søjle = document.getElementById("modBosser");
  if (!søjle) {
    const stil = document.createElement("style");
    stil.textContent = `#modBosser { position: fixed; top: 62px; left: 50%; transform: translateX(-50%); z-index: 5; display: flex; flex-direction: column; gap: 4px; align-items: center; pointer-events: none;
        color: #fff; text-shadow: 2px 2px 0 #000; text-align: center; }
      .mod-boss2 { font-size: 20px; white-space: nowrap; }
      .mod-boss2 i { display: block; width: min(46vw, 420px); height: 16px; background: #200808; border: 3px solid #111; margin-top: 2px; }
      .mod-boss2 b { display: block; height: 100%; width: 100%; background: linear-gradient(#5ab8f0, #2a5ac8); transition: width .2s; }
      .mod-boss2.rød b { background: linear-gradient(#ff8a3a, #c8261a); } .mod-boss2.vred b { background: linear-gradient(#ff3ad8, #a01ac8); }
      body:not(.i-gang) #modBosser { display: none; }`;
    document.head.appendChild(stil);
    søjle = document.createElement("div"); søjle.id = "modBosser"; document.body.appendChild(søjle);
  }
  const el = document.createElement("div"); el.className = "mod-boss2"; el.innerHTML = `<span></span><i><b></b></i>`; el.style.display = "none";
  el.firstChild.textContent = tekst; søjle.appendChild(el);
  const fyld = el.querySelector("b");
  return { el, vis: til => { el.style.display = til ? "" : "none"; }, sæt: k => { fyld.style.width = Math.max(0, k * 100) + "%"; } };
}
// En linje tekst i samme søjle som boss-bjælkerne (fx "Bølge 3 · 5 tilbage")
export function bossTekst() { const b = bossBjælke(""); b.el.querySelector("i").remove(); b.vis(true); return b.el.firstChild; }
// Et lyn fra himlen ned til (x, y, z): en hvid zigzag, et glimt, et brag — og monstre tæt på bliver ramt
const lynMat = new THREE.LineBasicMaterial({ color: "#f4f8ff", fog: false });
export function lynNed(api, x, y, z, skade = 12, R = 3) {
  const punkter = [];
  for (let h = 0; h <= 1; h += 0.07) punkter.push(new THREE.Vector3(x + (Math.random() - 0.5) * 3 * h, y + h * 50, z + (Math.random() - 0.5) * 3 * h));
  const streg = new THREE.Line(new THREE.BufferGeometry().setFromPoints(punkter), lynMat);
  api.scene.add(streg); setTimeout(() => { api.scene.remove(streg); streg.geometry.dispose(); }, 200);
  const afst = Math.hypot(x - api.sp.pos.x, z - api.sp.pos.z);
  api.Lyd.modLyd("lyn", afst * 0.5); api.himmelBlink(new THREE.Color("#ffffff"), 1.5); if (afst < 20) api.ryst(0.4);
  for (let i = 0; i < 20; i++) api.partikel(x, y, z, ILD[i % 2], (Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6, 0.7, 0.8, 1.2);
  for (const v of [...(api.væsner?.fjender || [])]) if (Math.hypot(v.pos.x - x, v.pos.z - z) < R && Math.abs(v.pos.y - y) < R + v.h) api.væsner.skad(v, skade, { x, z }, 6);
}
// En lysstråle fra et punkt til et andet (laserøjne og titanens laser): to tynde streger, der er væk igen efter et øjeblik
export function stråle(api, fra, til, farve = "#ff2a2a") {
  const mat = new THREE.LineBasicMaterial({ color: farve, fog: false }), streger = [];
  for (const d of [-0.12, 0.12]) {
    const s = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(fra.x + d, fra.y, fra.z + d), new THREE.Vector3(til.x, til.y, til.z)]), mat);
    api.scene.add(s); streger.push(s);
  }
  setTimeout(() => { for (const s of streger) { api.scene.remove(s); s.geometry.dispose(); } mat.dispose(); }, 130);
  const c = new THREE.Color(farve);
  for (let i = 0; i < 10; i++) api.partikel(til.x, til.y, til.z, c, (Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4, 0.4, 0.6, 0.8);
}
