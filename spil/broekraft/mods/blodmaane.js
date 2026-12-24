// ===== Mod: Blodmåne =====
// Nogle nætter bliver månen rød. Så kommer der dobbelt så mange monstre (også varulve), og de taber dobbelt så meget.
// Den første nat efter man har hentet mod'et er altid en blodmåne — derefter cirka hver tredje nat.
import { Væsner, natKlar } from "./vaesner.js";

export function start(api) {
  const { dagNat, cfg, gemt, besked, Lyd } = api;
  if (cfg.undervand || cfg.egneMonstre) return null;
  const flok = Væsner.til(api);
  natKlar(api, "🌕 Blodmåne: nu går døgnet rundt. Hold øje med månen, når det bliver nat!");
  const slør = document.createElement("div");
  slør.id = "blodSlør"; document.body.appendChild(slør);
  let blod = false, varNat = dagNat.nat;
  const måneFarve = dagNat.måne?.material?.color, hvid = måneFarve?.getHex();
  flok.regel({ id: "blod", maks: 5, hver: 4, hvornår: () => blod && dagNat.nat, typer: () => ["zombie", "skelet", "edderkop", "varulv"] });

  function sæt(til) {
    blod = til; flok.mængde = til ? 2 : 1; flok.lykke = til ? 2 : 1;
    slør.classList.toggle("til", til);
    if (måneFarve) måneFarve.setHex(til ? 0xff2a1a : hvid);
    if (til) { besked("🌕 BLODMÅNE! Dobbelt så mange monstre i nat — og dobbelt så gode skatte", 5000); Lyd.modLyd("hyl"); api.ryst(0.3); }
    else besked("☀️ Blodmånen er forbi. Du klarede natten!", 3500);
  }
  return {
    opdater() {
      if (dagNat.nat !== varNat) {
        varNat = dagNat.nat;
        if (varNat && (!gemt.modBlod || Math.random() < 0.34)) { gemt.modBlod = true; api.gemSnart(); sæt(true); }
      }
      if (blod && dagNat.dag) sæt(false);
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `#blodSlør { position: fixed; inset: 0; pointer-events: none; z-index: 3; opacity: 0; transition: opacity 3s;
    background: radial-gradient(ellipse at center, rgba(160,0,0,.12) 30%, rgba(120,0,0,.5) 100%); mix-blend-mode: multiply; }
  #blodSlør.til { opacity: 1; }`;
document.head.appendChild(stil);
