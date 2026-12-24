// ===== Mod: Kæmpetoilettet =====
// Den gyldne sugekop kalder på Kæmpetoilettet: et toilet så stort som et hus, med livsbjælke foroven.
// Det tramper, så jorden ryster (hop!), sprøjter vand og smadrer det, der står i vejen.
// Sugekoppen er også et godt våben mod de små toiletmonstre.
import { Væsner, bossBjælke } from "./vaesner.js";

export const værktøj = {
  sugekop: { navn: "Gylden sugekop", hold: 0.5, slag: 4, nå: 4.6, skub: 9,
    tegn(set) {
      for (let i = 0; i < 9; i++) { set(11 - i, 2 + i, "#f0c020"); set(12 - i, 2 + i, "#b8860a"); }
      for (let x = 1; x <= 6; x++) for (let y = 10; y <= 13; y++) if (Math.abs(x - 3.5) + (13 - y) * 0.6 < 3.4) set(x, y, y === 13 ? "#a01a1a" : "#d8262a");
    },
    byg(B, d) {
      B.stang(0.045, 0.045, 1.3, "metal", "#f0c020", [0, 0.3, 0], undefined, 10);
      B.kegle(0.32, 0.36, "plast", "#d8262a", [0, -0.45, 0], undefined, 16);
      d.model.rotation.set(-0.6, 0.2, -0.3); d.model.position.set(0.05, 0, 0);
    } },
};

export function start(api) {
  const { sp, verden, cfg, Lyd, besked, E } = api;
  if (cfg.undervand) return null;
  const flok = Væsner.til(api), bjælke = bossBjælke("🚽 Kæmpetoilettet");
  let boss = null, pause = 0;
  api.givEnGang("v:sugekop");
  function kald() {
    if (pause > 0) { besked(`🚽 Kæmpetoilettet skyller ud. Prøv igen om ${Math.ceil(pause)} sekunder`, 2000); return; }
    const x = Math.floor(sp.pos.x - Math.sin(sp.yaw) * 18), z = Math.floor(sp.pos.z - Math.cos(sp.yaw) * 18);
    if (!verden.inde(x, 1, z)) { besked("🚽 Der er ikke plads til Kæmpetoilettet her", 2500); return; }
    boss = flok.lav("kaempetoilet", x + 0.5, Math.min(verden.BY - 10, verden.topY(x, z) + 1), z + 0.5, { regel: "kæmpetoilet" });
    Lyd.modLyd("brøl"); api.ryst(1.4); besked("🚽 KÆMPETOILETTET KOMMER! Hop, når det tramper", 4500);
  }
  return {
    tryk({ valgt, hit }) {
      if (valgt.v !== "sugekop" || boss) return false;
      api.sving(1);
      if (hit) kald(); else besked("🪠 Tryk sugekoppen mod jorden for at kalde på Kæmpetoilettet", 2500);   // et slag i luften kalder ikke på det
      return true;
    },
    opdater(dt) {
      pause = Math.max(0, pause - dt);
      if (boss?.død) boss = null;
      bjælke.vis(!!boss);
      if (!boss) return;
      bjælke.sæt(boss.liv / boss.maksLiv);
      if (!boss.vred && boss.liv < boss.maksLiv / 2) { boss.vred = true; Lyd.modLyd("brøl"); api.ryst(0.8); besked("🚽 Kæmpetoilettet er blevet VREDT!", 3000); }
      if (boss.pos.distanceTo(sp.pos) > 90) { flok.fjern(boss); pause = 5; besked("🚽 Kæmpetoilettet hoppede væk", 2500); }
    },
    monsterVæk(v) {
      if (v !== boss) return;
      const n = api.gemt.modToilet = (api.gemt.modToilet | 0) + 1;
      pause = 20; Lyd.modLyd("sejr"); E.fest?.(window.innerWidth / 2, window.innerHeight / 2);
      besked(`🏆 DU SKYLLEDE KÆMPETOILETTET UD!${n > 1 ? ` Det er ${n}. gang` : ""}`, 6000);
    },
  };
}
