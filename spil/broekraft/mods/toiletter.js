// ===== Mod: Toiletmonstre =====
// Fjollede toiletter med et hoved, der stikker op af kummen, hopper rundt i verdenen og går efter en — dag og nat.
// De små hopper, flyvetoiletterne sprøjter vand fra luften, og en gang imellem kommer der et stort et.
// Slå dem med hammeren, sværdet eller sugekoppen (Kæmpetoilettet), eller lad en titan klare dem.
import { Væsner } from "./vaesner.js";

export function start(api) {
  const { cfg, besked } = api;
  if (cfg.undervand || cfg.egneMonstre) return null;
  const flok = Væsner.til(api);
  flok.regel({ id: "toilet", maks: 6, hver: 7, hvornår: () => true, typer: () => ["toilet", "toilet", "toilet", "toiletflyv", Math.random() < 0.3 ? "toiletstor" : "toilet"] });
  let sagt = false;
  return { opdater() { if (!sagt && api.iGang()) { sagt = true; setTimeout(() => besked("🚽 Pas på! Toiletmonstrene er sluppet løs", 4000), 5000); } } };
}
