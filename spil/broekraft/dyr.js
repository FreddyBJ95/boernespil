// ===== Mærkelige dyr i Broekraft =====
// Tilføj et nyt dyr: kopiér en blok i DYR og byg det af klodser.
// Mål er i "pixels" ligesom i Minecraft: 16 pixels = 1 blok. y = 0 er jorden, +z er forrest (næsen).
//  del:   { s: [bredde, højde, dybde], p: [x, y, z] = klodsens midte, f: farve, rolle, børn: [flere dele] }
//  rolle: "ben" (svinger når dyret går) · "hoved" (kigger på dig) · "vinge" (basker) · "hale" (logrer)
//         "arm" (zombie-arme) · "låg" (tossetoilettets låg klapper) · "flamme" (vises kun når turbosneglen drøner af sted) · "rul" (triller rundt)
//  regnbue: true = klodsen skifter farve · lys: true = lyser selv · gennemsigtig: 0.8 = lidt gennemsigtig
//  glød:  true = dyret lyser grønt og drysser små, grønne gnister (NUKE-banen) · "ild" = orange gnister
//  evne:  "flyver" | "hopper" | "turbo" | "flagrer" (falder langsomt) | "zombie" (følger efter dig) | "svæver"
//         "drille" (drillenissen: lister hen, kaster en snebold og løber væk)
//         "svømmer" (svømmer rundt i sin egen højde over havbunden) · "ruller" (triller med vinden)
//         "jæger" (spurter efter dig og skubber — se skyd.js) · liv: hvor mange skud der skal til (standard 1)
//  klap:  "puf" = dyret forsvinder i konfetti og bliver til en blomst når man trykker på det
//         slag: hvor mange tryk der skal til, før det siger puf (standard 1)
//  skala: gør hele dyret større/mindre · fart: blokke pr. sekund · ride: man kan ride på det (se listen under DYR)
//  lyd:   "muh" | "øf" | "mæh" | "kluk" | "kvæk" | "rap" | "wiii" | "uuuh" | "buuh" | "boing" | "bipbop" | "pip" | "rawr"
//  æg:    to farver til dyre-ægget

import * as THREE from "./three.js";
import * as Lyd from "./lyd.js";

// To øjne: hvid klods med sort pupil og et lille glimt af lys i (samme side på begge øjne), set forfra
export const øjne = (x, y, z, str = 2) => [-1, 1].flatMap(s => [
  { s: [str, str, 0.4], p: [s * x, y, z], f: "#ffffff" },
  { s: [str / 2, str / 2, 0.5], p: [s * x - s * str / 4, y - str / 4, z + 0.1], f: "#1a1a1a" },
  { s: [str / 5, str / 5, 0.5], p: [s * x - s * str / 4 - str / 10, y - str / 4 + str / 10, z + 0.16], f: "#ffffff" },
]);
const fireBen = (s, x, y, z, f) => [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]].map(([a, b, fase]) =>
  ({ s, p: [a * x, y, b * z], f, rolle: "ben", fase }));

export const DYR = [
  { id: "ko", navn: "Prikkeko", lyd: "muh", fart: 1.2, æg: ["#ff9ecb", "#ffffff"], dele: [
    { s: [12, 10, 18], p: [0, 17, 0], f: "#ff9ecb" },
    { s: [12.4, 4, 5], p: [0, 19, 3], f: "#ffffff" },
    { s: [12.4, 5, 4], p: [0, 15, -5], f: "#ffffff" },
    { s: [6, 10.4, 5], p: [2, 17, -1], f: "#ffffff" },
    ...fireBen([4, 12, 4], 4, 6, 6.5, "#f27fb3"),
    { s: [1, 8, 1], p: [0, 17, -9.5], f: "#f27fb3", rolle: "hale" },
    { s: [8, 8, 6], p: [0, 21, 12], f: "#ff9ecb", rolle: "hoved", børn: [
      { s: [6, 3, 1], p: [0, 18, 15.5], f: "#ffd1e6" },
      { s: [1, 3, 1], p: [-3.5, 26.5, 12], f: "#fff5cc" }, { s: [1, 3, 1], p: [3.5, 26.5, 12], f: "#fff5cc" },
      ...øjne(2.5, 22, 15.1),
    ] },
  ] },
  { id: "gris", navn: "Flyvegris", lyd: "øf", fart: 1.4, evne: "flyver", æg: ["#f8a5c2", "#ffffff"], dele: [
    { s: [10, 8, 14], p: [0, 10, 0], f: "#f8a5c2" },
    ...fireBen([4, 6, 4], 3, 3, 4.5, "#f28bb0"),
    { s: [8, 1, 6], p: [-9, 13, 0], f: "#ffffff", rolle: "vinge" },
    { s: [8, 1, 6], p: [9, 13, 0], f: "#ffffff", rolle: "vinge" },
    { s: [1, 1, 3], p: [0, 12, -8], f: "#f28bb0", rolle: "hale" },
    { s: [8, 8, 8], p: [0, 12, 10], f: "#f8a5c2", rolle: "hoved", børn: [
      { s: [4, 3, 1], p: [0, 10.5, 14.5], f: "#f47fa9" },
      { s: [1, 1, 0.3], p: [-1, 10.5, 15.1], f: "#8a3050" }, { s: [1, 1, 0.3], p: [1, 10.5, 15.1], f: "#8a3050" },
      { s: [2, 2, 1], p: [-3, 17, 9], f: "#f28bb0" }, { s: [2, 2, 1], p: [3, 17, 9], f: "#f28bb0" },
      ...øjne(2, 13.5, 14.1),
    ] },
  ] },
  { id: "faar", navn: "Regnbuefår", lyd: "mæh", fart: 1.1, æg: ["#ffffff", "#ff7eb6"], dele: [
    { s: [11, 10, 14], p: [0, 14, 0], f: "#ffffff", regnbue: true },
    ...fireBen([3, 9, 3], 3, 4.5, 4.5, "#e8d7c8"),
    { s: [6, 6, 7], p: [0, 17, 9], f: "#f0dcc8", rolle: "hoved", børn: [
      { s: [7, 3, 5], p: [0, 20.5, 8], f: "#ffffff", regnbue: true },
      { s: [2, 1, 0.3], p: [0, 15.5, 12.6], f: "#c08080" },
      ...øjne(1.5, 17.5, 12.6),
    ] },
  ] },
  { id: "hone", navn: "Hattehøne", lyd: "kluk", fart: 1.3, evne: "flagrer", æg: ["#ffffff", "#e03a3a"], dele: [
    { s: [6, 6, 8], p: [0, 7, 0], f: "#ffffff" },
    { s: [1, 4, 1], p: [-1.5, 2, 0], f: "#f5b22a", rolle: "ben", fase: 0 },
    { s: [1, 4, 1], p: [1.5, 2, 0], f: "#f5b22a", rolle: "ben", fase: Math.PI },
    { s: [1, 4, 6], p: [-3.5, 8, 0], f: "#f2f2f2", rolle: "vinge" },
    { s: [1, 4, 6], p: [3.5, 8, 0], f: "#f2f2f2", rolle: "vinge" },
    { s: [4, 4, 2], p: [0, 10, -4.5], f: "#f2f2f2", rolle: "hale" },
    { s: [4, 6, 3], p: [0, 12, 4], f: "#ffffff", rolle: "hoved", børn: [
      { s: [4, 2, 2], p: [0, 12, 6.5], f: "#f5a623" },
      { s: [2, 2, 2], p: [0, 10, 6], f: "#e03a3a" },
      { s: [6, 1, 6], p: [0, 15.5, 4], f: "#1b1b24" },
      { s: [4, 5, 4], p: [0, 18.5, 4], f: "#1b1b24" },
      { s: [4.2, 1, 4.2], p: [0, 16.8, 4], f: "#e03a3a" },
      ...øjne(1.5, 13.5, 5.6, 1.5),
    ] },
  ] },
  { id: "fro", navn: "Hoppefrø", lyd: "kvæk", fart: 2.4, evne: "hopper", æg: ["#5fd35f", "#2e8b2e"], dele: [
    { s: [8, 6, 8], p: [0, 4, 0], f: "#5fd35f" },
    { s: [6, 0.6, 0.3], p: [0, 3, 4.1], f: "#2e6b2e" },
    { s: [1.5, 1, 0.3], p: [-3, 4, 4.1], f: "#ff9ecb" }, { s: [1.5, 1, 0.3], p: [3, 4, 4.1], f: "#ff9ecb" },
    { s: [3, 2, 4], p: [-4, 1, -2], f: "#4cb74c", rolle: "ben", fase: 0 },
    { s: [3, 2, 4], p: [4, 1, -2], f: "#4cb74c", rolle: "ben", fase: 0 },
    { s: [2, 2, 2], p: [-3, 1, 3], f: "#4cb74c", rolle: "ben", fase: Math.PI },
    { s: [2, 2, 2], p: [3, 1, 3], f: "#4cb74c", rolle: "ben", fase: Math.PI },
    { s: [8, 3, 3], p: [0, 8, 2.5], f: "#5fd35f", rolle: "hoved", børn: [
      { s: [3, 3, 3], p: [-2.5, 9, 2.5], f: "#5fd35f" }, { s: [3, 3, 3], p: [2.5, 9, 2.5], f: "#5fd35f" },
      ...øjne(2.5, 9.3, 4.1, 2.4),
    ] },
  ] },
  { id: "and", navn: "Giraf-and", lyd: "rap", fart: 1.2, evne: "flagrer", æg: ["#ffd23f", "#c47a1e"], dele: [
    { s: [6, 5, 8], p: [0, 5.5, -1], f: "#ffd23f" },
    { s: [1, 3, 1], p: [-1.5, 1.5, 0], f: "#ff8c1a", rolle: "ben", fase: 0 },
    { s: [1, 3, 1], p: [1.5, 1.5, 0], f: "#ff8c1a", rolle: "ben", fase: Math.PI },
    { s: [1, 3, 5], p: [-3.5, 6, -1], f: "#f5c518", rolle: "vinge" },
    { s: [1, 3, 5], p: [3.5, 6, -1], f: "#f5c518", rolle: "vinge" },
    { s: [2, 2, 2], p: [0, 7, -5.5], f: "#f5c518", rolle: "hale" },
    { s: [2, 14, 2], p: [0, 15, 2.5], f: "#ffd23f", rolle: "hoved", børn: [
      { s: [2.3, 2, 2.3], p: [0, 11, 2.5], f: "#c47a1e" }, { s: [2.3, 2, 2.3], p: [0, 16, 2.5], f: "#c47a1e" },
      { s: [4, 4, 5], p: [0, 23, 3.5], f: "#ffd23f" },
      { s: [3, 1, 3], p: [0, 22, 7.5], f: "#ff8c1a" },
      { s: [0.6, 2, 0.6], p: [-1, 26, 2.5], f: "#c47a1e" }, { s: [0.6, 2, 0.6], p: [1, 26, 2.5], f: "#c47a1e" },
      ...øjne(1.5, 24, 6.1, 1.5),
    ] },
  ] },
  { id: "snegl", navn: "Turbosnegl", lyd: "wiii", fart: 0.5, evne: "turbo", æg: ["#9ad16b", "#e8891c"], dele: [
    { s: [4, 3, 14], p: [0, 1.5, 1], f: "#b8d98a" },
    { s: [8, 8, 8], p: [0, 7, -1], f: "#e8891c" },
    { s: [8.2, 4, 4], p: [0, 7, -1], f: "#b35f10" },
    { s: [4, 4, 8.2], p: [0, 7, -1], f: "#f5b25a" },
    { s: [3, 3, 7], p: [0, 12.5, -2], f: "#cfd6e0" },
    { s: [3.4, 3.4, 1], p: [0, 12.5, 1.5], f: "#e03a3a" },
    { s: [1, 2, 2], p: [-2, 12, -5], f: "#e03a3a" }, { s: [1, 2, 2], p: [2, 12, -5], f: "#e03a3a" },
    { s: [2, 2, 3], p: [0, 12.5, -7], f: "#ffb020", rolle: "flamme" },
    { s: [4, 1, 1], p: [0, 3, 7.5], f: "#b8d98a", rolle: "hoved", børn: [
      { s: [1, 4, 1], p: [-1, 5, 7], f: "#b8d98a" }, { s: [1, 4, 1], p: [1, 5, 7], f: "#b8d98a" },
      { s: [1.6, 1.6, 1.6], p: [-1, 7.5, 7], f: "#1a1a1a" }, { s: [1.6, 1.6, 1.6], p: [1, 7.5, 7], f: "#1a1a1a" },
    ] },
  ] },

  // ---------- Zombieverdenen ----------
  { id: "zombie", navn: "Fjollet zombie", lyd: "uuuh", fart: 0.9, evne: "zombie", klap: "puf", skala: 0.8, æg: ["#5fae4f", "#3a4fb0"], dele: [
    { s: [8, 12, 4], p: [0, 18, 0], f: "#3fa0a0" },
    { s: [4, 12, 4], p: [-2, 6, 0], f: "#3a4fb0", rolle: "ben", fase: 0 },
    { s: [4, 12, 4], p: [2, 6, 0], f: "#3a4fb0", rolle: "ben", fase: Math.PI },
    { s: [4, 4, 12], p: [-6, 22, 4], f: "#5fae4f", rolle: "arm" },
    { s: [4, 4, 12], p: [6, 22, 4], f: "#5fae4f", rolle: "arm" },
    { s: [8, 8, 8], p: [0, 28, 0], f: "#5fae4f", rolle: "hoved", børn: [
      { s: [3, 3, 0.4], p: [-2, 29, 4.1], f: "#ffffff" }, { s: [1.5, 1.5, 0.5], p: [-2, 28.5, 4.2], f: "#1a1a1a" },
      { s: [2, 2, 0.4], p: [2.2, 29, 4.1], f: "#ffffff" }, { s: [1, 1, 0.5], p: [2.4, 28.8, 4.2], f: "#1a1a1a" },
      { s: [4, 1, 0.4], p: [0, 25.5, 4.1], f: "#2a4a2a" },
      { s: [2, 1.5, 1], p: [0.8, 24.8, 4.4], f: "#ff7eb6" },
      { s: [1, 3, 1], p: [0, 33.5, 0], f: "#3f9b35" },
      { s: [3, 3, 1], p: [0, 36, 0], f: "#ff7eb6" }, { s: [1, 1, 1.2], p: [0, 36, 0], f: "#ffd23f" },
    ] },
  ] },
  { id: "zombiehone", navn: "Zombiehøne", lyd: "kluk", fart: 1.2, evne: "flagrer", klap: "puf", æg: ["#9fd08a", "#ffffff"], dele: [
    { s: [6, 6, 8], p: [0, 7, 0], f: "#9fd08a" },
    { s: [1, 4, 1], p: [-1.5, 2, 0], f: "#f5b22a", rolle: "ben", fase: 0 },
    { s: [1, 4, 1], p: [1.5, 2, 0], f: "#f5b22a", rolle: "ben", fase: Math.PI },
    { s: [1, 4, 6], p: [-3.5, 8, 0], f: "#8ac077", rolle: "vinge" },
    { s: [1, 4, 6], p: [3.5, 8, 0], f: "#8ac077", rolle: "vinge" },
    { s: [4, 4, 2], p: [0, 10, -4.5], f: "#8ac077", rolle: "hale" },
    { s: [4, 6, 3], p: [0, 12, 4], f: "#9fd08a", rolle: "hoved", børn: [
      { s: [4, 2, 2], p: [0, 12, 6.5], f: "#f5a623" },
      { s: [4.4, 1.2, 3.4], p: [0, 14.2, 4], f: "#ffffff" },
      { s: [2, 2, 2], p: [0, 16, 4], f: "#e03a3a" },
      ...øjne(1.5, 13, 5.6, 1.5),
    ] },
  ] },
  { id: "spogelse", navn: "Venligt spøgelse", lyd: "buuh", fart: 1.0, evne: "svæver", klap: "puf", æg: ["#ffffff", "#b0b0ff"], dele: [
    { s: [3, 3, 3], p: [-3.5, 1.5, -3], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "ben", fase: 0 },
    { s: [3, 3, 3], p: [3.5, 1.5, -3], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "ben", fase: Math.PI },
    { s: [3, 3, 3], p: [-3.5, 1.5, 3], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "ben", fase: Math.PI },
    { s: [3, 3, 3], p: [3.5, 1.5, 3], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "ben", fase: 0 },
    { s: [3, 5, 3], p: [-6.5, 9, 1], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "vinge" },
    { s: [3, 5, 3], p: [6.5, 9, 1], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "vinge" },
    { s: [10, 12, 10], p: [0, 9, 0], f: "#f4f4ff", gennemsigtig: 0.8, rolle: "hoved", børn: [
      { s: [2, 3, 0.4], p: [-2, 11, 5.1], f: "#1a1a2a" }, { s: [2, 3, 0.4], p: [2, 11, 5.1], f: "#1a1a2a" },
      { s: [0.8, 0.8, 0.5], p: [-2.4, 11.8, 5.2], f: "#ffffff" }, { s: [0.8, 0.8, 0.5], p: [1.6, 11.8, 5.2], f: "#ffffff" },
      { s: [2, 2, 0.4], p: [0, 7.5, 5.1], f: "#1a1a2a" },
      { s: [2, 1, 0.4], p: [-3.8, 9, 5.1], f: "#ffb0c8" }, { s: [2, 1, 0.4], p: [3.8, 9, 5.1], f: "#ffb0c8" },
    ] },
  ] },

  // ---------- Svampeverdenen ----------
  { id: "svampeko", navn: "Svampeko", lyd: "muh", fart: 1.1, æg: ["#d9232e", "#ffffff"], dele: [
    { s: [12, 10, 18], p: [0, 17, 0], f: "#d9232e" },
    { s: [12.4, 4, 5], p: [0, 19, 4], f: "#ffffff" },
    { s: [12.4, 5, 4], p: [0, 15, -5], f: "#ffffff" },
    ...fireBen([4, 12, 4], 4, 6, 6.5, "#c9b8b0"),
    { s: [1, 3, 1], p: [-3, 23.5, -4], f: "#efe6d2" }, { s: [4, 1.5, 4], p: [-3, 25.5, -4], f: "#d9232e" },
    { s: [1, 3, 1], p: [3, 23.5, 2], f: "#efe6d2" }, { s: [4, 1.5, 4], p: [3, 25.5, 2], f: "#d9232e" },
    { s: [1, 3, 1], p: [-2, 23.5, 5], f: "#efe6d2" }, { s: [3, 1.2, 3], p: [-2, 25.2, 5], f: "#3a7be0" },
    { s: [1, 8, 1], p: [0, 17, -9.5], f: "#c9b8b0", rolle: "hale" },
    { s: [8, 8, 6], p: [0, 21, 12], f: "#d9232e", rolle: "hoved", børn: [
      { s: [6, 3, 1], p: [0, 18, 15.5], f: "#ffd1d6" },
      { s: [1, 3, 1], p: [-3.5, 26.5, 12], f: "#efe6d2" }, { s: [1, 3, 1], p: [3.5, 26.5, 12], f: "#efe6d2" },
      ...øjne(2.5, 22, 15.1),
    ] },
  ] },
  { id: "hoppesvamp", navn: "Hoppesvamp", lyd: "boing", fart: 2.2, evne: "hopper", æg: ["#e03a3a", "#ffffff"], dele: [
    { s: [2, 1, 3], p: [-1.5, 0.5, 0.5], f: "#d9cdb0", rolle: "ben", fase: 0 },
    { s: [2, 1, 3], p: [1.5, 0.5, 0.5], f: "#d9cdb0", rolle: "ben", fase: Math.PI },
    { s: [6, 7, 6], p: [0, 4.5, 0], f: "#efe6d2", rolle: "hoved", børn: [
      ...øjne(1.5, 6, 3.1, 1.6),
      { s: [2.4, 0.7, 0.3], p: [0, 3.5, 3.1], f: "#d9476b" },
      { s: [1.2, 0.8, 0.3], p: [-2.2, 4.3, 3.1], f: "#ffb0c8" }, { s: [1.2, 0.8, 0.3], p: [2.2, 4.3, 3.1], f: "#ffb0c8" },
      { s: [12, 4, 12], p: [0, 10, 0], f: "#e03a3a" },
      { s: [2.4, 0.4, 2.4], p: [-3, 12.1, -2], f: "#ffffff" }, { s: [2, 0.4, 2], p: [3, 12.1, 2], f: "#ffffff" },
      { s: [1.6, 0.4, 1.6], p: [0, 12.1, 0], f: "#ffffff" },
      { s: [0.4, 2, 2], p: [6.1, 10, 1], f: "#ffffff" }, { s: [0.4, 2, 2], p: [-6.1, 10, -1], f: "#ffffff" },
      { s: [2, 2, 0.4], p: [2, 10, 6.1], f: "#ffffff" },
    ] },
  ] },

  // ---------- Ostemånen ----------
  { id: "rumvaesen", navn: "Rumvæsen", lyd: "bipbop", fart: 1.5, evne: "hopper", æg: ["#7ee08a", "#b98cff"], dele: [
    { s: [6, 8, 4], p: [0, 8, 0], f: "#7ee08a" },
    { s: [2, 4, 2], p: [-1.5, 2, 0], f: "#5fc06f", rolle: "ben", fase: 0 },
    { s: [2, 4, 2], p: [1.5, 2, 0], f: "#5fc06f", rolle: "ben", fase: Math.PI },
    { s: [2, 6, 2], p: [-4, 8, 0], f: "#5fc06f", rolle: "vinge" },
    { s: [2, 6, 2], p: [4, 8, 0], f: "#5fc06f", rolle: "vinge" },
    { s: [10, 8, 8], p: [0, 16, 0], f: "#7ee08a", rolle: "hoved", børn: [
      { s: [2.5, 2.5, 0.4], p: [-3, 17, 4.1], f: "#1a1a2a" }, { s: [2.5, 2.5, 0.4], p: [3, 17, 4.1], f: "#1a1a2a" },
      { s: [2.5, 2.5, 0.4], p: [0, 19.2, 4.1], f: "#1a1a2a" },
      { s: [0.8, 0.8, 0.5], p: [-3.5, 17.6, 4.2], f: "#ffffff" }, { s: [0.8, 0.8, 0.5], p: [2.5, 17.6, 4.2], f: "#ffffff" },
      { s: [0.8, 0.8, 0.5], p: [-0.5, 19.8, 4.2], f: "#ffffff" },
      { s: [3, 0.6, 0.3], p: [0, 13.5, 4.1], f: "#2e6b2e" },
      { s: [0.8, 4, 0.8], p: [0, 22, 0], f: "#5fc06f" },
      { s: [2, 2, 2], p: [0, 25, 0], f: "#ffe066", lys: true },
    ] },
  ] },
  { id: "ostemus", navn: "Ostemus", lyd: "pip", fart: 2.6, æg: ["#b0b0b8", "#ff9ecb"], dele: [
    { s: [5, 4, 8], p: [0, 3, 0], f: "#b0b0b8" },
    ...fireBen([1, 1, 1], 1.8, 0.5, 2.5, "#ff9ecb"),
    { s: [0.6, 0.6, 8], p: [0, 3, -8], f: "#ff9ecb", rolle: "hale" },
    { s: [4, 4, 4], p: [0, 4, 5.5], f: "#b0b0b8", rolle: "hoved", børn: [
      { s: [3, 3, 0.6], p: [-2, 7.5, 5], f: "#ff9ecb" }, { s: [3, 3, 0.6], p: [2, 7.5, 5], f: "#ff9ecb" },
      { s: [1, 1, 1], p: [0, 4, 7.6], f: "#ff6f91" },
      ...øjne(1.1, 5, 7.6, 1.2),
      { s: [3, 0.2, 0.2], p: [-2, 3.8, 7.5], f: "#ffffff" }, { s: [3, 0.2, 0.2], p: [2, 3.8, 7.5], f: "#ffffff" },
      { s: [3, 2, 2], p: [0, 2.5, 8.6], f: "#ffcf3f" },
    ] },
  ] },
  // Fyrværkeri-verdenen: en pingvin, der vralter og basker med vingerne
  { id: "pingvin", navn: "Pingvin", lyd: "pip", fart: 0.9, æg: ["#1f2a3a", "#ffffff"], dele: [
    { s: [8, 12, 7], p: [0, 9, 0], f: "#1f2a3a" },
    { s: [6, 9, 1], p: [0, 8, 3.6], f: "#ffffff" },
    { s: [3, 1.5, 4], p: [-2, 0.75, 1], f: "#ff8c1a", rolle: "ben", fase: 0 },
    { s: [3, 1.5, 4], p: [2, 0.75, 1], f: "#ff8c1a", rolle: "ben", fase: Math.PI },
    { s: [1, 7, 4], p: [-4.5, 10, 0], f: "#1f2a3a", rolle: "vinge" },
    { s: [1, 7, 4], p: [4.5, 10, 0], f: "#1f2a3a", rolle: "vinge" },
    { s: [7, 6, 6], p: [0, 18, 0], f: "#1f2a3a", rolle: "hoved", børn: [
      { s: [5, 3, 1], p: [0, 17.5, 3.1], f: "#ffffff" },
      ...øjne(1.5, 19, 3.1, 1.6),
      { s: [2, 1.5, 2.5], p: [0, 17, 4], f: "#ff8c1a" },
    ] },
  ] },
  // Fyrværkeri-verdenen: et rensdyr med gevir og en rød mule, der lyser
  { id: "rensdyr", navn: "Rensdyr", lyd: "muh", fart: 1.3, æg: ["#8a5a2b", "#ff2a2a"], dele: [
    { s: [9, 9, 16], p: [0, 16, 0], f: "#8a5a2b" },
    { s: [9.2, 3, 8], p: [0, 13, 1], f: "#d8c3a0" },
    ...fireBen([3, 12, 3], 3, 6, 6, "#6b4220"),
    { s: [2, 3, 2], p: [0, 18, -8.5], f: "#f2e6d0", rolle: "hale" },
    { s: [4, 6, 4], p: [0, 20, 8], f: "#8a5a2b" },
    { s: [6, 7, 8], p: [0, 23, 11], f: "#8a5a2b", rolle: "hoved", børn: [
      ...øjne(2, 25, 15.1, 1.8),
      { s: [2.4, 2.4, 1.5], p: [0, 22, 15.6], f: "#ff2a2a", lys: true },
      { s: [1, 6, 1], p: [-2.5, 30, 10], f: "#d8b88a" }, { s: [1, 6, 1], p: [2.5, 30, 10], f: "#d8b88a" },
      { s: [4, 1, 1], p: [-4, 31, 10], f: "#d8b88a" }, { s: [4, 1, 1], p: [4, 31, 10], f: "#d8b88a" },
      { s: [1, 3, 1], p: [-5.5, 32.5, 10], f: "#d8b88a" }, { s: [1, 3, 1], p: [5.5, 32.5, 10], f: "#d8b88a" },
    ] },
  ] },
  // Skydebanen: en hurtig turbo-dino, der spurter efter dig og skubber dig omkuld — man skal ramme den to gange
  { id: "dino", navn: "Turbo-dino", lyd: "rawr", fart: 6, evne: "jæger", klap: "puf", liv: 2, æg: ["#5fd35f", "#ffd23f"], dele: [
    { s: [8, 9, 14], p: [0, 15, 0], f: "#5fd35f" },
    { s: [8.4, 3, 10], p: [0, 18.5, -1], f: "#3a9a3a" },
    { s: [6, 3, 10], p: [0, 11, 1], f: "#d8f5a0" },
    { s: [4, 4, 14], p: [0, 16, -13], f: "#5fd35f", rolle: "hale" },
    { s: [3, 10, 4], p: [-3, 5, 0], f: "#4cbf4c", rolle: "ben", fase: 0 },
    { s: [3, 10, 4], p: [3, 5, 0], f: "#4cbf4c", rolle: "ben", fase: Math.PI },
    { s: [1.5, 4, 1.5], p: [-3, 13, 7], f: "#4cbf4c" }, { s: [1.5, 4, 1.5], p: [3, 13, 7], f: "#4cbf4c" },
    { s: [7, 7, 10], p: [0, 22, 9], f: "#5fd35f", rolle: "hoved", børn: [
      ...øjne(2, 24, 14.1, 2.4),
      { s: [6, 1.5, 0.4], p: [0, 20, 14.1], f: "#2a4a2a" },
      { s: [1, 1, 0.5], p: [-2, 19.5, 14.2], f: "#ffffff" }, { s: [1, 1, 0.5], p: [2, 19.5, 14.2], f: "#ffffff" },
      { s: [2, 2, 3], p: [0, 26, 7], f: "#ffd23f" },
    ] },
  ] },
  // Skydebanen: en legetøjsrobot, der går efter dig og danser — rammer man den, bliver den til konfetti
  { id: "robot", navn: "Legetøjsrobot", lyd: "bipbop", fart: 1.1, evne: "zombie", klap: "puf", skala: 0.85, æg: ["#9aa8b8", "#ffd23f"], dele: [
    { s: [3, 8, 3], p: [-2.5, 4, 0], f: "#5a6a7a", rolle: "ben", fase: 0 },
    { s: [3, 8, 3], p: [2.5, 4, 0], f: "#5a6a7a", rolle: "ben", fase: Math.PI },
    { s: [10, 9, 6], p: [0, 12.5, 0], f: "#9aa8b8" },
    { s: [4, 3, 0.4], p: [0, 13.5, 3.1], f: "#ffd23f", lys: true },
    { s: [2.5, 2.5, 7], p: [-6.5, 14, 3], f: "#7a8a9a", rolle: "arm" },
    { s: [2.5, 2.5, 7], p: [6.5, 14, 3], f: "#7a8a9a", rolle: "arm" },
    { s: [8, 7, 7], p: [0, 20.5, 0], f: "#b8c4d2", rolle: "hoved", børn: [
      { s: [2, 2, 0.4], p: [-2, 21, 3.6], f: "#5ff0ff", lys: true }, { s: [2, 2, 0.4], p: [2, 21, 3.6], f: "#5ff0ff", lys: true },
      { s: [4, 1, 0.4], p: [0, 18.5, 3.6], f: "#2a2a2a" },
      { s: [1, 4, 1], p: [0, 25.5, 0], f: "#5a6a7a" }, { s: [2, 2, 2], p: [0, 28, 0], f: "#ff3b30", lys: true },
    ] },
  ] },
  // Underverdenen: en lille, hoppende lavaklump med glødende striber
  { id: "lavaklump", navn: "Lavaklump", lyd: "boing", fart: 2.2, evne: "hopper", æg: ["#3a1208", "#ff7a1a"], dele: [
    { s: [2, 1, 3], p: [-2.5, 0.5, 0.5], f: "#2a0c06", rolle: "ben", fase: 0 },
    { s: [2, 1, 3], p: [2.5, 0.5, 0.5], f: "#2a0c06", rolle: "ben", fase: Math.PI },
    { s: [10, 9, 10], p: [0, 5.5, 0], f: "#3a1208", rolle: "hoved", børn: [
      { s: [10.3, 1, 10.3], p: [0, 3.5, 0], f: "#ff7a1a", lys: true },
      { s: [10.3, 1, 10.3], p: [0, 7.5, 0], f: "#ffb020", lys: true },
      { s: [2.4, 2.4, 0.4], p: [-2.5, 6, 5.1], f: "#ffe066", lys: true }, { s: [2.4, 2.4, 0.4], p: [2.5, 6, 5.1], f: "#ffe066", lys: true },
      { s: [1.2, 1.2, 0.5], p: [-2.5, 5.7, 5.2], f: "#2a0c06" }, { s: [1.2, 1.2, 0.5], p: [2.5, 5.7, 5.2], f: "#2a0c06" },
      { s: [3, 0.8, 0.4], p: [0, 2.2, 5.1], f: "#ff7a1a", lys: true },
    ] },
  ] },
  // Underverdenen: en venlig gris med guldkrone, der elsker at gå på opdagelse
  { id: "guldgris", navn: "Guldgris", lyd: "øf", fart: 1.3, æg: ["#f0a0a8", "#f5c542"], dele: [
    { s: [10, 8, 14], p: [0, 10, 0], f: "#f0a0a8" },
    { s: [10.4, 3, 6], p: [0, 11, 0], f: "#8a5a2b" },
    ...fireBen([4, 6, 4], 3, 3, 4.5, "#d88890"),
    { s: [1, 1, 3], p: [0, 12, -8], f: "#d88890", rolle: "hale" },
    { s: [8, 8, 8], p: [0, 13, 10], f: "#f0a0a8", rolle: "hoved", børn: [
      { s: [4, 3, 1], p: [0, 11.5, 14.5], f: "#e0808a" },
      { s: [1, 1, 0.3], p: [-1, 11.5, 15.1], f: "#8a3050" }, { s: [1, 1, 0.3], p: [1, 11.5, 15.1], f: "#8a3050" },
      { s: [1, 2, 1], p: [-2.5, 10, 14.5], f: "#fff3d0" }, { s: [1, 2, 1], p: [2.5, 10, 14.5], f: "#fff3d0" },
      { s: [2, 3, 1], p: [-4.5, 16, 9], f: "#e0808a" }, { s: [2, 3, 1], p: [4.5, 16, 9], f: "#e0808a" },
      ...øjne(2, 14.5, 14.1),
      { s: [7, 1.5, 7], p: [0, 17.8, 10], f: "#f5c542" },
      { s: [1.4, 2, 1.4], p: [-2.8, 19.5, 12.8], f: "#f5c542" }, { s: [1.4, 2, 1.4], p: [2.8, 19.5, 12.8], f: "#f5c542" },
      { s: [1.4, 2, 1.4], p: [0, 19.5, 12.8], f: "#f5c542" },
      { s: [1, 1, 0.4], p: [0, 18, 13.6], f: "#e03a3a", lys: true },
    ] },
  ] },
  // Brandmandsbyen: en dalmatiner med en lille brandhjelm
  { id: "dalmatiner", navn: "Brandhund", lyd: "vov", fart: 2, æg: ["#ffffff", "#1a1a1a"], dele: [
    { s: [7, 7, 13], p: [0, 10, 0], f: "#ffffff" },
    { s: [7.3, 2, 2], p: [0, 12, -3], f: "#1a1a1a" }, { s: [7.3, 2, 2], p: [0, 9, 2], f: "#1a1a1a" }, { s: [2, 7.3, 2], p: [1, 10, -1], f: "#1a1a1a" },
    { s: [7.3, 1.5, 1.5], p: [0, 8, -5], f: "#1a1a1a" },
    ...fireBen([2.5, 6, 2.5], 2.2, 3, 4.5, "#ffffff"),
    { s: [1, 1, 5], p: [0, 12.5, -8.5], f: "#ffffff", rolle: "hale" },
    { s: [6, 6, 7], p: [0, 15, 8], f: "#ffffff", rolle: "hoved", børn: [
      { s: [4, 3, 3], p: [0, 13.5, 12.5], f: "#ffffff" },
      { s: [1.6, 1.2, 0.5], p: [0, 14.6, 14.1], f: "#1a1a1a" },
      { s: [1.5, 0.4, 1.8], p: [0, 12, 13.4], f: "#ff7eb6" },
      { s: [1.5, 4, 2], p: [-3.6, 14.5, 7], f: "#1a1a1a" }, { s: [1.5, 4, 2], p: [3.6, 14.5, 7], f: "#1a1a1a" },
      ...øjne(1.6, 16, 11.6, 1.5),
      { s: [6.4, 1.6, 7], p: [0, 18.8, 8], f: "#e03a3a" }, { s: [7.2, 0.6, 8.2], p: [0, 18, 8.4], f: "#c82a20" },
      { s: [1.6, 1.6, 0.4], p: [0, 19, 11.6], f: "#ffd23f" },
    ] },
  ] },
  // Brandmandsbyen: en orange kat med striber
  { id: "kat", navn: "Kat", lyd: "mjav", fart: 1.5, æg: ["#f5a04a", "#ffffff"], dele: [
    { s: [5, 5, 10], p: [0, 7, 0], f: "#f5a04a" },
    { s: [5.2, 1, 1.5], p: [0, 8, -2], f: "#d9782a" }, { s: [5.2, 1, 1.5], p: [0, 8, 1.5], f: "#d9782a" },
    ...fireBen([2, 5, 2], 1.6, 2.5, 3.5, "#f5a04a"),
    { s: [1.2, 8, 1.2], p: [0, 12, -5.5], f: "#f5a04a", rolle: "hale" },
    { s: [6, 5, 5], p: [0, 10, 6], f: "#f5a04a", rolle: "hoved", børn: [
      { s: [1.8, 2, 1], p: [-2, 13.5, 6], f: "#f5a04a" }, { s: [1.8, 2, 1], p: [2, 13.5, 6], f: "#f5a04a" },
      { s: [1, 1, 1.1], p: [-2, 13.3, 6.1], f: "#ffb0c8" }, { s: [1, 1, 1.1], p: [2, 13.3, 6.1], f: "#ffb0c8" },
      { s: [3, 2, 1], p: [0, 8.5, 8.8], f: "#ffffff" },
      { s: [1, 0.8, 0.4], p: [0, 9.4, 9.4], f: "#ff7eb6" },
      ...øjne(1.5, 11, 8.6, 1.5),
      { s: [3, 0.2, 0.2], p: [-2.5, 9, 8.8], f: "#ffffff" }, { s: [3, 0.2, 0.2], p: [2.5, 9, 8.8], f: "#ffffff" },
    ] },
  ] },
  // Piratøen: en farvestrålende papegøje, der letter af og til
  { id: "papegoje", navn: "Papegøje", lyd: "kra", fart: 1.4, evne: "flyver", æg: ["#e03a3a", "#3a7be0"], dele: [
    { s: [5, 7, 6], p: [0, 7, 0], f: "#e03a3a" },
    { s: [1, 3, 1], p: [-1.2, 2, 0.5], f: "#5a5a5a", rolle: "ben", fase: 0 }, { s: [1, 3, 1], p: [1.2, 2, 0.5], f: "#5a5a5a", rolle: "ben", fase: Math.PI },
    { s: [1, 6, 6], p: [-3, 7.5, -0.5], f: "#3a7be0", rolle: "vinge" }, { s: [1, 6, 6], p: [3, 7.5, -0.5], f: "#3a7be0", rolle: "vinge" },
    { s: [1.2, 2, 5], p: [-3.1, 5.5, -1], f: "#ffd23f" }, { s: [1.2, 2, 5], p: [3.1, 5.5, -1], f: "#ffd23f" },
    { s: [3, 1, 8], p: [0, 4.5, -6], f: "#3a7be0", rolle: "hale" },
    { s: [5, 5, 5], p: [0, 12.5, 1.5], f: "#e03a3a", rolle: "hoved", børn: [
      { s: [2.4, 2.6, 2.4], p: [0, 11.5, 4.8], f: "#f2e6b0" }, { s: [1.6, 1.4, 1.2], p: [0, 10.2, 5.4], f: "#2a2a2a" },
      { s: [4.2, 2, 0.4], p: [0, 13, 4.1], f: "#ffffff" },
      ...øjne(1.3, 13, 4.2, 1.2),
    ] },
  ] },
  // Piratøen: en rød krabbe med klosakse, der vinker
  { id: "krabbe", navn: "Krabbe", lyd: "knips", fart: 1.8, æg: ["#e8502a", "#ffd9c8"], dele: [
    { s: [9, 3, 6], p: [0, 3, 0], f: "#e8502a" },
    { s: [9.2, 1, 6.2], p: [0, 4.2, 0], f: "#ff7a4a" },
    ...[-1, 1].flatMap(s => [-1.5, 0.5, 2.5].map((z, i) => ({ s: [1, 3, 1], p: [s * 4.2, 1.2, z - 1], f: "#c83a1a", rolle: "ben", fase: i * 2 + (s > 0 ? Math.PI : 0) }))),
    { s: [3, 3, 3], p: [-5, 4, 4], f: "#e8502a", rolle: "vinge" }, { s: [3, 3, 3], p: [5, 4, 4], f: "#e8502a", rolle: "vinge" },
    { s: [1.2, 3, 1.2], p: [-5.5, 4, 6], f: "#c83a1a" }, { s: [1.2, 3, 1.2], p: [5.5, 4, 6], f: "#c83a1a" },
    { s: [4, 3, 1], p: [0, 6, 2.5], f: "#e8502a", rolle: "hoved", børn: [
      { s: [0.8, 3, 0.8], p: [-1.5, 7, 2.5], f: "#c83a1a" }, { s: [0.8, 3, 0.8], p: [1.5, 7, 2.5], f: "#c83a1a" },
      { s: [1.8, 1.8, 1.8], p: [-1.5, 9, 2.5], f: "#ffffff" }, { s: [1.8, 1.8, 1.8], p: [1.5, 9, 2.5], f: "#ffffff" },
      { s: [1, 1, 0.4], p: [-1.5, 9, 3.5], f: "#1a1a1a" }, { s: [1, 1, 0.4], p: [1.5, 9, 3.5], f: "#1a1a1a" },
      { s: [2, 0.6, 0.4], p: [0, 4.8, 3.1], f: "#8a1a0a" },
    ] },
  ] },
  // Havbunden: en klovnfisk med hvide striber
  { id: "klovnfisk", navn: "Klovnfisk", lyd: "blub", fart: 1.8, evne: "svømmer", æg: ["#ff8c1a", "#ffffff"], dele: [
    { s: [3, 5, 9], p: [0, 4, 0], f: "#ff8c1a" },
    { s: [3.2, 5.2, 1.2], p: [0, 4, 1.5], f: "#ffffff" }, { s: [3.2, 4.6, 1.2], p: [0, 4, -2], f: "#ffffff" },
    { s: [0.8, 4, 3], p: [0, 4, -5.5], f: "#ff8c1a", rolle: "hale" },
    { s: [2.5, 1, 2.5], p: [-2, 3.5, 1], f: "#ff8c1a", rolle: "vinge" }, { s: [2.5, 1, 2.5], p: [2, 3.5, 1], f: "#ff8c1a", rolle: "vinge" },
    { s: [1, 2, 4], p: [0, 7, 0], f: "#ff8c1a" },
    { s: [3, 4, 2], p: [0, 4, 5.5], f: "#ff8c1a", rolle: "hoved", børn: [ ...øjne(1.2, 4.8, 6.6, 1.3), { s: [1.2, 0.6, 0.4], p: [0, 3, 6.6], f: "#1a1a1a" } ] },
  ] },
  // Havbunden: en blå fisk med gul hale
  { id: "blaafisk", navn: "Blåfisk", lyd: "blub", fart: 2, evne: "svømmer", æg: ["#3a6fe0", "#ffd23f"], dele: [
    { s: [3, 6, 9], p: [0, 4.5, 0], f: "#3a6fe0" },
    { s: [3.2, 2, 5], p: [0, 6.5, -1], f: "#1a3a8a" },
    { s: [0.8, 5, 3], p: [0, 4.5, -5.5], f: "#ffd23f", rolle: "hale" },
    { s: [2.5, 1, 2.5], p: [-2, 4, 1], f: "#5a8aff", rolle: "vinge" }, { s: [2.5, 1, 2.5], p: [2, 4, 1], f: "#5a8aff", rolle: "vinge" },
    { s: [3, 5, 2], p: [0, 4.5, 5.5], f: "#3a6fe0", rolle: "hoved", børn: [ ...øjne(1.2, 5.3, 6.6, 1.3), { s: [1.2, 0.6, 0.4], p: [0, 3.2, 6.6], f: "#1a1a1a" } ] },
  ] },
  // Havbunden: en havskildpadde, der padler langsomt af sted
  { id: "skildpadde", navn: "Havskildpadde", lyd: "blub", fart: 0.9, evne: "svømmer", æg: ["#5a8a3a", "#c8b070"], dele: [
    { s: [12, 5, 14], p: [0, 6, 0], f: "#6a8a3a" },
    { s: [9, 2, 11], p: [0, 9.5, 0], f: "#8aa84a" }, { s: [4, 1, 4], p: [0, 10.8, 0], f: "#a8c05a" },
    { s: [12.4, 2, 14.4], p: [0, 4, 0], f: "#d8c88a" },
    { s: [8, 1.5, 4], p: [-9, 5, 3], f: "#8ab06a", rolle: "vinge" }, { s: [8, 1.5, 4], p: [9, 5, 3], f: "#8ab06a", rolle: "vinge" },
    { s: [3, 1.5, 3], p: [-5, 4.5, -7], f: "#8ab06a", rolle: "ben", fase: 0 }, { s: [3, 1.5, 3], p: [5, 4.5, -7], f: "#8ab06a", rolle: "ben", fase: Math.PI },
    { s: [4, 4, 5], p: [0, 6, 9.5], f: "#8ab06a", rolle: "hoved", børn: [ ...øjne(1.4, 7, 12.1, 1.3), { s: [2, 0.5, 0.4], p: [0, 5, 12.1], f: "#3a4a2a" } ] },
  ] },
  // Havbunden: en lilla blæksprutte med otte arme, der svinger
  { id: "blaeksprutte", navn: "Blæksprutte", lyd: "blub", fart: 1, evne: "svømmer", æg: ["#b45aff", "#ffd0ff"], dele: [
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const v = i / 8 * Math.PI * 2; return { s: [1.4, 6, 1.4], p: [Math.cos(v) * 3, 3, Math.sin(v) * 3], f: "#9a4ae0", rolle: "ben", fase: i * 0.8 }; }),
    { s: [9, 10, 9], p: [0, 11, 0], f: "#b45aff", rolle: "hoved", børn: [
      ...øjne(2, 10, 4.6, 2.6),
      { s: [1.4, 1.4, 0.4], p: [-3, 13, 4.6], f: "#ffd0ff" }, { s: [1, 1, 0.4], p: [3, 14, 4.6], f: "#ffd0ff" },
      { s: [2, 1, 0.4], p: [0, 7.5, 4.6], f: "#5a1a8a" },
    ] },
  ] },
  // Havbunden: en stor, venlig hval, der synger dybt
  { id: "hval", navn: "Hval", lyd: "hval", fart: 1.1, evne: "svømmer", æg: ["#3a5a8a", "#dfe8f0"], dele: [
    { s: [18, 16, 34], p: [0, 12, 0], f: "#3a5a8a" },
    { s: [18.4, 5, 30], p: [0, 5.5, 2], f: "#dfe8f0" },
    { s: [12, 10, 12], p: [0, 12, -22], f: "#3a5a8a" },
    { s: [26, 2, 8], p: [0, 13, -30], f: "#2f4a74", rolle: "hale" },
    { s: [10, 2, 6], p: [-13, 8, 6], f: "#2f4a74", rolle: "vinge" }, { s: [10, 2, 6], p: [13, 8, 6], f: "#2f4a74", rolle: "vinge" },
    { s: [16, 14, 6], p: [0, 12, 19], f: "#3a5a8a", rolle: "hoved", børn: [
      ...øjne(6, 13, 22.1, 2.2),
      { s: [12, 1, 0.4], p: [0, 8, 22.1], f: "#1a2a44" },
      { s: [3, 1, 3], p: [0, 19.5, 15], f: "#2f4a74" },
    ] },
  ] },
  // Slikland: vingummibamser, man næsten kan se igennem — de hopper rundt
  { id: "gummibjorn", navn: "Rød vingummibamse", lyd: "boing", fart: 1.8, evne: "hopper", æg: ["#ff3b5c", "#ffffff"], dele: [
    { s: [2.5, 3, 3], p: [-2, 1.5, 0], f: "#d82a48", gennemsigtig: 0.85, rolle: "ben", fase: 0 }, { s: [2.5, 3, 3], p: [2, 1.5, 0], f: "#d82a48", gennemsigtig: 0.85, rolle: "ben", fase: Math.PI },
    { s: [7, 7, 6], p: [0, 6.5, 0], f: "#ff3b5c", gennemsigtig: 0.85 },
    { s: [3, 3, 0.4], p: [-1.2, 7.5, 3.1], f: "#ff9aaa", gennemsigtig: 0.7 },
    { s: [2, 4, 2], p: [-4.2, 7, 0.5], f: "#d82a48", gennemsigtig: 0.85, rolle: "vinge" }, { s: [2, 4, 2], p: [4.2, 7, 0.5], f: "#d82a48", gennemsigtig: 0.85, rolle: "vinge" },
    { s: [6, 5.5, 5], p: [0, 12.5, 0.5], f: "#ff3b5c", gennemsigtig: 0.85, rolle: "hoved", børn: [
      { s: [2, 2, 1.5], p: [-2.5, 15.8, 0.5], f: "#ff3b5c", gennemsigtig: 0.85 }, { s: [2, 2, 1.5], p: [2.5, 15.8, 0.5], f: "#ff3b5c", gennemsigtig: 0.85 },
      { s: [2.6, 1.8, 1.2], p: [0, 11.3, 3.4], f: "#ff9aaa", gennemsigtig: 0.85 },
      { s: [1, 0.8, 0.4], p: [0, 12, 4.1], f: "#1a1a1a" },
      ...øjne(1.4, 13.6, 3.1, 1.2),
    ] },
  ] },
  { id: "gummibjorngron", navn: "Grøn vingummibamse", lyd: "boing", fart: 1.8, evne: "hopper", æg: ["#3fd35a", "#ffffff"], dele: [
    { s: [2.5, 3, 3], p: [-2, 1.5, 0], f: "#2aa848", gennemsigtig: 0.85, rolle: "ben", fase: 0 }, { s: [2.5, 3, 3], p: [2, 1.5, 0], f: "#2aa848", gennemsigtig: 0.85, rolle: "ben", fase: Math.PI },
    { s: [7, 7, 6], p: [0, 6.5, 0], f: "#3fd35a", gennemsigtig: 0.85 },
    { s: [3, 3, 0.4], p: [-1.2, 7.5, 3.1], f: "#a8ffb0", gennemsigtig: 0.7 },
    { s: [2, 4, 2], p: [-4.2, 7, 0.5], f: "#2aa848", gennemsigtig: 0.85, rolle: "vinge" }, { s: [2, 4, 2], p: [4.2, 7, 0.5], f: "#2aa848", gennemsigtig: 0.85, rolle: "vinge" },
    { s: [6, 5.5, 5], p: [0, 12.5, 0.5], f: "#3fd35a", gennemsigtig: 0.85, rolle: "hoved", børn: [
      { s: [2, 2, 1.5], p: [-2.5, 15.8, 0.5], f: "#3fd35a", gennemsigtig: 0.85 }, { s: [2, 2, 1.5], p: [2.5, 15.8, 0.5], f: "#3fd35a", gennemsigtig: 0.85 },
      { s: [2.6, 1.8, 1.2], p: [0, 11.3, 3.4], f: "#a8ffb0", gennemsigtig: 0.85 },
      { s: [1, 0.8, 0.4], p: [0, 12, 4.1], f: "#1a1a1a" },
      ...øjne(1.4, 13.6, 3.1, 1.2),
    ] },
  ] },
  // Slikland: en hvid enhjørning med regnbuemanke og et gyldent horn
  { id: "enhjorning", navn: "Enhjørning", lyd: "vrinsk", fart: 1.6, æg: ["#ffffff", "#ff7eb6"], dele: [
    { s: [9, 9, 17], p: [0, 16, 0], f: "#ffffff" },
    ...fireBen([3, 12, 3], 3, 6, 6, "#f4f0ff"),
    { s: [2, 10, 3], p: [0, 16, -9.5], f: "#ff7eb6", regnbue: true, rolle: "hale" },
    { s: [4, 8, 5], p: [0, 22, 8], f: "#ffffff" },
    { s: [6, 7, 10], p: [0, 26, 12], f: "#ffffff", rolle: "hoved", børn: [
      { s: [5, 4, 4], p: [0, 24, 17], f: "#fff0f6" },
      { s: [1, 1, 0.4], p: [-1.2, 24, 19.1], f: "#c8a0b0" }, { s: [1, 1, 0.4], p: [1.2, 24, 19.1], f: "#c8a0b0" },
      ...øjne(2.2, 27.5, 14.8, 1.8),
      { s: [1.4, 6, 1.4], p: [0, 33, 13], f: "#ffd23f", lys: true },
      { s: [1.5, 2.5, 1], p: [-2, 30.5, 10], f: "#ffffff" }, { s: [1.5, 2.5, 1], p: [2, 30.5, 10], f: "#ffffff" },
      { s: [2, 9, 3], p: [0, 25, 7.5], f: "#c86bff", regnbue: true },
    ] },
  ] },
  // Skyøerne: et får, der er så blødt som en sky
  { id: "skyfaar", navn: "Skyfår", lyd: "mæh", fart: 1.1, æg: ["#ffffff", "#8fd0ff"], dele: [
    { s: [12, 11, 15], p: [0, 14, 0], f: "#ffffff" },
    { s: [6, 6, 6], p: [-4, 19, 3], f: "#f4f8ff" }, { s: [6, 6, 6], p: [4, 19, -3], f: "#f4f8ff" }, { s: [5, 5, 5], p: [0, 20, -5], f: "#f4f8ff" },
    ...fireBen([3, 8, 3], 3, 4, 4.5, "#c8d0e0"),
    { s: [6, 6, 6], p: [0, 16, 9.5], f: "#ffd6e6", rolle: "hoved", børn: [
      { s: [7, 3, 5], p: [0, 19.5, 8.5], f: "#ffffff" },
      { s: [2, 1, 0.3], p: [0, 14.5, 12.6], f: "#c08080" },
      ...øjne(1.5, 16.8, 12.6),
    ] },
  ] },
  // Skyøerne: en venlig, grøn drage, der flyver rundt mellem øerne
  { id: "drage", navn: "Lille drage", lyd: "rawr", fart: 1.8, evne: "flyver", æg: ["#4cc05a", "#ffd23f"], dele: [
    { s: [8, 8, 14], p: [0, 11, 0], f: "#4cc05a" },
    { s: [6, 3, 12], p: [0, 7.5, 1], f: "#ffe27a" },
    ...fireBen([3, 6, 3], 3, 3, 4.5, "#3a9a48"),
    { s: [12, 1, 8], p: [-9, 15, -1], f: "#6ad0ff", rolle: "vinge" }, { s: [12, 1, 8], p: [9, 15, -1], f: "#6ad0ff", rolle: "vinge" },
    { s: [3, 3, 12], p: [0, 11, -12], f: "#4cc05a", rolle: "hale" },
    { s: [1, 3, 8], p: [0, 16, -2], f: "#ff8c1a" },
    { s: [7, 7, 8], p: [0, 16, 10], f: "#4cc05a", rolle: "hoved", børn: [
      { s: [5, 3, 4], p: [0, 14, 15], f: "#5ad06a" },
      { s: [1, 1, 0.4], p: [-1.2, 15, 17.1], f: "#1a4a2a" }, { s: [1, 1, 0.4], p: [1.2, 15, 17.1], f: "#1a4a2a" },
      ...øjne(2, 17.5, 14.1, 2),
      { s: [1.2, 3, 1.2], p: [-2, 21, 8], f: "#ffd23f" }, { s: [1.2, 3, 1.2], p: [2, 21, 8], f: "#ffd23f" },
    ] },
  ] },
  // Bondegården: en brun pony med mørk manke
  { id: "hest", navn: "Pony", lyd: "vrinsk", fart: 1.7, æg: ["#a8703a", "#3a2210"], dele: [
    { s: [9, 9, 16], p: [0, 15, 0], f: "#a8703a" },
    ...fireBen([3, 11, 3], 3, 5.5, 6, "#8a5a2b"),
    { s: [2, 10, 3], p: [0, 15, -9], f: "#3a2210", rolle: "hale" },
    { s: [4, 8, 5], p: [0, 21, 7.5], f: "#a8703a" }, { s: [1.5, 9, 4], p: [0, 22, 5.5], f: "#3a2210" },
    { s: [5, 6, 9], p: [0, 25, 11], f: "#a8703a", rolle: "hoved", børn: [
      { s: [1.5, 4, 0.4], p: [0, 25, 15.6], f: "#ffffff" },
      { s: [1, 1, 0.4], p: [-1, 23, 15.6], f: "#3a2210" }, { s: [1, 1, 0.4], p: [1, 23, 15.6], f: "#3a2210" },
      ...øjne(2, 26.5, 13, 1.6),
      { s: [1.4, 2.5, 1], p: [-1.6, 29, 8.5], f: "#8a5a2b" }, { s: [1.4, 2.5, 1], p: [1.6, 29, 8.5], f: "#8a5a2b" },
      { s: [1.6, 2, 4], p: [0, 28.5, 10], f: "#3a2210" },
    ] },
  ] },
  // Bondegården: en lille kanin med lange ører, der hopper
  { id: "kanin", navn: "Kanin", lyd: "pip", fart: 2.4, evne: "hopper", æg: ["#f0ece6", "#ff9ecb"], dele: [
    { s: [5, 5, 7], p: [0, 3.5, 0], f: "#e8e2da" },
    { s: [3, 3, 2], p: [0, 4, -4], f: "#ffffff" },
    { s: [2, 2, 3], p: [-1.5, 1, 1.5], f: "#d8d0c6", rolle: "ben", fase: 0 }, { s: [2, 2, 3], p: [1.5, 1, 1.5], f: "#d8d0c6", rolle: "ben", fase: Math.PI },
    { s: [4, 4, 4], p: [0, 6.5, 4], f: "#e8e2da", rolle: "hoved", børn: [
      { s: [1, 5, 1.5], p: [-1, 11, 3.5], f: "#e8e2da" }, { s: [1, 5, 1.5], p: [1, 11, 3.5], f: "#e8e2da" },
      { s: [0.6, 4, 0.6], p: [-1, 11, 4.4], f: "#ffb0c8" }, { s: [0.6, 4, 0.6], p: [1, 11, 4.4], f: "#ffb0c8" },
      { s: [1, 0.8, 0.4], p: [0, 6, 6.1], f: "#ff7eb6" },
      ...øjne(1.1, 7.2, 6.1, 1.1),
    ] },
  ] },
  // Dinodalen: en kæmpe, venlig langhals — den strækker halsen hen mod dig
  { id: "langhals", navn: "Langhals", lyd: "hval", fart: 0.8, æg: ["#7ab86a", "#4a8a3a"], dele: [
    { s: [18, 15, 26], p: [0, 27, 0], f: "#7ab86a" },
    { s: [18.4, 5, 20], p: [0, 22, 1], f: "#a8d890" },
    ...fireBen([5, 20, 5], 6, 10, 9, "#6aa85a"),
    { s: [5, 5, 22], p: [0, 28, -23], f: "#7ab86a", rolle: "hale" },
    { s: [6, 26, 6], p: [0, 44, 13], f: "#7ab86a", rolle: "hoved", børn: [
      { s: [7, 6, 10], p: [0, 59, 17], f: "#7ab86a" },
      ...øjne(2.4, 61, 22.1, 1.8),
      { s: [4, 0.8, 0.4], p: [0, 57.5, 22.1], f: "#3a5a2a" },
      { s: [1.5, 1, 0.4], p: [-2.5, 58.5, 22.1], f: "#ffb0c8" }, { s: [1.5, 1, 0.4], p: [2.5, 58.5, 22.1], f: "#ffb0c8" },
    ] },
  ] },
  // Dinodalen: en triceratops med tre horn og en stor krave
  { id: "triceratops", navn: "Triceratops", lyd: "rawr", fart: 1.2, æg: ["#c8884a", "#f4ecd0"], dele: [
    { s: [14, 12, 20], p: [0, 14, 0], f: "#c8884a" },
    { s: [14.4, 3, 16], p: [0, 10, 1], f: "#e8b070" },
    ...fireBen([4, 9, 4], 4.5, 4.5, 6.5, "#a86a38"),
    { s: [4, 4, 10], p: [0, 13, -14], f: "#c8884a", rolle: "hale" },
    { s: [10, 9, 10], p: [0, 15, 13], f: "#c8884a", rolle: "hoved", børn: [
      { s: [16, 12, 2], p: [0, 19, 9], f: "#e87a3a" }, { s: [14, 2, 2.2], p: [0, 24.5, 9], f: "#f4ecd0" },
      { s: [1.5, 1.5, 8], p: [-3, 20, 20], f: "#f4ecd0" }, { s: [1.5, 1.5, 8], p: [3, 20, 20], f: "#f4ecd0" },
      { s: [1.5, 3, 1.5], p: [0, 16, 18.5], f: "#f4ecd0" },
      ...øjne(3, 17, 18.1, 2),
      { s: [6, 1, 0.4], p: [0, 12, 18.1], f: "#6a3a1a" },
    ] },
  ] },
  // Dinodalen: en lille dino-unge med store øjne — den kommer ud af ægget
  { id: "dinounge", navn: "Dino-unge", lyd: "pip", fart: 2.2, æg: ["#f4ecd0", "#5aa84a"], dele: [
    { s: [5, 5, 7], p: [0, 5.5, 0], f: "#6ad05a" },
    { s: [4, 2, 5], p: [0, 3.5, 0.5], f: "#d8f5a0" },
    { s: [2, 3, 2], p: [-1.6, 1.5, 0], f: "#4cb748", rolle: "ben", fase: 0 }, { s: [2, 3, 2], p: [1.6, 1.5, 0], f: "#4cb748", rolle: "ben", fase: Math.PI },
    { s: [2, 2, 6], p: [0, 5, -6], f: "#6ad05a", rolle: "hale" },
    { s: [6, 6, 6], p: [0, 10, 3.5], f: "#6ad05a", rolle: "hoved", børn: [
      ...øjne(1.6, 11, 6.6, 2.2),
      { s: [3, 0.6, 0.4], p: [0, 8.2, 6.6], f: "#2a5a2a" },
      { s: [4, 1.5, 2], p: [0, 13.5, 3], f: "#f4ecd0" },
    ] },
  ] },
  // Dinodalen: en flyveøgle, der svæver rundt over junglen
  { id: "flyveogle", navn: "Flyveøgle", lyd: "kra", fart: 2, evne: "flyver", æg: ["#b86a4a", "#ffd23f"], dele: [
    { s: [4, 4, 10], p: [0, 8, 0], f: "#b86a4a" },
    { s: [16, 1, 8], p: [-10, 10, 0], f: "#d88a5a", rolle: "vinge" }, { s: [16, 1, 8], p: [10, 10, 0], f: "#d88a5a", rolle: "vinge" },
    { s: [1, 3, 1], p: [-1.2, 4.5, -1], f: "#8a4a2a", rolle: "ben", fase: 0 }, { s: [1, 3, 1], p: [1.2, 4.5, -1], f: "#8a4a2a", rolle: "ben", fase: Math.PI },
    { s: [1.5, 1.5, 5], p: [0, 8, -7], f: "#b86a4a", rolle: "hale" },
    { s: [4, 4, 5], p: [0, 10, 7], f: "#b86a4a", rolle: "hoved", børn: [
      { s: [2, 1.6, 6], p: [0, 9.5, 12], f: "#ffd23f" }, { s: [1, 3, 5], p: [0, 13, 5], f: "#e03a3a" },
      ...øjne(1.3, 11, 9.6, 1.2),
    ] },
  ] },
  // NUKE-banen: en lysende grøn zombie — den følger efter dig og danser, og tryk gør den til konfetti
  { id: "atomzombie", navn: "Atomzombie", lyd: "uuuh", fart: 1, evne: "zombie", klap: "puf", glød: true, skala: 0.85, æg: ["#7aff3a", "#1a3a1a"], dele: [
    { s: [8, 12, 4], p: [0, 18, 0], f: "#2a5a2a" },
    { s: [8.2, 3, 4.2], p: [0, 15, 0], f: "#7aff3a", lys: true },
    { s: [4, 12, 4], p: [-2, 6, 0], f: "#3a4a3a", rolle: "ben", fase: 0 },
    { s: [4, 12, 4], p: [2, 6, 0], f: "#3a4a3a", rolle: "ben", fase: Math.PI },
    { s: [4, 4, 12], p: [-6, 22, 4], f: "#8aff4a", lys: true, rolle: "arm" },
    { s: [4, 4, 12], p: [6, 22, 4], f: "#8aff4a", lys: true, rolle: "arm" },
    { s: [8, 8, 8], p: [0, 28, 0], f: "#8aff4a", lys: true, rolle: "hoved", børn: [
      { s: [3, 3, 0.4], p: [-2, 29, 4.1], f: "#ffff5a", lys: true }, { s: [1.5, 1.5, 0.5], p: [-2, 28.5, 4.2], f: "#1a3a1a" },
      { s: [3, 3, 0.4], p: [2, 29, 4.1], f: "#ffff5a", lys: true }, { s: [1.5, 1.5, 0.5], p: [2, 28.5, 4.2], f: "#1a3a1a" },
      { s: [4, 1, 0.4], p: [0, 25.5, 4.1], f: "#1a3a1a" },
      { s: [2, 3, 2], p: [-2, 33.5, 0], f: "#5aff2a", lys: true }, { s: [2, 2, 2], p: [2, 33, 1], f: "#5aff2a", lys: true },
    ] },
  ] },
  // NUKE-banen: en stor, lysende frø med tre øjne
  { id: "atomfro", navn: "Atomfrø", lyd: "kvæk", fart: 2.4, evne: "hopper", glød: true, skala: 1.4, æg: ["#6aff3a", "#ffff5a"], dele: [
    { s: [8, 6, 8], p: [0, 4, 0], f: "#6aff3a", lys: true },
    { s: [6, 0.6, 0.3], p: [0, 3, 4.1], f: "#1a5a1a" },
    { s: [3, 2, 4], p: [-4, 1, -2], f: "#4ae02a", rolle: "ben", fase: 0 }, { s: [3, 2, 4], p: [4, 1, -2], f: "#4ae02a", rolle: "ben", fase: 0 },
    { s: [2, 2, 2], p: [-3, 1, 3], f: "#4ae02a", rolle: "ben", fase: Math.PI }, { s: [2, 2, 2], p: [3, 1, 3], f: "#4ae02a", rolle: "ben", fase: Math.PI },
    { s: [8, 3, 3], p: [0, 8, 2.5], f: "#6aff3a", lys: true, rolle: "hoved", børn: [
      { s: [3, 3, 3], p: [-3, 9.5, 2.5], f: "#6aff3a", lys: true }, { s: [3, 3, 3], p: [3, 9.5, 2.5], f: "#6aff3a", lys: true }, { s: [3, 3, 3], p: [0, 10.5, 2.5], f: "#6aff3a", lys: true },
      { s: [2, 2, 0.4], p: [-3, 9.8, 4.1], f: "#ffffff" }, { s: [1, 1, 0.5], p: [-3, 9.8, 4.2], f: "#1a1a1a" },
      { s: [2, 2, 0.4], p: [3, 9.8, 4.1], f: "#ffffff" }, { s: [1, 1, 0.5], p: [3, 9.8, 4.2], f: "#1a1a1a" },
      { s: [2, 2, 0.4], p: [0, 10.8, 4.1], f: "#ffffff" }, { s: [1, 1, 0.5], p: [0, 10.8, 4.2], f: "#1a1a1a" },
    ] },
  ] },
  // NUKE-banen: en kæmpestor zombie med et fjollet grin — tryk på den tre gange, så bliver den til konfetti
  { id: "kaempezombie", navn: "Kæmpezombie", lyd: "uuuh", fart: 0.8, evne: "zombie", klap: "puf", slag: 3, glød: true, skala: 1.4, æg: ["#5aff2a", "#4a2a6a"], dele: [
    { s: [10, 12, 5], p: [0, 18, 0], f: "#4a2a6a" },
    { s: [10.2, 2, 5.2], p: [0, 13, 0], f: "#2a1a3a" },
    { s: [3, 3, 0.4], p: [2.5, 20, 2.6], f: "#7aff3a", lys: true },
    { s: [4.5, 12, 4.5], p: [-2.5, 6, 0], f: "#2a2a4a", rolle: "ben", fase: 0 },
    { s: [4.5, 12, 4.5], p: [2.5, 6, 0], f: "#2a2a4a", rolle: "ben", fase: Math.PI },
    { s: [4, 4, 13], p: [-7, 22, 4.5], f: "#7aff3a", lys: true, rolle: "arm" },
    { s: [4, 4, 13], p: [7, 22, 4.5], f: "#7aff3a", lys: true, rolle: "arm" },
    { s: [10, 9, 9], p: [0, 28.5, 0], f: "#7aff3a", lys: true, rolle: "hoved", børn: [
      { s: [3.5, 3.5, 0.4], p: [-2.5, 30, 4.6], f: "#ffff5a", lys: true }, { s: [1.6, 1.6, 0.5], p: [-2, 29.4, 4.7], f: "#1a3a1a" },
      { s: [2.5, 2.5, 0.4], p: [2.8, 30.4, 4.6], f: "#ffff5a", lys: true }, { s: [1.2, 1.2, 0.5], p: [2.4, 30, 4.7], f: "#1a3a1a" },
      { s: [6, 1.2, 0.4], p: [0, 26, 4.6], f: "#1a3a1a" }, { s: [1.2, 1.2, 0.4], p: [-3.4, 26.8, 4.6], f: "#1a3a1a" }, { s: [1.2, 1.2, 0.4], p: [3.4, 26.8, 4.6], f: "#1a3a1a" },
      { s: [2, 2.5, 0.6], p: [1, 24.6, 4.6], f: "#ff6fa0" },
      { s: [2, 3, 2], p: [-3, 34.5, 0], f: "#5aff2a", lys: true }, { s: [2, 4, 2], p: [0, 35, 1], f: "#5aff2a", lys: true }, { s: [2, 2.5, 2], p: [3, 34.2, -1], f: "#5aff2a", lys: true },
    ] },
  ] },
  // NUKE-banen: en venlig ko med to hoveder og lysende pletter — begge hoveder kigger på dig
  { id: "tohovedko", navn: "Tohovedet ko", lyd: "muh", fart: 1.1, æg: ["#d8c8a0", "#7aff3a"], dele: [
    { s: [14, 10, 18], p: [0, 17, 0], f: "#d8c8a0" },
    { s: [14.4, 3, 4], p: [0, 19, 2], f: "#7aff3a", lys: true },
    { s: [5, 10.4, 4], p: [-3, 17, -5], f: "#7aff3a", lys: true },
    ...fireBen([4, 12, 4], 5, 6, 6.5, "#b8a880"),
    { s: [1, 8, 1], p: [0, 17, -9.5], f: "#b8a880", rolle: "hale" },
    ...[-1, 1].map(s => ({ s: [7, 7, 6], p: [s * 4.2, 22, 11.5], f: "#d8c8a0", rolle: "hoved", børn: [
      { s: [5, 2.5, 1], p: [s * 4.2, 19.5, 14.8], f: "#f0c8b8" },
      { s: [1, 3, 1], p: [s * 4.2 - 2.6, 26.5, 11.5], f: "#fff5cc" }, { s: [1, 3, 1], p: [s * 4.2 + 2.6, 26.5, 11.5], f: "#fff5cc" },
      ...[-1.6, 1.6].flatMap(e => [
        { s: [2, 2, 0.4], p: [s * 4.2 + e, 23, 14.6], f: "#ffffff" },
        { s: [1, 1, 0.5], p: [s * 4.2 + e - Math.sign(e) * 0.5, 22.5, 14.7], f: "#1a1a1a" },
      ]),
    ] })),
  ] },
  // Ildtornadoerne: en ørkenræv med kæmpestore ører
  { id: "orkenraev", navn: "Ørkenræv", lyd: "jip", fart: 2.2, æg: ["#e8c890", "#ffffff"], dele: [
    { s: [7, 6, 12], p: [0, 8, 0], f: "#e8c890" },
    { s: [5, 2, 9], p: [0, 5.2, 0.5], f: "#fff0d8" },
    ...fireBen([2, 5, 2], 2.2, 2.5, 4, "#d8b070"),
    { s: [4, 4, 9], p: [0, 9, -9.5], f: "#e8c890", rolle: "hale", børn: [{ s: [4.2, 4.2, 3], p: [0, 9, -13], f: "#fff0d8" }] },
    { s: [7, 6, 6], p: [0, 12, 8], f: "#e8c890", rolle: "hoved", børn: [
      { s: [3, 2.5, 3], p: [0, 10.5, 12], f: "#fff0d8" }, { s: [1.4, 1.2, 0.6], p: [0, 11.4, 13.6], f: "#1a1a1a" },
      { s: [3, 7, 1], p: [-3, 18, 7.5], f: "#e8c890" }, { s: [1.6, 5, 1.2], p: [-3, 17.5, 7.8], f: "#ffb0a0" },
      { s: [3, 7, 1], p: [3, 18, 7.5], f: "#e8c890" }, { s: [1.6, 5, 1.2], p: [3, 17.5, 7.8], f: "#ffb0a0" },
      ...øjne(1.8, 13, 11.1, 1.6),
    ] },
  ] },
  // Ildtornadoerne: en lille præriehund, der hopper rundt
  { id: "praeriehund", navn: "Præriehund", lyd: "pip", fart: 2, evne: "hopper", skala: 0.9, æg: ["#b0885a", "#f0d8b0"], dele: [
    { s: [6, 8, 6], p: [0, 6, 0], f: "#b0885a" },
    { s: [4, 5, 0.5], p: [0, 5.5, 3.1], f: "#f0d8b0" },
    { s: [2, 2, 3], p: [-2, 1, 2], f: "#8a6a40", rolle: "ben", fase: 0 }, { s: [2, 2, 3], p: [2, 1, 2], f: "#8a6a40", rolle: "ben", fase: Math.PI },
    { s: [1.5, 2.5, 1.5], p: [-2.5, 8, 3.2], f: "#8a6a40" }, { s: [1.5, 2.5, 1.5], p: [2.5, 8, 3.2], f: "#8a6a40" },
    { s: [2, 2, 4], p: [0, 3, -4.5], f: "#8a6a40", rolle: "hale" },
    { s: [5, 5, 5], p: [0, 12.5, 0.5], f: "#b0885a", rolle: "hoved", børn: [
      { s: [3, 2, 1], p: [0, 11, 3.5], f: "#f0d8b0" }, { s: [1, 0.8, 0.4], p: [0, 11.8, 4.1], f: "#1a1a1a" },
      { s: [1.4, 1.4, 1], p: [-2.2, 15.4, 0.5], f: "#8a6a40" }, { s: [1.4, 1.4, 1], p: [2.2, 15.4, 0.5], f: "#8a6a40" },
      ...øjne(1.3, 13.5, 3.1, 1.3),
    ] },
  ] },
  // Ildtornadoerne: en rullebusk, der triller hen over prærien med vinden
  { id: "rullebusk", navn: "Rullebusk", lyd: "rasl", fart: 2.6, evne: "ruller", æg: ["#b08a50", "#6a4a2a"], dele: [
    { s: [3, 3, 3], p: [0, 7, 0], f: "#8a6a3a", rolle: "rul", børn: [
      { s: [12, 1, 1], p: [0, 7, 0], f: "#9a7a44" }, { s: [1, 12, 1], p: [0, 7, 0], f: "#9a7a44" }, { s: [1, 1, 12], p: [0, 7, 0], f: "#9a7a44" },
      ...Array.from({ length: 26 }, (_, i) => {                  // små kviste jævnt fordelt på en kugle
        const h = 1 - 2 * (i + 0.5) / 26, rr = Math.sqrt(1 - h * h), v = i * 2.4;
        return { s: [2.2, 2.2, 2.2], p: [Math.cos(v) * rr * 6, 7 + h * 6, Math.sin(v) * rr * 6], f: i % 3 ? "#b08a50" : "#7a5a30" };
      }),
    ] },
  ] },
  // Ildtornadoerne: en føniks — en lysende ildfugl, der flyver rundt og drysser gnister
  { id: "foniks", navn: "Føniks", lyd: "fønix", fart: 1.6, evne: "flyver", glød: "ild", skala: 1.2, æg: ["#ff4d2e", "#ffd23f"], dele: [
    { s: [6, 6, 9], p: [0, 8, 0], f: "#ff5a1f", lys: true },
    { s: [4, 3, 6], p: [0, 6, 1], f: "#ffd23f", lys: true },
    { s: [1.5, 4, 1.5], p: [-1.5, 2.5, 0], f: "#d88a1a", rolle: "ben", fase: 0 }, { s: [1.5, 4, 1.5], p: [1.5, 2.5, 0], f: "#d88a1a", rolle: "ben", fase: Math.PI },
    { s: [9, 1, 6], p: [-7, 9, 0], f: "#ff8c1a", lys: true, rolle: "vinge", børn: [{ s: [5, 1.2, 3], p: [-10, 9, -1.5], f: "#ffd23f", lys: true }] },
    { s: [9, 1, 6], p: [7, 9, 0], f: "#ff8c1a", lys: true, rolle: "vinge", børn: [{ s: [5, 1.2, 3], p: [10, 9, -1.5], f: "#ffd23f", lys: true }] },
    { s: [2, 1.5, 10], p: [-1.5, 8, -9], f: "#ff3b1a", lys: true, rolle: "hale", børn: [{ s: [2, 1.5, 6], p: [-2, 8.5, -16], f: "#ffd23f", lys: true }] },
    { s: [2, 1.5, 12], p: [1.5, 8.5, -10], f: "#ff8c1a", lys: true, rolle: "hale", børn: [{ s: [2, 1.5, 5], p: [2, 9, -18], f: "#fff3a0", lys: true }] },
    { s: [5, 5, 5], p: [0, 13, 5], f: "#ff5a1f", lys: true, rolle: "hoved", børn: [
      { s: [2, 1.5, 3], p: [0, 12.5, 8.5], f: "#ffd23f", lys: true },
      { s: [1, 3, 1], p: [0, 16.5, 4.5], f: "#ffd23f", lys: true }, { s: [1, 2, 1], p: [-1.2, 16, 4], f: "#ff8c1a", lys: true }, { s: [1, 2, 1], p: [1.2, 16, 4], f: "#ff8c1a", lys: true },
      ...øjne(1.3, 14, 7.6, 1.4),
    ] },
  ] },
  // Den uendelige verden: et rødt egern med en stor, busket hale — det hopper rundt i efterårsskoven
  { id: "egern", navn: "Egern", lyd: "pip", fart: 2.6, evne: "hopper", skala: 0.8, æg: ["#c8642a", "#f0d0a0"], dele: [
    { s: [4, 5, 6], p: [0, 4.5, 0], f: "#c8642a" },
    { s: [3, 3.5, 1], p: [0, 4.5, 3.1], f: "#f0d0a0" },
    { s: [1.5, 2, 2], p: [-1.4, 1, 1.8], f: "#a84a1a", rolle: "ben", fase: 0 }, { s: [1.5, 2, 2], p: [1.4, 1, 1.8], f: "#a84a1a", rolle: "ben", fase: Math.PI },
    { s: [1.5, 2, 2.5], p: [-1.4, 1, -1.8], f: "#a84a1a", rolle: "ben", fase: Math.PI }, { s: [1.5, 2, 2.5], p: [1.4, 1, -1.8], f: "#a84a1a", rolle: "ben", fase: 0 },
    { s: [3.5, 4, 3], p: [0, 6, -4.5], f: "#d8743a", rolle: "hale", børn: [
      { s: [4, 6, 3], p: [0, 10, -5.5], f: "#d8743a" }, { s: [3.5, 3, 3], p: [0, 13.5, -4.5], f: "#e8843a" },
    ] },
    { s: [4, 4, 4], p: [0, 8.5, 3], f: "#c8642a", rolle: "hoved", børn: [
      { s: [1.2, 2, 1], p: [-1.3, 11.4, 2.5], f: "#c8642a" }, { s: [1.2, 2, 1], p: [1.3, 11.4, 2.5], f: "#c8642a" },
      { s: [0.6, 1, 0.6], p: [-1.3, 12.8, 2.5], f: "#7a3a10" }, { s: [0.6, 1, 0.6], p: [1.3, 12.8, 2.5], f: "#7a3a10" },
      { s: [2, 1.5, 1], p: [0, 7.6, 5.2], f: "#f0d0a0" }, { s: [0.8, 0.6, 0.4], p: [0, 8.2, 5.8], f: "#2a1a10" },
      ...øjne(1.1, 9.3, 5.1, 1.2),
    ] },
  ] },
  // Den uendelige verden: et lille pindsvin med pigge på ryggen — det tripper langsomt rundt i efterårsskoven
  { id: "pindsvin", navn: "Pindsvin", lyd: "pip", fart: 0.9, skala: 0.85, æg: ["#6a4a2a", "#d8b890"], dele: [
    { s: [6, 4, 8], p: [0, 3.5, 0], f: "#d8b890" },
    { s: [7, 3, 8.5], p: [0, 6, -0.5], f: "#5a3a1a" },
    ...[-1, 0, 1].flatMap(i => [-1, 0, 1, 2].map(j => ({ s: [1.3, 1.8, 1.3], p: [i * 2.3, 8, j * 2.2 - 2], f: (i + j) & 1 ? "#3a2410" : "#7a5a3a" }))),
    ...fireBen([1.5, 2, 1.5], 2, 1, 2.6, "#4a3020"),
    { s: [3.5, 3, 3], p: [0, 4, 4.5], f: "#d8b890", rolle: "hoved", børn: [
      { s: [1.6, 1.4, 2], p: [0, 3.4, 6.8], f: "#d8b890" }, { s: [1, 1, 0.6], p: [0, 3.6, 7.9], f: "#1a1a1a" },
      ...øjne(0.9, 4.8, 6.1, 1),
    ] },
  ] },
  // Den uendelige verden: en gul kylling, der går rundt i forårslandet
  { id: "kylling", navn: "Kylling", lyd: "pip", fart: 1.4, skala: 0.7, æg: ["#ffe45a", "#f5a623"], dele: [
    { s: [5, 5, 5], p: [0, 4.5, 0], f: "#ffe45a" },
    { s: [0.8, 2.5, 0.8], p: [-1, 1.2, 0], f: "#f5a623", rolle: "ben", fase: 0 }, { s: [0.8, 2.5, 0.8], p: [1, 1.2, 0], f: "#f5a623", rolle: "ben", fase: Math.PI },
    { s: [0.8, 2.5, 3.5], p: [-2.8, 5, 0], f: "#ffd83a", rolle: "vinge" }, { s: [0.8, 2.5, 3.5], p: [2.8, 5, 0], f: "#ffd83a", rolle: "vinge" },
    { s: [4, 4, 4], p: [0, 8.5, 1.5], f: "#ffe45a", rolle: "hoved", børn: [
      { s: [1.6, 1, 1.4], p: [0, 8.2, 4.1], f: "#f5a623" },
      { s: [1, 1.5, 1], p: [0, 11, 1.5], f: "#ffd83a" },
      ...øjne(1, 9.2, 3.6, 1.1),
    ] },
  ] },
];
// Enhjørningeland: en enhjørning i de farver, man vælger (krop, ben, manke, horn) — og evt. vinger
function enhjørning({ krop, ben, manke, horn, mule = "#fff0f6", hale = manke, regnbue = false, vinger = null, mærke = null }) {
  return [
    { s: [9, 9, 17], p: [0, 16, 0], f: krop },
    ...fireBen([3, 12, 3], 3, 6, 6, ben),
    { s: [3, 12, 4], p: [0, 15, -10], f: hale, regnbue, rolle: "hale" },
    { s: [4, 8, 5], p: [0, 22, 8], f: krop },
    ...(mærke ? [-1, 1].map(s => ({ s: [0.4, 2.4, 2.4], p: [s * 4.6, 17, -3], f: mærke })) : []),
    ...(vinger ? [-1, 1].map(s => ({ s: [10, 1.2, 9], p: [s * 9.5, 20.5, 1], f: vinger, rolle: "vinge",
      børn: [{ s: [6, 1, 6], p: [s * 16, 21, -0.5], f: vinger }, { s: [3, 0.8, 4], p: [s * 19, 21.3, -1.5], f: "#ffffff" }] })) : []),
    { s: [6, 7, 10], p: [0, 26, 12], f: krop, rolle: "hoved", børn: [
      { s: [5, 4, 4], p: [0, 24, 17], f: mule },
      { s: [1, 1, 0.4], p: [-1.2, 24, 19.1], f: "#c8a0b0" }, { s: [1, 1, 0.4], p: [1.2, 24, 19.1], f: "#c8a0b0" },
      ...øjne(2.2, 27.5, 14.8, 1.8),
      { s: [1.4, 7, 1.4], p: [0, 33.5, 13], f: horn, lys: true, regnbue },
      { s: [1.5, 2.5, 1], p: [-2, 30.5, 10], f: krop }, { s: [1.5, 2.5, 1], p: [2, 30.5, 10], f: krop },
      { s: [2.4, 10, 4], p: [0, 25, 7.5], f: manke, regnbue },
      { s: [2.6, 3, 3], p: [0, 30, 11], f: manke, regnbue },
    ] },
  ];
}
DYR.push(
  // en hvid enhjørning med manke og hale i alle regnbuens farver
  { id: "regnbueenhjorning", navn: "Regnbue-enhjørning", lyd: "vrinsk", fart: 1.7, æg: ["#ffffff", "#ffd23f"],
    dele: enhjørning({ krop: "#ffffff", ben: "#fff4fb", manke: "#ff5fa8", horn: "#ffd23f", regnbue: true }) },
  // en lyserød enhjørning med lyseblå manke og et lille hjerte på siden
  { id: "rosaenhjorning", navn: "Lyserød enhjørning", lyd: "vrinsk", fart: 1.6, æg: ["#ffb3d9", "#7ec8ff"],
    dele: enhjørning({ krop: "#ffc2e2", ben: "#ffb0d8", manke: "#7ec8ff", horn: "#fff3a0", mule: "#ffd8ec", mærke: "#ff3b7a" }) },
  // en lilla enhjørning med store hvide vinger — den kan flyve (også når man rider på den: hold ⬆)
  { id: "pegasus", navn: "Flyvende enhjørning", lyd: "vrinsk", fart: 1.7, evne: "flyver", æg: ["#e8dcff", "#ffffff"],
    dele: enhjørning({ krop: "#e8dcff", ben: "#dccfff", manke: "#b48aff", horn: "#ffd23f", hale: "#ffffff", mule: "#f4eeff", vinger: "#ffffff" }) },
  // et lille enhjørningeføl — tryk på det, så følger det efter dig hjem til stalden (enhjoerninger.js)
  { id: "enhjorningfol", navn: "Enhjørningeføl", lyd: "vrinsk", fart: 1.9, skala: 0.55, æg: ["#fff8fc", "#c9a0ff"],
    dele: enhjørning({ krop: "#fff8fc", ben: "#fff0f8", manke: "#c9a0ff", horn: "#ffd23f", mule: "#fff0f6" }) },
);
// ---------- Natmonstrene i Den uendelige verden (spil.js sender dem ud om natten, efter årstiden) ----------
// De er fjollede og søde, ikke farlige: de følger efter en, danser eller hopper — og bliver til konfetti, når man trykker.
DYR.push(
  // et skelet med butterfly og blå lys i øjnene — det danser, når det når hen til en
  { id: "skelet", navn: "Dansende skelet", lyd: "klapre", fart: 1.1, evne: "zombie", klap: "puf", skala: 0.8, hud: "hud", æg: ["#f2eee0", "#2a2233"], dele: [
    { s: [8, 2, 3], p: [0, 12.5, 0], f: "#ece6d2" },
    { s: [2, 9, 2], p: [0, 17, -0.6], f: "#ece6d2" },
    ...[0, 1, 2].map(i => ({ s: [8, 1.3, 4], p: [0, 15.6 + i * 2.3, 0], f: "#f6f2e4" })),
    { s: [1.4, 6.4, 0.6], p: [0, 18, 2.1], f: "#f6f2e4" },
    { s: [10, 1.6, 3], p: [0, 22.6, 0], f: "#f6f2e4" },
    { s: [1.6, 1.6, 0.6], p: [0, 23.7, 1.9], f: "#c0283a" }, { s: [2.2, 2.2, 0.5], p: [-1.8, 23.7, 1.8], f: "#e63946" }, { s: [2.2, 2.2, 0.5], p: [1.8, 23.7, 1.8], f: "#e63946" },
    { s: [2, 12, 2], p: [-2.5, 6, 0], f: "#ece6d2", rolle: "ben", fase: 0, børn: [{ s: [3, 1.5, 4.5], p: [-2.5, 0.75, 1], f: "#f6f2e4" }] },
    { s: [2, 12, 2], p: [2.5, 6, 0], f: "#ece6d2", rolle: "ben", fase: Math.PI, børn: [{ s: [3, 1.5, 4.5], p: [2.5, 0.75, 1], f: "#f6f2e4" }] },
    { s: [2, 2, 11], p: [-5.6, 22, 4], f: "#ece6d2", rolle: "arm", børn: [{ s: [3, 3, 2], p: [-5.6, 22, 10.2], f: "#f6f2e4" }] },
    { s: [2, 2, 11], p: [5.6, 22, 4], f: "#ece6d2", rolle: "arm", børn: [{ s: [3, 3, 2], p: [5.6, 22, 10.2], f: "#f6f2e4" }] },
    { s: [8, 7, 7], p: [0, 28, 0], f: "#f6f2e4", rolle: "hoved", børn: [
      { s: [6, 2, 6], p: [0, 24, 0.5], f: "#ece6d2" },
      { s: [2.4, 2.6, 0.4], p: [-2, 28.6, 3.6], f: "#2a2233" }, { s: [2.4, 2.6, 0.4], p: [2, 28.6, 3.6], f: "#2a2233" },
      { s: [1, 1, 0.5], p: [-2.3, 28.9, 3.7], f: "#7affff", lys: true }, { s: [1, 1, 0.5], p: [1.7, 28.9, 3.7], f: "#7affff", lys: true },
      { s: [1.2, 1.4, 0.4], p: [0, 26.4, 3.6], f: "#2a2233" },
      { s: [5, 1.1, 0.4], p: [0, 24.8, 3.6], f: "#2a2233" },
      ...[-1.6, 0, 1.6].map(x => ({ s: [1, 1.1, 0.5], p: [x, 24.8, 3.7], f: "#f6f2e4" })),
    ] },
  ] },
  // en søvnig mumie med det ene øje åbent og en lyserød sløjfe i bindet
  { id: "mumie", navn: "Søvnig mumie", lyd: "mumle", fart: 0.65, evne: "zombie", klap: "puf", skala: 0.85, hud: "stof", æg: ["#e8dcc0", "#ff9ecb"], dele: [
    { s: [8, 12, 5], p: [0, 18, 0], f: "#e8dcc0", børn: [
      ...[14, 17.6, 21.2].map(y => ({ s: [8.4, 1.2, 5.4], p: [0, y, 0], f: "#cdbf9c" })),
      { s: [1, 6, 0.4], p: [2.6, 10, 2.7], f: "#e8dcc0" },
    ] },
    ...[-2, 2].map((x, i) => ({ s: [4, 12, 4], p: [x, 6, 0], f: "#e0d2b0", rolle: "ben", fase: i * Math.PI, børn: [
      { s: [4.4, 1, 4.4], p: [x, 4, 0], f: "#cdbf9c" }, { s: [4.4, 1, 4.4], p: [x, 9, 0], f: "#cdbf9c" },
    ] })),
    ...[-6, 6].map(x => ({ s: [3.5, 3.5, 11], p: [x, 21.5, 4], f: "#e8dcc0", rolle: "arm", børn: [
      { s: [3.9, 3.9, 1], p: [x, 21.5, 2.5], f: "#cdbf9c" }, { s: [3.9, 3.9, 1], p: [x, 21.5, 6.5], f: "#cdbf9c" },
      { s: [3, 3, 1.5], p: [x, 21.5, 10], f: "#bfa880" },
    ] })),
    { s: [8, 8, 8], p: [0, 28, 0], f: "#e8dcc0", rolle: "hoved", børn: [
      { s: [8.4, 1.2, 8.4], p: [0, 25.4, 0], f: "#cdbf9c" }, { s: [8.4, 1.2, 8.4], p: [0, 30.8, 0], f: "#cdbf9c" },
      { s: [7, 2.4, 0.4], p: [0, 28.4, 4.1], f: "#4a3a3a" },
      { s: [2.4, 2.4, 0.5], p: [-1.6, 28.4, 4.25], f: "#ffffff" }, { s: [1.2, 1.2, 0.55], p: [-1.3, 28.2, 4.4], f: "#1a1a1a" }, { s: [0.5, 0.5, 0.55], p: [-1.6, 28.6, 4.5], f: "#ffffff" },
      { s: [2.2, 0.6, 0.5], p: [1.8, 28.2, 4.3], f: "#1a1a1a" },
      { s: [1.3, 1.3, 0.4], p: [0.6, 26.1, 4.1], f: "#6a4a4a" },
      { s: [1.6, 1.6, 1.6], p: [2.6, 32.6, 0], f: "#ff5fa2" }, { s: [2.4, 2, 1], p: [0.8, 32.6, 0], f: "#ff9ecb" }, { s: [2.4, 2, 1], p: [4.4, 32.6, 0], f: "#ff9ecb" },
    ] },
  ] },
  // en hoppende græskarmand med stråhænder og et ansigt, der lyser i mørket
  { id: "graeskarmand", navn: "Græskarmand", lyd: "hihi", fart: 1.6, evne: "hopper", klap: "puf", skala: 0.85, hud: "stof", æg: ["#ff8c1a", "#3a7a2a"], dele: [
    { s: [8, 10, 5], p: [0, 15, 0], f: "#4a6ad0", børn: [
      { s: [3, 3, 0.4], p: [-2, 14, 2.6], f: "#e8b04a" }, { s: [2, 2, 0.4], p: [2.2, 17, 2.6], f: "#d84a4a" },
      { s: [9, 1.6, 6], p: [0, 20.6, 0], f: "#e8c85a", m: "træ" },
      { s: [8.4, 1.2, 5.4], p: [0, 10.6, 0], f: "#6a4a2a" },
    ] },
    ...[-2, 2].map((x, i) => ({ s: [3, 10, 3], p: [x, 5, 0], f: "#7a5a3a", rolle: "ben", fase: i * Math.PI, børn: [
      { s: [3.6, 2, 3.8], p: [x, 1, 0.4], f: "#e8c85a", m: "træ" },
    ] })),
    ...[-1, 1].map(s => ({ s: [7, 2.5, 2.5], p: [s * 7.5, 18.5, 0], f: "#4a6ad0", rolle: "vinge", børn: [
      { s: [2.4, 3, 3], p: [s * 12, 18.5, 0], f: "#e8c85a", m: "træ" },
    ] })),
    { s: [10, 9, 10], p: [0, 26, 0], f: "#ff8c1a", rolle: "hoved", børn: [
      { s: [1, 9.2, 10.2], p: [-2.6, 26, 0], f: "#e8700a" }, { s: [1, 9.2, 10.2], p: [2.6, 26, 0], f: "#e8700a" },
      { s: [2, 3, 2], p: [0, 32, 0], f: "#3a7a2a" }, { s: [3, 0.6, 2], p: [1.8, 31, 0.5], f: "#4caa3a" },
      { s: [2.4, 2, 0.4], p: [-2.4, 27.6, 5.1], f: "#ffe35a", lys: true }, { s: [2.4, 2, 0.4], p: [2.4, 27.6, 5.1], f: "#ffe35a", lys: true },
      { s: [1.2, 1.2, 0.4], p: [0, 25.9, 5.1], f: "#ffe35a", lys: true },
      { s: [6, 1.2, 0.4], p: [0, 23.8, 5.1], f: "#ffe35a", lys: true },
      { s: [1.2, 1.2, 0.4], p: [-3.2, 24.6, 5.1], f: "#ffe35a", lys: true }, { s: [1.2, 1.2, 0.4], p: [3.2, 24.6, 5.1], f: "#ffe35a", lys: true },
    ] },
  ] },
  // en grøn, gennemsigtig slimklat, der hopper rundt — man kan se dens kerne og små bobler indeni
  { id: "slimklat", navn: "Slimklat", lyd: "slurp", fart: 1.8, evne: "hopper", klap: "puf", hud: "glat", æg: ["#7aff7a", "#2a8a3a"], dele: [
    { s: [6, 5, 6], p: [0, 4.5, 0], f: "#2aa83a" },
    { s: [1.6, 1.6, 1.6], p: [-3, 8.5, -2], f: "#d8ffd8" }, { s: [1.2, 1.2, 1.2], p: [3.5, 2.5, 1.5], f: "#d8ffd8" },
    { s: [12, 11, 12], p: [0, 5.5, 0], f: "#6aff6a", gennemsigtig: 0.6 },
    ...øjne(2.6, 7.6, 6.1, 3),
    { s: [3.2, 1, 0.4], p: [0, 4, 6.1], f: "#1a5a2a" }, { s: [1.4, 1, 0.5], p: [0.6, 3.4, 6.15], f: "#ff7eb6" },
  ] },
  // en lille, lilla flagermus med store ører — den flyver mest
  { id: "flagermus", navn: "Flagermus", lyd: "flagre", fart: 1.8, evne: "flyver", klap: "puf", skala: 0.75, æg: ["#5a3a6a", "#ff9ecb"], dele: [
    { s: [5, 5, 5], p: [0, 9, 0], f: "#5a3a6a", børn: [{ s: [3.4, 3.4, 0.4], p: [0, 8.6, 2.6], f: "#8a6a9a" }] },
    ...[-1, 1].map(s => ({ s: [9, 1, 6], p: [s * 7, 10, 0], f: "#3a2448", rolle: "vinge", børn: [
      { s: [5, 0.8, 4], p: [s * 13.5, 10.3, -0.5], f: "#3a2448" }, { s: [9, 1.2, 0.6], p: [s * 7, 10, -1.6], f: "#2a1838" },
    ] })),
    { s: [1, 2, 1], p: [-1.2, 5.6, 0], f: "#2a1838", rolle: "ben", fase: 0 }, { s: [1, 2, 1], p: [1.2, 5.6, 0], f: "#2a1838", rolle: "ben", fase: Math.PI },
    { s: [5, 4.5, 4.5], p: [0, 13.6, 1], f: "#5a3a6a", rolle: "hoved", børn: [
      { s: [1.6, 3, 1], p: [-1.6, 17, 1], f: "#5a3a6a" }, { s: [1.6, 3, 1], p: [1.6, 17, 1], f: "#5a3a6a" },
      { s: [0.8, 1.8, 0.4], p: [-1.6, 16.8, 1.55], f: "#ff9ecb" }, { s: [0.8, 1.8, 0.4], p: [1.6, 16.8, 1.55], f: "#ff9ecb" },
      ...øjne(1.2, 14.2, 3.3, 1.5),
      { s: [1, 0.6, 0.4], p: [0, 13, 3.3], f: "#ff9ecb" },
      { s: [0.5, 0.8, 0.4], p: [-0.6, 12.1, 3.35], f: "#ffffff" }, { s: [0.5, 0.8, 0.4], p: [0.6, 12.1, 3.35], f: "#ffffff" },
    ] },
  ] },
  // en stor, lodden snetrold med små blå horn — den følger efter en og danser (to tryk, før den siger puf)
  { id: "snetrold", navn: "Snetrold", lyd: "hoho", fart: 1.1, evne: "zombie", klap: "puf", slag: 2, skala: 1.1, hud: "uld", æg: ["#f4faff", "#7ec8ff"], dele: [
    { s: [12, 13, 9], p: [0, 15, 0], f: "#f4faff", børn: [{ s: [8, 9, 0.5], p: [0, 14, 4.7], f: "#dff0ff" }] },
    ...[-3.2, 3.2].map((x, i) => ({ s: [5, 8, 5], p: [x, 4, 0], f: "#eaf4ff", rolle: "ben", fase: i * Math.PI, børn: [
      { s: [6, 2, 7], p: [x, 1, 1], f: "#cfe6f8" },
    ] })),
    ...[-8, 8].map(x => ({ s: [4, 4, 12], p: [x, 18, 3.5], f: "#f4faff", rolle: "arm", børn: [{ s: [4.6, 4.6, 3], p: [x, 18, 10], f: "#cfe6f8" }] })),
    { s: [9, 8, 8], p: [0, 25.5, 0.5], f: "#f4faff", rolle: "hoved", børn: [
      { s: [7, 5.4, 0.5], p: [0, 25, 4.6], f: "#a8d4f4", m: "hud" },
      ...øjne(1.8, 26.2, 4.9, 2.5),
      { s: [1.6, 1.2, 0.6], p: [0, 24.6, 5], f: "#7ec8ff" },
      { s: [3.5, 0.8, 0.4], p: [0, 23.2, 4.9], f: "#3a5a8a" },
      { s: [1.5, 3, 1.5], p: [-3, 30.8, 0], f: "#9ad8ff" }, { s: [1.5, 3, 1.5], p: [3, 30.8, 0], f: "#9ad8ff" },
      { s: [3, 2, 3], p: [0, 30.2, 0], f: "#ffffff" },
    ] },
  ] },
);
// ---------- Frostlandet: isdyrene og de fjollede frostmonstre (uendelig.js: FROSTDYR og FROSTMONSTRE) ----------
DYR.push(
  // en stor, blød isbjørn — man kan ride på den
  { id: "isbjorn", navn: "Isbjørn", lyd: "brum", fart: 1.1, ride: true, æg: ["#f4f1e8", "#9fd0f5"], dele: [
    { s: [12, 11, 20], p: [0, 14, 0], f: "#f4f1e8" },
    ...fireBen([4.5, 9, 5], 3.8, 4.5, 6.5, "#ebe6d8"),
    { s: [3, 3, 2], p: [0, 16, -10.5], f: "#f4f1e8", rolle: "hale" },
    { s: [9, 8, 8], p: [0, 18, 13], f: "#f4f1e8", rolle: "hoved", børn: [
      { s: [5, 4, 4], p: [0, 16, 18.5], f: "#e8e2d2" },
      { s: [2.4, 1.6, 1], p: [0, 17.4, 20.6], f: "#1a1a1a" },
      { s: [2, 0.6, 0.5], p: [0, 15, 20.6], f: "#3a3a3a" },
      ...øjne(2.4, 20, 17.1, 1.7),
      { s: [2.4, 2.4, 1.4], p: [-3.6, 22.6, 12], f: "#f4f1e8" }, { s: [2.4, 2.4, 1.4], p: [3.6, 22.6, 12], f: "#f4f1e8" },
      { s: [1.2, 1.2, 0.5], p: [-3.6, 22.6, 12.8], f: "#3a3a3a" }, { s: [1.2, 1.2, 0.5], p: [3.6, 22.6, 12.8], f: "#3a3a3a" },
    ] },
  ] },
  // en grå sæl med pletter, knurhår og store, blanke øjne
  { id: "sael", navn: "Sæl", lyd: "ark", fart: 0.7, hud: "hud", æg: ["#9aa6b2", "#e8eef4"], dele: [
    { s: [8, 7, 15], p: [0, 3.5, 0], f: "#9aa6b2", børn: [
      { s: [6, 0.5, 11], p: [0, 0.3, 1], f: "#d6dde4" },
      { s: [2, 0.4, 2], p: [-2, 7.1, -2], f: "#7d8996" }, { s: [1.5, 0.4, 1.5], p: [2, 7.1, 1.5], f: "#7d8996" }, { s: [1.5, 0.4, 2], p: [0.5, 7.1, -5], f: "#7d8996" },
    ] },
    { s: [2, 1, 4], p: [-4.6, 1, 4], f: "#7d8996", rolle: "ben", fase: 0 },
    { s: [2, 1, 4], p: [4.6, 1, 4], f: "#7d8996", rolle: "ben", fase: Math.PI },
    { s: [7, 1.2, 3], p: [0, 1.2, -8.5], f: "#7d8996", rolle: "hale" },
    { s: [7, 7, 6], p: [0, 8, 8], f: "#9aa6b2", rolle: "hoved", børn: [
      ...øjne(1.7, 9.2, 11.1, 2.2),
      { s: [3, 2, 1.5], p: [0, 6.8, 11.5], f: "#c8d0d8" },
      { s: [1.4, 1, 0.6], p: [0, 7.6, 12.3], f: "#1a1a1a" },
      { s: [3, 0.3, 0.3], p: [-2.8, 6.8, 11.8], f: "#ffffff" }, { s: [3, 0.3, 0.3], p: [2.8, 6.8, 11.8], f: "#ffffff" },
    ] },
  ] },
  // en tyk, brun hvalros med lange, hvide stødtænder og et stort overskæg
  { id: "hvalros", navn: "Hvalros", lyd: "hmf", fart: 0.5, skala: 1.2, hud: "hud", æg: ["#a8735a", "#ffffff"], dele: [
    { s: [11, 9, 16], p: [0, 4.5, 0], f: "#a8735a" },
    { s: [2.5, 1, 5], p: [-6, 1, 4], f: "#8a5a44", rolle: "ben", fase: 0 },
    { s: [2.5, 1, 5], p: [6, 1, 4], f: "#8a5a44", rolle: "ben", fase: Math.PI },
    { s: [8, 1.2, 3], p: [0, 1.2, -9], f: "#8a5a44", rolle: "hale" },
    { s: [9, 8, 7], p: [0, 10, 8.5], f: "#a8735a", rolle: "hoved", børn: [
      ...øjne(2.4, 12, 12.1, 1.8),
      { s: [6, 3.5, 2], p: [0, 8.6, 12.6], f: "#d9b48f" },
      { s: [1.2, 4.5, 1], p: [-1.6, 5.4, 12.8], f: "#fffaf0" }, { s: [1.2, 4.5, 1], p: [1.6, 5.4, 12.8], f: "#fffaf0" },
      { s: [1.6, 1, 0.6], p: [0, 9.8, 13.7], f: "#3a2418" },
    ] },
  ] },
  // en snehvid polarræv med en stor, buskét hale
  { id: "polarraev", navn: "Polarræv", lyd: "jip", fart: 2, æg: ["#ffffff", "#c8d8e8"], dele: [
    { s: [7, 6, 12], p: [0, 8, 0], f: "#fbfbff" },
    ...fireBen([2, 5, 2], 2.2, 2.5, 4, "#eef2f8"),
    { s: [4, 4, 9], p: [0, 10, -9], f: "#ffffff", rolle: "hale", børn: [{ s: [3, 3, 2], p: [0, 10.5, -14], f: "#e8f0fa" }] },
    { s: [6, 6, 5], p: [0, 12, 7.5], f: "#fbfbff", rolle: "hoved", børn: [
      { s: [3, 2.4, 3], p: [0, 10.8, 11], f: "#f0f4fa" },
      { s: [1.2, 1, 0.6], p: [0, 11.6, 12.6], f: "#1a1a1a" },
      ...øjne(1.5, 13.2, 10.1, 1.4),
      { s: [2, 3, 1], p: [-2, 16, 7], f: "#fbfbff" }, { s: [2, 3, 1], p: [2, 16, 7], f: "#fbfbff" },
      { s: [1, 1.6, 0.4], p: [-2, 16, 7.6], f: "#ffc8d8" }, { s: [1, 1.6, 0.4], p: [2, 16, 7.6], f: "#ffc8d8" },
    ] },
  ] },
  // en hvid snehare med lange ører med sorte spidser — den hopper
  { id: "snehare", navn: "Snehare", lyd: "pip", fart: 2.4, evne: "hopper", æg: ["#ffffff", "#9fd0f5"], dele: [
    { s: [6, 6, 8], p: [0, 4.5, 0], f: "#fbfdff" },
    { s: [2, 2.5, 4], p: [-2, 1.25, 1], f: "#eef4fa", rolle: "ben", fase: 0 },
    { s: [2, 2.5, 4], p: [2, 1.25, 1], f: "#eef4fa", rolle: "ben", fase: Math.PI },
    { s: [3, 3, 2], p: [0, 6, -4.8], f: "#ffffff", rolle: "hale" },
    { s: [5, 5, 5], p: [0, 9, 4], f: "#fbfdff", rolle: "hoved", børn: [
      ...øjne(1.4, 10, 6.6, 1.4),
      { s: [1, 0.8, 0.5], p: [0, 8.6, 6.7], f: "#ff9ecb" },
      { s: [1.5, 6, 1], p: [-1.2, 14.5, 3.5], f: "#fbfdff" }, { s: [1.5, 6, 1], p: [1.2, 14.5, 3.5], f: "#fbfdff" },
      { s: [1.6, 1.5, 1.1], p: [-1.2, 17.2, 3.5], f: "#2a2a2a" }, { s: [1.6, 1.5, 1.1], p: [1.2, 17.2, 3.5], f: "#2a2a2a" },
    ] },
  ] },
  // en sneugle med gule øjne og små sorte prikker — den flyver
  { id: "snugle", navn: "Sneugle", lyd: "huhu", fart: 1.4, evne: "flyver", hud: "fjer", æg: ["#ffffff", "#ffd23f"], dele: [
    { s: [7, 8, 6], p: [0, 6, 0], f: "#fbfbff", børn: [
      { s: [1, 1, 0.4], p: [-1.5, 6, 3.1], f: "#3a3a3a" }, { s: [1, 1, 0.4], p: [1.8, 4.5, 3.1], f: "#3a3a3a" }, { s: [1, 1, 0.4], p: [-0.5, 3.6, 3.1], f: "#3a3a3a" },
    ] },
    { s: [1.5, 2, 1.5], p: [-1.5, 1, 0.5], f: "#e8e2d2", rolle: "ben", fase: 0 },
    { s: [1.5, 2, 1.5], p: [1.5, 1, 0.5], f: "#e8e2d2", rolle: "ben", fase: Math.PI },
    { s: [1, 6, 5], p: [-4, 6.5, -0.5], f: "#f0f0f6", rolle: "vinge" },
    { s: [1, 6, 5], p: [4, 6.5, -0.5], f: "#f0f0f6", rolle: "vinge" },
    { s: [7, 6, 6], p: [0, 13, 0], f: "#fbfbff", rolle: "hoved", børn: [
      { s: [2.4, 2.4, 0.4], p: [-1.6, 13.6, 3.1], f: "#ffd23f" }, { s: [2.4, 2.4, 0.4], p: [1.6, 13.6, 3.1], f: "#ffd23f" },
      { s: [1.2, 1.2, 0.5], p: [-1.6, 13.6, 3.25], f: "#1a1a1a" }, { s: [1.2, 1.2, 0.5], p: [1.6, 13.6, 3.25], f: "#1a1a1a" },
      { s: [1, 1.4, 1], p: [0, 12, 3.4], f: "#3a3a3a" },
      { s: [1.5, 1.5, 1], p: [-2.6, 16.6, 0], f: "#fbfbff" }, { s: [1.5, 1.5, 1], p: [2.6, 16.6, 0], f: "#fbfbff" },
    ] },
  ] },
  // Frostmonstrene om natten: en isgolem af blåis med lysende krystaller på ryggen (tre tryk)
  { id: "isgolem", navn: "Isgolem", lyd: "knirk", fart: 0.8, evne: "zombie", klap: "puf", slag: 3, skala: 1.15, hud: "glat", æg: ["#8fd0ff", "#ffffff"], dele: [
    { s: [12, 12, 8], p: [0, 16, 0], f: "#9fd6ff", børn: [
      { s: [4, 4, 0.5], p: [-2.5, 18, 4.2], f: "#d8f2ff" }, { s: [3, 2, 0.5], p: [3, 13.5, 4.2], f: "#7fc0f0" },
      { s: [2, 4, 2], p: [-4, 23, -2], f: "#bff4ff", lys: true }, { s: [2, 5, 2], p: [3, 23.5, -2.5], f: "#bff4ff", lys: true },
    ] },
    { s: [5, 10, 5], p: [-3.2, 5, 0], f: "#86c4f0", rolle: "ben", fase: 0 },
    { s: [5, 10, 5], p: [3.2, 5, 0], f: "#86c4f0", rolle: "ben", fase: Math.PI },
    { s: [5, 5, 13], p: [-8.5, 19, 4], f: "#9fd6ff", rolle: "arm", børn: [{ s: [6, 6, 4], p: [-8.5, 19, 11], f: "#bfe6ff" }] },
    { s: [5, 5, 13], p: [8.5, 19, 4], f: "#9fd6ff", rolle: "arm", børn: [{ s: [6, 6, 4], p: [8.5, 19, 11], f: "#bfe6ff" }] },
    { s: [8, 7, 7], p: [0, 25.5, 0.5], f: "#b4e2ff", rolle: "hoved", børn: [
      { s: [2.2, 1.6, 0.5], p: [-1.8, 26.4, 4.2], f: "#e8ffff", lys: true }, { s: [2.2, 1.6, 0.5], p: [1.8, 26.4, 4.2], f: "#e8ffff", lys: true },
      { s: [1, 1, 0.6], p: [-1.8, 26.3, 4.4], f: "#1a3a5a" }, { s: [1, 1, 0.6], p: [1.8, 26.3, 4.4], f: "#1a3a5a" },
      { s: [3.4, 0.8, 0.4], p: [0, 23.6, 4.2], f: "#3a6a9a" },
      { s: [1.5, 3, 1.5], p: [-2.5, 30, 0], f: "#dffaff", lys: true }, { s: [1.5, 4, 1.5], p: [0, 30.5, 0], f: "#dffaff", lys: true }, { s: [1.5, 3, 1.5], p: [2.5, 30, 0], f: "#dffaff", lys: true },
    ] },
  ] },
  // en gnaven snemand med sure øjenbryn, gulerodsnæse og høj hat — den hopper efter en (to tryk)
  { id: "gnavensnemand", navn: "Gnaven snemand", lyd: "grr", fart: 1.4, evne: "hopper", klap: "puf", slag: 2, hud: "uld", æg: ["#ffffff", "#ff8c1a"], dele: [
    { s: [10, 9, 10], p: [0, 4.5, 0], f: "#fbfdff", børn: [
      { s: [8, 7, 8], p: [0, 12.5, 0], f: "#f6faff" },
      { s: [1.2, 1.2, 0.5], p: [0, 13.5, 4.1], f: "#2a2a2a" }, { s: [1.2, 1.2, 0.5], p: [0, 11, 4.1], f: "#2a2a2a" },
      { s: [8.6, 1.6, 8.6], p: [0, 15.6, 0], f: "#e63946" }, { s: [2, 4, 1], p: [2.5, 13.4, 4.4], f: "#e63946" },
    ] },
    { s: [1, 1, 9], p: [-5, 13, 2], f: "#6b4a2b", rolle: "arm", børn: [{ s: [1, 3, 1], p: [-5, 14, 6.5], f: "#6b4a2b" }] },
    { s: [1, 1, 9], p: [5, 13, 2], f: "#6b4a2b", rolle: "arm", børn: [{ s: [1, 3, 1], p: [5, 14, 6.5], f: "#6b4a2b" }] },
    { s: [6.5, 6.5, 6.5], p: [0, 19.5, 0], f: "#fbfdff", rolle: "hoved", børn: [
      { s: [1.4, 1.4, 0.5], p: [-1.5, 20.4, 3.3], f: "#1a1a1a" }, { s: [1.4, 1.4, 0.5], p: [1.5, 20.4, 3.3], f: "#1a1a1a" },
      { s: [2, 0.6, 0.5], p: [-1.8, 21.8, 3.35], f: "#2a2a2a" }, { s: [1, 0.6, 0.5], p: [-0.7, 21.3, 3.35], f: "#2a2a2a" },
      { s: [2, 0.6, 0.5], p: [1.8, 21.8, 3.35], f: "#2a2a2a" }, { s: [1, 0.6, 0.5], p: [0.7, 21.3, 3.35], f: "#2a2a2a" },
      { s: [1.2, 1.2, 4], p: [0, 19.2, 5.2], f: "#ff8c1a" },
      { s: [3, 0.6, 0.5], p: [0, 17.6, 3.3], f: "#2a2a2a" }, { s: [0.6, 0.6, 0.5], p: [-1.6, 17.1, 3.3], f: "#2a2a2a" }, { s: [0.6, 0.6, 0.5], p: [1.6, 17.1, 3.3], f: "#2a2a2a" },
      { s: [7.5, 0.8, 7.5], p: [0, 23.1, 0], f: "#1a1a24" }, { s: [5, 4, 5], p: [0, 25.3, 0], f: "#1a1a24" }, { s: [5.2, 0.8, 5.2], p: [0, 23.9, 0], f: "#3a6fd8" },
    ] },
  ] },
  // et lyseblåt frostspøgelse, man næsten kan se igennem, med en krone af istapper — det svæver og fniser koldt
  { id: "frostspogelse", navn: "Frostspøgelse", lyd: "frostsus", fart: 1.1, evne: "svæver", klap: "puf", hud: "glat", æg: ["#cfeeff", "#7f9cff"], dele: [
    { s: [9, 11, 9], p: [0, 9.5, 0], f: "#dff4ff", gennemsigtig: 0.8, børn: [
      { s: [3, 3, 3], p: [-3, 3, -3], f: "#dff4ff", gennemsigtig: 0.7 }, { s: [3, 3, 3], p: [3, 3, 3], f: "#dff4ff", gennemsigtig: 0.7 },
      { s: [3, 2, 3], p: [3, 3.5, -3], f: "#dff4ff", gennemsigtig: 0.7 }, { s: [3, 2.5, 3], p: [-3, 3.2, 3], f: "#dff4ff", gennemsigtig: 0.7 },
    ] },
    { s: [3, 3, 7], p: [-5.5, 11, 2.5], f: "#dff4ff", rolle: "arm", gennemsigtig: 0.8 },
    { s: [3, 3, 7], p: [5.5, 11, 2.5], f: "#dff4ff", rolle: "arm", gennemsigtig: 0.8 },
    { s: [8, 7, 8], p: [0, 18, 0], f: "#eaf8ff", rolle: "hoved", gennemsigtig: 0.85, børn: [
      { s: [2, 2.6, 0.5], p: [-1.7, 18.6, 4.1], f: "#2a3a8a" }, { s: [2, 2.6, 0.5], p: [1.7, 18.6, 4.1], f: "#2a3a8a" },
      { s: [0.7, 0.7, 0.6], p: [-1.4, 19.3, 4.3], f: "#ffffff" }, { s: [0.7, 0.7, 0.6], p: [2, 19.3, 4.3], f: "#ffffff" },
      { s: [2, 1.6, 0.5], p: [0, 16, 4.1], f: "#2a3a8a" },
      { s: [1.2, 3, 1.2], p: [-2.6, 22.6, 0], f: "#9fe8ff", lys: true }, { s: [1.2, 4, 1.2], p: [0, 23.1, 0], f: "#c8f4ff", lys: true }, { s: [1.2, 3, 1.2], p: [2.6, 22.6, 0], f: "#9fe8ff", lys: true },
    ] },
  ] },
  // Den store yeti i hulen mod nord: pjusket, blå i ansigtet, med to små horn og et stort grin.
  // Han passer på sin nordlyskrystal og skal have ti snebolde (eller tryk), før han siger puf (frost.js)
  { id: "yeti", navn: "Den store yeti", lyd: "uaah", fart: 1.0, evne: "zombie", klap: "puf", slag: 10, skala: 2, hud: "uld", æg: ["#eef6ff", "#5a7ad8"], dele: [
    { s: [12, 13, 9], p: [0, 16, 0], f: "#eef6ff", børn: [{ s: [8, 9, 0.5], p: [0, 15, 4.7], f: "#c8dcf4" }] },
    ...[-3.4, 3.4].map((x, i) => ({ s: [5, 9, 5], p: [x, 4.5, 0], f: "#e4eefa", rolle: "ben", fase: i * Math.PI, børn: [{ s: [6, 2, 7], p: [x, 1, 1], f: "#7f9ccf" }] })),
    ...[-8.5, 8.5].map(x => ({ s: [5, 5, 14], p: [x, 18, 4], f: "#eef6ff", rolle: "arm", børn: [{ s: [5.6, 4, 3], p: [x, 18, 12], f: "#7f9ccf" }] })),
    { s: [10, 9, 9], p: [0, 26.5, 0.5], f: "#eef6ff", rolle: "hoved", børn: [
      { s: [8, 6.4, 0.5], p: [0, 26, 5.1], f: "#7f9ccf", m: "hud" },
      ...øjne(2, 27.4, 5.4, 2.4),
      { s: [10.4, 2, 9.4], p: [0, 30.6, 0.5], f: "#ffffff" },
      { s: [2.4, 1.6, 0.8], p: [0, 25.6, 5.5], f: "#3a4f8a" },
      { s: [5, 1.2, 0.5], p: [0, 23.8, 5.4], f: "#2a2a4a" }, { s: [1.2, 1.4, 0.6], p: [-1.2, 23.5, 5.5], f: "#ffffff" }, { s: [1.2, 1.4, 0.6], p: [1.2, 23.5, 5.5], f: "#ffffff" },
      { s: [1.8, 3, 1.8], p: [-4, 32.5, 0], f: "#d8c8a8" }, { s: [1.8, 3, 1.8], p: [4, 32.5, 0], f: "#d8c8a8" },
      { s: [1.8, 1.8, 1.8], p: [-4.8, 34.4, 0], f: "#d8c8a8" }, { s: [1.8, 1.8, 1.8], p: [4.8, 34.4, 0], f: "#d8c8a8" },
    ] },
  ] },
  // Isøerne: et tossetoilet af is, der hopper rundt og klaprer med låget som en mund. Tryk på det, så skyller det ud (isoerne.js)
  { id: "tossetoilet", navn: "Tossetoilet", lyd: "plask", fart: 1.6, evne: "hopper", hud: "glat", æg: ["#ffffff", "#5ab8ff"], dele: [
    { s: [6, 5, 6], p: [0, 2.5, 0.5], f: "#eef6fb", børn: [{ s: [7.4, 1, 7.4], p: [0, 0.5, 0.5], f: "#d4e6f2" }] },
    { s: [11, 4, 11], p: [0, 7, 1.5], f: "#ffffff", børn: [
      { s: [8, 0.6, 8], p: [0, 9.1, 1.8], f: "#5ab8ff", lys: true },                          // vandet i kummen
      { s: [11.6, 1, 11.6], p: [0, 8.6, 1.5], f: "#dff0fb" },
    ] },
    { s: [11, 10, 4.5], p: [0, 12, -5.5], f: "#f4f9fc", børn: [                                // cisternen bagpå
      { s: [11.6, 1.2, 5], p: [0, 17.6, -5.5], f: "#dff0fb" },
      { s: [2.4, 1, 2.4], p: [3, 18.6, -5.5], f: "#c8ccd4", m: "metal" },
      ...øjne(2.6, 13.4, -3.1, 2.6),                                                           // store, glade øjne på cisternen
      { s: [4, 1, 0.5], p: [0, 10.6, -3.1], f: "#e05a7a" }, { s: [1, 1, 0.5], p: [-2.4, 11.2, -3.1], f: "#e05a7a" }, { s: [1, 1, 0.5], p: [2.4, 11.2, -3.1], f: "#e05a7a" },
      { s: [1.6, 1, 0.5], p: [-4.2, 12, -3.1], f: "#ffb0c8" }, { s: [1.6, 1, 0.5], p: [4.2, 12, -3.1], f: "#ffb0c8" },
    ] },
    { s: [11, 1.4, 11], p: [0, 9.7, 1.5], f: "#bfe6ff", rolle: "låg", børn: [                  // låget klapper op og i
      { s: [3, 0.6, 1], p: [0, 10.6, 6.6], f: "#9fd0f0" },
    ] },
  ] },
  // Isøerne: en lille drillenisse med rød hue og et stort grin. Den lister hen til dig, kaster en snebold — og løber fnisende væk
  { id: "drillenisse", navn: "Drillenisse", lyd: "fnis", fart: 2.4, evne: "drille", skala: 0.85, hud: "stof", æg: ["#d8262a", "#7a8a9a"], dele: [
    { s: [7, 7, 5], p: [0, 10.5, 0], f: "#7a8a9a", børn: [
      { s: [7.4, 1.4, 5.4], p: [0, 7.5, 0], f: "#5a3a22", m: "stof" },
      { s: [1.6, 1.4, 0.4], p: [0, 7.5, 2.75], f: "#ffd23f", m: "metal" },
      { s: [1, 1, 0.4], p: [0, 11.5, 2.6], f: "#d8262a" }, { s: [1, 1, 0.4], p: [0, 9.5, 2.6], f: "#d8262a" },
    ] },
    ...[-1.8, 1.8].map((x, i) => ({ s: [3, 6, 3], p: [x, 3.5, 0], f: "#5a6a7a", rolle: "ben", fase: i * Math.PI, børn: [{ s: [3.4, 2, 4.6], p: [x, 1, 0.6], f: "#c8964a", m: "træ" }] })),
    { s: [2.4, 6, 2.4], p: [-4.6, 11, 0], f: "#7a8a9a", rolle: "skulder", fase: Math.PI, børn: [{ s: [2.4, 2, 2.4], p: [-4.6, 7.4, 0], f: "#f1c28d", m: "hud" }] },
    { s: [2.4, 6, 2.4], p: [4.6, 11, 0], f: "#7a8a9a", rolle: "skulder", fase: 0, børn: [{ s: [2.4, 2, 2.4], p: [4.6, 7.4, 0], f: "#f1c28d", m: "hud" }] },
    { s: [7, 6.5, 6.5], p: [0, 17.3, 0], f: "#f1c28d", rolle: "hoved", m: "hud", børn: [
      ...øjne(1.6, 18.2, 3.3, 1.6),
      { s: [1.6, 1.6, 1], p: [0, 17, 3.6], f: "#e8967a" },                                   // en rund næse
      { s: [4.4, 1, 0.5], p: [0, 15.2, 3.3], f: "#a83a3a" }, { s: [1, 1, 0.5], p: [-2.4, 15.8, 3.3], f: "#a83a3a" }, { s: [1, 1, 0.5], p: [2.4, 15.8, 3.3], f: "#a83a3a" },   // et stort grin
      { s: [1.4, 1, 0.4], p: [-2.6, 16.6, 3.3], f: "#ff9e9e" }, { s: [1.4, 1, 0.4], p: [2.6, 16.6, 3.3], f: "#ff9e9e" },
      { s: [1.4, 2.4, 1.4], p: [-3.9, 18, 0], f: "#f1c28d", m: "hud" }, { s: [1.4, 2.4, 1.4], p: [3.9, 18, 0], f: "#f1c28d", m: "hud" },   // spidse ører
      { s: [7.6, 2.4, 7.2], p: [0, 21.4, 0], f: "#d8262a", m: "uld" },                       // den røde hue: bred forneden …
      { s: [5.4, 3, 5.4], p: [0, 24, -0.6], f: "#d8262a", m: "uld" },
      { s: [3.4, 3, 3.4], p: [0, 26.4, -1.6], f: "#d8262a", m: "uld" },
      { s: [2, 2.4, 2], p: [0, 28.4, -3], f: "#d8262a", m: "uld" },
      { s: [2.6, 2.6, 2.6], p: [0, 29.4, -4.6], f: "#ffffff", m: "uld" },                    // … og en hvid kvast i spidsen
      { s: [7.8, 1, 7.4], p: [0, 20.4, 0], f: "#ffffff", m: "uld" },
    ] },
  ] },
);
// Dyr, man kan ride på: tryk på dem, så sidder man på ryggen (biler.js og spil.js)
for (const id of ["ko", "gris", "svampeko", "rensdyr", "dalmatiner", "enhjorning", "drage", "hest", "langhals", "triceratops", "tohovedko", "foniks", "regnbueenhjorning", "rosaenhjorning", "pegasus"]) {
  const d = DYR.find(x => x.id === id);
  if (d) d.ride = true;
}
// Skindet på hver art (se MØNSTER længere nede) — pels er standard
const HUDE = {
  uld: ["faar", "skyfaar"],
  fjer: ["hone", "and", "zombiehone", "papegoje", "kylling", "foniks", "pingvin"],
  skæl: ["dino", "langhals", "triceratops", "dinounge", "flyveogle", "drage", "klovnfisk", "blaafisk", "skildpadde", "krabbe"],
  hud: ["fro", "atomfro", "snegl", "hval", "blaeksprutte", "rumvaesen", "zombie", "atomzombie", "kaempezombie"],
  glat: ["gummibjorn", "gummibjorngron", "spogelse", "hoppesvamp", "lavaklump"],
  metal: ["robot"],
};
for (const [hud, ids] of Object.entries(HUDE)) for (const id of ids) { const d = DYR.find(x => x.id === id); if (d && !d.hud) d.hud = hud; }
// ---------- Skindet: en lille pixel-tekstur på hver klods (som skindet på et Minecraft-dyr) ----------
// Teksturen er grå og ganges med klodsens farve, så samme skind passer til alle farver. Mønstret vælges
// med hud: på dyret (eller m: på en enkelt klods): "pels" (standard), "uld", "fjer", "skæl", "stof", "hud",
// "træ", "metal" eller "glat". Kanterne er lidt mørkere, og siderne bliver mørkere nedad, så dyret får form.
const MØNSTER = {
  glat: () => 1,
  pels: (x, y, r) => 1 - r * 0.1 - (r > 0.9 ? 0.06 : 0),
  uld: (x, y, r) => 0.9 + 0.1 * hashet(x >> 1, y >> 1) - r * 0.04 + ((x + y * 3) % 5 === 0 ? 0.04 : 0),
  fjer: (x, y, r) => ((y + (x >> 1)) % 3 === 0 ? 0.9 : 1) - r * 0.04,
  skæl: (x, y, r) => ((x + ((y >> 1) & 1)) % 2 === 0 && (y & 1) === 0 ? 0.86 : 0.99) - r * 0.04,
  stof: (x, y, r) => (x & 1 ? 0.95 : 1) - r * 0.03,
  hud: (x, y, r) => 1 - r * 0.035,
  træ: (x, y, r) => (y % 3 === 0 ? 0.88 : 0.98) - r * 0.05 - ((x * 7 + y) % 11 === 0 ? 0.08 : 0),
  metal: (x, y, r) => (y === 1 ? 1 : 0.92) - r * 0.03,
};
function hashet(x, y) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }

// Tegn én flade (fw × fh pixels) af et skind ind i billedet px (bredde W) ved (rx, ry)
function tegnFlade(px, W, rx, ry, fw, fh, mønster, side, frø) {
  const fn = MØNSTER[mønster] || MØNSTER.pels, kant = fw >= 4 && fh >= 4 && mønster !== "glat", grund = side === "bund" ? 0.86 : 1;
  for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
    let v = grund * fn(i, j, hashet(i + frø * 31, j + frø * 17));
    if (side === "side" && fh >= 3) v *= 1 - 0.12 * (j / (fh - 1));            // mørkere nedad
    if (kant && (i === 0 || j === 0 || i === fw - 1 || j === fh - 1)) v *= (i === 0 || i === fw - 1) && (j === 0 || j === fh - 1) ? 0.82 : 0.89;
    const k = ((ry + j) * W + rx + i) * 4, g = Math.round(Math.max(0, Math.min(1, v)) * 255);
    px[k] = px[k + 1] = px[k + 2] = g; px[k + 3] = 255;
  }
}

// ---------- Byg et dyr af klodser ----------
// Alle klodser i den samme del (kroppen, hvert ben, hovedet, halen …) smeltes sammen til én figur med farverne
// i hjørnerne og ét skind til hele dyret. Så tegnes et dyr med en håndfuld kald i stedet for et pr. klods,
// og der er plads til mange flere dyr — og flere detaljer — på en iPad. Formen gemmes for hver dyreart.
const S = 1 / 16;
const PIVOT = {                                     // hvor hver slags del drejer om (benene i hoften, hovedet i nakken …)
  ben: (x, y, z, w, h, dd) => [x, y + h / 2, z], skulder: (x, y, z, w, h, dd) => [x, y + h / 2, z],
  hoved: (x, y, z, w, h, dd) => [x, y - h / 2, z - dd / 2], vinge: (x, y, z, w) => [x - Math.sign(x) * w / 2, y, z],
  hale: (x, y, z, w, h, dd) => [x, y, z + dd / 2], arm: (x, y, z, w, h, dd) => [x, y, z - dd / 2],
  låg: (x, y, z, w, h, dd) => [x, y - h / 2, z - dd / 2],
};
const formLager = new WeakMap();                    // dyreart → { tekstur, dele: [{ geo, pivot, … }] }

// De seks sider af en klods: hjørnet nederst til venstre (set udefra), retningen mod højre og op, og hvilken side af skindet
const SIDER = [
  { n: [0, 0, 1], bl: [-1, -1, 1], h: [1, 0, 0], o: [0, 1, 0], flade: "front", side: "side" },
  { n: [0, 0, -1], bl: [1, -1, -1], h: [-1, 0, 0], o: [0, 1, 0], flade: "bag", side: "side" },
  { n: [1, 0, 0], bl: [1, -1, 1], h: [0, 0, -1], o: [0, 1, 0], flade: "højre", side: "side" },
  { n: [-1, 0, 0], bl: [-1, -1, -1], h: [0, 0, 1], o: [0, 1, 0], flade: "venstre", side: "side" },
  { n: [0, 1, 0], bl: [-1, 1, 1], h: [1, 0, 0], o: [0, 0, -1], flade: "top", side: "top" },
  { n: [0, -1, 0], bl: [-1, -1, -1], h: [1, 0, 0], o: [0, 0, 1], flade: "bund", side: "bund" },
];

// Gå alle dele igennem: hvilke klodser hører til hvilken bevægelig del, og hvilket skind skal de have?
function lavForm(def) {
  const dele = [], skind = new Map();
  let ryg = null, rygRum = 0;
  const lille = (w, h, dd) => [w, h, dd].filter(v => v > 2.5).length < 2;          // øjne, næser, små pletter: glatte
  function tilføj(d, mål, iRolle) {
    const [w, h, dd] = d.s, [x, y, z] = d.p;
    let her = mål;
    if (d.rolle) {                                   // en del, der bevæger sig for sig selv: sin egen gruppe
      const pivot = PIVOT[d.rolle]?.(x, y, z, w, h, dd) ?? [x, y, z];
      her = { rolle: d.rolle, pivot, forælder: mål, fase: d.fase || 0, side: Math.sign(x) || 1, kasser: [], særlige: [] };
      dele.push(her); iRolle = true;
    }
    const mønster = d.lys ? "glat" : d.m || (lille(w, h, dd) ? "glat" : def.hud || "pels");
    const pw = Math.max(1, Math.round(w)), ph = Math.max(1, Math.round(h)), pd = Math.max(1, Math.round(dd));
    const nøgle = `${pw},${ph},${pd},${mønster}`;
    if (!skind.has(nøgle)) skind.set(nøgle, { pw, ph, pd, mønster, frø: skind.size + 1 });
    const k = { w, h, dd, x, y, z, f: d.f, skind: skind.get(nøgle) };
    if (d.lys || d.gennemsigtig || d.regnbue) {          // lysende, gennemsigtige og regnbue-klodser samles for sig
      const slags = d.lys && d.regnbue ? "lysregnbue" : d.lys ? "lys" : d.regnbue ? "regnbue" : `g${d.gennemsigtig}`;
      let s = her.særlige.find(x => x.slags === slags);
      if (!s) her.særlige.push(s = { slags, lys: !!d.lys, regnbue: !!d.regnbue, gennemsigtig: d.gennemsigtig, f: d.f, kasser: [] });
      s.kasser.push(k);
    } else her.kasser.push(k);
    if (!iRolle && w * h * dd > rygRum) { rygRum = w * h * dd; ryg = k; }          // den største klods på kroppen = ryggen
    for (const b of d.børn || []) tilføj(b, her, iRolle);
  }
  const rod = { rolle: null, pivot: [0, 0, 0], forælder: null, kasser: [], særlige: [] };
  dele.unshift(rod);
  for (const d of def.dele) tilføj(d, rod, false);
  const tekstur = lavSkind([...skind.values()]);
  for (const del of dele) {
    del.geo = del.kasser.length ? kasseGeo(del.kasser, del.pivot, tekstur) : null;
    for (const s of del.særlige) s.geo = kasseGeo(s.kasser, del.pivot, tekstur, s.regnbue);    // regnbue: farven sættes i materialet
  }
  const rygBoks = ryg && new THREE.Box3(
    new THREE.Vector3((ryg.x - ryg.w / 2) * S, (ryg.y - ryg.h / 2) * S, (ryg.z - ryg.dd / 2) * S),
    new THREE.Vector3((ryg.x + ryg.w / 2) * S, (ryg.y + ryg.h / 2) * S, (ryg.z + ryg.dd / 2) * S));
  return { tekstur, dele, rygBoks };
}

// Pak alle skindene ind i ét billede (række for række) og tegn dem
function lavSkind(liste) {
  liste.sort((a, b) => (b.pd + b.ph) - (a.pd + a.ph));
  const breddeAf = s => 2 * (s.pw + s.pd) + 2, højdeAf = s => s.pd + s.ph + 2;
  const W = Math.min(1024, Math.max(64, 2 ** Math.ceil(Math.log2(Math.max(...liste.map(breddeAf))))));
  let x = 0, y = 0, række = 0;
  for (const s of liste) {
    if (x + breddeAf(s) > W) { x = 0; y += række; række = 0; }
    s.rx = x + 1; s.ry = y + 1; x += breddeAf(s); række = Math.max(række, højdeAf(s));
  }
  const H = 2 ** Math.ceil(Math.log2(Math.max(4, y + række)));   // to-tals-potens, så alle iPads kan lave mipmaps
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), billede = g.createImageData(W, H), px = billede.data;
  px.fill(255);
  for (const s of liste) {
    const { pw, ph, pd, rx, ry, mønster, frø } = s;
    s.flader = {
      top: [rx + pd, ry, pw, pd], bund: [rx + pd + pw, ry, pw, pd],
      venstre: [rx, ry + pd, pd, ph], front: [rx + pd, ry + pd, pw, ph], højre: [rx + pd + pw, ry + pd, pd, ph], bag: [rx + 2 * pd + pw, ry + pd, pw, ph],
    };
    for (const [navn, [fx, fy, fw, fh]] of Object.entries(s.flader)) tegnFlade(px, W, fx, fy, fw, fh, mønster, navn === "top" ? "top" : navn === "bund" ? "bund" : "side", frø);
  }
  g.putImageData(billede, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.NoColorSpace;               // grå tal, der ganges med farven
  Object.assign(t.userData, { W, H });
  return t;
}

// Én figur af mange klodser: hjørner, retninger, farver og skind (positioner i forhold til delens drejepunkt)
function kasseGeo(kasser, pivot, tekstur, hvid = false) {
  const n = kasser.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), farve = new Float32Array(n * 72), uv = new Float32Array(n * 48);
  const idx = new (n * 24 > 65535 ? Uint32Array : Uint16Array)(n * 36), c = new THREE.Color(), { W, H } = tekstur.userData;
  let v = 0, t = 0;
  for (const k of kasser) {
    const hx = k.w * S / 2, hy = k.h * S / 2, hz = k.dd * S / 2, cx = (k.x - pivot[0]) * S, cy = (k.y - pivot[1]) * S, cz = (k.z - pivot[2]) * S;
    c.set(hvid ? "#ffffff" : k.f);
    for (const sd of SIDER) {
      const [fx, fy, fw, fh] = k.skind.flader[sd.flade];
      const bredde = Math.abs(sd.h[0]) * hx + Math.abs(sd.h[1]) * hy + Math.abs(sd.h[2]) * hz, højde = Math.abs(sd.o[0]) * hx + Math.abs(sd.o[1]) * hy + Math.abs(sd.o[2]) * hz;
      const bl = [cx + sd.bl[0] * hx, cy + sd.bl[1] * hy, cz + sd.bl[2] * hz];
      const hjørner = [[0, 0], [1, 0], [1, 1], [0, 1]];
      hjørner.forEach(([a, b], i) => {
        const p = (v + i) * 3;
        for (let q = 0; q < 3; q++) { pos[p + q] = bl[q] + sd.h[q] * bredde * 2 * a + sd.o[q] * højde * 2 * b; nor[p + q] = sd.n[q]; }
        farve[p] = c.r; farve[p + 1] = c.g; farve[p + 2] = c.b;
        uv[(v + i) * 2] = (fx + a * fw) / W; uv[(v + i) * 2 + 1] = 1 - (fy + (1 - b) * fh) / H;
      });
      idx.set([v, v + 1, v + 2, v, v + 2, v + 3], t);
      v += 4; t += 6;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(farve, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

export function byggDyr(def) {
  let form = formLager.get(def);
  if (!form) { form = lavForm(def); formLager.set(def, form); }
  const g = new THREE.Group();
  const u = { ben: [], hoved: [], vinge: [], hale: [], arm: [], flamme: [], regnbue: [], rul: [], skulder: [], låg: [] };
  const mat = new THREE.MeshLambertMaterial({ map: form.tekstur, vertexColors: true });   // ét materiale til hele dyret
  const særMat = {};                                  // og ét til hver slags særlige klodser
  const særligt = s => særMat[s.slags] ??= s.slags === "lysregnbue" ? new THREE.MeshBasicMaterial({ color: s.f })
    : s.lys ? new THREE.MeshBasicMaterial({ vertexColors: true })
    : s.regnbue ? new THREE.MeshLambertMaterial({ color: s.f, map: form.tekstur })
    : new THREE.MeshLambertMaterial({ map: form.tekstur, vertexColors: true, transparent: true, opacity: s.gennemsigtig, depthWrite: false });
  const grupper = new Map([[form.dele[0], g]]);
  for (const del of form.dele) {
    let grp = g;
    if (del.rolle) {                                 // en bevægelig del: sin egen gruppe, der drejer om sit drejepunkt
      const fp = del.forælder.pivot;
      grp = new THREE.Group();
      grp.position.set((del.pivot[0] - fp[0]) * S, (del.pivot[1] - fp[1]) * S, (del.pivot[2] - fp[2]) * S);
      grupper.get(del.forælder).add(grp);
      grupper.set(del, grp);
      grp.userData.fase = del.fase; grp.userData.side = del.side;
      u[del.rolle]?.push(grp);
    }
    if (del.geo) grp.add(new THREE.Mesh(del.geo, mat));
    for (const s of del.særlige) {                   // klodser, der lyser, er gennemsigtige eller skifter farve
      const m = new THREE.Mesh(s.geo, særligt(s));
      if (s.gennemsigtig) m.renderOrder = 2;         // tegnes efter resten, så man kan se ind i dem
      grp.add(m);
    }
  }
  for (const k of ["regnbue", "lysregnbue"]) if (særMat[k]) u.regnbue.push(særMat[k]);
  u.ryg = form.rygBoks;                              // så rytteren sætter sig på kroppen (biler.js)
  g.userData = u;
  g.scale.setScalar(def.skala || 1);
  return g;
}

// ---------- En blød, rund skygge under dyret, så det står på jorden (samme skygge-tekstur til alle) ----------
let skyggeMat = null;
const skyggeGeo = new THREE.PlaneGeometry(1, 1);
export function lavSkygge(scene, bredde, længde) {
  if (!skyggeMat) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), grad = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    grad.addColorStop(0, "rgba(0,0,0,.55)"); grad.addColorStop(0.6, "rgba(0,0,0,.32)"); grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    skyggeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  }
  const m = new THREE.Mesh(skyggeGeo, skyggeMat);
  m.userData.str = [Math.max(0.35, bredde), Math.max(0.35, længde)];
  m.renderOrder = 1;
  scene.add(m);
  return m;
}
// Læg skyggen på den første faste blok under fødderne — mindre, jo højere oppe dyret er (ingen jord tæt på: væk)
export function placerSkygge(m, verden, pos, jord, yaw) {
  let y = jord ? pos.y : null;
  if (y === null) {
    const x = Math.floor(pos.x), z = Math.floor(pos.z);
    for (let yy = Math.floor(pos.y); yy > pos.y - 8 && yy > 0; yy--) if (verden.erFast(x, yy - 1, z)) { y = yy; break; }
  }
  m.visible = y !== null;
  if (y === null) return;
  const k = Math.max(0.35, 1 - (pos.y - y) / 7), [b, l] = m.userData.str;
  m.position.set(pos.x, y + 0.02, pos.z);
  m.rotation.set(-Math.PI / 2, 0, yaw);
  m.scale.set(b * k, l * k, 1);
}

// ---------- Et levende dyr i verdenen ----------
const tmp = new THREE.Vector3();
// Isklodsen om et frosset dyr (den samme form og farve til alle)
const ISGEO = new THREE.BoxGeometry(1, 1, 1);
const ISMAT = new THREE.MeshLambertMaterial({ color: "#c8ecff", emissive: "#1f4a6a", transparent: true, opacity: 0.42, depthWrite: false });

export class Dyr {
  constructor(def, verden, scene) {
    this.def = def; this.v = verden; this.scene = scene;
    this.model = byggDyr(def);
    scene.add(this.model);
    const boks = new THREE.Box3().setFromObject(this.model), str = boks.getSize(new THREE.Vector3());
    this.b = Math.min(0.42, Math.max(0.15, Math.max(str.x, str.z) * 0.32));
    this.h = Math.min(1.8, Math.max(0.3, str.y * 0.9));
    this.skygge = lavSkygge(scene, str.x * 0.75 + 0.15, str.z * 0.75 + 0.15);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = Math.random() * Math.PI * 2; this.målYaw = this.yaw;
    this.tid = Math.random() * 2; this.går = false; this.jord = false; this.fase = 0; this.t = Math.random() * 10;
    this.skub = new THREE.Vector3();                     // skub fra en eksplosion
    this.flyv = 0; this.turbo = 0; this.hopTid = 0; this.klapTid = 0; this.lydTid = 4 + Math.random() * 10;
    this.liv = def.liv || 1; this.flugt = 0;              // liv: hvor mange skud der skal til · flugt: løber væk et øjeblik
    this.str = str; this.frossen = 0;                      // størrelsen (til isklodsen, når dyret bliver frosset)
  }

  // Frostsstaven: dyret står stille i en klods af is et lille stykke tid og bliver lyseblåt
  frys(tid = 5) {
    if (!this.isklods) {
      this.isklods = new THREE.Mesh(ISGEO, ISMAT);
      this.isklods.scale.set(this.str.x + 0.3, this.str.y + 0.25, this.str.z + 0.3);
      this.isklods.rotation.y = this.yaw; this.isklods.renderOrder = 3;
      this.scene.add(this.isklods);
      this.model.traverse(c => { if (c.material?.color && c.userData.farve === undefined) { c.userData.farve = c.material.color.getHex(); c.material.color.set("#a8dcff"); } });
    }
    this.frossen = tid; this.danser = false; this.flyv = 0; this.turbo = 0;
  }
  // Isen smelter, og dyret får sine farver igen
  tø() {
    this.frossen = 0;
    if (this.isklods) { this.scene.remove(this.isklods); this.isklods = null; }
    this.model.traverse(c => { if (c.material?.color && c.userData.farve !== undefined) { c.material.color.setHex(c.userData.farve); delete c.userData.farve; } });
  }
  // Et frosset dyr: står stille (men falder ned, hvis det står i luften), og isklodsen følger med
  frosset(dt) {
    this.frossen -= dt;
    const svæv = this.def.evne === "svæver" || this.def.evne === "svømmer";
    this.vel.set(0, svæv ? 0 : this.vel.y - this.v.tyngde * dt, 0);
    const r = this.v.bevæg(this.pos, tmp.copy(this.vel).multiplyScalar(dt), this.b, this.h);
    this.jord = r.jord; if (r.jord) this.vel.y = 0;
    this.model.position.copy(this.pos);
    this.model.rotation.z = this.frossen < 1 ? Math.sin(this.t * 50) * 0.04 : 0;   // det ryster lidt, lige før isen smelter
    this.t += dt;
    this.isklods.position.set(this.pos.x, this.pos.y + this.str.y / 2, this.pos.z);
    placerSkygge(this.skygge, this.v, this.pos, this.jord, this.yaw);
    if (this.frossen <= 0) this.tø();
  }

  opdater(dt, spiller) {
    const d = this.def, u = this.model.userData;
    this.t += dt; this.tid -= dt;
    if (this.frossen > 0 && this.isklods) { this.frosset(dt); return; }
    if (this.holdt) {                                      // en tornado snurrer dyret rundt (tornado.js flytter det)
      this.skygge.visible = false;
      this.model.position.copy(this.pos);
      this.model.rotation.set(Math.sin(this.t * 7) * 0.3, this.model.rotation.y + dt * 9, 0);
      return;
    }
    if (this.tid <= 0) {                                   // find på noget nyt at lave
      this.går = Math.random() < 0.65;
      this.tid = 1.5 + Math.random() * 3.5;
      if (this.går) this.målYaw = this.yaw + (Math.random() - 0.5) * 3;
      if (d.evne === "flyver" && Math.random() < 0.3) this.flyv = 3 + Math.random() * 3;
      if (d.evne === "turbo" && this.går && Math.random() < 0.35) this.turbo = 1.6;
    }
    const tilX = spiller.x - this.pos.x, tilZ = spiller.z - this.pos.z, afst = Math.hypot(tilX, tilZ);
    this.danser = false;
    if (d.evne === "zombie" && afst < 14) {               // zombier traver efter dig — og danser når de når frem
      this.målYaw = Math.atan2(tilX, tilZ);
      this.går = afst > 2.3; this.danser = !this.går; this.tid = 1;
    }
    let følgAfst = 0;
    if (this.følg) {                                       // et kæledyr (Den uendelige verden) følger efter barnet
      const fx = this.følg.x - this.pos.x, fz = this.følg.z - this.pos.z;
      følgAfst = Math.hypot(fx, fz);
      this.målYaw = Math.atan2(fx, fz); this.går = følgAfst > 2.8; this.tid = 1; this.flyv = 0;
      // sidder det fast (fx bag en trappe), eller er barnet langt væk, så springer det hen til barnet
      this.følgFast = this.går && følgAfst >= (this.følgFør ?? Infinity) - 0.005 ? (this.følgFast || 0) + dt : 0;
      this.følgFør = følgAfst;
      if (følgAfst > 26 || this.følgFast > 1.5) {
        this.pos.set(this.følg.x - fx / følgAfst * 2.5, this.følg.y + 0.6, this.følg.z - fz / følgAfst * 2.5); this.vel.set(0, 0, 0);
        this.følgFast = 0; this.klapTid = 0.5;
      }
    }
    if (d.evne === "jæger") {                              // turbo-dinoen spurter efter dig — og løber væk efter et skub
      this.flugt = Math.max(0, this.flugt - dt);
      this.omvej = Math.max(0, (this.omvej || 0) - dt);
      if (this.omvej > 0) { this.målYaw = this.omvejYaw; this.går = true; this.tid = 1; }
      else if (this.flugt > 0) { this.målYaw = Math.atan2(-tilX, -tilZ); this.går = true; this.tid = 1; }
      else if (afst < 32) {
        this.målYaw = Math.atan2(tilX, tilZ); this.går = afst > 0.6; this.tid = 1;
        if (this.jord && afst > 2 && afst < 6 && Math.random() < dt * 1.5) this.vel.y = 7;     // et spring frem
      }
    }
    if (d.evne === "drille") {                            // drillenissen lister hen til dig, kaster en snebold — og løber fnisende væk
      this.flugt = Math.max(0, this.flugt - dt); this.hvile = Math.max(0, (this.hvile || 0) - dt);
      if (this.flugt > 0) { this.målYaw = Math.atan2(-tilX, -tilZ); this.går = true; this.tid = 1; }
      else if (afst < 12 && this.hvile <= 0) {
        this.målYaw = Math.atan2(tilX, tilZ); this.går = afst > 2; this.tid = 1;
        if (afst <= 2.4) { this.drillet = true; this.flugt = 3; this.hvile = 10; this.klapTid = 0.5; if (this.jord) this.vel.y = 5; }   // isoerne.js kaster snebolden
      }
    }
    if (d.evne === "ruller") {                            // rullebusken triller med vinden og hopper lidt
      if (this.vind === undefined) this.vind = Math.random() * Math.PI * 2;
      this.målYaw = this.vind + Math.sin(this.t * 0.3) * 0.4; this.går = true; this.tid = 1;
      if (this.jord && Math.random() < dt * 1.2) this.vel.y = 4.5;
    }
    let dy = this.målYaw - this.yaw;
    dy = ((dy + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    this.yaw += dy * Math.min(1, dt * (d.evne === "jæger" ? 10 : 4));   // dinoen drejer skarpt

    let fart = this.går ? d.fart : 0;
    if (this.følg && this.går) fart = Math.max(fart, Math.min(6, følgAfst * 0.9));   // kæledyret skynder sig efter
    if (this.turbo > 0) { this.turbo -= dt; fart = 6; this.går = true; }
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    if (d.evne === "hopper") {                           // frøen bevæger sig kun i hop
      if (this.jord && this.går) { this.hopTid -= dt; if (this.hopTid <= 0) { this.vel.y = 7.5; this.hopTid = 0.6 + Math.random() * 0.8; } }
      const luft = this.jord ? 0 : fart;
      this.vel.x = fx * luft; this.vel.z = fz * luft;
    } else { this.vel.x = fx * fart; this.vel.z = fz * fart; }
    this.vel.x += this.skub.x; this.vel.z += this.skub.z;
    this.skub.multiplyScalar(Math.pow(0.08, dt));

    const g = this.v.tyngde;
    if (d.evne === "svømmer") {                           // fisk svømmer rundt i hver sin højde over bunden
      if (this.svøm === undefined) this.svøm = 1 + Math.random() * 7;
      const bund = this.v.topY(Math.floor(this.pos.x), Math.floor(this.pos.z));
      const målY = Math.min(this.v.BY - 7, bund + 1 + this.svøm) + Math.sin(this.t * 0.8) * 0.4;
      this.vel.y = (målY - this.pos.y) * 1.5;
    } else if (d.evne === "svæver") {                     // spøgelset svæver over jorden
      const målY = this.v.topY(Math.floor(this.pos.x), Math.floor(this.pos.z)) + 1.4 + Math.sin(this.t * 2) * 0.3;
      this.vel.y = (målY - this.pos.y) * 3;
    } else if (this.flyv > 0) {                          // flyvegrisen letter
      this.flyv -= dt;
      const målY = this.v.topY(Math.floor(this.pos.x), Math.floor(this.pos.z)) + 4;
      this.vel.y += ((målY - this.pos.y) * 2 - this.vel.y) * Math.min(1, dt * 3);
    } else {
      this.vel.y -= g * dt;
      if (d.evne === "flagrer" && this.vel.y < -2.5) this.vel.y = -2.5;
    }
    const r = this.v.bevæg(this.pos, tmp.copy(this.vel).multiplyScalar(dt), this.b, this.h);
    this.jord = r.jord;
    if (r.jord || r.loft) this.vel.y = r.jord ? 0 : Math.min(0, this.vel.y);
    if (r.jord && this.v.hopperUnder(this.pos, this.b)) this.vel.y = 11;       // boing!
    if (r.væg && this.går) {                             // hop op ad et trin, eller vend om
      tmp.copy(this.pos); tmp.y += 1.05; tmp.x += fx * 0.3; tmp.z += fz * 0.3;
      const jæger = d.evne === "jæger";
      const hopFart = blokke => Math.sqrt(2 * g * (blokke + 0.45));   // højt nok til at komme helt op over kanten
      if (this.jord && !this.v.kolliderer(tmp, this.b, this.h)) this.vel.y = hopFart(1);
      else if (jæger && this.jord && !this.v.kolliderer(tmp.setY(this.pos.y + 2.05), this.b, this.h)) this.vel.y = hopFart(2);   // dinoen springer højt
      else if (jæger) { this.omvej = 0.7; this.omvejYaw = this.yaw + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2; }  // løb udenom
      else if (d.evne === "ruller") this.vind += Math.PI * (0.6 + Math.random() * 0.8);                                // vinden vender
      else this.målYaw += Math.PI * (0.5 + Math.random());
    }

    this.tegn(dt, Math.hypot(this.vel.x, this.vel.z), tilX, tilZ, afst);
  }

  // Et dyr, som en anden spiller ejer (online): det glider derhen, hvor ejerens tablet siger, og bevæger benene undervejs
  følgNet(dt, mål, målYaw, spiller) {
    const førX = this.pos.x, førZ = this.pos.z, k = Math.min(1, dt * 8);
    if (this.pos.distanceToSquared(mål) > 64) this.pos.copy(mål); else this.pos.lerp(mål, k);   // langt væk: spring derhen
    let dy = målYaw - this.yaw;
    dy = ((dy + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    this.yaw += dy * k;
    this.t += dt; this.jord = true; this.danser = false;
    const tilX = spiller.x - this.pos.x, tilZ = spiller.z - this.pos.z;
    this.tegn(dt, Math.hypot(this.pos.x - førX, this.pos.z - førZ) / Math.max(dt, 1e-4), tilX, tilZ, Math.hypot(tilX, tilZ));
  }

  // Tegn kroppen: ben, vinger, hale, arme og hoved, hoppet efter et klap og lyden (vandret = fart hen over jorden)
  tegn(dt, vandret, tilX, tilZ, afst) {
    const d = this.def, u = this.model.userData, luft = !this.jord;
    this.fase += vandret * dt * 5;
    for (const b of u.ben) b.rotation.x = Math.sin(this.fase + b.userData.fase) * 0.7 * Math.min(1, vandret);
    for (const w of u.vinge) w.rotation.z = w.userData.side * ((this.flyv > 0 || luft ? Math.sin(this.t * 20) * 0.7 : Math.sin(this.t * 3) * 0.1) - 0.1);
    for (const h of u.hale) h.rotation.y = Math.sin(this.t * 6) * 0.35;
    for (const f of u.flamme) { f.visible = this.turbo > 0; f.scale.setScalar(0.8 + Math.random() * 0.6); }
    for (const a of u.arm) a.rotation.x = this.danser ? -0.8 + Math.sin(this.t * 9) * 0.6 : Math.sin(this.t * 2.5 + a.userData.side) * 0.12;
    for (const m of u.regnbue) m.color.setHSL((this.t * 0.2) % 1, 0.75, 0.72);
    for (const r of u.rul) r.rotation.x += vandret * dt * 2.3;
    for (const l of u.låg) l.rotation.x = -(luft || this.klapTid > 0 ? 0.5 + Math.abs(Math.sin(this.t * 12)) * 0.7 : Math.abs(Math.sin(this.t * 1.7)) * 0.25);   // klap-klap
    let kig = Math.sin(this.t * 0.7) * 0.4;
    if (afst < 6) { kig = Math.atan2(tilX, tilZ) - this.yaw; kig = ((kig + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; kig = Math.max(-0.9, Math.min(0.9, kig)); }
    for (const h of u.hoved) { h.rotation.y += (kig - h.rotation.y) * Math.min(1, dt * 5); h.rotation.x = Math.sin(this.t * 2) * 0.05; }

    this.klapTid = Math.max(0, this.klapTid - dt);
    const hop = Math.sin(this.klapTid / 0.5 * Math.PI) * 0.15;
    const k = (d.skala || 1) * (this.modSkala || 1);                // modSkala: vokse- og krympestrålen (mods/stoerrelse.js)
    this.model.scale.set(k * (1 + hop), k * (1 - hop), k * (1 + hop));
    this.model.position.copy(this.pos);
    this.model.rotation.set(0, this.yaw + (this.danser ? Math.sin(this.t * 6) * 0.4 : 0), this.danser ? Math.sin(this.t * 6) * 0.12 : 0);
    placerSkygge(this.skygge, this.v, this.pos, this.jord, this.yaw);

    this.lydTid -= dt;
    if (this.lydTid <= 0) { this.lydTid = 8 + Math.random() * 12; if (afst < 12) Lyd.dyrLyd(d.lyd, afst); }
  }

  klap() {                                               // når man trykker på dyret
    Lyd.dyrLyd(this.def.lyd);
    if (this.jord) this.vel.y = 6;
    this.klapTid = 0.5;
    this.lydTid = 6 + Math.random() * 8;
    if (this.def.evne === "flyver") this.flyv = 4;
    if (this.def.evne === "turbo") { this.turbo = 1.6; this.tid = 1.6; }
  }

  fjern() {
    this.scene.remove(this.model); this.scene.remove(this.skygge);
    if (this.isklods) this.scene.remove(this.isklods);
    this.model.traverse(c => { if (c.material) c.material.dispose(); });   // formen og skindet deles af arten og bliver
  }
}

// ---------- Ikon til dyre-æg ----------
const ægIkoner = {};
export function ægIkon(farver) {
  const nøgle = farver.join();
  if (ægIkoner[nøgle]) return ægIkoner[nøgle];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = farver[0];
  g.beginPath(); g.ellipse(32, 35, 17, 23, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = farver[1];
  for (const [x, y, r] of [[25, 24, 4], [39, 30, 5], [28, 43, 5], [40, 47, 3], [33, 15, 3]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "rgba(255,255,255,.5)";
  g.beginPath(); g.ellipse(24, 26, 4, 7, -0.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2;
  g.beginPath(); g.ellipse(32, 35, 17, 23, 0, 0, Math.PI * 2); g.stroke();
  return (ægIkoner[nøgle] = c.toDataURL());
}
