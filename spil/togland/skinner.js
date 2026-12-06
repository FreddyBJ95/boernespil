// ===== Skinnerne i Togland =====
// Hvert felt med skinner husker, hvilke naboer det er forbundet til (højst to: ind og ud).
// Ud fra det tegnes enten et lige stykke, et sving eller en endestation med en stopklods.
// Over vand bliver skinnerne til en bro af planker.
import * as THREE from "../byg-faelles/three.js";
import { figur, del, mønsterMat } from "../byg-faelles/klods.js";

export const RETNING = { ø: [1, 0], v: [-1, 0], s: [0, 1], n: [0, -1] };
export const MODSAT = { ø: "v", v: "ø", s: "n", n: "s" };
export const RETNINGER = ["ø", "v", "s", "n"];
export const erModsat = (a, b) => MODSAT[a] === b;

const SVELLE = "#8a5a34", SKINNE = "#8b93a3", PLANKE = "#b9844e";

// ---------- Banens form for et felt: hvor kommer man ind, og hvor kører man ud ----------
// ind/ud er en retning eller null (= midten af feltet, ved en endestation)
export function punktPå(ind, ud, t, mål = new THREE.Vector3()) {
  const a = ind ? RETNING[ind] : [0, 0], b = ud ? RETNING[ud] : [0, 0];
  if (ind && ud && !erModsat(ind, ud) && ind !== ud) {        // et sving: en kvart cirkel om feltets hjørne
    const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    const v0 = Math.atan2(a[1] / 2 - cz, a[0] / 2 - cx);
    let v1 = Math.atan2(b[1] / 2 - cz, b[0] / 2 - cx);
    if (v1 - v0 > Math.PI) v1 -= Math.PI * 2;
    if (v0 - v1 > Math.PI) v1 += Math.PI * 2;
    const v = v0 + (v1 - v0) * t;
    return mål.set(cx + Math.cos(v) * 0.5, 0, cz + Math.sin(v) * 0.5);
  }
  return mål.set((a[0] / 2) * (1 - t) + (b[0] / 2) * t, 0, (a[1] / 2) * (1 - t) + (b[1] / 2) * t);
}
export function længde(ind, ud) {
  if (ind && ud && !erModsat(ind, ud) && ind !== ud) return Math.PI / 4;
  return (ind ? 0.5 : 0) + (ud ? 0.5 : 0);
}

// ---------- Byg billedet af skinnerne i et felt (midt i feltet er 0,0) ----------
// forb = de retninger feltet er forbundet til · bro = over vand · station = { side } (perronens side)
const dreje = (dx, dz) => -Math.atan2(dz, dx);
export function lavSkinneMesh(forb, { bro = false, station = null } = {}) {
  const g = new THREE.Group();
  let [a, b] = forb;
  if (!a) { a = "ø"; b = "v"; }                               // en enlig skinne ligger på tværs
  const endestop = !b;
  if (!b) b = MODSAT[a];
  const sving = !erModsat(a, b);
  const dele = [];

  if (!sving) {
    // lige stykke langs x; drejes bagefter, hvis det skal gå nord-syd
    for (let k = 0; k < 4; k++) dele.push(del(0.16, 0.06, 0.82, -0.375 + k * 0.25, 0.02, 0, SVELLE));
    for (const s of [-0.21, 0.21]) dele.push(del(1.0, 0.07, 0.07, 0, 0.08, s, SKINNE));
    const lige = figur(dele);
    if (a === "n" || a === "s") lige.rotation.y = Math.PI / 2;
    g.add(lige);
    if (endestop) {                                           // stopklodsen for enden af sporet, i den åbne ende
      const [ex, ez] = RETNING[MODSAT[a]];
      const stop = figur([del(0.16, 0.34, 0.66, 0, 0.02, 0, "#e2453c"), del(0.17, 0.1, 0.67, 0, 0.2, 0, "#ffffff")]);
      stop.position.set(ex * 0.38, 0, ez * 0.38);
      stop.rotation.y = ex === 0 ? Math.PI / 2 : 0;
      g.add(stop);
    }
    const grus = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.9), mønsterMat("grus"));
    grus.position.y = 0.015; grus.rotation.y = lige.rotation.y; grus.receiveShadow = true;
    g.add(grus);
  } else {
    // sving: en kvart cirkel om hjørnet mellem a og b
    const A = RETNING[a], B = RETNING[b], cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2;
    const v0 = Math.atan2(A[1] / 2 - cz, A[0] / 2 - cx);
    let v1 = Math.atan2(B[1] / 2 - cz, B[0] / 2 - cx);
    if (v1 - v0 > Math.PI) v1 -= Math.PI * 2;
    if (v0 - v1 > Math.PI) v1 += Math.PI * 2;
    for (let k = 0; k < 4; k++) {
      const v = v0 + (v1 - v0) * (k + 0.5) / 4;
      dele.push({ s: [0.82, 0.06, 0.16], p: [cx + Math.cos(v) * 0.5, 0.05, cz + Math.sin(v) * 0.5], f: SVELLE, r: dreje(Math.cos(v), Math.sin(v)) });
    }
    for (const r of [0.29, 0.71]) {
      const n = 9;
      for (let k = 0; k < n; k++) {
        const v = v0 + (v1 - v0) * (k + 0.5) / n, l = r * Math.abs(v1 - v0) / n + 0.02;
        dele.push({ s: [l, 0.07, 0.07], p: [cx + Math.cos(v) * r, 0.115, cz + Math.sin(v) * r], f: SKINNE, r: dreje(-Math.sin(v), Math.cos(v)) });
      }
    }
    g.add(figur(dele));
    // gruset under svinget er en kvart ring
    const fra = Math.min(v0, v1);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.94, 16, 1, -fra - Math.PI / 2, Math.PI / 2), mønsterMat("grus"));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cx, 0.02, cz);
    ring.receiveShadow = true;
    g.add(ring);
  }

  // over vand: en bro af planker med rækværk og to stolper ned i vandet
  if (bro) {
    const brodele = [del(1.0, 0.12, 1.0, 0, -0.12, 0, PLANKE)];
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) brodele.push(del(0.12, 0.6, 0.12, x, -0.7, z, "#7a4f2a"));
    if (!sving) {
      for (const s of [-0.47, 0.47]) {
        brodele.push(del(1.0, 0.06, 0.06, 0, 0.32, s, "#c8955a"));
        for (const x of [-0.42, 0.42]) brodele.push(del(0.07, 0.36, 0.07, x, 0, s, "#9a6a3e"));
      }
    }
    const broen = figur(brodele);
    if (!sving && (a === "n" || a === "s")) broen.rotation.y = Math.PI / 2;
    g.add(broen);
  }

  // stationen: en perron med tag og bænk ved siden af sporet
  if (station) g.add(lavPerron(a === "n" || a === "s", station.side));
  return g;
}

// ---------- Perronen ligger på den ene side af sporet og stikker ud i nabofeltet ----------
function lavPerron(nordSyd, side) {
  const dele = [
    del(1.0, 0.24, 0.5, 0, 0, 0.72, "#c9c3b8"), del(1.0, 0.03, 0.08, 0, 0.24, 0.5, "#ffd23f"),
    del(0.08, 0.95, 0.08, -0.38, 0.24, 0.86, "#7a4f2a"), del(0.08, 0.95, 0.08, 0.38, 0.24, 0.86, "#7a4f2a"),
    del(1.04, 0.08, 0.56, 0, 1.19, 0.76, "#e2453c"), del(0.9, 0.05, 0.4, 0, 1.27, 0.78, "#c8382f"),
    del(0.5, 0.06, 0.16, 0, 0.42, 0.9, "#9a6a3e"), del(0.06, 0.18, 0.12, -0.2, 0.24, 0.9, "#59606e"), del(0.06, 0.18, 0.12, 0.2, 0.24, 0.9, "#59606e"),
    // skiltet med et lille tog på
    del(0.06, 0.4, 0.06, 0.47, 0.24, 0.6, "#59606e"), del(0.08, 0.26, 0.36, 0.47, 0.64, 0.6, "#ffffff"), del(0.09, 0.12, 0.2, 0.47, 0.71, 0.6, "#3b82d6"),
  ];
  const m = figur(dele);
  m.userData.perron = true;
  const g = new THREE.Group();
  g.add(m);
  g.rotation.y = nordSyd ? Math.PI / 2 : 0;
  if (side < 0) g.rotation.y += Math.PI;
  return g;
}
// Hvor står dyrene og venter på perronen? (i feltets egne koordinater)
export function perronPladser(forb, side) {
  const nordSyd = forb[0] === "n" || forb[0] === "s";
  return [-0.22, 0.22].map(l => nordSyd ? new THREE.Vector3(0.72 * side, 0.24, l) : new THREE.Vector3(l, 0.24, 0.72 * side));
}
