// ===== Mod: Gravhulerne =====
// En ny verden dybt under jorden: man starter i en hule med fakler, og derfra snor gangene sig ud i mørket.
// Der er malm, krystaller og lysende svampe i væggene, lava i de dybe huler — og mod nord ligger gravkammeret,
// hvor en mumie vogter skattene bag en jerndør. Flagermus, slimklatter og edderkopper bor i gangene.
import { Væsner } from "./vaesner.js";

const START_Y = 12;
const kammer = (BX, BZ) => [Math.floor(BX / 2), 14];                                       // gravkammerets midte
export const verdener = [{
  id: "huler", navn: "Gravhulerne", ikon: "🦇", tekst: "Mørke gange dybt under jorden med flagermus, slim og en mumie i gravkammeret. Tag fakler med!",
  himmel: ["#050505", "#0c0a08"], tåge: [6, 40], hav: null, sol: null, stjerner: false, skyer: null,
  lys: ["#b0a898", "#28241e", 1.3, 0.5], stemning: "uhyggelig", tyngde: 28, størrelse: [96, 48, 96], startYaw: 0,
  startPos: (BX, BZ) => [BX / 2 + 0.5, START_Y + 1, BZ / 2 + 0.5],
  dyr: ["ko"], antal: 0, point: true, egneMonstre: true, altidNat: true,
  hotbar: ["Fakkel", "Lanterne", "Sten", "Planker", "Stearinlys", "v:vand", "v:tænder", "TNT", "Seng"],
  vis: ["Sten", "Diamantmalm", "Fakkel"],
  hent: ["Graver gange…", "Gemmer diamanter i væggene…", "Slukker lyset…", "Pakker mumien ind…"],
  generer(a) {
    const { R, ID, BX, BZ, BY } = a, cx = Math.floor(BX / 2), cz = Math.floor(BZ / 2), LOFT = BY - 7;
    a.terræn(() => LOFT, (x, z, y) => (y === 0 ? ID.Bundsten : y > LOFT - 3 ? ID.Jord : R() < 0.04 ? ID.Grus : ID.Sten));
    const inde = (x, y, z) => x > 2 && x < BX - 3 && z > 2 && z < BZ - 3 && y > 2 && y < LOFT - 4;
    // en rund hule (r vandret, ry lodret)
    const hul = (x0, y0, z0, r, ry = r) => {
      for (let x = Math.floor(x0 - r); x <= x0 + r; x++) for (let y = Math.floor(y0 - ry); y <= y0 + ry; y++) for (let z = Math.floor(z0 - r); z <= z0 + r; z++) {
        if (inde(x, y, z) && ((x - x0) / r) ** 2 + ((y - y0) / ry) ** 2 + ((z - z0) / r) ** 2 < 1) a.sæt(x, y, z, 0);
      }
    };
    const gulv = (x, y, z) => { let yy = y; while (yy > 2 && a.hent(x, yy, z) === 0) yy--; return yy; };   // den faste blok under et tomt felt
    // starthulen: et rundt rum med fladt gulv og fakler
    hul(cx, START_Y + 4, cz, 7, 4.5);
    for (let x = cx - 7; x <= cx + 7; x++) for (let z = cz - 7; z <= cz + 7; z++) if (a.hent(x, START_Y + 1, z) === 0) for (let y = START_Y; y > START_Y - 4; y--) if (a.hent(x, y, z) === 0) a.sæt(x, y, z, ID.Sten);
    for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) a.sæt(cx + dx, START_Y + 1, cz + dz, ID.Fakkel);
    // gangene: orme, der snor sig ud fra starthulen, med større huler undervejs
    const huler = [];
    for (let n = 0; n < 16; n++) {
      let x = cx, y = START_Y + 2, z = cz, v = n / 16 * Math.PI * 2 + R() * 0.4, hæld = 0;
      const længde = 50 + Math.floor(R() * 60);
      for (let i = 0; i < længde; i++) {
        v += (R() - 0.5) * 0.5; hæld = Math.max(-0.5, Math.min(0.5, hæld + (R() - 0.5) * 0.2));
        x += Math.cos(v) * 1.1; z += Math.sin(v) * 1.1; y = Math.max(5, Math.min(LOFT - 9, y + hæld));
        if (!inde(Math.floor(x), Math.floor(y), Math.floor(z))) { v += Math.PI * 0.7; continue; }
        if (z < 24 && Math.abs(x - cx) < 16) { v += 0.6; continue; }                          // ikke ind i gravkammeret
        hul(x, y, z, 1.9 + R() * 0.8, 1.9);
        if (i > 14 && R() < 0.035) { const r = 4 + R() * 3.5; hul(x, y + 1, z, r, r * 0.6); huler.push([Math.floor(x), Math.floor(y), Math.floor(z), r]); }
      }
    }
    // hovedgangen mod nord til gravkammeret — med fakler, så man kan finde vej
    const [kx, kz] = kammer(BX, BZ);
    for (let z = cz - 6; z >= kz + 7; z--) {
      const x = cx + Math.round(Math.sin(z / 5) * 2);
      for (let dx = -1; dx <= 1; dx++) for (let y = START_Y + 1; y <= START_Y + 3; y++) a.sæt(x + dx, y, z, 0);
      for (let dx = -1; dx <= 1; dx++) if (a.hent(x + dx, START_Y, z) === 0) a.sæt(x + dx, START_Y, z, ID.Grus);
      if (z % 6 === 0) a.sæt(x + 1, START_Y + 1, z, ID.Fakkel);
    }
    // gravkammeret: sandsten, søjler, en sarkofag, skattekister og guld
    const boks = (x0, y0, z0, x1, y1, z1, id) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) a.sæt(x, y, z, id); };
    boks(kx - 9, START_Y, kz - 7, kx + 9, START_Y + 7, kz + 7, ID.Sandsten);
    boks(kx - 8, START_Y + 1, kz - 6, kx + 8, START_Y + 6, kz + 6, 0);
    for (const dx of [-5, 5]) for (const dz of [-3, 3]) { boks(kx + dx, START_Y + 1, kz + dz, kx + dx, START_Y + 6, kz + dz, ID.Marmor); a.sæt(kx + dx + Math.sign(dx), START_Y + 1, kz + dz, ID.Fakkel); }
    boks(kx - 1, START_Y + 1, kz - 4, kx + 1, START_Y + 1, kz - 2, ID.Sandsten); boks(kx - 1, START_Y + 2, kz - 4, kx + 1, START_Y + 2, kz - 2, ID.Guld);   // sarkofagen
    for (const dx of [-7, -5, 5, 7]) a.sæt(kx + dx, START_Y + 1, kz - 6, ID.Skattekiste);
    for (const [dx, dz] of [[-7, -5], [7, -5], [-6, -6], [6, -6]]) a.sæt(kx + dx, START_Y + 1, kz + dz, R() < 0.5 ? ID.Guld : ID.Diamant);
    a.sæt(kx - 8, START_Y + 6, kz - 6, ID.Spindelvæv); a.sæt(kx + 8, START_Y + 6, kz + 6, ID.Spindelvæv);
    for (const y of [START_Y + 1, START_Y + 2]) { a.sæt(kx, y, kz + 7, ID.Jerndør); a.sæt(kx - 1, y, kz + 7, ID.Sandsten); a.sæt(kx + 1, y, kz + 7, ID.Sandsten); }
    for (let z = kz + 8; z <= kz + 9; z++) for (let dx = -1; dx <= 1; dx++) for (let y = START_Y + 1; y <= START_Y + 3; y++) a.sæt(kx + dx, y, z, 0);
    // de større huler: lava i de dybe, krystaller og svampe i resten
    for (const [x, y, z, r] of huler) {
      const g = gulv(x, y, z);
      if (y < 11 && R() < 0.6) { for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.hypot(dx, dz) < 2.4 && a.hent(x + dx, g, z + dz) && a.hent(x + dx, g + 1, z + dz) === 0) a.sæt(x + dx, g, z + dz, ID.Lava); }
      else for (let k = 0; k < 5; k++) { const px = x + Math.floor((R() - 0.5) * r), pz = z + Math.floor((R() - 0.5) * r), pg = gulv(px, y, pz); if (a.hent(px, pg, pz) === ID.Sten && a.hent(px, pg + 1, pz) === 0) a.sæt(px, pg + 1, pz, R() < 0.5 ? ID.Glødesvamp : ID["Grøn krystal"]); }
    }
    // malm, krystaller og lysende svampe langs gangene
    for (let n = 0; n < 5200; n++) {
      const x = 3 + Math.floor(R() * (BX - 6)), y = 3 + Math.floor(R() * (LOFT - 8)), z = 3 + Math.floor(R() * (BZ - 6));
      if (a.hent(x, y, z) !== ID.Sten) continue;
      const overTom = a.hent(x, y + 1, z) === 0, vedTom = overTom || a.hent(x + 1, y, z) === 0 || a.hent(x - 1, y, z) === 0 || a.hent(x, y, z + 1) === 0 || a.hent(x, y, z - 1) === 0 || a.hent(x, y - 1, z) === 0;
      if (!vedTom) continue;
      const k = R();
      if (overTom && k < 0.16) a.sæt(x, y + 1, z, ID.Glødesvamp);
      else if (overTom && k < 0.2) a.sæt(x, y + 1, z, ID["Lille svamp"]);
      else if (k < 0.34) a.sæt(x, y, z, ID.Kulmalm);
      else if (k < 0.44) a.sæt(x, y, z, ID.Jernmalm);
      else if (k < 0.5) a.sæt(x, y, z, ID.Guldmalm);
      else if (k < 0.53) a.sæt(x, y, z, ID.Diamantmalm);
      else if (k < 0.57) a.sæt(x, y, z, ID.Krystal);
      else if (!overTom && k < 0.62 && a.hent(x, y - 1, z) === 0) a.sæt(x, y - 1, z, ID.Spindelvæv);
    }
  },
}];

export function start(api) {
  if (api.cfg.id !== "huler") return null;
  const flok = Væsner.til(api), { sp, besked, Lyd, VX, VZ } = api;
  flok.regel({ id: "hule", maks: 7, hver: 5, inde: 1, hvornår: () => true, typer: () => ["flagermus", "flagermus", "slim", "edderkop", "zombie"] });
  const [kx, kz] = kammer(VX, VZ);
  let mumieT = 0, sagt = false, vundet = false;
  return {
    måFlyve() { besked("🦇 Der er ikke plads til at flyve hernede", 1800); return false; },
    opdater(dt) {
      if (!sagt && api.iGang()) { sagt = true; setTimeout(() => besked("🦇 Følg faklerne mod nord til gravkammeret — og sæt selv fakler, hvor der er mørkt", 6000), 9000); }
      mumieT -= dt;
      if (mumieT <= 0 && Math.abs(sp.pos.x - kx) < 9 && Math.abs(sp.pos.z - kz) < 8 && !flok.alle.some(v => v.art.id === "mumie")) {   // man er gået ind i gravkammeret
        mumieT = 150; flok.lav("mumie", kx + 0.5, START_Y + 3.2, kz - 2.5, { regel: "mumie" });
        Lyd.dyrLyd("mumle"); api.ryst(0.4); besked("⚰️ Mumien er vågnet!", 3000);
      }
    },
    monsterVæk(v) { if (v.art.id === "mumie" && !vundet) { vundet = true; Lyd.modLyd("sejr"); besked("🏆 Du besejrede mumien! Skattene i gravkammeret er dine", 5000); } },
  };
}
