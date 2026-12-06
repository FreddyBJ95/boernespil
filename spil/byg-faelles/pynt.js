// ===== Små effekter til byggespillene: røg, støv, hjerter og at ting hopper ind =====
import * as THREE from "./three.js";

// ---------- Bløde runde billeder til røg, støv, vandsprøjt og hjerter ----------
function tegn(str, fn) {
  const c = document.createElement("canvas"); c.width = c.height = str;
  fn(c.getContext("2d"), str);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const PRIK = tegn(64, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.55, "rgba(255,255,255,.85)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});
const HJERTE = tegn(64, (g) => {
  g.fillStyle = "#ff4f86"; g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineJoin = "round";
  g.beginPath();
  g.moveTo(32, 54); g.bezierCurveTo(8, 38, 4, 24, 12, 15); g.bezierCurveTo(20, 6, 30, 10, 32, 19);
  g.bezierCurveTo(34, 10, 44, 6, 52, 15); g.bezierCurveTo(60, 24, 56, 38, 32, 54); g.closePath();
  g.stroke(); g.fill();
});
const STJERNE = tegn(64, (g) => {
  g.fillStyle = "#ffd23f"; g.strokeStyle = "#fff"; g.lineWidth = 4; g.lineJoin = "round";
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  g.closePath(); g.stroke(); g.fill();
});
const BILLEDER = { prik: PRIK, hjerte: HJERTE, stjerne: STJERNE };

// ---------- Effekterne lever et kort øjeblik og forsvinder så ----------
export function lavPynt(motor) {
  const { scene } = motor;
  const levende = [];
  const animationer = [];

  // en enkelt prik/hjerte/stjerne, der flyver og falmer
  function sprite(billede, farve, pos, { str = 0.6, vokse = 1.6, fart = [0, 1, 0], liv = 1.2, tyngde = 0, uigennemsigtig = 0.9 } = {}) {
    const mat = new THREE.SpriteMaterial({ map: BILLEDER[billede], color: farve, transparent: true, depthWrite: false, opacity: uigennemsigtig });
    const s = new THREE.Sprite(mat);
    s.position.copy(pos); s.scale.setScalar(str);
    scene.add(s);
    levende.push({ s, fart: new THREE.Vector3(...fart), liv, max: liv, str, vokse, tyngde, op: uigennemsigtig });
    return s;
  }

  // røg fra et tog eller en raket: flere bløde prikker, der stiger op
  function røg(pos, { antal = 1, farve = "#ffffff", str = 0.5, fart = 1, spredning = 0.15, liv = 1.6 } = {}) {
    for (let i = 0; i < antal; i++) {
      sprite("prik", farve, pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * spredning, 0, (Math.random() - 0.5) * spredning)),
        { str: str * (0.8 + Math.random() * 0.4), vokse: 2.4, fart: [(Math.random() - 0.5) * 0.3, fart * (0.7 + Math.random() * 0.5), (Math.random() - 0.5) * 0.3], liv });
    }
  }
  // støv eller sand der springer ud til siderne, når noget sættes eller vælter
  function støv(pos, { antal = 8, farve = "#f3e6c8", str = 0.35, kraft = 1.6, liv = 0.8 } = {}) {
    for (let i = 0; i < antal; i++) {
      const a = Math.random() * Math.PI * 2, k = kraft * (0.5 + Math.random() * 0.6);
      sprite("prik", farve, pos.clone(), { str, vokse: 1.8, fart: [Math.cos(a) * k, 0.6 + Math.random() * 1.2, Math.sin(a) * k], liv, tyngde: 3, uigennemsigtig: 0.85 });
    }
  }
  // vandsprøjt: blå dråber, der falder ned igen
  function sprøjt(pos, { antal = 12, farve = "#bfe6ff", kraft = 2.2 } = {}) {
    for (let i = 0; i < antal; i++) {
      const a = Math.random() * Math.PI * 2, k = kraft * (0.4 + Math.random() * 0.7);
      sprite("prik", farve, pos.clone(), { str: 0.22 + Math.random() * 0.15, vokse: 1.2, fart: [Math.cos(a) * k * 0.5, 2 + Math.random() * 2.5, Math.sin(a) * k * 0.5], liv: 0.9, tyngde: 9 });
    }
  }
  const hjerte = (pos, str = 0.55) => sprite("hjerte", "#ffffff", pos, { str, vokse: 1.3, fart: [0, 1.1, 0], liv: 1.4, uigennemsigtig: 1 });
  const stjerne = (pos, str = 0.5) => sprite("stjerne", "#ffffff", pos, { str, vokse: 1.4, fart: [(Math.random() - 0.5), 1.4, (Math.random() - 0.5)], liv: 1, uigennemsigtig: 1 });

  // En ting hopper ind: den vokser fra ingenting og svinger lidt, før den står stille
  function hopInd(obj, { forsinkelse = 0, fra = 0.01 } = {}) {
    const mål = obj.scale.clone();
    obj.scale.setScalar(fra);
    animationer.push({ obj, mål, t: -forsinkelse, type: "ind" });
  }
  // og hopper ud igen (og fjernes)
  function hopUd(obj, færdig) {
    animationer.push({ obj, mål: obj.scale.clone(), t: 0, type: "ud", færdig });
  }
  // et lille hop op og ned, fx når et dyr bliver trykket på
  function hop(obj, højde = 0.4) {
    if (animationer.some(a => a.obj === obj && a.type === "hop")) return;
    animationer.push({ obj, t: 0, type: "hop", højde, y0: obj.position.y });
  }

  motor.påBillede(dt => {
    for (let i = levende.length - 1; i >= 0; i--) {
      const p = levende[i];
      p.liv -= dt;
      if (p.liv <= 0) { scene.remove(p.s); p.s.material.dispose(); levende.splice(i, 1); continue; }
      const k = 1 - p.liv / p.max;
      p.fart.y -= p.tyngde * dt;
      p.s.position.addScaledVector(p.fart, dt);
      p.s.scale.setScalar(p.str * (1 + (p.vokse - 1) * k));
      p.s.material.opacity = p.op * Math.min(1, (1 - k) * 2.2);
    }
    for (let i = animationer.length - 1; i >= 0; i--) {
      const a = animationer[i];
      a.t += dt;
      if (a.t < 0) continue;
      if (a.type === "ind") {
        const t = Math.min(1, a.t / 0.45);
        const k = t >= 1 ? 1 : 1 + Math.sin(t * Math.PI * 1.5) * (1 - t) * 0.35 - (1 - t) * (1 - t) * (1 - t);   // fjedrer på plads
        a.obj.scale.copy(a.mål).multiplyScalar(Math.max(0.01, k));
        if (t >= 1) animationer.splice(i, 1);
      } else if (a.type === "ud") {
        const t = Math.min(1, a.t / 0.25);
        a.obj.scale.copy(a.mål).multiplyScalar(Math.max(0.01, 1 - t * t));
        if (t >= 1) { a.obj.parent?.remove(a.obj); a.færdig?.(); animationer.splice(i, 1); }
      } else if (a.type === "hop") {
        const t = Math.min(1, a.t / 0.45);
        a.obj.position.y = a.y0 + Math.sin(t * Math.PI) * a.højde;
        if (t >= 1) { a.obj.position.y = a.y0; animationer.splice(i, 1); }
      }
    }
  });

  return { sprite, røg, støv, sprøjt, hjerte, stjerne, hopInd, hopUd, hop };
}
