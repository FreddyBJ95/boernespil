// ===== Brættet: øen man bygger på, felterne, spøgelses-felten og lidt fælles pynt (træer, blomster, skyer) =====
import * as THREE from "./three.js";
import { kasse, kasseGeo, blokMat, figur, del, frø, farve } from "./klods.js";

// ---------- Et bræt med b × d felter. Felt (i, j) har sin midte i (x0 + i + ½, 0, z0 + j + ½) ----------
export function lavBræt(b, d, { x0 = -b / 2, z0 = -d / 2 } = {}) {
  const nøgle = (i, j) => i + "," + j;
  return {
    b, d, x0, z0, nøgle,
    inde: (i, j) => i >= 0 && j >= 0 && i < b && j < d,
    midt: (i, j, y = 0) => new THREE.Vector3(x0 + i + 0.5, y, z0 + j + 0.5),
    felt(p) {                                                // fra et punkt i verdenen til et felt
      if (!p) return null;
      const i = Math.floor(p.x - x0), j = Math.floor(p.z - z0);
      return i >= 0 && j >= 0 && i < b && j < d ? { i, j } : null;
    },
    naboer: (i, j) => [[i + 1, j, "ø"], [i - 1, j, "v"], [i, j + 1, "s"], [i, j - 1, "n"]],
  };
}

// ---------- Øen: en tyk plade jord med græs ovenpå, og en lidt mørkere kant så den svæver i himlen ----------
export function lavØ(bræt, { top = "græs", side = "græsside", bund = "jord", tykkelse = 1.2 } = {}) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(kasseGeo(bræt.b, tykkelse, bræt.d), blokMat(top, side, bund));
  m.position.set(bræt.x0 + bræt.b / 2, -tykkelse / 2, bræt.z0 + bræt.d / 2);
  m.receiveShadow = true;
  g.add(m);
  // et par jordklumper under øen, så den ser ud som et stykke land, der er revet løs
  const r = frø(bræt.b * 7 + bræt.d);
  for (let n = 0; n < 7; n++) {
    const bb = 1 + Math.floor(r() * 3), dd = 1 + Math.floor(r() * 3), hh = 0.8 + r() * 1.2;
    const x = bræt.x0 + 1 + r() * (bræt.b - 2 - bb), z = bræt.z0 + 1 + r() * (bræt.d - 2 - dd);
    const k = kasse(bb, hh, dd, blokMat(bund), x + bb / 2, -tykkelse - hh, z + dd / 2);
    k.castShadow = false;
    g.add(k);
  }
  return g;
}

// ---------- Spøgelset: en hvid, blød kasse der viser hvor tingen kommer, før man slipper ----------
export function lavSpøgelse(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const kant = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const g = new THREE.Group();
  const flade = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  const linjer = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), kant);
  g.add(flade, linjer);
  g.visible = false;
  g.renderOrder = 5;
  scene.add(g);
  return {
    g,
    vis(pos, b = 1, h = 0.1, d = 1, ok = true) {
      g.visible = true;
      g.position.set(pos.x, pos.y + h / 2 + 0.01, pos.z);
      g.scale.set(b * 1.02, h, d * 1.02);
      mat.color.set(ok ? 0xffffff : 0xff6b6b);
      kant.color.set(ok ? 0xffffff : 0xff6b6b);
    },
    skjul() { g.visible = false; },
  };
}

// ---------- Et træ af klodser (stamme og en stor, firkantet krone) ----------
export function træ(størrelse = 1, { blade = "#4fae46", stamme = "#7a4f2a" } = {}) {
  const s = størrelse;
  const m = figur([
    del(0.26 * s, 0.9 * s, 0.26 * s, 0, 0, 0, stamme),
    del(1.0 * s, 0.8 * s, 1.0 * s, 0, 0.8 * s, 0, blade),
    del(0.62 * s, 0.4 * s, 0.62 * s, 0, 1.6 * s, 0, blade),
    del(1.04 * s, 0.14 * s, 0.5 * s, 0, 1.05 * s, 0.12 * s, "#62c058"),
  ]);
  return m;
}
// En lille blomst: grøn stilk, farvet top
export function blomst(f = "#ff5a5a") {
  return figur([
    del(0.05, 0.22, 0.05, 0, 0, 0, "#3f9a3a"),
    del(0.2, 0.1, 0.2, 0, 0.22, 0, f),
    del(0.08, 0.04, 0.08, 0, 0.32, 0, "#ffd23f"),
  ]);
}
// En busk: to grønne klodser
export function busk() {
  return figur([del(0.7, 0.45, 0.6, 0, 0, 0, "#4fae46"), del(0.45, 0.3, 0.45, 0.12, 0.4, -0.05, "#62c058")]);
}

// ---------- Hvide pixel-skyer, der driver langsomt forbi langt ude ----------
export function skyer(motor, { antal = 7, radius = 34, højde = [6, 12], farve: f = "#ffffff" } = {}) {
  const r = frø(42), liste = [];
  const mat = new THREE.MeshLambertMaterial({ color: f, transparent: true, opacity: 0.92 });
  for (let n = 0; n < antal; n++) {
    const dele = [];
    const b = 2 + r() * 3;
    dele.push(del(b, 0.8, 1.6, 0, 0, 0, "#fff"), del(b * 0.6, 0.6, 1.2, -b * 0.1, 0.7, 0, "#fff"), del(b * 0.4, 0.5, 1.2, b * 0.35, 0.2, 0.3, "#fff"));
    const m = figur(dele, mat);
    m.castShadow = false; m.receiveShadow = false;
    const a = (n / antal) * Math.PI * 2 + r() * 0.5;
    m.userData = { a, r: radius * (0.8 + r() * 0.4), fart: 0.008 + r() * 0.01 };
    m.position.y = højde[0] + r() * (højde[1] - højde[0]);
    motor.scene.add(m);
    liste.push(m);
  }
  motor.påBillede(dt => {
    for (const m of liste) {
      m.userData.a += m.userData.fart * dt;
      m.position.x = Math.cos(m.userData.a) * m.userData.r;
      m.position.z = Math.sin(m.userData.a) * m.userData.r;
      m.rotation.y = -m.userData.a;
    }
  });
  return liste;
}

export { farve };
