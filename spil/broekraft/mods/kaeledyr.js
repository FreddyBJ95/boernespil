// ===== Mod: Kæledyr =====
// Vilde ulve, katte og drageunger dukker op i verdenen. Giv en af dem tre godbidder, så bliver den ens kæledyr:
// den følger en overalt (også med over i de andre verdener), og man kan have tre på én gang.
//  ulven       bider monstre            katten     skræmmer edderkopperne væk
//  drageungen  flyver og puster ild     Tryk på et kæledyr uden godbid = "sid" eller "følg med"
import { modLæs, modSkriv } from "../mods.js";
import { Væsner, ARTER } from "./vaesner.js";

const BEN = "#f0e8d0", SKYG = "#c8b890", MAKS = 3, IKON = { ulv: "🐺", kat: "🐱", drageunge: "🐲" };
const BESTEMT = { ulv: "Ulven", kat: "Katten", drageunge: "Drageungen" };
export const værktøj = {
  godbid: { navn: "Godbid", hold: 0.45,
    tegn(set) {
      for (let i = 0; i < 8; i++) { set(4 + i, 11 - i, BEN); set(5 + i, 11 - i, BEN); set(4 + i, 12 - i, SKYG); }
      for (const [x, y] of [[2, 11], [3, 10], [3, 12], [4, 13], [2, 12], [3, 13], [12, 2], [13, 3], [11, 2], [13, 4], [12, 1], [14, 3]]) set(x, y, BEN);
    },
    byg(B, d) {
      B.stang(0.07, 0.07, 0.8, "plast", BEN, [0, 0, 0], undefined, 10);
      for (const y of [-0.42, 0.42]) for (const x of [-0.08, 0.08]) B.kugle(0.11, "plast", BEN, [x, y, 0]);
      d.model.rotation.set(0.2, 0.3, 0.9);
    } },
};

export function start(api) {
  const { sp, verden, cfg, dagNat, besked, Lyd, E, tilSkærm, partikel, THREE } = api;
  if (cfg.undervand) return null;
  const flok = Væsner.til(api), mine = modLæs("kaeledyr", []), HJERTE = new THREE.Color("#ff5a8a");
  let sat = false;
  api.givEnGang("v:godbid");
  // vilde dyr, man kan tæmme (ikke når man allerede har tre)
  flok.regel({ id: "vild", maks: 2, hver: 18, ekstra: { vild: true, ven: false }, hvornår: () => mine.length < MAKS && !cfg.egneMonstre,
    typer: () => ["ulv", "kat", "kat", "drageunge"].filter(a => !mine.includes(a) || Math.random() < 0.3).concat("kat") });
  const hjerter = (v, n = 6) => { for (let i = 0; i < n; i++) partikel(v.pos.x + (Math.random() - 0.5) * 0.6, v.pos.y + v.h, v.pos.z + (Math.random() - 0.5) * 0.6, HJERTE, (Math.random() - 0.5), 1.5 + Math.random(), (Math.random() - 0.5), 0.8, -0.05, 1.1); };
  const pop = (v, tekst) => { const p = tilSkærm(v.pos, v.h + 0.4); E.tekstPop(p.x, p.y, tekst, { s: 40 }); };
  return {
    opdater() {
      if (sat || !api.iGang() || !verden.hentet(Math.floor(sp.pos.x), Math.floor(sp.pos.z))) return;
      sat = true;                                                    // ens kæledyr står klar ved siden af en
      mine.forEach((art, i) => { if (ARTER[art]) flok.lav(art, sp.pos.x + Math.cos(i * 2.1) * 1.6, sp.pos.y + 0.3, sp.pos.z + Math.sin(i * 2.1) * 1.6, { regel: "mit" }); });
    },
    tryk({ ray, hit, valgt }) {
      const r = flok.ramt(ray, Math.min(5 + api.kraft.række, hit ? hit.t + 0.4 : 99), v => IKON[v.art.id] && (v.vild || v.ven));   // kun ulv, kat og drageunge — riddere, titaner og ridedragen passer deres egne mods
      if (!r) return false;
      const v = r.v, harGodbid = valgt.v === "godbid";
      if (v.vild && !harGodbid) { besked(`${IKON[v.art.id]} Giv den en 🦴 godbid, så bliver den måske din ven`, 2500); return true; }
      if (v.vild) {
        if (mine.length >= MAKS) { besked("Du har allerede tre kæledyr 🐾", 2200); return true; }
        v.tæm = (v.tæm || 0) + 1; hjerter(v, 4); flok.lyd(v); v.sidder = true;
        if (v.tæm < 3) { pop(v, "🦴"); return true; }
        v.vild = false; v.ven = true; v.sidder = false; v.regel = "mit";
        mine.push(v.art.id); modSkriv("kaeledyr", mine);
        hjerter(v, 16); pop(v, "❤️"); Lyd.modLyd("sejr");
        besked(`${IKON[v.art.id]} ${BESTEMT[v.art.id]} er nu dit kæledyr! Tryk på den for "sid" eller "følg med"`, 4500);
        return true;
      }
      if (harGodbid) { hjerter(v, 5); pop(v, "❤️"); flok.lyd(v); if (v.art.id === "kat") Lyd.modLyd("spind"); return true; }
      v.sidder = !v.sidder; flok.lyd(v);
      besked(`${IKON[v.art.id]} ${v.sidder ? "Sid! Den bliver her" : "Kom! Den følger med"}`, 1600);
      return true;
    },
  };
}
