// ===== Mod: Overlevelse =====
// Nu har man ikke uendeligt mange blokke: man har kun det, man selv har samlet. Slå en blok i stykker med hammeren,
// så ryger den i rygsækken — og sætter man den, er den brugt. Tallet på hotbaren viser, hvor mange man har.
// "⋯" åbner rygsækken i stedet for det store inventar. Der kan man også bygge nye ting af det, man har samlet.
// Man kan ikke flyve.
// Værktøj (hammeren, spanden, sværdet …) bliver ikke brugt op.
import { modVindue, modTil } from "../mods.js";

// giver: [blok, antal] · koster: { blok: antal }
const OPSKRIFTER = [
  { giver: ["Planker", 4], koster: { Træstamme: 1 } },
  { giver: ["Mørke planker", 4], koster: { "Mørk stamme": 1 } },
  { giver: ["Birkeplanker", 4], koster: { Birkestamme: 1 } },
  { giver: ["Fakkel", 4], koster: { Planker: 1, Kulmalm: 1 } },
  { giver: ["Fakkel", 2], koster: { Planker: 1, Blade: 2 } },
  { giver: ["Trækasse", 1], koster: { Planker: 6 } },
  { giver: ["Trædør", 1], koster: { Planker: 4 } },
  { giver: ["Hegn", 4], koster: { Planker: 3 } },
  { giver: ["Seng", 1], koster: { Planker: 3, Blade: 3 } },
  { giver: ["Brosten", 4], koster: { Sten: 4 } },
  { giver: ["Stenmursten", 4], koster: { Brosten: 4 } },
  { giver: ["Mursten", 4], koster: { Jord: 2, Sand: 2 } },
  { giver: ["Glas", 2], koster: { Sand: 2 } },
  { giver: ["Vindue", 2], koster: { Glas: 2, Planker: 1 } },
  { giver: ["Sandsten", 2], koster: { Sand: 4 } },
  { giver: ["Lanterne", 1], koster: { Fakkel: 1, Jernmalm: 1 } },
  { giver: ["Ildsted", 1], koster: { Sten: 3, Planker: 2 } },
  { giver: ["Jernblok", 1], koster: { Jernmalm: 4 } },
  { giver: ["Jerndør", 1], koster: { Jernmalm: 3 } },
  { giver: ["Guld", 1], koster: { Guldmalm: 4 } },
  { giver: ["Diamant", 1], koster: { Diamantmalm: 4 } },
  { giver: ["Bogreol", 1], koster: { Planker: 4, Blade: 2 } },
  { giver: ["Heksegryde", 1], koster: { Jernmalm: 3, Sten: 2 } },
  { giver: ["Strømkabel", 6], koster: { Jernmalm: 1, Kulmalm: 1 } },
  { giver: ["Kontakt", 1], koster: { Sten: 1, Planker: 1 } },
  { giver: ["Strømlampe", 1], koster: { Glas: 1, Kulmalm: 1 } },
  { giver: ["TNT", 1], koster: { Sand: 4, Kulmalm: 2 } },
  { giver: ["Kage", 1], koster: { Hvede: 3 } },
];
const STARTPAKKE = { Planker: 12, Fakkel: 6, Seng: 1 };

export function start(api) {
  const { gemt, BLOKKE, ID, besked, Lyd, cfg } = api;
  if (cfg.undervand) return null;
  const nyt = !gemt.modLager, lager = gemt.modLager ??= {};          // blokkens nummer → hvor mange man har
  if (nyt) for (const [navn, n] of Object.entries(STARTPAKKE)) if (ID[navn] != null) lager[ID[navn]] = n;
  const har = id => lager[id] | 0;
  const giv = (id, n) => { lager[id] = Math.max(0, har(id) + n); if (!lager[id]) delete lager[id]; };
  // en åben dør eller en tændt lampe tæller som den almindelige udgave
  const grund = id => { const b = BLOKKE[id]; if (b?.dør && b.åben && ID[b.dør] != null) return ID[b.dør]; if (b?.tændt && ID[b.skifter] != null) return ID[b.skifter]; return id; };
  const gyldig = o => ID[o.giver[0]] != null && Object.keys(o.koster).every(k => ID[k] != null) && (!BLOKKE[ID[o.giver[0]]].mod || modTil(BLOKKE[ID[o.giver[0]]].mod));
  const kanLave = o => Object.entries(o.koster).every(([k, n]) => har(ID[k]) >= n);
  const ikon = id => `<img src="${api.ikonFor({ blok: id })}" alt="">`;

  // Rygsækken: det, man har (tryk = læg i hotbaren), og det, man kan bygge
  function visRygsæk() {
    const w = modVindue("modRygsæk", "🎒 Rygsækken");
    w.lukKnap.onclick = () => api.luk("modRygsæk");
    w.krop.innerHTML = `<h3>Det har du samlet</h3><div class="mod-gitter" data-d="har"></div><h3>🔨 Byg nyt</h3><div class="mod-gitter" data-d="byg"></div>`;
    const harEl = w.krop.querySelector('[data-d="har"]'), bygEl = w.krop.querySelector('[data-d="byg"]');
    const ting = Object.keys(lager).map(Number).filter(id => BLOKKE[id]);
    if (!ting.length) harEl.innerHTML = `<p>Rygsækken er tom. Slå blokke i stykker med hammeren 🔨 for at samle dem.</p>`;
    for (const id of ting) {
      const k = document.createElement("button");
      k.className = "mc mod-valg"; k.innerHTML = `${ikon(id)}${BLOKKE[id].navn}<small>× ${har(id)}</small>`;
      k.addEventListener("click", () => { api.luk("modRygsæk"); api.givBlok(BLOKKE[id].navn); });
      harEl.appendChild(k);
    }
    for (const o of OPSKRIFTER.filter(gyldig)) {
      const id = ID[o.giver[0]], k = document.createElement("button"), ok = kanLave(o);
      k.className = "mc mod-valg" + (ok ? "" : " mod-mangler");
      k.innerHTML = `${ikon(id)}${o.giver[1]} × ${o.giver[0]}<small>${Object.entries(o.koster).map(([navn, n]) => `${n} ${navn}`).join(" + ")}</small>`;
      k.addEventListener("click", () => {
        if (!kanLave(o)) { Lyd.modLyd("klik"); besked(`Du mangler: ${Object.entries(o.koster).filter(([navn, n]) => har(ID[navn]) < n).map(([navn, n]) => `${n - har(ID[navn])} ${navn}`).join(" og ")}`, 2500); return; }
        for (const [navn, n] of Object.entries(o.koster)) giv(ID[navn], -n);
        giv(id, o.giver[1]); Lyd.modLyd("klang"); api.gemSnart(); api.tegnHotbar(); visRygsæk();
      });
      bygEl.appendChild(k);
    }
    // ting fra de andre mods (sværd, drikke, vinger …) bliver ikke brugt op og kan altid hentes her
    const modTing = Object.keys(api.VÆRKTØJ).filter(v => api.VÆRKTØJ[v].byg && !api.VÆRKTØJ[v].skjult);
    if (modTing.length) {
      w.krop.insertAdjacentHTML("beforeend", `<h3>🧩 Ting fra dine mods</h3><div class="mod-gitter" data-d="ting"></div>`);
      for (const v of modTing) {
        const k = document.createElement("button");
        k.className = "mc mod-valg"; k.innerHTML = `<img src="${api.ikonFor({ v })}" alt="">${api.VÆRKTØJ[v].navn}`;
        k.addEventListener("click", () => { api.luk("modRygsæk"); api.givBlok("v:" + v); });
        w.krop.querySelector('[data-d="ting"]').appendChild(k);
      }
    }
    api.vis("modRygsæk");
  }
  if (nyt) setTimeout(() => besked("🎒 Overlevelse: slå blokke i stykker for at samle dem. Tryk ⋯ for at åbne rygsækken og bygge nyt", 7000), 5000);

  return {
    måFlyve() { besked("🎒 I Overlevelse kan man ikke flyve", 1800); return false; },
    måSætte(s) {
      if (s.blok == null || har(s.blok) > 0) return true;
      besked(`🎒 Du har ikke flere ${BLOKKE[s.blok].navn}. Saml nogle med hammeren`, 2000); Lyd.modLyd("klik");
      return false;
    },
    sat(s) { if (s.blok != null) { giv(s.blok, -1); api.tegnHotbar(); } },
    knust(hit) { const id = grund(hit.id); if (!BLOKKE[id] || BLOKKE[id].væske) return; giv(id, 1); api.tegnHotbar(); api.gemSnart(); },
    inventar() { visRygsæk(); return true; },
    // tallet på hver plads i hotbaren
    hotbar(el) {
      el.querySelectorAll(".slot").forEach(k => {
        const s = gemt.hotbar[+k.dataset.i];
        if (!s || s.blok == null) return;
        const tal = document.createElement("span");
        tal.className = "mod-antal" + (har(s.blok) ? "" : " nul"); tal.textContent = har(s.blok);
        k.appendChild(tal);
      });
    },
  };
}

const stil = document.createElement("style");
stil.textContent = `.slot { position: relative; }
  .mod-antal { position: absolute; right: 2px; bottom: 0; font-size: 15px; color: #fff; text-shadow: 1px 1px 0 #000, -1px -1px 0 #000; pointer-events: none; }
  .mod-antal.nul { color: #ff6a5a; }
  .mod-gitter { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; margin-bottom: 14px; }
  .mod-gitter p { grid-column: 1 / -1; }
  #modRygsæk .mod-krop { display: block; }
  .mod-mangler { opacity: .5; }`;
document.head.appendChild(stil);
