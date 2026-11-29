// ===== Mockup: Broekraft med ny grafik — før og efter side om side =====
// Bygger den samme verden to gange: én som spillet tegner den i dag (verden.js) og én med den nye
// grafik (grafik.js). Træk i stregen for at sammenligne, og se hvad hver udgave bruger af hukommelse.
// Under Græsøen er der en hule, og med værktøjerne til venstre kan man grave og sætte fakler, lanterner og bål op.

import * as THREE from "./three.js";
import { BLOKKE, ID, lavAtlas } from "./blokke.js";
import { Verden, HAV, rng } from "./verden.js";
import { VERDENER } from "./verdener.js";
import {
  NyVerden, lavNytAtlas, lavSkyStøj, lavFælles, lavMaterialer, animerMaterialer, sætTid,
  lavHimmel, lavStjerner, lavSkyer, lavHav,
} from "./grafik.js";

const $ = id => document.getElementById(id);
const VIS = ["græsø", "pirat", "zombie", "underverden"];
const FRØ = 1129;
const MB = b => (b / 1048576).toFixed(1).replace(".", ",") + " MB";

// ---------- Tegneren (samme indstillinger som spillet) ----------
const renderer = new THREE.WebGLRenderer({ canvas: $("scene"), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(70, 1, 0.05, 500);
kamera.rotation.order = "YXZ";
scene.add(kamera);

const atlas = lavAtlas(), nyAtlas = lavNytAtlas(atlas), skyStøj = lavSkyStøj();
// De gamle materialer — præcis som i spil.js
const gammelMat = {
  fast: new THREE.MeshBasicMaterial({ map: atlas.tekstur, vertexColors: true, alphaTest: 0.5 }),
  vand: new THREE.MeshBasicMaterial({ map: atlas.anim.vand, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
  lava: new THREE.MeshBasicMaterial({ map: atlas.anim.lava, vertexColors: true }),
  ild: new THREE.MeshBasicMaterial({ map: atlas.anim.ild, alphaTest: 0.4, side: THREE.DoubleSide }),
  portal: new THREE.MeshBasicMaterial({ map: atlas.anim.portal, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
  lys: new THREE.MeshBasicMaterial({ map: atlas.tekstur, vertexColors: true, alphaTest: 0.5 }),
};
const animBytes = Object.values(atlas.anim).filter(t => t?.isTexture).reduce((s, t) => s + t.image.width * t.image.height * 4, 0);

let V = null;                                          // den viste verden (før og efter)
let visning = "del", deling = 0.5, tid = "dag", kameraNavn = "jorden", værktøj = "kig";

// ---------- Lidt ekstra på Græsøen: en dam, en hytte og en lygtepæl, så vand, skygger og lys kan ses ----------
function pynt(v) {
  const cx = v.BX / 2, cz = v.BZ / 2, h = v.topY(cx, cz);
  const ryd = (x0, z0, x1, z1, top) => {                // gør jorden flad i højde top
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      for (let y = top + 1; y < v.BY; y++) v.sæt(x, y, z, 0);
      for (let y = v.topY(x, z) + 1; y <= top; y++) v.sæt(x, y, z, ID.Jord);
      v.sæt(x, top, z, ID["Græs"]);
    }
  };
  // dammen
  ryd(cx - 12, cz - 9, cx + 11, cz + 12, h);           // en grøn plads midt på øen
  for (let x = cx + 3; x <= cx + 9; x++) for (let z = cz - 7; z <= cz - 3; z++) {
    const kant = x === cx + 3 || x === cx + 9 || z === cz - 7 || z === cz - 3;
    if (kant && (x + z) % 3 === 0) { v.sæt(x, h, z, ID.Sand); continue; }
    v.sæt(x, h - 2, z, ID.Sand);
    v.sæt(x, h - 1, z, kant ? ID.Sand : ID.Vand);
    v.sæt(x, h, z, ID.Vand);
  }
  // hytten med tag af tagsten, vinduer og en lampe indenfor
  for (let x = cx - 10; x <= cx - 4; x++) for (let z = cz + 3; z <= cz + 9; z++) {
    const væg = x === cx - 10 || x === cx - 4 || z === cz + 3 || z === cz + 9;
    for (let y = h + 1; y <= h + 3; y++) {
      if (!væg) continue;
      const dør = x === cx - 4 && z === cz + 6 && y <= h + 2, vindue = y === h + 2 && (z === cz + 3 || z === cz + 9) && (x === cx - 8 || x === cx - 6);
      v.sæt(x, y, z, dør ? 0 : vindue ? ID.Glas : (x === cx - 10 || x === cx - 4) && (z === cz + 3 || z === cz + 9) ? ID.Træstamme : ID.Planker);
    }
  }
  for (let x = cx - 11; x <= cx - 3; x++) for (let z = cz + 2; z <= cz + 10; z++) v.sæt(x, h + 4, z, ID.Tagsten);
  for (let x = cx - 9; x <= cx - 5; x++) for (let z = cz + 4; z <= cz + 8; z++) v.sæt(x, h + 5, z, ID.Tagsten);
  v.sæt(cx - 7, h + 3, cz + 6, ID.Lampe);
  v.sæt(cx - 3, h + 1, cz + 8, ID.Lygtemand);
  // lygtepælen ved stien
  for (let y = 1; y <= 3; y++) v.sæt(cx + 1, h + y, cz + 1, ID.Træstamme);
  v.sæt(cx + 1, h + 4, cz + 1, ID.Lampe);
  // to træer, der kaster skygge, og blomster og højt græs, der svajer
  const træ = (x, z, hs) => {
    for (let y = 1; y <= hs; y++) v.sæt(x, h + y, z, ID.Træstamme);
    for (let dy = -2; dy <= 1; dy++) {
      const r = dy >= 0 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if ((r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) || (dy === 1 && Math.abs(dx) === 1 && Math.abs(dz) === 1)) continue;
        if (v.hent(x + dx, h + hs + dy, z + dz) === 0) v.sæt(x + dx, h + hs + dy, z + dz, ID.Blade);
      }
    }
  };
  træ(cx + 6, cz + 4, 5); træ(cx - 4, cz - 5, 4);
  hule(v, cx, cz, h);
  const R = rng(99), pynt = [ID["Rød blomst"], ID["Gul blomst"], ID["Højt græs"], ID["Højt græs"], ID.Tulipan, ID["Blå blomst"]];
  for (let i = 0; i < 60; i++) {
    const x = cx - 12 + Math.floor(R() * 24), z = cz - 9 + Math.floor(R() * 22);
    if (v.hent(x, h, z) === ID["Græs"] && v.hent(x, h + 1, z) === 0) v.sæt(x, h + 1, z, pynt[i % pynt.length]);
  }
}

// ---------- Hulen under pladsen ----------
// En trappe ned fra pladsen, et rum med et bål, en lanterne og stearinlys — og en mørk gang med en skattekiste,
// som man selv må sætte lys op i. Dagslyset når kun et lille stykke ned ad trappen.
function hule(v, cx, cz, h) {
  const F = Math.max(2, h - 8), R = rng(5);                      // F = hulens gulv
  const grav = (x0, y0, z0, x1, y1, z1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) v.sæt(x, y, z, 0); };
  // klippen omkring hulen bliver til sten (med lidt grus), så væggene ligner en rigtig hule
  for (let x = cx - 14; x <= cx + 12; x++) for (let y = F - 1; y <= h - 2; y++) for (let z = cz + 2; z <= cz + 13; z++) {
    const id = v.hent(x, y, z);
    if (id === ID.Jord || id === ID.Sand) v.sæt(x, y, z, R() < 0.15 ? ID.Grus : ID.Sten);
  }
  // rummet: lidt skævt, med en stensøjle og en istap af sten i loftet
  grav(cx - 5, F + 1, cz + 3, cx + 4, F + 4, cz + 11);
  for (const [x, z] of [[cx - 5, cz + 3], [cx + 4, cz + 3], [cx - 5, cz + 11], [cx + 4, cz + 11]]) for (let y = F + 3; y <= F + 4; y++) v.sæt(x, y, z, ID.Sten);
  for (let i = 0; i < 10; i++) { const x = cx - 5 + Math.floor(R() * 10), z = cz + 3 + Math.floor(R() * 9); v.sæt(x, F + 4, z, ID.Sten); }
  for (let y = F + 1; y <= F + 2; y++) v.sæt(cx + 3, y, cz + 4, ID.Sten);
  v.sæt(cx - 4, F + 4, cz + 10, ID.Sten); v.sæt(cx - 4, F + 3, cz + 10, ID.Sten);
  // gangen og trappen op til pladsen (dagslyset falder ned ad den)
  grav(cx + 4, F + 1, cz + 6, cx + 11, F + 3, cz + 7);
  for (let k = 0; ; k++) {
    const x = cx + 11 - k, yf = h - 1 - k;
    if (yf <= F || x <= cx + 4) break;
    for (let y = F + 1; y <= yf; y++) for (let z = cz + 6; z <= cz + 7; z++) v.sæt(x, y, z, ID.Sten);
    grav(x, yf + 1, cz + 6, x, yf + 3, cz + 7);
  }
  // en mørk gang mod vest med et lille rum og en skattekiste for enden
  grav(cx - 10, F + 1, cz + 7, cx - 6, F + 2, cz + 7);
  grav(cx - 13, F + 1, cz + 5, cx - 10, F + 3, cz + 9);
  v.sæt(cx - 12, F + 1, cz + 7, ID.Skattekiste);
  // lyset: en fakkel på væggen ved trappen, et bål midt i rummet, en lanterne i loftet og stearinlys på en hylde
  v.sæt(cx + 8, h - 2, cz + 6, ID.Fakkel);
  v.sæt(cx - 1, F + 1, cz + 7, ID.Ildsted);
  v.sæt(cx + 2, F + 4, cz + 10, ID.Lanterne);
  v.sæt(cx - 4, F + 1, cz + 4, ID.Sten); v.sæt(cx - 4, F + 2, cz + 4, ID.Stearinlys); v.sæt(cx - 3, F + 1, cz + 4, ID.Stearinlys);
  v.hule = { pos: [cx + 3.6, F + 2.5, cz + 5], mål: [cx - 1, cz + 8.5] };   // hvor kameraet står, og hvad det kigger på
}

// ---------- Den gamle scene: himmel, sol, stjerner, hav og skyer (som spil.js i dag) ----------
function gammelScene(cfg, v, gruppe) {
  const HORISONT = new THREE.Color(cfg.himmel[1]), ting = { følger: [], skyer: [], bytes: 0 };
  const himmelGeo = new THREE.SphereGeometry(300, 24, 12), hp = himmelGeo.attributes.position, hf = [];
  const top = new THREE.Color(cfg.himmel[0]), c = new THREE.Color();
  for (let i = 0; i < hp.count; i++) { c.copy(HORISONT).lerp(top, Math.pow(Math.max(0, hp.getY(i) / 300), 0.6)); hf.push(c.r, c.g, c.b); }
  himmelGeo.setAttribute("color", new THREE.Float32BufferAttribute(hf, 3));
  ting.himmel = new THREE.Mesh(himmelGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  ting.himmel.renderOrder = -1; gruppe.add(ting.himmel);
  if (cfg.sol) {
    const str = cfg.solStr || 36, s = new THREE.Mesh(new THREE.PlaneGeometry(str, str), new THREE.MeshBasicMaterial({ color: cfg.sol, fog: false }));
    s.userData.retning = new THREE.Vector3(0.4, 0.55, -0.7).normalize(); ting.følger.push(s); gruppe.add(s);
  }
  if (cfg.stjerner) {
    const pos = [], R = rng(7);
    for (let i = 0; i < 900; i++) { const y = R() * 1.1 - 0.1, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = R() * Math.PI * 2; pos.push(Math.cos(a) * rr * 250, y * 250, Math.sin(a) * rr * 250); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    ting.stjerner = new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
    ting.stjerner.renderOrder = -1; gruppe.add(ting.stjerner);
  }
  if (cfg.hav) {
    const mat = new THREE.MeshBasicMaterial({ color: cfg.hav }), firkanter = [];
    for (let z = 0; z < v.BZ; z++) for (let x = 0; x < v.BX;) {
      if (v.topY(x, z) >= HAV) { x++; continue; }
      const start = x;
      while (x < v.BX && v.topY(x, z) < HAV) x++;
      firkanter.push([start, z, x, z + 1]);
    }
    const str = Math.max(900, Math.max(v.BX, v.BZ) * 3), a = v.BX / 2 - str / 2, b = v.BX / 2 + str / 2, cc = v.BZ / 2 - str / 2, d = v.BZ / 2 + str / 2;
    firkanter.push([a, cc, 0, d], [v.BX, cc, b, d], [0, cc, v.BX, 0], [0, v.BZ, v.BX, d]);
    const pos = [], idx = [];
    for (const [x0, z0, x1, z1] of firkanter) { const n = pos.length / 3; pos.push(x0, HAV, z0, x1, HAV, z0, x1, HAV, z1, x0, HAV, z1); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    gruppe.add(new THREE.Mesh(g, mat));
    ting.bytes = g.attributes.position.array.byteLength + g.index.array.byteLength;
  }
  if (cfg.skyer) {
    const R = rng(FRØ + 7), mat = new THREE.MeshBasicMaterial({ color: cfg.skyer, transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(6 + R() * 14, 1.5, 4 + R() * 10), mat);
      s.position.set(v.BX / 2 - 92 + R() * 184, (cfg.skyHøjde || 44) + R() * 4, v.BZ / 2 - 92 + R() * 184);
      gruppe.add(s); ting.skyer.push(s);
    }
  }
  ting.tåge = new THREE.Fog(HORISONT, cfg.tåge[0], cfg.tåge[1]);
  ting.baggrund = HORISONT;
  return ting;
}

// ---------- Indlæs en verden: byg den gamle og den nye udgave og mål dem ----------
function indlæs(id) {
  if (V) ryd(V);
  const cfg = VERDENER.find(v => v.id === id) || VERDENER[0];
  const MÅL = cfg.størrelse ? { BX: cfg.størrelse[0], BY: cfg.størrelse[1], BZ: cfg.størrelse[2] } : {};
  const førGruppe = new THREE.Group(), efterGruppe = new THREE.Group();
  scene.add(førGruppe, efterGruppe);

  const vFør = new Verden(FRØ, atlas, gammelMat.fast, førGruppe, MÅL);
  vFør.animMat = gammelMat;
  vFør.generer(cfg.generer);
  if (id === "græsø") pynt(vFør);
  const U = lavFælles(cfg, skyStøj), M = lavMaterialer(nyAtlas, atlas.anim, cfg, U);
  const vEfter = new NyVerden(FRØ, atlas, nyAtlas, M, efterGruppe, MÅL, cfg);
  vEfter.generer(cfg.generer);
  if (id === "græsø") pynt(vEfter);
  vEfter.målHøjde();

  // Varm browseren op på begge udgaver først, så den første ikke bliver målt som langsommere
  for (let i = 0; i < 6; i++) { vFør.bygKlump(i % 2, 0, i >> 1); vEfter.bygKlump(i % 2, 0, i >> 1); }
  let t = performance.now(); vFør.bygAlle(); const byggetidFør = performance.now() - t;
  t = performance.now(); vEfter.bygAlle(); const byggetidEfter = performance.now() - t;
  vFør.snavset.clear(); vEfter.snavset.clear();                  // alt er lige bygget — pynten skal ikke bygges en gang til

  const før = { verden: vFør, gruppe: førGruppe, byggetid: byggetidFør, ...gammelScene(cfg, vFør, førGruppe) };
  const efter = { verden: vEfter, gruppe: efterGruppe, byggetid: byggetidEfter, U, M, følger: [], baggrund: new THREE.Color(cfg.himmel[1]), tåge: null };
  efter.himmel = lavHimmel(cfg, U); efterGruppe.add(efter.himmel);
  efter.stjerner = lavStjerner(); efterGruppe.add(efter.stjerner);
  efter.skyer = lavSkyer(cfg, FRØ, vEfter.BX, vEfter.BZ, U); for (const s of efter.skyer) efterGruppe.add(s);
  efter.hav = lavHav(vEfter, cfg, M); if (efter.hav) efterGruppe.add(efter.hav);
  efter.bytes = efter.hav?.userData.bytes || 0;

  V = { id, cfg, før, efter, info: { før: {}, efter: {} } };
  window.mockup = { V, kamera, renderer, kam };       // til fejlsøgning i konsollen
  document.querySelector('[data-kamera="hulen"]').classList.toggle("skjult", !vEfter.hule);
  if (kameraNavn === "hulen" && !vEfter.hule) { kameraNavn = "jorden"; vælgKnap("kamera", kameraNavn); }
  vælgTid(tid);
  stilKamera(kameraNavn, true);
  visTal();
}
function ryd(v) {
  for (const del of [v.før, v.efter]) {
    del.gruppe.traverse(o => { o.geometry?.dispose(); });
    scene.remove(del.gruppe);
  }
  for (const m of Object.values(v.efter.M)) m.dispose();
}

// ---------- Tid på dagen (kun den nye grafik) ----------
function vælgTid(navn) {
  tid = navn;
  if (!V) return;
  const { U, stjerner } = V.efter;
  sætTid(U, V.cfg, navn);
  // stjerner om natten — men kun i verdener med en sol (Underverdenen har sin egen himmel hele døgnet)
  const nat = V.cfg.sol ? (navn === "nat" ? 1 : navn === "aften" ? 0.25 : 0) : 0;
  stjerner.material.opacity = Math.max(nat, V.cfg.stjerner ? 0.9 : 0);
  stjerner.visible = stjerner.material.opacity > 0;
  V.efter.baggrund.copy(U.uHorisont.value);
}

// ---------- Kameraet: ved jorden (som når man spiller) eller fra luften ----------
const kam = { yaw: 0, pitch: -0.1, pos: new THREE.Vector3(), vinkel: 0, højde: 34, rolig: 0 };
function stilKamera(navn, nulstil) {
  kameraNavn = navn;
  if (!V || !nulstil) return;
  const v = V.efter.verden, cx = v.BX / 2, cz = v.BZ / 2;
  if (navn === "hulen" && v.hule) {
    const [x, y, z] = v.hule.pos, [mx, mz] = v.hule.mål;
    kam.pos.set(x, y, z); kam.yaw = Math.atan2(x - mx, z - mz); kam.pitch = -0.12;
  } else if (V.id === "græsø") { kam.pos.set(cx + 6.5, v.topY(cx, cz) + 2.8, cz + 11.5); kam.yaw = 0.62; kam.pitch = -0.14; }
  else {
    let h = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) h = Math.max(h, v.topY(cx + dx, cz + 10 + dz));
    kam.pos.set(cx, Math.max(h, HAV) + 2.6, cz + 10); kam.yaw = 0; kam.pitch = -0.12;
  }
  kam.vinkel = 0.6; kam.højde = 30;
}
function opdaterKamera(dt) {
  const v = V.efter.verden, cx = v.BX / 2, cz = v.BZ / 2;
  kam.rolig += dt;
  const fart = kam.rolig > 4 ? Math.min(1, (kam.rolig - 4) / 2) : 0;   // drejer langsomt rundt, når ingen rører
  if (kameraNavn !== "luften") {
    kam.yaw += dt * 0.05 * fart;
    const frem = (taster.has("w") || taster.has("arrowup") ? 1 : 0) - (taster.has("s") || taster.has("arrowdown") ? 1 : 0);
    const side = (taster.has("d") || taster.has("arrowright") ? 1 : 0) - (taster.has("a") || taster.has("arrowleft") ? 1 : 0);
    if (frem || side) {
      kam.rolig = 0;
      kam.pos.x += (-Math.sin(kam.yaw) * frem + Math.cos(kam.yaw) * side) * dt * 6;
      kam.pos.z += (-Math.cos(kam.yaw) * frem - Math.sin(kam.yaw) * side) * dt * 6;
    }
    kamera.position.copy(kam.pos);
    kamera.rotation.set(kam.pitch, kam.yaw, 0);
  } else {
    kam.vinkel += dt * 0.06 * fart;
    const r = Math.min(70, Math.max(v.BX, v.BZ) * 0.45);
    kamera.position.set(cx + Math.sin(kam.vinkel) * r, kam.højde, cz + Math.cos(kam.vinkel) * r);
    kamera.lookAt(cx, 10, cz);
  }
}

// ---------- Tegn: hele skærmen, eller delt i før (venstre) og efter (højre) ----------
function vis(hvem) {
  V.før.gruppe.visible = hvem === "før";
  V.efter.gruppe.visible = hvem === "efter";
  scene.fog = hvem === "før" ? V.før.tåge : null;
  scene.background = hvem === "før" ? V.før.baggrund : V.efter.baggrund;
}
function tegnSom(hvem, x, w) {
  vis(hvem);
  renderer.setScissor(x, 0, w, innerHeight);
  renderer.render(scene, kamera);
  V.info[hvem] = { kald: renderer.info.render.calls, trekanter: renderer.info.render.triangles };
}

let sidst = performance.now(), billeder = 0, fpsTid = 0, fps = 0, t = 0;
function tegn() {
  requestAnimationFrame(tegn);
  const nu = performance.now(), dt = Math.min(0.1, (nu - sidst) / 1000);
  sidst = nu; t += dt;
  if ((fpsTid += dt) > 0.5) { fps = billeder / fpsTid; billeder = 0; fpsTid = 0; visTal(); }
  billeder++;
  if (!V) return;
  opdaterKamera(dt);
  V.før.verden.opdater(4); V.efter.verden.opdater(4);  // klumper, hvor der er gravet eller sat lys, bygges om
  // det, der bevæger sig: vand, lava, ild, skyer — og himlen følger kameraet
  V.efter.U.uTid.value = t;
  animerMaterialer(V.efter.M, atlas.anim, t);
  atlas.anim.vand.offset.set(t * 0.07, t * 0.18); atlas.anim.lava.offset.set(t * 0.03, t * 0.06);
  atlas.anim.ild.offset.y = (Math.floor(t * 9) % atlas.anim.rammer) / atlas.anim.rammer;
  for (const del of [V.før, V.efter]) {
    del.himmel.position.copy(kamera.position);
    if (del.stjerner) del.stjerner.position.copy(kamera.position);
    for (const m of del.følger) { m.position.copy(kamera.position).addScaledVector(m.userData.retning, 250); m.lookAt(kamera.position); }
    for (const s of del.skyer) {
      s.position.x += dt * 0.8;
      if (s.position.x - kamera.position.x > 120) s.position.x -= 240; else if (s.position.x - kamera.position.x < -120) s.position.x += 240;
      if (s.position.z - kamera.position.z > 120) s.position.z -= 240; else if (s.position.z - kamera.position.z < -120) s.position.z += 240;
    }
  }
  const W = innerWidth;
  renderer.setScissorTest(true);
  if (visning === "del") {
    const x = Math.round(W * deling);
    tegnSom("før", 0, x);
    tegnSom("efter", x, W - x);
  } else tegnSom(visning, 0, W);
  renderer.setScissorTest(false);
}

// ---------- Tallene: hvad bruger hver udgave? ----------
function måling(del, ny) {
  let geo = 0, hjørner = 0;
  for (const m of del.verden.klumper.values()) {
    if (m.userData.bytes) { geo += m.userData.bytes; hjørner += m.userData.hjørner; continue; }
    const g = m.geometry;
    for (const a of Object.values(g.attributes)) geo += a.array.byteLength;
    geo += g.index.array.byteLength; hjørner += g.attributes.position.count;
  }
  geo += del.bytes;
  const tekstur = (ny ? nyAtlas.bytes + 64 * 64 * 4 : atlas.tekstur.image.width * atlas.tekstur.image.height * 4) + animBytes;
  const kopi = ny ? 0 : geo;                           // den nye udgave slipper JavaScript-kopien efter upload
  const lys = ny ? del.verden.lysBytes : 0;
  return { geo, kopi, tekstur, ialt: geo + kopi + tekstur + lys, hjørner };
}
function visTal() {
  $("fps").textContent = Math.round(fps);
  if (!V) return;
  const a = måling(V.før, false), b = måling(V.efter, true);
  const række = (navn, x, y, fmt = MB, bedst = "lav") => {
    const godt = bedst === "lav" ? y <= x : y >= x;
    return `<tr><td>${navn}</td><td>${fmt(x)}</td><td class="${godt ? "godt" : "skidt"}">${fmt(y)}</td></tr>`;
  };
  const tal = n => n.toLocaleString("da-DK");
  const ms = n => Math.round(n) + " ms";
  $("tal").innerHTML =
    række("3D-model (grafikkort)", a.geo, b.geo) +
    række("Kopi i JavaScript", a.kopi, b.kopi) +
    række("Teksturer", a.tekstur, b.tekstur) +
    række("Lys (regnes, mens der bygges)", 0, V.efter.verden.lysBytes) +
    `<tr class="ialt"><td>I alt</td><td>${MB(a.ialt)}</td><td class="godt">${MB(b.ialt)}</td></tr>` +
    række("Hjørner", a.hjørner, b.hjørner, tal) +
    række("Tegnekald", V.info.før.kald || 0, V.info.efter.kald || 0, tal) +
    række("Byggetid for verdenen", V.før.byggetid, V.efter.byggetid, ms);
  const spar = 1 - b.ialt / a.ialt;
  $("spar").textContent = spar > 0 ? `Den nye grafik bruger ${Math.round(spar * 100)} % mindre hukommelse til verdenen.` : `Den nye grafik bruger ${Math.round(-spar * 100)} % mere hukommelse.`;
}

// ---------- Knapper og træk ----------
function vælgKnap(gruppe, værdi) { for (const k of document.querySelectorAll(`[data-${gruppe}]`)) k.classList.toggle("valgt", k.dataset[gruppe] === værdi); }
for (const k of document.querySelectorAll("[data-visning]")) k.onclick = () => {
  visning = k.dataset.visning; vælgKnap("visning", visning);
  document.body.dataset.visning = visning;
};
for (const k of document.querySelectorAll("[data-tid]")) k.onclick = () => { vælgTid(k.dataset.tid); vælgKnap("tid", tid); };
for (const k of document.querySelectorAll("[data-kamera]")) k.onclick = () => { stilKamera(k.dataset.kamera, true); vælgKnap("kamera", kameraNavn); kam.rolig = 0; };

// ---------- Byg: grav, eller sæt lys op (begge udgaver får den samme ændring) ----------
const VÆRKTØJ = [
  { navn: "kig", tegn: "👀", tekst: "Kig" }, { navn: "grav", tegn: "⛏️", tekst: "Grav" },
  ...["Fakkel", "Lanterne", "Stearinlys", "Ildsted", "Lampe", "Sten"].map(navn => ({ navn, billede: atlas.ikon(ID[navn]), tekst: navn })),
];
for (const v of VÆRKTØJ) {
  const k = document.createElement("button");
  k.dataset.byg = v.navn; k.title = v.tekst;
  k.innerHTML = v.billede ? `<img src="${v.billede}" alt="">` : v.tegn;
  k.onclick = () => { værktøj = v.navn; vælgKnap("byg", værktøj); };
  $("byg").append(k);
}
vælgKnap("byg", værktøj);
const stråle = new THREE.Raycaster();
function byg(sx, sy) {
  if (!V) return;
  stråle.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1), kamera);
  const v = V.efter.verden, h = v.stråle(stråle.ray.origin, stråle.ray.direction, kameraNavn === "luften" ? 160 : 24);
  if (!h) return;
  const begge = (x, y, z, id) => { V.før.verden.sæt(x, y, z, id); V.efter.verden.sæt(x, y, z, id); };
  if (værktøj === "grav") { if (!BLOKKE[h.id].uknuselig) begge(h.x, h.y, h.z, 0); return; }
  const id = ID[værktøj], b = BLOKKE[id];
  let x = h.x + h.n[0], y = h.y + h.n[1], z = h.z + h.n[2];
  if (BLOKKE[h.id].kryds) { x = h.x; y = h.y; z = h.z; }          // tryk på en blomst = byt den ud
  const der = v.hent(x, y, z);
  if (!v.inde(x, y, z) || (der && !BLOKKE[der].kryds)) return;
  if (b.kryds && !b.form && !v.fast[v.hent(x, y - 1, z)]) return;
  begge(x, y, z, id);
}
const verdenKnapper = $("verdener");
for (const id of VIS) {
  const cfg = VERDENER.find(v => v.id === id);
  const k = document.createElement("button");
  k.className = "chip"; k.dataset.verden = id; k.textContent = `${cfg.ikon} ${cfg.navn}`;
  k.onclick = () => skift(id);
  verdenKnapper.append(k);
}
function skift(id) {
  vælgKnap("verden", id);
  $("venter").classList.remove("skjult");
  setTimeout(() => { indlæs(id); $("venter").classList.add("skjult"); }, 30);   // lad "Bygger…" nå at blive vist
}
$("vistal").onclick = () => { const l = $("maaling").classList.toggle("lukket"); $("vistal").textContent = l ? "vis" : "skjul"; };
if (matchMedia("(max-width: 820px)").matches) $("vistal").onclick();   // på en smal skærm starter tallene skjult

// Stregen mellem før og efter kan trækkes
const streg = $("streg");
streg.addEventListener("pointerdown", e => {
  streg.setPointerCapture(e.pointerId);
  const flyt = ev => { deling = Math.min(0.95, Math.max(0.05, ev.clientX / innerWidth)); streg.style.left = deling * 100 + "%"; };
  streg.addEventListener("pointermove", flyt);
  streg.addEventListener("pointerup", () => streg.removeEventListener("pointermove", flyt), { once: true });
  e.stopPropagation();
});
// Træk på skærmen for at kigge rundt
// (et kort tryk uden at trække bygger med det valgte værktøj)
let træk = null;
$("scene").addEventListener("pointerdown", e => { træk = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; $("scene").setPointerCapture(e.pointerId); kam.rolig = 0; });
$("scene").addEventListener("pointermove", e => {
  if (!træk) return;
  const dx = e.clientX - træk.x, dy = e.clientY - træk.y;
  træk = { x: e.clientX, y: e.clientY }; kam.rolig = 0;
  if (kameraNavn === "jorden") { kam.yaw -= dx * 0.005; kam.pitch = Math.max(-1.2, Math.min(1.2, kam.pitch - dy * 0.004)); }
  else { kam.vinkel -= dx * 0.005; kam.højde = Math.max(14, Math.min(70, kam.højde + dy * 0.1)); }
});
$("scene").addEventListener("pointerup", e => {
  if (træk && værktøj !== "kig" && Math.hypot(e.clientX - træk.sx, e.clientY - træk.sy) < 8) byg(e.clientX, e.clientY);
  træk = null;
});
const taster = new Set();
addEventListener("keydown", e => taster.add(e.key.toLowerCase()));
addEventListener("keyup", e => taster.delete(e.key.toLowerCase()));

// Hvis grafikkortet bliver nulstillet (det sker på iPad, når appen har været i baggrunden),
// har den nye udgave ikke længere sine JavaScript-kopier — så bygges klumperne bare igen.
$("scene").addEventListener("webglcontextrestored", () => { if (V) indlæs(V.id); });

function tilpas() {
  renderer.setSize(innerWidth, innerHeight);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
}
addEventListener("resize", tilpas);
tilpas();
vælgKnap("visning", visning); vælgKnap("tid", tid); vælgKnap("kamera", kameraNavn);
document.body.dataset.visning = visning;
// ?verden=<id> åbner en anden verden fra verdener.js (fx ?verden=heroeya)
const ønsket = new URLSearchParams(location.search).get("verden");
skift(VERDENER.some(v => v.id === ønsket && !v.uendelig) ? ønsket : "græsø");
tegn();
