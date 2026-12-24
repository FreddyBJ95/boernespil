// ===== Mod: Det hjemsøgte slot =====
// En ny verden: et mørkt slot med fire tårne, en borggård med gravsten, en stor sal med trone — og en kælder med skatte.
// Spøgelserne svæver gennem væggene, og skeletterne skyder med bue. Find trappen i salen, og hent skatten i kælderen!
import { Væsner } from "./vaesner.js";

export const verdener = [{
  id: "slot", navn: "Det hjemsøgte slot", ikon: "🏰", tekst: "Et mørkt slot med spøgelser, skeletter og en skat i kælderen. Tør du gå ind?",
  himmel: ["#0c0c20", "#3a3560"], tåge: [14, 60], hav: null, sol: "#e8ecff", solStr: 46, stjerner: true, skyer: "#3a3a55",
  lys: ["#a8b0e0", "#28283e", 1.5, 0.7], stemning: "uhyggelig", tyngde: 28, størrelse: [96, 48, 96], startYaw: 0,
  dyr: ["ko"], antal: 0, point: true, egneMonstre: true, altidNat: true,
  hotbar: ["Stenmursten", "Fakkel", "Lanterne", "Mørke planker", "Trædør", "v:vand", "v:tænder", "TNT", "Seng"],
  vis: ["Stenmursten", "Gravsten", "Skattekiste"],
  hent: ["Bygger tårne…", "Hænger spindelvæv op…", "Gemmer skatten i kælderen…", "Vækker spøgelserne… uuuh!"],
  generer(a) {
    const { R, støj, ID, BX, BZ, top } = a, G = 12, cx = BX / 2;
    const flad = (x, z) => Math.max(0, Math.min(1, (Math.max(Math.abs(x - cx) - 26, z - 60, 4 - z)) / 9));      // 0 på slotsgrunden, 1 ude i bakkerne
    a.terræn((x, z) => Math.round(G + flad(x, z) * (støj(x / 18, z / 18) * 7 + støj(x / 6, z / 6 + 40) * 2 - 1)),
      (x, z, y, h) => (y === 0 ? ID.Bundsten : y < h - 3 ? ID.Sten : y < h ? ID.Jord : ID["Mørkt græs"]));
    const mur = () => (R() < 0.12 ? ID.Mosbrosten : R() < 0.1 ? ID.Brosten : ID.Stenmursten);
    const boks = (x0, y0, z0, x1, y1, z1, id) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) a.sæt(x, y, z, typeof id === "function" ? id(x, y, z) : id); };
    // fire vægge med takker på toppen
    const vægge = (x0, z0, x1, z1, y0, y1, id, tyk = 1) => {
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        if (x - x0 >= tyk && x1 - x >= tyk && z - z0 >= tyk && z1 - z >= tyk) continue;
        for (let y = y0; y <= y1; y++) a.sæt(x, y, z, id());
        if ((x + z) % 2 === 0) a.sæt(x, y1 + 1, z, id());
      }
    };
    const X0 = 30, X1 = 66, Z0 = 12, Z1 = 42;
    boks(X0, G, Z0, X1, G, Z1, () => (R() < 0.2 ? ID.Mosbrosten : ID.Brosten));                // borggårdens brosten
    vægge(X0, Z0, X1, Z1, G + 1, G + 7, mur, 2);
    boks(46, G + 1, Z1 - 1, 50, G + 5, Z1, 0);                                                 // porten
    for (let z = Z1 + 1; z <= 54; z++) for (let x = 47; x <= 49; x++) a.sæt(x, G, z, R() < 0.3 ? ID.Grus : ID.Brosten);   // stien op til porten
    for (const x of [45, 51]) { a.sæt(x, G + 1, Z1 + 1, ID.Brosten); a.sæt(x, G + 2, Z1 + 1, ID.Fakkel); }
    // de fire tårne med spidse tage og røde lys i vinduerne
    for (const [tx, tz] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]]) {
      boks(tx - 3, G + 1, tz - 3, tx + 3, G + 14, tz + 3, mur);
      vægge(tx - 3, tz - 3, tx + 3, tz + 3, G + 15, G + 15, mur);
      for (let k = 0; k < 4; k++) boks(tx - 3 + k, G + 16 + k, tz - 3 + k, tx + 3 - k, G + 16 + k, tz + 3 - k, ID.Tagsten);
      for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) a.sæt(tx + Math.sign(dx) * 3, G + 11, tz + Math.sign(dz) * 3, ID["Rød lampe"]);
    }
    // den store sal
    const HX0 = 36, HX1 = 60, HZ0 = 14, HZ1 = 30, T = G + 11;
    boks(HX0, G, HZ0, HX1, G, HZ1, ID["Mørke planker"]);
    vægge(HX0, HZ0, HX1, HZ1, G + 1, T - 1, mur);
    boks(HX0, T, HZ0, HX1, T, HZ1, ID["Mørke planker"]);                                       // loftet
    vægge(HX0, HZ0, HX1, HZ1, T + 1, T + 1, mur);
    for (const x of [47, 48]) { a.sæt(x, G + 1, HZ1, ID.Trædør); a.sæt(x, G + 2, HZ1, ID.Trædør); }   // døren ud til gården
    for (let z = HZ0 + 3; z < HZ1; z += 4) for (const x of [HX0, HX1]) boks(x, G + 4, z, x, G + 6, z, ID["Lilla glas"]);
    boks(47, G, HZ0 + 2, 48, G, HZ1 - 1, ID["Rød uld"]);                                       // den røde løber
    for (const z of [18, 22, 26]) for (const x of [42, 54]) {
      boks(x, G + 1, z, x, T - 1, z, ID["Mørk stamme"]);
      a.sæt(x + (x < 48 ? 1 : -1), G + 1, z, ID.Brosten); a.sæt(x + (x < 48 ? 1 : -1), G + 2, z, ID.Stearinlys);
    }
    for (const z of [18, 24]) for (const x of [45, 51]) a.sæt(x, T - 1, z, ID.Lanterne);
    boks(47, G + 1, HZ0 + 1, 48, G + 3, HZ0 + 1, ID.Guld); boks(47, G + 1, HZ0 + 2, 48, G + 1, HZ0 + 2, ID["Rød uld"]);   // tronen
    boks(HX0 + 1, G + 1, HZ0 + 2, HX0 + 1, G + 3, HZ0 + 8, ID.Bogreol);
    for (const [x, z] of [[HX0 + 1, HZ0 + 1], [HX1 - 1, HZ0 + 1], [HX0 + 1, HZ1 - 1], [HX1 - 1, HZ1 - 1]]) { a.sæt(x, T - 1, z, ID.Spindelvæv); a.sæt(x, T - 2, z, ID.Spindelvæv); }
    // kælderen under salen: skattekister, guld og gamle grave
    const KY = 5;
    boks(39, KY, 16, 59, KY, 28, ID.Brosten); boks(40, KY + 1, 17, 58, KY + 4, 27, 0); boks(39, KY + 5, 16, 59, KY + 5, 28, mur);
    for (const z of [20, 22, 24]) { a.sæt(41, KY + 1, z, ID.Skattekiste); a.sæt(42, KY + 1, z + 1, ID.Guld); }
    a.sæt(43, KY + 1, 21, ID.Diamant); a.sæt(41, KY + 2, 23, ID.Guld);
    for (const x of [46, 50, 54]) { boks(x, KY + 1, 18, x, KY + 1, 19, ID.Gravsten); a.sæt(x, KY + 1, 26, ID.Gravsten); a.sæt(x + 1, KY + 4, 17, ID.Spindelvæv); }
    for (const [x, z] of [[44, 17], [52, 27], [57, 17], [44, 27]]) a.sæt(x, KY + 1, z, ID.Fakkel);
    // trappen fra salen ned i kælderen (i hjørnet mod øst)
    for (let k = 0; k <= 6; k++) {
      const z = 28 - k;
      boks(57, G - k, z, 58, G, z, 0);
      boks(57, G - 1 - k, z, 58, G - 1 - k, z, ID.Brosten);
    }
    a.sæt(56, G + 1, 29, ID.Brosten); a.sæt(56, G + 2, 29, ID.Fakkel);
    // borggården: gravsten, et dødt træ og lygtemænd
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (R() < 0.85) a.sæt(34 + i * 2, G + 1, 34 + j * 3, ID.Gravsten);
    for (let y = 1; y <= 5; y++) a.sæt(60, G + y, 36, ID["Død stamme"]);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) { a.sæt(60 + dx, G + 4, 36 + dz, ID["Død stamme"]); a.sæt(60 + dx * 2, G + 5, 36 + dz * 2, ID["Død stamme"]); }
    a.sæt(61, G + 2, 37, ID.Spindelvæv); a.sæt(55, G + 1, 39, ID.Lygtemand); a.sæt(40, G + 1, 40, ID.Lygtemand);
    // uden for murene: døde træer, græskar og små svampe
    for (let n = 0; n < 40; n++) {
      const x = 3 + Math.floor(R() * (BX - 6)), z = 3 + Math.floor(R() * (BZ - 6)), h = top[x + z * BX];
      if (a.hent(x, h, z) !== ID["Mørkt græs"] || a.hent(x, h + 1, z) !== 0 || a.nærStart(x, z, 5)) continue;
      const hs = 4 + Math.floor(R() * 4);
      for (let y = 1; y <= hs; y++) a.sæt(x, h + y, z, ID["Død stamme"]);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (R() < 0.5) { a.sæt(x + dx, h + hs - 1, z + dz, ID["Død stamme"]); if (R() < 0.4) a.sæt(x + dx, h + hs - 2, z + dz, ID.Spindelvæv); }
    }
    a.pynt(a.antal(18), () => (R() < 0.4 ? ID.Græskar : R() < 0.5 ? ID.Lygtemand : ID.Gravsten), [ID["Mørkt græs"]]);
    a.pynt(a.antal(24), ID["Lille svamp"], [ID["Mørkt græs"]]);
  },
}];

export function start(api) {
  if (api.cfg.id !== "slot") return null;
  const flok = Væsner.til(api), { besked, Lyd, sp } = api;
  flok.regel({ id: "slot", maks: 7, hver: 5, inde: 0.55, hvornår: () => true, typer: () => ["spøgelse", "spøgelse", "skelet", "zombie"] });
  let sagt = false, hylT = 20;
  return {
    opdater(dt) {
      if (!sagt && api.iGang()) { sagt = true; setTimeout(() => besked("🏰 Find trappen i den store sal — skatten ligger i kælderen. Pas på spøgelserne!", 6000), 9000); }
      if ((hylT -= dt) <= 0) { hylT = 25 + Math.random() * 30; Lyd.modLyd("skrig", 16); }       // et spøgelse hyler langt væk
    },
  };
}
