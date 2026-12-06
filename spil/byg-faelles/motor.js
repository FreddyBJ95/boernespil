// ===== Fælles 3D-motor til byggespillene =====
// Togland, Sandslottet, Raketværkstedet, Bondegården og Vakletårnet bruger alle denne motor.
// Den laver billedet, lyset og kameraet og holder styr på fingrene:
//  · én finger (eller venstre museknap) = spillets eget værktøj: tryk eller træk
//  · to fingre = drej og zoom kameraet · højre museknap og hjulet gør det samme på en computer
import * as THREE from "./three.js";

export function lavMotor({ canvas, mål = [0, 0, 0], afstand = 22, drej = Math.PI / 4, hæld = 0.75,
  minAfstand = 8, maxAfstand = 46, minHæld = 0.25, maxHæld = 1.35, minDrej = -Infinity, maxDrej = Infinity, skyggeStr = 12, fov = 38 } = {}) {

  // ---------- Billedet: gennemsigtigt, så himlen kan være en blød CSS-farveovergang bagved ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvas.addEventListener("webglcontextlost", e => e.preventDefault());

  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(fov, 1, 0.1, 400);

  // ---------- Lyset: blød himmel fra oven og en sol med skygger ----------
  const himmellys = new THREE.HemisphereLight(0xffffff, 0x8a7a68, 1.25);
  const sol = new THREE.DirectionalLight(0xfff4e0, 1.9);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.02;
  sætSkygge(skyggeStr);
  scene.add(himmellys, sol, sol.target);

  function sætSkygge(str) {
    const c = sol.shadow.camera;
    c.left = c.bottom = -str; c.right = c.top = str; c.near = 1; c.far = str * 6;
    c.updateProjectionMatrix();
  }
  function placerSol() {                                    // solen står altid samme sted i forhold til det, man kigger på
    sol.target.position.copy(styr.mål);
    sol.position.copy(styr.mål).add(new THREE.Vector3(skyggeStr * 0.9, skyggeStr * 2.2, skyggeStr * 0.6));
  }

  // ---------- Kameraet kredser om et punkt. Det glider blødt hen til, hvor det skal være ----------
  const styr = {
    mål: new THREE.Vector3(...mål), drej, hæld, afstand,
    nu: { mål: new THREE.Vector3(...mål), drej, hæld, afstand },
    minAfstand, maxAfstand, minHæld, maxHæld, minDrej, maxDrej, låst: false,
  };
  function opdaterKamera(dt) {
    const k = 1 - Math.exp(-dt * 7);
    const n = styr.nu;
    n.drej += (styr.drej - n.drej) * k;
    n.hæld += (styr.hæld - n.hæld) * k;
    n.afstand += (styr.afstand - n.afstand) * k;
    n.mål.lerp(styr.mål, k);
    const vandret = Math.cos(n.hæld) * n.afstand;
    kamera.position.set(n.mål.x + Math.sin(n.drej) * vandret, n.mål.y + Math.sin(n.hæld) * n.afstand, n.mål.z + Math.cos(n.drej) * vandret);
    kamera.lookAt(n.mål);
  }
  const begræns = () => {
    styr.drej = Math.min(styr.maxDrej, Math.max(styr.minDrej, styr.drej));
    styr.hæld = Math.min(styr.maxHæld, Math.max(styr.minHæld, styr.hæld));
    styr.afstand = Math.min(styr.maxAfstand, Math.max(styr.minAfstand, styr.afstand));
  };
  // Drej en ottendedel omgang ad gangen (knapperne i højre side)
  function drejKvart(retning) { styr.drej = Math.round(styr.drej / (Math.PI / 4)) * (Math.PI / 4) + retning * Math.PI / 4; begræns(); }

  // ---------- Fingre og mus ----------
  const fingre = new Map();
  let enFinger = null;                                      // den finger, der bruger værktøjet lige nu
  let toFingre = null;                                      // start på drej/zoom med to fingre
  let musDrej = null;
  const lyttere = { ned: [], flyt: [], op: [], afbryd: [], svæv: [] };
  const send = (navn, ...a) => lyttere[navn].forEach(f => f(...a));

  function punkt(e) { return { x: e.clientX, y: e.clientY, tid: performance.now() }; }

  canvas.addEventListener("pointerdown", e => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    if (e.pointerType === "mouse" && e.button !== 0) {      // højre eller midterste knap: drej kameraet
      musDrej = { x: e.clientX, y: e.clientY };
      return;
    }
    fingre.set(e.pointerId, punkt(e));
    if (fingre.size === 1) {
      enFinger = { id: e.pointerId, start: punkt(e), flyttet: false };
      send("ned", { x: e.clientX, y: e.clientY });
    } else if (fingre.size === 2) {
      if (enFinger) { send("afbryd"); enFinger = null; }    // to fingre: det var ikke et tryk alligevel
      const [a, b] = [...fingre.values()];
      toFingre = { midt: (a.x + b.x) / 2, midtY: (a.y + b.y) / 2, afst: Math.hypot(a.x - b.x, a.y - b.y), drej: styr.drej, hæld: styr.hæld, afstand: styr.afstand };
    }
  });
  canvas.addEventListener("pointermove", e => {
    if (musDrej) {
      styr.drej -= (e.clientX - musDrej.x) * 0.008;
      styr.hæld += (e.clientY - musDrej.y) * 0.006;
      musDrej = { x: e.clientX, y: e.clientY };
      begræns();
      return;
    }
    if (!fingre.has(e.pointerId)) {                         // musen svæver uden knap: vis hvor tingen kommer
      if (e.pointerType === "mouse") send("svæv", { x: e.clientX, y: e.clientY });
      return;
    }
    fingre.set(e.pointerId, punkt(e));
    if (toFingre && fingre.size >= 2 && !styr.låst) {
      const [a, b] = [...fingre.values()];
      const midt = (a.x + b.x) / 2, midtY = (a.y + b.y) / 2, afst = Math.hypot(a.x - b.x, a.y - b.y);
      styr.drej = toFingre.drej - (midt - toFingre.midt) * 0.009;
      styr.hæld = toFingre.hæld + (midtY - toFingre.midtY) * 0.006;
      styr.afstand = toFingre.afstand * toFingre.afst / Math.max(30, afst);
      begræns();
    } else if (enFinger && enFinger.id === e.pointerId) {
      if (Math.hypot(e.clientX - enFinger.start.x, e.clientY - enFinger.start.y) > 14) enFinger.flyttet = true;
      send("flyt", { x: e.clientX, y: e.clientY, flyttet: enFinger.flyttet });
    }
  });
  function slip(e, annulleret) {
    if (musDrej) { musDrej = null; return; }
    if (!fingre.has(e.pointerId)) return;
    fingre.delete(e.pointerId);
    if (enFinger && enFinger.id === e.pointerId) {
      const tryk = !enFinger.flyttet && performance.now() - enFinger.start.tid < 900;
      if (annulleret) send("afbryd");
      else send("op", { x: e.clientX, y: e.clientY, tryk, flyttet: enFinger.flyttet });
      enFinger = null;
    }
    if (fingre.size < 2) toFingre = null;
  }
  canvas.addEventListener("pointerup", e => slip(e, false));
  canvas.addEventListener("pointercancel", e => slip(e, true));
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    if (styr.låst) return;
    styr.afstand *= Math.exp(e.deltaY * 0.0012);
    begræns();
  }, { passive: false });
  // Safari på iPad sender også sine egne knib-hændelser: dem vil vi ikke have (siden må ikke zoome)
  for (const navn of ["gesturestart", "gesturechange"]) document.addEventListener(navn, e => e.preventDefault());

  // ---------- Stråler: hvad peger fingeren på? ----------
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function stråle(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, kamera);
    return raycaster;
  }
  // Hvor rammer fingeren en vandret flade i højden h?
  const plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ramt = new THREE.Vector3();
  function ramPlan(x, y, h = 0) {
    plan.constant = -h;
    return stråle(x, y).ray.intersectPlane(plan, ramt) ? ramt.clone() : null;
  }
  function ramTing(x, y, liste, rekursivt = true) {
    return stråle(x, y).intersectObjects(liste, rekursivt)[0] || null;
  }
  // Fra et punkt i verdenen til et sted på skærmen (til konfetti og små tekster)
  function tilSkærm(v) {
    const p = v.clone().project(kamera), r = canvas.getBoundingClientRect();
    return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height };
  }

  // ---------- Størrelse og løkke ----------
  function størrelse() {
    const b = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(b, h, false);
    kamera.aspect = b / h;
    // På en smal skærm (telefon på højkant) skal kameraet længere væk, så hele øen kan ses
    kamera.fov = b / h < 1 ? fov * 1.35 : fov;
    kamera.updateProjectionMatrix();
  }
  størrelse();
  if (window.Effekter?.vedStørrelse) window.Effekter.vedStørrelse(størrelse);
  else window.addEventListener("resize", størrelse);

  const opgaver = [];
  let sidst = performance.now(), tid = 0;
  function løkke(nu) {
    const dt = Math.min(0.05, Math.max(0, (nu - sidst) / 1000));
    sidst = nu; tid += dt;
    for (const f of opgaver) f(dt, tid);
    opdaterKamera(dt);
    placerSol();
    renderer.render(scene, kamera);
    requestAnimationFrame(løkke);
  }
  opdaterKamera(1);

  return {
    THREE, renderer, scene, kamera, sol, himmellys, styr,
    påBillede: f => opgaver.push(f),
    på: (navn, f) => lyttere[navn].push(f),
    start: () => requestAnimationFrame(t => { sidst = t; løkke(t); }),
    stråle, ramPlan, ramTing, tilSkærm, drejKvart, sætSkygge, begræns,
    get tid() { return tid; },
  };
}
