// ===== Toget og luftballonen i Den uendelige verden =====
// Toget kører på de fire baner fra stationen derhjemme ud til årstiderne (uendelig.js lægger skinnerne).
//   Tryk på toget → vælg hvor det skal hen → det kører af sted, og man sidder i den første vogn.
//   Ved en station: tryk på 🚪 for at stå af, eller på toget for at køre længere ud eller hjem.
//   Går man hen til en station, hvor toget ikke er, så kommer det kørende.
// Luftballonen står fortøjet derhjemme. Tryk på den for at stige i. ⬆ = brænderen (op), ⬇ = ned,
//   joysticket styrer, og 🚪 lander ballonen blødt, så man kan stige ud.

import * as THREE from "./three.js";
import { MIDT, TOG_Y, STATION_HVER, BANELÆNGDE, BANER, HJEMSTED } from "./uendelig.js";

const kasse = new THREE.BoxGeometry(1, 1, 1);
const farver = new Map(), lysFarver = new Map();                 // ét materiale pr. farve, så delene kan samles (slåSammen)
const lam = f => farver.get(f) || farver.set(f, new THREE.MeshLambertMaterial({ color: f })).get(f);
const lys = f => lysFarver.get(f) || lysFarver.set(f, new THREE.MeshBasicMaterial({ color: f })).get(f);   // lyser selv: lamper, ild, ruder
function klods(til, b, h, l, farve, x, y, z) {
  const m = new THREE.Mesh(kasse, typeof farve === "string" ? lam(farve) : farve);
  m.scale.set(b, h, l); m.position.set(x, y, z); til.add(m);
  return m;
}
// En rund ting (cylinder): r1 foroven, r2 forneden — liggende betyder, at den peger fremad (langs z)
function rund(til, r1, r2, h, farve, x, y, z, liggende = false, n = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), typeof farve === "string" ? lam(farve) : farve);
  if (liggende) m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z); til.add(m);
  return m;
}
// En kuppel (en halv kugle) oven på kedlen
function kuppel(til, r, farve, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(farve));
  m.position.set(x, y, z); til.add(m);
  return m;
}

// Saml alle de faste dele i en gruppe til én mesh pr. materiale, så tabletten tegner toget med få kald
function slåSammen(gruppe) {
  gruppe.updateMatrixWorld(true);
  const pr = new Map();
  for (const m of [...gruppe.children]) {
    if (!m.isMesh) continue;
    if (!pr.has(m.material)) pr.set(m.material, []);
    pr.get(m.material).push(m.geometry.clone().applyMatrix4(m.matrix));
    gruppe.remove(m);
  }
  for (const [mat, liste] of pr) gruppe.add(new THREE.Mesh(flet(liste), mat));
}
function flet(liste) {
  let n = 0, ni = 0;
  for (const g of liste) { n += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array(ni);
  let o = 0, oi = 0;
  for (const g of liste) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2);
    for (const i of g.index.array) idx[oi++] = i + o;
    o += g.attributes.position.count; g.dispose();
  }
  const ud = new THREE.BufferGeometry();
  ud.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  ud.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  ud.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  ud.setIndex(new THREE.BufferAttribute(idx, 1));
  return ud;
}

// ---------- Et lille valg-panel med store knapper (hvor skal toget hen?) ----------
const STIL = `
#rejsePanel { position: fixed; inset: 0; z-index: 35; display: none; align-items: center; justify-content: center; background: #0006; }
#rejsePanel.vis { display: flex; }
#rejsePanel .boks { background: #fff8e8; border: 4px solid #6b4a2b; border-radius: 22px; padding: 18px 20px; max-width: 92vw; text-align: center;
  font: 800 22px system-ui, sans-serif; color: #3a2a1a; box-shadow: 0 10px 30px #0008; }
#rejsePanel .knapper { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 14px; }
#rejsePanel button { font: 800 22px system-ui, sans-serif; padding: 14px 18px; min-width: 130px; border-radius: 16px; border: 3px solid #0003;
  background: #ffd84d; color: #3a2a1a; }
#rejsePanel button.luk { background: #ddd; min-width: 60px; }
`;
let panel = null;
export function vælg(titel, muligheder) {                     // muligheder: [{ tekst, gør }]
  if (!panel) {
    const st = document.createElement("style"); st.textContent = STIL; document.head.appendChild(st);
    panel = document.createElement("div"); panel.id = "rejsePanel";
    panel.innerHTML = `<div class="boks"><div class="titel"></div><div class="knapper"></div></div>`;
    panel.addEventListener("pointerdown", e => { if (e.target === panel) panel.classList.remove("vis"); });
    document.body.appendChild(panel);
  }
  panel.querySelector(".titel").textContent = titel;
  const k = panel.querySelector(".knapper"); k.innerHTML = "";
  for (const m of [...muligheder, { tekst: "✖️", gør: () => {}, luk: true }]) {
    const b = document.createElement("button"); b.textContent = m.tekst; if (m.luk) b.className = "luk";
    b.addEventListener("click", e => { e.stopPropagation(); panel.classList.remove("vis"); m.gør(); });
    k.appendChild(b);
  }
  panel.classList.add("vis");
}

// ---------- Toget: et rødt damplokomotiv, en kulvogn (tender), en vogn til barnet og en vogn fuld af gaver ----------
// Næsen peger mod +z. Det, der står stille, samles til få meshes; hjul, stænger, føreren og røgen bevæger sig.
const TENDER_Z = -3.25, VOGN_Z = [-6.1, -9.6];                  // hvor vognene hænger bag lokomotivet (barnet sidder i den første)

const rundt = (k, x, y, r, f) => { k.fillStyle = f; k.beginPath(); k.arc(x, y, r, 0, Math.PI * 2); k.fill(); };
const tekstur = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Et rødt hjul med egere og et gult nav (tegnes på hjulets to sider)
function hjulTekstur() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const k = c.getContext("2d");
  rundt(k, 32, 32, 32, "#26262a"); rundt(k, 32, 32, 27, "#d8262a"); rundt(k, 32, 32, 21, "#4a1416");   // flangen, fælgen, mørket bag egerne
  k.strokeStyle = "#d8262a"; k.lineWidth = 5;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.beginPath(); k.moveTo(32, 32); k.lineTo(32 + Math.cos(a) * 23, 32 + Math.sin(a) * 23); k.stroke(); }
  rundt(k, 32, 32, 8, "#ffd23f"); rundt(k, 32, 32, 3, "#26262a");                                     // navet
  return tekstur(c);
}

// Lokomotivets venlige ansigt — med åbne eller lukkede øjne (det blinker en gang imellem)
function ansigtTekstur(lukket) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const k = c.getContext("2d");
  rundt(k, 64, 64, 64, "#d9d2c4"); rundt(k, 64, 64, 58, "#f4f0e8");
  rundt(k, 28, 80, 11, "#ffb3ba"); rundt(k, 100, 80, 11, "#ffb3ba");                                  // kinderne
  k.strokeStyle = "#222"; k.lineCap = "round";
  for (const x of [44, 84]) {
    if (lukket) { k.lineWidth = 6; k.beginPath(); k.arc(x, 50, 10, 0.15 * Math.PI, 0.85 * Math.PI); k.stroke(); }
    else { rundt(k, x, 52, 12, "#222"); rundt(k, x + 4, 47, 4.5, "#fff"); }                           // øjne med et glimt
    k.lineWidth = 5; k.beginPath(); k.arc(x, 42, 13, 1.2 * Math.PI, 1.8 * Math.PI); k.stroke();       // glade øjenbryn
  }
  k.lineWidth = 6; k.beginPath(); k.arc(64, 70, 26, 0.18 * Math.PI, 0.82 * Math.PI); k.stroke();       // det store smil
  return tekstur(c);
}

function byggTog() {
  const g = new THREE.Group(), hjul = [], rød = "#d8262a", sort = "#26262a", gul = "#ffd23f", messing = "#e0a526", stål = "#c8c8d0";
  const flade = new THREE.MeshLambertMaterial({ map: hjulTekstur() }), hjulMat = [lam(sort), flade, flade], hjulGeo = new Map();
  // ét hjul med radius r (det triller i opdater) og en aksel med to hjul
  const etHjul = (til, r, x, z) => {
    if (!hjulGeo.has(r)) { const geo = new THREE.CylinderGeometry(r, r, 0.2, 18); geo.rotateZ(Math.PI / 2); hjulGeo.set(r, geo); }
    const h = new THREE.Mesh(hjulGeo.get(r), hjulMat);
    h.position.set(x, r, z); h.userData.r = r; til.add(h); hjul.push(h);
    return h;
  };
  const aksel = (til, r, z) => [etHjul(til, r, -0.85, z), etHjul(til, r, 0.85, z)];
  const kobling = (til, z) => klods(til, 0.16, 0.12, 0.5, sort, 0, 0.75, z);

  // --- lokomotivet: ramme, kedel, skorsten, kupler, lamper og kofanger ---
  const lok = new THREE.Group(), lf = new THREE.Group(); g.add(lok); lok.add(lf);              // lf = de faste dele
  klods(lf, 1.5, 0.4, 4.4, sort, 0, 0.72, 0.1);                                               // rammen
  klods(lf, 2.04, 0.14, 4.4, sort, 0, 1.0, 0.1);                                              // gangbrættet
  klods(lf, 2.08, 0.06, 4.44, gul, 0, 0.97, 0.1);                                             // gul kant
  rund(lf, 0.72, 0.72, 2.5, rød, 0, 1.75, 0.55, true, 20);                                    // kedlen
  for (const z of [-0.45, 0.5, 1.45]) rund(lf, 0.75, 0.75, 0.08, gul, 0, 1.75, z, true, 20);  // messingbånd om kedlen
  rund(lf, 0.77, 0.77, 0.5, "#34343a", 0, 1.75, 2.0, true, 20);                               // røgkammeret forrest
  for (const s of [-1, 1]) klods(lf, 0.04, 0.04, 2.4, messing, s * 0.78, 1.95, 0.6);          // gelændere langs kedlen
  rund(lf, 0.26, 0.2, 0.6, "#34343a", 0, 2.75, 1.95, false, 14);                              // skorstenen …
  rund(lf, 0.36, 0.3, 0.18, sort, 0, 3.12, 1.95, false, 14);                                  // … med en krave foroven
  rund(lf, 0.3, 0.34, 0.3, messing, 0, 2.56, 0.65, false, 14); kuppel(lf, 0.3, messing, 0, 2.71, 0.65);   // dampkuplen
  rund(lf, 0.24, 0.27, 0.2, rød, 0, 2.52, -0.15, false, 14); kuppel(lf, 0.24, rød, 0, 2.62, -0.15);       // sandkuplen
  rund(lf, 0.25, 0.25, 0.05, gul, 0, 2.6, -0.15, false, 14);
  rund(lf, 0.05, 0.05, 0.3, messing, 0, 2.6, -0.5, false, 8); rund(lf, 0.09, 0.06, 0.14, messing, 0, 2.8, -0.5, false, 10);   // fløjten
  klods(lf, 2.0, 0.42, 0.2, rød, 0, 0.8, 2.4);                                                 // bufferbjælken
  for (const s of [-1, 1]) {
    rund(lf, 0.08, 0.08, 0.24, sort, s * 0.68, 0.8, 2.6, true, 10);                           // bufferne
    rund(lf, 0.16, 0.16, 0.06, stål, s * 0.68, 0.8, 2.74, true, 14);
    klods(lf, 0.26, 0.3, 0.22, sort, s * 0.72, 1.2, 2.25);                                     // lamperne …
    klods(lf, 0.3, 0.05, 0.26, sort, s * 0.72, 1.37, 2.25);
    const glas = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), lys("#fff3a0")); glas.position.set(s * 0.72, 1.2, 2.365); lf.add(glas);   // … der lyser
    rund(lf, 0.15, 0.15, 0.36, "#34343a", s * 0.98, 0.55, 1.45, true, 12);                    // cylindrene, der skubber hjulene
    rund(lf, 0.12, 0.12, 0.04, messing, s * 0.98, 0.55, 1.65, true, 12);
  }
  for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) klods(lf, 0.09, 0.52, 0.08, gul, x, 0.36, 2.66).rotation.x = -0.6;   // kofangeren foran
  klods(lf, 1.5, 0.08, 0.1, sort, 0, 0.58, 2.52); klods(lf, 1.6, 0.08, 0.1, sort, 0, 0.14, 2.82);
  // --- førerhuset (åbent bagtil, så barnet i vognen kan se ind) ---
  klods(lf, 1.95, 1.55, 0.12, rød, 0, 1.845, -0.66);                                          // forvæggen
  for (const s of [-1, 1]) {
    klods(lf, 0.32, 0.26, 0.18, lys("#bfe8ff"), s * 0.6, 2.3, -0.66);                         // de små forruder
    klods(lf, 0.12, 0.75, 1.5, rød, s * 0.915, 1.445, -1.35);                                 // siden forneden
    klods(lf, 0.12, 0.62, 0.3, rød, s * 0.915, 2.13, -0.75);                                  // stolperne om vinduet
    klods(lf, 0.12, 0.62, 0.3, rød, s * 0.915, 2.13, -1.95);
    klods(lf, 0.12, 0.18, 1.5, rød, s * 0.915, 2.53, -1.35);
    klods(lf, 0.18, 0.06, 0.92, gul, s * 0.915, 1.84, -1.35);                                 // gul vindueskarm
    klods(lf, 0.03, 0.34, 0.66, gul, s * 0.985, 1.42, -1.35);                                 // messingskiltet
  }
  klods(lf, 2.2, 0.1, 1.9, sort, 0, 2.67, -1.35); klods(lf, 1.7, 0.1, 1.9, sort, 0, 2.77, -1.35);   // taget
  klods(lf, 1.3, 1.1, 0.06, "#34343a", 0, 1.65, -0.75);                                       // kedlens bagende inde i huset
  klods(lf, 0.4, 0.3, 0.04, lys("#ff9a2a"), 0, 1.45, -0.79);                                  // ildlågen gløder
  for (const x of [-0.32, 0.32]) klods(lf, 0.14, 0.14, 0.03, lys("#f4f0e8"), x, 2.05, -0.79); // to måleure
  // lokomotivføreren kigger ud ad vinduet (og vinker, når man kommer hen til toget — se opdater)
  klods(lf, 0.34, 0.65, 0.44, "#2b59c3", 0.45, 1.525, -1.4);                                  // kedeldragten
  klods(lf, 0.36, 0.36, 0.36, "#f2c9a0", 0.45, 2.05, -1.4);                                   // hovedet
  klods(lf, 0.4, 0.12, 0.4, "#3a5aa0", 0.45, 2.27, -1.4);                                     // kasketten …
  klods(lf, 0.16, 0.04, 0.3, "#3a5aa0", 0.7, 2.22, -1.4);                                     // … med skygge
  for (const z of [-1.48, -1.32]) klods(lf, 0.02, 0.06, 0.05, "#222", 0.64, 2.1, z);          // øjnene
  klods(lf, 0.02, 0.05, 0.2, "#6b4a2b", 0.64, 1.98, -1.4);                                    // overskægget
  const arm = new THREE.Group(); arm.position.set(0.55, 1.78, -1.25); arm.rotation.z = 0.35; lok.add(arm);
  klods(arm, 0.42, 0.12, 0.12, "#2b59c3", 0.21, 0, 0); klods(arm, 0.13, 0.13, 0.13, "#f2c9a0", 0.47, 0, 0);
  // ansigtet foran (det blinker) og hjulene: to små forrest og fire store drivhjul med stænger imellem
  const ansigtÅben = ansigtTekstur(false), ansigtLukket = ansigtTekstur(true);
  const ansigt = new THREE.Mesh(new THREE.CircleGeometry(0.68, 28), new THREE.MeshBasicMaterial({ map: ansigtÅben }));
  ansigt.position.set(0, 1.75, 2.26); lok.add(ansigt);
  aksel(lok, 0.3, 2.0);
  const drivhjul = [...aksel(lok, 0.5, 0.75), ...aksel(lok, 0.5, -0.45)];
  for (const h of drivhjul) rund(h, 0.05, 0.05, 0.1, stål, Math.sign(h.position.x) * 0.12, 0.25, 0, false, 8).rotation.z = Math.PI / 2;   // tappen
  const stænger = [-1, 1].map(s => klods(lok, 0.06, 0.1, 1.36, stål, s * 1.03, 0.75, 0.15));
  slåSammen(lf);

  // --- kulvognen (tenderen) ---
  const tender = new THREE.Group(), tf = new THREE.Group(); tender.position.z = TENDER_Z; g.add(tender); tender.add(tf);
  klods(tf, 1.5, 0.35, 2.0, sort, 0, 0.7, 0);
  klods(tf, 1.95, 0.78, 2.0, rød, 0, 1.39, 0);                                                // lav, så barnet kan se føreren
  klods(tf, 2.01, 0.08, 2.06, gul, 0, 1.73, 0); klods(tf, 2.01, 0.06, 2.06, sort, 0, 1.03, 0);
  for (const s of [-1, 1]) klods(tf, 0.03, 0.3, 0.9, gul, s * 0.99, 1.38, 0);
  klods(tf, 1.7, 0.14, 1.7, "#1d1d22", 0, 1.83, 0.05);                                        // kullene …
  for (const [x, z, s] of [[-0.4, -0.3, 0.3], [0.3, 0.4, 0.38], [-0.1, 0.55, 0.3], [0.45, -0.45, 0.26], [-0.5, 0.3, 0.28]])
    klods(tf, s, s * 0.5, s, "#2e2e36", x, 1.86 + s * 0.25, z);                               // … i en lille bunke
  kobling(tf, 1.1); kobling(tf, -1.15);
  aksel(tender, 0.36, 0.55); aksel(tender, 0.36, -0.55);
  slåSammen(tf);

  // --- vognene: den blå med bænke til barnet og den grønne fuld af gaver ---
  const vogne = [["#3a86ff", "#2a66c8", VOGN_Z[0], false], ["#06d6a0", "#04a07a", VOGN_Z[1], true]].map(([farve, mørk, z, gaver]) => {
    const v = new THREE.Group(), vf = new THREE.Group(); v.position.z = z; g.add(v); v.add(vf);
    klods(vf, 1.5, 0.35, 3.2, sort, 0, 0.7, 0);                                                // rammen
    klods(vf, 2.0, 0.12, 3.3, "#8a5a30", 0, 0.93, 0);                                          // gulvet
    const høj = gaver ? 0.6 : 0.8, my = 0.99 + høj / 2, top = 0.99 + høj + 0.04;
    for (const s of [-1, 1]) {
      klods(vf, 0.1, høj, 3.2, farve, s * 0.95, my, 0);                                        // siderne …
      klods(vf, 1.8, høj, 0.1, farve, 0, my, s * 1.55);                                        // … og enderne
      klods(vf, 0.16, 0.08, 3.3, gul, s * 0.95, top, 0); klods(vf, 2.06, 0.08, 0.16, gul, 0, top, s * 1.57);   // gul kant foroven
      for (const pz of [-1.05, -0.35, 0.35, 1.05]) klods(vf, 0.03, høj - 0.12, 0.06, mørk, s * 1.0, my, pz);   // lister på siden
    }
    if (!gaver) for (const bz of [-0.15, 1.0]) {                                                // to bænke med røde puder
      klods(vf, 1.6, 0.1, 0.55, "#8a5a30", 0, 1.32, bz); klods(vf, 1.5, 0.1, 0.5, "#e63946", 0, 1.42, bz);
      klods(vf, 1.6, 0.55, 0.1, "#8a5a30", 0, 1.62, bz - 0.3);
      for (const s of [-1, 1]) klods(vf, 0.1, 0.33, 0.1, "#6b4a2b", s * 0.7, 1.12, bz);
    }
    if (gaver) for (const [x, y, gz, st, f, b] of [[-0.45, 0, -0.9, 0.7, "#ff7eb6", gul], [0.4, 0, -0.6, 0.6, gul, "#e63946"],
      [-0.35, 0, 0.35, 0.65, "#9b5de5", "#ffffff"], [0.42, 0, 0.75, 0.55, "#3a86ff", gul], [0.4, 0.72, -0.6, 0.45, "#e63946", "#ffffff"]]) {
      const cy = 0.99 + y + st / 2;
      klods(vf, st, st, st, f, x, cy, gz);                                                     // gaven …
      klods(vf, st + 0.02, st + 0.02, 0.12, b, x, cy, gz); klods(vf, 0.12, st + 0.02, st + 0.02, b, x, cy, gz);   // … båndet …
      klods(vf, 0.22, 0.12, 0.22, b, x, cy + st / 2 + 0.06, gz);                               // … og sløjfen
    }
    if (gaver) {                                                                                // en rød lygte bagerst
      klods(vf, 0.22, 0.26, 0.12, sort, 0.6, 1.3, -1.66);
      const glas = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), lys("#ff3b3b")); glas.position.set(0.6, 1.3, -1.725); glas.rotation.y = Math.PI; vf.add(glas);
    }
    kobling(vf, 1.75);
    aksel(v, 0.36, 1.0); aksel(v, 0.36, -1.0);
    slåSammen(vf);
    return v;
  });

  // --- røgskyer fra skorstenen (hver sin farve, så de kan blegne) ---
  const røg = [], røgGeo = new THREE.IcosahedronGeometry(0.35, 1);
  for (let i = 0; i < 10; i++) {
    const r = new THREE.Mesh(røgGeo, new THREE.MeshLambertMaterial({ color: "#f2f2f2", transparent: true, opacity: 0.8, depthWrite: false }));
    r.visible = false; g.add(r); røg.push({ m: r, t: i / 10 });
  }
  return { g, hjul, vogne, røg, drivhjul, stænger, arm, ansigt, ansigtÅben, ansigtLukket };
}

export class Tog {
  // s: { scene, sp, lyd, besked, gem(), tilstand: { linje, r }, baner (Frostlandets navne på banerne — ellers BANER) }
  constructor(s) {
    this.s = s;
    this.baner = s.baner || BANER;
    const m = byggTog(); Object.assign(this, m);
    s.scene.add(this.g);
    this.linje = s.tilstand?.linje ?? 0;            // hvilken bane (BANER) toget står på
    this.r = s.tilstand?.r ?? 0;                    // hvor langt ude (0 = hjemme)
    this.mål = null; this.fart = 0; this.kører = false; this.tjuk = 0; this.retning = 1;
    this.placer();
  }
  get tilstand() { return { linje: this.linje, r: this.r }; }
  retningFor() { const b = this.baner[this.linje]; return { dx: b.dx, dz: b.dz }; }
  pos() { const { dx, dz } = this.retningFor(); return new THREE.Vector3(MIDT + 0.5 + dx * this.r, TOG_Y + 1, MIDT + 0.5 + dz * this.r); }
  placer() {
    const { dx, dz } = this.retningFor(), p = this.pos();
    this.g.position.copy(p);
    const vej = this.mål !== null && this.mål < this.r ? -1 : 1;              // næsen peger den vej, toget kører
    this.retning = this.mål !== null ? vej : this.retning;
    this.g.rotation.y = Math.atan2(dx * this.retning, dz * this.retning);
  }
  sæde() { const { dx, dz } = this.retningFor(), p = this.pos(), v = -VOGN_Z[0] * this.retning; return p.set(p.x - dx * v, p.y + 0.9, p.z - dz * v); }
  stationNavn() { const b = this.baner[this.linje]; return this.r === 0 ? "Stationen derhjemme" : `${b.ikon} ${b.tekst} (station ${Math.round(this.r / STATION_HVER)})`; }

  // Rammer strålen toget? (så kan man trykke på det langt nede fra jorden)
  rammer(ray) {
    if (!this.g.visible) return null;
    const h = ray.intersectObject(this.g, true)[0];
    return h && h.distance < 45 ? h.distance : null;
  }
  tryk() {
    if (this.mål !== null) { this.s.lyd.togFløjt(); return; }
    const muligheder = [];
    if (this.r === 0) for (let i = 0; i < this.baner.length; i++) muligheder.push({ tekst: `${this.baner[i].ikon} ${this.baner[i].tekst}`, gør: () => this.kørTil(i, STATION_HVER) });
    else {
      if (this.r + STATION_HVER <= BANELÆNGDE) muligheder.push({ tekst: "➡️ Længere ud", gør: () => this.kørTil(this.linje, this.r + STATION_HVER) });
      if (this.r > STATION_HVER) muligheder.push({ tekst: "⬅️ Én station tilbage", gør: () => this.kørTil(this.linje, this.r - STATION_HVER) });
      muligheder.push({ tekst: "🏡 Hjem", gør: () => this.kørTil(this.linje, 0) });
    }
    vælg(this.kører ? "🚂 Hvor skal vi hen?" : "🚂 Tryk, hvor toget skal køre hen!", muligheder);
  }
  kørTil(linje, r) {
    if (this.r === 0) this.linje = linje;           // hjemme kan toget dreje ind på alle fire baner
    this.mål = r; this.fart = 0;
    this.kører = true;                              // barnet stiger på
    this.placer();
    this.s.lyd.togFløjt(); this.s.vedAfgang?.();
    this.s.besked(r === 0 ? "🚂 Vi kører hjem! Tuut tuut!" : `🚂 Vi kører til ${this.baner[this.linje].tekst}! Tuut tuut!`, 3000);
  }
  // Barnet sidder i toget: toget flytter det
  styrSpiller(dt) {
    if (!this.kører) return false;
    const s = this.sæde();
    this.s.sp.pos.set(s.x, s.y, s.z); this.s.sp.vel.set(0, 0, 0); this.s.sp.jord = true;
    return true;
  }
  stigUd() {
    if (!this.kører) return false;
    if (this.mål !== null) { this.s.besked("Vent, til toget holder stille 🚂", 1800); return true; }
    this.kører = false;
    const { dx, dz } = this.retningFor(), p = this.pos();
    if (this.r === 0) this.s.sp.pos.set(MIDT + 2.5, TOG_Y + 1, MIDT - 3.5);  // perronen derhjemme (trappen er lige ved siden af)
    else if (dx) this.s.sp.pos.set(p.x, TOG_Y + 1, p.z + 2.5);                // trappen går ned mod +z
    else this.s.sp.pos.set(p.x + 2.5, TOG_Y + 1, p.z);                        // … eller mod +x
    this.s.sp.vel.set(0, 0, 0);
    this.s.gem();
    return true;
  }
  opdater(dt, tNu) {
    const sp = this.s.sp.pos;
    // går barnet hen til en station, og toget er langt væk, så kommer toget (det har ventet et andet sted)
    if (!this.kører && this.mål === null && this.g.position.distanceTo(sp) > 150) {
      for (let i = 0; i < BANER.length; i++) for (let r = 0; r <= BANELÆNGDE; r += STATION_HVER) {
        const x = MIDT + BANER[i].dx * r, z = MIDT + BANER[i].dz * r;
        if (Math.hypot(sp.x - x, sp.z - z) < 28) { this.linje = r === 0 ? this.linje : i; this.r = r; this.placer(); }
      }
    }
    if (this.mål !== null) {                        // kør: sæt farten op, og brems blødt før stationen
      const rest = Math.abs(this.mål - this.r), maks = 22, acc = 5;
      this.fart = rest < (this.fart * this.fart) / (2 * acc) + 0.5 ? Math.max(2, this.fart - acc * dt) : Math.min(maks, this.fart + acc * dt);
      const skridt = Math.min(rest, this.fart * dt);
      this.r += Math.sign(this.mål - this.r) * skridt;
      if (rest - skridt < 0.01) {
        this.r = this.mål; this.mål = null; this.fart = 0;
        this.s.lyd.togFløjt();
        this.s.besked(`🚉 ${this.stationNavn()}! Tryk på 🚪 for at stå af — eller på toget for at køre videre`, 5000);
        this.s.gem();
      }
      this.placer();
      if ((this.tjuk -= dt * this.fart) <= 0) { this.tjuk = 3; this.s.lyd.togKør(this.fart); }
    }
    for (const h of this.hjul) h.rotation.x += this.fart * dt / h.userData.r;   // hjulene triller (toget kører altid mod sin næse)
    const v = this.drivhjul[0].rotation.x;          // stængerne følger tappene på drivhjulene rundt
    for (const st of this.stænger) st.position.set(st.position.x, 0.5 + Math.cos(v) * 0.25, 0.15 + Math.sin(v) * 0.25);
    const nær = this.g.visible && !this.kører && this.g.position.distanceTo(sp) < 16;
    this.arm.rotation.z = nær ? 0.75 + Math.sin(tNu * 9) * 0.3 : 0.35;              // føreren vinker, når man kommer hen til toget
    this.ansigt.material.map = tNu % 4.3 < 0.15 ? this.ansigtLukket : this.ansigtÅben;   // og lokomotivet blinker
    this.røg.forEach(r => {                         // røg stiger op af skorstenen og blegner
      r.t = (r.t + dt * (0.5 + this.fart * 0.05)) % 1;
      r.m.visible = this.g.visible;
      r.m.position.set(Math.sin(r.t * 9 + tNu) * 0.2, 3.25 + r.t * 3, 1.95 - r.t * this.fart * 0.25);
      r.m.scale.setScalar(0.5 + r.t * 1.8);
      r.m.material.opacity = 0.85 * (1 - r.t * r.t);
    });
    this.g.visible = this.g.position.distanceTo(sp) < 200;
  }
}

// ---------- Luftballonen ----------
function byggBallon() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(3.2, 24, 16), p = geo.attributes.position, f = [], c = new THREE.Color();
  const striber = ["#e63946", "#ffd23f", "#3a86ff", "#ffffff", "#06d6a0", "#ff7eb6"];
  for (let i = 0; i < p.count; i++) {                // lodrette striber i regnbuens farver
    const a = Math.atan2(p.getZ(i), p.getX(i)), n = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 12) % striber.length;
    c.set(striber[n]); f.push(c.r, c.g, c.b);
    const y = p.getY(i); if (y < 0) p.setY(i, y * 1.25);                   // lidt spids forneden
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(f, 3));
  const hylster = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  hylster.position.y = 6.2; g.add(hylster);
  klods(g, 1.7, 1.0, 1.7, "#8a5a30", 0, 0.5, 0);                           // kurven
  klods(g, 1.8, 0.15, 1.8, "#6b4a2b", 0, 1.05, 0);
  for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {   // tovene op til ballonen
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 4), lam("#5a4a3a"));
    t.position.set(x * 1.1, 2.7, z * 1.1); t.rotation.set(z * 0.25, 0, -x * 0.25); g.add(t);
  }
  const flamme = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 10), new THREE.MeshBasicMaterial({ color: "#ffb020", transparent: true, opacity: 0.9 }));
  flamme.position.y = 2.2; flamme.visible = false; g.add(flamme);
  return { g, flamme };
}

export class Ballon {
  // s: { scene, verden, sp, lyd, besked, gem(), pos: [x, y, z] eller null }
  constructor(s) {
    this.s = s;
    const m = byggBallon(); Object.assign(this, m);
    s.scene.add(this.g);
    const p = s.pos || [HJEMSTED.ballon.x + 0.5, HJEMSTED.ballon.y, HJEMSTED.ballon.z + 0.5];
    this.pos = new THREE.Vector3(...p);
    this.vel = new THREE.Vector3();
    this.flyver = false; this.lander = false; this.brændTid = 0; this.t = 0;
  }
  get tilstand() { return [this.pos.x, this.pos.y, this.pos.z]; }
  rammer(ray) {
    if (this.flyver || !this.g.visible) return null;
    const h = ray.intersectObject(this.g, true)[0];
    return h && h.distance < 14 ? h.distance : null;
  }
  tryk() {                                          // stig i ballonen
    if (this.flyver) { this.brænd(); return; }
    this.flyver = true; this.lander = false; this.vel.set(0, 2, 0);
    this.brænd();
    this.s.besked("🎈 Du flyver i luftballonen! ⬆ = op · ⬇ = ned · styr med joysticket · 🚪 = land", 5000);
  }
  brænd() { this.brændTid = 0.8; this.s.lyd.brænder(); }
  stigUd() {
    if (!this.flyver) return false;
    if (!this.lander) { this.lander = true; this.s.besked("🎈 Ballonen lander…", 2000); }
    return true;
  }
  jord(x, z) { return this.s.verden.hentet(Math.floor(x), Math.floor(z)) ? this.s.verden.topY(Math.floor(x), Math.floor(z)) + 1 : this.pos.y; }
  // Barnet står i kurven: ballonen flytter det
  styrSpiller(dt, tast, yaw) {
    if (!this.flyver) return false;
    const frem = tast.frem - tast.tilbage, side = tast.hoejre - tast.venstre;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const mx = (fx * frem + rx * side) * 6, mz = (fz * frem + rz * side) * 6;
    this.vel.x += (mx - this.vel.x) * Math.min(1, dt * 1.5);
    this.vel.z += (mz - this.vel.z) * Math.min(1, dt * 1.5);
    if (this.lander) this.vel.y += (-2.5 - this.vel.y) * Math.min(1, dt * 2);
    else if (tast.hop || tast.op) { this.vel.y = Math.min(3.5, this.vel.y + dt * 5); if (this.brændTid <= 0) this.brænd(); }
    else if (tast.ned) this.vel.y = Math.max(-3, this.vel.y - dt * 5);
    else this.vel.y += (-0.25 - this.vel.y) * Math.min(1, dt);             // ellers daler den stille
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const v = this.s.verden, fri = (x, y, z) => !v.erFast(Math.floor(x), Math.floor(y), Math.floor(z)) && !v.erFast(Math.floor(x), Math.floor(y + 1), Math.floor(z));
    if (fri(nx, this.pos.y, this.pos.z)) this.pos.x = nx; else this.vel.x = 0;
    if (fri(this.pos.x, this.pos.y, nz)) this.pos.z = nz; else this.vel.z = 0;
    this.pos.y = Math.min(this.s.verden.BY - 2, this.pos.y + this.vel.y * dt);
    const bund = this.jord(this.pos.x, this.pos.z);
    if (this.pos.y <= bund) {                        // kurven står på jorden
      this.pos.y = bund; this.vel.y = Math.max(0, this.vel.y);
      if (this.lander) {                             // landet: stig ud ved siden af kurven
        this.flyver = this.lander = false; this.vel.set(0, 0, 0);
        const sp = this.s.sp;
        sp.pos.set(this.pos.x + 1.8, this.jord(this.pos.x + 1.8, this.pos.z) + 0.05, this.pos.z); sp.vel.set(0, 0, 0);
        this.s.besked("🎈 Godt landet!", 2000); this.s.gem();
        return false;
      }
    }
    const sp = this.s.sp;
    sp.pos.set(this.pos.x, this.pos.y + 1.1, this.pos.z); sp.vel.set(0, 0, 0); sp.jord = true;
    return true;
  }
  opdater(dt) {
    this.t += dt;
    this.brændTid = Math.max(0, this.brændTid - dt);
    this.flamme.visible = this.brændTid > 0;
    this.flamme.scale.setScalar(0.8 + Math.random() * 0.5);
    if (!this.flyver && this.s.verden.hentet(Math.floor(this.pos.x), Math.floor(this.pos.z))) this.pos.y = this.jord(this.pos.x, this.pos.z);
    this.g.position.set(this.pos.x, this.pos.y + (this.flyver ? Math.sin(this.t * 1.3) * 0.15 : 0), this.pos.z);
    this.g.rotation.z = this.flyver ? Math.sin(this.t * 0.9) * 0.04 : 0;
    this.g.visible = this.g.position.distanceTo(this.s.sp.pos) < 220;
  }
}
