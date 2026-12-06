// ===== Det man kan bygge på Bondegården: hegn, stald, andedam, mudder, hø og træer =====
import * as THREE from "../byg-faelles/three.js";
import { figur, del, mønster, mønsterMat, kasseGeo } from "../byg-faelles/klods.js";

const PÆL = "#9a6a3e", LÆGTE = "#c08850";

// ---------- Hegnet: en pæl i midten og lægter hen mod de naboer, der også er hegn ----------
// naboer = liste af retninger ("ø", "v", "s", "n"), hvor der står hegn ved siden af
const RET = { ø: [1, 0], v: [-1, 0], s: [0, 1], n: [0, -1] };
export function lavHegn(naboer) {
  const dele = [del(0.16, 0.78, 0.16, 0, 0, 0, PÆL), del(0.2, 0.06, 0.2, 0, 0.78, 0, "#7a4f2a")];
  for (const r of naboer) {
    const [dx, dz] = RET[r];
    for (const y of [0.26, 0.52]) {
      dele.push(dx ? del(0.5, 0.09, 0.07, dx * 0.25, y, 0, LÆGTE) : del(0.07, 0.09, 0.5, 0, y, dz * 0.25, LÆGTE));
    }
  }
  if (!naboer.length) for (const y of [0.26, 0.52]) dele.push(del(0.6, 0.09, 0.07, 0, y, 0, LÆGTE));   // et lille stykke for sig selv
  return figur(dele);
}

// ---------- Stalden: rød, med hvidt kryds på porten, høloft og et tag med to sider (fylder 2 × 2 felter) ----------
export function lavStald() {
  const g = new THREE.Group();
  const rød = "#c8433a", hvid = "#ffffff", mørk = "#7a3b2a";
  g.add(figur([
    del(1.8, 1.25, 1.7, 0, 0, 0, rød),
    del(0.86, 0.95, 0.04, 0, 0, 0.86, mørk),                        // porten
    del(0.9, 0.06, 0.05, 0, 0.95, 0.87, hvid), del(0.06, 0.95, 0.05, -0.42, 0, 0.87, hvid), del(0.06, 0.95, 0.05, 0.42, 0, 0.87, hvid),
    { s: [1.22, 0.06, 0.05], p: [0, 0.48, 0.875], f: hvid, rz: Math.atan2(0.95, 0.86) },
    { s: [1.22, 0.06, 0.05], p: [0, 0.48, 0.875], f: hvid, rz: -Math.atan2(0.95, 0.86) },
    del(0.3, 0.3, 0.04, 0, 1.45, 0.86, "#3a2a28"), del(0.36, 0.05, 0.05, 0, 1.75, 0.87, hvid),      // høloftet
    del(0.04, 0.4, 0.5, 0.91, 0.5, 0, "#f6e5c3"), del(0.05, 0.3, 0.38, 0.915, 0.55, 0, mørk),         // vinduet i siden
    del(1.86, 0.1, 1.76, 0, 0, 0, "#9b3a32"),
  ]));
  // gavlen og taget
  const gavl = new THREE.Shape();
  gavl.moveTo(-0.9, 0); gavl.lineTo(0.9, 0); gavl.lineTo(0, 0.8); gavl.closePath();
  const gavlGeo = new THREE.ExtrudeGeometry(gavl, { depth: 1.7, bevelEnabled: false });
  gavlGeo.translate(0, 1.25, -0.85);
  const gavlMesh = new THREE.Mesh(gavlGeo, new THREE.MeshLambertMaterial({ color: rød }));
  gavlMesh.castShadow = gavlMesh.receiveShadow = true;
  g.add(gavlMesh);
  const tagMat = new THREE.MeshLambertMaterial({ color: "#5b4a46" });
  for (const s of [-1, 1]) {
    const tag = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 2.0), tagMat);
    tag.position.set(s * 0.47, 1.66, 0);
    tag.rotation.z = -s * Math.atan2(0.8, 0.9);
    tag.castShadow = tag.receiveShadow = true;
    g.add(tag);
  }
  g.add(figur([del(0.12, 0.08, 2.04, 0, 2.06, 0, hvid)]));
  return g;
}

// ---------- Andedammen og mudderpølen: flade felter, der flyder sammen med naboerne ----------
// kanter = de retninger, hvor naboen IKKE er dam (dér kommer der en kant af sand)
export function lavDam(kanter, nr = 0) {
  const g = new THREE.Group();
  const vand = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), damMat());
  vand.position.y = 0.02; vand.receiveShadow = true;
  g.add(vand);
  const dele = [];
  for (const r of kanter) {
    const [dx, dz] = RET[r];
    dele.push(dx ? del(0.14, 0.08, 1, dx * 0.43, 0, 0, "#d8c48a") : del(1, 0.08, 0.14, 0, 0, dz * 0.43, "#d8c48a"));
  }
  // åkander på nogle af felterne
  if (nr % 3 === 0) dele.push(del(0.24, 0.02, 0.2, -0.15, 0.055, 0.1, "#4c9e3a"), del(0.07, 0.03, 0.07, -0.12, 0.07, 0.1, "#ff8ad1"));
  if (nr % 4 === 1) dele.push(del(0.18, 0.02, 0.18, 0.2, 0.055, -0.18, "#4c9e3a"));
  if (dele.length) g.add(figur(dele));
  return g;
}
let damMateriale = null;
function damMat() { return (damMateriale ??= new THREE.MeshLambertMaterial({ map: mønster("vand") })); }
export function lavMudder(nr = 0) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.96), mønsterMat("mudder"));
  m.position.y = 0.02; m.receiveShadow = true;
  g.add(m);
  g.add(figur([del(0.36, 0.02, 0.28, (nr % 2 ? -0.15 : 0.12), 0.045, (nr % 3 ? 0.1 : -0.12), "#5e3d24"), del(0.16, 0.02, 0.16, 0.25, 0.045, 0.25, "#6a4529")]));
  return g;
}

// ---------- En høballe (to kan stables) ----------
export function lavHø(antal = 1) {
  const g = new THREE.Group();
  for (let n = 0; n < antal; n++) {
    const m = new THREE.Mesh(kasseGeo(0.8, 0.55, 0.8, 1.4), mønsterMat("hø"));
    m.position.y = 0.275 + n * 0.55;
    m.rotation.y = n * 0.35;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    g.add(figur([del(0.82, 0.05, 0.06, 0, 0.18 + n * 0.55, 0, "#c99a2a"), del(0.82, 0.05, 0.06, 0, 0.36 + n * 0.55, 0, "#c99a2a")].map(d => ({ ...d, r: n * 0.35 }))));
  }
  return g;
}

export { mønster };
