// ===== Klodser, farver og pixel-mønstre til byggespillene =====
// Alt tegnes med kode: små 16×16-mønstre (ligesom i Broekraft) og kasser, der kan sættes sammen til figurer.
import * as THREE from "./three.js";

// ---------- Tilfældige tal, der er de samme hver gang (så mønstrene ikke blinker) ----------
export function frø(n) {
  return () => { n |= 0; n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- Pixel-mønstre ----------
// grund = bundfarve, pletter = farver der drysses ud, tæthed = hvor mange pletter (0–1), top = græskant øverst
const MØNSTRE = {
  græs: { grund: "#6dbb45", pletter: ["#5aa83a", "#84cc5a", "#4f9a32", "#78c44e"], tæthed: 0.45 },
  græsside: { grund: "#9a6a3e", pletter: ["#8a5c34", "#a9784a", "#7a4f2a"], tæthed: 0.4, top: ["#6dbb45", "#5aa83a", "#84cc5a"] },
  jord: { grund: "#9a6a3e", pletter: ["#8a5c34", "#a9784a", "#7a4f2a"], tæthed: 0.4 },
  sand: { grund: "#f1d38b", pletter: ["#e8c677", "#f7e0a3", "#e3bd6c"], tæthed: 0.4 },
  sandside: { grund: "#d9b16a", pletter: ["#cfa45c", "#e2bd7a", "#c69a52"], tæthed: 0.4 },
  vådsand: { grund: "#d6ab62", pletter: ["#cba058", "#ddb874", "#c5994f"], tæthed: 0.35 },
  vand: { grund: "#45a6e8", pletter: ["#62bdf2", "#3393d6", "#7fcff7"], tæthed: 0.3 },
  hav: { grund: "#2f93dc", pletter: ["#4aa8ea", "#2683cb", "#62bdf2"], tæthed: 0.3 },
  mudder: { grund: "#7b5233", pletter: ["#6a4529", "#8a6040", "#5e3d24"], tæthed: 0.45 },
  hø: { grund: "#f2c94c", pletter: ["#e0b43a", "#f7d96c", "#d9a92f"], tæthed: 0.55, striber: "#d9a92f" },
  blade: { grund: "#4fae46", pletter: ["#3f9a3a", "#62c058", "#2f7d2d"], tæthed: 0.5 },
  stamme: { grund: "#7a4f2a", pletter: ["#6a4222", "#8a5c34"], tæthed: 0.3, lodret: "#5e3a1c" },
  planke: { grund: "#c8955a", pletter: ["#b8854c", "#d6a46a"], tæthed: 0.25, planker: "#9c6e3c" },
  sten: { grund: "#9aa0a8", pletter: ["#8a9098", "#aab0b8", "#7f858e"], tæthed: 0.45 },
  metal: { grund: "#a7afbd", pletter: ["#98a1b0", "#b6bdc9"], tæthed: 0.2 },
  grus: { grund: "#b9a68a", pletter: ["#a8957a", "#c9b89c", "#9a876c"], tæthed: 0.6 },
  sne: { grund: "#f4f8fc", pletter: ["#e4ecf4", "#ffffff"], tæthed: 0.3 },
};
const mønsterLager = new Map();
export function mønster(navn) {
  if (mønsterLager.has(navn)) return mønsterLager.get(navn);
  const m = MØNSTRE[navn], N = 16, r = frø([...navn].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d");
  g.fillStyle = m.grund; g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (r() < m.tæthed) { g.fillStyle = m.pletter[Math.floor(r() * m.pletter.length)]; g.fillRect(x, y, 1, 1); }
  }
  if (m.striber) for (let y = 1; y < N; y += 3) { g.fillStyle = m.striber; g.fillRect(0, y, N, 1); }
  if (m.lodret) for (let x = 2; x < N; x += 5) { g.fillStyle = m.lodret; g.fillRect(x, 0, 1, N); }
  if (m.planker) for (let y = 3; y < N; y += 4) { g.fillStyle = m.planker; g.fillRect(0, y, N, 1); g.fillRect((y * 5) % N, y - 3, 1, 3); }
  if (m.top) for (let x = 0; x < N; x++) {                  // græskanten øverst på jordens sider
    const dyb = 3 + Math.floor(r() * 3);
    for (let y = 0; y < dyb; y++) { g.fillStyle = m.top[Math.floor(r() * m.top.length)]; g.fillRect(x, y, 1, 1); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  mønsterLager.set(navn, t);
  return t;
}

// ---------- Materialer (gemmes, så hver farve kun laves én gang) ----------
const matLager = new Map();
export function farve(hex, ekstra = {}) {
  const nøgle = hex + JSON.stringify(ekstra);
  if (!matLager.has(nøgle)) matLager.set(nøgle, new THREE.MeshLambertMaterial({ color: hex, ...ekstra }));
  return matLager.get(nøgle);
}
export function mønsterMat(navn, ekstra = {}) {
  const nøgle = "m:" + navn + JSON.stringify(ekstra);
  if (!matLager.has(nøgle)) matLager.set(nøgle, new THREE.MeshLambertMaterial({ map: mønster(navn), ...ekstra }));
  return matLager.get(nøgle);
}
// En blok med eget mønster på toppen og siderne (rækkefølgen er three.js': +x, −x, top, bund, +z, −z)
export function blokMat(top, side = top, bund = side) {
  const t = typeof top === "string" ? mønsterMat(top) : top, s = typeof side === "string" ? mønsterMat(side) : side;
  const b = typeof bund === "string" ? mønsterMat(bund) : bund;
  return [s, s, t, b, s, s];
}

// ---------- En kasse, hvor mønstret har samme størrelse uanset kassens mål (1 enhed = ét mønster) ----------
// På siderne begynder mønstret foroven, så græskanten altid sidder øverst, uanset hvor høj kassen er.
export function kasseGeo(b, h, d, tæthed = 1) {
  const g = new THREE.BoxGeometry(b, h, d);
  const uv = g.attributes.uv, mål = [[d, h], [d, h], [b, d], [b, d], [b, h], [b, h]];
  for (let side = 0; side < 6; side++) for (let i = 0; i < 4; i++) {
    const n = side * 4 + i, u = uv.getX(n) * mål[side][0] * tæthed;
    const v = side === 2 || side === 3 ? uv.getY(n) * mål[side][1] * tæthed : 1 - (1 - uv.getY(n)) * mål[side][1] * tæthed;
    uv.setXY(n, u, v);
  }
  return g;
}
// Kassen står med bunden på y (ikke midten), så det er nemt at stable
export function kasse(b, h, d, mat, x = 0, y = 0, z = 0, tæthed = 1) {
  const m = new THREE.Mesh(kasseGeo(b, h, d, tæthed), typeof mat === "string" ? farve(mat) : mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------- Figurer af mange små kasser, flettet til ét stykke (hurtigt at tegne) ----------
// dele: [{ s: [b, h, d], p: [x, y, z] (midten), f: "#farve", r?: drejning om y }]
const boksGeo = new THREE.BoxGeometry(1, 1, 1);
export function figurGeo(dele) {
  const pos = [], nor = [], col = [], idx = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  const bp = boksGeo.attributes.position, bn = boksGeo.attributes.normal, bi = boksGeo.index;
  for (const d of dele) {
    q.setFromEuler(new THREE.Euler(d.rx || 0, d.r || 0, d.rz || 0));
    m.compose(new THREE.Vector3(...d.p), q, new THREE.Vector3(...d.s));
    nm.getNormalMatrix(m);
    c.set(d.f);
    const start = pos.length / 3;
    for (let i = 0; i < bp.count; i++) {
      v.fromBufferAttribute(bp, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(bn, i).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
      // en anelse mørkere i bunden af hver klods giver lidt dybde
      const k = bp.getY(i) < 0 ? 0.9 : 1;
      col.push(c.r * k, c.g * k, c.b * k);
    }
    for (let i = 0; i < bi.count; i++) idx.push(start + bi.getX(i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
const figurMat = new THREE.MeshLambertMaterial({ vertexColors: true });
export function figur(dele, mat = figurMat) {
  const m = new THREE.Mesh(figurGeo(dele), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
// Del-hjælper: en kasse der står på y (bunden), til brug i figur()
export const del = (b, h, d, x, y, z, f, r = 0) => ({ s: [b, h, d], p: [x, y + h / 2, z], f, r });

// To øjne med glimt, der kigger mod +z
export function øjne(x, y, z, str = 0.12, afstand = 0.14) {
  return [-1, 1].flatMap(s => [
    { s: [str, str, 0.02], p: [s * afstand + x, y, z], f: "#ffffff" },
    { s: [str * 0.55, str * 0.55, 0.03], p: [s * afstand + x, y - str * 0.12, z + 0.01], f: "#1a1033" },
  ]);
}

// Sæt skygger på alt i en gruppe
export function skygger(obj, kast = true, modtag = true) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = kast; o.receiveShadow = modtag; } });
  return obj;
}
