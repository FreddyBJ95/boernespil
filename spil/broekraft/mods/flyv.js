// ===== Mod: Flyvende ting =====
//  Glidevinger    hold dem i hånden, og hop ud fra noget højt: man svæver langsomt fremad, den vej man kigger
//  Heksekost      tryk for at sætte sig op: man flyver hurtigt, den vej man kigger (tryk igen for at stå af)
//  Raketstøvler   tryk for et kæmpehop med flammer — også to gange i luften
const TRÆ = "#8a5a2a", STRÅ = "#e8c860";
export const værktøj = {
  glidevinger: { navn: "Glidevinger",
    tegn(set) {
      for (let x = 1; x <= 14; x++) { const h = 2 + Math.round(Math.abs(x - 7.5) * 0.5); for (let y = h; y <= h + 3; y++) set(x, y, y === h ? "#1a6ad8" : x % 3 === 1 ? "#f4f4f4" : "#3a9af0"); }
      for (let y = 6; y <= 12; y++) { set(7, y, "#5a5a62"); set(8, y, "#5a5a62"); }
      set(6, 13, "#d8262a"); set(7, 13, "#d8262a"); set(8, 13, "#d8262a"); set(9, 13, "#d8262a");
    },
    byg(B, d) {
      for (const s of [-1, 1]) { const v = B.kasse(1.1, 0.05, 0.7, "plast", "#3a9af0", [s * 0.55, 0.25, 0], 0.02); v.rotation.z = s * 0.25; }
      B.stang(0.03, 0.03, 0.7, "metal", "#5a5a62", [0, -0.1, 0], undefined, 8); B.kasse(0.5, 0.06, 0.08, "plast", "#d8262a", [0, -0.45, 0], 0.02);
      d.model.rotation.set(0.5, 0.3, 0); d.model.position.set(-0.25, 0.15, 0); d.model.scale.setScalar(0.8);
    } },
  heksekost: { navn: "Heksekost",
    tegn(set) {
      for (let i = 0; i < 10; i++) { set(13 - i, 2 + i, TRÆ); set(14 - i, 2 + i, "#6a421a"); }
      for (let i = 0; i < 4; i++) for (let k = -1 - i; k <= 1 + i; k++) set(3 - i + Math.max(0, k), 12 + i + Math.min(0, k) - 1, (i + k) % 2 ? STRÅ : "#c8a040");
      set(5, 10, "#d8262a"); set(4, 11, "#d8262a");
    },
    byg(B, d) {
      B.rør(0.035, 0.04, 1.6, "mat", TRÆ, [0, 0, 0.1]);
      for (let i = 0; i < 9; i++) B.rør(0.02, 0.045, 0.6, "mat", i % 2 ? STRÅ : "#c8a040", [(i % 3 - 1) * 0.06, (Math.floor(i / 3) - 1) * 0.06, 1.1]).rotation.set((Math.floor(i / 3) - 1) * 0.12, -(i % 3 - 1) * 0.12, 0);
      B.ring(0.07, 0.02, "plast", "#d8262a", [0, 0, 0.82]);
      d.model.rotation.set(0.25, -0.35, 0.1); d.model.position.set(0, -0.15, 0.2);
    } },
  raketstøvler: { navn: "Raketstøvler", hold: 0.9,
    tegn(set) {
      for (let y = 2; y <= 9; y++) for (let x = 5; x <= 9; x++) set(x, y, x === 5 || y === 2 ? "#a01a1a" : "#d8262a");
      for (let x = 5; x <= 13; x++) for (let y = 10; y <= 12; y++) set(x, y, y === 12 ? "#3a3a42" : "#d8262a");
      for (const [x, y, f] of [[6, 13, "#ffd23f"], [7, 14, "#ff8c1a"], [8, 13, "#fff3a0"], [9, 14, "#ff8c1a"], [10, 13, "#ffd23f"], [7, 15, "#ff4d2e"]]) set(x, y, f);
      set(7, 4, "#f4f4f4"); set(7, 5, "#f4f4f4");
    },
    byg(B, d) {
      B.kasse(0.4, 0.8, 0.4, "plast", "#d8262a", [0, 0.2, 0], 0.1); B.kasse(0.42, 0.3, 0.75, "plast", "#d8262a", [0, -0.2, -0.17], 0.1);
      B.kasse(0.44, 0.08, 0.78, "mat", "#3a3a42", [0, -0.38, -0.17], 0.03); B.stang(0.12, 0.16, 0.2, "metal", "#9aa3ad", [0, -0.5, 0.1], undefined, 12);
      d.flamme = B.kegle(0.13, 0.4, "lys", "#ffb02e", [0, -0.78, 0.1], undefined, 10); d.flamme.rotation.x = Math.PI;
      d.model.rotation.set(0.1, 0.6, 0.15); d.model.scale.setScalar(0.85);
    } },
};

export function start(api) {
  const { sp, kraft, Lyd, besked, partikel, THREE, kerne } = api;
  const GNIST = ["#c86bff", "#ffd23f", "#ffffff"].map(f => new THREE.Color(f)), ILD = ["#fff3a0", "#ffd23f", "#ff8c1a"].map(f => new THREE.Color(f));
  let påKost = false, hop = 0, hopT = 0, svævede = false;
  api.givEnGang("v:glidevinger");
  function afKost(stille) { if (!påKost) return; påKost = false; document.body.classList.remove("mod-kost"); if (!stille) besked("🧹 Du står af kosten", 1500); }
  return {
    tryk({ valgt }) {
      if (valgt.v === "heksekost") {
        if (påKost) { afKost(); if (sp.flyver) api.skiftFlyv(); return true; }
        if (!sp.flyver) api.skiftFlyv();
        if (!sp.flyver) return true;                                 // et andet mod siger nej til at flyve
        påKost = true; document.body.classList.add("mod-kost"); Lyd.modLyd("sus");
        besked("🧹 Du flyver på heksekosten! Kig derhen, hvor du vil hen — tryk igen for at stå af", 3500);
        return true;
      }
      if (valgt.v === "raketstøvler") {
        if (hopT > 0 || hop >= 3 || sp.flyver) return true;
        hop++; hopT = 0.5; sp.vel.y = 16; sp.jord = false; Lyd.modLyd("raket"); api.sving(0.5);
        for (let i = 0; i < 26; i++) partikel(sp.pos.x + (Math.random() - 0.5) * 0.4, sp.pos.y + 0.1, sp.pos.z + (Math.random() - 0.5) * 0.4, ILD[i % 3], (Math.random() - 0.5) * 2, -3 - Math.random() * 4, (Math.random() - 0.5) * 2, 0.5, 0.2, 1.3);
        return true;
      }
      return valgt.v === "glidevinger";
    },
    opdater(dt) {
      const v = api.valgtTing().v, frem = { x: -Math.sin(sp.yaw), z: -Math.cos(sp.yaw) };
      hopT -= dt; if (sp.jord) hop = 0;
      if (v === "raketstøvler") kraft.fald = kraft.fald || 11;        // støvlerne bremser faldet, så man lander blødt
      // glidevinger: i luften daler man langsomt og glider fremad
      const svæver = v === "glidevinger" && !sp.jord && !sp.flyver && sp.vel.y < 0 && !api.kører();
      if (svæver) {
        kraft.fald = 2.3;
        sp.vel.x += (frem.x * 9.5 - sp.vel.x) * Math.min(1, dt * 2.5); sp.vel.z += (frem.z * 9.5 - sp.vel.z) * Math.min(1, dt * 2.5);
        if (!svævede) Lyd.modLyd("sus");
      }
      svævede = svæver;
      // heksekosten: hurtig flyvning, op og ned efter hvor man kigger, og et spor af gnister
      if (påKost) {
        if (!sp.flyver || v !== "heksekost") { afKost(true); return; }
        kraft.fart *= 2.1;
        const fart = Math.hypot(sp.vel.x, sp.vel.z);
        if (fart > 3) { sp.vel.y += (Math.sin(sp.pitch) * fart - sp.vel.y) * Math.min(1, dt * 5); if (Math.random() < dt * 40) partikel(sp.pos.x - frem.x, sp.pos.y + 0.6, sp.pos.z - frem.z, GNIST[Math.floor(Math.random() * 3)], (Math.random() - 0.5), Math.random(), (Math.random() - 0.5), 0.7, 0.1, 0.9); }
      }
    },
  };
}
