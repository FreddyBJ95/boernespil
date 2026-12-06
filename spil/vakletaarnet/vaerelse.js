// ===== Børneværelset i Vakletårnet: gulv, tapet, vindue, tæppe, en reol og giraffen =====
import * as THREE from "../byg-faelles/three.js";
import { kasse, kasseGeo, mønsterMat, figur, del, øjne } from "../byg-faelles/klods.js";

export const RUM = 9;                                        // gulvet går fra −9 til 9 på begge leder

function tegnTekstur(b, h, fn) {
  const c = document.createElement("canvas"); c.width = b; c.height = h;
  fn(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Tapet med bløde striber og små stjerner
const tapet = tegnTekstur(128, 128, (g) => {
  g.fillStyle = "#ffe3c4"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffd6ad"; g.fillRect(0, 0, 32, 128); g.fillRect(64, 0, 32, 128);
  g.fillStyle = "#ffffff";
  for (const [x, y] of [[16, 30], [80, 94], [48, 70], [112, 18]]) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.fill();
  }
});
// Et rundt tæppe med farvede ringe
const tæppe = tegnTekstur(256, 256, (g) => {
  const farver = ["#ff8fab", "#ffd166", "#8ecae6", "#95d5b2", "#ffffff", "#ff8fab", "#ffd166"];
  for (let i = 0; i < farver.length; i++) {
    g.fillStyle = farver[i]; g.beginPath(); g.arc(128, 128, 126 - i * 17, 0, Math.PI * 2); g.fill();
  }
});

export function lavVærelse(scene) {
  const rum = new THREE.Group();
  // gulvet: lyse planker
  const gulv = new THREE.Mesh(kasseGeo(RUM * 2, 0.4, RUM * 2, 1), mønsterMat("planke"));
  gulv.position.set(0, -0.2, 0); gulv.receiveShadow = true;
  rum.add(gulv);
  // to vægge med tapet (bagved og til venstre) og hvide fodlister
  tapet.repeat.set(5, 4);
  const vægMat = new THREE.MeshLambertMaterial({ map: tapet });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(RUM * 2, 16, 0.4), vægMat);
  bag.position.set(0, 8, -RUM - 0.2); bag.receiveShadow = true;
  const side = new THREE.Mesh(new THREE.BoxGeometry(0.4, 16, RUM * 2), vægMat);
  side.position.set(-RUM - 0.2, 8, 0); side.receiveShadow = true;
  rum.add(bag, side);
  rum.add(kasse(RUM * 2, 0.4, 0.12, "#ffffff", 0, 0, -RUM + 0.06), kasse(0.12, 0.4, RUM * 2, "#ffffff", -RUM + 0.06, 0, 0));

  // vinduet med himmel og en sky
  const vindue = new THREE.Group();
  vindue.add(kasse(4.4, 3.6, 0.2, "#ffffff", 0, 0, 0));
  vindue.add(kasse(3.8, 3.0, 0.22, "#9fd7f7", 0, 0.3, 0.01));
  vindue.add(kasse(0.18, 3.0, 0.26, "#ffffff", 0, 0.3, 0.02), kasse(3.8, 0.18, 0.26, "#ffffff", 0, 1.71, 0.02));
  vindue.add(kasse(1.2, 0.4, 0.24, "#ffffff", -0.8, 2.3, 0.03), kasse(0.7, 0.35, 0.24, "#ffffff", -0.6, 2.6, 0.03));
  vindue.add(kasse(4.8, 0.25, 0.5, "#ffffff", 0, -0.05, 0.2));
  vindue.position.set(3, 3.2, -RUM + 0.1);
  rum.add(vindue);

  // tæppet
  const t = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), new THREE.MeshLambertMaterial({ map: tæppe }));
  t.rotation.x = -Math.PI / 2; t.position.y = 0.012; t.receiveShadow = true;
  rum.add(t);

  // en lille reol med bøger og en bold ved venstre væg
  const reol = new THREE.Group();
  // bagplade, to sider og en top: åben foran, så bøgerne kan ses
  reol.add(kasse(0.1, 3.2, 3.0, "#ffffff", -0.45, 0, 0), kasse(1.0, 3.2, 0.1, "#ffffff", 0, 0, -1.45), kasse(1.0, 3.2, 0.1, "#ffffff", 0, 0, 1.45));
  reol.add(kasse(1.0, 0.1, 3.0, "#ffffff", 0, 3.1, 0));
  const bogFarver = ["#e2453c", "#3b82d6", "#f5c518", "#2fb85a", "#9b5de5", "#f28c38"];
  for (let hylde = 0; hylde < 3; hylde++) {
    reol.add(kasse(0.9, 0.08, 2.8, "#e9e2d6", 0.05, 0.3 + hylde * 1.0, 0));
    let z = -1.25;
    for (let n = 0; n < 6 && z < 1.2; n++) {
      const b = 0.18 + ((n * 7 + hylde * 3) % 4) * 0.05, h = 0.55 + ((n + hylde) % 3) * 0.1;
      reol.add(kasse(0.6, h, b, bogFarver[(n + hylde * 2) % bogFarver.length], 0.1, 0.38 + hylde * 1.0, z + b / 2));
      z += b + 0.03;
    }
  }
  reol.position.set(-RUM + 0.6, 0, -4.5);
  rum.add(reol);
  const bold = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshLambertMaterial({ color: "#ff6fa0" }));
  bold.position.set(-7.3, 0.55, -1.6); bold.castShadow = true;
  rum.add(bold);

  scene.add(rum);
  return rum;
}

// ---------- Giraffen står i hjørnet og viser, hvor højt 5½ klods er ----------
export function lavGiraf() {
  const gul = "#f5c542", plet = "#b8742a", lys = "#ffe9a8";
  const g = new THREE.Group();
  const krop = figur([
    ...[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z]) => del(0.24, 2.0, 0.24, x, 0, z, gul)),
    ...[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z]) => del(0.26, 0.18, 0.26, x, 0, z, "#6b4422")),
    del(1.5, 0.85, 0.8, 0, 2.0, 0, gul),
    del(0.38, 0.4, 0.4, 0.42, 2.6, 0.21, plet), del(0.32, 0.32, 0.42, -0.3, 2.3, 0.2, plet), del(0.3, 0.3, 0.42, -0.1, 2.55, -0.21, plet),
    del(0.36, 0.3, 0.36, -0.5, 2.15, -0.22, plet),
    del(0.1, 0.6, 0.1, -0.78, 2.3, 0, gul), del(0.14, 0.18, 0.14, -0.78, 2.15, 0, "#6b4422"),
  ]);
  const hals = figur([
    del(0.38, 2.4, 0.38, 0, 0, 0, gul),
    del(0.4, 0.3, 0.2, 0, 0.5, 0.1, plet), del(0.4, 0.28, 0.2, 0, 1.3, -0.1, plet), del(0.2, 0.3, 0.4, 0.1, 1.9, 0, plet),
    del(0.12, 2.2, 0.06, 0, 0.1, -0.2, "#c98a3a"),
  ]);
  hals.position.set(0.55, 2.6, 0);
  hals.rotation.z = -0.18;
  const hoved = figur([
    del(0.85, 0.5, 0.5, 0.15, 0, 0, gul),
    del(0.36, 0.34, 0.46, 0.55, 0.02, 0, lys),
    del(0.08, 0.28, 0.08, -0.12, 0.5, -0.14, gul), del(0.08, 0.28, 0.08, -0.12, 0.5, 0.14, gul),
    del(0.13, 0.12, 0.13, -0.12, 0.76, -0.14, "#6b4422"), del(0.13, 0.12, 0.13, -0.12, 0.76, 0.14, "#6b4422"),
    del(0.25, 0.1, 0.12, -0.28, 0.32, -0.3, gul), del(0.25, 0.1, 0.12, -0.28, 0.32, 0.3, gul),
    // øjnene sidder på siderne og kigger fremad (mod +x)
    ...[-1, 1].flatMap(s => [del(0.16, 0.16, 0.03, 0.18, 0.22, s * 0.26, "#ffffff"), del(0.08, 0.09, 0.04, 0.22, 0.24, s * 0.27, "#1a1033")]),
  ]);
  hoved.position.set(0, 2.45, 0);
  hals.add(hoved);
  g.add(krop, hals);
  g.userData = { hals, hoved };
  return g;
}
