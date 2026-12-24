// ===== Mod: Meteorregn =====
// En gang imellem falder der brændende meteorer ned fra himlen. De slår et krater — og i bunden ligger der noget
// godt: guld, diamanter eller magma. Meteorstaven kalder en meteor ned, der hvor man trykker.
// Meteorerne lander aldrig lige oven i en selv, men monstre tæt på nedslaget bliver ramt.
import * as THREE from "../three.js";

const GAVER = ["Magma", "Magma", "Jernmalm", "Guldmalm", "Guldmalm", "Diamantmalm", "Obsidian"];
export const værktøj = {
  meteorstav: { navn: "Meteorstav", hold: 1.2,
    tegn(set) {
      for (let i = 0; i < 9; i++) { set(3 + i, 13 - i, "#3a3e48"); set(4 + i, 13 - i, "#16121c"); }
      for (const [x, y, f] of [[12, 2, "#5a4a42"], [13, 2, "#5a4a42"], [12, 3, "#3a2e2a"], [13, 3, "#5a4a42"], [11, 4, "#ff8c1a"], [10, 5, "#ffd23f"], [14, 1, "#ff4d2e"], [11, 2, "#ff8c1a"]]) set(x, y, f);
    },
    byg(B, d) {
      B.stang(0.04, 0.05, 1.3, "mat", "#3a3e48", [0, 0, 0], undefined, 10);
      B.kugle(0.17, "mat", "#5a4a42", [0, 0.75, 0]); B.glorie(0.5, "#ff8c1a", [0, 0.75, 0]);
      d.model.rotation.set(0.1, 0.3, 0.3);
    } },
};

export function start(api) {
  const { scene, sp, verden, cfg, ID, Lyd, besked, partikel } = api;
  if (cfg.undervand || cfg.id === "huler") return null;
  const geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial({ color: "#5a3a2a" }), glød = new THREE.MeshBasicMaterial({ color: "#ff8c1a", transparent: true, opacity: 0.6 });
  const ILD = ["#fff3a0", "#ffd23f", "#ff8c1a", "#ff4d2e"].map(f => new THREE.Color(f)), meteorer = [];
  let næste = 50 + Math.random() * 60, regn = 0, regnT = 0;
  api.givEnGang("v:meteorstav");
  function send(x, z) {
    if (!verden.inde(Math.floor(x), 1, Math.floor(z)) || !verden.hentet(Math.floor(x), Math.floor(z))) return;
    const y = verden.topY(Math.floor(x), Math.floor(z)) + 1, m = new THREE.Mesh(geo, mat), g = new THREE.Mesh(geo, glød);
    const str = 0.7 + Math.random() * 0.6; m.scale.setScalar(str); g.scale.setScalar(1.5); m.add(g);
    m.position.set(x + 18, y + 48, z + 6); scene.add(m);
    meteorer.push({ m, mål: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(-18, -48, -6).normalize().multiplyScalar(34), str });
    Lyd.modLyd("sus", Math.hypot(x - sp.pos.x, z - sp.pos.z) * 0.4);
  }
  function nedslag(o) {
    const p = o.m.position, x = Math.floor(p.x), z = Math.floor(p.z);
    scene.remove(o.m);
    api.eksploder(p.x, p.y, p.z, 1.8 + o.str);
    let y = Math.floor(p.y); while (y > 1 && !verden.erFast(x, y, z)) y--;                 // bunden af krateret
    if (verden.inde(x, y + 1, z) && y > 0) api.sæt(x, y + 1, z, ID[GAVER[Math.floor(Math.random() * GAVER.length)]]);
  }
  return {
    tryk({ hit, valgt }) {
      if (valgt.v !== "meteorstav") return false;
      api.sving(1);
      if (!hit) { besked("☄️ Tryk på jorden, der hvor meteoren skal lande", 2000); return true; }
      if (Math.hypot(hit.x - sp.pos.x, hit.z - sp.pos.z) < 6) { besked("☄️ Ikke så tæt på dig selv!", 1800); return true; }
      send(hit.x + 0.5, hit.z + 0.5);
      return true;
    },
    opdater(dt) {
      if (api.kraft.række < 30 && api.valgtTing().v === "meteorstav") api.kraft.række += 30;
      if ((næste -= dt) <= 0) { næste = 80 + Math.random() * 90; regn = 3 + Math.floor(Math.random() * 4); regnT = 3; besked("☄️ METEORREGN! Kig op — og find det, de efterlader i kraterne", 4500); Lyd.modLyd("lyn", 10); }
      if (regn > 0 && (regnT -= dt) <= 0) {
        regnT = 0.9 + Math.random() * 1.2; regn--;
        const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 22; send(sp.pos.x + Math.cos(a) * r, sp.pos.z + Math.sin(a) * r);
      }
      for (let i = meteorer.length - 1; i >= 0; i--) {
        const o = meteorer[i], p = o.m.position;
        p.addScaledVector(o.vel, dt); o.m.rotation.x += dt * 4; o.m.rotation.z += dt * 3;
        for (let k = 0; k < 3; k++) partikel(p.x + (Math.random() - 0.5) * 0.6, p.y + (Math.random() - 0.5) * 0.6, p.z + (Math.random() - 0.5) * 0.6, ILD[Math.floor(Math.random() * 4)], 1, 2, 0.3, 0.7, -0.05, 1.6);
        if (p.y <= o.mål.y || verden.erFast(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) { nedslag(o); meteorer.splice(i, 1); }
      }
    },
  };
}
