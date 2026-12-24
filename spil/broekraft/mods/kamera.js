// ===== Mod: Se dig selv =====
// En 👁-knap øverst til højre flytter kameraet ud, så man ser sig selv bagfra eller forfra — ligesom i de store spil.
// Man kan stadig bygge og slå: man trykker bare der, hvor man vil ramme.
import { modLæs, modSkriv } from "../mods.js";
import { Udefra } from "./udefra.js";

export function start(api) {
  const u = Udefra.til(api);
  u.knap(); u.tilstand = modLæs("kamera", 1); u.gemTil = n => modSkriv("kamera", n);
  setTimeout(() => api.besked("👁 Tryk på øjet øverst til højre for at se dig selv udefra", 4000), 6000);
  return null;
}
