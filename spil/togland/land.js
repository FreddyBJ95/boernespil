// ===== Landet i Togland: øen, floden med vandfaldet, bjergene, husene og træerne =====
import * as THREE from "../byg-faelles/three.js";
import { kasseGeo, blokMat, mønster, mønsterMat, figur, del, frø } from "../byg-faelles/klods.js";
import { træ, blomst } from "../byg-faelles/braet.js";

export const B = 16, D = 12;
// Floden snor sig fra nord til syd og falder ud over kanten som et vandfald
export const FLOD = [[11, 0], [11, 1], [10, 1], [10, 2], [10, 3], [10, 4], [9, 4], [9, 5], [9, 6], [9, 7], [8, 7], [8, 8], [8, 9], [8, 10], [8, 11]];
const TOP = 0.62;                                             // så tykt er græslaget over jorden

// ---------- Jorden: græsfelter (alle på én gang), flodens vand og jord nedenunder ----------
export function lavLand(scene, bræt, erVand) {
  const g = new THREE.Group();
  const land = [];
  for (let i = 0; i < B; i++) for (let j = 0; j < D; j++) if (!erVand(i, j)) land.push([i, j]);
  const græs = new THREE.InstancedMesh(kasseGeo(1, TOP, 1), blokMat("græs", "græsside", "jord"), land.length);
  const m = new THREE.Matrix4();
  land.forEach(([i, j], n) => { const p = bræt.midt(i, j, -TOP / 2); græs.setMatrixAt(n, m.makeTranslation(p.x, p.y, p.z)); });
  græs.receiveShadow = true;
  g.add(græs);

  // vandet i floden ligger lidt lavere end græsset
  const vandMat = mønsterMat("vand");
  for (const [i, j] of FLOD) {
    const v = new THREE.Mesh(kasseGeo(1, TOP - 0.22, 1), vandMat);
    const p = bræt.midt(i, j, -TOP + (TOP - 0.22) / 2);
    v.position.copy(p); v.receiveShadow = true;
    g.add(v);
  }
  // jorden under øen
  const jord = new THREE.Mesh(kasseGeo(B, 1.1, D), blokMat("jord"));
  jord.position.set(bræt.x0 + B / 2, -TOP - 0.55, bræt.z0 + D / 2);
  g.add(jord);
  const r = frø(9);
  for (let n = 0; n < 8; n++) {
    const bb = 1 + Math.floor(r() * 3), dd = 1 + Math.floor(r() * 3), hh = 0.6 + r() * 1.4;
    const k = new THREE.Mesh(kasseGeo(bb, hh, dd), blokMat("jord"));
    k.position.set(bræt.x0 + 1.5 + r() * (B - 4), -TOP - 1.1 - hh / 2, bræt.z0 + 1.5 + r() * (D - 4));
    g.add(k);
  }

  // vandfaldet: et tæppe af vand ned ad øens kant, hvor floden løber ud
  const [fi, fj] = FLOD.at(-1);
  const fald = new THREE.Mesh(new THREE.PlaneGeometry(1, 3.2), new THREE.MeshLambertMaterial({ map: mønster("vand"), transparent: true, opacity: 0.92 }));
  fald.position.copy(bræt.midt(fi, fj, -0.22 - 1.6)); fald.position.z += 0.52;
  g.add(fald);
  scene.add(g);

  // vandet glider langsomt, så det ser ud som om floden løber
  const vandTekstur = mønster("vand");
  return {
    gruppe: g, fald,
    opdater(dt) { vandTekstur.offset.y -= dt * 0.25; },
    faldPunkt: bræt.midt(fi, fj, -2.6).add(new THREE.Vector3(0, 0, 0.6)),
  };
}

// ---------- Et bjerg: en stak græsblokke. Øverst på det højeste ligger der sne ----------
export function lavBjerg(niveau) {
  const g = new THREE.Group();
  for (let n = 0; n < niveau; n++) {
    const øverst = n === niveau - 1;
    const top = øverst ? (niveau >= 3 ? "sne" : "græs") : "jord";
    const m = new THREE.Mesh(kasseGeo(1, 1, 1), blokMat(top, øverst ? "græsside" : "jord", "jord"));
    m.position.y = n + 0.5;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
// En tunnelåbning på den ene side af et bjerg (retning = den side, toget kommer ind fra)
export function lavPortal(retning) {
  const m = figur([
    del(0.16, 0.95, 0.14, 0, 0, -0.38, "#8a9098"), del(0.16, 0.95, 0.14, 0, 0, 0.38, "#8a9098"),
    del(0.16, 0.16, 0.9, 0, 0.88, 0, "#8a9098"), del(0.18, 0.08, 0.5, 0, 1.0, 0, "#9aa0a8"),
    del(0.04, 0.88, 0.62, 0.03, 0, 0, "#1a1033"),
  ]);
  const [dx, dz] = { ø: [1, 0], v: [-1, 0], s: [0, 1], n: [0, -1] }[retning];
  m.position.set(dx * 0.52, 0, dz * 0.52);
  m.rotation.y = dx !== 0 ? (dx > 0 ? 0 : Math.PI) : (dz > 0 ? -Math.PI / 2 : Math.PI / 2);
  return m;
}

// ---------- Huse i glade farver med tag, dør og vinduer ----------
const HUSFARVER = ["#ffd6a5", "#bde0fe", "#ffc8dd", "#caffbf", "#fdffb6", "#e4c1f9"];
const TAGFARVER = ["#e2453c", "#3b82d6", "#2fb85a", "#9b5de5"];
export function lavHus(variant = 0) {
  const væg = HUSFARVER[variant % HUSFARVER.length], tag = TAGFARVER[variant % TAGFARVER.length];
  const g = new THREE.Group();
  g.add(figur([
    del(0.8, 0.7, 0.7, 0, 0, 0, væg),
    del(0.2, 0.36, 0.04, 0.12, 0, 0.35, "#7a3b2a"),
    del(0.18, 0.18, 0.04, -0.2, 0.34, 0.35, "#9fd7f7"),
    del(0.04, 0.18, 0.18, 0.4, 0.34, 0, "#9fd7f7"),
    del(0.12, 0.3, 0.12, 0.22, 0.95, -0.1, "#8a5a34"),
  ]));
  // taget er et prisme (et trekantet stykke)
  const form = new THREE.Shape();
  form.moveTo(-0.46, 0); form.lineTo(0.46, 0); form.lineTo(0, 0.42); form.closePath();
  const geo = new THREE.ExtrudeGeometry(form, { depth: 0.86, bevelEnabled: false });
  geo.translate(0, 0, -0.43);
  const t = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: tag }));
  t.rotation.y = Math.PI / 2; t.position.y = 0.7;
  t.castShadow = t.receiveShadow = true;
  g.add(t);
  return g;
}

export { træ, blomst };
