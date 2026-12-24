// ===== Mod: Byg din egen titan =====
// Titankernen åbner værkstedet: vælg farve, hoved, arme, størrelse og kraft — og tryk "Bliv titan!".
// Så ER man titanen: kameraet flytter ud, så man ser sig selv, man er kæmpestor, går hurtigt og hopper højt.
// Med titankernen i hånden bruger et tryk titanens kraft:
//  Laser   en stråle fra øjnene, der sprænger det, den rammer      Tramp   en trykbølge, der rammer alle monstre tæt på
//  Ild     tre ildkugler                                           Lyn     et lyn slår ned, der hvor man trykker
// Titanen har sit eget liv (bjælken foroven). Når det er brugt op, bliver man sig selv igen — helt uskadt.
import * as THREE from "../three.js";
import { byggDyr } from "../dyr.js";
import { modLæs, modSkriv, modVindue, hudFelt } from "../mods.js";
import { Væsner, titanDele, bossBjælke, stråle, lynNed } from "./vaesner.js";
import { Udefra } from "./udefra.js";

const GRUPPER = {
  farve: ["Farve", [["#3a6ad8", "🔵"], ["#c8361a", "🔴"], ["#3aa84a", "🟢"], ["#f0c020", "🟡"], ["#8a4ad8", "🟣"], ["#3a3e48", "⚫"], ["#f4f4f0", "⚪"], ["#ff7ab8", "🩷"]]],
  hoved: ["Hoved", [["hjelm", "🪖 Hjelm"], ["horn", "😈 Horn"], ["krone", "👑 Krone"], ["robot", "🤖 Robot"]]],
  arme: ["Arme", [["næver", "👊 Næver"], ["kanoner", "💥 Kanoner"], ["klør", "🦖 Klør"], ["sværd", "⚔️ Sværd"]]],
  størrelse: ["Størrelse", [[3, "Stor"], [4.6, "Kæmpe"], [6.5, "Gigantisk"]]],
  kraft: ["Kraft", [["laser", "🔴 Laser"], ["tramp", "💢 Tramp"], ["ild", "🔥 Ild"], ["lyn", "⚡ Lyn"]]],
};
const ØJNE = { laser: "#ff2a2a", tramp: "#ffd23f", ild: "#ffb02e", lyn: "#7ae8ff" };
export const værktøj = {
  titankerne: { navn: "Titankerne", hold: 0.45,
    tegn(set) {
      for (let x = 3; x <= 12; x++) for (let y = 3; y <= 12; y++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 5) set(x, y, d < 2 ? "#ffffff" : d < 3.4 ? "#7ae8ff" : "#3a6ad8"); }
      for (const [x, y] of [[7, 1], [8, 1], [7, 14], [8, 14], [1, 7], [1, 8], [14, 7], [14, 8]]) set(x, y, "#9aa3ad");
    },
    byg(B, d) {
      B.kugle(0.26, "lys", "#7ae8ff", [0, 0, 0]); B.ring(0.36, 0.05, "metal", "#9aa3ad", [0, 0, 0]);
      B.ring(0.36, 0.05, "metal", "#9aa3ad", [0, 0, 0]).rotation.x = Math.PI / 2; B.glorie(0.7, "#7ae8ff", [0, 0, 0]);
      d.model.rotation.set(0.3, 0.4, 0);
    } },
};

export function start(api) {
  const { sp, cfg, kraft, Lyd, besked, partikel } = api;
  if (cfg.undervand) return null;
  const flok = Væsner.til(api), ude = Udefra.til(api), bjælke = bossBjælke("🤖 Din titan");
  const valg = { farve: "#3a6ad8", hoved: "hjelm", arme: "næver", størrelse: 4.6, kraft: "laser", ...modLæs("mintitan", {}) };
  const knap = hudFelt("venstre", "mod-titanknap");
  knap.innerHTML = `<button class="mc lille">🙂 Bliv dig selv</button>`; knap.style.display = "none";
  knap.firstChild.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); bliv(false); });
  let titan = false, liv = 0, maksLiv = 0, kølT = 0, førTilstand = 0, skridt = 0;
  ude.knap(); api.givEnGang("v:titankerne");
  const RØG = new THREE.Color("#8a8a92"), ILD = new THREE.Color("#ff8c1a");

  // Værkstedet: fem rækker med valg — det valgte har en lys kant
  function visVærksted() {
    const w = modVindue("modVærksted", "🤖 Byg din egen titan");
    w.lukKnap.onclick = () => api.luk("modVærksted");
    w.krop.innerHTML = "";
    for (const [nøgle, [navn, muligheder]] of Object.entries(GRUPPER)) {
      const række = document.createElement("div");
      række.className = "mod-række"; række.innerHTML = `<h3>${navn}</h3>`;
      for (const [værdi, tekst] of muligheder) {
        const k = document.createElement("button");
        k.className = "mc lille" + (valg[nøgle] === værdi ? " valgt" : ""); k.textContent = tekst;
        if (nøgle === "farve") k.style.background = værdi;
        k.addEventListener("click", () => { valg[nøgle] = værdi; modSkriv("mintitan", valg); Lyd.modLyd("klik"); visVærksted(); });
        række.appendChild(k);
      }
      w.krop.appendChild(række);
    }
    const gå = document.createElement("button");
    gå.className = "mc mod-stor"; gå.textContent = titan ? "🔧 Byg titanen om" : "🤖 Bliv titan!";
    gå.addEventListener("click", () => { api.luk("modVærksted"); bliv(true); });
    w.krop.appendChild(gå);
    api.vis("modVærksted");
  }
  // Bliv titan (eller sig selv igen)
  function bliv(til) {
    if (til) {
      if (ude.ejer === "drage") { besked("🤖 Stå af dragen, før du bliver titan", 2500); return; }
      if (!titan) førTilstand = ude.tilstand;
      titan = true; ude.ejer = "titan"; maksLiv = liv = Math.round(valg.størrelse * 12);
      ude.sætFigur({ model: byggDyr({ dele: titanDele({ ...valg, øje: ØJNE[valg.kraft] }) }), skala: valg.størrelse });
      if (!ude.tilstand) ude.sæt(1);
      Lyd.modLyd("brøl"); api.ryst(0.8); besked("🤖 Du er en TITAN! Hold titankernen, og tryk for at bruge din kraft", 4500);
    } else if (titan) {
      titan = false; ude.ejer = null; ude.sætFigur(null); ude.sæt(førTilstand);
      Lyd.modLyd("puf"); besked("🙂 Du er dig selv igen", 2000);
    }
    knap.style.display = titan ? "" : "none"; document.body.classList.toggle("er-titan", titan);
  }
  // Titanens kraft
  function angrib({ ray, hit }) {
    if (kølT > 0) return;
    const S = valg.størrelse, øje = { x: sp.pos.x, y: sp.pos.y + S * 1.9, z: sp.pos.z }, d = ray.ray.direction;
    const ramt = flok.ramt(ray, 60), afst = Math.min(ramt?.afst ?? 60, hit?.t ?? 60);
    const mål = ray.ray.origin.clone().addScaledVector(d, afst);
    ude.slår = 1;
    if (valg.kraft === "laser") {
      kølT = 0.45; stråle(api, øje, mål, "#ff2a2a"); Lyd.modLyd("zap");
      if (ramt && ramt.afst <= afst + 0.1) flok.skad(ramt.v, 12, sp.pos, 8);
      else if (hit) api.eksploder(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, 2.2);
    } else if (valg.kraft === "tramp") {
      kølT = 1; Lyd.modLyd("dunk"); api.ryst(1.1);
      for (let i = 0; i < 50; i++) { const a = i / 50 * Math.PI * 2; partikel(sp.pos.x + Math.cos(a) * 1.5, sp.pos.y + 0.2, sp.pos.z + Math.sin(a) * 1.5, RØG, Math.cos(a) * 11, 1.5, Math.sin(a) * 11, 0.7, 0.4, 2); }
      for (const v of [...flok.fjender]) if (v.pos.distanceTo(sp.pos) < 6 + S * 1.5) flok.skad(v, 10, sp.pos, 12);
    } else if (valg.kraft === "ild") {
      kølT = 0.7; Lyd.modLyd("ildpust");
      for (const s of [-0.12, 0, 0.12]) flok.skyd(new THREE.Vector3(øje.x, øje.y - S * 0.4, øje.z), mål.clone().sub(øje).applyAxisAngle(new THREE.Vector3(0, 1, 0), s), { fart: 22, skade: 8, farve: "#ff8c1a", bue: 0, str: 0.6, ven: true, ild: true, liv: 3 });
    } else {
      kølT = 0.8; lynNed(api, mål.x, mål.y, mål.z, 14, 4);
    }
  }
  return {
    tryk(t) {
      if (t.valgt.v !== "titankerne") return false;
      if (titan) angrib(t); else visVærksted();
      return true;
    },
    opdater(dt) {
      kølT -= dt;
      bjælke.vis(titan);
      if (!titan) return;
      const S = valg.størrelse;
      bjælke.sæt(liv / maksLiv);
      kraft.øje = S * 1.9 / 1.55; kraft.fart *= 1.2 + S * 0.12; kraft.hop *= 1.5 + S * 0.1; kraft.fald = kraft.fald || 16; kraft.række += S * 1.6;
      // tunge skridt: jorden ryster lidt, og der står støv om fødderne
      if (sp.jord && Math.hypot(sp.vel.x, sp.vel.z) > 2 && (skridt -= dt) <= 0) {
        skridt = 0.45; Lyd.modLyd("dunk", 14); api.ryst(0.12);
        for (let i = 0; i < 6; i++) partikel(sp.pos.x + (Math.random() - 0.5) * S * 0.5, sp.pos.y + 0.1, sp.pos.z + (Math.random() - 0.5) * S * 0.5, RØG, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, 0.5, 0.3, 1.4);
      }
    },
    // slag rammer titanen i stedet for en selv
    skjold(n) {
      if (!titan) return false;
      liv -= n; Lyd.modLyd("klang"); api.ryst(0.15);
      for (let i = 0; i < 5; i++) partikel(sp.pos.x, sp.pos.y + valg.størrelse, sp.pos.z, ILD, (Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4, 0.4, 0.8, 0.9);
      if (liv <= 0) { bliv(false); besked("💥 Titanen er slået i stykker! Byg en ny med titankernen", 3500); }
      return true;
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `#modVærksted .mod-krop { display: block; }
  .mod-række { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 10px; }
  .mod-række h3 { width: 100%; margin: 0; font-size: 17px; }
  .mod-række .mc { min-width: 0; width: auto; height: auto; padding: 8px 10px; font-size: 16px; opacity: .7; white-space: nowrap; }
  .mod-række .mc.valgt { opacity: 1; outline: 4px solid #fff; }
  .mod-stor { width: 100%; font-size: 22px; padding: 14px; margin-top: 6px; }
  .mod-titanknap { top: 108px; }
  .mod-titanknap .mc { width: auto; height: auto; padding: 8px 10px; white-space: nowrap; font-size: 16px; }`;
document.head.appendChild(stil);
