// ===== Knapperne i byggespillene: hjem, titel, værktøjsbakke, den store knap og små beskeder =====
// Alle ikoner er tegnet med streger (SVG), og værktøjerne viser et lille billede af selve tingen.
import * as THREE from "./three.js";

export const IKON = {
  hjem: '<path d="M3 11l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  spil: '<path d="M8 5.5l11 6.5-11 6.5z" fill="currentColor"/>',
  fløjt: '<path d="M4 9.5h5l8-4.5v14l-8-4.5H4z"/><path d="M8.5 14.5l1.5 5"/>',
  bølge: '<path d="M2 10c2.5 0 2.5-3.5 5-3.5S9.5 10 12 10s2.5-3.5 5-3.5S19.5 10 22 10"/><path d="M2 16c2.5 0 2.5-3.5 5-3.5S9.5 16 12 16s2.5-3.5 5-3.5S19.5 16 22 16"/>',
  klokke: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.8 2H4.2z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  fortryd: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  flamme: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.4-5 .3 1.6 1 2.6 2.1 3 0-3.2.3-5.6.5-8z"/>',
  stjerne: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor"/>',
  hjerte: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="currentColor"/>',
  lås: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  flueben: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  drejV: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 3.5v4.5h4.5"/>',
  drejH: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M20 3.5v4.5h-4.5"/>',
  hånd: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11V5a1.5 1.5 0 0 1 3 0v6"/><path d="M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 6.5-6 6.5-2.6 0-4-1.3-5.4-3.4L3.8 14a1.5 1.5 0 0 1 2.4-1.7L8 14.5"/>',
  viske: '<path d="M14.5 4.5l5 5-9 9H6l-2.5-2.5z"/><path d="M9.5 9.5l5 5"/><path d="M11 18.5h9"/>',
  pil: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
  igen: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor"/>',
};
export function svg(navn, str = 28, farve) {
  return `<svg viewBox="0 0 24 24" width="${str}" height="${str}" class="byg-ik" aria-hidden="true"${farve ? ` style="color:${farve}"` : ""}>${IKON[navn]}</svg>`;
}

function el(tag, klasse, html = "") {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (html) e.innerHTML = html;
  return e;
}

// ---------- Selve knap-laget ----------
// farve = værktøjsbakkens farve, tint = baggrund på det valgte værktøj, mørk = lyse knapper på mørk himmel
export function lavUI({ titel, farve = "#2f8cff", tint = "#e6f1ff", lodret = false, mørk = false, drejKnapper = true, motor = null }) {
  const rod = el("div", "byg-ui" + (mørk ? " mørk" : ""));
  rod.style.setProperty("--farve", farve);
  rod.style.setProperty("--tint", tint);
  document.body.append(rod);

  // øverst: hjem og titel til venstre, små tal (chips) til højre
  const top = el("div", "byg-top");
  const venstre = el("div", "byg-venstre");
  const hjem = el("a", "byg-rund byg-hjem", svg("hjem", 30));
  hjem.href = "../../"; hjem.setAttribute("aria-label", "Hjem til Spilkassen");
  const navn = el("div", "byg-titel", titel);
  venstre.append(hjem, navn);
  const chips = el("div", "byg-chips");
  top.append(venstre, chips);

  // værktøjsbakken og den store knap
  const bund = el("div", "byg-bund" + (lodret ? " lodret" : ""));
  const bakke = el("div", "byg-bakke" + (lodret ? " lodret" : ""));
  bakke.setAttribute("role", "toolbar");
  bakke.setAttribute("aria-label", "Værktøjer");
  const knapper = el("div", "byg-knapper");
  bund.append(bakke, knapper);

  // drej kameraet en kvart omgang
  const drej = el("div", "byg-drej");
  if (drejKnapper && motor) {
    for (const [ikon, r, tekst] of [["drejV", -1, "Drej til venstre"], ["drejH", 1, "Drej til højre"]]) {
      const k = el("button", "byg-rund lille", svg(ikon, 26));
      k.setAttribute("aria-label", tekst);
      k.addEventListener("click", () => motor.drejKvart(r));
      drej.append(k);
    }
  }
  const besked = el("div", "byg-besked");
  besked.setAttribute("role", "status");
  rod.append(top, bund, drej, besked);

  let valgt = null, vedVælg = () => {};
  const værktøjsKnapper = new Map();
  function værktøjer(liste, start, fn) {
    bakke.innerHTML = ""; værktøjsKnapper.clear(); vedVælg = fn;
    for (const v of liste) {
      const k = el("button", "byg-værktøj");
      k.setAttribute("aria-label", v.navn);
      k.innerHTML = (v.ikon ? `<img src="${v.ikon}" alt="" draggable="false">` : (v.svg ? svg(v.svg, 40) : "")) + `<span>${v.navn}</span>`;
      k.addEventListener("click", () => vælg(v.id, true));
      bakke.append(k);
      værktøjsKnapper.set(v.id, k);
    }
    vælg(start, false);
  }
  function vælg(id, trykket) {
    valgt = id;
    for (const [vid, k] of værktøjsKnapper) k.setAttribute("aria-pressed", vid === id ? "true" : "false");
    vedVælg(id, trykket);
  }

  // den store, runde knap (Kør!, Bølge!, Afsted! …)
  function storKnap({ tekst, ikon, baggrund, skygge, tekstfarve = "#fff", str }, fn) {
    const k = el("button", "byg-stor", svg(ikon, 46) + `<span>${tekst}</span>`);
    k.style.setProperty("--bg", baggrund);
    k.style.setProperty("--skygge", skygge);
    k.style.color = tekstfarve;
    if (str) k.style.setProperty("--str", str + "px");
    k.setAttribute("aria-label", tekst);
    k.addEventListener("click", fn);
    knapper.append(k);
    return k;
  }
  // en lille rund knap ved siden af den store (fortryd, horn …)
  function lilleKnap({ ikon, tekst, baggrund, farve }, fn) {
    const k = el("button", "byg-rund mellem", svg(ikon, 32));
    k.setAttribute("aria-label", tekst);
    if (baggrund) k.style.background = baggrund;
    if (farve) k.style.color = farve;
    k.addEventListener("click", fn);
    knapper.prepend(k);
    return k;
  }
  // en lille hvid pille øverst til højre med et tal eller en tekst
  function chip(html = "") {
    const c = el("div", "byg-chip", html);
    chips.append(c);
    return { el: c, sæt: h => { if (c.innerHTML !== h) { c.innerHTML = h; c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); } } };
  }
  // en kort besked midt foroven, der forsvinder af sig selv
  let beskedTimer = 0;
  function sig(tekst, tid = 2600) {
    besked.textContent = tekst;
    besked.classList.add("vis");
    clearTimeout(beskedTimer);
    beskedTimer = setTimeout(() => besked.classList.remove("vis"), tid);
  }

  return { rod, top, chips, bund, bakke, knapper, værktøjer, vælg, get valgt() { return valgt; }, storKnap, lilleKnap, chip, sig, svg };
}

// ---------- Små billeder af tingene til værktøjsbakken ----------
// Tingen tegnes skråt ovenfra i en lille scene for sig, og billedet gemmes som et almindeligt billede.
const SRGB = new Uint8Array(256).map((_, i) => {
  const c = i / 255;
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
});
export function lavIkon(renderer, obj, { str = 112, retning = [1, 0.9, 1.25] } = {}) {
  const S = str * 2;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a68, 1.35));
  const sol = new THREE.DirectionalLight(0xfff4e0, 1.7);
  sol.position.set(4, 8, 3);
  scene.add(sol, obj);
  obj.updateMatrixWorld(true);

  // kameraet ser skråt ned og tilpasses, så tingen fylder billedet
  const boks = new THREE.Box3().setFromObject(obj), midt = boks.getCenter(new THREE.Vector3());
  const r = boks.getSize(new THREE.Vector3()).length();
  const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, r * 20);
  kam.position.copy(midt).addScaledVector(new THREE.Vector3(...retning).normalize(), r * 4);
  kam.lookAt(midt);
  kam.updateMatrixWorld();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? boks.max.x : boks.min.x, i & 2 ? boks.max.y : boks.min.y, i & 4 ? boks.max.z : boks.min.z).applyMatrix4(kam.matrixWorldInverse);
    x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
  }
  const halv = Math.max(x1 - x0, y1 - y0) / 2 * 1.06, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  kam.left = cx - halv; kam.right = cx + halv; kam.top = cy + halv; kam.bottom = cy - halv;
  kam.updateProjectionMatrix();

  // tegn i et billede for sig og læs pixelsne tilbage
  const mål = new THREE.WebGLRenderTarget(S, S);
  const før = renderer.getRenderTarget(), førAlpha = renderer.getClearAlpha(), førFarve = renderer.getClearColor(new THREE.Color());
  const førSkygge = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(mål);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, kam);
  const px = new Uint8Array(S * S * 4);
  renderer.readRenderTargetPixels(mål, 0, 0, S, S, px);
  renderer.setRenderTarget(før);
  renderer.setClearColor(førFarve, førAlpha);
  renderer.shadowMap.autoUpdate = førSkygge;
  mål.dispose();
  scene.remove(obj);

  // farverne kommer ud "lineært" og skal gøres lyse igen; billedet er også på hovedet
  const stor = document.createElement("canvas"); stor.width = stor.height = S;
  const g = stor.getContext("2d"), data = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = ((S - 1 - y) * S + x) * 4, j = (y * S + x) * 4;
    data.data[j] = SRGB[px[i]]; data.data[j + 1] = SRGB[px[i + 1]]; data.data[j + 2] = SRGB[px[i + 2]]; data.data[j + 3] = px[i + 3];
  }
  g.putImageData(data, 0, 0);
  const lille = document.createElement("canvas"); lille.width = lille.height = str;
  const lg = lille.getContext("2d");
  lg.imageSmoothingQuality = "high";
  lg.drawImage(stor, 0, 0, str, str);
  return lille.toDataURL();
}

// ---------- Gem og hent det, barnet har bygget (på denne tablet) ----------
export function gem(nøgle, data) { try { localStorage.setItem(nøgle, JSON.stringify(data)); } catch (_) {} }
export function hent(nøgle, standard = null) {
  try { const s = localStorage.getItem(nøgle); return s ? JSON.parse(s) : standard; } catch (_) { return standard; }
}
