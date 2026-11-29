// ===== Røg i Broekraft =====
// Røg fra ild, bål (ildsteder), fakler og stearinlys. Røgen er bløde skyer, der stiger op og bliver større og mere
// gennemsigtige, mens de forsvinder. Den kan ikke gå gennem blokke (men godt gennem blade og planter):
//  · under et loft breder den sig og bliver hængende — laver man bål i en hule, bliver loftet tåget af røg
//  · er der et hul opad lige i nærheden — fx en skorsten — søger røgen derhen og stiger ud af det
// Lyset farver røgen: dagslyset, når der er himmel over, og lamper, bål og lava tæt på (en blå lampe lyser røgen blå),
// og kigger man mod solen gennem røgen, lyser den op (shaderen står i grafik.js).
// Det er billigt: højst 320 skyer, der tegnes på én gang, og lyset regnes kun nogle få steder ad gangen.

import * as THREE from "./three.js";
import { BLOKKE } from "./blokke.js";
import { lavRøgMat } from "./grafik.js";

const MAKS = 320;
// Røgen kan gå gennem luft, planter, væsker, portaler og blade
const GENNEM = BLOKKE.map(b => !b || !!b.kryds || !!b.væske || !!b.portal || /blade$/i.test(b.navn));
// Hvad der ryger: skyer i sekundet, størrelse, levetid, hvor grå røgen er, hvor højt i blokken den starter,
// og om den bliver hængende under et loft (kun den tykke røg fra ild og bål)
const KILDER = {
  ild: { pr: 1.6, str: 0.75, liv: 7, grå: 0.28, y: 1.0, hæng: true },
  ildsted: { pr: 2.6, str: 0.7, liv: 8, grå: 0.3, y: 0.75, hæng: true },
  fakkel: { pr: 0.22, str: 0.26, liv: 3.5, grå: 0.5, y: 0.95, hæng: false },
  stearinlys: { pr: 0.15, str: 0.16, liv: 2.5, grå: 0.6, y: 0.8, hæng: false },
};
const VIND = [0.35, 0.15];                                         // udenfor driver røgen lidt med vinden
const NABOER = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const blødt = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

export class Røg {
  // scene: hvor røgen vises · verden: blokkene · U: shader-værdierne (dagslyset, tågen og solen)
  constructor(scene, verden, U) {
    Object.assign(this, { verden, U, skyer: [], tid: 0, kildeT: 0, ryddeT: 0 });
    this.lysCache = new Map();                                     // celle → lyset der (regnes kun hvert halve sekund)
    this.vejCache = new Map();                                     // celle under et loft → vejen op (eller null)
    const plan = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.setIndex(plan.index); g.setAttribute("position", plan.attributes.position); g.setAttribute("uv", plan.attributes.uv);
    const attr = n => new THREE.InstancedBufferAttribute(new Float32Array(MAKS * n), n).setUsage(THREE.DynamicDrawUsage);
    this.P = attr(3); this.D = attr(4); this.L = attr(4);
    g.setAttribute("iPos", this.P); g.setAttribute("iData", this.D); g.setAttribute("iLys", this.L);
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, lavRøgMat(U));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;                                     // efter vandet og glasset
    scene.add(this.mesh);
  }

  // Kan røgen være i punktet? (uden for verdenen foroven er der altid plads)
  fri(x, y, z) {
    const iy = Math.floor(y);
    if (iy >= this.verden.BY) return true;
    if (iy < 0) return false;
    return GENNEM[this.verden.hent(Math.floor(x), iy, Math.floor(z))];
  }

  // Det, der ryger, i klumperne omkring en: ild fra simuleringen, og bål, fakler og stearinlys
  findKilder(px, pz, dt) {
    const v = this.verden, cx = Math.floor(px) >> 4, cz = Math.floor(pz) >> 4, CY = v.BY >> 4;
    const måske = (x, y, z, k) => {
      if (Math.abs(x - px) > 40 || Math.abs(z - pz) > 40 || Math.random() >= k.pr * dt) return;
      this.ny(x + 0.5 + (Math.random() - 0.5) * 0.3, y + k.y, z + 0.5 + (Math.random() - 0.5) * 0.3, k);
    };
    for (let i = cx - 2; i <= cx + 2; i++) for (let k = cz - 2; k <= cz + 2; k++) for (let j = 0; j < CY; j++) {
      const nøgle = `${i},${j},${k}`, g = v.gløder.get(nøgle), l = v.kilder?.get(nøgle);
      if (g?.ild.length) for (const [x, y, z] of g.ild) måske(x, y, z, KILDER.ild);
      if (l) for (let q = 0; q < l.length; q += 4) { const f = KILDER[BLOKKE[l[q + 3]]?.form]; if (f) måske(l[q], l[q + 1], l[q + 2], f); }
    }
  }

  // En ny røgsky (er der for mange, forsvinder den ældste)
  ny(x, y, z, k) {
    if (this.skyer.length >= MAKS) this.skyer.shift();
    const r = () => Math.random() - 0.5;
    this.skyer.push({
      x, y, z, vx: r() * 0.2, vy: 0.5, vz: r() * 0.2, alder: 0, liv: k.liv * (0.8 + Math.random() * 0.4),
      str: k.str * (0.8 + Math.random() * 0.4), grå: k.grå + Math.random() * 0.06, hæng: k.hæng,
      drej: Math.random() * 6.3, drejFart: r() * 0.6, frø: Math.random(), loft: false, vej: null, vejT: 0, lysT: 0,
      mål: [1, 1, 0, 0, 0], lys: null,
    });
  }

  // Er der en vej op i nærheden af en sky under et loft? Søg gennem luften under loftet (højst 6 blokke væk)
  // efter et sted med åbent to blokke opad — et rigtigt hul som en skorsten, ikke bare en lille fordybning.
  vejUd(x, y, z) {
    const nøgle = `${x},${y},${z}`, gemt = this.vejCache.get(nøgle);
    if (gemt && this.tid - gemt.t < 2) return gemt.vej;
    const set = new Set([`${x},${z}`]), kø = [[x, z, 0]];
    let vej = null;
    for (let i = 0; i < kø.length; i++) {
      const [a, b, d] = kø[i];
      if (d > 0 && this.fri(a + 0.5, y + 1.5, b + 0.5) && this.fri(a + 0.5, y + 2.5, b + 0.5)) { vej = [a + 0.5, b + 0.5]; break; }
      if (d >= 6) continue;
      for (const [da, db] of NABOER) {
        const na = a + da, nb = b + db, k = `${na},${nb}`;
        if (set.has(k) || !this.fri(na + 0.5, y + 0.5, nb + 0.5)) continue;
        set.add(k); kø.push([na, nb, d + 1]);
      }
    }
    this.vejCache.set(nøgle, { vej, t: this.tid });
    return vej;
  }

  // Lyset i en celle: [himmel, sol, r, g, b] fra verdenen (huskes et halvt sekund — skyer i samme celle deler det)
  lysVed(x, y, z, nye) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), nøgle = `${ix},${iy},${iz}`, gemt = this.lysCache.get(nøgle);
    if (gemt && this.tid - gemt.t < 0.5) return gemt.l;
    if (nye.n <= 0) return gemt?.l || null;                        // for mange nye i dette billede — vent til næste
    nye.n--;
    const v = this.verden;
    let l;
    if (v.lysHer) l = Array.from(v.lysHer(ix + 0.5, iy + 0.5, iz + 0.5));
    else { const top = v.topY ? v.topY(ix, iz) : -1; l = iy > top ? [1, 1, 0, 0, 0] : [0.15, 0, 0, 0, 0]; }
    this.lysCache.set(nøgle, { l, t: this.tid });
    return l;
  }

  // Flyt en sky: den stiger, driver, bliver under lofter og finder vej op gennem skorstene
  flyt(s, dt) {
    const r = Math.min(0.42, s.str * 0.35), t = s.alder / s.liv;
    s.vy += (1.25 - 0.6 * t - s.vy) * Math.min(1, dt * 2);         // frisk røg stiger hurtigt, gammel langsommere
    const ude = s.mål[0], rnd = () => Math.random() - 0.5;
    s.vx += (rnd() * 0.8 + VIND[0] * ude) * dt; s.vz += (rnd() * 0.8 + VIND[1] * ude) * dt;
    if (s.vej) {                                                   // en vej op: søg derhen
      const dx = s.vej[0] - s.x, dz = s.vej[1] - s.z, l = Math.hypot(dx, dz) || 1;
      s.vx += (dx / l) * dt * 3.2; s.vz += (dz / l) * dt * 3.2;
    }
    // op — eller ind under loftet
    const ny = s.y + s.vy * dt;
    if (this.fri(s.x, ny + r, s.z)) { s.y = ny; s.loft = false; s.vej = null; }
    else {
      s.y = Math.min(s.y, Math.floor(ny + r) - r - 0.01);
      s.vy = 0;
      if (!s.loft) {                                                // lige ramt loftet: den flyder ud til en tilfældig side
        const v = Math.random() * Math.PI * 2, f = 0.5 + Math.random() * 0.6;
        s.vx += Math.cos(v) * f; s.vz += Math.sin(v) * f;
      }
      s.loft = true;
      if ((s.vejT -= dt) <= 0) { s.vejT = 0.5; s.vej = this.vejUd(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z)); }
      if (!s.vej) {                                                 // ingen vej ud: røgen breder sig og bliver hængende
        s.vx += rnd() * dt * 1.2; s.vz += rnd() * dt * 1.2;
        if (s.hæng) s.liv = Math.min(26, s.liv + dt * 0.85);
      }
    }
    const dæmp = Math.exp(-dt * (s.vej ? 2.5 : s.loft ? 0.35 : 1.2));   // under loftet glider den langt
    s.vx *= dæmp; s.vz *= dæmp;
    // til siderne (men ikke ind i en væg — der vender den om)
    const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt;
    if (this.fri(nx + Math.sign(s.vx) * r, s.y, s.z)) s.x = nx; else s.vx *= -0.6;
    if (this.fri(s.x, s.y, nz + Math.sign(s.vz) * r)) s.z = nz; else s.vz *= -0.6;
    s.drej += s.drejFart * dt;
  }

  // Hvert billede: ny røg fra kilderne, flyt skyerne, farv dem efter lyset, og læg det hele i grafikken
  opdater(dt, kamera) {
    this.tid += dt;
    if ((this.kildeT -= dt) <= 0) { this.kildeT = 0.1; this.findKilder(kamera.x, kamera.z, 0.1); }
    if ((this.ryddeT -= dt) <= 0) { this.ryddeT = 6; this.vejCache.clear(); this.lysCache.clear(); }
    const U = this.U, hl = U.uHimmelLys.value, sl = U.uSolLys.value, bl = U.uBlokLys.value, nye = { n: 8 };
    const P = this.P.array, D = this.D.array, L = this.L.array;
    let n = 0;
    for (let i = 0; i < this.skyer.length; i++) {
      const s = this.skyer[i];
      s.alder += dt * (s.hæng && s.mål[0] < 0.5 ? 0.35 : 1);        // inde (i et hus, en skorsten, en hule) holder røgen længere
      if (s.alder >= s.liv || !this.fri(s.x, s.y, s.z)) continue;   // væk: for gammel, eller en blok er sat, hvor den er
      this.flyt(s, dt);
      if ((s.lysT -= dt) <= 0) { const l = this.lysVed(s.x, s.y, s.z, nye); if (l) { s.mål = l; s.lysT = 0.3 + Math.random() * 0.2; } }
      // farven: røgen bliver lysere med alderen · dagslyset efter himmel og sol · og lys fra lamper og bål tæt på,
      // som røgen spreder, så den gløder i lysets farve (en blå lampe giver en blå glorie i røgen)
      const [h, so, lr, lg, lb] = s.mål, t = s.alder / s.liv, grå = s.grå + 0.2 * t, dag = 0.05 + 0.95 * h, m = 0.3 + 0.5 * so;
      const spred = 0.2, lys = Math.max(lr, lg, lb), k = lys > 1 ? 1 / lys : 1;   // (helt tæt på et bål bliver den ikke hvid)
      const mål = [
        grå * (hl.r + (sl.r - hl.r) * m) * dag + spred * bl.r * lr * k, grå * (hl.g + (sl.g - hl.g) * m) * dag + spred * bl.g * lg * k,
        grå * (hl.b + (sl.b - hl.b) * m) * dag + spred * bl.b * lb * k,
      ];
      if (!s.lys) s.lys = mål;
      else for (let k = 0; k < 3; k++) s.lys[k] += (mål[k] - s.lys[k]) * Math.min(1, dt * 4);
      // størrelse og gennemsigtighed: den vokser og falmer — under et loft er den lidt tyndere og bredere
      const str = Math.min(s.loft ? 2.1 : 1.9, s.str * (1 + 1.4 * Math.min(1, s.alder / 4)));
      const alfa = (s.loft ? 0.36 : 0.48) * Math.min(1, s.alder / 0.5) * (1 - blødt(0.55, 1, t));
      P[n * 3] = s.x; P[n * 3 + 1] = s.y; P[n * 3 + 2] = s.z;
      D[n * 4] = str; D[n * 4 + 1] = alfa; D[n * 4 + 2] = s.drej; D[n * 4 + 3] = s.frø;
      L[n * 4] = s.lys[0]; L[n * 4 + 1] = s.lys[1]; L[n * 4 + 2] = s.lys[2]; L[n * 4 + 3] = so * h;
      this.skyer[n++] = s;
    }
    this.skyer.length = n;
    this.mesh.geometry.instanceCount = n;
    if (n) { this.P.needsUpdate = true; this.D.needsUpdate = true; this.L.needsUpdate = true; }
  }
}
