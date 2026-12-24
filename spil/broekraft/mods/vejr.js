// ===== Mod: Vejr og årstider =====
// Vejret skifter af sig selv: regn, tordenvejr med lyn, tæt tåge, snestorm og efterår med blade, der falder.
// Vejrstaven skifter til det næste vejr, når man trykker. Lynene slår ned i jorden — de ødelægger ikke noget,
// men står man lige under et, gør det ondt (og monstre, der bliver ramt, går op i røg).
// I Den uendelige verden og Frostlandet passer spillet selv regn og sne (dagnat.js) — der kommer kun de andre slags.
import * as THREE from "../three.js";

//  antal: partikler · fart: fald pr. sekund · str: størrelse · farver · tåge: hvor meget tættere tågen bliver (1 = som altid)
const VEJR = {
  klart: { navn: "☀️ Klart vejr", antal: 0, tåge: 1 },
  regn: { navn: "🌧️ Det regner", antal: 1100, fart: 22, str: 0.09, farver: ["#bcd8ff", "#e4f0ff"], tåge: 0.75, mørk: 0.25, regn: 0.8 },
  torden: { navn: "⛈️ Tordenvejr!", antal: 1300, fart: 26, str: 0.1, farver: ["#bcd8ff", "#e4f0ff"], tåge: 0.6, mørk: 0.45, regn: 1, lyn: true },
  tåge: { navn: "🌫️ Tæt tåge", antal: 0, tåge: 0.22 },
  sne: { navn: "🌨️ Snestorm", antal: 1300, fart: 3.2, str: 0.17, farver: ["#ffffff"], tåge: 0.4, vind: 5 },
  blade: { navn: "🍂 Efterår: bladene falder", antal: 420, fart: 1.5, str: 0.24, farver: ["#e8742a", "#d8262a", "#f0c020", "#a85a1a"], tåge: 0.9, vind: 1.2 },
};
const STAV = "#6a4a8a";
export const værktøj = {
  vejrstav: { navn: "Vejrstav", hold: 1.2,
    tegn(set) {
      for (let i = 0; i < 9; i++) { set(3 + i, 13 - i, "#8a5a2a"); set(4 + i, 13 - i, "#6a421a"); }
      for (const [x, y, f] of [[12, 2, "#ffffff"], [13, 2, "#ffffff"], [11, 3, "#e4f0ff"], [12, 3, "#ffffff"], [13, 3, "#ffffff"], [14, 3, "#e4f0ff"], [12, 4, "#e4f0ff"], [13, 4, "#e4f0ff"], [12, 5, "#ffd23f"], [11, 6, "#ffd23f"], [12, 6, "#ffd23f"], [11, 7, "#ffd23f"]]) set(x, y, f);
    },
    byg(B, d) {
      B.stang(0.04, 0.05, 1.3, "mat", "#8a5a2a", [0, 0, 0], undefined, 10);
      for (const [x, y, r] of [[0, 0.78, 0.2], [-0.17, 0.72, 0.14], [0.17, 0.72, 0.15]]) B.kugle(r, "plast", "#f4f8ff", [x, y, 0]);
      B.kegle(0.06, 0.3, "lys", "#ffd23f", [0.03, 0.5, 0], undefined, 4).rotation.z = Math.PI;
      d.model.rotation.set(0.1, 0.3, 0.3);
    } },
};

export function start(api) {
  const { scene, kamera, sp, verden, cfg, UENDELIG, Lyd, besked, partikel, kerne, renderer } = api;
  if (cfg.undervand || cfg.id === "huler") return null;             // ikke under vandet og ikke under jorden
  const SLAGS = Object.keys(VEJR).filter(v => !(UENDELIG && (v === "regn" || v === "sne")));
  const N = 1400, pos = new Float32Array(N * 3), farve = new Float32Array(N * 3), fase = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 50; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 50; fase[i] = Math.random() * 10; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(farve, 3));
  const prikker = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.1, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  prikker.frustumCulled = false; scene.add(prikker);
  const lynMat = new THREE.LineBasicMaterial({ color: "#f4f8ff", fog: false }), lyn = [];
  const grundTåge = [scene.fog.near, scene.fog.far], SKYGGE = new THREE.Color("#3a4250"), GNIST = new THREE.Color("#fff8c0");
  const slør = document.createElement("div"); slør.id = "vejrSlør"; document.body.appendChild(slør);
  let nu = "klart", næste = 40 + Math.random() * 50, styrke = 0, tågeK = 1, lynT = 5, regnLyd = 0;
  api.givEnGang("v:vejrstav");

  function skift(til) {
    nu = til; const v = VEJR[til], c = new THREE.Color();
    besked(v.navn, 2600);
    if (v.antal) { prikker.material.size = v.str; for (let i = 0; i < N; i++) { c.set(v.farver[i % v.farver.length]); farve.set([c.r, c.g, c.b], i * 3); } geo.attributes.color.needsUpdate = true; styrke = 0; }
    slør.style.opacity = v.mørk || 0;
    næste = 70 + Math.random() * 90; lynT = 3;
  }
  // Et lyn: en zigzag-streg fra himlen ned til jorden, et hvidt glimt og et brag
  function slåNed() {
    const a = Math.random() * Math.PI * 2, r = Math.random() < 0.12 ? Math.random() * 3 : 8 + Math.random() * 34;
    const x = sp.pos.x + Math.cos(a) * r, z = sp.pos.z + Math.sin(a) * r;
    if (!verden.inde(Math.floor(x), 1, Math.floor(z)) || !verden.hentet(Math.floor(x), Math.floor(z))) return;
    const y = verden.topY(Math.floor(x), Math.floor(z)) + 1, punkter = [];
    for (let h = 0; h <= 1; h += 0.07) punkter.push(new THREE.Vector3(x + (Math.random() - 0.5) * 3.5 * h + h * 6, y + h * 60, z + (Math.random() - 0.5) * 3.5 * h));
    const streg = new THREE.Line(new THREE.BufferGeometry().setFromPoints(punkter), lynMat);
    scene.add(streg); lyn.push({ streg, t: 0.22 });
    const afst = Math.hypot(x - sp.pos.x, z - sp.pos.z);
    Lyd.modLyd("lyn", afst * 0.5); api.himmelBlink(new THREE.Color("#ffffff"), afst < 15 ? 2.5 : 1.2); if (afst < 20) api.ryst(0.5 - afst / 50);
    for (let i = 0; i < 24; i++) partikel(x, y, z, i % 2 ? GNIST : SKYGGE, (Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6, 0.8, 0.8, 1.2);
    if (afst < 2.2 && verden.topY(Math.floor(sp.pos.x), Math.floor(sp.pos.z)) < sp.pos.y) api.skadSpiller(5, { x, z });
    for (const v of api.væsner?.fjender || []) if (Math.hypot(v.pos.x - x, v.pos.z - z) < 3) api.væsner.skad(v, 30, { x, z });
  }
  return {
    tryk({ valgt }) {
      if (valgt.v !== "vejrstav") return false;
      skift(SLAGS[(SLAGS.indexOf(nu) + 1) % SLAGS.length]); Lyd.modLyd("tryl"); api.sving(1);
      return true;
    },
    opdater(dt) {
      if ((næste -= dt) <= 0) skift(Math.random() < 0.45 ? "klart" : SLAGS[1 + Math.floor(Math.random() * (SLAGS.length - 1))]);
      if (VEJR[nu].lyn && (lynT -= dt) <= 0) { lynT = 4 + Math.random() * 9; slåNed(); }
    },
    tegn(dt, tid) {
      const v = VEJR[nu], k = kamera.position;
      // tågen glider blødt mod det, vejret siger
      tågeK += (v.tåge - tågeK) * Math.min(1, dt * 0.5);
      scene.fog.near = grundTåge[0] * tågeK; scene.fog.far = Math.max(9, grundTåge[1] * tågeK);
      styrke += ((v.antal ? 1 : 0) - styrke) * Math.min(1, dt * 0.8);
      prikker.material.opacity = styrke * 0.85; prikker.visible = styrke > 0.02;
      if (!UENDELIG && Math.abs((v.regn || 0) - regnLyd) > 0.02) { regnLyd += ((v.regn || 0) - regnLyd) * Math.min(1, dt); Lyd.regn(regnLyd < 0.03 ? 0 : regnLyd); }
      if (prikker.visible) {
        const antal = v.antal || N, vind = v.vind || 0;
        for (let i = 0; i < N; i++) {
          const j = i * 3;
          if (i >= antal) { pos[j + 1] = -999; continue; }
          pos[j] += (vind + Math.sin(tid * 0.9 + fase[i]) * (vind ? 1.2 : 0.1)) * dt; pos[j + 1] -= (v.fart || 1) * (0.8 + (fase[i] % 1) * 0.4) * dt; pos[j + 2] += Math.cos(tid * 0.7 + fase[i] * 1.7) * (vind ? 1 : 0.1) * dt;
          if (pos[j + 1] < k.y - 10 || pos[j + 1] < -900) pos[j + 1] = k.y + 8 + Math.random() * 12;
          if (pos[j] < k.x - 25) pos[j] += 50; else if (pos[j] > k.x + 25) pos[j] -= 50;
          if (pos[j + 2] < k.z - 25) pos[j + 2] += 50; else if (pos[j + 2] > k.z + 25) pos[j + 2] -= 50;
        }
        geo.attributes.position.needsUpdate = true;
      }
      for (let i = lyn.length - 1; i >= 0; i--) if ((lyn[i].t -= dt) <= 0) { scene.remove(lyn[i].streg); lyn[i].streg.geometry.dispose(); lyn.splice(i, 1); } else lyn[i].streg.visible = Math.random() < 0.8;
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `#vejrSlør { position: fixed; inset: 0; pointer-events: none; z-index: 2; opacity: 0; transition: opacity 4s; background: #1a2030; }
  body:not(.i-gang) #vejrSlør { opacity: 0 !important; }`;
document.head.appendChild(stil);
