// ===== Toget i Togland: et damplokomotiv og to åbne vogne, som dyrene kan køre med i =====
// Lokomotivet følger skinnerne felt for felt. Vognene kører bagefter i lokomotivets spor.
// Ved en endestation venter toget et øjeblik og kører så baglæns tilbage.
import * as THREE from "../byg-faelles/three.js";
import { figur, del } from "../byg-faelles/klods.js";
import { RETNING, MODSAT, punktPå, længde } from "./skinner.js";

// ---------- Modellerne (forrest = +x) ----------
const hjul = (x, z, r = 0.13) => ({ s: [r * 2, r * 2, 0.06], p: [x, r + 0.02, z], f: "#2d2738" });
function lokomotiv() {
  return figur([
    del(0.9, 0.1, 0.5, 0, 0.12, 0, "#2d2738"),                       // undervogn
    ...[-0.28, 0.02, 0.3].flatMap(x => [hjul(x, 0.27), hjul(x, -0.27)]),
    del(0.52, 0.36, 0.42, 0.14, 0.22, 0, "#e2453c"),                  // kedlen
    del(0.06, 0.38, 0.44, 0.42, 0.21, 0, "#2d2738"),
    del(0.1, 0.1, 0.1, 0.44, 0.44, 0, "#ffd23f"),                    // lygten
    del(0.12, 0.26, 0.12, 0.3, 0.58, 0, "#2d2738"), del(0.18, 0.06, 0.18, 0.3, 0.84, 0, "#2d2738"),   // skorstenen
    del(0.12, 0.1, 0.12, 0.06, 0.58, 0, "#ffd23f"),                  // damp-kuplen
    del(0.36, 0.5, 0.5, -0.26, 0.22, 0, "#3b82d6"),                   // førerhuset
    del(0.3, 0.18, 0.52, -0.26, 0.48, 0, "#9fd7f7"),
    del(0.46, 0.07, 0.6, -0.26, 0.72, 0, "#2d2738"),
    del(0.12, 0.08, 0.5, 0.5, 0.06, 0, "#ffd23f"),                   // kofangeren
    del(0.53, 0.04, 0.43, 0.14, 0.36, 0, "#ffd23f"),
  ]);
}
function vogn(farve) {
  return figur([
    del(0.8, 0.1, 0.5, 0, 0.12, 0, "#2d2738"),
    ...[-0.24, 0.24].flatMap(x => [hjul(x, 0.27, 0.11), hjul(x, -0.27, 0.11)]),
    del(0.8, 0.06, 0.54, 0, 0.22, 0, farve),
    del(0.8, 0.22, 0.05, 0, 0.28, 0.25, farve), del(0.8, 0.22, 0.05, 0, 0.28, -0.25, farve),
    del(0.05, 0.22, 0.54, 0.38, 0.28, 0, farve), del(0.05, 0.22, 0.54, -0.38, 0.28, 0, farve),
    del(0.82, 0.04, 0.06, 0, 0.5, 0.25, "#ffffff"), del(0.82, 0.04, 0.06, 0, 0.5, -0.25, "#ffffff"),
    del(0.1, 0.06, 0.06, 0.45, 0.14, 0, "#59606e"),
  ]);
}

// ---------- Selve toget ----------
// bane = { felt(i, j) → skinnefeltet eller null, midt(i, j) → midten i verdenen }
export function lavTog(scene, bane) {
  const biler = [lokomotiv(), vogn("#2fb85a"), vogn("#f5c518")];
  const AFSTAND = [0, 0.92, 1.78];                                    // hvor langt bag "hovedet" hver bil kører
  const pladser = [[], [new THREE.Vector3(0.12, 0.26, 0.11), new THREE.Vector3(-0.16, 0.26, -0.11)],
    [new THREE.Vector3(0.12, 0.26, 0.11), new THREE.Vector3(-0.16, 0.26, -0.11)]];
  const holder = biler.map(b => { const g = new THREE.Group(); g.add(b); scene.add(g); g.visible = false; return g; });

  const tog = {
    holder, pladser, kører: false, findes: false, fart: 1.7, pause: 0,
    hoved: null,                     // { i, j, ind, ud, t }
    spor: [],                        // hovedets vej: [{ p: Vector3, tilstand }] — nyeste sidst
    rækkefølge: [0, 1, 2],           // hvilken bil der er forrest (lokomotivet er forrest, indtil toget vender)
    baglæns: false,
    vedStation: null, vedVend: null, vedVæk: null,
  };

  // Sæt toget på skinnerne i et felt
  tog.sætPå = (i, j) => {
    const f = bane.felt(i, j);
    if (!f || !f.forb.length) return false;
    const [a, b] = f.forb;
    tog.hoved = b ? { i, j, ind: a, ud: b, t: 0.5 } : { i, j, ind: null, ud: a, t: 0 };
    tog.spor = []; tog.rækkefølge = [0, 1, 2]; tog.baglæns = false; tog.findes = true; tog.pause = 0;
    holder.forEach(h => { h.visible = true; });
    gemPunkt();
    stil();
    return true;
  };
  tog.fjern = () => { tog.findes = false; tog.kører = false; holder.forEach(h => { h.visible = false; }); };

  const tmp = new THREE.Vector3();
  function hovedPos(mål = new THREE.Vector3()) {
    const h = tog.hoved;
    return punktPå(h.ind, h.ud, h.t, mål).add(bane.midt(h.i, h.j));
  }
  function gemPunkt() {
    const p = hovedPos();
    const sidst = tog.spor.at(-1);
    if (!sidst || sidst.p.distanceTo(p) > 0.04) tog.spor.push({ p, tilstand: { ...tog.hoved } });
    if (tog.spor.length > 400) tog.spor.splice(0, tog.spor.length - 400);
  }

  // Find et punkt et stykke bag hovedet (målt langs sporet)
  function bagud(afstand, mål) {
    let rest = afstand, forrige = hovedPos(tmp.clone());
    for (let k = tog.spor.length - 1; k >= 0; k--) {
      const p = tog.spor[k].p, l = forrige.distanceTo(p);
      if (l >= rest) return { p: mål.copy(forrige).lerp(p, rest / Math.max(l, 1e-6)), k };
      rest -= l; forrige = p;
    }
    return { p: mål.copy(forrige), k: 0 };
  }

  // Kør videre ind i næste felt. Svarer false, hvis sporet slutter her
  function næsteFelt() {
    const h = tog.hoved;
    if (!h.ud) return false;
    const [dx, dz] = RETNING[h.ud], ni = h.i + dx, nj = h.j + dz;
    const n = bane.felt(ni, nj), ind = MODSAT[h.ud];
    if (!n || !n.forb.includes(ind)) return false;
    const ud = n.forb.find(r => r !== ind) || null;
    tog.hoved = { i: ni, j: nj, ind, ud, t: 0 };
    return true;
  }

  // Vend toget: den bageste vogn bliver forrest, og lokomotivet skubber baglæns
  function vend() {
    const hale = bagud(AFSTAND[2] + 0.4, new THREE.Vector3());
    const t = tog.spor[hale.k]?.tilstand;
    const nyVej = tog.spor.slice(hale.k).reverse();
    if (t && bane.felt(t.i, t.j)) {
      // gå baglæns gennem det felt, halen står i
      tog.hoved = { i: t.i, j: t.j, ind: t.ud, ud: t.ind, t: 1 - t.t };
    } else {
      const h = tog.hoved;
      tog.hoved = { ...h, ind: h.ud, ud: h.ind, t: 1 - h.t };
    }
    tog.spor = nyVej;
    tog.rækkefølge.reverse();
    tog.baglæns = !tog.baglæns;
    gemPunkt();
    tog.vedVend?.();
  }

  // ---------- Hvert billede: kør, og stil bilerne på sporet ----------
  tog.opdater = (dt) => {
    if (!tog.findes) return;
    if (!bane.felt(tog.hoved.i, tog.hoved.j)) { tog.fjern(); tog.vedVæk?.(); return; }   // skinnerne blev fjernet
    if (tog.kører) {
      if (tog.pause > 0) tog.pause -= dt;
      else {
        let s = tog.fart * dt;
        for (let sikker = 0; s > 0 && sikker < 8; sikker++) {
          const h = tog.hoved, l = Math.max(0.01, længde(h.ind, h.ud));
          const før = h.t;
          if (h.t + s / l < 1) { h.t += s / l; s = 0; }
          else { s -= (1 - h.t) * l; h.t = 1; }
          // midt på en station: stop og lad dyrene hoppe af og på
          const f = bane.felt(h.i, h.j);
          if (f?.station && før < 0.5 && h.t >= 0.5 && h.ud && h.ind) {
            tog.pause = 2.6; gemPunkt(); tog.vedStation?.(h.i, h.j); s = 0; break;
          }
          if (h.t >= 1 && !næsteFelt()) { tog.pause = 0.8; vend(); s = 0; break; }
          gemPunkt();
        }
      }
    }
    stil();
  };

  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function stil() {
    tog.rækkefølge.forEach((bil, plads) => {
      const d = AFSTAND[plads];
      bagud(d, a);
      bagud(d + 0.25, b);
      const g = holder[bil];
      g.position.copy(a).y += 0.13;
      if (a.distanceToSquared(b) > 1e-6) {
        let v = Math.atan2(-(a.z - b.z), a.x - b.x);
        if (tog.baglæns) v += Math.PI;
        // drej blødt, så vognene ikke hakker i svingene
        let dv = v - g.rotation.y;
        dv = ((dv + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        g.rotation.y += dv * 0.5;
      }
    });
  }

  // Hvor sidder skorstenen lige nu (til røgen)?
  tog.skorsten = () => holder[0].localToWorld(new THREE.Vector3(0.3, 0.95, 0));
  return tog;
}
