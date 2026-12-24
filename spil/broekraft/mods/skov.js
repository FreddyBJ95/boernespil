// ===== Mod: Skyggeskoven =====
// En ny verden: en stor, tåget skov med høje, mørke træer. Øjne lyser mellem stammerne og forsvinder, når man kommer
// tæt på. Varulve, edderkopper og flagermus jager en — og inde i skoven ligger heksens hytte med hendes gryde.
import * as THREE from "../three.js";
import { Væsner } from "./vaesner.js";

const hytte = (BX, BZ) => [Math.floor(BX / 2) + 20, Math.floor(BZ / 2) - 16];
export const verdener = [{
  id: "skov", navn: "Skyggeskoven", ikon: "🌲", tekst: "En tåget skov, hvor øjne lyser mellem træerne, og varulve hyler. Find heksens hytte!",
  himmel: ["#03080a", "#16261e"], tåge: [5, 36], hav: null, sol: "#f4f0d0", solStr: 56, stjerner: true, skyer: null,
  lys: ["#8aa8a0", "#1a2a24", 1.25, 0.55], stemning: "uhyggelig", tyngde: 28, størrelse: [128, 48, 128],
  dyr: ["ko"], antal: 0, point: true, egneMonstre: true, altidNat: true,
  hotbar: ["Fakkel", "Lanterne", "Mørke planker", "Mørk stamme", "Ildsted", "v:vand", "v:tænder", "TNT", "Seng"],
  vis: ["Mørk stamme", "Glødesvamp", "Spindelvæv"],
  hent: ["Planter mørke træer…", "Lægger tågen ud…", "Tænder øjnene mellem stammerne…", "Varulvene vågner…"],
  generer(a) {
    const { R, støj, ID, BX, BZ, top } = a, cx = BX / 2, cz = BZ / 2;
    a.terræn((x, z) => Math.round(11 + støj(x / 22, z / 22) * 5 + støj(x / 7 + 20, z / 7) * 1.5),
      (x, z, y, h) => (y === 0 ? ID.Bundsten : y < h - 3 ? ID.Sten : y < h ? ID.Jord : støj(x / 5, z / 5 + 9) > 0.25 ? ID.Mos : ID["Mørkt græs"]));
    const jord = id => id === ID["Mørkt græs"] || id === ID.Mos;
    const [hx, hz] = hytte(BX, BZ);
    const fri = (x, z) => a.nærStart(x, z, 5) || (Math.abs(x - hx) < 7 && Math.abs(z - hz) < 7);
    // de høje træer: en mørk stamme og en tæt krone
    for (let n = 0; n < a.antal(240); n++) {
      const x = 3 + Math.floor(R() * (BX - 6)), z = 3 + Math.floor(R() * (BZ - 6)), h = top[x + z * BX];
      if (!jord(a.hent(x, h, z)) || a.hent(x, h + 1, z) !== 0 || fri(x, z)) continue;
      const hs = 7 + Math.floor(R() * 6), r = 2 + (R() < 0.4 ? 1 : 0);
      for (let y = 1; y <= hs; y++) a.sæt(x, h + y, z, ID["Mørk stamme"]);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (let dy = -1; dy <= 2; dy++) {
        const d = Math.hypot(dx, dz) + Math.abs(dy) * 0.8;
        if (d > r + 0.3 || (d > r - 0.6 && R() < 0.35) || a.hent(x + dx, h + hs + dy, z + dz) !== 0) continue;
        a.sæt(x + dx, h + hs + dy, z + dz, ID.Granblade);
      }
      if (R() < 0.3) a.sæt(x + (R() < 0.5 ? 1 : -1), h + 2 + Math.floor(R() * 3), z, ID.Spindelvæv);
    }
    // heksens hytte: skæve planker, et spidst tag, en gryde, bøger og en lanterne
    const g = top[hx + hz * BX];
    for (let x = hx - 3; x <= hx + 3; x++) for (let z = hz - 3; z <= hz + 3; z++) {
      for (let y = top[x + z * BX] + 1; y <= g + 8; y++) a.sæt(x, y, z, 0);
      for (let y = top[x + z * BX]; y <= g; y++) a.sæt(x, y, z, ID["Mørke planker"]);
      const kant = Math.abs(x - hx) === 3 || Math.abs(z - hz) === 3;
      if (kant) for (let y = g + 1; y <= g + 4; y++) a.sæt(x, y, z, R() < 0.15 ? ID["Mørk stamme"] : ID["Mørke planker"]);
    }
    for (let k = 0; k <= 3; k++) for (let x = hx - 4 + k; x <= hx + 4 - k; x++) for (let z = hz - 4 + k; z <= hz + 4 - k; z++) a.sæt(x, g + 5 + k, z, ID.Tagsten);
    a.sæt(hx, g + 1, hz + 3, 0); a.sæt(hx, g + 2, hz + 3, 0);                                    // døren
    a.sæt(hx - 3, g + 2, hz, ID["Grønt glas"]); a.sæt(hx + 3, g + 2, hz, ID["Grønt glas"]);
    a.sæt(hx, g + 1, hz - 1, ID.Heksegryde); a.sæt(hx + 2, g + 1, hz - 2, ID.Bogreol); a.sæt(hx + 2, g + 2, hz - 2, ID.Bogreol);
    a.sæt(hx - 2, g + 4, hz - 2, ID.Lanterne); a.sæt(hx - 2, g + 1, hz + 1, ID.Græskar); a.sæt(hx + 2, g + 4, hz + 2, ID.Spindelvæv);
    a.sæt(hx - 1, g + 1, hz + 5, ID.Lygtemand); a.sæt(hx + 1, g + 1, hz + 5, ID.Lygtemand);
    // en stenring med en rød krystal, lysende svampe og gamle gravsten
    const sx = Math.floor(cx) - 24, sz = Math.floor(cz) + 18;
    for (let i = 0; i < 8; i++) { const x = sx + Math.round(Math.cos(i / 8 * Math.PI * 2) * 4), z = sz + Math.round(Math.sin(i / 8 * Math.PI * 2) * 4), h = top[x + z * BX]; a.sæt(x, h + 1, z, ID.Mosbrosten); if (i % 2) a.sæt(x, h + 2, z, ID.Mosbrosten); }
    a.sæt(sx, top[sx + sz * BX] + 1, sz, ID["Rød krystal"]);
    a.pynt(a.antal(110), ID.Glødesvamp, [ID["Mørkt græs"], ID.Mos]);
    a.pynt(a.antal(60), () => (R() < 0.6 ? ID["Lille svamp"] : ID.Bregne), [ID["Mørkt græs"], ID.Mos]);
    a.pynt(a.antal(14), ID.Gravsten, [ID["Mørkt græs"]]);
  },
}];

export function start(api) {
  if (api.cfg.id !== "skov") return null;
  const flok = Væsner.til(api), { scene, sp, verden, besked, Lyd, VX, VZ } = api;
  flok.regel({ id: "skov", maks: 6, hver: 6, hvornår: () => true, typer: () => ["edderkop", "flagermus", "flagermus", "varulv"] });
  // Øjnene mellem træerne: to små lys, der ser på en — og slukker, når man kommer for tæt på
  const geo = new THREE.PlaneGeometry(0.16, 0.1), FARVER = ["#ffd020", "#ff3020", "#8aff5a"];
  const øjne = Array.from({ length: 12 }, (_, i) => {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: FARVER[i % 3], fog: false, transparent: true });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(geo, mat); m.position.x = s * 0.17; g.add(m); }
    scene.add(g);
    return { g, mat, t: 0, blink: Math.random() * 5 };
  });
  function flyt(ø) {
    const a = Math.random() * Math.PI * 2, r = 13 + Math.random() * 14, x = Math.floor(sp.pos.x + Math.cos(a) * r), z = Math.floor(sp.pos.z + Math.sin(a) * r);
    if (!verden.inde(x, 1, z)) { ø.g.visible = false; ø.t = 1; return; }
    let y = Math.floor(sp.pos.y) + 6; while (y > 1 && !verden.erFast(x, y - 1, z)) y--;       // ned til jorden under trækronerne
    ø.g.position.set(x + 0.5, y + 0.6 + Math.random() * 1.4, z + 0.5); ø.g.visible = true; ø.t = 8 + Math.random() * 14;
  }
  const [hx, hz] = hytte(VX, VZ);
  let heksT = 0, sagt = false, hylT = 12;
  return {
    opdater(dt, tid) {
      if (!sagt && api.iGang()) { sagt = true; setTimeout(() => besked("🌲 Hold dig til lyset … og find heksens hytte inde i skoven. Fakler holder mørket væk!", 6000), 9000); }
      for (const ø of øjne) {
        const d = ø.g.position.distanceTo(sp.pos);
        if ((ø.t -= dt) <= 0 || d > 34) flyt(ø);
        else if (d < 7 && ø.g.visible) { ø.g.visible = false; ø.t = 1.5 + Math.random() * 3; if (Math.random() < 0.4) Lyd.modLyd("knurr", d); }
        ø.g.lookAt(sp.pos.x, sp.pos.y + 1.5, sp.pos.z);
        ø.mat.opacity = Math.sin(tid * 0.9 + ø.blink) > 0.96 ? 0 : 1;                           // de blinker en gang imellem
      }
      if ((hylT -= dt) <= 0) { hylT = 30 + Math.random() * 40; Lyd.modLyd("hyl", 14); }
      // heksen passer på sin hytte (hun kommer igen et stykke tid efter, hun er blevet besejret)
      if ((heksT -= dt) <= 0 && Math.hypot(sp.pos.x - hx, sp.pos.z - hz) < 26 && !flok.alle.some(v => v.art.id === "heks")) {
        heksT = 90; flok.lav("heks", hx + 0.5, verden.topY(hx, hz + 6) + 1, hz + 6.5, { regel: "heks" }); Lyd.modLyd("latter", 10);
      }
    },
  };
}
