// ===== Mod: Sværd og skjold =====
// Tre ting til kampen mod monstrene (vaesner.js):
//  sværdet  slår hårdt og fejer, så flere monstre tæt på hinanden bliver ramt
//  buen     skyder pile langt væk (hold fingeren nede for at skyde mange)
//  skjoldet tager slagene, når man holder det og vender sig mod monstret
import { Væsner } from "./vaesner.js";

const STÅL = "#c8d0d8", MØRK = "#3a3e46", TRÆ = "#8a5a2a", GULD = "#f0c020";
export const værktøj = {
  sværd: { navn: "Sværd", hold: 0.42, slag: 5, nå: 4.4, fej: true, skub: 7,
    tegn(set) {
      for (let i = 0; i < 9; i++) { set(12 - i, 2 + i, STÅL); set(13 - i, 2 + i, "#eef2f6"); set(12 - i, 3 + i, "#8a94a0"); }
      set(13, 1, "#eef2f6");
      for (const [x, y] of [[2, 9], [3, 10], [4, 11], [5, 12], [6, 13], [3, 9], [5, 11]]) set(x, y, GULD);
      set(3, 12, TRÆ); set(2, 13, TRÆ); set(1, 14, MØRK);
    },
    byg(B, d) {
      B.kasse(0.16, 1.5, 0.05, "metal", STÅL, [0, 0.55, 0], 0.02);
      B.kasse(0.06, 1.4, 0.07, "metal", "#eef2f6", [0, 0.55, 0], 0.02);
      B.kegle(0.085, 0.2, "metal", STÅL, [0, 1.4, 0], undefined, 4);
      B.kasse(0.56, 0.1, 0.14, "metal", GULD, [0, -0.22, 0], 0.03);
      B.stang(0.055, 0.055, 0.36, "mat", TRÆ, [0, -0.45, 0], undefined, 10);
      B.kugle(0.08, "metal", GULD, [0, -0.66, 0]);
      d.model.rotation.set(-0.5, 0.2, -0.35); d.model.position.set(0.1, -0.1, 0);
    } },
  bue: { navn: "Bue og pile", hold: 0.65,
    tegn(set) {
      for (let i = 0; i < 12; i++) { const x = 3 + Math.round(Math.sin(i / 11 * Math.PI) * 5); set(x, 2 + i, TRÆ); set(x + 1, 2 + i, "#6a421a"); }
      for (let y = 2; y <= 13; y++) set(3, y, "#f4f4f4");
      for (let x = 4; x <= 13; x++) set(x, 8, "#d8c8a0");
      set(14, 8, STÅL); set(13, 7, STÅL); set(13, 9, STÅL); set(4, 7, "#d8262a"); set(4, 9, "#d8262a");
    },
    byg(B, d) {
      B.ring(0.7, 0.045, "mat", TRÆ, [0, 0, 0], undefined, Math.PI).rotation.set(0, Math.PI / 2, -Math.PI / 2);
      B.stang(0.012, 0.012, 1.4, "lys", "#f4f4f4", [0, 0, 0], undefined, 6);
      d.pil = B.stang(0.02, 0.02, 0.95, "mat", "#d8c8a0", [0, 0, -0.35], undefined, 6); d.pil.rotation.x = Math.PI / 2;
      B.kegle(0.05, 0.14, "metal", STÅL, [0, 0, -0.88], undefined, 4).rotation.x = -Math.PI / 2;
      d.model.rotation.set(0, 0.25, 0.15); d.model.position.set(-0.1, 0.05, 0);
    } },
  skjold: { navn: "Skjold",
    tegn(set) {
      for (let y = 2; y <= 13; y++) { const b = y < 9 ? 5 : 5 - Math.ceil((y - 8) * 0.9); for (let x = 8 - b; x < 8 + b; x++) set(x, y, x === 8 - b || x === 7 + b || y === 2 ? MØRK : (x < 8) === (y < 8) ? "#d8262a" : "#f4f4f4"); }
      set(7, 7, GULD); set(8, 7, GULD); set(7, 8, GULD); set(8, 8, GULD);
    },
    byg(B, d) {
      B.kasse(1.05, 1.3, 0.1, "metal", "#d8262a", [0, 0, 0], 0.12);
      B.kasse(1.12, 0.14, 0.12, "metal", STÅL, [0, 0, 0.02], 0.03); B.kasse(0.14, 1.36, 0.12, "metal", STÅL, [0, 0, 0.02], 0.03);
      B.kugle(0.16, "metal", GULD, [0, 0, 0.08]);
      d.model.rotation.set(0.1, 0.5, 0.05); d.model.position.set(-0.15, 0.1, 0);
    } },
};

export function start(api) {
  const { sp, kamera, Lyd, besked } = api, flok = Væsner.til(api);
  let besejret = api.gemt.modBesejret | 0;
  api.givEnGang("v:sværd");
  return {
    tryk({ ray, valgt }) {
      if (valgt.v === "sværd") { Lyd.modLyd("svirp"); return true; }             // et slag ud i luften (rammer man, har flokken taget trykket)
      if (valgt.v !== "bue") return false;
      const r = ray.ray.direction, fra = kamera.position.clone().addScaledVector(r, 0.6); fra.y -= 0.15;
      flok.skyd(fra, r, { fart: 27, skade: 4, farve: "#d8c8a0", bue: 0.12, str: 0.07, ven: true });
      Lyd.modLyd("pil"); api.sving(1);
      return true;
    },
    // Skjoldet tager slaget, når man holder det og kigger mod den, der slår
    skjold(n, fra) {
      if (api.valgtTing().v !== "skjold" || !fra) return false;
      const mod = Math.atan2(-(fra.x - sp.pos.x), -(fra.z - sp.pos.z));
      if (Math.abs(Math.atan2(Math.sin(mod - sp.yaw), Math.cos(mod - sp.yaw))) > 1.2) return false;
      Lyd.modLyd("klang"); api.sving(0.7); api.ryst(0.12);
      return true;
    },
    monsterVæk(v) {
      if (v.ven || v.vild) return;                                   // en titan eller et dyr, der faldt, er ikke et besejret monster
      api.gemt.modBesejret = ++besejret;
      if (v.art.boss) return;
      if (besejret === 1) besked(`⚔️ Du besejrede en ${v.art.navn.toLowerCase()}! Saml stjernerne og hjerterne op`, 3500);
      else if (besejret % 10 === 0) besked(`⚔️ ${besejret} monstre besejret!`, 2500);
    },
  };
}
