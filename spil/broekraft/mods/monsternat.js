// ===== Mod: Monsternat =====
// Når det bliver mørkt, kommer zombier, skeletter og kæmpeedderkopper frem og går efter barnet.
// Zombier og skeletter brænder op i solen (vaesner.js) — edderkopperne kravler i skjul, når det bliver lyst.
import { Væsner, natKlar } from "./vaesner.js";

export function start(api) {
  const { dagNat, cfg, besked } = api;
  if (cfg.undervand || cfg.egneMonstre) return null;                // ikke under vandet — og mod-verdenerne har deres egne monstre
  const flok = Væsner.til(api);
  natKlar(api, "🌙 Monsternat: nu går døgnet rundt. Når det bliver mørkt, kommer monstrene!");
  flok.regel({ id: "nat", maks: 7, hver: 5, hvornår: () => dagNat.nat, typer: () => ["zombie", "zombie", "skelet", "edderkop"] });
  let varNat = dagNat.nat, rydT = 0;
  return {
    opdater(dt) {
      if (dagNat.nat !== varNat) { varNat = dagNat.nat; if (varNat) besked("🌙 Det er blevet nat. Pas på — monstrene kommer!", 3500); }
      if (!dagNat.dag || (rydT -= dt) > 0) return;
      rydT = 1.5;                                                   // om dagen: en edderkop ad gangen kravler i skjul
      const v = flok.alle.find(v => v.regel === "nat" && !v.art.sol);
      if (v) flok.dø(v, true);
    },
  };
}
