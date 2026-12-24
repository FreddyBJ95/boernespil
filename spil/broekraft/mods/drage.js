// ===== Mod: Ridedragen =====
// Dragefløjten kalder på en stor, grøn drage. Tryk på dragen for at sætte sig op: så flyver man på dens ryg, og
// kameraet flytter ud, så man kan se den. Med fløjten i hånden spyr dragen ild, der hvor man trykker.
// "⬇ Stå af" sætter en af igen. Når man ikke rider, følger dragen med og kæmper mod monstrene.
import { byggDyr } from "../dyr.js";
import { hudFelt } from "../mods.js";
import { Væsner, ARTER } from "./vaesner.js";
import { Udefra } from "./udefra.js";

export const værktøj = {
  dragefløjte: { navn: "Dragefløjte", hold: 0.5,
    tegn(set) {
      for (let i = 0; i < 9; i++) { set(3 + i, 11 - i, "#3aa84a"); set(4 + i, 11 - i, "#2a8a3a"); }
      for (const [x, y, f] of [[12, 2, "#f4d85a"], [13, 1, "#f4d85a"], [2, 12, "#e85a2a"], [1, 13, "#e85a2a"], [6, 8, "#16121c"], [8, 6, "#16121c"]]) set(x, y, f);
    },
    byg(B, d) {
      B.stang(0.07, 0.1, 0.9, "plast", "#3aa84a", [0, 0, 0], undefined, 12).rotation.x = Math.PI / 2;
      B.kegle(0.08, 0.2, "plast", "#f4d85a", [0, 0.1, -0.3], undefined, 4); B.kegle(0.08, 0.2, "plast", "#f4d85a", [0, 0.1, -0.1], undefined, 4);
      d.model.rotation.set(-0.2, 0.5, 0);
    } },
};

export function start(api) {
  const { sp, verden, cfg, kraft, Lyd, besked } = api;
  if (cfg.undervand || cfg.id === "huler") return null;
  const flok = Væsner.til(api), ude = Udefra.til(api);
  const knap = hudFelt("venstre", "mod-drageknap");
  knap.innerHTML = `<button class="mc lille">⬇ Stå af</button>`; knap.style.display = "none";
  knap.firstChild.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); ståAf(); });
  let rider = false, førTilstand = 0, ildT = 0;
  ude.knap(); api.givEnGang("v:dragefløjte");
  const drage = () => flok.alle.find(v => v.art.id === "drage");

  function sidOp(d) {
    if (ude.ejer) { besked("🐲 En titan er for tung til dragen", 2200); return; }
    flok.fjern(d);
    rider = true; ude.ejer = "drage"; førTilstand = ude.tilstand; api.kerne.flyvFri = true;
    ude.sætFigur({ model: byggDyr(ARTER.drage), skala: ARTER.drage.skala, flyver: true, løft: -1.3 });
    if (!ude.tilstand) ude.sæt(1);
    if (!sp.flyver) api.skiftFlyv();
    knap.style.display = ""; Lyd.modLyd("ildpust"); besked("🐲 Du rider på dragen! Tryk med fløjten for at spy ild", 4000);
  }
  function ståAf() {
    if (!rider) return;
    rider = false; ude.ejer = null; api.kerne.flyvFri = false; ude.sætFigur(null); ude.sæt(førTilstand); knap.style.display = "none";
    if (sp.flyver) api.skiftFlyv();
    flok.lav("drage", sp.pos.x + 1.5, sp.pos.y + 0.5, sp.pos.z, { regel: "drage" });
  }
  return {
    tryk({ ray, hit, valgt }) {
      const fløjte = valgt.v === "dragefløjte";
      if (rider) {
        if (!fløjte || ildT > 0) return fløjte;
        ildT = 0.35; ude.slår = 0.4; Lyd.modLyd("ildpust");
        const fra = sp.pos.clone(); fra.y += 0.6; fra.addScaledVector(ray.ray.direction, 2.5);
        const ramt = flok.ramt(ray, 60);                             // sigt på det monster, man trykker på — ellers på blokken
        const mål = ramt ? ramt.v.pos.clone().setY(ramt.v.pos.y + ramt.v.h * 0.5) : ray.ray.origin.clone().addScaledVector(ray.ray.direction, hit?.t ?? 40);
        flok.skyd(fra, mål.sub(fra), { fart: 24, skade: 8, farve: "#ff8c1a", bue: 0, str: 0.5, ven: true, ild: true, liv: 2.5 });
        return true;
      }
      const d = drage(), r = d && flok.ramt(ray, Math.min(7 + kraft.række, hit ? hit.t + 0.4 : 99), v => v === d);
      if (r) { sidOp(d); return true; }
      if (!fløjte) return false;
      Lyd.modLyd("tryl");
      if (d) { d.pos.set(sp.pos.x - Math.sin(sp.yaw) * 3, sp.pos.y + 1, sp.pos.z - Math.cos(sp.yaw) * 3); besked("🐲 Dragen kommer! Tryk på den for at sætte dig op", 2500); return true; }
      const x = sp.pos.x - Math.sin(sp.yaw) * 4, z = sp.pos.z - Math.cos(sp.yaw) * 4;
      if (!verden.inde(Math.floor(x), 1, Math.floor(z))) return true;
      flok.lav("drage", x, sp.pos.y + 3, z, { regel: "drage" });
      besked("🐲 En drage er landet! Tryk på den for at sætte dig op", 3500);
      return true;
    },
    ståAf,                                                          // Minibaner: uret går, så man må ned fra dragen
    opdater(dt) {
      ildT -= dt;
      if (!rider) return;
      kraft.fart *= 1.9; kraft.fald = kraft.fald || 5; kraft.række += 30;
      if (!sp.flyver && !sp.jord) api.skiftFlyv();                  // dragen flyver videre, hvis man kom til at slå flyvningen fra i luften
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `.mod-drageknap { top: 108px; } .mod-drageknap .mc { width: auto; height: auto; padding: 8px 10px; white-space: nowrap; font-size: 16px; }`;
document.head.appendChild(stil);
