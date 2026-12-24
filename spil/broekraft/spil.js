// ===== Broekraft — byg og udforsk i 3D, lavet til de mindste =====
// Styring som Minecraft på tablet: pilene går, træk med fingeren for at kigge rundt,
// tryk = sæt en blok, 🔨 hammer = tryk for at fjerne en blok (eller hold fingeren på blokken),
// hop-knap (dobbelttryk = flyv). På computer: WASD/pile, mellemrum = hop (to gange = flyv),
// shift = ned, 1–9 = vælg blok, 0/Q = hammer, E = inventar.
// 🧨 TNT: sæt den, og slå på den med hammeren — så sprænger den efter et par sekunder.
// Blokkene står i blokke.js, dyrene i dyr.js og verdenerne i verdener.js — tilføj flere dér.
// 👥 Spil sammen: åbnes siden fra familiens Broekraft Server med ?server=1&verden=<id>, hentes verdenen
// stykke for stykke fra serveren (net.js), og de andre børn vises som dyr (figurer.js).

import * as THREE from "./three.js";
import { BLOKKE, ID, lavAtlas, KATEGORIER, kategoriAf } from "./blokke.js";
import { Verden, BX, BY, BZ, HAV, rng, lavStøj } from "./verden.js";
import { NyVerden, lavNytAtlas, lavSkyStøj, lavFælles, lavMaterialer, animerMaterialer, sætTid, lavHimmel, lavSkyer, lavHav as nytHav } from "./grafik.js";
import { lavLand, MIDT, STØRRELSE as LANDSTØRRELSE, ÅRSTIDSDYR, NATMONSTRE, HJEMSTED, BANER, BANELÆNGDE, STATION_HVER, FROSTBANER, FROSTDYR, FROSTMONSTRE } from "./uendelig.js";
import { DagNat, DØGNTILSTANDE } from "./dagnat.js";
import { Kort } from "./kort.js";
import { FællesTing } from "./faelles.js";
import { Tog, Ballon, vælg } from "./tog.js";
import { Eventyr, sig, VARER, FROSTOPGAVER } from "./eventyr.js";
import { Landsbyboere, FROSTBOER } from "./landsbyboer.js";
import { Frost } from "./frost.js";
import { Isøerne } from "./isoerne.js";
import { Søvn } from "./soevn.js";
import { Smådyr } from "./smaadyr.js";
import { Føljagt } from "./enhjoerninger.js";
import { StenJagt, Stenring, Guldslot, STEN, læsSten } from "./sten.js";
import { DYR, Dyr, ægIkon } from "./dyr.js";
import { VERDENER } from "./verdener.js";
import * as Lyd from "./lyd.js";
import { forbind } from "./net.js";
import { Figur, FIGURER, figurIkon } from "./figurer.js";
import { Simulering } from "./simulering.js";
import { VÆRKTØJ, værktøjIkon, værktøjModel, opdaterVærktøj } from "./vaerktoej.js";
import { forbindStemmer } from "./stemmer.js";
import { Stemmegraf, STEMMER, stemmeAf } from "./stemmeeffekt.js";
import { Skydning } from "./skyd.js";
import { Fyrværkeri } from "./fyrvaerkeri.js";
import { Brandvæsen } from "./brand.js";
import { Atom, STØRRELSE } from "./atom.js";
import { Brag } from "./brag.js";
import { Røg } from "./roeg.js";
import { Tornadoer } from "./tornado.js";
import { Nytår } from "./nytaar.js";
import { indlæsMods, ingenMods, lavPortal, modTil } from "./mods.js";

const E = window.Effekter, $ = id => document.getElementById(id);
const RÆKKE = 7, HAKTID = 0.4;                                  // hvor langt man når, og hvor længe en blok tager at hakke
const B = 0.3, HØJ = 1.7, ØJE = 1.55, HOP = 8.6, GÅ = 4.3, FLYV = 9;

// ---------- Hvilken verden spiller vi i? ----------
const læs = (k, std) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? std; } catch (_) { return std; } };
const skriv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
// Spil sammen? Så spørger vi serveren, hvilken slags verden det er, før 3D-scenen bygges.
const PARAM = new URLSearchParams(location.search);
const ONLINE = PARAM.get("server") === "1";
const ONLINE_ID = PARAM.get("verden") || "";
let onlineInfo = null;
if (ONLINE) {
  document.body.classList.add("online");
  try { onlineInfo = (await (await fetch("/verdensliste", { cache: "no-store" })).json()).find(v => v.id === ONLINE_ID) || null; } catch (_) {}
}
// Mods (mods.js): de mods, barnet har slået til i mod-portalen, hentes her — før verdenen vælges, for et mod kan
// have sine egne verdener og værktøjer med. Sammen over serveren er der ingen mods endnu.
const mods = ONLINE ? ingenMods() : await indlæsMods({ VÆRKTØJ, VERDENER });
const cfg = (ONLINE ? VERDENER.find(v => v.id === onlineInfo?.type) : VERDENER.find(v => v.id === læs("broekraft-verden", "græsø"))) || VERDENER[0];
// Den uendelige verden: alene laves landet her, mens man går. Sammen (server 0.5.0) kommer landet fra
// computeren, men årstiderne, kortet, toget, spådamen og dyrene kører stadig her på tabletten.
// En gammel, endelig verden af typen uendelig (uendelig: false) spilles som en almindelig verden.
const SERVERLAND = ONLINE && !!cfg.uendelig && onlineInfo?.uendelig === true;
const UENDELIG = !!cfg.uendelig && (!ONLINE || SERVERLAND);
// Frostlandet: den samme uendelige verden, men et land af sne og is (uendelig.js: slags "frost", frost.js: krystaljagten)
// Sammen laver serveren (0.6.6 og nyere) det samme land uden kanter, og krystallerne står på soklerne for alle
const FROST = UENDELIG && !!cfg.frost;
const SLAGS = FROST ? "frost" : undefined;
let frost = null;                                         // Frostlandet (frost.js) — laves længere nede
const GULDSLOT = cfg.id === "guldslot" && !ONLINE;        // guldslottet i himlen (man kommer dertil på Guld-føniksen)
const EVENTYR = UENDELIG || GULDSLOT;                     // spådamen, guldet og de magiske sten
let føniksKommer = false;                                 // vi kommer flyvende på Guld-føniksens ryg
try { føniksKommer = sessionStorage.getItem("broekraft-føniks") === "1"; sessionStorage.removeItem("broekraft-føniks"); } catch (_) {}
const MÅL = ONLINE ? { BX: onlineInfo?.bredde || 128, BY: 64, BZ: onlineInfo?.dybde || 128, online: true }
  : UENDELIG ? { BX: LANDSTØRRELSE, BY: 64, BZ: LANDSTØRRELSE, uendelig: true }
  : cfg.størrelse ? { BX: cfg.størrelse[0], BY: cfg.størrelse[1], BZ: cfg.størrelse[2] } : {};      // alene: nogle verdener er større
const VX = MÅL.BX || BX, VZ = MÅL.BZ || BZ;
// Hvor langt man kan se, når man spiller sammen (store verdener)
const UDSYN = [{ navn: "Kort", r: 3, tåge: [18, 44] }, { navn: "Mellem", r: 5, tåge: [30, 74] }, { navn: "Langt", r: 7, tåge: [45, 106] }];
let udsynNr = Math.max(0, Math.min(2, læs("broekraft-udsyn", 1) | 0));
let hentet = læs("broekraft-hentet", ["græsø"]);
if (!Array.isArray(hentet)) hentet = [];
if (!hentet.includes("græsø")) hentet.push("græsø");
const TYNGDE = cfg.tyngde || 28;
Lyd.sætStemning(cfg.stemning);

// ---------- Gemt verden (kun på denne enhed — hver verden for sig) ----------
const GEM = ONLINE ? `broekraft-online-${ONLINE_ID}` : cfg.id === "græsø" ? "broekraft-v1" : `broekraft-v1-${cfg.id}${cfg.størrelse ? "-" + cfg.størrelse[0] : ""}`;
const tilTing = n => (n.startsWith("æg:") ? { æg: n.slice(3) } : n.startsWith("v:") ? { v: n.slice(2) } : { blok: ID[n] });
const STANDARD = cfg.hotbar.map(tilTing);
let gemt = læs(GEM, null);
if (!gemt || !Number.isFinite(gemt.frø)) gemt = { frø: (Math.random() * 2 ** 31) | 0, ændringer: {}, musik: læs("broekraft-musik", true), tnt: true, væske: true };
const modBlokFra = b => !!b?.mod && !modTil(b.mod);                // en blok fra et mod, der ikke er slået til
const gyldig = s => s && (s.v ? !!VÆRKTØJ[s.v] : s.æg ? s.æg === "?" || DYR.some(d => d.id === s.æg) : BLOKKE[s.blok] && !modBlokFra(BLOKKE[s.blok]) && (!BLOKKE[s.blok].skjult || BLOKKE[s.blok].butik));
if (!Array.isArray(gemt.hotbar) || gemt.hotbar.length !== 9) gemt.hotbar = STANDARD.map(s => ({ ...s }));
gemt.hotbar = gemt.hotbar.map((s, i) => (gyldig(s) ? s : { ...STANDARD[i] }));   // en ting, der ikke findes mere (fx fra et mod, der er slået fra), byttes ud
if (!(gemt.valgt >= -1 && gemt.valgt < 9)) gemt.valgt = 0;
if (gemt.musik === undefined) gemt.musik = true;
if (!gemt.tnt && !gemt.hotbar.some(s => s.blok === ID.TNT)) gemt.hotbar[7] = { blok: ID.TNT };   // nyt: TNT!
const nyTNT = !gemt.tnt;
gemt.tnt = true;
if (!gemt.væske) {                                                // nyt: vandspand og tænder!
  if (!gemt.hotbar.some(s => s.v === "vand")) gemt.hotbar[5] = { v: "vand" };
  if (!gemt.hotbar.some(s => s.v === "tænder")) gemt.hotbar[6] = { v: "tænder" };
}
const nyVæske = !gemt.væske;
gemt.væske = true;

// ---------- 3D-scene: himmel, lys, sol, stjerner, hav og skyer efter verdenens farver ----------
const renderer = new THREE.WebGLRenderer({ canvas: $("scene"), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
// Den nye grafik (grafik.js): rigtigt lys og skygger, mørke huler, lys i farver, en blød himmel og levende vand.
// Den kræver WebGL 2 (alle nyere iPads). Kan en meget gammel iPad ikke det, tegnes alt med den gamle grafik.
const NY = renderer.capabilities.isWebGL2;
const atlas = lavAtlas();
const gcfg = UENDELIG ? { ...cfg, sol: "#fff6b0" } : cfg;        // Den uendelige verden har en sol (den går over himlen i dagnat.js)
const nyAtlas = NY ? lavNytAtlas(atlas) : null, nyU = NY ? lavFælles(gcfg, lavSkyStøj()) : null;
const nyMat = NY ? lavMaterialer(nyAtlas, atlas.anim, gcfg, nyU) : null;
if (NY) sætTid(nyU, gcfg, "dag");
// Mister iPad'en grafikkortet (fx efter lang tid i baggrunden), hentes siden igen — den nye grafik har sluppet sin kopi af verdenen
if (NY) renderer.domElement.addEventListener("webglcontextrestored", () => { try { gem(); } catch (_) {} location.reload(); });
const HORISONT = new THREE.Color(cfg.himmel[1]);
scene.background = HORISONT;
scene.fog = new THREE.Fog(HORISONT, cfg.tåge[0], cfg.tåge[1]);
if (ONLINE) [scene.fog.near, scene.fog.far] = UDSYN[udsynNr].tåge;
const kamera = new THREE.PerspectiveCamera(70, 1, 0.05, 500);
kamera.rotation.order = "YXZ";
scene.add(kamera);
const halvlys = new THREE.HemisphereLight(cfg.lys[0], cfg.lys[1], cfg.lys[2]);
scene.add(halvlys);
const sollys = new THREE.DirectionalLight("#ffffff", cfg.lys[3]);
sollys.position.set(0.5, 1, 0.3);
scene.add(sollys);

// Himlen: den nye grafik har én kugle med en shader (farveforløb, sol og glød) — den gamle et farveforløb i hjørnerne
function gammelHimmel() {
  const himmelGeo = new THREE.SphereGeometry(300, 24, 12), hp = himmelGeo.attributes.position, hf = [];
  const top = new THREE.Color(cfg.himmel[0]), c = new THREE.Color();
  for (let i = 0; i < hp.count; i++) { c.copy(HORISONT).lerp(top, Math.pow(Math.max(0, hp.getY(i) / 300), 0.6)); hf.push(c.r, c.g, c.b); }
  himmelGeo.setAttribute("color", new THREE.Float32BufferAttribute(hf, 3));
  const m = new THREE.Mesh(himmelGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  return m;
}
const himmel = NY ? lavHimmel(gcfg, nyU) : gammelHimmel();
scene.add(himmel);

const følgerKamera = [];                                         // ting på himlen der flytter med kameraet
function påHimlen(mesh, retning, afstand) { mesh.userData.retning = retning.normalize(); mesh.userData.afstand = afstand; følgerKamera.push(mesh); scene.add(mesh); }
// (solen tegnes af dagnat.js, så den kan gå over himlen — den nye himmel tegner selv solskiven)
if (cfg.jordklode) {                                           // Jorden set fra månen — i pixels, selvfølgelig
  const c = document.createElement("canvas"); c.width = c.height = 16;
  const g = c.getContext("2d");
  g.fillStyle = "#2a6fd6"; g.fillRect(0, 0, 16, 16);
  g.fillStyle = "#4cb748"; for (const [x, y, w, h] of [[3, 3, 4, 3], [2, 6, 3, 3], [9, 2, 3, 2], [10, 8, 4, 4], [6, 11, 3, 2]]) g.fillRect(x, y, w, h);
  g.fillStyle = "#ffffff"; for (const [x, y, w] of [[5, 1, 4], [1, 10, 3], [11, 13, 3], [7, 7, 2]]) g.fillRect(x, y, w, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  påHimlen(new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map: t, fog: false })), new THREE.Vector3(-0.6, 0.35, -0.75), 240);
}
// Sne, der falder stille omkring barnet (sne: true) — eller gløder, der stiger op, slik der drysser, eller bobler
const SNEARTER = {
  sne: { farver: ["#ffffff"], fart: 1.2, str: 0.16, antal: 1400 },
  gløder: { farver: ["#ff8c1a", "#ffd23f", "#ff4d2e", "#ffb020"], fart: -0.7, str: 0.12, antal: 700, glød: true },
  bobler: { farver: ["#e8f8ff", "#bfe8ff", "#ffffff"], fart: -1.1, str: 0.13, antal: 450 },
  slik: { farver: ["#ff5fa8", "#ffd23f", "#5fd3ff", "#8aff7a", "#c86bff", "#ffffff", "#ff8c1a"], fart: 1.6, str: 0.18, antal: 900 },
  atom: { farver: ["#8aff5a", "#c8ff7a", "#5aff3a"], fart: -0.4, str: 0.12, antal: 500, glød: true },
  tornado: { farver: ["#ff8c1a", "#ffd23f", "#ff5a1f"], fart: -0.5, str: 0.1, antal: 260, glød: true },
  glimmer: { farver: ["#ffb3d9", "#c9a0ff", "#a8e8ff", "#fff3a0", "#ffffff"], fart: 0.25, str: 0.13, antal: 600, glød: true },   // Enhjørningeland
};
let sne = null;
if (cfg.sne && !FROST) {                       // (i Frostlandet sner det fra dagnat.js — og der kommer snestorme fra frost.js)
  const art = SNEARTER[cfg.sne === true ? "sne" : cfg.sne] || SNEARTER.sne;
  const N = art.antal, pos = new Float32Array(N * 3), fart = new Float32Array(N), farve = new Float32Array(N * 3), c3 = new THREE.Color();
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    fart[i] = art.fart * (1 + Math.random());
    c3.set(art.farver[i % art.farver.length]); farve.set([c3.r, c3.g, c3.b], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(farve, 3));
  const c = document.createElement("canvas"); c.width = c.height = 16;
  const k = c.getContext("2d"), grad = k.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(1, "rgba(255,255,255,0)"); k.fillStyle = grad; k.fillRect(0, 0, 16, 16);
  sne = new THREE.Points(g, new THREE.PointsMaterial({ size: art.str, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, opacity: 0.9,
    blending: art.glød ? THREE.AdditiveBlending : THREE.NormalBlending }));
  sne.frustumCulled = false; sne.userData.fart = fart;
  scene.add(sne);
}
function opdaterSne(dt, t) {
  if (!sne) return;
  const p = sne.geometry.attributes.position.array, f = sne.userData.fart, k = kamera.position;
  for (let i = 0; i < f.length; i++) {
    const j = i * 3;
    p[j] += Math.sin(t * 0.8 + i) * 0.3 * dt; p[j + 1] -= f[i] * dt; p[j + 2] += Math.cos(t * 0.6 + i * 1.7) * 0.3 * dt;
    // hold flagerne i en kasse omkring kameraet
    if (p[j + 1] < k.y - 12) p[j + 1] += 30; if (p[j + 1] > k.y + 18) p[j + 1] -= 30;
    if (p[j] < k.x - 30) p[j] += 60; if (p[j] > k.x + 30) p[j] -= 60;
    if (p[j + 2] < k.z - 30) p[j + 2] += 60; if (p[j + 2] > k.z + 30) p[j + 2] -= 60;
  }
  sne.geometry.attributes.position.needsUpdate = true;
}
// Nordlys: grønne og lilla bånd, der bølger langsomt på himlen (verdener med nordlys: true)
// I Den uendelige verden kommer nordlyset frem om natten, når man er i vinterlandet
// I Frostlandet danser nordlyset hver nat — med flere bånd, også lyserøde og lilla — og når man finder en nordlyskrystal
const nordlys = [];
let nordlysStyrke = UENDELIG ? 0 : 1, nordlysTid = 0, nordlysTjek = 0, nordlysMål = 0, nordlysPuls = 0;
if (cfg.nordlys || UENDELIG) {
  const bånd = (farver) => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 64;
    const k = c.getContext("2d"), grad = k.createLinearGradient(0, 64, 0, 0);
    farver.forEach(([stop, f]) => grad.addColorStop(stop, f));
    k.fillStyle = grad; k.fillRect(0, 0, 64, 64);
    const ender = k.createLinearGradient(0, 0, 64, 0);              // bløde ender, så båndet ikke slutter med en skarp kant
    ender.addColorStop(0, "rgba(0,0,0,0)"); ender.addColorStop(0.25, "rgba(0,0,0,1)"); ender.addColorStop(0.75, "rgba(0,0,0,1)"); ender.addColorStop(1, "rgba(0,0,0,0)");
    k.globalCompositeOperation = "destination-in"; k.fillStyle = ender; k.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  };
  const grøn = bånd([[0, "rgba(90,255,170,0)"], [0.15, "rgba(90,255,170,0.9)"], [0.5, "rgba(60,220,160,0.45)"], [1, "rgba(160,90,255,0)"]]);
  const lyserød = bånd([[0, "rgba(255,110,200,0)"], [0.15, "rgba(255,120,210,0.8)"], [0.5, "rgba(170,110,255,0.45)"], [1, "rgba(90,160,255,0)"]]);
  const steder = [[-60, 70, -170, 0], [40, 85, -190, 2], [120, 75, -120, 4]];
  if (FROST) steder.push([-140, 90, -60, 1, lyserød], [10, 100, 150, 3, lyserød], [-90, 80, 120, 5]);
  for (const [dx, y, dz, fase, tekstur = grøn] of steder) {
    const geo = new THREE.PlaneGeometry(220, 55, 48, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tekstur, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    if (dz > 100 || Math.abs(dx) > 130) m.rotation.y = Math.atan2(dx, dz);   // båndene står rundt om på himlen og vender mod en
    m.userData = { dx, y, dz, fase, grund: Float32Array.from(geo.attributes.position.array) };
    m.renderOrder = -1;
    scene.add(m); nordlys.push(m);
  }
}
function opdaterNordlys(t) {
  if (UENDELIG && nordlys.length) {
    const dt = Math.min(0.1, Math.max(0, t - nordlysTid)); nordlysTid = t;
    nordlysPuls = Math.max(0, nordlysPuls - dt);
    if ((nordlysTjek -= dt) <= 0) { nordlysTjek = 0.5; nordlysMål = nordlysPuls > 0 || (dagNat?.nat && (FROST || land.årstid(sp.pos.x, sp.pos.z) === "vinter")) ? 1 : 0; }
    nordlysStyrke += (nordlysMål - nordlysStyrke) * Math.min(1, dt * 0.4);
    for (const m of nordlys) m.visible = nordlysStyrke > 0.01;
    if (nordlysStyrke <= 0.01) return;
  }
  for (const m of nordlys) {
    const { dx, y, dz, fase, grund } = m.userData, p = m.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) p[i + 2] = grund[i + 2] + Math.sin(grund[i] * 0.03 + t * 0.35 + fase) * 22 + Math.sin(grund[i] * 0.011 + t * 0.2) * 12;
    m.geometry.attributes.position.needsUpdate = true;
    m.position.set(kamera.position.x + dx, kamera.position.y + y, kamera.position.z + dz);
    m.material.opacity = (0.45 + Math.sin(t * 0.5 + fase) * 0.15) * nordlysStyrke * (FROST ? 1.35 : 1);
  }
}
// Havbunden: vandoverfladen langt oppe og lysstråler, der svajer ned gennem vandet
const OVERFLADE = (MÅL.BY || BY) - 4;
const lysstråler = [];
if (cfg.undervand) {
  const flade = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#8fdcff", transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  flade.position.set(VX / 2, OVERFLADE, VZ / 2);
  scene.add(flade);
  const c = document.createElement("canvas"); c.width = 4; c.height = 64;
  const k = c.getContext("2d"), grad = k.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.9)"); grad.addColorStop(1, "rgba(255,255,255,0)"); k.fillStyle = grad; k.fillRect(0, 0, 4, 64);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 + Math.random() * 3, 34), mat);
    m.userData = { dx: Math.random() * 50, dz: Math.random() * 50, fase: Math.random() * 6 };
    scene.add(m); lysstråler.push(m);
  }
}
function opdaterLysstråler(t) {                                   // strålerne står stille i verdenen og flytter med, når man svømmer langt
  for (const m of lysstråler) {
    const u = m.userData;
    const x = u.dx + Math.round((kamera.position.x - u.dx) / 50) * 50, z = u.dz + Math.round((kamera.position.z - u.dz) / 50) * 50;
    m.position.set(x + Math.sin(t * 0.3 + u.fase) * 1.5, OVERFLADE - 17, z);
    m.rotation.set(0, Math.atan2(kamera.position.x - m.position.x, kamera.position.z - m.position.z), Math.sin(t * 0.4 + u.fase) * 0.15);
  }
}
let stjerner = null;
if (cfg.stjerner) {
  const pos = [], R = rng(7);
  for (let i = 0; i < 900; i++) {
    const y = R() * 1.1 - 0.1, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = R() * Math.PI * 2;
    pos.push(Math.cos(a) * rr * 250, y * 250, Math.sin(a) * rr * 250);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  stjerner = new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
  stjerner.renderOrder = -1;
  scene.add(stjerner);
}
// ---------- Havet rundt om øen ----------
// Inde i verdenen tegnes havet kun, hvor jorden lå under havet fra start. Ellers ville et dybt
// krater (fx efter en atombombe) vise en flad havflade midt i hullet, som man falder igennem.
const havMat = cfg.hav ? new THREE.MeshBasicMaterial({ color: cfg.hav }) : null;
const havCelle = cfg.hav ? new Uint8Array(VX * VZ) : null;            // 1 = her er hav
const havSøjler = new Set();                                          // online: søjler, der er tjekket
function erHav(x, z) {
  if (!cfg.hav) return false;
  x = Math.floor(x); z = Math.floor(z);
  return x < 0 || z < 0 || x >= VX || z >= VZ || havCelle[x + z * VX] === 1;
}
function havMesh(firkanter) {                                          // flade firkanter [x0, z0, x1, z1] i havets højde
  if (!firkanter.length || NY) return;                                 // (den nye grafik laver sit eget hav — se lavHav)
  const pos = [], idx = [];
  for (const [x0, z0, x1, z1] of firkanter) {
    const n = pos.length / 3;
    pos.push(x0, HAV, z0, x1, HAV, z0, x1, HAV, z1, x0, HAV, z1);
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  scene.add(new THREE.Mesh(g, havMat));
}
function lavHav(x0, z0, x1, z1) {                                      // hver række af felter, hvor jorden ligger under havet
  if (!cfg.hav) return;
  const firkanter = [];
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1;) {
    if (verden.topY(x, z) >= HAV) { x++; continue; }
    const start = x;
    while (x < x1 && verden.topY(x, z) < HAV) havCelle[x++ + z * VX] = 1;
    firkanter.push([start, z, x, z + 1]);
  }
  havMesh(firkanter);
  if (NY) { const m = nytHav(verden, cfg, nyMat, x0, z0, x1, z1, false); if (m) scene.add(m); }   // lavt og turkis ved kysten
}
if (cfg.hav) {                                                         // havet uden for verdenen
  const str = Math.max(900, Math.max(VX, VZ) * 3), a = VX / 2 - str / 2, b = VX / 2 + str / 2, c = VZ / 2 - str / 2, d = VZ / 2 + str / 2;
  havMesh([[a, c, 0, d], [VX, c, b, d], [0, c, VX, 0], [0, VZ, VX, d]]);
}
const skyer = [];
if (cfg.skyer && NY) for (const s of lavSkyer({ ...gcfg, skyHøjde: cfg.skyHøjde || (cfg.uendelig ? 62 : 44) }, gemt.frø, VX, VZ, nyU)) { scene.add(s); skyer.push(s); }
else if (cfg.skyer) {
  const skyR = rng(gemt.frø + 7), skyMat = new THREE.MeshBasicMaterial({ color: cfg.skyer, transparent: true, opacity: 0.85, fog: false });
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(6 + skyR() * 14, 1.5, 4 + skyR() * 10), skyMat);
    s.position.set(VX / 2 - 92 + skyR() * 184, (cfg.skyHøjde || (cfg.uendelig ? 62 : 44)) + skyR() * 4, VZ / 2 - 92 + skyR() * 184);   // over bjergene i Den uendelige verden
    scene.add(s); skyer.push(s);
  }
}

// ---------- Verdenen ----------
const blokMat = NY ? nyMat.fast : new THREE.MeshBasicMaterial({ map: atlas.tekstur, vertexColors: true, alphaTest: 0.5 });
const animMat = NY ? nyMat : {                                  // vand er gennemsigtigt, lava gløder, ild blafrer
  vand: new THREE.MeshBasicMaterial({ map: atlas.anim.vand, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
  lava: new THREE.MeshBasicMaterial({ map: atlas.anim.lava, vertexColors: true }),
  ild: new THREE.MeshBasicMaterial({ map: atlas.anim.ild, alphaTest: 0.4, side: THREE.DoubleSide }),
  portal: new THREE.MeshBasicMaterial({ map: atlas.anim.portal, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
  lys: new THREE.MeshBasicMaterial({ map: atlas.tekstur, vertexColors: true, alphaTest: 0.5 }),   // lamper og krystaller (bliver ikke mørke om natten)
};
const verden = NY ? new NyVerden(gemt.frø, atlas, nyAtlas, nyMat, scene, MÅL, gcfg) : new Verden(gemt.frø, atlas, blokMat, scene, MÅL);
verden.animMat = animMat;
if (NY && cfg.hav) scene.add(nytHav(verden, cfg, nyMat, 0, 0, 0, 0, true));   // havet uden for verdenen
if (cfg.vand === "chokolade" && !NY) { animMat.vand.map = atlas.anim.chokolade; animMat.vand.opacity = 0.93; }   // Slikland: floden er af chokolade
verden.tyngde = TYNGDE;
// ---------- Uendelighedsverdenen: landet laves omkring barnet, søjle for søjle (uendelig.js) ----------
let landFrø = gemt.frø, indreLand = UENDELIG ? lavLand({ støj: lavStøj(landFrø), ID, BY: verden.BY, frø: landFrø, slags: SLAGS }) : null;
const land = UENDELIG ? {                         // sammen skiftes frøet ud, når serveren siger velkommen
  søjle: (cx, cz) => indreLand.søjle(cx, cz), årstid: (x, z) => indreLand.årstid(x, z), område: (x, z) => indreLand.område(x, z),
  højde: (x, z) => indreLand.højde(x, z), landsbyer: (x0, z0, x1, z1) => indreLand.landsbyer(x0, z0, x1, z1),
  frostSted: id => indreLand.frostSted(id), isøVed: (x, z) => indreLand.isøVed(x, z),
} : null;
function brugLandFrø(frø) {
  if (!UENDELIG || !Number.isFinite(frø) || frø === landFrø) return;
  landFrø = frø; indreLand = lavLand({ støj: lavStøj(frø), ID, BY: verden.BY, frø, slags: SLAGS });
}
const LAND_R = 7;                                 // så mange søjler ud kan man se (tågen skjuler resten)
let glemTid = 0;
const kort = UENDELIG ? new Kort({
  nøgle: SERVERLAND ? `broekraft-kort-${ONLINE_ID}` : FROST ? "broekraft-kort-frost" : "broekraft-kort-uendelig", frø: SERVERLAND ? ONLINE_ID : gemt.frø, BY: verden.BY, BLOKKE, hjem: { x: MIDT, z: MIDT },
  farve: id => atlas.farve(id)?.getHex(THREE.SRGBColorSpace) ?? 0,
  spiller: () => ({ x: sp.pos.x, z: sp.pos.z, yaw: sp.yaw }), mærker: kortMærker,
  egne: FROST ? FROSTBANER.map(b => `${b.ikon} ${b.tekst}`) : null,
}) : null;
function lavSøjle(cx, cz) { const data = land.søjle(cx, cz); verden.søjle(cx, cz, data); kort?.husk(cx, cz, data); }
// Det, kortet viser: hjemmet, spådamerne, butikken, stationerne, landsbyerne og ballonen
function kortMærker(x0, z0, x1, z1) {
  const m = [{ x: MIDT, z: MIDT, ikon: "🏡", altid: true }, { x: HJEMSTED.spådame.x, z: HJEMSTED.spådame.z, ikon: "🔮", altid: true },
    { x: HJEMSTED.butik.x, z: HJEMSTED.butik.z, ikon: "🛒", altid: true }];
  for (const b of BANER) for (let r = STATION_HVER; r <= BANELÆNGDE; r += STATION_HVER) m.push({ x: MIDT + b.dx * r, z: MIDT + b.dz * r, ikon: "🚉" });
  for (const l of land.landsbyer(x0, z0, x1, z1)) {
    m.push({ x: l.x, z: l.z, ikon: "🏘️" });
    const t = l.huse.find(h => h.telt); if (t) m.push({ x: t.x, z: t.z, ikon: "🔮" });
  }
  if (ballon) m.push({ x: ballon.pos.x, z: ballon.pos.z, ikon: "🎈", altid: true });
  if (frost) m.push(...frost.kortMærker(), ...isøerne.kortMærker());   // Frostlandet: isslottet, nordlyskrystallerne, raketterne og Isøerne
  return m;
}
function landOmkring(x, z, r) {                   // lav søjlerne tæt på med det samme
  const cx0 = Math.floor(x / 16), cz0 = Math.floor(z / 16);
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (!verden.hentet((cx0 + dx) * 16, (cz0 + dz) * 16)) lavSøjle(cx0 + dx, cz0 + dz);
}
function opdaterLand(dt) {
  const cx0 = Math.floor(sp.pos.x / 16), cz0 = Math.floor(sp.pos.z / 16);
  let n = 0;                                      // de nærmeste manglende søjler først — højst to pr. billede
  for (let r = 0; r <= LAND_R && n < 2; r++) for (let dx = -r; dx <= r && n < 2; dx++) for (let dz = -r; dz <= r && n < 2; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || verden.hentet((cx0 + dx) * 16, (cz0 + dz) * 16)) continue;
    lavSøjle(cx0 + dx, cz0 + dz); n++;
  }
  if ((glemTid -= dt) > 0) return;                // glem søjler langt væk en gang imellem (så hukommelsen ikke fyldes)
  glemTid = 2;
  const bredde = verden.BX >> 4;
  for (const k of [...verden.søjler.keys()]) {
    const cx = k % bredde, cz = Math.floor(k / bredde);
    if (Math.max(Math.abs(cx - cx0), Math.abs(cz - cz0)) > LAND_R + 2) verden.glemSøjle(cx, cz, true);
  }
}
if (UENDELIG) document.body.classList.add("uendelig");
if (UENDELIG && !ONLINE) {
  verden.indlæsÆndringer(gemt.ændringer);
  landOmkring(gemt.spiller?.[0] ?? MIDT, gemt.spiller?.[2] ?? MIDT, 2);
  verden.opdater(150);                            // byg det nærmeste med det samme
} else if (!ONLINE) {                             // alene: lav øen her. Sammen: serveren sender verdenen
  verden.generer(cfg.generer);
  lavHav(0, 0, VX, VZ);                           // før børnenes ændringer, så gamle kratere ikke bliver til hav
  verden.anvend(gemt.ændringer);
  if (NY) verden.målHøjde();                      // den nye grafik: hvor er det højeste — og alle lyskilderne?
  verden.bygOmkring(gemt.spiller?.[0] ?? VX / 2, gemt.spiller?.[2] ?? VZ / 2);   // tæt på først, resten lidt efter lidt
}

// ---------- Dag, aften og nat i alle verdener — og vejret i Den uendelige verden (dagnat.js) ----------
// Døgnet står på ☀️ dag (verdenens egen himmel), 🌇 aften eller 🌙 nat — eller 🔄 går rundt. Det huskes for hver verden.
// Sammen følger døgnet et fælles ur: serverens, når den kan (velkommen.nu), ellers tablettens eget ur, så alle har samme tid.
const DØGNNAVN = { dag: "☀️ Døgn: Dag", aften: "🌇 Døgn: Aften", nat: "🌙 Døgn: Nat", cyklus: "🔄 Døgn: Går rundt" };
const DØGNBESKED = { dag: "☀️ Nu er det dag", aften: "🌇 Nu er det aften", nat: "🌙 Nu er det nat — tænd lamperne!", cyklus: "🔄 Nu går døgnet rundt" };
let urForskel = 0;                                               // serverens ur minus tablettens (millisekunder)
const dagNat = new DagNat({
  scene, kamera, himmel, horisont: HORISONT, dæmpMat: NY ? [] : [blokMat, animMat.vand], lys: [halvlys, sollys], skyMat: skyer[0]?.material, U: nyU,
  årstid: () => (FROST ? "vinter" : UENDELIG ? land.årstid(Math.floor(sp.pos.x), Math.floor(sp.pos.z)) : "sommer"), lyd: { regn: Lyd.regn, torden: Lyd.torden },
  tid: gemt.dagTid, tilstand: DØGNTILSTANDE.includes(gemt.døgn) ? gemt.døgn : UENDELIG ? "cyklus" : "dag",
  ur: ONLINE ? () => Date.now() + urForskel : null, vejr: UENDELIG,
  solVises: !!cfg.sol || UENDELIG, solFarve: cfg.sol || null, solStr: cfg.solStr, solRetning: NY ? nyU.uSol.value : new THREE.Vector3(0.4, 0.55, -0.7),
  egenHimmel: (!cfg.sol && !UENDELIG) || cfg.stemning === "rum", ildfluer: cfg.stemning !== "rum" && !cfg.lavahav,
});

// ---------- Vand og lava flyder, ild breder sig (alene: her på tabletten — sammen: på serveren) ----------
const sim = ONLINE ? null : new Simulering({
  hent: (x, y, z) => verden.hent(x, y, z), sæt: (x, y, z, id) => verden.sæt(x, y, z, id), inde: (x, y, z) => verden.inde(x, y, z),
  højde: verden.BY, ildBreder: gemt.ildBreder !== false,
  tændTNT: (x, y, z) => tændTNT(x, y, z), lyd: (navn, x, y, z) => simLyd(navn, x, y, z),
});
if (sim) {
  verden.vedÆndring = (x, y, z) => { sim.blokÆndret(x, y, z); portalTjek(x, y, z); gemSnart(); };
  const lag = verden.BX * verden.BZ;                              // væk gemt vand, lava og ild én gang
  if (verden.data) for (let i = 0; i < verden.data.length; i++) {
    if (verden.data[i] >= ID.Vand && verden.data[i] <= ID.Ild) sim.blokÆndret(i % verden.BX, Math.floor(i / lag), Math.floor((i % lag) / verden.BX));
  }
}

// ---------- Spilleren ----------
const sp = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: cfg.startYaw ?? 0.6, pitch: -0.25, jord: false, flyver: false };
let ventPåJord = false;                          // online: jorden under en er ikke hentet endnu
// Slæden i Frostlandet kører barnet langt væk: stå i luften, til jorden er lavet — så lander man ovenpå
function flytTil(x, z, yaw) {
  sp.pos.set(x, verden.BY, z); sp.vel.set(0, 0, 0); ventPåJord = true;
  if (Number.isFinite(yaw)) { sp.yaw = yaw; sp.pitch = -0.15; }
  if (sp.flyver) skiftFlyv();
  gemSnart();
}
function startSted() {
  const x = Math.floor(verden.BX / 2), z = Math.floor(verden.BZ / 2);
  sp.vel.set(0, 0, 0);
  if (cfg.startPos) { sp.pos.set(...cfg.startPos(verden.BX, verden.BZ)); return; }   // en verden under jorden: start nede i hulen (mods/huler.js)
  if (!verden.hentet(x, z)) { sp.pos.set(x + 0.5, verden.BY, z + 0.5); ventPåJord = true; return; }
  sp.pos.set(x + 0.5, verden.topY(x, z) + 1, z + 0.5);
}
if (!ONLINE && Array.isArray(gemt.spiller) && gemt.spiller.every(Number.isFinite)) {
  const [x, y, z, yaw, pitch, fly] = gemt.spiller;
  sp.pos.set(x, y, z); sp.yaw = yaw; sp.pitch = pitch; sp.flyver = !!fly;
} else startSted();
if (!ONLINE) while (verden.kolliderer(sp.pos, B, HØJ) && sp.pos.y < verden.BY + 2) sp.pos.y += 1;
document.body.classList.toggle("flyver", sp.flyver);

function gem() {
  try {
    if (ONLINE) {                                  // verdenen gemmes på computeren — her kun hotbaren
      localStorage.setItem(GEM, JSON.stringify({ frø: gemt.frø, hotbar: gemt.hotbar, valgt: gemt.valgt, musik: gemt.musik, døgn: gemt.døgn, tnt: true, væske: true }));
      return;
    }
    gemt.ændringer = Object.fromEntries(verden.ændringer);
    gemt.dagTid = dagNat.tid;
    if (tog) gemt.tog = tog.tilstand;
    if (ballon) gemt.ballon = ballon.tilstand;
    gemt.spiller = [sp.pos.x, sp.pos.y, sp.pos.z, sp.yaw, sp.pitch, sp.flyver ? 1 : 0];
    localStorage.setItem(GEM, JSON.stringify(gemt));
  } catch (_) {}
}
let gemTimer = 0;
const gemSnart = () => { if (!gemTimer) gemTimer = setTimeout(() => { gemTimer = 0; gem(); }, 1500); };   // højst hvert 1,5 sekund
document.addEventListener("visibilitychange", () => { if (document.hidden) { gem(); Lyd.vindLyd(0); } });
window.addEventListener("pagehide", gem);

// ---------- Dyr ----------
const dyr = [];
const dyrDef = id => DYR.find(d => d.id === id) || DYR[0];
function nytDyr(def, x, y, z) {
  const d = new Dyr(def, verden, scene);
  d.pos.set(x, y, z);
  while (verden.kolliderer(d.pos, d.b, d.h) && d.pos.y < verden.BY) d.pos.y += 1;
  dyr.push(d);
  while (dyr.length > 30) dyr.shift().fjern();
  return d;
}
// Hvilke dyr bor her? I Uendelighedsverdenen afhænger det af årstiden
function dyrHer(x, z, i) {
  const ø = FROST && land.isøVed?.(x, z);                           // Isøerne: Toiletøen og Nisseøen har deres egne væsner
  const liste = ø?.dyr || (UENDELIG ? (FROST ? FROSTDYR : ÅRSTIDSDYR)[land.årstid(x, z)] || cfg.dyr : cfg.dyr);
  return dyrDef(liste[i % liste.length]);
}
const NATMONSTER = new Set([...Object.values(NATMONSTRE).flat(), ...Object.values(FROSTMONSTRE).flat()]);   // alle natmonstrene (uendelig.js)
const MONSTERTABEL = FROST ? FROSTMONSTRE : NATMONSTRE;
const iVandet = (x, z) => UENDELIG && !!verden.væske[verden.hent(x, verden.topY(x, z) + 1, z)];
// Sammen deles de vilde dyr også: min tablet styrer dem, jeg har lavet, og de andre ser dem (faelles.js).
// Højst otte pr. spiller (der er plads til 16 fælles ting), og de andres dyr tæt ved tæller med, så der ikke kommer dobbelt så mange.
const VILDMAKS = ONLINE ? Math.min(cfg.antal, 8) : cfg.antal;
const vildtHer = id => cfg.dyr.includes(id);
function vildtDyr(def, x, y, z) {
  const d = nytDyr(def, x, y, z);
  d.vild = true; del(d);
  return d;
}
function antalVilde() {                         // vilde dyr her: mine og (sammen) de andres tæt ved
  return dyr.filter(d => vildtHer(d.def.id) && !d.kæledyr).length + (ONLINE ? fælles.dyrNær(sp.pos, 48, vildtHer) : 0);
}
const mineVilde = () => dyr.filter(d => d.vild && vildtHer(d.def.id)).length;
function lavStartDyr(cx, cz, R = rng(gemt.frø + 99)) {
  for (let i = 0; i < cfg.antal; i++) {
    if (antalVilde() >= cfg.antal || mineVilde() >= VILDMAKS) return;
    const x = Math.floor(cx + (R() - 0.5) * 26), z = Math.floor(cz + (R() - 0.5) * 26);
    if (!verden.hentet(x, z) || !verden.inde(x, 0, z) || iVandet(x, z)) continue;
    const def = dyrHer(x, z, i);
    if (def.evne === "jæger") continue;                            // turbo-dinoerne kommer først senere — og langt væk
    vildtDyr(def, x + 0.5, verden.topY(x, z) + 1, z + 0.5);
  }
}
if (!ONLINE) lavStartDyr(UENDELIG ? sp.pos.x : VX / 2, UENDELIG ? sp.pos.z : VZ / 2);
let genfødTid = 6;
function genfød(dt) {                                            // nye zombier og spøgelser dukker op langt væk
  if (!cfg.genfød || (genfødTid -= dt) > 0) return;
  genfødTid = 5;
  if (UENDELIG) for (const d of [...dyr]) {                       // dyr langt væk går hjem (landet der bliver glemt)
    if (Math.hypot(d.pos.x - sp.pos.x, d.pos.z - sp.pos.z) > 120 && !d.holdt && !d.kæledyr) { d.fjern(); dyr.splice(dyr.indexOf(d), 1); }
  }
  if (UENDELIG) {                                                  // om natten kommer monstrene (efter årstiden) — ved solopgang bliver de til konfetti
    const monstre = dyr.filter(d => d.natmonster);                 // kun dem, natten har sendt ud (ikke dem fra æg)
    if (dagNat.dag) monstre.slice(0, 2).forEach(m => puf(m));
    else if (dagNat.nat && monstre.length + (ONLINE ? fælles.dyrNær(sp.pos, 48, id => NATMONSTER.has(id)) : 0) < 6) {
      const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 16;
      const x = Math.floor(sp.pos.x + Math.cos(a) * r), z = Math.floor(sp.pos.z + Math.sin(a) * r);
      const liste = MONSTERTABEL[land.årstid(x, z)] || MONSTERTABEL.hjem, def = dyrDef(liste[Math.floor(Math.random() * liste.length)]);
      if (verden.hentet(x, z) && !iVandet(x, z)) vildtDyr(def, x + 0.5, verden.topY(x, z) + 1 + (def.evne === "flyver" ? 3 : 0), z + 0.5).natmonster = true;
    }
  }
  if (antalVilde() >= cfg.antal || mineVilde() >= VILDMAKS) return;
  const nær = ONLINE || UENDELIG;                                  // store verdener: nye dyr dukker op omkring en
  for (let f = 0; f < 12; f++) {
    const x = nær ? Math.floor(sp.pos.x + (Math.random() - 0.5) * 50) : 2 + Math.floor(Math.random() * (verden.BX - 4));
    const z = nær ? Math.floor(sp.pos.z + (Math.random() - 0.5) * 50) : 2 + Math.floor(Math.random() * (verden.BZ - 4));
    if (iVandet(x, z)) continue;
    let def = dyrHer(x, z, Math.floor(Math.random() * 100));
    if (def.evne === "jæger" && dyr.filter(d => d.def.evne === "jæger").length >= 3) def = dyrDef(cfg.dyr[0]);   // højst tre dinoer ad gangen
    if (Math.hypot(x - sp.pos.x, z - sp.pos.z) < (def.evne === "jæger" ? 30 : 10) || !verden.inde(x, 0, z) || !verden.hentet(x, z)) continue;
    vildtDyr(def, x + 0.5, verden.topY(x, z) + 1, z + 0.5);
    return;
  }
}

// ---------- Hånden: den valgte blok, et dyre-æg, et værktøj eller hammeren ----------
// Hånden tegnes i sin egen lille scene oven på verdenen (så den aldrig stikker ind i en væg eller forsvinder i
// vandet) og har sit eget lys: et studielys oppefra til venstre, der får farven af lyset der, hvor man står —
// mørkt i en hule, varmt ved et bål, farvet ved en lampe og orange, når noget springer i luften.
const håndScene = new THREE.Scene();
const håndKamera = new THREE.PerspectiveCamera(70, 1, 0.01, 20);
const håndHimmel = new THREE.HemisphereLight("#ffffff", "#ffffff", 1.25);
const håndSol = new THREE.DirectionalLight("#ffffff", 2.2);
const håndFyld = new THREE.DirectionalLight("#ffffff", 0.5);                     // et svagt, køligt lys fra højre
håndSol.position.set(-0.6, 1, 0.75);
håndFyld.position.set(1, -0.2, 0.4);
håndScene.add(håndKamera, håndHimmel, håndSol, håndFyld);
const hånd = new THREE.Group();
håndKamera.add(hånd);
let håndModel = null, håndDele = null, håndBlok = null, håndNøgle = "", håndSlags = "", håndRekyl = 1, sving = 0, frem = 1;
const valgtTing = () => (gemt.valgt < 0 ? { hammer: true } : gemt.hotbar[gemt.valgt]);
const ægFarver = s => (s.æg === "?" ? ["#ffffff", "#ff7eb6"] : dyrDef(s.æg).æg);
function opdaterHånd() {
  if (håndModel) { hånd.remove(håndModel); håndModel.traverse(c => { if (c.isMesh) { c.geometry.dispose(); c.material.dispose(); } }); }
  const s = valgtTing(), værk = s.v ? VÆRKTØJ[s.v] : null;
  const nøgle = s.hammer ? "hammer" : s.v ? "v" + s.v : s.æg ? "æg" + s.æg : "b" + s.blok;
  if (nøgle !== håndNøgle) { håndNøgle = nøgle; frem = 0; }                     // noget nyt: det kommer op fra neden
  håndDele = null; håndBlok = null;
  håndSlags = værk?.våben ? "våben" : "";
  håndRekyl = { gevær: 0.55, maling: 0.5, bazooka: 1.3, atom: 1.5 }[værk?.våben] || 1;
  if (s.v || s.hammer) {
    håndDele = værktøjModel(s.hammer ? "hammer" : s.v);
    håndModel = håndDele.model;
  } else if (s.æg) {
    const [a, b] = ægFarver(s);
    håndModel = new THREE.Group();
    const æg = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), new THREE.MeshPhongMaterial({ color: a, shininess: 50, specular: 0x333333 }));
    æg.scale.set(0.75, 1, 0.75);
    håndModel.add(æg);
    for (const [x, y, z] of [[0.33, 0.2, 0.1], [-0.2, -0.1, 0.3], [0.1, -0.3, 0.3], [-0.3, 0.25, -0.1], [0.2, 0, -0.3]]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshPhongMaterial({ color: b, shininess: 50, specular: 0x333333 }));
      p.position.set(x, y, z); håndModel.add(p);
    }
    håndModel.rotation.set(0.15, 0.75, 0);
  } else {
    håndModel = atlas.blokMesh(s.blok);
    håndModel.rotation.set(0.15, 0.75, 0);
    if (!BLOKKE[s.blok]?.lyser) håndBlok = håndModel.material;                    // blokken har ikke sit eget lys: den følger lyset omkring en
    if (BLOKKE[s.blok]?.glas) Object.assign(håndModel.material, { alphaTest: 0.02, transparent: true, depthWrite: false });   // glas kan ses igennem
  }
  håndModel.scale.multiplyScalar(0.22);                                           // (en model kan selv være lidt mindre)
  håndModel.position.multiplyScalar(0.22);
  hånd.add(håndModel);
}

// Lyset der, hvor man står: dagslyset (mørkt under jorden og i huler), lyset fra lamper og bål tæt på — og glimtet
// fra et brag. Det måles lidt ad gangen og glider blødt over, så hånden ikke blinker, når man går forbi en fakkel.
const håndLys = new THREE.Color(1, 1, 1), håndLysMål = new THREE.Color(1, 1, 1), håndLysNu = new THREE.Color(1, 1, 1);
let håndLysT = 0;
function opdaterHåndLys(dt) {
  if ((håndLysT -= dt) <= 0) {
    håndLysT = 0.15;
    const p = kamera.position;
    if (NY && verden.lysHer) {
      const [himmel, sol, r, g, b] = verden.lysHer(p.x, p.y, p.z), bl = nyU.uBlokLys.value;
      håndLysMål.copy(nyU.uHimmelLys.value).lerp(nyU.uSolLys.value, 0.3 + 0.5 * sol).multiplyScalar(0.07 + 0.93 * himmel);
      const k = Math.min(1, Math.max(0.25, 1 - (håndLysMål.r * 0.3 + håndLysMål.g * 0.55 + håndLysMål.b * 0.15)));   // lamper betyder mest i mørke
      håndLysMål.r += bl.r * r * k; håndLysMål.g += bl.g * g * k; håndLysMål.b += bl.b * b * k;
    } else håndLysMål.setScalar(halvlys.intensity / (cfg.lys[2] || 1));            // den gamle grafik: kun dag og nat
  }
  håndLys.lerp(håndLysMål, 1 - Math.exp(-dt * 6));
  håndLysNu.copy(håndLys);
  if (NY && nyU.uBrag.value.w > 0) {                                                // et brag lyser hånden op, mens det brænder
    const B = nyU.uBrag.value, F = nyU.uBragFarve.value, p = kamera.position;
    const v = B.w / (1 + ((p.x - B.x) ** 2 + (p.y - B.y) ** 2 + (p.z - B.z) ** 2) * F.w);
    håndLysNu.r += F.x * v; håndLysNu.g += F.y * v; håndLysNu.b += F.z * v;
  }
  håndLysNu.r = Math.min(1.6, håndLysNu.r); håndLysNu.g = Math.min(1.6, håndLysNu.g); håndLysNu.b = Math.min(1.6, håndLysNu.b);
  håndHimmel.color.copy(håndLysNu); håndHimmel.groundColor.copy(håndLysNu).multiplyScalar(0.4);
  håndSol.color.copy(håndLysNu);
  håndFyld.color.copy(håndLysNu).multiply(KØLIG);
  if (håndBlok) håndBlok.color.setRGB(Math.min(1, håndLysNu.r), Math.min(1, håndLysNu.g), Math.min(1, håndLysNu.b));
}
const KØLIG = new THREE.Color(0.75, 0.88, 1.1);

// Tingen i hånden gynger, når man går, halter lidt efter, når man drejer, slår ned, når man hakker — og våbnene
// sparker bagud og op ved hvert skud. Når man vælger noget nyt, kommer det op fra neden.
let sidstYaw = 0, sidstPitch = 0;
const svaj = { x: 0, y: 0 };
function bevægHånd(dt, tid, bob) {
  const skud = sving === 1 && håndSlags === "våben";
  opdaterVærktøj(håndDele, tid, dt, skud);
  sving = Math.max(0, sving - dt * (håndSlags === "våben" ? 5 : 4));
  const s = håndSlags === "våben" ? 0 : Math.sin(sving * Math.PI), k = håndSlags === "våben" ? sving * sving * håndRekyl : 0;
  frem = Math.min(1, frem + dt * 4);
  const op = 1 - (1 - frem) ** 3;
  // drejer man hurtigt, halter tingen lidt bagefter (men højst et lille stykke)
  const dy = Math.atan2(Math.sin(sp.yaw - sidstYaw), Math.cos(sp.yaw - sidstYaw)), dp = sp.pitch - sidstPitch;
  sidstYaw = sp.yaw; sidstPitch = sp.pitch;
  const t = 1 - Math.exp(-dt * 10), fart = dt > 0 ? 1 / dt : 0;
  svaj.x += (Math.max(-0.07, Math.min(0.07, dy * fart * 0.018)) - svaj.x) * t;
  svaj.y += (Math.max(-0.07, Math.min(0.07, -dp * fart * 0.018)) - svaj.y) * t;
  const ånde = Math.sin(tid * 1.7) * 0.005;                                         // lidt åndedræt, når man står stille
  hånd.position.set(0.4 + Math.cos(gangFase * Math.PI * 2) * 0.012 + svaj.x, -0.36 + bob * 0.4 - s * 0.1 + svaj.y + ånde - (1 - op) * 0.35, -0.9 - s * 0.1 + k * 0.14);
  hånd.rotation.set(-s * 0.8 + k * 0.3 - (1 - op) * 0.6, svaj.x * 1.5, svaj.x * 0.6);
}

// Tegn hånden oven på verdenen: dybden ryddes først, så den aldrig forsvinder ind i en væg
function tegnHånd() {
  if (håndKamera.aspect !== kamera.aspect || håndKamera.fov !== kamera.fov) {
    håndKamera.aspect = kamera.aspect; håndKamera.fov = kamera.fov; håndKamera.updateProjectionMatrix();
  }
  renderer.autoClear = false;
  renderer.state.buffers.depth.setMask(true);
  renderer.clearDepth();
  renderer.render(håndScene, håndKamera);
  renderer.autoClear = true;
}

// ---------- Hak-markering og småstykker ----------
const markør = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: "#000000", transparent: true, opacity: 0.6 }));
const revne = new THREE.Mesh(new THREE.BoxGeometry(1.012, 1.012, 1.012), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0, depthWrite: false }));
markør.visible = revne.visible = false;
scene.add(markør, revne);

const STYK = 700, stykMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial(), STYK);
stykMesh.frustumCulled = false;
scene.add(stykMesh);
const styk = Array.from({ length: STYK }, () => ({ liv: 0 }));
let stykNr = 0, nyeFarver = false;
const dummy = new THREE.Object3D(), tmp = new THREE.Vector3();
// Et lille stykke der flyver: g = tyngde (negativ = stiger op som røg), str = størrelse
const brag = new Brag(scene, nyU);                                // ildkugler, trykbølger og lysglimt fra alle brag (brag.js)
const røg = new Røg(scene, verden, nyU || lavFælles(gcfg, lavSkyStøj()));   // røg fra ild, bål og fakler (roeg.js)
function partikel(x, y, z, farve, vx, vy, vz, liv, g = 1, str = 1) {
  const n = stykNr; stykNr = (stykNr + 1) % STYK;
  Object.assign(styk[n], { x, y, z, vx, vy, vz, liv, g, str });
  stykMesh.setColorAt(n, farve);
  nyeFarver = true;
}
function stykker(x, y, z, farve, antal = 16, fart = 4) {
  for (let i = 0; i < antal; i++) {
    partikel(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, z + (Math.random() - 0.5) * 0.6,
      farve.clone().multiplyScalar(0.8 + Math.random() * 0.4),
      (Math.random() - 0.5) * fart, 1 + Math.random() * fart, (Math.random() - 0.5) * fart, 0.6 + Math.random() * 0.4);
  }
}
function opdaterStykker(dt) {
  if (nyeFarver) { stykMesh.instanceColor.needsUpdate = true; nyeFarver = false; }
  for (let i = 0; i < STYK; i++) {
    const s = styk[i];
    if (s.liv > 0) {
      s.liv -= dt; s.vy -= 20 * s.g * (TYNGDE / 28) * dt;
      s.x += s.vx * dt; s.z += s.vz * dt;
      const ny = s.y + s.vy * dt;
      if (s.g > 0 && verden.erFast(Math.floor(s.x), Math.floor(ny), Math.floor(s.z))) { s.vy = 0; s.vx *= 0.8; s.vz *= 0.8; } else s.y = ny;
    }
    dummy.position.set(s.x || 0, s.y || 0, s.z || 0);
    dummy.scale.setScalar(s.liv > 0 ? Math.min(1, s.liv * 3) * s.str : 0);
    dummy.updateMatrix();
    stykMesh.setMatrixAt(i, dummy.matrix);
  }
  stykMesh.instanceMatrix.needsUpdate = true;
}

// ---------- Byg, fjern og dyr ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function stråleFra(x, y, medVæske = false) {
  ndc.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, kamera);
  return verden.stråle(ray.ray.origin, ray.ray.direction, RÆKKE + mods.kraft.række, medVæske);   // 🧩 længere arme som titan og med kameraet ude
}
function tilSkærm(p, dy = 0) {
  const v = tmp.set(p.x, p.y + dy, p.z).project(kamera);
  return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
}
const overlap = (x, y, z, p, b, h) => x + 1 > p.x - b && x < p.x + b && y + 1 > p.y && y < p.y + h && z + 1 > p.z - b && z < p.z + b;

// (somHammer: venstreklik med musen virker som hammeren, lige meget hvad man har i hånden)
function tryk(x, y, somHammer = false) {
  const valgt = somHammer ? { hammer: true } : valgtTing(), værk = valgt.v && VÆRKTØJ[valgt.v];
  const hit = stråleFra(x, y, !!valgt.hammer);
  if (tog?.kører) { tog.tryk(); return; }                                    // i toget: hvor skal det hen?
  if (ballon?.flyver) { ballon.brænd(); return; }                            // i ballonen: fyr op
  if (stenring?.føniks.rytter || guldslot?.føniks.rytter) return;            // på føniksens ryg: bare nyd turen
  if (!skyd.kører && EVENTYR) {
    if (eventyr?.tryk(ray) || landsbyboere?.tryk(ray) || stenJagt?.tryk(ray) || stenring?.tryk(ray) || guldslot?.tryk(ray)) { sving = 1; return; }
    const td = tog?.rammer(ray);
    if (td != null && (!hit || td < hit.t + 30)) { tog.tryk(); return; }
    const bd = ballon?.rammer(ray);
    if (bd != null && (!hit || bd < hit.t)) { ballon.tryk(); eventyr?.hændelse("ballon"); return; }
  } else if (stenJagt?.tryk(ray)) { sving = 1; return; }
  if (skyd.kører) {                                                          // i kampvognen skyder kanonen …
    if (skyd.kører.vand) vandkanon();                                        // … brandbilen sprøjter vand
    else if (skyd.kører.kælk) Lyd.slæde();                                   // … kælken ringer med bjælderne
    else if (skyd.kører.bil) Lyd.dyt();                                      // … og de andre biler dytter
    else if (skyd.kører.dyrDef) { Lyd.dyrLyd(skyd.kører.dyrDef.lyd); skyd.kører.hop(0.6); }   // … og dyret siger noget og hopper
    else skyd.kanon(ray.ray.direction.clone());
    return;
  }
  const kv = skyd.kampvognVed(ray.ray, RÆKKE + 4);                           // tryk på en grøn kampvogn eller en bil = stig ind
  const fremmedBil = fælles?.bilVed(ray.ray, RÆKKE + 4);                  // en andens bil: overtag den (faelles.js)
  if (fremmedBil && (!hit || fremmedBil.afst < hit.t) && (!kv || fremmedBil.afst < kv.afst)) { overtagBil(fremmedBil.ting); return; }
  if (kv && (!hit || kv.afst < hit.t)) {
    skyd.stigInd(kv.kv); Lyd.vælg();
    if (kv.kv.bil) del(kv.kv);                                               // online: de andre ser bilen køre
    const b = kv.kv, kør = mus ? "Kør med WASD" : "Kør med joysticket", ud = mus ? " · shift = stig ud" : "";
    if (b.kælk) { Lyd.slæde(); besked(`🛷 Du sidder på kælken! Find en bakke med sne — så suser den ned. ${mus ? "A/D" : "Joysticket"} styrer · ⬆ = hop${ud}`, 4500); return; }
    besked(!b.bil ? `Du sidder i kampvognen! ${kør}, og ${mus ? "klik" : "tryk"} for at skyde 🎯${ud}`
      : b.vand ? `${b.ikon} Du kører ${b.navn}! ${kør} · ${mus ? "klik" : "tryk"} for at sprøjte vand · ⬆ = sirene${ud}`
      : `${b.ikon} Du kører ${b.navn}! ${kør} · ⬆ = sirene · ${mus ? "klik" : "tryk"} = dyt${ud}`, 4500);
    return;
  }
  if (isøerne.tryk(ray, hit ? hit.t + 0.5 : Infinity)) { sving = 1; return; }      // 🚀 raketten til Isøerne — lige meget hvad man holder
  if (mods.tryk({ ray, hit, valgt, værk })) { sving = Math.max(sving, 0.6); return; }   // 🧩 et mod tog sig af trykket (mods.js)
  if (værk?.våben) { if (skyd.skydMod(værk.våben, kamera.position, ray.ray.direction)) sving = 1; return; }
  if (værk?.slange) { sprøjt(); return; }
  if (værk?.frost) { if (frost) { frost.stråle(); sving = Math.max(sving, 0.35); } else besked("❄️ Isstaven virker kun i Frostlandet", 2000); return; }
  if (værk?.fyrværkeri) { fyrTryk(valgt.v, hit); return; }
  if (værk?.tornado) { tornado.lav(hit, ray.ray); sving = 1; return; }          // 🌪️ en ny tornado
  if (værk?.bil) { sætBil(værk.bil, hit); return; }                              // 🚒 en bil, man kan køre i
  if (nytår.trykHjul(ray.ray)) { sving = 1; return; }                             // 🎡 stig ind i en gondol
  if (valgt.v === "tænder" && tornado.tændVed(ray.ray)) { sving = 1; return; }  // 🔥 tornadoen bliver til en ildtornado
  let bedst = null;
  for (const d of dyr) {
    const h = ray.intersectObject(d.model, true)[0];
    if (h && h.distance < RÆKKE + mods.kraft.række && (!bedst || h.distance < bedst.afst)) bedst = { d, afst: h.distance };   // 🧩 længere, når kameraet er ude
  }
  const fremmedDyr = fælles?.dyrVed(ray, RÆKKE);
  if (fremmedDyr && (!hit || fremmedDyr.afst < hit.t) && (!bedst || fremmedDyr.afst < bedst.afst)) { trykFremmedDyr(fremmedDyr.ting); return; }
  if (bedst && (!hit || bedst.afst < hit.t)) {
    if (bedst.d.frossen > 0 && frost) { frost.knas(bedst.d); return; }    // en isklods: knas!
    if (bedst.d.def.klap === "puf") { if (!slag(bedst.d)) { monsterVæk(bedst.d); puf(bedst.d); } return; }
    if (isøerne.trykDyr(bedst.d, () => fjernDyr(bedst.d))) return;    // 🚽 SKYL! · 🧝 fanget!
    eventyr?.hændelse("klap:" + bedst.d.def.id);
    if (bedst.d.def.ride) { rid(bedst.d); return; }                 // op på ryggen af ponyen, dragen eller dinoen
    bedst.d.klap();
    const p = tilSkærm(bedst.d.pos, bedst.d.h + 0.3);
    E.tekstPop(p.x, p.y, "❤️", { s: 50 });
    føljagt?.klappet(bedst.d);                                      // et enhjørningeføl følger med hjem
    return;
  }
  if (!hit) return;
  if (BLOKKE[hit.id].kiste) { eventyr?.visKiste(); sving = 1; return; }       // guldkisten: se alt dit guld
  if (BLOKKE[hit.id].sokkel) { besked("⭕ Stenringen: spørg spådamen 🔮 om de seks magiske sten!", 3500); return; }
  if (BLOKKE[hit.id].skat && EVENTYR && !valgt.hammer) { knus(hit, true); sving = 1; return; }   // skattekisten springer op
  if (BLOKKE[hit.id].knap) { atom.trykKnap(hit); sving = 1; return; }     // den røde knap: missilerne flyver efter en nedtælling
  if (BLOKKE[hit.id].ur) { nytår.trykUr(); sving = 1; return; }            // nytårsuret tæller ned
  if (BLOKKE[hit.id].raketTur) { nytår.raketTur(hit); sving = 1; return; } // flyv med kæmperaketten
  if (BLOKKE[hit.id].dør && !valgt.hammer) { skiftDør(hit); sving = 1; return; }   // døren går op eller i
  if (BLOKKE[hit.id].seng && !valgt.hammer) { søvn.tryk(hit); sving = 1; return; }  // 🛏️ sov til det bliver morgen
  if (valgt.hammer) {                                            // hammeren fjerner blokken med det samme
    if (BLOKKE[hit.id].fyrværkeri) { tændFyrkasse(hit); return; }        // fyrværkeri-kassen går i gang
    if (BLOKKE[hit.id].kanon) { affyrKanon(hit); return; }               // bum — kanonkuglen flyver
    if (BLOKKE[hit.id].droner) { startDroner(hit); return; }             // dronerne letter
    if (BLOKKE[hit.id].missil) { atom.tændMissil(hit); sving = 1; return; }   // missilet letter
    if (BLOKKE[hit.id].tnt || BLOKKE[hit.id].atom) { tændSprængstof(hit); sving = 1; return; }   // … men TNT og bomber bliver tændt!
    if (!BLOKKE[hit.id].uknuselig) { knus(hit, true); sving = 1; }
    return;
  }
  if (valgt.v) { brugVærktøj(valgt.v, hit); return; }
  sætBlok(hit);
}

// Et natmonster siger puf, fordi barnet trykkede eller ramte det: tæller med i spådamens opgave
function monsterVæk(d) { if (NATMONSTER.has(d.def.id)) eventyr?.hændelse("monster"); }
function fjernDyr(d) { d.fjern(); const i = dyr.indexOf(d); if (i >= 0) dyr.splice(i, 1); }
function puf(d) {                                                // zombier og spøgelser bliver til konfetti og en blomst
  if (d.def.id === "yeti") frost?.yetiVæk();                     // yetien hopper væk — nu kan man tage hans krystal
  const p = tilSkærm(d.pos, d.h * 0.6);
  E.konfetti(p.x, p.y, { antal: 40 });
  Lyd.puf();
  const x = Math.floor(d.pos.x), y = Math.floor(d.pos.y + 0.05), z = Math.floor(d.pos.z);
  if (verden.hent(x, y, z) === 0 && verden.fast[verden.hent(x, y - 1, z)]) {
    const blomst = Math.random() < 0.5 ? ID["Rød blomst"] : ID["Gul blomst"];
    if (ONLINE) net?.sæt(x, y, z, blomst); else { verden.sæt(x, y, z, blomst); gemSnart(); }
  }
  d.fjern();
  dyr.splice(dyr.indexOf(d), 1);
}

function sætBlok(hit) {
  const s = valgtTing();
  let tx = hit.x + hit.n[0], ty = hit.y + hit.n[1], tz = hit.z + hit.n[2];
  if (BLOKKE[hit.id].kryds) { tx = hit.x; ty = hit.y; tz = hit.z; }            // tryk på en blomst = byt den ud
  if (s.æg) { lavDyr(s, tx, ty, tz); return; }
  if (!verden.inde(tx, ty, tz)) return;
  const der = verden.hent(tx, ty, tz);
  if (der && !BLOKKE[der].kryds && !BLOKKE[der].væske) return;                 // man kan bygge ned i vand
  const b = BLOKKE[s.blok];
  if (b.kryds && !b.form && !verden.fast[verden.hent(tx, ty - 1, tz)]) return;  // blomster skal stå på noget (fakler må sidde på en væg)
  if (!b.kryds && (overlap(tx, ty, tz, sp.pos, B, HØJ) || dyr.some(d => overlap(tx, ty, tz, d.pos, d.b, d.h)))) return;
  if (mods.spørg("måSætte", false, s)) return;                                   // 🧩 fx Overlevelse: man har ikke flere af den blok
  if (ONLINE) net?.sæt(tx, ty, tz, s.blok);                                        // serveren bestemmer
  else verden.sæt(tx, ty, tz, s.blok);
  if (b.dør && verden.inde(tx, ty + 1, tz) && verden.hent(tx, ty + 1, tz) === 0 && !overlap(tx, ty + 1, tz, sp.pos, B, HØJ)) {
    if (ONLINE) net?.sæt(tx, ty + 1, tz, s.blok); else verden.sæt(tx, ty + 1, tz, s.blok);   // en dør er to blokke høj
  }
  Lyd.sæt(b.lyd);
  if (b.tnt && !tntTip) { tntTip = true; besked("Slå på TNT med 🔨 hammeren! 💥", 3500); }
  if (s.blok === ID.Spire) plantSpire(tx, ty, tz);
  mods.kald("sat", s, tx, ty, tz);
  if (eventyr) {                                                                 // spådamens opgaver: et tårn og en snemand
    let n = 1; while (n < 5 && verden.hent(tx, ty - n, tz) === s.blok) n++;
    if (n >= 5) eventyr.hændelse("tårn");
    if (s.blok === ID.Græskar && verden.hent(tx, ty - 1, tz) === ID.Sne && verden.hent(tx, ty - 2, tz) === ID.Sne) { eventyr.hændelse("snemand"); besked("⛄ En snemand!", 2500); }
    if (s.blok === ID.Snemursten) eventyr.hændelse("snemursten");             // Frostlandet: byg din egen igloo
  }
  sving = 1;
  gemSnart();
}

// ---------- Døre: tryk på en dør, så går den op eller i (begge halvdele, også hos de andre online) ----------
function skiftDør(hit) {
  const b = BLOKKE[hit.id], ny = ID[b.dør];
  if (ny == null) return;
  for (const dy of [-1, 0, 1]) {
    if (verden.hent(hit.x, hit.y + dy, hit.z) !== hit.id) continue;
    if (ONLINE) net?.sæt(hit.x, hit.y + dy, hit.z, ny); else verden.sæt(hit.x, hit.y + dy, hit.z, ny);
  }
  Lyd.dør(!b.åben);
  if (!ONLINE) gemSnart();
}

function lavDyr(s, x, y, z) {
  if (x < 0 || x >= verden.BX || z < 0 || z >= verden.BZ || y >= verden.BY) return;
  const def = s.æg === "?" ? DYR[Math.floor(Math.random() * DYR.length)] : dyrDef(s.æg);
  const d = nytDyr(def, x + 0.5, y + 0.01, z + 0.5);
  d.klapTid = 0.5; del(d);                                         // online: de andre ser også dyret
  Lyd.æg(); sving = 1;
  setTimeout(() => Lyd.dyrLyd(def.lyd), 350);
  const p = tilSkærm(d.pos, 0.5);
  E.konfetti(p.x, p.y, { antal: 24 });
  E.tekstPop(p.x, p.y - 40, def.navn, { s: 30 });
}

function knus(hit, hammer = false) {
  if (BLOKKE[hit.id].nordlys && frost?.vogter(hit)) return;                    // yetien passer på sin krystal
  if (BLOKKE[hit.id].dør) for (const dy of [-1, 1]) {                         // en dør går i stykker i begge halvdele
    if (verden.hent(hit.x, hit.y + dy, hit.z) !== hit.id) continue;
    if (ONLINE) net?.sæt(hit.x, hit.y + dy, hit.z, 0); else verden.sæt(hit.x, hit.y + dy, hit.z, 0);
  }
  const over = verden.hent(hit.x, hit.y + 1, hit.z);
  if (ONLINE) {
    net?.sæt(hit.x, hit.y, hit.z, 0);
    if (over && BLOKKE[over].kryds) net?.sæt(hit.x, hit.y + 1, hit.z, 0);
  } else {
    verden.sæt(hit.x, hit.y, hit.z, 0);
    if (over && BLOKKE[over].kryds) verden.sæt(hit.x, hit.y + 1, hit.z, 0);        // blomsten ovenpå ryger med
  }
  const b = BLOKKE[hit.id];
  if (eventyr && b.kryds && /blomst|Tulipan/.test(b.navn)) eventyr.hændelse("blomst");
  if (eventyr && hit.id === ID.Græskar) eventyr.hændelse("græskar");
  if (eventyr && hit.id === ID.Jordbær) eventyr.hændelse("jordbær");
  if (eventyr && hit.id === ID["Is i vaffel"]) { eventyr.hændelse("is"); Lyd.magi(); }   // mmm — en is fra isboden
  if (b.skat) skatFundet(hit);                                   // en skattekiste springer op!
  if (b.nordlys) frost?.fandtKrystal(hit);                       // Frostlandet: en nordlyskrystal flyver hjem til isslottet
  if (b.afgrøde) høstet(hit);                                    // hvede, gulerod eller solsikke
  if (b.dinoæg) klækÆg(hit);                                     // en dino-unge kommer ud
  if (b.væske || b.ild) {
    stænk(hit.x + 0.5, hit.y + 0.7, hit.z + 0.5, atlas.farve(hit.id));
    if (b.væske) Lyd.plask(); else Lyd.knitre();
  } else {
    stykker(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, atlas.farve(hit.id));
    if (hammer) Lyd.bank(b.lyd); else Lyd.knus(b.lyd);
  }
  mods.kald("knust", hit);
  gemSnart();
}

// ---------- Vand, lava og ild ----------
const VANDFARVE = new THREE.Color("#8fc4ff"), DAMP = new THREE.Color("#f2f2f2");
// Spandene hælder vand eller lava ud · tænderen sætter ild (eller tænder TNT)
function brugVærktøj(v, hit) {
  const b = BLOKKE[hit.id];
  if (v === "tænder" && b.fyrværkeri) { tændFyrkasse(hit); return; }
  if (v === "tænder" && b.kanon) { affyrKanon(hit); return; }
  if (v === "tænder" && b.droner) { startDroner(hit); return; }
  if (v === "tænder" && b.missil) { atom.tændMissil(hit); sving = 1; return; }
  if (v === "tænder" && cfg.undervand) { besked("Ild kan ikke brænde under vandet 🫧", 2500); return; }
  if (v === "tænder" && (b.tnt || b.atom)) { tændSprængstof(hit); sving = 1; return; }
  let tx = hit.x + hit.n[0], ty = hit.y + hit.n[1], tz = hit.z + hit.n[2];
  if (b.kryds) { tx = hit.x; ty = hit.y; tz = hit.z; }                         // en blomst eller ild bliver skiftet ud
  if (!verden.inde(tx, ty, tz)) return;
  if (v === "tænder" && tændPortal(tx, ty, tz)) return;                       // inde i en ramme af obsidian: portal!
  const der = verden.hent(tx, ty, tz), ny = v === "tænder" ? ID.Ild : VÆRKTØJ[v].blok;
  if (der === ny || (der && !BLOKKE[der].kryds && !BLOKKE[der].væske)) return;
  if (v === "tænder" && verden.væske[der]) return;                             // ild kan ikke brænde i vand og lava
  if (v !== "vand" && overlap(tx, ty, tz, sp.pos, B, HØJ)) return;            // ingen ild eller lava oven på sig selv
  if (ONLINE) net?.sæt(tx, ty, tz, ny); else verden.sæt(tx, ty, tz, ny);
  sving = 1;
  if (v === "tænder") { Lyd.tændIld(); stænk(tx + 0.5, ty + 0.3, tz + 0.5, ILD[1], 10); }
  else { Lyd.plask(); stænk(tx + 0.5, ty + 0.9, tz + 0.5, v === "vand" ? VANDFARVE : ILD[2], 12); }
  gemSnart();
}
// ---------- Bondegården: spirer gror af sig selv til hvede, gulerødder, solsikker eller græskar ----------
const AFGRØDER = [ID.Hvede, ID.Gulerod, ID.Solsikke, ID.Hvede, ID.Gulerod, ID.Græskar];
const GRØNNE = ["#4cb748", "#6ad05a", "#ffd23f"].map(f => new THREE.Color(f));
const spirer = [];
function plantSpire(x, y, z) { spirer.push({ x, y, z, t: 15 + Math.random() * 20 }); }
function opdaterSpirer(dt) {
  for (let i = spirer.length - 1; i >= 0; i--) {
    const s = spirer[i];
    if ((s.t -= dt) > 0) continue;
    spirer.splice(i, 1);
    if (verden.hent(s.x, s.y, s.z) !== ID.Spire) continue;                     // den er blevet fjernet
    sætHer(s.x, s.y, s.z, AFGRØDER[Math.floor(Math.random() * AFGRØDER.length)]);
    for (let k = 0; k < 10; k++) partikel(s.x + 0.5, s.y + 0.4, s.z + 0.5, GRØNNE[k % 3], (Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2, 0.7, 0.6, 0.8);
    Lyd.groet(Math.hypot(s.x - sp.pos.x, s.z - sp.pos.z));
  }
}
function høstet({ x, y, z }) {
  nyePoint(1);
  for (let k = 0; k < 12; k++) partikel(x + 0.5, y + 0.5, z + 0.5, GRØNNE[k % 3], (Math.random() - 0.5) * 3, 3 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.8, 1, 0.9);
}
if (!ONLINE && verden.data) for (let i = 0; i < verden.data.length; i++) if (verden.data[i] === ID.Spire) {   // spirer fra sidst gror videre
  const lag = verden.BX * verden.BZ;
  plantSpire(i % verden.BX, Math.floor(i / lag), Math.floor((i % lag) / verden.BX));
}

// ---------- NUKE-banen: atombomber, missiler og svampeskyer (atom.js) ----------
// Et kæmpe glimt, en trykbølge og en svampesky. Himlen gløder orange et stykke tid, og krateret får aske,
// lysende slim og små flammer i bunden. Ingen kommer til skade: zombierne bliver til konfetti,
// og alle andre bliver bare blæst lidt væk. slags: "mini" (atomkasteren), "atom" eller "kæmpe".
function atomEksplosion(cx, cy, cz, kunVis, slags = "atom", fremmed = false) {
  const S = STØRRELSE[slags] || STØRRELSE.atom, afst = Math.hypot(cx - sp.pos.x, cz - sp.pos.z);
  if (!fremmed) delEffekt("svampesky", { x: cx, y: cy, z: cz, str: slags });   // sammen: de andre ser også svampeskyen
  if (!kunVis) eksploder(cx, cy, cz, S.R); else bragEffekt(cx, cy, cz, S.R);
  if (!kunVis && !ONLINE) atomKrater(cx, cy, cz, S.R);
  atom.svampesky(cx, cy - 0.5, cz, S.sky);
  if (slags !== "mini") { E.flash("#ffffff"); himmelBlink(new THREE.Color("#fff6d0"), 3); }
  himmelGlød = Math.min(1.3, himmelGlød + S.sky * 0.8);
  rystelse = Math.min(2.4, rystelse + Math.max(0.3, 2 * S.sky - afst / 40));
  Lyd.atomBrag(afst, S.sky);
}
// Atomkasteren: en lille atomsprængning (sammen: serveren sprænger, og svampeskyen vises her)
function miniAtom(x, y, z) {
  if (ONLINE) { net?.brag(x, y, z, "mini"); atomEksplosion(x, y, z, true, "mini"); } else atomEksplosion(x, y, z, false, "mini");
}
// Krateret: aske i bunden, lysende slim i midten og små flammer — og grønt lys, der stiger op et stykke tid
const kraterGlød = [];
function atomKrater(cx, cy, cz, R) {
  for (let x = Math.floor(cx - R); x <= cx + R; x++) for (let z = Math.floor(cz - R); z <= cz + R; z++) {
    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (d > R * 0.95 || !verden.inde(x, 0, z)) continue;
    const y = verden.topY(x, z), id = verden.hent(x, y, z);
    if (!id || BLOKKE[id].uknuselig || BLOKKE[id].væske || y > cy) continue;
    const k = Math.random();
    if (d < R * 0.35 && k < 0.3) verden.sæt(x, y, z, ID.Atomslim);
    else if (k < 0.55) verden.sæt(x, y, z, ID.Aske);
    else if (k > 0.97 && !verden.hent(x, y + 1, z)) verden.sæt(x, y + 1, z, ID.Ild);
  }
  kraterGlød.push({ x: cx, z: cz, r: R, t: 14 });
}
function opdaterKraterGlød(dt) {
  for (let i = kraterGlød.length - 1; i >= 0; i--) {
    const k = kraterGlød[i];
    if ((k.t -= dt) <= 0) { kraterGlød.splice(i, 1); continue; }
    if (Math.abs(k.x - sp.pos.x) > 60 || Math.abs(k.z - sp.pos.z) > 60 || Math.random() > dt * 14) continue;
    const v = Math.random() * Math.PI * 2, r = Math.random() * k.r * 0.7, x = k.x + Math.cos(v) * r, z = k.z + Math.sin(v) * r;
    partikel(x, verden.topY(Math.floor(x), Math.floor(z)) + 1.1, z, GRØNGLØD[Math.floor(Math.random() * 3)],
      (Math.random() - 0.5) * 0.4, 0.8 + Math.random(), (Math.random() - 0.5) * 0.4, 1.6, -0.05, 1.1);
  }
}
// Himlen gløder orange efter et brag og falmer langsomt tilbage
let himmelGlød = 0, glødVist = false;
function opdaterHimmelGlød(dt) {
  if (himmelGlød <= 0 && !glødVist) return;
  himmelGlød = Math.max(0, himmelGlød - dt * 0.12);
  const k = Math.min(1, himmelGlød);
  dagNat.bragGlød = k;                                            // dagnat.js farver himlen og tågen hvert billede
  glødVist = k > 0;
}
// Damp fra atomkraftværkets køletårne (cfg.atomtårne) og røg fra fabriksskorstene (cfg.skorstene)
const DAMPHVID = new THREE.Color("#f4f4f2");
const køletårne = [
  ...(cfg.atomtårne ? cfg.atomtårne(VX, VZ).map(([x, z]) => ({ x, z, y: null, t: 0, dx: 5, r: 3.5, str: 5 })) : []),   // toppen af tårnet er 5 til siden
  ...(cfg.skorstene ? cfg.skorstene(VX, VZ).map(([x, z]) => ({ x, z, y: null, t: 0, dx: 0, r: 0.6, str: 2.5 })) : []),   // en smal skorsten
];
function opdaterDamp(dt) {
  for (const k of køletårne) {
    if (Math.abs(k.x - sp.pos.x) > 110 || Math.abs(k.z - sp.pos.z) > 110 || !verden.hentet(k.x, k.z) || (k.t -= dt) > 0) continue;
    k.t = 0.16;
    if (k.y === null || Math.random() < 0.02) k.y = verden.topY(k.x + k.dx, k.z) + 1;   // toppen af tårnet
    const v = Math.random() * Math.PI * 2, r = Math.random() * k.r;
    partikel(k.x + 0.5 + Math.cos(v) * r, k.y, k.z + 0.5 + Math.sin(v) * r, DAMPHVID, (Math.random() - 0.5) * 0.6, 1.4 + Math.random() * 0.8,
      (Math.random() - 0.5) * 0.6 + 0.3, k.str + Math.random() * 2, -0.02, 14 + Math.random() * 10);
  }
}
// Store tal midt på skærmen, når en bombe eller den røde knap tæller ned
let talTimer = 0;
function visTal(n) {
  const el = $("nedtælling");
  clearTimeout(talTimer);
  el.textContent = n; el.classList.remove("vis"); void el.offsetWidth; el.classList.add("vis");
  talTimer = setTimeout(() => el.classList.remove("vis"), 950);
}
// Store dyr skal have flere tryk, før de siger puf (Kæmpezombien) — svarer true, hvis dyret klarede den
function slag(d) {
  if (!d.def.slag) return false;
  d.slag = (d.slag ?? d.def.slag) - 1;
  if (d.slag <= 0) return false;
  d.klap();
  for (let i = 0; i < 14; i++) partikel(d.pos.x, d.pos.y + d.h, d.pos.z, GRØNGLØD[i % 3], (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4, 0.7, 0.8, 1);
  return true;
}
// Dyr med glød drysser små gnister: true = grønne (NUKE-banen), "ild" = orange (føniksen)
const GRØNGLØD = ["#8aff5a", "#c8ff7a", "#5aff3a"].map(f => new THREE.Color(f));
let gløddyrT = 0;
function opdaterGløddyr(dt) {
  if ((gløddyrT -= dt) > 0) return;
  gløddyrT = 0.18;
  for (const d of dyr) if (d.def.glød && Math.abs(d.pos.x - sp.pos.x) < 30 && Math.abs(d.pos.z - sp.pos.z) < 30)
    partikel(d.pos.x + (Math.random() - 0.5) * 0.6, d.pos.y + Math.random() * d.h, d.pos.z + (Math.random() - 0.5) * 0.6, (d.def.glød === "ild" ? ILD : GRØNGLØD)[Math.floor(Math.random() * 3)],
      (Math.random() - 0.5) * 0.5, 0.6 + Math.random() * 0.6, (Math.random() - 0.5) * 0.5, 0.9, -0.05, 0.7);
}
// Inde i tornadoen: skærmen hvirvler grå eller orange
let slørNu = "";
function tornadoSlør(til, ild = 0) {
  const nyt = til ? (ild > 0.5 ? "ild" : "støv") : "";
  if (nyt === slørNu) return;                                     // kun når det skifter
  slørNu = nyt;
  const el = $("tornadoSlør");
  el.classList.toggle("aktiv", til);
  if (til) el.style.setProperty("--tf", nyt === "ild" ? "rgba(255,110,30,.5)" : "rgba(140,125,110,.5)");
}

// ---------- Dinodalen: dino-æg, der klækkes, og en vulkan, der ryger og af og til går i udbrud (kun pynt) ----------
function klækÆg({ x, y, z }) {
  const d = nytDyr(dyrDef("dinounge"), x + 0.5, y + 0.01, z + 0.5);
  d.klapTid = 0.5; d.vel.y = 5; del(d);
  Lyd.æg(); setTimeout(() => Lyd.dyrLyd("pip"), 350);
  nyePoint(2);
  const p = tilSkærm({ x: x + 0.5, y: y + 0.8, z: z + 0.5 }); E.konfetti(p.x, p.y, { antal: 36 });
  besked("🦕 En dino-unge kom ud af ægget!", 2600);
}
const VULKAN = cfg.vulkan ? cfg.vulkan(VX, VZ) : null;
let vulkanT = 20, udbrud = 0, vulkanRøgT = 0;
function opdaterVulkan(dt) {
  if (!VULKAN) return;
  const [vx, vz] = VULKAN, x = vx + 0.5, z = vz + 0.5, y = verden.topY(vx, vz) + 1.5, afst = Math.hypot(x - sp.pos.x, z - sp.pos.z);
  if (afst > 110) return;
  if ((vulkanRøgT -= dt) <= 0) {                                   // røgen stiger hele tiden
    vulkanRøgT = udbrud > 0 ? 0.03 : 0.14;
    partikel(x + (Math.random() - 0.5) * 3, y + 1, z + (Math.random() - 0.5) * 3, RØGMØRK, (Math.random() - 0.5) * 0.8, 3 + Math.random() * 2, (Math.random() - 0.5) * 0.8, 4, -0.1, 7);
  }
  if ((vulkanT -= dt) <= 0) { vulkanT = 30 + Math.random() * 25; udbrud = 3; Lyd.vulkan(afst); if (afst < 40) rystelse = Math.max(rystelse, 0.4); }
  if (udbrud > 0) {                                                // gnister og lavaklatter skydes op
    udbrud -= dt;
    for (let i = 0; i < 4; i++) partikel(x + (Math.random() - 0.5) * 2, y, z + (Math.random() - 0.5) * 2, ILD[Math.floor(Math.random() * ILD.length)],
      (Math.random() - 0.5) * 9, 12 + Math.random() * 10, (Math.random() - 0.5) * 9, 2 + Math.random(), 0.6, 2.2);
  }
}

// ---------- Piratøen: skattekister fulde af guld, og kanoner der skyder kanonkugler ud over vandet ----------
const GULDMØNT = ["#ffd23f", "#f5c542", "#fff3b0"].map(f => new THREE.Color(f));
function skatFundet({ x, y, z }) {
  for (let i = 0; i < 40; i++) partikel(x + 0.5, y + 0.6, z + 0.5, GULDMØNT[i % 3], (Math.random() - 0.5) * 5, 5 + Math.random() * 5,
    (Math.random() - 0.5) * 5, 1.4 + Math.random() * 0.6, 1, 1.3);
  Lyd.skat(); nyePoint(3);
  const p = tilSkærm({ x: x + 0.5, y: y + 1, z: z + 0.5 }); E.konfetti(p.x, p.y, { antal: 40 });
  besked("💰 Du fandt en skat!", 3000);
  if (eventyr) { eventyr.fåGuld(5); eventyr.hændelse("kiste"); }                  // Den uendelige verden: 5 guld i kisten
}
const kugleGeo = new THREE.SphereGeometry(0.22, 10, 8), kugleMat = new THREE.MeshLambertMaterial({ color: "#26262a" });
const kugler = [];
function affyrKanon({ x, y, z }) {
  const r = new THREE.Vector3(); kamera.getWorldDirection(r); r.y = 0; r.normalize();
  const m = new THREE.Mesh(kugleGeo, kugleMat);
  m.position.set(x + 0.5 + r.x * 0.9, y + 0.8, z + 0.5 + r.z * 0.9);
  scene.add(m);
  kugler.push({ m, v: new THREE.Vector3(r.x * 15, 7, r.z * 15), liv: 6 });
  Lyd.kanonSkud(); sving = 1; rystelse = Math.max(rystelse, 0.25);
  for (let i = 0; i < 14; i++) partikel(m.position.x, m.position.y, m.position.z, RØG, r.x * 2 + (Math.random() - 0.5) * 2, 1 + Math.random(), r.z * 2 + (Math.random() - 0.5) * 2, 1.2, -0.1, 2.6);
}
function opdaterKugler(dt) {
  for (const k of [...kugler]) {
    k.v.y -= TYNGDE * 0.6 * dt; k.m.position.addScaledVector(k.v, dt); k.liv -= dt;
    const p = k.m.position, x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z);
    const iVand = (p.y < HAV && erHav(p.x, p.z)) || verden.væske[verden.hent(x, y, z)] === "vand";
    if (!iVand && !verden.erFast(x, y, z) && k.liv > 0) continue;
    const afst = Math.hypot(p.x - sp.pos.x, p.z - sp.pos.z);
    if (iVand) { stænk(p.x, Math.max(p.y, HAV), p.z, VANDFARVE, 26); Lyd.plask(afst); }
    else { stykker(p.x, p.y, p.z, RØG, 12, 5); Lyd.fyrBrag(afst); }
    scene.remove(k.m); kugler.splice(kugler.indexOf(k), 1);
  }
}

// ---------- Brandslangen: en stråle vand, der slukker ild, gør lava til sten og får dyrene til at hoppe ----------
const SPRØJT = new THREE.Color("#e6f4ff"), KANONVAND = ["#3a8ae8", "#e6f4ff", "#1f6ad0"].map(f => new THREE.Color(f));
let sprøjtLyd = 0, tssLyd = 0;
// (stor = brandbilens vandkanon: længere, bredere og mere vand — fra og r er mundstykket og retningen)
function sprøjt(fra, r, stor = false) {
  if (!fra) {                                                     // brandslangen i hånden
    sving = Math.max(sving, 0.35);
    r = new THREE.Vector3(); kamera.getWorldDirection(r);
    fra = kamera.position.clone().addScaledVector(r, 0.7); fra.y -= 0.3;
  }
  const fart = stor ? 19 : 11, spred = stor ? 2.2 : 1.6, rækkevidde = stor ? 18 : 10, b = stor ? 1.2 : 0.7;
  for (let i = 0; i < (stor ? 30 : 16); i++) {
    const f = fart + Math.random() * 4;
    partikel(fra.x, fra.y, fra.z, stor ? KANONVAND[i % 3] : i % 3 ? VANDFARVE : SPRØJT, r.x * f + (Math.random() - 0.5) * spred, r.y * f + 1.5 + (Math.random() - 0.5) * spred,
      r.z * f + (Math.random() - 0.5) * spred, (0.55 + Math.random() * 0.35) * (stor ? 1.2 : 1), stor ? 0.7 : 1.1, stor ? 2.6 + Math.random() * 1.4 : 0.65);
  }
  if (tid - sprøjtLyd > 0.2) { sprøjtLyd = tid; Lyd.sprøjt(); }
  let damp = false;
  const set = new Set(), fald = stor ? 0.006 : 0.012;
  for (let t = 0.8; t <= rækkevidde; t += 0.5) {                  // gå hen ad strålen og se, hvad den rammer
    const px = fra.x + r.x * t, py = fra.y + r.y * t - fald * t * t, pz = fra.z + r.z * t;
    let ramt = false;
    for (const [ox, oy, oz] of [[0, 0, 0], [b, 0, 0], [-b, 0, 0], [0, b, 0], [0, -b, 0], [0, 0, b], [0, 0, -b]]) {
      const x = Math.floor(px + ox), y = Math.floor(py + oy), z = Math.floor(pz + oz), k = `${x},${y},${z}`;
      if (set.has(k)) continue;
      set.add(k);
      const id = verden.hent(x, y, z);
      if (id === ID.Ild) { sætHer(x, y, z, 0); brand?.sprøjtet(x, y, z); dampSky(x, y, z); damp = true; }
      else if (id === ID.Lava) { sætHer(x, y, z, ID.Obsidian); dampSky(x, y, z); damp = true; }
      else if (verden.væske[id] === "lava") { sætHer(x, y, z, ID.Sten); dampSky(x, y, z); damp = true; }
      if (!ox && !oy && !oz && verden.fast[id]) ramt = true;
    }
    if (ramt) break;
  }
  if (damp && tid - tssLyd > 0.35) { tssLyd = tid; Lyd.tss(); }
  tornado.sprøjt(fra, r, rækkevidde + 1, stor ? 0.1 : 0.07);      // vandet slukker ildtornadoer
  for (const d of dyr) {                                          // dyrene bliver våde og hopper
    tmp.copy(d.pos).sub(fra);
    const t = tmp.dot(r);
    if (t > 0.5 && t < rækkevidde - 1 && tmp.addScaledVector(r, -t).length() < 1.3 + b - 0.7 && !(d.vådT > tid)) { d.vådT = tid + 1; d.klap(); }
  }
}
// Brandbilens vandkanon: den drejer derhen, man kigger, og sprøjter en stor stråle vand
function vandkanon() {
  const kv = skyd.kører, r = new THREE.Vector3(); kamera.getWorldDirection(r);
  r.y += 0.06; r.normalize();
  kv.sigt(Math.atan2(r.x, r.z), 1, 100);
  sprøjt(kv.munding().pos, r, true);
}
function dampSky(x, y, z) {
  for (let i = 0; i < 6; i++) partikel(x + Math.random(), y + 0.5, z + Math.random(), DAMP, Math.random() - 0.5, 1.5 + Math.random(), Math.random() - 0.5, 1.1, -0.08, 2.2);
}
// Dråber eller gnister der springer op
function stænk(x, y, z, farve, antal = 10) {
  for (let i = 0; i < antal; i++) partikel(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6, farve,
    (Math.random() - 0.5) * 3, 2 + Math.random() * 3, (Math.random() - 0.5) * 3, 0.5 + Math.random() * 0.3, 0.8, 0.8);
}
// Lyde fra simuleringen (og fra serveren, når man spiller sammen)
let knitreTid = 0;
function simLyd(navn, x, y, z) {
  const afst = Math.hypot(sp.pos.x - x - 0.5, sp.pos.y - y, sp.pos.z - z - 0.5);
  if (navn === "tss") {                                                         // lava + vand = sten og damp
    Lyd.tss(afst);
    for (let i = 0; i < 8; i++) partikel(x + Math.random(), y + 1, z + Math.random(), DAMP, Math.random() - 0.5, 1.5 + Math.random(), Math.random() - 0.5, 1.2, -0.08, 2.4);
  } else if (navn === "knitre" && tid - knitreTid > 0.3) { knitreTid = tid; Lyd.knitre(afst); }
}
// Gnister og røg fra ilden og bobler der springer op af lavaen — kun tæt på spilleren
let glødT = 0;
function opdaterGløder(dt) {
  if ((glødT -= dt) > 0) return;
  glødT = 0.05;
  const px = sp.pos.x, pz = sp.pos.z;
  for (const [nøgle, g] of verden.gløder) {
    const [cx, , cz] = nøgle.split(",").map(Number);
    if (Math.abs(cx * 16 + 8 - px) > 40 || Math.abs(cz * 16 + 8 - pz) > 40) continue;
    if (g.ild.length && Math.random() < 0.6) {
      const [x, y, z] = g.ild[Math.floor(Math.random() * g.ild.length)];
      partikel(x + Math.random(), y + 0.8, z + Math.random(), ILD[Math.floor(Math.random() * 3)], (Math.random() - 0.5) * 0.6, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 0.6, 0.6, -0.05, 0.7);
      if (Math.random() < 0.04) simLyd("knitre", x, y, z);           // (røgen kommer fra roeg.js)
    }
    if (g.portal?.length && Math.random() < 0.5) {
      const [x, y, z] = g.portal[Math.floor(Math.random() * g.portal.length)];
      partikel(x + Math.random(), y + Math.random(), z + Math.random(), PORTALLILLA[Math.floor(Math.random() * PORTALLILLA.length)],
        (Math.random() - 0.5) * 0.8, 0.2 + Math.random() * 0.8, (Math.random() - 0.5) * 0.8, 1.1, -0.08, 0.7);
      if (Math.random() < 0.02) Lyd.portalSummen(Math.hypot(x - px, z - pz));
    }
    if (g.lava.length && Math.random() < 0.15) {
      const [x, y, z] = g.lava[Math.floor(Math.random() * g.lava.length)];
      for (let i = 0; i < 3; i++) partikel(x + 0.3 + Math.random() * 0.4, y + 0.9, z + 0.3 + Math.random() * 0.4, ILD[i + 1], (Math.random() - 0.5) * 1.5, 2.5 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 0.7, 0.7, 0.8);
      if (Math.random() < 0.3) Lyd.blub(Math.hypot(x - px, z - pz));
    }
  }
}
// Lava og ild: man hopper blødt op og baglæns ud af det og kommer ikke til skade
let varmeTid = 0;
function tjekVarme(fod, krop, dt) {
  varmeTid -= dt;
  if (UENDELIG && stenring?.har("ild")) return;                   // Ildstenen: lava og ild er ikke varme
  const hed = id => verden.væske[id] === "lava" || !!BLOKKE[id]?.ild;
  const iLavahav = cfg.lavahav && !sp.flyver && sp.pos.y < HAV + 0.3 && erHav(sp.pos.x, sp.pos.z);          // havet i Underverdenen er lava
  if (varmeTid > 0 || !(hed(fod) || hed(krop) || iLavahav)) return;
  varmeTid = 0.9;
  sp.vel.set(Math.sin(sp.yaw) * 5, 10, Math.cos(sp.yaw) * 5);
  sp.jord = false;
  Lyd.av(); mods.kald("varme");
  for (let i = 0; i < 12; i++) partikel(sp.pos.x, sp.pos.y + 0.3, sp.pos.z, ILD[i % ILD.length], (Math.random() - 0.5) * 3, 2 + Math.random() * 3, (Math.random() - 0.5) * 3, 0.5, -0.1, 1.4);
}
// De levende teksturer: vandet glider, lavaen gløder, ilden blafrer
function animerVæsker() {
  if (NY) {                                                      // den nye grafik: shaderne får tiden og tågen
    nyU.uTid.value = tid;
    animerMaterialer(nyMat, atlas.anim, tid);
    nyMat.portal.uniforms.uOpacitet.value = 0.78 + Math.sin(tid * 3) * 0.08;
    nyU.uTaageNaer.value = scene.fog.near; nyU.uTaageFjern.value = scene.fog.far * 1.15;
    return;
  }
  atlas.anim.vand.offset.set(tid * 0.07, tid * 0.18);
  atlas.anim.chokolade.offset.set(tid * 0.05, tid * 0.12);
  atlas.anim.lava.offset.set(tid * 0.03, tid * 0.06);
  atlas.anim.ild.offset.y = (Math.floor(tid * 9) % atlas.anim.rammer) / atlas.anim.rammer;
  animMat.lava.color.setScalar(0.9 + Math.sin(tid * 2.2) * 0.1);
  atlas.anim.portal.offset.set(tid * 0.15, (Math.floor(tid * 8) % atlas.anim.portalRammer) / atlas.anim.portalRammer);
  animMat.portal.opacity = 0.78 + Math.sin(tid * 3) * 0.08;
}

// ---------- Portalen: byg en ramme af obsidian, tænd den med 🔥 — og gå ind i den ----------
// Hullet i rammen fyldes med lilla portal. Står man i den lidt, kan man vælge en anden verden,
// og man kommer ud af en portal dér (der bygges en, hvis der ikke er nogen). Går rammen i stykker, slukker portalen.
const PORTAL_MAKS = 120, REJSETID = 1.5;
const PORTALLILLA = ["#b36bff", "#d9a8ff", "#7a2fd6", "#f4e4ff"].map(f => new THREE.Color(f));
const NABO6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// Sammen: portalens blokke sendes lidt ad gangen, for serveren tager højst 20 blokke i sekundet fra hver
const netKø = [];
let netKøT = 0;
const sætHer = (x, y, z, id) => {
  if (!ONLINE) { verden.sæt(x, y, z, id); return; }
  if (!netKø.some(k => k[0] === x && k[1] === y && k[2] === z && k[3] === id)) netKø.push([x, y, z, id]);
};
function sendKø(dt) {
  netKøT = Math.max(0, netKøT - dt);
  if (!netKø.length || !net || netKøT > 0) return;
  net.sæt(...netKø.shift()); netKøT = 0.08;
}
let portalTid = 0, portalVent = true, ankomstSlør = 0, portalTip = false, brydes = false;

// Find det lukkede hul i en ramme omkring (x, y, z) — på langs af x eller af z.
// Siderne og toppen skal være obsidian; bunden må være alt, man kan stå på (så er det lettere for de små).
function findPortalHul(x, y, z) {
  const tom = id => id === 0 || id === ID.Ild;
  if (!tom(verden.hent(x, y, z))) return null;
  for (const langsX of [true, false]) {
    const hul = new Map([[`${x},${y},${z}`, [x, y, z]]]), kø = [[x, y, z]];
    let ok = true;
    while (ok && kø.length) {
      const [a, b, c] = kø.pop();
      for (const [dh, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = langsX ? [a + dh, b + dy, c] : [a, b + dy, c + dh], k = p.join(",");
        if (hul.has(k)) continue;
        if (!verden.inde(...p)) { ok = false; break; }
        const id = verden.hent(...p);
        if (tom(id)) { hul.set(k, p); kø.push(p); if (hul.size > PORTAL_MAKS) { ok = false; break; } }
        else if (id !== ID.Obsidian && !(dy === -1 && verden.fast[id])) { ok = false; break; }
      }
    }
    const højNok = [...hul.values()].some(([a, b, c]) => hul.has(`${a},${b + 1},${c}`));   // mindst to blokke højt
    if (ok && højNok) return [...hul.values()];
  }
  return null;
}
function tændPortal(x, y, z) {
  const hul = findPortalHul(x, y, z);
  if (!hul) return false;
  for (const [a, b, c] of hul) sætHer(a, b, c, ID.Portal);
  Lyd.portalTænd(); sving = 1;
  for (const [a, b, c] of hul) for (let i = 0; i < 5; i++) partikel(a + Math.random(), b + Math.random(), c + Math.random(), PORTALLILLA[i % PORTALLILLA.length],
    (Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3, 0.9 + Math.random() * 0.5, -0.1, 1.1);
  if (!portalTip) { portalTip = true; besked("🌀 Portalen er åben! Gå ind i den for at rejse til en anden verden", 4500); }
  gemSnart();
  return true;
}

// Når en blok ved siden af en portal forsvinder, tjekkes det, om rammen stadig er hel
function portalTjek(x, y, z) {
  const id = verden.hent(x, y, z);
  if (brydes || verden.fast[id] || verden.portal[id]) return;
  for (const [dx, dy, dz] of NABO6) {
    if (!verden.portal[verden.hent(x + dx, y + dy, z + dz)]) continue;
    const område = portalOmråde(x + dx, y + dy, z + dz);
    if (!portalHel(område)) brydPortal(område);
  }
}
function portalOmråde(x, y, z) {                              // alle portal-blokke, der hænger sammen
  const set = new Map([[`${x},${y},${z}`, [x, y, z]]]), kø = [[x, y, z]];
  while (kø.length && set.size < 400) {
    const [a, b, c] = kø.pop();
    for (const [dx, dy, dz] of NABO6) {
      const p = [a + dx, b + dy, c + dz], k = p.join(",");
      if (!set.has(k) && verden.portal[verden.hent(...p)]) { set.set(k, p); kø.push(p); }
    }
  }
  return [...set.values()];
}
function portalHel(område) {
  const i = new Set(område.map(p => p.join(","))), xs = new Set(område.map(p => p[0])), zs = new Set(område.map(p => p[2]));
  const kant = (a, b, c) => i.has(`${a},${b},${c}`) || verden.erFast(a, b, c);
  const prøv = langsX => område.every(([x, y, z]) => kant(x, y + 1, z) && kant(x, y - 1, z) && (langsX ? kant(x - 1, y, z) && kant(x + 1, y, z) : kant(x, y, z - 1) && kant(x, y, z + 1)));
  return (zs.size === 1 && prøv(true)) || (xs.size === 1 && prøv(false));
}
function brydPortal(område) {
  brydes = true;
  for (const [x, y, z] of område) {
    sætHer(x, y, z, 0);
    for (let k = 0; k < 3; k++) partikel(x + Math.random(), y + Math.random(), z + Math.random(), PORTALLILLA[k], (Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2, 0.7, 0.3, 0.9);
  }
  brydes = false;
  Lyd.knus("glas");
}

// Står man i portalen, bliver skærmen lilla — og så kan man vælge, hvor man vil hen
function portalCelle() {
  const x = Math.floor(sp.pos.x), z = Math.floor(sp.pos.z);
  for (const dy of [0.1, 0.9, 1.5]) { const y = Math.floor(sp.pos.y + dy); if (verden.portal[verden.hent(x, y, z)]) return { x, y, z }; }
  return null;
}
function opdaterPortal(dt) {
  if (!portalCelle()) { portalVent = false; portalTid = Math.max(0, portalTid - dt * 2); }
  else if (!portalVent) {
    if (portalTid === 0) Lyd.portalRejse();
    portalTid += dt;
    if (portalTid >= REJSETID) { portalTid = 0; portalVent = true; visPortalValg(); }
  }
}
const portalSlør = $("portalSlør");
function tegnPortalSlør(dt) {
  ankomstSlør = Math.max(0, ankomstSlør - dt * 0.7);
  const s = Math.max(portalTid / REJSETID, ankomstSlør);
  portalSlør.style.opacity = s.toFixed(3);
  portalSlør.classList.toggle("aktiv", s > 0.01);
}
async function visPortalValg() {
  const grid = $("portalGrid");
  grid.replaceChildren();
  $("portalTom").classList.add("skjult");
  vis("portalValg");
  if (!ONLINE) {                                               // alene: alle de andre verdener
    for (const v of VERDENER) if (v.id !== cfg.id && (!v.skjult || læsSten().finale)) grid.appendChild(verdenKort(v, v.navn, v.tekst, "🌀 Rejs", () => portalTil(v)));
    return;
  }
  let liste = [];                                              // sammen: de andre verdener, der kører på computeren
  try { liste = await (await fetch("/verdensliste", { cache: "no-store" })).json(); } catch (_) {}
  for (const w of liste) {
    if (w.id === ONLINE_ID) continue;
    const v = VERDENER.find(x => x.id === w.type) || VERDENER[0], fuld = w.spillere >= w.maks;
    grid.appendChild(verdenKort(v, w.navn, `${v.ikon} ${v.navn} · ${w.spillere}/${w.maks} spillere`, fuld ? "😕 Fuld" : "🌀 Rejs", fuld ? null : () => portalTil(w)));
  }
  if (!grid.children.length) $("portalTom").classList.remove("skjult");
}
function portalTil(v) {
  Lyd.klar(); Lyd.portalTænd();
  luk("portalValg");
  pause = true; ankomstSlør = 1.4;                            // skærmen bliver helt lilla, mens vi rejser
  try { sessionStorage.setItem("broekraft-portal", "1"); sessionStorage.setItem("broekraft-start", "1"); } catch (_) {}
  setTimeout(() => {
    if (ONLINE) { stopTale(); net?.luk(); PARAM.set("verden", v.id); location.search = PARAM.toString(); return; }
    if (!hentet.includes(v.id)) { hentet.push(v.id); skriv("broekraft-hentet", hentet); }
    skiftTil(v);
  }, 900);
}

// Man kommer frem i den nye verden: find den nærmeste portal — eller byg en — og stil barnet i den
let portalKom = false;
try { portalKom = sessionStorage.getItem("broekraft-portal") === "1"; sessionStorage.removeItem("broekraft-portal"); } catch (_) {}
function ankomVedPortal() {
  const r = ONLINE || UENDELIG ? 16 : Infinity, px = Math.floor(sp.pos.x), pz = Math.floor(sp.pos.z);
  let bedst = null;
  for (let x = Math.max(0, px - r); x < Math.min(verden.BX, px + r + 1); x++) for (let z = Math.max(0, pz - r); z < Math.min(verden.BZ, pz + r + 1); z++) {
    for (let y = 1; y < verden.BY; y++) {
      if (!verden.portal[verden.hent(x, y, z)] || verden.portal[verden.hent(x, y - 1, z)]) continue;   // kun de nederste
      const afst = Math.hypot(x - px, z - pz);
      if (!bedst || afst < bedst.afst) bedst = { x, y, z, afst };
    }
  }
  if (!bedst) bedst = bygPortal(px, pz);
  const langt = Math.hypot(bedst.x - sp.pos.x, bedst.z - sp.pos.z) > 24;
  stilForanPortal(bedst, verden.portalLangsX(bedst.x, bedst.y, bedst.z) || bedst.langsX);
  if (sp.flyver) skiftFlyv();
  if (langt && !ONLINE) verden.bygOmkring(sp.pos.x, sp.pos.z);
  portalVent = true; ankomstSlør = 1.2;
  Lyd.portalAnkomst();
  for (let i = 0; i < 40; i++) partikel(sp.pos.x, sp.pos.y + 1, sp.pos.z, PORTALLILLA[i % PORTALLILLA.length],
    (Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6, 0.8 + Math.random() * 0.6, 0.2, 1.2);
  setTimeout(() => besked("🌀 Du kom gennem portalen! Gå ind i den igen for at rejse videre", 4000), 2600);
}
// Stil barnet lige foran portalen og kig på den — så kan man se, hvor man kom fra
function stilForanPortal({ x, y, z }, langsX) {
  sp.vel.set(0, 0, 0);
  for (const afst of [2, 1]) for (const side of [-1, 1]) {
    const p = tmp.set(x + 0.5 + (langsX ? 0 : side * afst), y, z + 0.5 + (langsX ? side * afst : 0));
    if (verden.kolliderer(p, B, HØJ)) continue;
    sp.pos.copy(p);
    sp.yaw = langsX ? (side < 0 ? Math.PI : 0) : (side < 0 ? -Math.PI / 2 : Math.PI / 2);
    sp.pitch = -0.1;
    return;
  }
  sp.pos.set(x + 0.5, y, z + 0.5); sp.yaw = langsX ? 0 : Math.PI / 2;                   // ellers: midt i portalen
}
// En ramme på 4 × 5 obsidian med portal i midten, på jorden der hvor man står
function bygPortal(px, pz) {
  const x0 = Math.max(2, Math.min(verden.BX - 6, px - 1)), z = Math.max(2, Math.min(verden.BZ - 3, pz));
  let y0 = 1;
  for (let dx = 0; dx < 4; dx++) y0 = Math.max(y0, verden.topY(x0 + dx, z));
  y0 = Math.min(y0, verden.BY - 7);
  const hul = [];
  for (let dx = 0; dx < 4; dx++) {
    for (let y = y0 - 1; y > 0 && !verden.fast[verden.hent(x0 + dx, y, z)]; y--) sætHer(x0 + dx, y, z, ID.Sten);     // fyld hullet under rammen
    for (let dy = 0; dy <= 4; dy++) {
      if (dx === 0 || dx === 3 || dy === 0 || dy === 4) sætHer(x0 + dx, y0 + dy, z, ID.Obsidian); else hul.push([x0 + dx, y0 + dy, z]);
    }
    for (const dz of [-1, 1]) for (let dy = 1; dy <= 3; dy++) if (verden.fast[verden.hent(x0 + dx, y0 + dy, z + dz)]) sætHer(x0 + dx, y0 + dy, z + dz, 0);   // plads foran og bagved
  }
  for (const [x, y, z2] of hul) sætHer(x, y, z2, ID.Portal);   // portalen tændes til sidst, når hele rammen står
  gemSnart();
  return { x: x0 + 1, y: y0 + 1, z, langsX: true };
}

// ---------- TNT ----------
const tændte = [];
let rystelse = 0, tntTip = false;
const RØG = new THREE.Color("#8f8f8f"), ILD = ["#fff3a0", "#ffd23f", "#ff8c1a", "#ff4d2e"].map(f => new THREE.Color(f));
const BRAGGNIST = ["#ffffff", "#fff3a0", "#ffd23f"].map(f => new THREE.Color(f)), BRAGGLØD = ["#ff8c1a", "#ff5a1a", "#ffb02e"].map(f => new THREE.Color(f));
const MØRKRØG = ["#4a4642", "#5e5a54", "#6e6a64"].map(f => new THREE.Color(f));
const BRÆNDER = new Set(["Græs", "Jord", "Sand", "Mørkt græs", "Lyserødt græs", "Tørt græs", "Muld", "Sne", "Mos", "Grus"].map(n => ID[n]));
// TNT, atomtønder og atombomber: sammen tænder serveren TNT'en — de andre fjernes og giver et brag fra serveren
// (barnet tænder den selv: atombomber tæller ned på skærmen — 3, 2, 1 · Kæmpebomben fra 5)
function tændSprængstof({ x, y, z, id }) {
  const lunte = BLOKKE[id].atom === "kæmpe" ? 5.5 : BLOKKE[id].atom ? 3.5 : 2.2;
  if (!ONLINE) { tændTNT(x, y, z, lunte, false, id, true); return; }
  if (id === ID.TNT) net?.tænd(x, y, z); else net?.sæt(x, y, z, 0);
  tændTNT(x, y, z, lunte, true, id, true);
  delEffekt("lunte", { x, y, z, id, lunte });
}
// fremmed: en bombe, en anden spiller har tændt — den er kun til at se på (braget kommer fra serveren)
function tændTNT(x, y, z, lunte = 2.2, kunVis = false, blok = ID.TNT, tæl = false, fremmed = false) {
  if (!kunVis) verden.sæt(x, y, z, 0);
  if (tændte.length >= 40) return;
  const g = new THREE.Group();
  g.add(atlas.blokMesh(blok));
  const hvid = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }));
  g.add(hvid);
  scene.add(g);
  tændte.push({ g, hvid, pos: new THREE.Vector3(x + 0.5, y, z + 0.5), vel: new THREE.Vector3(0, lunte < 1 ? 3 : 2, 0), tid: 0, lunte, røgT: 0, kunVis,
    atom: BLOKKE[blok]?.atom ? (BLOKKE[blok].atom === "kæmpe" ? "kæmpe" : "atom") : null, tæl: tæl && !!BLOKKE[blok]?.atom, tal: 0,
    brag: kunVis && ONLINE && blok !== ID.TNT && !fremmed, fremmed });
  Lyd.tænd();
  if (!kunVis) gemSnart();
}
function opdaterTNT(dt) {
  for (let i = tændte.length - 1; i >= 0; i--) {
    const t = tændte[i];
    t.tid += dt;
    t.vel.y = Math.max(-30, t.vel.y - TYNGDE * dt);
    const r = verden.bevæg(t.pos, tmp.copy(t.vel).multiplyScalar(dt), 0.49, 0.98);
    if (r.jord) { t.vel.set(0, 0, 0); }
    const rest = t.lunte - t.tid;
    t.hvid.material.opacity = Math.sin(t.tid * (8 + (t.tid / t.lunte) * 30)) > 0.2 ? 0.75 : 0;   // blinker hurtigere og hurtigere
    t.g.scale.setScalar(rest < 0.3 ? 1 + (0.3 - rest) * 0.7 : 1);
    t.g.position.set(t.pos.x, t.pos.y + 0.5, t.pos.z);
    t.røgT -= dt;
    if (t.røgT <= 0) {                                         // lunten ryger og hvæser
      t.røgT = 0.08;
      partikel(t.pos.x, t.pos.y + 1.05, t.pos.z, RØG, (Math.random() - 0.5) * 0.5, 1.2, (Math.random() - 0.5) * 0.5, 0.9, -0.12, 1.6);
      partikel(t.pos.x, t.pos.y + 1.05, t.pos.z, BRAGGNIST[Math.floor(Math.random() * 3)], (Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3, 0.35, 0.6, 0.55);   // gnister fra lunten
      if (i < 2) Lyd.lunte();
      if (t.atom && Math.floor(t.tid * 4) !== Math.floor((t.tid - dt) * 4)) Lyd.atomBip();
    }
    if (t.tæl) {                                                 // nedtællingen på skærmen
      const n = Math.ceil(rest - 0.5);
      if (n !== t.tal && n >= 1 && n <= 5) { t.tal = n; visTal(n); Lyd.nedtælling(n); }
    }
    if (rest <= 0) {
      tændte.splice(i, 1);
      scene.remove(t.g);
      t.g.traverse(c => { if (c.isMesh) { c.geometry.dispose(); c.material.dispose(); } });
      if (t.fremmed) continue;                                    // svampeskyen og braget kommer fra den anden
      if (t.atom) atomEksplosion(t.pos.x, t.pos.y + 0.5, t.pos.z, t.kunVis, t.atom);
      else if (!t.kunVis) eksploder(t.pos.x, t.pos.y + 0.5, t.pos.z);
      if (t.brag) net?.brag(t.pos.x, t.pos.y + 0.5, t.pos.z, t.atom || undefined);
    }
  }
}
function eksploder(cx, cy, cz, R = 3.3) {
  mods.kald("brag", cx, cy, cz, R);                                // 🧩 monstre tæt på bliver ramt
  for (let x = Math.floor(cx - R); x <= cx + R; x++) for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let z = Math.floor(cz - R); z <= cz + R; z++) {
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz);
    if (d > R || (d > R - 0.9 && Math.random() < 0.5)) continue;
    const id = verden.inde(x, y, z) ? verden.hent(x, y, z) : 0;
    if (!id || BLOKKE[id].uknuselig) continue;
    if (BLOKKE[id].tnt || BLOKKE[id].atom) { tændTNT(x, y, z, 0.25 + Math.random() * 0.5, false, id); continue; }   // kædereaktion!
    verden.sæt(x, y, z, 0);
    if (Math.random() < 0.6 * Math.min(1, (3.3 / R) ** 2)) {                    // stumper af blokkene flyver til alle sider
      const f = atlas.farve(id), a = Math.max(0.3, d);
      for (let k = 0; k < 4; k++) partikel(x + 0.5, y + 0.5, z + 0.5, f.clone().multiplyScalar(0.8 + Math.random() * 0.4),
        (x + 0.5 - cx) / a * 9 + (Math.random() - 0.5) * 4, 4 + Math.random() * 8, (z + 0.5 - cz) / a * 9 + (Math.random() - 0.5) * 4,
        1 + Math.random() * 0.8, 1, k ? 1 : 1.5 + Math.random());
    }
  }
  if (!ONLINE) svedKant(cx, cy, cz, R);
  for (let i = 0; i < 45; i++) {                                // ild
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(3 + Math.random() * 7);
    partikel(cx, cy, cz, ILD[i % ILD.length], v.x, v.y, v.z, 0.4 + Math.random() * 0.5, -0.1, 2.2);
  }
  for (let i = 0; i < 25; i++) {                                // røg
    partikel(cx + (Math.random() - 0.5) * 3, cy + (Math.random() - 0.5) * 2, cz + (Math.random() - 0.5) * 3, RØG,
      (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, 1.2 + Math.random() * 0.8, -0.1, 3.5);
  }
  verden.opdater(40);                                           // vis hullet med det samme
  bragEffekt(cx, cy, cz, R);
  gemSnart();
}
// Jorden lige uden for hullet bliver sveden sort (græs, sand og sne bliver til brændt jord)
function svedKant(cx, cy, cz, R) {
  for (let x = Math.floor(cx - R - 2); x <= cx + R + 2; x++) for (let z = Math.floor(cz - R - 2); z <= cz + R + 2; z++) {
    for (let y = Math.floor(cy - R - 1); y <= cy + R; y++) {
      const id = verden.inde(x, y, z) ? verden.hent(x, y, z) : 0;
      if (!BRÆNDER.has(id) || verden.hent(x, y + 1, z)) continue;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz);
      if (d < R + 2.2 && Math.random() < 1.3 - d / (R + 2.2)) verden.sæt(x, y, z, ID["Brændt jord"]);
    }
  }
}
// Gnister, gløder og tyk røg — og ildkuglen, trykbølgen og lysglimtet fra brag.js (alle brag, også fra serveren)
function bragShow(cx, cy, cz, R) {
  const k = Math.min(3, R / 3.3);
  brag.start(cx, cy, cz, R);
  for (let i = 0; i < 34 * k; i++) {                              // gnister, der skyder langt ud
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 - 0.15, Math.random() - 0.5).normalize().multiplyScalar(8 + Math.random() * 8 * k);
    partikel(cx, cy, cz, BRAGGNIST[i % 3], v.x, v.y, v.z, 0.5 + Math.random() * 0.7, 0.7, 0.55);
  }
  for (let i = 0; i < 16 * k; i++) {                              // gløder, der svæver op og slukker langsomt
    partikel(cx + (Math.random() - 0.5) * R, cy + Math.random() * R * 0.5, cz + (Math.random() - 0.5) * R, BRAGGLØD[i % 3],
      (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 1.8 + Math.random() * 1.6, -0.08, 0.6);
  }
  for (let i = 0; i < 14 * k; i++) {                              // tyk, mørk røg
    partikel(cx + (Math.random() - 0.5) * R, cy + (Math.random() - 0.3) * R * 0.6, cz + (Math.random() - 0.5) * R, MØRKRØG[i % 3],
      (Math.random() - 0.5) * 2.5, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2.5, 2 + Math.random() * 1.5, -0.12, 3 + Math.random() * 2);
  }
}
// Ild, røg, skub, rystelser og lyd — bruges både alene og når serveren sender "bum"
function bragEffekt(cx, cy, cz, R = 3.3) {
  bragShow(cx, cy, cz, R);
  if (ONLINE) {
    for (let i = 0; i < 45; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(3 + Math.random() * 7);
      partikel(cx, cy, cz, ILD[i % ILD.length], v.x, v.y, v.z, 0.4 + Math.random() * 0.5, -0.1, 2.2);
    }
    for (let i = 0; i < 25; i++) partikel(cx + (Math.random() - 0.5) * 3, cy + (Math.random() - 0.5) * 2, cz + (Math.random() - 0.5) * 3, RØG,
      (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, 1.2 + Math.random() * 0.8, -0.1, 3.5);
  }
  // dyr bliver blæst væk (zombier og spøgelser siger puf), og man selv får et skub
  for (const d of [...dyr]) {
    const dx = d.pos.x - cx, dz = d.pos.z - cz, a = Math.max(0.5, Math.hypot(dx, d.pos.y - cy, dz));
    if (a > R + 3) continue;
    if (d.def.klap === "puf") { puf(d); continue; }
    const k = (R + 3 - a) * 2.5;
    d.skub.set(dx / a * k, 0, dz / a * k);
    d.vel.y = 6 + k;
    d.klapTid = 0.5;
  }
  const px = sp.pos.x - cx, py = sp.pos.y + 0.9 - cy, pz = sp.pos.z - cz, afst = Math.max(0.5, Math.hypot(px, py, pz));
  if (afst < R + 4) {
    const k = Math.min(14, (R + 4 - afst) * 2);
    sp.vel.x += px / afst * k; sp.vel.z += pz / afst * k;
    sp.vel.y = Math.max(sp.vel.y, 4 + k * 0.6);
    sp.jord = false;
  }
  rystelse = Math.min(1.2, rystelse + Math.max(0, 1 - afst / 30));
  Lyd.bum(afst);
  if (afst < 30) E.flash("#fff1b8");
}

// ---------- Skydning og fyrværkeri (skyd.js, kampvogn.js og fyrvaerkeri.js) ----------
const skyd = new Skydning({
  scene, verden, kamera, sp, dyr, partikel, eksploder, bragEffekt, puf, lyd: Lyd, stegAf: kv => stegAf(kv), net: () => net, online: ONLINE,
  sæt: (x, y, z, id) => { verden.sæt(x, y, z, id); gemSnart(); }, point: n => nyePoint(n), klat: f => klat(f),
  tyngde: TYNGDE, bane: !!cfg.skyd, start: [VX / 2, VZ / 2], atom: (x, y, z) => miniAtom(x, y, z), del: delEffekt,
  slag, monsterPuf: monsterVæk, sneboldDyr: () => eventyr?.hændelse("snebold"),
  lavine: (x, y, z) => isøerne.lavine(x, y, z),                   // snebomben: en lavine, hvor den lander (isoerne.js)
});
const fyr = new Fyrværkeri(scene, kamera, { lyd: { fløjt: Lyd.fløjt, brag: Lyd.fyrBrag, knitre: Lyd.fyrKnitre, droner: Lyd.droner, figur: Lyd.figur }, blink: himmelBlink });
// Nytårsaften (nytaar.js): pariserhjulet, nedtællingen ved uret og kæmperaketten med faldskærm
let faldskærm = false;
const nytår = new Nytår({
  scene, verden, sp, fyr, partikel, lyd: Lyd, tal: visTal, besked, sæt: sætHer, get tast() { return tast; },
  faldskærm: til => { faldskærm = til; }, fest: () => { E.fanfare?.(); E.konfetti(window.innerWidth / 2, 90, { antal: 90 }); },
  stopFlyv: () => { if (sp.flyver) skiftFlyv(); }, startFlyv: () => { if (!sp.flyver) skiftFlyv(); },
  hjul: cfg.pariserhjul ? cfg.pariserhjul(VX, VZ) : null, torv: cfg.nytår ? [VX / 2, VZ / 2] : null,
});
// Dronekassen: dronerne letter og tegner figurer på himlen (højst ét show ad gangen)
function startDroner({ x, y, z }) {
  if (!fyr.droneshow(x + 0.5, y, z + 0.5)) { besked("🛸 Dronerne er allerede i luften — vent lidt", 2500); return; }
  delEffekt("droner", { x: x + 0.5, y, z: z + 0.5 });
  sætHer(x, y, z, 0); Lyd.tænd(); sving = 1; gemSnart();
}
// Atombomber, missiler og den røde knap (atom.js) — sammen fjernes blokkene lidt ad gangen, og serveren sprænger
const atom = new Atom({
  scene, verden, sp, partikel, lyd: Lyd, online: ONLINE, besked, tal: visTal, sæt: sætHer,
  mål: cfg.atommål ? cfg.atommål(VX, VZ) : null, ryst: n => { rystelse = Math.min(2.4, rystelse + n); },
  sprængning: (x, y, z, slags) => { if (ONLINE) { net?.brag(x, y, z, slags); atomEksplosion(x, y, z, true, slags); } else atomEksplosion(x, y, z, false, slags); },
  del: delEffekt,
});
// Biler (biler.js): i Brandmandsbyen holder brandbilerne, ambulancen og politibilen klar (cfg.biler).
// Med 🚒-værktøjerne kan man selv sætte biler, i alle verdener (højst fire ad gangen).
const bilSteder = (cfg.biler ? cfg.biler(VX, VZ) : []).map((b, i) => ({ ...b, nøgle: "v" + i })), mineBiler = [];   // nøgle: den samme på alle tablets
function lavBiler() {                                             // (når jorden under dem er hentet)
  for (let i = bilSteder.length - 1; i >= 0; i--) {
    const b = bilSteder[i];
    if (!verden.hentet(Math.floor(b.x), Math.floor(b.z))) continue;
    skyd.nyBil(b.slags, b.x, b.y, b.z, b.yaw).nøgle = b.nøgle; bilSteder.splice(i, 1);
  }
}
function sætBil(slags, hit) {
  const fx = -Math.sin(sp.yaw), fz = -Math.cos(sp.yaw);
  let x = hit ? hit.x + 0.5 : sp.pos.x + fx * 5, z = hit ? hit.z + 0.5 : sp.pos.z + fz * 5;
  if (Math.hypot(x - sp.pos.x, z - sp.pos.z) < 3.2) { x = sp.pos.x + fx * 4.5; z = sp.pos.z + fz * 4.5; }   // ikke oven i barnet
  if (!verden.inde(Math.floor(x), 0, Math.floor(z))) return;
  if (mineBiler.length >= 4) skyd.fjernBil(mineBiler.shift());
  const bil = skyd.nyBil(slags, x, verden.topY(Math.floor(x), Math.floor(z)) + 1, z, sp.yaw + Math.PI);
  mineBiler.push(bil); bil.nøgle = `${minId || "mig"}:${tingNr}`; del(bil);
  Lyd.motor(); sving = 1;
  for (let i = 0; i < 24; i++) partikel(x, bil.pos.y + 1, z, KONFETTI[i % KONFETTI.length], (Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6, 1, 0.4, 0.8);
  besked(`${bil.ikon} Tryk på ${bil.navn} for at køre i den`, 2600);
}
// Rid på et dyr: dyret bliver til noget, man kan styre — og når man stiger af, går det sin egen vej igen
function rid(d) {
  eventyr?.hændelse("rid:" + d.def.id);
  const kv = skyd.nyRidedyr(d.def, d.pos.x, d.pos.y, d.pos.z, d.yaw);
  kv.netNr = d.netNr; kv.vild = d.vild;                            // (et delt dyr er det samme, når man stiger af)
  d.fjern(); dyr.splice(dyr.indexOf(d), 1);
  skyd.stigInd(kv); Lyd.dyrLyd(d.def.lyd);
  besked(`🐾 Du rider på ${d.def.navn}! ${mus ? "Styr med WASD · shift = stig af" : "Styr med joysticket"} · ${kv.vinger ? "hold ⬆ = flyv" : "⬆ = hop"}`, 4000);
}
function stegAf(kv) {
  skyd.egne.splice(skyd.egne.indexOf(kv), 1); kv.fjern();
  const d = nytDyr(kv.dyrDef, kv.pos.x, kv.pos.y + 0.05, kv.pos.z);
  d.yaw = d.målYaw = kv.yaw; d.klapTid = 0.5; d.netNr = kv.netNr; d.vild = kv.vild;
  eventyr?.stegAf(d);                                             // var det ens kæledyr? Så følger det med igen
}
// ---------- Fælles ting online (faelles.js og server/ting.js) ----------
// Dyr, man klækker af æg, og biler, man sætter eller kører i, deles med de andre i verdenen: min tablet styrer dem og
// sender dem et par gange i sekundet, og de andres ting tegnes af faelles.js. Alene sker der ingenting.
let tingNr = 0, tingT = 0, sidsteTing = "", stilleT = 0;
function del(ting) {                                             // marker et dyr eller en bil som fælles
  if (!ONLINE || ting.netNr != null) return;
  ting.netNr = tingNr; tingNr = (tingNr + 1) % 65536;
  if (ting.bil) ting.delt = true;
}
const findMinBil = nøgle => skyd.egne.find(b => b.bil && b.nøgle === nøgle);
const fælles = ONLINE ? new FællesTing({
  scene, verden, dyrDef: id => DYR.find(d => d.id === id) || null,
  mine: nøgle => { const b = findMinBil(nøgle); return b ? (skyd.kører === b ? "kører" : "står") : bilSteder.some(s => s.nøgle === nøgle) ? "står" : null; },
  slipBil: nøgle => {                                             // en anden har taget bilen: den forsvinder her
    const b = findMinBil(nøgle), i = bilSteder.findIndex(s => s.nøgle === nøgle);
    if (i >= 0) bilSteder.splice(i, 1);
    if (!b) return;
    skyd.fjernBil(b);
    if (mineBiler.includes(b)) mineBiler.splice(mineBiler.indexOf(b), 1);
  },
  efterladt: t => {                                               // en af byens biler bliver stående, hvor den anden forlod den
    if (findMinBil(t.nøgle) || !verden.inde(Math.floor(t.x), 0, Math.floor(t.z))) return;
    skyd.nyBil(t.slags, t.x, t.y, t.z, t.yaw).nøgle = t.nøgle;
  },
}) : null;
// Send mine fælles ting højst fem gange i sekundet — og kun når noget har flyttet sig (ellers hvert andet sekund).
// Der er plads til 16: først tornadoerne og bilerne, så dyrene fra æg og til sidst de vilde dyr.
// (En tornado sendes som et "dyr" med id "tornado" eller "ildtornado", så serveren ikke skal kende den.)
function sendTing(dt) {
  if ((tingT -= dt) > 0) return;
  tingT = 0.2;
  const r = v => Math.round(v * 100) / 100, liste = [], plads = () => liste.length < 16;
  for (const t of tornado.mine()) if (plads()) liste.push({ n: t.netNr, s: "dyr", id: t.mål > 0.5 ? "ildtornado" : "tornado", x: r(t.pos.x), y: r(t.pos.y), z: r(t.pos.z), yaw: r(t.retning) });
  for (const b of skyd.egne) if (b.bil && b.delt && plads()) {
    liste.push({ n: b.netNr, s: "bil", id: b.slags, x: r(b.pos.x), y: r(b.pos.y), z: r(b.pos.z), yaw: r(b.yaw), k: b.nøgle, ...(b.sirene ? { lys: true } : {}) });
  }
  for (const vild of [false, true]) for (const d of dyr) if (d.netNr != null && !d.vild === !vild && plads()) {
    liste.push({ n: d.netNr, s: "dyr", id: d.def.id, x: r(d.pos.x), y: r(d.pos.y), z: r(d.pos.z), yaw: r(d.yaw) });
  }
  const tekst = JSON.stringify(liste);
  if (tekst === sidsteTing && (stilleT += 0.2) < 2) return;
  stilleT = 0; sidsteTing = tekst;
  net.ting(liste);
}
// Tryk på en andens bil: nu er det min, og jeg kører den (den forsvinder hos den anden)
function overtagBil(ting) {
  const t = fælles.overtag(ting), bil = skyd.nyBil(t.slags, t.x, t.y, t.z, t.yaw);
  bil.nøgle = t.nøgle; del(bil);
  if (t.sirene) bil.skiftSirene();
  skyd.stigInd(bil); Lyd.vælg();
  const kør = mus ? "Kør med WASD" : "Kør med joysticket";
  besked(`${bil.ikon} Du kører ${bil.navn}! ${kør} · ⬆ = sirene${bil.vand ? ` · ${mus ? "klik" : "tryk"} for at sprøjte vand` : ""}`, 4500);
}
// Tryk på en andens dyr: zombier og spøgelser bliver til konfetti hos alle, de andre dyr hopper og får et hjerte
function trykFremmedDyr(ting) {
  const d = ting.dyr, p = tilSkærm(d.pos, d.h * 0.6);
  if (isøerne.trykDyr(d, () => { net?.puf(ting.fra, ting.n); fælles.fjernDyr(ting); })) return;   // 🚽 og 🧝 (isoerne.js)
  if (d.def.klap === "puf") {
    E.konfetti(p.x, p.y, { antal: 40 }); Lyd.puf();
    if (NATMONSTER.has(d.def.id)) eventyr?.hændelse("monster");
    net?.puf(ting.fra, ting.n); fælles.fjernDyr(ting);
    return;
  }
  Lyd.dyrLyd(d.def.lyd); d.klapTid = 0.5;
  E.tekstPop(p.x, p.y, "❤️", { s: 50 });
}

// Sirenerne hyler, mens de er tændt
function opdaterSirener(dt) {
  for (const kv of skyd.egne) if (kv.sirene && (kv.sireneT -= dt) <= 0) {
    kv.sireneT = 2.5; Lyd.sirene(kv === skyd.kører ? 0 : Math.hypot(kv.pos.x - sp.pos.x, kv.pos.z - sp.pos.z));
  }
}
// Tornadoer (tornado.js) — i Ildtornadoerne kommer de af sig selv, og 🌪️ Tornadomageren virker i alle verdener
const tornado = new Tornadoer({
  scene, verden, sp, dyr, partikel, lyd: Lyd, online: ONLINE, natur: !!cfg.tornado, B, HØJ, besked,
  sæt: (x, y, z, id) => { verden.sæt(x, y, z, id); gemSnart(); }, point: n => nyePoint(n),
  fest: p => { const s = tilSkærm(p); E.konfetti(s.x, s.y, { antal: 50 }); },
  slør: (til, ild) => tornadoSlør(til, ild), stopFlyv: () => skiftFlyv(), kører: () => !!skyd.kører,
  del: t => del(t),
  puf: (f, gør) => {                                              // sammen: fortæl ejeren, at jeg slukkede (eller tændte) hans tornado
    if (!net?.klar) return false;
    if (!gør) { net.puf(f.fra, f.n); return true; }
    if (!nyServer) return false;                                  // at tænde en andens tornado kræver en ny server (se overdragelsen)
    net.send({ t: "puf", til: f.fra, n: f.n, gør }); return true;
  },
});

// Point på Skydebanen: ⭐ oppe i midten — og en lille fest for hver 25
let point = gemt.point | 0;
function nyePoint(n) {
  if (!cfg.skyd && !cfg.point) return;
  const før = point;
  point += n; gemt.point = point;
  const el = $("point");
  el.textContent = `⭐ ${point}`;
  el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  if (Math.floor(før / 25) < Math.floor(point / 25)) { E.fanfare?.(); E.konfetti(window.innerWidth / 2, 70, { antal: 70 }); }
  else Lyd.point();
  gemSnart();
}
$("point").textContent = `⭐ ${point}`;
document.body.classList.toggle("skydebane", !!cfg.skyd);
document.body.classList.toggle("med-point", !!(cfg.skyd || cfg.point));
$("udKnap").addEventListener("pointerdown", e => { e.preventDefault(); Lyd.klar(); Lyd.klik(); if (!tog?.stigUd() && !ballon?.stigUd()) skyd.stigUd(); });

// En blød skumkugle rammer: en farveklat på skærmen, der falmer væk
function klat(farve) {
  const k = document.createElement("div"), n = 9, pkt = [];
  for (let i = 0; i < n; i++) { const v = i / n * Math.PI * 2, r = 30 + Math.random() * 16; pkt.push([50 + Math.cos(v) * r, 50 + Math.sin(v) * r]); }
  let d = `M${(pkt[0][0] + pkt[n - 1][0]) / 2},${(pkt[0][1] + pkt[n - 1][1]) / 2}`;
  for (let i = 0; i < n; i++) { const a = pkt[i], b = pkt[(i + 1) % n]; d += ` Q${a[0]},${a[1]} ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2}`; }
  const dråber = Array.from({ length: 4 }, () => `<circle cx="${10 + Math.random() * 80}" cy="${10 + Math.random() * 80}" r="${3 + Math.random() * 5}"/>`).join("");
  k.className = "klat";
  k.style.left = 15 + Math.random() * 70 + "%"; k.style.top = 15 + Math.random() * 60 + "%";
  k.innerHTML = `<svg viewBox="0 0 100 100" fill="${farve}"><path d="${d}Z"/>${dråber}</svg>`;
  $("klatter").appendChild(k);
  setTimeout(() => k.remove(), 2700);
}

// Fyrværkeri lyser himlen op et øjeblik
function himmelBlink(farve, styrke) {
  const el = $("himmelBlink");
  el.style.transition = "none";
  el.style.background = `radial-gradient(ellipse at 50% 20%, rgba(${farve.r * 255 | 0},${farve.g * 255 | 0},${farve.b * 255 | 0},${0.28 * styrke}), transparent 70%)`;
  el.style.opacity = "1";
  requestAnimationFrame(() => { el.style.transition = "opacity .9s ease-out"; el.style.opacity = "0"; });
}

// Raket: sendes op fra det sted, man peger på — eller lige foran en
function fyrTryk(v, hit) {
  sving = 1;
  if (v === "stjernekaster") { stjernedrys(18, 5); Lyd.gnistre(); return; }
  if (v === "konfetti") { konfettiSkud(); return; }
  if (v === "romerlys" || v === "lygte") {                        // fra hånden, lige foran barnet
    const x = sp.pos.x - Math.sin(sp.yaw) * 1.2, z = sp.pos.z - Math.cos(sp.yaw) * 1.2, y = sp.pos.y + 1.5;
    if (ONLINE) net?.fyrværkeri(x, y, z, v); else fyr.raket(x, y, z, { mønster: v });
    return;
  }
  let x, y, z;
  if (hit && hit.n[1] === 1) { x = hit.x + 0.5; y = hit.y + 1; z = hit.z + 0.5; }
  else { x = sp.pos.x - Math.sin(sp.yaw) * 2.5; z = sp.pos.z - Math.cos(sp.yaw) * 2.5; y = verden.topY(Math.floor(x), Math.floor(z)) + 1; }
  if (ONLINE) net?.fyrværkeri(x, y, z);                           // sammen: serveren sender raketten til alle
  else fyr.raket(x, y, z);
}
// Fyrværkeri-kassen tændes og skyder en hel serie raketter op
// (show-kassen giver et langt show med finale, fontænen sprøjter gnister op fra jorden)
function tændFyrkasse({ x, y, z }) {
  const slags = BLOKKE[verden.hent(x, y, z)]?.fyrværkeri;
  if (ONLINE) net?.tændFyrkasse(x, y, z);                         // sammen: serveren fyrer serien af for alle
  else {
    verden.sæt(x, y, z, 0);
    if (slags === "fontæne") fyr.fontæne(x, y, z); else fyr.tændKasse(x, y, z, 12, slags === "show");
  }
  Lyd.tænd(); sving = 1;
  eventyr?.hændelse("fyrværkeri");
  gemSnart();
}
// Konfettikanonen sprøjter en sky af konfetti frem foran barnet
const KONFETTI = ["#ff3b5c", "#ffd23f", "#4cd964", "#3aa8ff", "#c86bff", "#ff8c1a", "#ffffff", "#ff6fd0"].map(f => new THREE.Color(f));
function konfettiSkud() {
  const r = new THREE.Vector3(); kamera.getWorldDirection(r);
  const fra = kamera.position.clone().addScaledVector(r, 0.9);
  for (let i = 0; i < 55; i++) partikel(fra.x, fra.y - 0.2, fra.z, KONFETTI[i % KONFETTI.length],
    r.x * 9 + (Math.random() - 0.5) * 5, r.y * 9 + 2 + Math.random() * 4, r.z * 9 + (Math.random() - 0.5) * 5, 1.4 + Math.random(), 0.3, 0.7);
  Lyd.puf();
}
// Gnister fra stjernekasteren i hånden
const spids = new THREE.Vector3(), GNIST = ["#fff3a0", "#ffd23f", "#ffffff", "#ffb347"].map(f => new THREE.Color(f));
let gnistLyd = 0;
function stjernedrys(n, fart) {
  if (!håndDele?.flamme) return;
  håndDele.flamme.getWorldPosition(spids).applyMatrix4(kamera.matrixWorld);       // fra hånd-scenen ud i verdenen
  for (let i = 0; i < n; i++) partikel(spids.x, spids.y, spids.z, GNIST[i % GNIST.length], (Math.random() - 0.5) * fart, (Math.random() - 0.3) * fart, (Math.random() - 0.5) * fart, 0.25 + Math.random() * 0.3, 0.3, 0.3);
}

// ---------- Styring ----------
const tast = { frem: 0, tilbage: 0, venstre: 0, hoejre: 0, op: 0, ned: 0, hop: 0 };
let iGang = false, pause = false, sidsteHop = 0;

function hopTryk() {
  const nu = performance.now();
  if (nu - sidsteHop < 320) { sidsteHop = 0; skiftFlyv(); return; }       // dobbelttryk = flyv
  sidsteHop = nu;
  if (!sp.flyver && sp.jord) { sp.vel.y = HOP * mods.kraft.hop; Lyd.hop(); }
}
function skiftFlyv() {
  if (skyd.kører) return;
  if (!sp.flyver && !mods.flyvFri && mods.spørg("måFlyve", false)) return;          // 🧩 fx Overlevelse og Minibaner: ingen flyvning
  sp.flyver = !sp.flyver;
  if (sp.flyver) sp.vel.y = 4;
  Lyd.flyv(sp.flyver);
  document.body.classList.toggle("flyver", sp.flyver);
  besked(sp.flyver ? "Du flyver! 🕊️" : "Du går igen");
}

const TASTER = { KeyW: "frem", ArrowUp: "frem", KeyS: "tilbage", ArrowDown: "tilbage", KeyA: "venstre", ArrowLeft: "venstre", KeyD: "hoejre", ArrowRight: "hoejre", ShiftLeft: "ned", ShiftRight: "ned" };
window.addEventListener("keydown", e => {
  if (!iGang || pause) return;
  if (TASTER[e.code]) { tast[TASTER[e.code]] = 1; e.preventDefault(); }
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) hopTryk(); tast.hop = 1; }
  if (e.code === "KeyF" && !e.repeat) skiftFlyv();
  if (e.code === "KeyE" && !e.repeat) visInventar();
  if (e.code === "KeyQ" || e.code === "Digit0") vælgSlot(-1);
  if (/^Digit[1-9]$/.test(e.code)) vælgSlot(+e.code.slice(5) - 1);
  if ((e.code === "ShiftLeft" || e.code === "ShiftRight") && skyd.kører) { Lyd.klik(); skyd.stigUd(); }   // shift = stig ud af kampvognen
  if ((e.code === "ShiftLeft" || e.code === "ShiftRight") && (tog?.kører || ballon?.flyver)) { Lyd.klik(); if (!tog?.stigUd()) ballon?.stigUd(); }
});
window.addEventListener("keyup", e => { if (TASTER[e.code]) tast[TASTER[e.code]] = 0; if (e.code === "Space") tast.hop = 0; });
// Esc (eller E igen) lukker inventaret og menuen — før tasten når spillet, så E ikke åbner inventaret igen
window.addEventListener("keydown", e => {
  if (e.repeat || !(e.code === "Escape" || e.code === "KeyE")) return;
  for (const id of ["inventar", "menu", "verdener"]) if (!$(id).classList.contains("skjult") && (e.code === "Escape" || id === "inventar")) {
    Lyd.klik(); luk(id); e.stopPropagation(); return;
  }
}, true);
window.addEventListener("blur", () => { for (const k in tast) tast[k] = 0; });

// Knapper på skærmen (pile, hop, ned, flyv)
// Joysticket: træk knappen, og man går i den retning (jo længere ud, jo hurtigere). Også i kampvognen.
const joy = $("joystick"), knop = $("knop");
let joyId = null;
function joyFlyt(e) {
  const r = joy.getBoundingClientRect(), maks = r.width / 2 - 12;
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const l = Math.hypot(dx, dy);
  if (l > maks) { dx *= maks / l; dy *= maks / l; }
  knop.style.transform = `translate(${dx}px, ${dy}px)`;
  let x = dx / maks, y = dy / maks;
  if (Math.hypot(x, y) < 0.18) x = y = 0;                        // lidt dødt i midten, så man kan stå stille
  tast.hoejre = Math.max(0, x); tast.venstre = Math.max(0, -x); tast.frem = Math.max(0, -y); tast.tilbage = Math.max(0, y);
}
function joySlip() {
  joyId = null; joy.classList.remove("aktiv"); knop.style.transform = "";
  tast.frem = tast.tilbage = tast.venstre = tast.hoejre = 0;
}
joy.addEventListener("pointerdown", e => {
  e.preventDefault(); Lyd.klar();
  joyId = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (_) {}
  joy.classList.add("aktiv"); joyFlyt(e);
});
joy.addEventListener("pointermove", e => { if (e.pointerId === joyId) joyFlyt(e); });
for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) joy.addEventListener(n, e => { if (e.pointerId === joyId) joySlip(); });

document.querySelectorAll("[data-tast]").forEach(k => {
  const t = k.dataset.tast;
  const op = () => { tast[t] = 0; k.classList.remove("aktiv"); };
  k.addEventListener("pointerdown", e => {
    e.preventDefault(); Lyd.klar();
    try { k.setPointerCapture(e.pointerId); } catch (_) {}
    tast[t] = 1; k.classList.add("aktiv");
    if (t === "hop") hopTryk();
  });
  k.addEventListener("pointerup", op);
  k.addEventListener("pointercancel", op);
  k.addEventListener("lostpointercapture", op);
});
$("flyKnap").addEventListener("pointerdown", e => { e.preventDefault(); Lyd.klar(); skiftFlyv(); });

// Fingre på selve verdenen: træk = kig, tryk = byg (eller fjern med hammeren), hold = hak
const cv = $("scene"), fingre = new Map();
const FØL = { touch: 0.0065, pen: 0.0065, mouse: 0.0045 };
cv.addEventListener("pointerdown", e => {
  if (!iGang || pause) return;
  Lyd.klar();
  if (musKlik(e)) return;                                         // pc: musen er låst til spillet
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const f = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), flyttet: false, hakker: false, hak: 0, mål: null, type: e.pointerType, knap: e.button, lydT: 0 };
  fingre.set(e.pointerId, f);
  if (e.button === 2) { f.flyttet = true; tryk(e.clientX, e.clientY); }          // højreklik = byg
});
cv.addEventListener("pointermove", e => {
  const f = fingre.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX; f.y = e.clientY;
  if (!f.flyttet && !f.hakker && Math.hypot(f.x - f.sx, f.y - f.sy) > 10) f.flyttet = true;
  if (f.flyttet && !f.hakker) {
    const k = FØL[f.type] || 0.005;
    sp.yaw -= dx * k;
    sp.pitch = Math.max(-1.55, Math.min(1.55, sp.pitch - dy * k));
  }
});
const slip = e => {
  const f = fingre.get(e.pointerId);
  if (!f) return;
  fingre.delete(e.pointerId);
  if (!f.flyttet && !f.hakker && f.knap === 0 && performance.now() - f.t < 350) {
    if (mus && f.type === "mouse") musBrug(false, f.sx, f.sy); else tryk(f.sx, f.sy);   // musen uden lås: venstreklik = fjern
  }
};
cv.addEventListener("pointerup", slip);
cv.addEventListener("pointercancel", slip);
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("wheel", e => { e.preventDefault(); if (iGang) vælgSlot((gemt.valgt + (e.deltaY > 0 ? 2 : 10)) % 10 - 1); }, { passive: false });

// ---------- Mus og tastatur (pc) — som i Minecraft ----------
// Bruger man en mus, skjules joysticket og knapperne. Et klik låser musen til spillet (Esc slipper den):
// musen drejer kameraet, venstreklik fjerner (eller skyder), højreklik bygger og bruger det, man holder.
// Holder man knappen nede, bliver det ved. Rører man skærmen, kommer knapperne tilbage.
const KAN_LÅSE = "requestPointerLock" in cv;
let mus = KAN_LÅSE && !navigator.maxTouchPoints && matchMedia("(hover: hover) and (pointer: fine)").matches;
let musHold = null;                                               // { højre, t } mens en museknap holdes nede
function musLåst() { return document.pointerLockElement === cv; }
function sætMus(til) {
  mus = til && KAN_LÅSE;
  document.body.classList.toggle("mus", mus);
  $("startTekst").innerHTML = mus ? MUSHJÆLP : TRYKHJÆLP;
}
const TRYKHJÆLP = $("startTekst").innerHTML;
const MUSHJÆLP = "⌨️ WASD = gå &nbsp;·&nbsp; mellemrum = hop (to gange = flyv) &nbsp;·&nbsp; shift = ned<br>"
  + "🖱️ musen = kig &nbsp;·&nbsp; venstreklik = fjern &nbsp;·&nbsp; højreklik = byg<br>"
  + "1–9 og hjulet = vælg &nbsp;·&nbsp; E = alle blokke &nbsp;·&nbsp; Esc = få musen fri";
sætMus(mus);
document.addEventListener("pointerdown", e => {                   // hvilken slags "finger" bruger barnet?
  if (e.pointerType === "mouse" && !mus) sætMus(true);
  else if (e.pointerType === "touch" && mus) { sætMus(false); if (musLåst()) document.exitPointerLock(); }
}, true);
// Kan browseren ikke låse musen, trækker man i stedet med musen for at kigge (klik virker som før)
// (kun når barnet selv har klikket på spillet — og ikke lige efter Esc, for så må man ikke låse igen)
let låsVirker = KAN_LÅSE, sidstFri = 0, klikForsøg = 0;
function låsFejlede() {
  const nu = performance.now();
  if (nu - klikForsøg > 1500 || klikForsøg - sidstFri < 1500) return;
  låsVirker = false; document.body.classList.add("uden-lås");
}
function låsMus(klik = false) {
  if (!mus || !låsVirker || musLåst() || !iGang || pause) return;
  if (klik) klikForsøg = performance.now();
  try { const p = cv.requestPointerLock(); p?.catch?.(låsFejlede); } catch (_) { låsFejlede(); }
  if (klik) setTimeout(() => { if (!musLåst() && iGang && !pause) låsFejlede(); }, 1200);   // (nogle browsere svarer slet ikke)
}
document.addEventListener("pointerlockerror", låsFejlede);
document.addEventListener("pointerlockchange", () => {
  document.body.classList.toggle("låst", musLåst());
  if (!musLåst()) { musHold = null; sidstFri = performance.now(); }
});
document.addEventListener("mousemove", e => {                     // musen drejer kameraet
  if (!musLåst() || !iGang || pause) return;
  sp.yaw -= e.movementX * 0.0024;
  sp.pitch = Math.max(-1.55, Math.min(1.55, sp.pitch - e.movementY * 0.0024));
});
// Et klik på spillet: lås musen — eller, når den er låst, fjern (venstre) eller byg (højre) midt på skærmen
function musKlik(e) {
  if (!mus || !låsVirker || e.pointerType !== "mouse") return false;
  if (!musLåst()) { låsMus(true); return true; }
  if (e.button !== 0 && e.button !== 2) return true;
  musHold = { højre: e.button === 2, t: 0.3 };
  musBrug(musHold.højre);
  return true;
}
function musBrug(højre, x = window.innerWidth / 2, y = window.innerHeight / 2) {
  const s = valgtTing(), værk = s.v && VÆRKTØJ[s.v];
  const brug = højre || s.hammer || skyd.kører || værk?.våben || værk?.slange || værk?.fyrværkeri || værk?.tornado || værk?.frost;
  tryk(x, y, !brug);                                              // venstreklik med en blok i hånden = hammeren
}
cv.addEventListener("pointerup", e => { if (e.pointerType === "mouse") musHold = null; });
function opdaterMusHold(dt) {                                     // knappen holdes nede: bliv ved med at bygge, fjerne eller skyde
  if (!musHold || !musLåst()) return;
  if ((musHold.t -= dt) > 0) return;
  const værk = valgtTing().v && VÆRKTØJ[valgtTing().v];
  musHold.t = skyd.kører ? (skyd.kører.vand ? 0.1 : skyd.kører.bil ? 0.6 : 0.9) : værk?.hold || 0.25;
  musBrug(musHold.højre);
}

function opdaterHak(dt) {
  let f = null;
  for (const g of fingre.values()) {
    if (!g.flyttet && !g.hakker && g.knap === 0 && performance.now() - g.t > 300) g.hakker = true;
    if (g.hakker) f = g;
  }
  const værk = valgtTing().v && VÆRKTØJ[valgtTing().v];
  if (f && (værk?.hold || skyd.kører)) {
    markør.visible = revne.visible = false;
    if ((f.skudT = (f.skudT ?? 0) - dt) <= 0) { f.skudT = skyd.kører ? (skyd.kører.vand ? 0.1 : skyd.kører.bil ? 0.6 : 0.9) : værk.hold; tryk(f.x, f.y); }
    return;
  }
  const hit = f && stråleFra(f.x, f.y);
  if (!hit || BLOKKE[hit.id].uknuselig) { markør.visible = revne.visible = false; if (f) f.mål = null; return; }
  const nøgle = `${hit.x},${hit.y},${hit.z}`;
  if (f.mål !== nøgle) { f.mål = nøgle; f.hak = 0; }
  f.hak += dt / (BLOKKE[hit.id].kryds ? 0.08 : HAKTID);
  f.lydT -= dt;
  if (f.lydT <= 0) { Lyd.hak(BLOKKE[hit.id].lyd); f.lydT = 0.12; sving = Math.max(sving, 0.6); }
  markør.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
  revne.position.copy(markør.position);
  revne.scale.setScalar(1 + Math.sin(tid * 50) * 0.012 * f.hak);
  revne.material.opacity = Math.min(0.55, f.hak * 0.55);
  markør.visible = revne.visible = true;
  if (f.hak >= 1) { knus(hit); f.hak = 0; f.mål = null; }
}

// ---------- Rutsjebaner: står man på en, glider man af sig selv ned mod den næste, der ligger lavere ----------
// (og for enden flyver man ud — gerne i poolen)
const RUTSJ = 8.5;                                                  // farten ned ad rutsjebanen (blokke i sekundet)
let rutsjTid = 0, rutsjRet = null, rutsjLyd = 0;
const erRutsje = (x, y, z) => !!BLOKKE[verden.hent(x, y, z)]?.rutsje;
function rutsjRetning(x, y, z) {
  let bedst = null;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!erRutsje(x + dx, y - 1, z + dz) || verden.fast[verden.hent(x + dx, y, z + dz)]) continue;
    if (!bedst || (rutsjRet && dx === rutsjRet[0] && dz === rutsjRet[1])) bedst = [dx, dz];   // helst samme vej som før
  }
  if (!bedst && rutsjRet && rutsjTid > 0 && erRutsje(x + rutsjRet[0], y, z + rutsjRet[1])) bedst = rutsjRet;   // et fladt stykke
  return bedst;
}
function rutsj(underFod, dt) {
  rutsjLyd -= dt;
  if (sp.jord && !sp.flyver && BLOKKE[underFod]?.rutsje) {
    const ret = rutsjRetning(Math.floor(sp.pos.x), Math.floor(sp.pos.y - 0.1), Math.floor(sp.pos.z));
    if (ret) {
      if (rutsjTid <= 0 && rutsjLyd <= 0) { Lyd.rutsj(); rutsjLyd = 1.2; }
      rutsjRet = ret; rutsjTid = 0.35;
    }
  }
  if (rutsjTid <= 0) return;
  rutsjTid -= dt;
  sp.vel.x += (rutsjRet[0] * RUTSJ - sp.vel.x) * Math.min(1, dt * 6);
  sp.vel.z += (rutsjRet[1] * RUTSJ - sp.vel.z) * Math.min(1, dt * 6);
}
// Er der mere rutsjebane lige under en, hvor man er på vej hen?
function rutsjForan() {
  const x = Math.floor(sp.pos.x + rutsjRet[0] * 0.3), z = Math.floor(sp.pos.z + rutsjRet[1] * 0.3), y = Math.floor(sp.pos.y - 0.1);
  return erRutsje(x, y, z) || erRutsje(x, y - 1, z);
}

// ---------- Spillerens bevægelse ----------
let gangFase = 0, svømmer = false, skøjteTid = 0;
// På isen: små hvide sprøjt fra skøjterne — og efter et par sekunders glid tæller det som skøjteløb (Frostlandet)
function skøjt(dt) {
  skøjteTid += dt;
  if (Math.random() < dt * 14) partikel(sp.pos.x + (Math.random() - 0.5) * 0.5, sp.pos.y + 0.05, sp.pos.z + (Math.random() - 0.5) * 0.5, ISSPRØJT,
    -sp.vel.x * 0.15 + (Math.random() - 0.5), 1 + Math.random(), -sp.vel.z * 0.15 + (Math.random() - 0.5), 0.45, 0.6, 0.45);
  if (skøjteTid > 2.5) { skøjteTid = 0; eventyr?.hændelse("skøjt"); }
}
const ISSPRØJT = new THREE.Color("#eaf8ff");
// Kælketur: suser kælken stærkt i et par sekunder, tæller det som spådamens kælkeopgave
let kælkTid = 0, kælkTalt = false;
function kælkTur(dt) {
  const kv = skyd.kører, fart = Math.hypot(kv.vel.x, kv.vel.z);
  if (fart > 9) kælkTid += dt; else if (fart < 3) { kælkTid = 0; kælkTalt = false; }
  if (kælkTid > 1.5 && !kælkTalt) { kælkTalt = true; eventyr?.hændelse("kælk"); E.tekstPop(window.innerWidth / 2, window.innerHeight * 0.35, "Wiii! 🛷", { s: 56 }); }
}
let venteBesked = 0;
function opdaterSpiller(dt) {
  if (ONLINE || UENDELIG) {                         // stå stille, til jorden under en er hentet (eller lavet)
    const x = Math.floor(sp.pos.x), z = Math.floor(sp.pos.z);
    if (!verden.hentet(x, z)) { if ((venteBesked -= dt) <= 0) { besked("Henter verden… 🌍", 1500); venteBesked = 1.6; } return; }
    if (ventPåJord) { ventPåJord = false; sp.pos.y = verden.topY(x, z) + 1; sp.vel.set(0, 0, 0); }
    if (portalKom && [[-18, -18], [18, -18], [-18, 18], [18, 18]].every(([dx, dz]) => verden.hentet(Math.max(0, Math.min(verden.BX - 1, x + dx)), Math.max(0, Math.min(verden.BZ - 1, z + dz))))) {
      portalKom = false; ankomVedPortal();
    }
  }
  const frem = tast.frem - tast.tilbage, side = tast.hoejre - tast.venstre;
  const fx = -Math.sin(sp.yaw), fz = -Math.cos(sp.yaw), rx = Math.cos(sp.yaw), rz = -Math.sin(sp.yaw);
  let mx = fx * frem + rx * side, mz = fz * frem + rz * side;
  const l = Math.hypot(mx, mz);
  if (l > 1) { mx /= l; mz /= l; }
  const fod = verden.hent(Math.floor(sp.pos.x), Math.floor(sp.pos.y + 0.1), Math.floor(sp.pos.z));
  const krop = verden.hent(Math.floor(sp.pos.x), Math.floor(sp.pos.y + 0.9), Math.floor(sp.pos.z));
  const iVand = !sp.flyver && (cfg.undervand || verden.væske[fod] === "vand" || verden.væske[krop] === "vand");
  if (iVand !== svømmer) {                                                     // plask!
    svømmer = iVand;
    document.body.classList.toggle("svømmer", iVand);
    if (iVand && sp.vel.y < -4) { Lyd.plask(); stænk(sp.pos.x, sp.pos.y + 0.9, sp.pos.z, VANDFARVE, 16); }
  }
  const underFod = verden.hent(Math.floor(sp.pos.x), Math.floor(sp.pos.y - 0.1), Math.floor(sp.pos.z));
  const glat = sp.jord && !sp.flyver && BLOKKE[underFod]?.glat;                  // på is glider man
  if (glat && Math.hypot(sp.vel.x, sp.vel.z) > 4) skøjt(dt); else skøjteTid = Math.max(0, skøjteTid - dt * 0.5);
  const kraft = (UENDELIG && iVand && stenring?.har("hav") ? 2.6 : 1) * (kæmpeTid > 0 ? 1.8 : 1) * mods.kraft.fart;   // Havstenen, Atomstenen og mods
  const fart = (sp.flyver ? FLYV : iVand ? GÅ * (cfg.undervand ? 0.9 : 0.65) : glat ? GÅ * 1.5 : GÅ) * kraft, greb = glat ? 0.9 : sp.jord || sp.flyver || iVand ? 12 : 3;
  sp.vel.x += (mx * fart - sp.vel.x) * Math.min(1, dt * greb);
  sp.vel.z += (mz * fart - sp.vel.z) * Math.min(1, dt * greb);
  rutsj(underFod, dt);
  const pc = portalVent ? null : portalCelle();
  if (pc) {                                                                    // portalen holder en blødt fast i midten
    if (verden.portalLangsX(pc.x, pc.y, pc.z)) { sp.vel.z = (pc.z + 0.5 - sp.pos.z) * 5; sp.vel.x *= 0.3; }
    else { sp.vel.x = (pc.x + 0.5 - sp.pos.x) * 5; sp.vel.z *= 0.3; }
  }
  if (sp.flyver) {
    const op = (tast.hop || tast.op ? 1 : 0) - (tast.ned ? 1 : 0);
    sp.vel.y += (op * 7 - sp.vel.y) * Math.min(1, dt * 8);
  } else if (iVand) {                                                          // man flyder op · ⬇ dykker · ⬆ svømmer op
    const mål = tast.ned ? -3 : tast.hop || tast.op ? 3.5 : cfg.undervand ? -0.6 : 1.2;   // på havbunden synker man stille
    sp.vel.y += (mål - sp.vel.y) * Math.min(1, dt * 3);
  } else {
    if (tast.hop && sp.jord) { sp.vel.y = HOP * mods.kraft.hop; Lyd.hop(); }
    sp.vel.y = Math.max(-40, sp.vel.y - TYNGDE * dt);
    if (mods.kraft.fald) sp.vel.y = Math.max(sp.vel.y, -mods.kraft.fald);     // 🧩 glidevinger og fjerdrik: man daler langsomt
    if (rutsjTid > 0 && !sp.jord && rutsjForan()) sp.vel.y = Math.min(sp.vel.y, -RUTSJ);   // følg rutsjebanen ned
    if (faldskærm) sp.vel.y = Math.max(sp.vel.y, -4.2);                        // i faldskærm daler man langsomt
    if (svæveHop) sp.vel.y = Math.max(sp.vel.y, -5);                          // Skystenens kæmpehop daler blødt ned
  }
  const fald = sp.vel.y;
  const r = verden.bevæg(sp.pos, tmp.copy(sp.vel).multiplyScalar(dt), B, HØJ);
  const trampolin = r.jord && !sp.flyver && verden.hopperUnder(sp.pos, B);
  if (r.jord) {
    if (fald < -13 && !trampolin) Lyd.land();
    sp.vel.y = 0;
    if (sp.flyver && fald < -0.5) skiftFlyv();                                  // lander man, så går man igen
  }
  if (r.loft) sp.vel.y = Math.min(0, sp.vel.y);
  sp.jord = r.jord;
  if (r.jord) svæveHop = false;
  const superhop = trampolin && BLOKKE[verden.hent(Math.floor(sp.pos.x), Math.floor(sp.pos.y - 0.05), Math.floor(sp.pos.z))]?.superhop;
  if (trampolin) { sp.vel.y = superhop ? 28 : Math.min(17, Math.max(11, -fald)); sp.jord = false; Lyd.boing(); }   // boing!
  if (r.væg && sp.jord && l > 0.1) {                                            // hop selv op ad ét trin
    tmp.copy(sp.pos); tmp.y += 1.05; tmp.x += mx * 0.35; tmp.z += mz * 0.35;
    if (!verden.kolliderer(tmp, B, HØJ)) sp.vel.y = Math.max(HOP * 0.92, Math.sqrt(2 * TYNGDE * 1.3));
  }
  if (r.væg && iVand && l > 0.1) sp.vel.y = Math.max(sp.vel.y, 5.5);          // kravl op ad kanten
  tjekVarme(fod, krop, dt);
  const vandret = Math.hypot(sp.vel.x, sp.vel.z);
  if (sp.jord && vandret > 0.5) {
    const før = Math.floor(gangFase * 2);
    gangFase += vandret * dt * 0.5;
    if (Math.floor(gangFase * 2) !== før) {
      const under = verden.hent(Math.floor(sp.pos.x), Math.floor(sp.pos.y - 0.1), Math.floor(sp.pos.z));
      Lyd.skridt(BLOKKE[under]?.lyd);
    }
  }
  if (sp.pos.y < -10) startSted();
  if (cfg.undervand && sp.pos.y > OVERFLADE - 1.9) { sp.pos.y = OVERFLADE - 1.9; sp.vel.y = Math.min(0, sp.vel.y); }   // man kan ikke svømme op af havet
  opdaterPortal(dt);
}

// ---------- Hotbar, inventar og menu ----------
const ikonFor = s => (s.v ? værktøjIkon(s.v) : s.æg ? ægIkon(ægFarver(s)) : atlas.ikon(s.blok));
const navnFor = s => (s.hammer ? "Hammer" : s.v ? VÆRKTØJ[s.v].navn : s.æg ? (s.æg === "?" ? "Overraskelses-æg" : `${dyrDef(s.æg).navn}-æg`) : BLOKKE[s.blok].navn);

function tegnHotbar() {
  const hb = $("hotbar");
  hb.innerHTML = "";
  const hammer = document.createElement("button");
  hammer.className = "slot hammer" + (gemt.valgt < 0 ? " valgt" : "");
  hammer.dataset.i = -1; hammer.textContent = "🔨"; hammer.setAttribute("aria-label", "Hammer");
  hammer.addEventListener("pointerdown", e => { e.preventDefault(); Lyd.klar(); vælgSlot(-1); });
  hb.appendChild(hammer);
  gemt.hotbar.forEach((s, i) => {
    const b = document.createElement("button");
    b.className = "slot" + (i === gemt.valgt ? " valgt" : "");
    b.dataset.i = i;
    b.setAttribute("aria-label", navnFor(s));
    const img = new Image(); img.src = ikonFor(s); img.alt = "";
    b.appendChild(img);
    b.addEventListener("pointerdown", e => { e.preventDefault(); Lyd.klar(); vælgSlot(i); });
    hb.appendChild(b);
  });
  const mere = document.createElement("button");
  mere.className = "slot mere"; mere.textContent = "⋯"; mere.setAttribute("aria-label", "Flere blokke");
  mere.addEventListener("click", () => { Lyd.klar(); visInventar(); });
  hb.appendChild(mere);
  mods.kald("hotbar", hb);                                          // 🧩 fx Overlevelse: hvor mange har man af hver ting
}
let navnTimer = 0;
function vælgSlot(i) {
  if (i === gemt.valgt) return;
  gemt.valgt = i;
  document.querySelectorAll("#hotbar .slot[data-i]").forEach(b => b.classList.toggle("valgt", +b.dataset.i === i));
  opdaterHånd();
  Lyd.vælg();
  const n = $("tingNavn");
  n.textContent = navnFor(valgtTing()); n.classList.add("vis");
  clearTimeout(navnTimer); navnTimer = setTimeout(() => n.classList.remove("vis"), 1400);
  gemSnart();
}

function vis(id) {
  $(id).classList.remove("skjult"); pause = true; joySlip(); for (const k in tast) tast[k] = 0; fingre.clear();
  if (musLåst()) document.exitPointerLock();                       // musen skal kunne trykke i menuen
}
function luk(id) {
  $(id).classList.add("skjult"); pause = !!document.querySelector(".overlay:not(.skjult)");
  låsMus();                                                        // tilbage i spillet: musen låses igen
}
document.querySelectorAll("[data-luk]").forEach(b => b.addEventListener("click", () => { Lyd.klik(); luk(b.dataset.luk); }));

// Blokke, barnet har købt i butikken i Den uendelige verden (de kan bruges i alle verdener)
function købt(navn) {
  try { const ejer = JSON.parse(localStorage.getItem("broekraft-eventyr") || "{}").ejer || []; return VARER.some(v => v.blok === navn && ejer.includes(v.id)); }
  catch (_) { return false; }
}
// Læg en blok i hotbaren (en gave fra spådamen eller noget fra butikken) og vælg den
function givBlok(navn) {
  const v = navn.startsWith("v:") ? navn.slice(2) : null;          // "v:snebombe" er et værktøj, resten er blokke
  const id = v ? null : ID[navn];
  if (v ? !VÆRKTØJ[v] : id == null) return;
  const ting = v ? { v } : { blok: id }, samme = s => (v ? s.v === v : s.blok === id);
  let plads = gemt.hotbar.findIndex(samme);
  if (plads < 0) {
    const ledig = s => s.blok != null && !BLOKKE[s.blok].butik && !BLOKKE[s.blok].fyrværkeri;   // en almindelig blok må gerne vige
    plads = gemt.valgt >= 0 && ledig(gemt.hotbar[gemt.valgt]) ? gemt.valgt : gemt.hotbar.findIndex(ledig);
    if (plads < 0) plads = 0;
    gemt.hotbar[plads] = ting;
  }
  gemt.valgt = plads;
  tegnHotbar(); opdaterHånd(); Lyd.vælg(); gemSnart();
  besked(`🎒 ${v ? VÆRKTØJ[v].navn : navn} ligger nu i din hotbar`, 2500);
}

// Inventaret: faner med kategorier foroven (⭐ Alle viser det hele, delt op med overskrifter)
const NYE_BLOKKE = ID["Rød lampe"];                                 // blokke fra og med denne er nye (de får et lille NY-mærke)
let invFane = læs("broekraft-fane", "alle");
function katAf(s) {
  if (s.æg) return "dyr";
  if (s.v) { const v = VÆRKTØJ[s.v]; return v.mod ? "mods" : v.våben || v.tornado ? "våben" : v.fyrværkeri ? "fyrværkeri" : "værktøj"; }
  return kategoriAf(BLOKKE[s.blok]);
}
function visInventar() {
  if (mods.spørg("inventar", true)) return;                        // 🧩 Overlevelse viser sin egen rygsæk
  const alt = [
    ...Object.keys(VÆRKTØJ).filter(v => !VÆRKTØJ[v].skjult).map(v => ({ v })),
    ...BLOKKE.map((b, id) => (b && !modBlokFra(b) && (!b.skjult || (b.butik && købt(b.navn))) ? { blok: id } : null)).filter(Boolean),
    { æg: "?" }, ...DYR.map(d => ({ æg: d.id })),
  ];
  const grupper = new Map(KATEGORIER.filter(k => k.id !== "alle").map(k => [k.id, []]));
  for (const s of alt) (grupper.get(katAf(s)) || grupper.get("andet")).push(s);
  if (invFane !== "alle" && !grupper.get(invFane)?.length) invFane = "alle";
  // Fanerne (kun dem, der har noget i sig)
  const faner = $("invFaner");
  faner.innerHTML = "";
  for (const k of KATEGORIER) {
    if (k.id !== "alle" && !grupper.get(k.id).length) continue;
    const f = document.createElement("button");
    f.className = "inv-fane" + (k.id === invFane ? " valgt" : "");
    f.style.setProperty("--kat", k.farve);
    f.innerHTML = `<b>${k.ikon}</b>${k.navn}`;
    f.addEventListener("click", () => { invFane = k.id; localStorage.setItem("broekraft-fane", JSON.stringify(k.id)); Lyd.klik(); visInventar(); });
    faner.appendChild(f);
  }
  // Tingene (under ⭐ Alle med en overskrift for hver kategori)
  const grid = $("invGrid"), i = valgtTing();
  grid.innerHTML = "";
  for (const k of KATEGORIER) {
    const ting = grupper.get(k.id);
    if (!ting?.length || (invFane !== "alle" && invFane !== k.id)) continue;
    if (invFane === "alle") {
      const o = document.createElement("div");
      o.className = "inv-overskrift"; o.style.setProperty("--kat", k.farve);
      o.textContent = `${k.ikon} ${k.navn}`;
      grid.appendChild(o);
    }
    for (const s of ting) grid.appendChild(invKort(s, k.farve, i));
  }
  grid.scrollTop = 0;
  vis("inventar");
}
function invKort(s, farve, iHånd) {
  const b = document.createElement("button");
  b.className = "inv-ting" + ((s.blok != null && s.blok === iHånd.blok) || (s.v && s.v === iHånd.v) ? " i-hånd" : "");
  b.style.setProperty("--kat", farve);
  const img = new Image(); img.src = ikonFor(s); img.alt = "";
  const t = document.createElement("span"); t.textContent = navnFor(s);
  b.append(img, t);
  if (s.blok >= NYE_BLOKKE) { const n = document.createElement("span"); n.className = "ny-mærke"; n.textContent = "NY"; b.appendChild(n); }
  b.addEventListener("click", () => {
    const plads = gemt.valgt < 0 ? 0 : gemt.valgt;
    gemt.hotbar[plads] = { ...s }; gemt.valgt = plads;
    tegnHotbar(); opdaterHånd(); Lyd.vælg(); gemSnart();
    luk("inventar");
  });
  return b;
}

// Verdener man kan "hente" og skifte imellem
function visVerdener() {
  const grid = $("verdenGrid");
  grid.innerHTML = "";
  for (const v of VERDENER) {
    if (v.skjult && !læsSten().finale && v.id !== cfg.id) continue;              // guldslottet er hemmeligt
    const kort = verdenKort(v, v.navn, v.tekst, v.id === cfg.id ? "▶ Du er her" : hentet.includes(v.id) ? "▶ Spil" : "⬇ Hent", () => vælgVerden(v));
    if (v.id === cfg.id) kort.classList.add("her");
    grid.appendChild(kort);
  }
  vis("verdener");
}
// Ét kort med verdenens farver, ikon, et par af dens blokke, navn, tekst og en knap
function verdenKort(v, navnTekst, tekstTekst, knapTekst, vedTryk) {
  const kort = document.createElement("div");
  kort.className = "verden-kort";
  kort.style.background = `linear-gradient(165deg, ${v.himmel[0]}, ${v.himmel[1]})`;
  const top = document.createElement("div"); top.className = "verden-top";
  const ikon = document.createElement("span"); ikon.className = "verden-ikon"; ikon.textContent = v.ikon;
  top.appendChild(ikon);
  for (const n of v.vis) { const img = new Image(); img.src = atlas.ikon(ID[n]); img.alt = ""; top.appendChild(img); }
  const navn = document.createElement("div"); navn.className = "verden-navn"; navn.textContent = navnTekst;
  const tekst = document.createElement("div"); tekst.className = "verden-tekst"; tekst.textContent = tekstTekst;
  const knap = document.createElement("button"); knap.className = "mc";
  knap.textContent = knapTekst; knap.disabled = !vedTryk;
  if (vedTryk) knap.addEventListener("click", vedTryk);
  kort.append(top, navn, tekst, knap);
  return kort;
}
function vælgVerden(v) {
  Lyd.klar(); Lyd.klik();
  if (v.id === cfg.id) { luk("verdener"); if (!iGang) startSpil(); return; }
  if (hentet.includes(v.id)) { skiftTil(v); return; }
  // "Download" — en lille statuslinje mens verdenen bliver gjort klar
  vis("henter");
  $("henterNavn").textContent = `Henter ${v.navn} ${v.ikon}`;
  const fyld = $("henterFyld"), tekst = $("henterTekst");
  let p = 0;
  (function trin() {
    p = Math.min(100, p + 4 + Math.random() * 9);
    fyld.style.width = p + "%";
    tekst.textContent = `${v.hent[Math.min(v.hent.length - 1, Math.floor(p / 100 * v.hent.length))]}  ${Math.round(p)}%`;
    Lyd.klik();
    if (p < 100) { setTimeout(trin, 90 + Math.random() * 90); return; }
    hentet.push(v.id); skriv("broekraft-hentet", hentet);
    Lyd.æg(); tekst.textContent = "Færdig! ✓";
    setTimeout(() => skiftTil(v), 700);
  })();
}
function skiftTil(v) {
  gem();
  skriv("broekraft-verden", v.id);
  try { sessionStorage.setItem("broekraft-start", "1"); } catch (_) {}
  if (ONLINE) { stopTale(); net?.luk(); location.href = location.pathname; return; }   // sammen: videre på sin egen tablet
  location.reload();
}

$("verdenKnap").addEventListener("click", () => { Lyd.klar(); Lyd.klik(); visVerdener(); });
$("skiftVerden").addEventListener("click", () => { Lyd.klik(); luk("menu"); visVerdener(); });
$("menuKnap").addEventListener("click", () => { Lyd.klik(); $("musikKnap").textContent = musikTekst(); nyTryk = 0; $("nyVerden").textContent = "🔄 Start forfra"; vis("menu"); });
const ildTekst = () => (gemt.ildBreder !== false ? "🔥 Ild breder sig: TIL" : "🔥 Ild breder sig: FRA");
$("menuKnap").addEventListener("click", () => { $("ildKnap").textContent = ildTekst(); });
$("ildKnap").addEventListener("click", () => {
  gemt.ildBreder = gemt.ildBreder === false;
  if (sim) sim.ildBreder = gemt.ildBreder;
  Lyd.klik(); $("ildKnap").textContent = ildTekst(); gemSnart();
});
// Baggrundsmusik: tryk for at skifte mellem stille, hardstyle, rock, 8-bit og fra (gælder alle verdener)
let musikStil = læs("broekraft-musikstil", læs("broekraft-musik", true) === false ? "fra" : "stille");
const musikTekst = () => `🎵 Musik: ${(Lyd.MUSIKSTILE.find(m => m.id === musikStil) || Lyd.MUSIKSTILE[0]).navn}`;
$("musikKnap").addEventListener("click", () => {
  const i = Lyd.MUSIKSTILE.findIndex(m => m.id === musikStil);
  musikStil = Lyd.MUSIKSTILE[(i + 1) % Lyd.MUSIKSTILE.length].id;
  skriv("broekraft-musikstil", musikStil); gemt.musik = musikStil !== "fra"; gemSnart();
  Lyd.klar(); Lyd.sætMusikStil(musikStil); Lyd.klik();
  $("musikKnap").textContent = musikTekst();
});
// Døgnet: tryk for at skifte mellem dag, aften, nat og et døgn, der går rundt. Sammen gælder det for alle i verdenen
// (serveren husker det og fortæller de andre — kan den ikke det endnu, gælder det kun her på tabletten).
function sætDøgn(t, { fra = null, stille = false } = {}) {
  if (!DØGNTILSTANDE.includes(t)) return;
  const nyt = t !== dagNat.tilstand;
  gemt.døgn = t; dagNat.sætTilstand(t); gemSnart();
  $("doegnKnap").textContent = DØGNNAVN[t];
  if (nyt && !stille) besked(fra != null && andre.has(fra) ? `${figurIkon(andre.get(fra).figur)} ${DØGNBESKED[t]}` : DØGNBESKED[t], 2500);
}
$("doegnKnap").textContent = DØGNNAVN[dagNat.tilstand];
let døgnSendT = 0;
$("doegnKnap").addEventListener("click", () => {
  const t = DØGNTILSTANDE[(DØGNTILSTANDE.indexOf(dagNat.tilstand) + 1) % DØGNTILSTANDE.length];
  Lyd.klik(); sætDøgn(t, { stille: true });
  if (!ONLINE) return;
  clearTimeout(døgnSendT);                                        // sammen: send først, når barnet er færdig med at trykke
  døgnSendT = setTimeout(() => {
    const t = dagNat.tilstand;
    if (net) net.døgn ? net.døgn(t) : net.send({ t: "døgn", tilstand: t });   // en ældre server ignorerer beskeden
  }, 700);
});
$("musikKnap").textContent = musikTekst();
$("kortKnap").addEventListener("click", () => { Lyd.klar(); Lyd.klik(); kort?.vis(); });   // Den uendelige verden: kortet
$("hjemKnap").addEventListener("click", () => { $("hjemStart").click(); besked("🏡 Hjem igen!", 1600); });   // Uendelighedsverdenen: hjem til pladsen
$("hjemStart").addEventListener("click", () => { Lyd.klik(); skyd.stigUd(); if (tog) tog.kører = false; if (ballon) ballon.flyver = ballon.lander = false; tornado.slip(); nytår.tur = null; startSted(); if (sp.flyver) skiftFlyv(); luk("menu"); gemSnart(); });
$("udsynKnap").textContent = `👀 Udsyn: ${UDSYN[udsynNr].navn}`;
$("udsynKnap").addEventListener("click", () => {                  // hvor langt kan man se (online)
  udsynNr = (udsynNr + 1) % UDSYN.length; skriv("broekraft-udsyn", udsynNr); Lyd.klik();
  [scene.fog.near, scene.fog.far] = UDSYN[udsynNr].tåge;
  net?.udsyn(UDSYN[udsynNr].r);
  $("udsynKnap").textContent = `👀 Udsyn: ${UDSYN[udsynNr].navn}`;
});
$("forladKnap").addEventListener("click", () => { Lyd.klik(); stopTale(); net?.luk(); location.href = "/"; });
let nyTryk = 0;
$("nyVerden").addEventListener("click", () => {
  Lyd.klik();
  if (Date.now() - nyTryk > 4000) { nyTryk = Date.now(); $("nyVerden").textContent = "Er du sikker? Tryk igen 🔄"; return; }
  clearTimeout(gemTimer);
  gemt = { frø: (Math.random() * 2 ** 31) | 0, ændringer: {}, hotbar: gemt.hotbar, valgt: gemt.valgt, musik: gemt.musik };
  try { localStorage.setItem(GEM, JSON.stringify(gemt)); sessionStorage.setItem("broekraft-start", "1"); } catch (_) {}
  window.removeEventListener("pagehide", gem);
  location.reload();
});

let beskedTimer = 0;
function besked(tekst, ms = 2200) {
  const b = $("besked");
  b.textContent = tekst; b.classList.add("vis");
  clearTimeout(beskedTimer); beskedTimer = setTimeout(() => b.classList.remove("vis"), ms);
}

// ---------- Tegn hver frame ----------
// Mål selve billedfladen (ikke vinduet), så billedet aldrig bliver strakt — heller ikke når telefonen vendes
function størrelse() {
  const el = renderer.domElement, w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.fov = w / h < 1 ? 80 : 70;
  kamera.updateProjectionMatrix();
}
window.Effekter.vedStørrelse(størrelse);
størrelse();

// ---------- Brandmandsbyen: huse, der af og til brænder (kun alene — sammen styrer serveren ilden) ----------
const RØGMØRK = new THREE.Color("#4a4a4e");
const brand = cfg.brand && !ONLINE ? new Brandvæsen(verden, {
  sæt: (x, y, z, id) => verden.sæt(x, y, z, id),
  røg: (x, y, z) => partikel(x + (Math.random() - 0.5) * 0.8, y, z + (Math.random() - 0.5) * 0.8, RØGMØRK,
    (Math.random() - 0.5) * 0.6, 2.4 + Math.random(), (Math.random() - 0.5) * 0.6, 3.6, -0.1, 6),
  besked, alarm: () => Lyd.sirene(),
  reddet: (x, y, z) => {
    nyePoint(5); Lyd.reddet(); besked("🚒 Du reddede huset! ⭐", 3500);
    const p = tilSkærm({ x, y, z }); E.konfetti(p.x, p.y, { antal: 50 });
  },
}) : null;

// ---------- Den uendelige verden: toget, ballonen, spådamen, de magiske sten og guldslottet ----------
let kæmpeTid = 0, svæveHop = false;                              // Atomstenen og Skystenen
const smådyr = UENDELIG && !FROST ? new Smådyr({ scene, sp, land, verden })   // sommerfugle, bier og drager i luften (ikke i Frostlandet)
  : cfg.enhjørninger ? new Smådyr({ scene, sp, land: { årstid: () => "forår" }, verden }) : null;   // Enhjørningeland: sommerfugle
const tog = UENDELIG ? new Tog({ scene, sp, lyd: Lyd, besked, gem: gemSnart, tilstand: gemt.tog, vedAfgang: () => eventyr?.hændelse("tog"), baner: FROST ? FROSTBANER : null }) : null;
const ballon = UENDELIG ? new Ballon({ scene, verden, sp, lyd: Lyd, besked, gem: gemSnart, pos: gemt.ballon }) : null;
const fest = () => { E.fest(window.innerWidth / 2, window.innerHeight * 0.4); };
// Enhjørningeland: føllene, der skal hjem til stalden, og regnbuesporet, når man rider (enhjoerninger.js)
const føljagt = cfg.enhjørninger ? new Føljagt({
  sp, verden, dyr, nytDyr, dyrDef, stald: cfg.stald(VX, VZ), partikel, lyd: Lyd, besked, fest,
  fyrværkeri: (x, y, z) => fællesRaket(x, y, z), rider: () => skyd.kører?.dyrDef?.id, andre: () => andre.values(),
}) : null;
function guldRegn() {                                            // guldmønter, der regner ned omkring barnet
  for (let i = 0; i < 50; i++) partikel(sp.pos.x + (Math.random() - 0.5) * 4, sp.pos.y + 3 + Math.random() * 2, sp.pos.z + (Math.random() - 0.5) * 4,
    GULDMØNT[i % 3], (Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2, 1.6, 1, 1.2);
}
function rejsTil(id, medFøniks) {                                // til en anden verden (med portal — eller på føniksens ryg)
  const v = VERDENER.find(w => w.id === id);
  if (!v) return;
  if (!medFøniks && !ONLINE) { portalTil(v); return; }
  if (medFøniks) try { sessionStorage.setItem("broekraft-føniks", "1"); } catch (_) {}
  if (!hentet.includes(v.id)) { hentet.push(v.id); skriv("broekraft-hentet", hentet); }
  skiftTil(v);
}
const stenJagt = !ONLINE ? new StenJagt({ scene, verden, cfg, sp, lyd: Lyd, besked, fest, sig, vælg, rejsHjem: () => rejsTil("uendelig") }) : null;
const stenring = UENDELIG ? new Stenring({
  scene, sp, lyd: Lyd, besked, sig, fest, partikel, dagNat, føniksKommer,
  flash: farve => E.flash(farve), rejsTil, kraft: brugKraft,
}) : null;
// Frostlandet: nordlyskrystallerne, isslottet, slæden, yetien, isstaven og glimtene i luften (frost.js)
frost = FROST ? new Frost({
  scene, verden, sp, kamera, dyr, land, lyd: Lyd, besked, sig, fest, guldRegn, fyrværkeriShow, partikel, sætHer,
  nøgle: SERVERLAND ? `broekraft-frost-server-${ONLINE_ID}` : `broekraft-frost-${landFrø}`,   // hvad tabletten husker
  del: (slags, d) => delEffekt(slags, d), ur: () => Date.now() + urForskel,
  flash: f => E.flash(f), konfetti: () => E.konfetti(window.innerWidth / 2, 90, { antal: 90 }), eventyr: () => eventyr,
  nytDyr, dyrDef, puf, slag, monster: monsterVæk, flytTil, nordlysPuls: sek => { nordlysPuls = Math.max(nordlysPuls, sek); }, nat: () => dagNat.nat,
  isøerne: () => isøerne,
}) : null;
const eventyr = EVENTYR ? new Eventyr({
  scene, sp, dyr, nytDyr, dyrDef, land, lyd: Lyd, besked, fest, guldRegn, hjem: UENDELIG, krone: () => læsSten().krone,
  rider: () => skyd.kører?.dyrDef?.id, bygHus: lilleHus, fyrværkeriShow, givBlok,
  opgaver: FROST ? FROSTOPGAVER : null, frost: FROST,
  sten: frost ? frost.jagt() : {
    mangler: () => { const x = STEN.find(y => !læsSten().fundet.includes(y.id)); return x ? { ...x, verden: x.verdenNavn } : null; },
    fundet: () => læsSten().fundet, alle: () => STEN, rejsTil: x => rejsTil(STEN.find(y => y.id === x.id).verden),
  },
}) : null;
// Landsbyboerne går efter det fælles ur (det samme som døgnet), så de står det samme sted på alle tablets (landsbyboer.js)
const landsbyboere = UENDELIG ? new Landsbyboere({
  scene, verden, land, sp, lyd: Lyd, besked, sig, givBlok, fest,
  liste: FROST ? FROSTBOER : null, hjemme: FROST ? ["kakao", "skoejte", "nordlys"] : null,
  ur: () => Date.now() + urForskel, nat: () => dagNat.nat, vedHilsen: () => eventyr?.hændelse("landsbybo"),
}) : null;
// Isøerne: raketten, laviner, tossetoiletter og drillenisser (isoerne.js) — raketterne kun i Frostlandet
const isøerne = new Isøerne({
  scene, verden, sp, dyr, lyd: Lyd, besked, sig, partikel, fx: E, tilSkærm, tal: visTal, flytTil, frost: FROST,
  stopFlyv: () => { if (sp.flyver) skiftFlyv(); }, kører: () => skyd.kører, skyd, eventyr: () => eventyr,
  online: ONLINE, net: () => net, sæt: (x, y, z, id) => { verden.sæt(x, y, z, id); gemSnart(); },
  puf: d => { monsterVæk(d); puf(d); }, ryst: n => { rystelse = Math.min(2.4, rystelse + n); },
});
// Sengene: sov til det bliver morgen — sammen, når alle sover (soevn.js)
const søvn = new Søvn({
  dagNat, online: ONLINE, net: () => net, lyd: Lyd, besked, sig, sætDøgn: t => sætDøgn(t, { stille: true }), eventyr: () => eventyr,
  antal: () => andre.size + 1, stopFlyv: () => { if (sp.flyver) skiftFlyv(); },
});
const guldslot = GULDSLOT ? new Guldslot({
  scene, sp, lyd: Lyd, besked, sig, fest, partikel, føniksKommer, gård: cfg.gård(VX, VZ), rejsTil,
  flash: farve => E.flash(farve), fyrværkeri: fyrværkeriShow,
}) : null;
if (GULDSLOT) {                                                  // spådamen står i slotsgården
  document.body.classList.add("guldslot");
  const g = cfg.gård(VX, VZ);
  eventyr.figur("spådame", g.x - 3.5, g.y + 1, g.z - 4.5, 0, true);
}
// Superkræfterne fra de magiske sten
function brugKraft(navn) {
  Lyd.klar();
  if (navn === "dino") {                                         // 🦖 en dino, man kan ride på
    const d = nytDyr(dyrDef("triceratops"), sp.pos.x + 2.5, sp.pos.y + 0.5, sp.pos.z + 1);
    E.konfetti(window.innerWidth / 2, window.innerHeight / 2, { antal: 30 });
    setTimeout(() => rid(d), 500);
  } else if (navn === "stjerne") {                               // ✨ stjerner og fyrværkeri dér, hvor man kigger
    const r = new THREE.Vector3(); kamera.getWorldDirection(r);
    const p = kamera.position.clone().addScaledVector(r, 14);
    for (let i = 0; i < 5; i++) setTimeout(() => fællesRaket(p.x + (Math.random() - 0.5) * 6, Math.max(p.y, sp.pos.y + 2), p.z + (Math.random() - 0.5) * 6), i * (ONLINE ? 550 : 180));
    stjernedrys(40, 3);
  } else if (navn === "atom") {                                  // 💪 kæmpestor i 20 sekunder
    kæmpeTid = 20; rystelse = Math.max(rystelse, 0.6); Lyd.bum?.();
    besked("💪 Du er KÆMPESTOR!", 2500);
  } else if (navn === "sky") {                                   // 🦘 et kæmpehop, der daler blødt ned
    if (sp.flyver) skiftFlyv();
    sp.vel.y = 24; sp.jord = false; svæveHop = true; Lyd.boing();
  }
}
// Et lille hus fra butikken: bygges foran barnet
function lilleHus() {
  const r = new THREE.Vector3(); kamera.getWorldDirection(r); r.y = 0; r.normalize();
  const cx = Math.floor(sp.pos.x + r.x * 5), cz = Math.floor(sp.pos.z + r.z * 5), y0 = verden.topY(cx, cz);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const x = cx + dx, z = cz + dz, kant = Math.abs(dx) === 2 || Math.abs(dz) === 2;
    sætHer(x, y0, z, ID.Planker);
    for (let y = y0 + 1; y <= y0 + 3; y++) sætHer(x, y, z, kant ? (y === y0 + 2 && (dx === 0 || dz === 0) ? ID.Glas : ID.Planker) : 0);
  }
  for (let l = 0; l < 3; l++) for (let dx = -3 + l; dx <= 3 - l; dx++) for (let dz = -3 + l; dz <= 3 - l; dz++) sætHer(cx + dx, y0 + 4 + l, cz + dz, ID.Tagsten);
  const dx = Math.abs(r.x) > Math.abs(r.z) ? -Math.sign(r.x) : 0, dz = dx ? 0 : -Math.sign(r.z);   // døren vender mod barnet
  sætHer(cx + dx * 2, y0 + 1, cz + dz * 2, 0); sætHer(cx + dx * 2, y0 + 2, cz + dz * 2, 0);
  sætHer(cx, y0 + 3, cz, ID.Lampe);
  gemSnart(); fest();
}
// Et fyrværkeri-show over barnet
function fyrværkeriShow() {
  for (let i = 0; i < 14; i++) setTimeout(() => fællesRaket(sp.pos.x + (Math.random() - 0.5) * 24, sp.pos.y + 1, sp.pos.z - 8 - Math.random() * 16), i * (ONLINE ? 550 : 350));
}
// En raket, som alle kan se: sammen sender serveren den til alle (også tilbage hertil)
function fællesRaket(x, y, z) { if (ONLINE) net?.fyrværkeri(x, y, z); else fyr.raket(x, y, z); }

// ---------- Sammen: det, der kun er til at se på, vises også på de andre tablets ----------
// Skud, der flyver, missiler, svampeskyer, tændte bomber og droner. Serveren sender det videre til de
// andre i samme verden (kræver server med "effekt" — se OVERDRAGELSE-CODEX-EFFEKTER.md); ældre servere
// ignorerer det. Blokkene og selve braget styrer serveren stadig selv.
let effektKvote = 8;
function delEffekt(slags, data) {
  if (!ONLINE || !net?.effekt || effektKvote < 1) return;
  effektKvote--; net.effekt(slags, data);
}
setInterval(() => { effektKvote = Math.min(8, effektKvote + 4); }, 500);   // højst otte i sekundet
function fremmedEffekt({ fra, slags, ...d }) {
  if (fra === minId || !iGang) return;
  const tal = (...n) => n.every(Number.isFinite);
  if (slags === "nordlys") { frost?.fremmed(slags, d, hvemEr(fra)); return; }      // Frostlandet: krystaller, yeti og fest — uanset afstand
  if (tal(d.x, d.z) && Math.hypot(d.x - sp.pos.x, d.z - sp.pos.z) > 160) return;   // for langt væk til at se
  if (slags === "skud") skyd.fremmedSkud(d);
  else if (slags === "missil") atom.fremmedMissil(d);
  else if (slags === "svampesky" && tal(d.x, d.y, d.z) && STØRRELSE[d.str]) atomEksplosion(d.x, d.y, d.z, true, d.str, true);
  else if (slags === "lunte" && tal(d.x, d.y, d.z, d.lunte) && (BLOKKE[d.id]?.tnt || BLOKKE[d.id]?.atom)) tændTNT(Math.floor(d.x), Math.floor(d.y), Math.floor(d.z), Math.max(0.2, Math.min(6, d.lunte)), true, d.id, false, true);
  else if (slags === "droner" && tal(d.x, d.y, d.z)) fyr.droneshow(d.x, d.y, d.z);
  else if (slags === "isstråle" && tal(d.x, d.y, d.z, d.vx, d.vy, d.vz)) frost?.fremmed(slags, d);
}
// Hvem er det? Den andens figur, fx "🐷 Grisen" (ellers "En ven")
function hvemEr(id) { const f = andre.get(id), d = f && FIGURER.find(x => x.id === f.figur); return d ? `${d.ikon} ${d.navn}` : "En ven"; }

let tid = 0, sidst = performance.now(), fejlVist = false, skjulT = 0;
// Fototilstand (?debug&foto): ingen knapper og ingen hånd — til billederne på forsiden
let fotoTilstand = PARAM.has("foto") && PARAM.has("debug");
document.body.classList.toggle("foto", fotoTilstand);
renderer.setAnimationLoop(nu => {
  try { tegnFrame(nu); } catch (fejl) { if (!fejlVist) { fejlVist = true; console.error(fejl); } }   // spillet kører videre selv hvis noget går galt
});
function tegnFrame(nu) {
  const dt = Math.max(0, Math.min(0.05, (nu - sidst) / 1000));
  sidst = nu; tid += dt;
  if (iGang && !pause) {
    if (skyd.kører) { skyd.styr(tast, sp.yaw, dt); sp.pitch = Math.max(-1.1, Math.min(0.45, sp.pitch)); if (skyd.kører?.kælk) kælkTur(dt); }
    else if (!tornado.styrSpiller(dt) && !nytår.styrSpiller(dt) && !tog?.styrSpiller(dt) && !ballon?.styrSpiller(dt, tast, sp.yaw)
      && !stenring?.styrSpiller() && !guldslot?.styrSpiller()) opdaterSpiller(dt);   // i en tornado, en gondol, et tog, en ballon eller på føniksen styrer de
    tog?.opdater(dt, tid); ballon?.opdater(dt); eventyr?.opdater(dt, tid); frost?.opdater(dt); isøerne.opdater(dt); søvn.opdater(dt); landsbyboere?.opdater(dt); smådyr?.opdater(dt, tid, dagNat ? !dagNat.nat : true); føljagt?.opdater(dt); stenJagt?.opdater(dt); stenring?.opdater(dt); guldslot?.opdater(dt);
    if (kæmpeTid > 0 && (kæmpeTid -= dt) <= 0) besked("Du er lille igen 🙂", 1500);
    const iKøretøj = !!(skyd.kører || tog?.kører || ballon?.flyver);
    if (iKøretøj !== document.body.classList.contains("i-kampvogn")) document.body.classList.toggle("i-kampvogn", iKøretøj);
    document.body.classList.toggle("i-ballon", !!ballon?.flyver);
    opdaterHak(dt); opdaterMusHold(dt); genfød(dt); opdaterTNT(dt); sim?.tick(dt); opdaterGløder(dt); mods.opdater(dt, tid);
    skyd.opdater(dt); fyr.opdater(dt); brand?.opdater(dt, sp.pos); opdaterKugler(dt); opdaterSpirer(dt); opdaterVulkan(dt); opdaterGløddyr(dt);
    tornado.opdater(dt); nytår.opdater(dt, tid); opdaterKraterGlød(dt); opdaterDamp(dt); opdaterSirener(dt);
    if (bilSteder.length) lavBiler();
    if (valgtTing().v === "stjernekaster" && !skyd.kører) {
      stjernedrys(3, 1.6);
      if ((gnistLyd -= dt) <= 0) { gnistLyd = 0.15; Lyd.gnistre(); }
    }
  }
  else if (!iGang) sp.yaw += dt * 0.06;                                           // titelskærm: kig langsomt rundt
  if (!iGang || pause) tornado.stille();
  for (const d of dyr) d.opdater(dt, sp.pos);
  if (ONLINE) opdaterOnline(dt);
  if (UENDELIG && !ONLINE) opdaterLand(dt);
  verden.opdater(ONLINE ? 6 : UENDELIG ? 6 : verden.snavset.size > 40 ? 12 : 4);
  if ((skjulT -= dt) <= 0) { skjulT = 0.25; verden.skjulFjerne(kamera.position.x, kamera.position.z, scene.fog.far + 8); }   // kun det, man kan se
  animerVæsker();
  tegnPortalSlør(dt);
  opdaterStykker(dt);
  brag.opdater(dt);
  røg.opdater(dt, kamera.position);
  atom.opdater(dt); opdaterHimmelGlød(dt);
  for (const s of skyer) {                                                        // skyerne driver og følger med
    s.position.x += dt * 0.8;
    if (s.position.x - kamera.position.x > 120) s.position.x -= 240; else if (s.position.x - kamera.position.x < -120) s.position.x += 240;
    if (s.position.z - kamera.position.z > 120) s.position.z -= 240; else if (s.position.z - kamera.position.z < -120) s.position.z += 240;
  }

  const bob = sp.jord && !sp.flyver ? Math.abs(Math.sin(gangFase * Math.PI)) * 0.06 : 0;
  if (skyd.kører) {                                                               // kameraet bag og over kampvognen
    const kv = skyd.kører, cp = Math.cos(sp.pitch), fx = -Math.sin(sp.yaw) * cp, fy = Math.sin(sp.pitch), fz = -Math.cos(sp.yaw) * cp;
    const maks = kv.dyrDef ? 5.5 : 7.5, op = kv.dyrDef ? 2 : 2.4;                // dyrene er mindre end bilerne
    let afst = maks;
    for (let d = 1.5; d <= maks; d += 0.5) if (verden.erFast(Math.floor(kv.pos.x - fx * d), Math.floor(kv.pos.y + op - fy * d), Math.floor(kv.pos.z - fz * d))) { afst = d - 0.6; break; }
    kamera.position.set(kv.pos.x - fx * afst, kv.pos.y + op - fy * afst, kv.pos.z - fz * afst);
    if (kv.rytter) kv.rytter.visible = afst > 2.6;                               // rytteren står ikke i vejen for kameraet
  } else kamera.position.set(sp.pos.x, sp.pos.y + ØJE * (kæmpeTid > 0 ? 3.2 : 1) * mods.kraft.øje + bob, sp.pos.z);   // kæmpestor med Atomstenen (eller som titan 🧩)
  if (rystelse > 0) {                                                             // skærmen ryster efter et brag
    rystelse = Math.max(0, rystelse - dt * 1.6);
    kamera.position.x += (Math.random() - 0.5) * rystelse * 0.3;
    kamera.position.y += (Math.random() - 0.5) * rystelse * 0.3;
    kamera.position.z += (Math.random() - 0.5) * rystelse * 0.3;
  }
  kamera.rotation.set(sp.pitch, sp.yaw, 0);
  const udefra = !skyd.kører && mods.spørg("kamera", true, dt);    // 🧩 et mod flytter kameraet ud, så man ser sig selv
  const øje = verden.hent(Math.floor(kamera.position.x), Math.floor(kamera.position.y), Math.floor(kamera.position.z));
  const underVand = iGang && verden.væske[øje] === "vand";
  if (underVand !== document.body.classList.contains("under-vand")) document.body.classList.toggle("under-vand", underVand);
  himmel.position.copy(kamera.position);
  dagNat.opdater(dt, tid);
  mods.tegn(dt, tid);                                              // 🧩 mods tegner deres egne ting (monstre, vejr …)
  if (stjerner) stjerner.position.copy(kamera.position);
  opdaterSne(dt, tid); opdaterNordlys(tid); opdaterLysstråler(tid);
  for (const m of følgerKamera) { m.position.copy(kamera.position).addScaledVector(m.userData.retning, m.userData.afstand); m.lookAt(kamera.position); }

  bevægHånd(dt, tid, bob);
  const påFøniks = !!(stenring?.føniks.rytter || guldslot?.føniks.rytter);
  document.body.classList.toggle("på-føniks", påFøniks);
  hånd.visible = iGang && !skyd.kører && !tog?.kører && !ballon?.flyver && !påFøniks && !fotoTilstand && !udefra;
  if (hånd.visible) opdaterHåndLys(dt);
  renderer.render(scene, kamera);
  if (hånd.visible) tegnHånd();
}

// ---------- Start ----------
async function startSpil() {
  Lyd.sætStemning(cfg.stemning);
  Lyd.klar(); Lyd.sætMusikStil(musikStil); Lyd.klik();
  if (ONLINE && !(await forbindOnline())) return;
  try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch (_) {}
  iGang = true;
  luk("start");
  document.body.classList.add("i-gang");
  besked(ONLINE ? `${figurIkon(minFigur)} Velkommen til ${onlineInfo?.navn || cfg.navn}!` : `${cfg.ikon} ${cfg.navn}`, 2400);
  setTimeout(() => { if (iGang) besked(cfg.id === "atom" ? "☢️ Tryk på den røde knap i bunkeren — så flyver missilerne! · tænd bomberne med 🔥 eller 🔨"
    : cfg.tornado ? "🌪️ Gå ind i en tornado for en snurretur · sluk ildtornadoerne med brandslangen og få ⭐"
    : cfg.id === "dino" ? "🦕 Find dino-æggene, og slå på dem med 🔨 hammeren · pas på, vulkanen ryger!"
    : cfg.id === "bondegaard" ? "🌱 Plant spirer, og se dem gro · høst med 🔨 hammeren for ⭐"
    : cfg.id === "sky" ? "☁️ Hop på skyerne og trampolinerne · falder du ned, så hop op igen på trampolinerne"
    : cfg.id === "slik" ? "🍭 Hop på skumfiduserne · pas på, floden er af chokolade!"
    : cfg.undervand ? "🐠 Du kan svømme overalt! ⬆ svøm op · ⬇ dyk ned · find skattekisterne"
    : cfg.id === "pirat" ? "🏴‍☠️ Find de røde krydser i sandet, og grav skatten op med 🔨 hammeren · tryk på kanonerne!"
    : cfg.brand ? "🚒 Tryk på en brandbil for at køre · ⬆ = sirene · følg røgen, og sprøjt vand på ilden"
    : cfg.skyd ? "🎯 Tryk for at skyde · hold fingeren nede for at skyde mange · tryk på en grøn kampvogn for at køre"
    : cfg.fyrværkeri ? "🎆 Tryk på uret i klokketårnet, så tæller vi ned til nytår · kør i pariserhjulet · flyv med kæmperaketten"
    : nyVæske ? "NYT: 🪣 Vand, 🌋 lava og 🔥 ild! Find dem i ⋯" : nyTNT && !ONLINE ? "NYT: 🧨 TNT! Sæt den og slå på den med 🔨" : "Tryk = byg 🧱   🔨 = fjern   Træk = kig 👀", 5000); }, 2500);
  const tip = læs("broekraft-portaltip", 0);                      // de første par gange: sådan laver man en portal
  if (tip < 3 && !portalKom) { skriv("broekraft-portaltip", tip + 1); setTimeout(() => { if (iGang) besked("NYT: 🌀 Byg en ramme af obsidian, og tænd den med 🔥 — så får du en portal!", 5500); }, 8500); }
  const ekstra = cfg.tornado ? "🌪️ Lav din egen tornado med Tornadomageren — og tænd den med 🔥"
    : cfg.id === "atom" ? "🚀 Byg dit eget missil: Missil-blokke med en Missilspids på toppen · jo længere, jo større brag" : "";
  if (ekstra) setTimeout(() => { if (iGang) besked(ekstra, 5500); }, 16000);
}
// ---------- Mods (mods.js): portalen, hvor man henter dem, og det, de må bruge af spillet ----------
const modPortal = lavPortal({ vis, luk, Lyd, vedÆndring: () => { gem(); try { if (iGang) sessionStorage.setItem("broekraft-start", "1"); } catch (_) {} location.reload(); } });
$("modKnap").addEventListener("click", () => { Lyd.klar(); Lyd.klik(); modPortal.vis(); });
$("modMenuKnap").addEventListener("click", () => { Lyd.klik(); luk("menu"); modPortal.vis(); });
mods.start({
  THREE, scene, kamera, renderer, verden, sp, cfg, gemt, ID, BLOKKE, VÆRKTØJ, DYR, Lyd, E, dagNat, dyr, atlas, nyU, $, læs, skriv,
  UENDELIG, NY, GEM, TYNGDE, HAV, RÆKKE, HOP, VX, VZ, mus: () => mus, tid: () => tid, iGang: () => iGang,
  partikel, stykker, stænk, besked, tilSkærm, gemSnart, gem, vis, luk, nytDyr, dyrDef, fjernDyr, givBlok, startSted, flytTil, skiftFlyv, nyePoint,
  tegnHotbar, opdaterHånd, valgtTing, vælgSlot, navnFor, ikonFor, tændTNT, skiftDør, eksploder, himmelBlink, erHav, visTal, stråleFra,
  sæt: (x, y, z, id) => { verden.sæt(x, y, z, id); gemSnart(); }, ryst: n => { rystelse = Math.min(2.4, rystelse + n); },
  sving: (n = 1) => { sving = Math.max(sving, n); }, kører: () => !!(skyd.kører || tog?.kører || ballon?.flyver),
  sætDøgn: t => sætDøgn(t, { stille: true }), land: () => land, skyd,
});
tegnHotbar();
opdaterHånd();
$("verdenNavn").textContent = `${cfg.ikon} ${cfg.navn}`;
$("verdenNy").classList.toggle("skjult", hentet.length >= VERDENER.length);
const startKnap = $("startKnap");
startKnap.textContent = ONLINE ? "▶ Spil sammen" : "▶ Spil";
startKnap.disabled = false;
startKnap.addEventListener("click", startSpil);
let autoStart = false;
try { autoStart = (!ONLINE || portalKom) && sessionStorage.getItem("broekraft-start") === "1"; sessionStorage.removeItem("broekraft-start"); } catch (_) {}
if (portalKom && !ONLINE) ankomVedPortal();
if (autoStart) setTimeout(startSpil, 0);                          // når hele filen er læst (så forbindelsen til serveren er klar)
// ---------- Spil sammen: forbindelsen til familiens Broekraft Server ----------
let net = null, minId = null, førsteVelkommen = true, dyrLavet = false, sidsteBum = null, nyServer = false;
let minFigur = læs("broekraft-figur", "gris");
if (!FIGURER.some(f => f.id === minFigur)) minFigur = "gris";
const andre = new Map();                                          // id → Figur

function status(tekst) { $("status").textContent = tekst; }
function opdaterStatus() {
  const alle = [figurIkon(minFigur), ...[...andre.values()].map(f => figurIkon(f.figur))];
  status(`🟢 ${alle.join(" ")}`);
}

// Titelskærmen: vælg dit dyr, før du går ind
function forberedOnline() {
  $("verdenNavn").textContent = onlineInfo ? `${cfg.ikon} ${onlineInfo.navn} · ${onlineInfo.spillere}/${onlineInfo.maks} spillere` : "";
  document.querySelector(".splash").textContent = "Spil sammen!";
  const grid = $("figurValg");
  for (const f of FIGURER) {
    const b = document.createElement("button");
    b.className = "figur" + (f.id === minFigur ? " valgt" : "");
    b.innerHTML = `<span class="figur-ikon">${f.ikon}</span><span>${f.navn}</span>`;
    b.addEventListener("click", () => {
      minFigur = f.id; skriv("broekraft-figur", f.id); Lyd.klar(); Lyd.vælg();
      grid.querySelectorAll(".figur").forEach(x => x.classList.toggle("valgt", x === b));
    });
    grid.appendChild(b);
  }
  if (!onlineInfo) visFejl("Verdenen er ikke startet 😕", "Bed en voksen om at starte den på computeren.");
}
function visFejl(titel, tekst) {
  vis("start");
  iGang = false; document.body.classList.remove("i-gang");
  $("onlineFejl").textContent = `${titel} ${tekst}`;
  $("onlineFejl").classList.remove("skjult");
  startKnap.disabled = !onlineInfo; startKnap.textContent = "🔄 Prøv igen";
}

async function forbindOnline() {
  startKnap.disabled = true; startKnap.textContent = "Forbinder…";
  $("onlineFejl").classList.add("skjult");
  stopTale();
  if (net) { net.luk(); net = null; }
  try {
    net = await forbind(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`, { figur: minFigur });
  } catch (fejl) { visFejl("Kunne ikke finde computeren 😕", "Er den tændt, og er I på samme wifi?"); return false; }
  net.addEventListener("velkommen", e => velkommen(e.detail));
  net.addEventListener("klump", e => {
    const { cx, cz } = e.detail;
    verden.søjle(cx, cz, e.detail.data);
    if (SERVERLAND) { kort?.husk(cx, cz, e.detail.data); return; }   // den uendelige verden har ikke noget hav udenfor
    if (!havSøjler.has(cx + "," + cz)) { havSøjler.add(cx + "," + cz); lavHav(cx * 16, cz * 16, cx * 16 + 16, cz * 16 + 16); }
  });
  net.addEventListener("glem", e => verden.glemSøjle(e.detail.cx, e.detail.cz));
  net.addEventListener("blok", e => blokFraServer(e.detail));
  net.addEventListener("ind", e => {
    if (e.detail.id === minId || andre.has(e.detail.id)) return;
    nyFigur(e.detail); Lyd.æg(); besked(`${figurIkon(e.detail.figur)} er kommet ind!`); opdaterStatus();
  });
  net.addEventListener("ud", e => {
    const f = andre.get(e.detail.id);
    if (f) { besked(`${figurIkon(f.figur)} er gået 👋`); f.fjern(); andre.delete(e.detail.id); opdaterStatus(); }
    søvn.ud(e.detail.id);
    fælles.fjernSpiller(e.detail.id);                                // hans dyr forsvinder; byens biler bliver stående
    tornado.fjernSpiller(e.detail.id);                               // og hans tornadoer snurrer væk
    if (!cfg.genfød && dyrLavet) setTimeout(() => lavStartDyr(sp.pos.x, sp.pos.z, Math.random), 1500);   // nye dyr i stedet for hans
  });
  net.addEventListener("pos", e => {
    for (const p of e.detail.liste) if (p.id !== minId) { const f = andre.get(p.id) || nyFigur(p); f.sæt(p.x, p.y, p.z, p.yaw); f.sætRid(p.rid); }
  });
  net.addEventListener("bum", e => {
    sidsteBum = { ...e.detail, tid: performance.now() };
    if (e.detail.slags === "lavine") isøerne.startLavine(e.detail.x, e.detail.y, e.detail.z);   // serveren lægger sneen, vi viser skyen
    else bragEffekt(e.detail.x, e.detail.y, e.detail.z);
  });
  net.addEventListener("sover", e => {                              // en anden er gået i seng (eller stået op)
    if (e.detail.id !== minId) søvn.andenSover(e.detail.id, e.detail.ja === true, andre.has(e.detail.id) ? figurIkon(andre.get(e.detail.id).figur) : "En ven");
  });
  net.addEventListener("emoji", e => visEmoji(e.detail.id, e.detail.e));
  net.addEventListener("fyrværkeri", e => fyr.raket(e.detail.x, e.detail.y, e.detail.z, e.detail));
  net.addEventListener("effekt", e => fremmedEffekt(e.detail));
  net.addEventListener("ting", e => {                               // de andres ting: tornadoerne til tornado.js, resten til faelles.js
    const { fra, liste } = e.detail;
    if (fra === minId || !Array.isArray(liste)) return;
    const erTornado = t => t.s === "dyr" && (t.id === "tornado" || t.id === "ildtornado");
    tornado.modtag(fra, liste.filter(erTornado));
    fælles.modtag(fra, liste.filter(t => !erTornado(t)));
  });
  net.addEventListener("døgn", e => {                               // en har skiftet døgnet — det gælder for alle
    if (Number.isFinite(e.detail.nu)) urForskel = e.detail.nu - Date.now();
    sætDøgn(e.detail.tilstand, { fra: e.detail.fra, stille: e.detail.fra === minId || e.detail.morgen === true });
    if (e.detail.morgen) søvn.morgen();                             // alle har sovet: godmorgen!
  });
  net.addEventListener("puf", e => {                                // en anden trykkede på mit dyr eller slukkede min tornado
    const d = dyr.find(d => d.netNr === e.detail.n);
    if (d) puf(d); else tornado.puffet(e.detail.n, e.detail.gør);
  });
  net.addEventListener("lukket", e => status(e.detail.genforbinder ? "🟡 Forbinder igen…" : "🔴 Afbrudt"));
  net.addEventListener("fejl", e => besked(`⚠️ ${e.detail.besked}`, 3000));
  net.udsyn(UDSYN[udsynNr].r);
  try { await net.vælg(ONLINE_ID); }
  catch (fejl) {
    net.luk(); net = null;
    visFejl(fejl.message === "fuld" ? "Verdenen er fuld 😕" : "Kunne ikke komme ind i verdenen 😕",
      fejl.message === "fuld" ? "Vent lidt, eller vælg en anden verden." : "Prøv igen om lidt.");
    return false;
  }
  startTale();
  startKnap.textContent = "▶ Spil sammen"; startKnap.disabled = false;
  return true;
}

// Serveren siger velkommen — også når forbindelsen kommer igen efter et hul
function velkommen(v) {
  minId = v.dig;
  nyServer = Number.isFinite(v.nu);                               // en server med døgn (og puf med "gør") — se OVERDRAGELSE-CODEX-DOEGN-OG-SYNK.md
  if (nyServer) urForskel = v.nu - Date.now();                    // serverens ur (så alle har samme tid på døgnet)
  if (DØGNTILSTANDE.includes(v.verden?.døgn)) sætDøgn(v.verden.døgn, { stille: true });   // verdenens døgn, som serveren husker
  if (SERVERLAND) brugLandFrø(v.verden?.frø);
  verden.rydAlt();
  for (const f of andre.values()) f.fjern();
  andre.clear();
  fælles?.ryd(); tornado.rydFremmede(); sidsteTing = "";           // serveren sender de andres ting igen
  for (const p of v.spillere) {
    if (p.id !== minId) { nyFigur(p); continue; }
    if (førsteVelkommen) { sp.pos.set(p.x, p.y, p.z); sp.vel.set(0, 0, 0); ventPåJord = false; }
  }
  førsteVelkommen = false;
  opdaterStatus();
}
function nyFigur(p) {
  const f = new Figur(p.id, p.figur, scene);
  andre.set(p.id, f);
  if (Number.isFinite(p.x)) f.sæt(p.x, p.y, p.z, p.yaw || 0);
  f.sætRid(p.rid);
  return f;
}
function blokFraServer({ x, y, z, id }) {
  const før = verden.hent(x, y, z);
  if (!verden.sæt(x, y, z, id)) return;
  portalTjek(x, y, z);
  if (verden.væske[før] === "lava" && (id === ID.Sten || id === ID.Obsidian)) simLyd("tss", x, y, z);
  else if (id === ID.Ild) simLyd("knitre", x, y, z);
  // blokke der ryger i et brag, flyver som småstykker
  if (!id && før && sidsteBum && performance.now() - sidsteBum.tid < 700 && Math.random() < 0.4) {
    const a = Math.max(0.3, Math.hypot(x + 0.5 - sidsteBum.x, z + 0.5 - sidsteBum.z)), f = atlas.farve(før);
    for (let k = 0; k < 3; k++) partikel(x + 0.5, y + 0.5, z + 0.5, f.clone().multiplyScalar(0.8 + Math.random() * 0.4),
      (x + 0.5 - sidsteBum.x) / a * 7 + (Math.random() - 0.5) * 3, 3 + Math.random() * 6, (z + 0.5 - sidsteBum.z) / a * 7 + (Math.random() - 0.5) * 3, 0.9 + Math.random() * 0.6);
  }
}
function visEmoji(id, e) {
  if (id === minId) E.tekstPop(window.innerWidth / 2, window.innerHeight * 0.3, e, { s: 90 });
  else andre.get(id)?.visEmoji(e);
  Lyd.vælg();
}
function opdaterOnline(dt) {
  for (const f of andre.values()) f.opdater(dt);
  fælles?.opdater(dt, sp.pos);
  if (!iGang || !net) return;
  net.pos(sp.pos.x, sp.pos.y, sp.pos.z, sp.yaw, sp.pitch, skyd.kører?.dyrDef?.ride ? skyd.kører.dyrDef.id : null);   // rid: de andre ser dyret
  sendTing(dt);
  sendKø(dt);
  if (!dyrLavet && verden.hentet(Math.floor(sp.pos.x), Math.floor(sp.pos.z)) && !ventPåJord) { dyrLavet = true; lavStartDyr(sp.pos.x, sp.pos.z); }
}
// Emoji-knapperne
$("emojiKnap").addEventListener("click", () => { Lyd.klar(); Lyd.klik(); $("stemmeBar").classList.add("skjult"); $("emojiBar").classList.toggle("skjult"); });
$("emojiBar").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
  net?.emoji(b.textContent); $("emojiBar").classList.add("skjult");
}));

// ---------- Walkie-talkie: hold 🎤 nede og tal med de andre — med sjove stemmer ----------
// En voksen slår det til for verdenen i kontrolpanelet. stemmer.js laver forbindelserne mellem
// tablets; her er knappen, mikrofonen, stemmerne (stemmeeffekt.js), afspilningen og lydbølgerne.
// Barnets egen stemme sendes kun ud — den spilles aldrig i ens egen højttaler.
let tale = null, graf = null, mik = null, henterMik = false, taleTip = false;
let minStemme = stemmeAf(læs("broekraft-stemme", "normal")).id;
const afspillere = new Map();                                     // id → <audio> med et andet barns stemme
const talere = new Set();
const mikKnap = $("mikKnap"), stemmeBar = $("stemmeBar");

function startTale() {
  if (!net || tale) return;
  try {
    graf ||= new Stemmegraf(E.audio());
    graf.sæt(minStemme);
    tale = forbindStemmer(net, graf.strøm);
  } catch (fejl) { console.warn("Walkie-talkie er ikke mulig her:", fejl.message); tale = null; return; }
  tale.addEventListener("stemmerTil", e => visTaleknap(e.detail.til));
  tale.addEventListener("lyd", e => nyAfspiller(e.detail.id, e.detail.strøm));
  tale.addEventListener("lydSlut", e => fjernAfspiller(e.detail.id));
  tale.addEventListener("taler", e => talerSkift(e.detail.id, e.detail.til));
  tale.addEventListener("fejl", e => besked(`🎤 ${e.detail.besked}`, 3500));
}
function stopTale() {
  tale?.luk(); tale = null;
  slipMikrofon();
  for (const id of [...afspillere.keys()]) fjernAfspiller(id);
  talere.clear(); Lyd.dæmp(false);
  document.body.classList.remove("kan-tale");
}
// Knapperne vises kun, når en voksen har sagt ja
function visTaleknap(til) {
  document.body.classList.toggle("kan-tale", til);
  if (!til) { slipMikrofon(); mikKnap.classList.remove("taler"); stemmeBar.classList.add("skjult"); return; }
  if (taleTip) return;
  taleTip = true;
  setTimeout(() => { if (tale?.tilladt && iGang) besked("🎤 I kan tale sammen! Hold mikrofonen nede, mens du snakker", 4500); }, iGang ? 0 : 8000);
}

// Mikrofonen: spørg først om lov, når barnet trykker på 🎤 første gang
async function hentMikrofon() {
  if (PARAM.has("falskmik") && PARAM.has("debug")) {           // afprøvning uden mikrofon: en tone i stedet
    const ac = E.audio(), o = ac.createOscillator(), d = ac.createMediaStreamDestination();
    o.frequency.value = 220; o.connect(d); o.start();
    return d.stream;
  }
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error("usikker");
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
}
async function tændMikrofon() {
  if (henterMik) return;
  henterMik = true;
  try {
    const strøm = await hentMikrofon();
    if (!tale?.tilladt) { strøm.getTracks().forEach(t => t.stop()); return; }
    mik = strøm;
    mik.getAudioTracks()[0]?.addEventListener("ended", () => { if (mik === strøm) slipMikrofon(); });
    graf.tilslut(mik);
    Lyd.vælg(); besked("🎤 Klar! Hold knappen nede, mens du snakker", 3500);
  } catch (fejl) {
    besked(fejl.message === "usikker"
      ? "🔒 En voksen skal gøre tabletten klar til mikrofonen (se computerens kontrolpanel)"
      : "🎤 Mikrofonen fik ikke lov. En voksen kan tillade den i Safari", 5000);
  } finally { henterMik = false; }
}
function slipMikrofon() { graf?.frakobl(); mik?.getTracks().forEach(t => t.stop()); mik = null; }

// Hold nede = tal · slip = stop (også hvis fingeren glider af knappen)
function talTryk() {
  Lyd.klar(); afspilVentende();
  if (!tale?.tilladt) return;
  if (!mik) { tændMikrofon(); return; }
  if (tale.tal(true)) mikKnap.classList.add("taler");
}
function talSlip() { tale?.tal(false); mikKnap.classList.remove("taler"); }
mikKnap.addEventListener("pointerdown", e => { e.preventDefault(); try { mikKnap.setPointerCapture(e.pointerId); } catch (_) {} talTryk(); });
for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) mikKnap.addEventListener(n, talSlip);
window.addEventListener("keydown", e => { if (e.code === "KeyT" && !e.repeat && iGang && !pause) talTryk(); });   // T på computeren
window.addEventListener("keyup", e => { if (e.code === "KeyT") talSlip(); });

// De andres stemmer spilles med et lille lydelement hver. Safari vil have et tryk, før lyd må starte.
function nyAfspiller(id, strøm) {
  fjernAfspiller(id);
  const a = document.createElement("audio");
  a.autoplay = true; a.setAttribute("playsinline", ""); a.srcObject = strøm; a.hidden = true;
  document.body.appendChild(a);
  afspillere.set(id, a);
  a.play().catch(() => {});
}
function afspilVentende() { for (const a of afspillere.values()) if (a.paused) a.play().catch(() => {}); }
function fjernAfspiller(id) {
  const a = afspillere.get(id);
  if (!a) return;
  a.pause(); a.srcObject = null; a.remove(); afspillere.delete(id);
}
// Lydbølger om den, der taler — og spillets egne lyde bliver stille imens
function talerSkift(id, til) {
  if (id === minId) mikKnap.classList.toggle("taler", til);
  else andre.get(id)?.visTaler(til);
  if (til) talere.add(id); else talere.delete(id);
  Lyd.dæmp([...talere].some(t => t !== minId));
}

// Vælg en sjov stemme: 🙂 🐭 🦁 🤖 👻
for (const st of STEMMER) {
  const b = document.createElement("button");
  b.dataset.stemme = st.id; b.setAttribute("aria-label", st.navn);
  b.innerHTML = `${st.ikon}<span>${st.navn}</span>`;
  b.addEventListener("click", () => { vælgStemme(st.id); Lyd.vælg(); besked(`${st.ikon} ${st.navn}`, 1500); stemmeBar.classList.add("skjult"); });
  stemmeBar.appendChild(b);
}
function vælgStemme(id) {
  minStemme = stemmeAf(id).id; skriv("broekraft-stemme", minStemme);
  graf?.sæt(minStemme);
  $("stemmeKnap").textContent = stemmeAf(minStemme).ikon;
  stemmeBar.querySelectorAll("button").forEach(b => b.classList.toggle("valgt", b.dataset.stemme === minStemme));
}
vælgStemme(minStemme);
$("stemmeKnap").addEventListener("click", () => { Lyd.klar(); Lyd.klik(); $("emojiBar").classList.add("skjult"); stemmeBar.classList.toggle("skjult"); });
if (ONLINE) {
  document.addEventListener("pointerdown", afspilVentende, true);
  window.addEventListener("pagehide", slipMikrofon);
}

if (ONLINE) forberedOnline();
window.broekraftKlar = true;
if (location.hostname === "localhost") window.broekraft = { verden, sp, kamera, scene, renderer, nyU, dagNat, eksploder, atomEksplosion, røg, mods, tryk };   // til fejlsøgning på computeren
if (location.search.includes("debug")) window.bk = { sp, kamera, verden, dagNat, land, kort, tog, ballon, smådyr, frost, isøerne, søvn, føljagt, givBlok, eventyr, landsbyboere, stenring, stenJagt, guldslot, brugKraft, dyr, tast, cfg, andre, sim, get net() { return net; }, get tale() { return tale; }, get graf() { return graf; }, afspillere, skyd, fyr, tændPortal, visPortalValg, brand, tændSprængstof, atom, tornado, fælles, musBrug, nytår, steg: n => { for (let i = 0; i < n; i++) tegnFrame(sidst + 1000 / 60); sidst = performance.now(); } };
