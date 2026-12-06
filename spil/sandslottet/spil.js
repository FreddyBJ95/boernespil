// ===== Sandslottet — byg tårne og mure af sand, grav en voldgrav, og se hvad bølgen gør =====
// Grav en rende ud til havet, så løber vandet ind i voldgraven. Vand i voldgraven stopper bølgen,
// og en mur tager imod bølgen, så det bagved står sikkert. Alt andet skyller bølgen langsomt væk.
// Efter hver bølge ligger der nye skaller og søstjerner på stranden.
import * as THREE from "../byg-faelles/three.js";
import * as Lyd from "../broekraft/lyd.js";
import { lavMotor } from "../byg-faelles/motor.js";
import { lavUI, lavIkon, gem, hent, svg } from "../byg-faelles/ui.js";
import { lavPynt as lavEffekter } from "../byg-faelles/pynt.js";
import { lavBræt, lavSpøgelse, skyer } from "../byg-faelles/braet.js";
import { kasseGeo, blokMat, mønster, mønsterMat, frø } from "../byg-faelles/klods.js";
import { lavDyr } from "../byg-faelles/dyr.js";
import { lavTårn, lavMur, lavFlag, lavPynt, lavSpand, TÅRNHØJDE } from "./slot.js";

// ---------- Motor, strand og hav ----------
const B = 12, D = 12, SAND = 0.5, GRAV = 0.36;
const motor = lavMotor({ canvas: document.getElementById("scene"), mål: [0.8, 0, 0.3], afstand: 19, drej: 0.72, hæld: 0.82, skyggeStr: 10, maxAfstand: 32 });
const { scene } = motor;
const fx = lavEffekter(motor);
const bræt = lavBræt(B, D);
const { nøgle, inde } = bræt;
skyer(motor, { antal: 6, radius: 26, højde: [6, 10] });
const spøgelse = lavSpøgelse(scene);

// sandfelterne (så de kan graves ned hver for sig)
const sandGeo = kasseGeo(1, SAND, 1);
const sand = new THREE.InstancedMesh(sandGeo, blokMat("sand", "sandside", "sandside"), B * D);
sand.receiveShadow = true;
scene.add(sand);
const bund = new THREE.Mesh(kasseGeo(B, 1.2, D), blokMat("sandside"));
bund.position.set(bræt.x0 + B / 2, -SAND - 0.6, bræt.z0 + D / 2);
scene.add(bund);
// det våde sand ved vandkanten er lidt mørkere
for (let i = 0; i < B; i++) for (let j = 0; j < D; j++) sand.setColorAt(i * D + j, new THREE.Color(i >= B - 2 ? 0xd2bfa0 : 0xffffff));
sand.instanceColor.needsUpdate = true;
// havet hele vejen rundt; bølgerne kommer fra højre (øst)
const havTekstur = mønster("hav").clone(); havTekstur.needsUpdate = true; havTekstur.repeat.set(30, 30);
const hav = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({ map: havTekstur }));
hav.rotation.x = -Math.PI / 2; hav.position.y = -0.42;
scene.add(hav);
const skumMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
const skum = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, D + 0.4), skumMat);
skum.position.set(bræt.x0 + B + 0.15, -0.4, bræt.z0 + D / 2);
scene.add(skum);
const spand = lavSpand();
spand.position.set(bræt.x0 + 0.9, 0, bræt.z0 + D - 0.8);
scene.add(spand);
// solen
const solskive = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: "#ffe066", fog: false }));
solskive.position.set(-20, 16, -28); solskive.lookAt(0, 0, 0);
scene.add(solskive);

// ---------- Felterne ----------
// { tårn, mur (niveauer), gravet, vand, flag (farve), pynt (variant), mesh, flagMesh, pyntMesh, vandMesh }
const felter = new Map();
const hentF = (i, j) => felter.get(nøgle(i, j)) || null;
function f(i, j) { let x = hentF(i, j); if (!x) { x = { i, j, tårn: 0, mur: 0, gravet: false, vand: false, flag: null, pynt: null }; felter.set(nøgle(i, j), x); } return x; }
const m4 = new THREE.Matrix4();
function stilSand(i, j) {
  const x = hentF(i, j), ned = x?.gravet ? GRAV : 0;
  const p = bræt.midt(i, j, -SAND / 2 - ned);
  sand.setMatrixAt(i * D + j, m4.makeTranslation(p.x, p.y, p.z));
  sand.instanceMatrix.needsUpdate = true;
}
for (let i = 0; i < B; i++) for (let j = 0; j < D; j++) stilSand(i, j);

const vandGeo = new THREE.BoxGeometry(1, 0.2, 1);
const vandMat = new THREE.MeshLambertMaterial({ map: mønster("vand"), transparent: true, opacity: 0.9 });
function tegnFelt(x) {
  for (const k of ["mesh", "flagMesh", "pyntMesh", "vandMesh"]) if (x[k]) { scene.remove(x[k]); x[k] = null; }
  const midt = bræt.midt(x.i, x.j);
  let top = 0;
  if (x.tårn) { x.mesh = lavTårn(x.tårn); top = x.mesh.userData.top; }
  else if (x.mur) { x.mesh = lavMur(x.mur); top = x.mesh.userData.top - 0.24; x.mesh.rotation.y = murRetning(x); }
  if (x.mesh) { x.mesh.position.copy(midt); scene.add(x.mesh); }
  if (x.flag) { x.flagMesh = lavFlag(x.flag); x.flagMesh.position.copy(midt).y = top; scene.add(x.flagMesh); }
  if (x.pynt !== null && !x.gravet) { x.pyntMesh = lavPynt(x.pynt); x.pyntMesh.position.copy(midt).y = 0.01; scene.add(x.pyntMesh); }
  if (x.vand) { x.vandMesh = new THREE.Mesh(vandGeo, vandMat); x.vandMesh.position.copy(midt).y = -GRAV + 0.08; scene.add(x.vandMesh); }
}
// en mur vender på langs af sine nabomure
function murRetning(x) {
  const øv = (hentF(x.i + 1, x.j)?.mur || hentF(x.i - 1, x.j)?.mur) ? 1 : 0, ns = (hentF(x.i, x.j + 1)?.mur || hentF(x.i, x.j - 1)?.mur) ? 1 : 0;
  return ns && !øv ? Math.PI / 2 : 0;
}
function tegnOmkring(i, j) {
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = hentF(i + a, j + b); if (x && (a === 0 && b === 0 || x.mur)) tegnFelt(x); }
}

// ---------- Vandet løber ind i renderne, der er forbundet med havet ----------
function fyldVand(animer = true) {
  const nået = new Map(), kø = [];
  for (let j = 0; j < D; j++) { const x = hentF(B - 1, j); if (x?.gravet) { nået.set(x, 0); kø.push(x); } }
  while (kø.length) {
    const x = kø.shift();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = hentF(x.i + a, x.j + b);
      if (n?.gravet && !nået.has(n)) { nået.set(n, nået.get(x) + 1); kø.push(n); }
    }
  }
  for (const x of felter.values()) {
    const skal = nået.has(x);
    if (skal === x.vand) continue;
    if (skal && animer) setTimeout(() => { if (x.gravet && !x.vand) { x.vand = true; tegnFelt(x); Lyd.blub(); fx.sprøjt(bræt.midt(x.i, x.j, -0.2), { antal: 4 }); } }, nået.get(x) * 140);
    else { x.vand = skal; tegnFelt(x); }
  }
}

// ---------- Byg og fjern ----------
const FLAGFARVER = ["#e2453c", "#3b82d6", "#ffd23f", "#2fb85a", "#ff6fa0", "#9b5de5"];
let flagNr = 0, pyntNr = 0;
function byg(i, j, værktøj) {
  if (!inde(i, j)) return false;
  const x = f(i, j);
  if (værktøj === "tårn") {
    if (x.gravet || x.mur || x.tårn >= 3) return false;
    x.tårn++; x.pynt = null;
    tegnFelt(x); fx.hopInd(x.mesh, { fra: 0.4 }); Lyd.sæt("sand");
    fx.støv(bræt.midt(i, j, x.tårn * TÅRNHØJDE), { antal: 6, farve: "#f1d38b" });
  } else if (værktøj === "mur") {
    if (x.gravet || x.tårn || x.mur >= 2) return false;
    x.mur++; x.pynt = null;
    tegnOmkring(i, j); fx.hopInd(x.mesh, { fra: 0.4 }); Lyd.sæt("sand");
  } else if (værktøj === "grav") {
    if (x.gravet || x.tårn || x.mur) return false;
    x.gravet = true; x.pynt = null; x.flag = null;
    stilSand(i, j); tegnFelt(x); Lyd.hak("sand");
    fx.støv(bræt.midt(i, j, 0.1), { antal: 8, farve: "#f1d38b", kraft: 2 });
    fyldVand();
  } else if (værktøj === "flag") {
    if (x.gravet) return false;
    x.flag = FLAGFARVER[flagNr++ % FLAGFARVER.length];
    tegnFelt(x); fx.hopInd(x.flagMesh); Lyd.vælg();
  } else if (værktøj === "pynt") {
    if (x.gravet || x.tårn || x.mur) return false;
    x.pynt = pyntNr++;
    tegnFelt(x); fx.hopInd(x.pyntMesh); Lyd.klik();
  } else if (værktøj === "fjern") return fjern(i, j);
  gemSnart();
  return true;
}
function fjern(i, j) {
  const x = hentF(i, j);
  if (!x) return false;
  if (x.flag) x.flag = null;
  else if (x.pynt !== null) x.pynt = null;
  else if (x.tårn) x.tårn--;
  else if (x.mur) x.mur--;
  else if (x.gravet) { x.gravet = false; x.vand = false; stilSand(i, j); fyldVand(false); }
  else return false;
  tegnOmkring(i, j);
  Lyd.knus("sand");
  fx.støv(bræt.midt(i, j, 0.3), { antal: 8, farve: "#f1d38b" });
  gemSnart();
  return true;
}
function kanBygge(i, j, værktøj) {
  if (!inde(i, j)) return false;
  const x = hentF(i, j) || { tårn: 0, mur: 0, gravet: false };
  if (værktøj === "tårn") return !x.gravet && !x.mur && x.tårn < 3;
  if (værktøj === "mur") return !x.gravet && !x.tårn && x.mur < 2;
  if (værktøj === "grav") return !x.gravet && !x.tårn && !x.mur;
  if (værktøj === "pynt") return !x.gravet && !x.tårn && !x.mur;
  if (værktøj === "flag") return !x.gravet;
  return !!(x.tårn || x.mur || x.gravet || x.flag || x.pynt !== null);
}

// ---------- Bølgen ----------
// Hver række får sit eget stykke bølge, der løber ind over stranden fra højre og stopper,
// når det rammer en voldgrav med vand, en mur eller bare løber tør.
const bølger = [];
const bølgeMat = new THREE.MeshLambertMaterial({ map: mønster("hav"), transparent: true, opacity: 0.9 });
const toppMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
let bølgeIgang = false;
function sendBølge(kæmpe = false) {
  Lyd.klar();
  if (bølgeIgang) return;
  bølgeIgang = true;
  bølgeTid = 0;
  bølgeLyd();
  const række = 4 + Math.random() * 3 + (kæmpe ? 3 : 0);
  if (kæmpe) ui.sig("Kæmpebølge!");
  for (let j = 0; j < D; j++) {
    const g = new THREE.Group();
    const krop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.02), bølgeMat);
    krop.position.y = 0.05;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 1.04), toppMat);
    top.position.set(-0.25, 0.32, 0);
    g.add(krop, top);
    g.position.set(bræt.x0 + B + 1.5, 0, bræt.z0 + j + 0.5);
    scene.add(g);
    bølger.push({ g, j, x: B + 1.5, stop: B - række - (Math.random() * 0.8), fase: "ind", tid: 0, ramt: new Set() });
  }
}
function opdaterBølger(dt) {
  for (let n = bølger.length - 1; n >= 0; n--) {
    const b = bølger[n];
    b.tid += dt;
    if (b.fase === "ind") {
      b.x -= dt * 3.4;
      const front = b.x - 0.45, i = Math.floor(front);
      // hvad rammer bølgen i den her række?
      if (i < B && i >= 0 && !b.ramt.has(i) && front < i + 0.5) {
        b.ramt.add(i);
        const x = hentF(i, b.j);
        vådgør(i, b.j);
        if (x?.vand) { b.fase = "ud"; b.stop = b.x; fx.sprøjt(bræt.midt(i, b.j, 0.1), { antal: 10 }); }     // voldgraven tager imod
        else if (x?.mur) { skyl(x, "mur"); b.fase = "ud"; fx.sprøjt(bræt.midt(i, b.j, 0.6), { antal: 14, kraft: 3 }); }
        else if (x) skyl(x);
      }
      if (b.x <= b.stop) b.fase = "ud";
      b.g.scale.y = 1;
    } else {
      b.x += dt * 2.2;
      b.g.scale.y = Math.max(0.05, b.g.scale.y - dt * 1.4);
      if (b.x > B + 2) { scene.remove(b.g); bølger.splice(n, 1); }
    }
    b.g.position.x = bræt.x0 + b.x;
  }
  if (bølgeIgang && !bølger.length) { bølgeIgang = false; efterBølge(); }
}
// Bølgen tager et lag af det, den rammer
function skyl(x, kun = null) {
  let ramt = false;
  if (x.flag && !x.tårn && !x.mur) { x.flag = null; ramt = true; }
  if (x.pynt !== null) { x.pynt = null; ramt = true; }
  if (x.tårn && kun !== "mur") { x.tårn--; ramt = true; if (!x.tårn) x.flag = null; }
  if (x.mur) { x.mur--; ramt = true; if (!x.mur) x.flag = null; }
  if (x.gravet && !x.vand) { x.gravet = false; stilSand(x.i, x.j); ramt = true; }     // tørre huller bliver fyldt med sand
  if (!ramt) return;
  tegnOmkring(x.i, x.j);
  Lyd.knus("sand");
  fx.støv(bræt.midt(x.i, x.j, 0.4), { antal: 8, farve: "#e3bd6c", kraft: 1.8 });
}
// Mørkt, vådt sand, hvor bølgen har været (tørrer langsomt)
const våde = [];
const vådMat = () => new THREE.MeshBasicMaterial({ color: 0x8a6a3a, transparent: true, opacity: 0.2, depthWrite: false });
function vådgør(i, j) {
  const x = hentF(i, j);
  if (x?.gravet) return;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), vådMat());
  m.rotation.x = -Math.PI / 2; m.position.copy(bræt.midt(i, j, 0.006));
  scene.add(m);
  våde.push({ m, tid: 8 });
}
// Efter bølgen: nye skaller og søstjerner på det våde sand
function efterBølge() {
  fyldVand(false);
  const frie = [];
  for (let i = Math.floor(B / 2); i < B; i++) for (let j = 0; j < D; j++) { const x = hentF(i, j); if (!x || (!x.tårn && !x.mur && !x.gravet && x.pynt === null)) frie.push([i, j]); }
  for (let n = 0; n < 2 + Math.floor(Math.random() * 2) && frie.length; n++) {
    const [i, j] = frie.splice(Math.floor(Math.random() * frie.length), 1)[0];
    const x = f(i, j); x.pynt = pyntNr++; tegnFelt(x); fx.hopInd(x.pyntMesh); fx.stjerne(bræt.midt(i, j, 0.5));
  }
  gemSnart();
}
// Lyden af en bølge: et sus, der vokser og trækker sig tilbage
function bølgeLyd() {
  const ac = window.Effekter?.audio?.();
  if (!ac) return;
  const t = ac.currentTime, l = 2.4;
  const buf = ac.createBuffer(1, ac.sampleRate * l, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; fl.type = "lowpass";
  fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(1800, t + 0.9); fl.frequency.exponentialRampToValueAtTime(250, t + l);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + l);
  s.connect(fl); fl.connect(g); g.connect(ac.destination);
  s.start(t); s.stop(t + l);
}

// ---------- Krabben, der går sidelæns rundt på stranden ----------
const krabbe = lavDyr("krabbe", 0.55);
scene.add(krabbe.krop);
let krabbeMål = null, krabbePause = 1;
krabbe.krop.position.set(bræt.x0 + 9.5, 0, bræt.z0 + 2.5);
function opdaterKrabbe(dt) {
  if (!krabbeMål) {
    krabbePause -= dt;
    if (krabbePause <= 0) {
      const i = 1 + Math.floor(Math.random() * (B - 2)), j = 1 + Math.floor(Math.random() * (D - 2)), x = hentF(i, j);
      if (!x || (!x.tårn && !x.mur && !x.gravet)) krabbeMål = bræt.midt(i, j);
      krabbePause = 1.5 + Math.random() * 2;
    }
    krabbe.animer(dt, 0);
    return;
  }
  const p = krabbe.krop.position, d = krabbeMål.clone().sub(p).setY(0), l = d.length();
  if (l < 0.05) { krabbeMål = null; return; }
  const v = Math.min(l, dt * 1.3);
  const ny = p.clone().addScaledVector(d, v / l);
  const fe = bræt.felt(ny), x = fe && hentF(fe.i, fe.j);
  if (x && (x.tårn || x.mur || x.gravet)) { krabbeMål = null; return; }
  p.copy(ny);
  krabbe.krop.rotation.y = Math.atan2(d.z, -d.x);              // krabber går sidelæns
  krabbe.animer(dt, 1.2);
}

// ---------- Fingeren ----------
let værktøj = "tårn", tegner = null, trykPåKrabbe = false;
const klikbare = () => [sand, ...[...felter.values()].flatMap(x => [x.mesh, x.vandMesh]).filter(Boolean)];
function feltUnder(x, y) {
  const r = motor.ramTing(x, y, klikbare());
  if (!r) return bræt.felt(motor.ramPlan(x, y, 0));
  const n = r.face ? r.face.normal.clone().transformDirection(r.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
  if (r.object === sand) n.set(0, 1, 0);
  return bræt.felt(r.point.clone().addScaledVector(n, -0.05));
}
function visSpøgelse(fe) {
  if (!fe) { spøgelse.skjul(); return; }
  const x = hentF(fe.i, fe.j), ok = kanBygge(fe.i, fe.j, værktøj);
  const bund = x?.tårn ? x.tårn * TÅRNHØJDE : x?.mur ? x.mur * 0.75 : 0;
  const h = { tårn: TÅRNHØJDE, mur: 0.75, flag: 0.9 }[værktøj] || 0.1;
  spøgelse.vis(bræt.midt(fe.i, fe.j, værktøj === "grav" ? -GRAV : bund), 1, værktøj === "grav" ? GRAV + 0.05 : h, 1, ok);
}
motor.på("ned", p => {
  Lyd.klar();
  trykPåKrabbe = !!motor.ramTing(p.x, p.y, [krabbe.krop]);
  if (trykPåKrabbe) return;
  const fe = feltUnder(p.x, p.y);
  visSpøgelse(fe);
  if (!fe) return;
  tegner = { sidste: fe };
  byg(fe.i, fe.j, værktøj);
});
motor.på("flyt", p => {
  if (trykPåKrabbe) return;
  const fe = feltUnder(p.x, p.y);
  visSpøgelse(fe);
  if (!tegner || !fe) return;
  let { i, j } = tegner.sidste;
  for (let sikker = 0; (i !== fe.i || j !== fe.j) && sikker < 30; sikker++) {
    if (Math.abs(fe.i - i) >= Math.abs(fe.j - j)) i += Math.sign(fe.i - i); else j += Math.sign(fe.j - j);
    if (værktøj === "tårn" && hentF(i, j)?.tårn) continue;     // træk bygger kun nye tårne, ikke højere
    if (værktøj === "mur" && hentF(i, j)?.mur) continue;
    byg(i, j, værktøj);
  }
  tegner.sidste = fe;
});
motor.på("svæv", p => visSpøgelse(feltUnder(p.x, p.y)));
motor.på("afbryd", () => { tegner = null; trykPåKrabbe = false; spøgelse.skjul(); });
motor.på("op", p => {
  if (trykPåKrabbe && p.tryk) { krabbe.hop(); krabbe.sig(); fx.hjerte(krabbe.krop.position.clone().add(new THREE.Vector3(0, 0.6, 0))); }
  trykPåKrabbe = false; tegner = null;
  if (!matchMedia("(hover: hover)").matches) spøgelse.skjul();
});

// ---------- Gem og hent ----------
let gemTimer = 0;
function gemSnart() {
  clearTimeout(gemTimer);
  gemTimer = setTimeout(() => gem("sandslottet", [...felter.values()].filter(x => x.tårn || x.mur || x.gravet || x.flag || x.pynt !== null)
    .map(x => [x.i, x.j, x.tårn, x.mur, x.gravet ? 1 : 0, x.flag || 0, x.pynt === null ? -1 : x.pynt])), 400);
}
function startSlot() {
  const liste = [];
  const sæt = (i, j, t = 0, m = 0, g = 0, fl = 0, p = -1) => liste.push([i, j, t, m, g, fl, p]);
  for (let i = 4; i <= 6; i++) { sæt(i, 3, 0, 1); sæt(i, 7, 0, 1); }
  for (let j = 4; j <= 6; j++) { sæt(3, j, 0, 1); sæt(7, j, 0, 1); }
  sæt(3, 3, 2, 0, 0, "#3b82d6"); sæt(7, 3, 2); sæt(3, 7, 2); sæt(7, 7, 2, 0, 0, "#ffd23f"); sæt(5, 5, 3, 0, 0, "#e2453c");
  for (let i = 2; i <= 8; i++) { sæt(i, 2, 0, 0, 1); sæt(i, 8, 0, 0, 1); }
  for (let j = 3; j <= 7; j++) { sæt(2, j, 0, 0, 1); sæt(8, j, 0, 0, 1); }
  for (let i = 9; i <= 11; i++) sæt(i, 5, 0, 0, 1);
  sæt(1, 10, 0, 0, 0, 0, 0); sæt(10, 1, 0, 0, 0, 0, 1); sæt(5, 10, 0, 0, 0, 0, 2); sæt(10, 10, 0, 0, 0, 0, 5);
  return liste;
}
function hentSlot() {
  for (const [i, j, t, m, g, fl, p] of hent("sandslottet") || startSlot()) {
    if (!inde(i, j)) continue;
    const x = f(i, j);
    Object.assign(x, { tårn: Math.min(3, t), mur: Math.min(2, m), gravet: !!g, flag: fl || null, pynt: p >= 0 ? p : null });
    pyntNr = Math.max(pyntNr, (p || 0) + 1);
    stilSand(i, j);
  }
  for (const x of felter.values()) tegnFelt(x);
  fyldVand(false);
}

// ---------- Knapperne ----------
const ui = lavUI({ titel: "Sandslottet", farve: "#1f6fd1", tint: "#e4f0fd", motor });
const måler = ui.chip("");
måler.el.classList.add("bølgemåler");
måler.el.innerHTML = `${svg("bølge", 24, "#1f6fd1")}<span>Bølgen kommer …</span><i><b></b></i>`;
const målerFyld = måler.el.querySelector("b");
function mini(id) {
  if (id === "tårn") return lavTårn(2);
  if (id === "mur") { const g = new THREE.Group(); for (const x of [-1, 0, 1]) { const m = lavMur(1); m.position.x = x; g.add(m); } return g; }
  if (id === "grav") { const g = new THREE.Group(); const s = new THREE.Mesh(kasseGeo(1.4, 0.3, 1.4), blokMat("sand", "sandside")); s.position.y = -0.15; g.add(s);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), new THREE.MeshLambertMaterial({ color: "#3fa3e6" })); v.position.y = 0.01; g.add(v); return g; }
  if (id === "flag") return lavFlag("#e2453c");
  if (id === "pynt") { const g = new THREE.Group(); const a = lavPynt(0), b = lavPynt(1); b.position.set(0.35, 0, 0.3); g.add(a, b); return g; }
  return null;
}
const VÆRKTØJER = [["tårn", "Tårn"], ["mur", "Mur"], ["grav", "Grav"], ["flag", "Flag"], ["pynt", "Pynt"], ["fjern", "Fjern"]];
ui.værktøjer(VÆRKTØJER.map(([id, navn]) => {
  const m = mini(id);
  return { id, navn, ikon: m ? lavIkon(motor.renderer, m) : null, svg: m ? null : "viske" };
}), "tårn", (id, trykket) => { værktøj = id; if (trykket) Lyd.vælg(); });
ui.storKnap({ tekst: "Bølge!", ikon: "bølge", baggrund: "#1f6fd1", skygge: "#174f96" }, () => sendBølge(Math.random() < 0.2));

// ---------- Hvert billede ----------
let bølgeTid = 0;
const VENT = 55;                                            // så mange sekunder går der, før bølgen kommer af sig selv
motor.påBillede((dt, tid) => {
  havTekstur.offset.x -= dt * 0.04;
  mønster("vand").offset.y += dt * 0.05;
  skum.position.x = bræt.x0 + B + 0.15 + Math.sin(tid * 1.2) * 0.12;
  skumMat.opacity = 0.55 + Math.sin(tid * 1.2) * 0.25;
  opdaterBølger(dt);
  opdaterKrabbe(dt);
  for (let n = våde.length - 1; n >= 0; n--) {
    const v = våde[n]; v.tid -= dt;
    v.m.material.opacity = Math.max(0, Math.min(0.2, v.tid * 0.05));
    if (v.tid <= 0) { scene.remove(v.m); v.m.material.dispose(); våde.splice(n, 1); }
  }
  // flagene vifter i vinden
  for (const x of felter.values()) if (x.flagMesh) x.flagMesh.userData.flag.rotation.y = Math.sin(tid * 3 + x.i) * 0.3;
  if (!bølgeIgang) {
    bølgeTid += dt;
    if (bølgeTid >= VENT) sendBølge(Math.random() < 0.25);
  }
  målerFyld.style.width = Math.min(100, (bølgeIgang ? 100 : bølgeTid / VENT * 100)) + "%";
});

hentSlot();
motor.start();
document.getElementById("henter").classList.add("væk");
window.sandslottetKlar = true;
