// ===== Mods til Broekraft =====
// Et mod er en lille fil i mappen mods/, som kun hentes, når barnet har slået det til i mod-portalen (🧩 Mods).
// Uden mods er spillet helt, som det plejer. Valgene gemmes på den enkelte tablet (localStorage: "broekraft-mods").
// Mods virker kun, når man spiller alene — sammen over serveren skal serveren kende dem først (se OVERDRAGELSE-CODEX-MODS.md).
//
// Tilføj et nyt mod: skriv en linje i MODS og lav filen mods/<fil>.js. Filen kan eksportere:
//  værktøj:  { id: { navn, mod: true, hold, tegn(set), byg(B, d) } } — nye ting til hotbaren (som i vaerktoej.js)
//  verdener: [ … ] — nye verdener (som i verdener.js)
//  start(api): kaldes, når verdenen er klar, og svarer et objekt med de kroge, mod'et vil bruge:
//    opdater(dt, tid)   hvert billede, mens man spiller        tegn(dt, tid)   hvert billede, også i pausen
//    tryk({ ray, hit, valgt, værk })  → true = mod'et tog sig af trykket
//    knust(hit)         en blok er hakket væk                   sat(s, x, y, z) en blok er sat
//    måSætte(s)         → false = blokken må ikke sættes        måFlyve()       → false = man må ikke flyve
//    skade(n)           spilleren er blevet ramt                varme()         spilleren står i lava eller ild
//    inventar()         → true = mod'et viser sit eget inventar hotbar(el)      hotbaren er lige tegnet
//    monsterVæk(m)      et monster er besejret
//  api er det, spil.js giver med (scene, verden, sp, Lyd, besked …) — se lavApi i spil.js.

// uhygge: 0 = slet ikke · 1 = 👻 lidt · 2 = 👻👻 uhyggeligt · 3 = 👻👻👻 meget uhyggeligt
export const MODS = [
  { id: "monsternat", fil: "monsternat.js", navn: "Monsternat", ikon: "🧟", uhygge: 2, farver: ["#1a1030", "#4a2a6a"],
    tekst: "Når det bliver mørkt, kommer zombier, skeletter og kæmpeedderkopper frem og jager dig. De brænder op, når solen står op.",
    hent: ["Graver zombier op…", "Samler skeletter…", "Slipper edderkopperne løs…"] },
  { id: "liv", fil: "liv.js", navn: "Hjerter og sult", ikon: "❤️", uhygge: 1, farver: ["#5a1020", "#c83a4a"],
    tekst: "Du får hjerter og bliver sulten. Monstre, lava og høje fald gør ondt — og mister du alle hjerter, vågner du i sengen igen.",
    hent: ["Maler hjerter røde…", "Bager brød…"] },
  { id: "vaaben", fil: "vaaben.js", navn: "Sværd og skjold", ikon: "⚔️", uhygge: 1, farver: ["#2a3a5a", "#7a9ac8"],
    tekst: "Sværd, bue og skjold, så du kan slås mod monstrene. De taber stjerner og hjerter, når du besejrer dem.",
    hent: ["Smeder sværd…", "Spænder buen…", "Pudser skjoldet…"] },
  { id: "slot", bane: true, fil: "slot.js", navn: "Det hjemsøgte slot", ikon: "🏰", uhygge: 2, farver: ["#141428", "#3a3a6a"],
    tekst: "En ny verden: et mørkt slot med spøgelser, der svæver gennem væggene, skeletter i salene og en skat i kælderen.",
    hent: ["Bygger tårne…", "Hænger spindelvæv op…", "Vækker spøgelserne…"] },
  { id: "skov", bane: true, fil: "skov.js", navn: "Skyggeskoven", ikon: "🌲", uhygge: 3, farver: ["#06120c", "#1f3a2a"],
    tekst: "En ny verden: en tåget skov, hvor øjne lyser mellem træerne, varulve hyler i måneskinnet, og en heks bor i sin hytte.",
    hent: ["Planter mørke træer…", "Lægger tågen ud…", "Tænder øjnene…"] },
  { id: "huler", bane: true, fil: "huler.js", navn: "Gravhulerne", ikon: "🦇", uhygge: 2, farver: ["#101010", "#4a3a2a"],
    tekst: "En ny verden dybt under jorden: mørke gange med flagermus og slimklatter — og en mumie, der vogter gravkammeret. Tag fakler med!",
    hent: ["Graver gange…", "Slukker lyset…", "Pakker mumien ind…"] },
  { id: "boss", fil: "boss.js", navn: "Kæmpemonstret", ikon: "👹", uhygge: 3, farver: ["#3a1408", "#a84a1a"],
    tekst: "Blæs i monsterhornet, og Stentrolden kommer. Han er kæmpestor, kaster sten og tramper, så jorden ryster. Kan du besejre ham?",
    hent: ["Vækker trolden…", "Samler kampesten…"] },
  { id: "blodmaane", fil: "blodmaane.js", navn: "Blodmåne", ikon: "🌕", uhygge: 3, farver: ["#2a0408", "#a81a1a"],
    tekst: "Nogle nætter bliver månen rød. Så kommer der dobbelt så mange monstre — og de taber dobbelt så gode skatte.",
    hent: ["Farver månen rød…", "Kalder på flere monstre…"] },
  { id: "overlevelse", fil: "overlevelse.js", navn: "Overlevelse", ikon: "🪓", uhygge: 0, farver: ["#2a4a1a", "#8ab84a"],
    tekst: "Du starter med tomme lommer. Saml blokke med hammeren, og byg dine egne ting i rygsækken. Man kan ikke flyve.",
    hent: ["Tømmer lommerne…", "Sliber øksen…", "Syr en rygsæk…"] },
  { id: "kaeledyr", fil: "kaeledyr.js", navn: "Kæledyr", ikon: "🐺", uhygge: 0, farver: ["#3a2a1a", "#c89a5a"],
    tekst: "Tæm en ulv, en kat eller en drageunge med godbidder. Den følger dig overalt, og ulven og dragen hjælper mod monstre.",
    hent: ["Bager godbidder…", "Kalder på ulven…", "Klækker en drageunge…"] },
  { id: "drikke", fil: "drikke.js", navn: "Trylledrikke", ikon: "🧪", uhygge: 0, farver: ["#1a3a2a", "#5ae08a"],
    tekst: "Bryg trylledrikke i heksegryden: bliv usynlig, hop kæmpehøjt, løb lynhurtigt, se i mørke eller svæv som en fjer.",
    hent: ["Tænder op under gryden…", "Rører rundt…", "Hælder på flasker…"] },
  { id: "stroem", fil: "stroem.js", navn: "Strøm og maskiner", ikon: "⚡", uhygge: 0, farver: ["#3a1a1a", "#e85a3a"],
    tekst: "Kontakter, kabler, lamper og faldlemme. Byg fælder, hemmelige døre og lys, der tænder med et tryk.",
    hent: ["Trækker kabler…", "Skruer pærer i…"] },
  { id: "flyv", fil: "flyv.js", navn: "Flyvende ting", ikon: "🪂", uhygge: 0, farver: ["#1a4a8a", "#8ad0ff"],
    tekst: "Glidevinger, en heksekost og raketstøvler. Svæv ned fra bjergene, flyv hurtigt rundt, og hop op på hustagene.",
    hent: ["Syr vinger…", "Fejer med kosten…", "Tanker støvlerne…"] },
  { id: "baner", fil: "baner.js", navn: "Minibaner", ikon: "🏁", uhygge: 0, farver: ["#3a3a3a", "#e8e8e8"],
    tekst: "Byg din egen forhindringsbane med startflag, checkpoints og mål. Stopuret tager tid — kan de andre slå din rekord?",
    hent: ["Hejser flagene…", "Trækker stopuret op…"] },
  { id: "vejr", fil: "vejr.js", navn: "Vejr og årstider", ikon: "⛈️", uhygge: 1, farver: ["#2a3a4a", "#8aa0b8"],
    tekst: "Tordenvejr med lyn, der slår ned, tæt tåge, snestorm og efterår med blade, der falder. Vejrstaven bestemmer vejret.",
    hent: ["Samler skyer…", "Lader lynene op…", "Ryster træerne…"] },
  // ---------- Anden omgang: toiletmonstre, titaner og meget mere ----------
  { id: "toiletter", fil: "toiletter.js", navn: "Toiletmonstre", ikon: "🚽", uhygge: 1, farver: ["#2a5a8a", "#9ad0f0"],
    tekst: "Fjollede toiletter med hoveder hopper rundt og går efter dig — dag og nat. Nogle flyver, og nogle er store.",
    hent: ["Skyller ud…", "Sætter hoveder i kummerne…", "Slipper toiletterne løs…"] },
  { id: "titaner", fil: "titaner.js", navn: "Titanerne", ikon: "🤖", uhygge: 1, farver: ["#1a2a5a", "#5a8af0"],
    tekst: "Titanfløjten kalder en kæmpe titan på ti blokkes højde, der kæmper for dig. Om natten kan Skyggetitanen komme.",
    hent: ["Smeder titanben…", "Lader lynkanonerne…", "Vækker titanerne…"] },
  { id: "mintitan", fil: "mintitan.js", navn: "Byg din egen titan", ikon: "🦾", uhygge: 0, farver: ["#3a1a5a", "#b06af0"],
    tekst: "Vælg farve, hoved, arme, størrelse og kraft — og BLIV titanen. Du ser dig selv udefra og er kæmpestor.",
    hent: ["Åbner værkstedet…", "Skruer arme på…", "Tænder titankernen…"] },
  { id: "kamera", fil: "kamera.js", navn: "Se dig selv", ikon: "👁️", uhygge: 0, farver: ["#1a4a4a", "#5ad0c8"],
    tekst: "En 👁-knap flytter kameraet ud, så du ser dig selv bagfra eller forfra, mens du går, bygger og slås.",
    hent: ["Pudser linsen…", "Bygger din figur…"] },
  { id: "titanby", bane: true, fil: "titanby.js", navn: "Titanbyen", ikon: "🏙️", uhygge: 1, farver: ["#3a4a5a", "#a8c0d8"],
    tekst: "En ny verden: en storby, hvor toiletmonstrene kommer i bølger. Hver femte bølge kommer Kæmpetoilettet!",
    hent: ["Bygger højhuse…", "Maler vejstriber…", "Tæller bølger…"] },
  { id: "kaempetoilet", fil: "kaempetoilet.js", navn: "Kæmpetoilettet", ikon: "🪠", uhygge: 2, farver: ["#5a4a0a", "#f0c020"],
    tekst: "Den gyldne sugekop kalder på Kæmpetoilettet — et toilet så stort som et hus, med livsbjælke. Kan du skylle det ud?",
    hent: ["Pudser sugekoppen…", "Fylder cisternen…"] },
  { id: "laser", fil: "laser.js", navn: "Laserøjne", ikon: "🕶️", uhygge: 0, farver: ["#5a0a0a", "#ff4a4a"],
    tekst: "Laserbrillerne skyder røde stråler fra øjnene. Monstre får et rap, og blokke brænder væk — helt op til 40 blokke væk.",
    hent: ["Sliber linser…", "Lader laseren…"] },
  { id: "stoerrelse", fil: "stoerrelse.js", navn: "Vokse og krympe", ikon: "🔬", uhygge: 0, farver: ["#1a4a1a", "#8af06a"],
    tekst: "To stråler: den grønne får dyr og monstre til at vokse, den lilla får dem til at krympe. En kæmpeko? Tryk bare igen.",
    hent: ["Måler koen…", "Blander vokse-saft…"] },
  { id: "riddere", fil: "riddere.js", navn: "Ridderhæren", ikon: "🛡️", uhygge: 0, farver: ["#3a3a4a", "#b8c0d0"],
    tekst: "Ridderbanneret kalder riddere i rustning, der følger dig og slås mod monstrene. Du kan have fem ad gangen.",
    hent: ["Pudser rustninger…", "Hejser banneret…"] },
  { id: "skattejagt", fil: "skattejagt.js", navn: "Skattejagt", ikon: "🧭", uhygge: 0, farver: ["#5a3a0a", "#f0c050"],
    tekst: "Et kompas nederst på skærmen viser vej til en gemt skattekiste med stjerner. Finder du den, gemmer der sig en ny.",
    hent: ["Graver kister ned…", "Tegner skattekort…"] },
  { id: "meteor", fil: "meteor.js", navn: "Meteorregn", ikon: "☄️", uhygge: 1, farver: ["#3a1a0a", "#ff8c3a"],
    tekst: "Brændende meteorer falder fra himlen og slår kratere med guld og diamanter i bunden. Meteorstaven kalder dem ned.",
    hent: ["Varmer sten op…", "Sigter fra rummet…"] },
  { id: "ufo", fil: "ufo.js", navn: "Ufoer", ikon: "🛸", uhygge: 1, farver: ["#0a2a2a", "#6aff8a"],
    tekst: "Flyvende tallerkener skyder grønne stråler og suger dyrene op. Skyd dem ned, før de flyver væk med koen!",
    hent: ["Pudser tallerkenen…", "Tænder sugestrålen…"] },
  { id: "drage", fil: "drage.js", navn: "Ridedragen", ikon: "🐲", uhygge: 0, farver: ["#0a3a1a", "#5ad86a"],
    tekst: "Dragefløjten kalder en stor drage, du kan ride på. Du flyver på dens ryg, ser den udefra — og den spyr ild.",
    hent: ["Vækker dragen…", "Spænder sadlen…", "Tænder ilden…"] },
  { id: "superkraft", fil: "superkraft.js", navn: "Superkræfter", ikon: "🧤", uhygge: 0, farver: ["#3a3a0a", "#f0e04a"],
    tekst: "Lynhandsken får lyn til at slå ned, hvor du trykker. Ishandsken fryser monstrene til is og laver vand om til is.",
    hent: ["Fanger lyn…", "Fryser handsker…"] },
  { id: "tyngde", fil: "tyngde.js", navn: "Tyngdeknappen", ikon: "🌙", uhygge: 0, farver: ["#1a1a4a", "#8a9af0"],
    tekst: "En knap, der ændrer tyngdekraften: hop som på månen, som en hoppebold — eller dal ned som en fjer.",
    hent: ["Slukker for tyngdekraften…", "Puster månen op…"] },
];

// ---------- Hvad er hentet, og hvad er slået til? ----------
const NØGLE = "broekraft-mods";
function læsTilstand() {
  try {
    const t = JSON.parse(localStorage.getItem(NØGLE)) || {};
    const kendt = id => MODS.some(m => m.id === id);
    return { hentet: (t.hentet || []).filter(kendt), til: (t.til || []).filter(kendt) };
  } catch (_) { return { hentet: [], til: [] }; }
}
const tilstand = læsTilstand(), fraStart = [...tilstand.til].sort().join();
const gemTilstand = () => { try { localStorage.setItem(NØGLE, JSON.stringify(tilstand)); } catch (_) {} };
export const modTil = id => tilstand.til.includes(id);
// Noget, et mod vil huske (fx kæledyrene): ét sted pr. mod
export const modLæs = (id, std) => { try { return JSON.parse(localStorage.getItem(`broekraft-mod-${id}`)) ?? std; } catch (_) { return std; } };
export const modSkriv = (id, v) => { try { localStorage.setItem(`broekraft-mod-${id}`, JSON.stringify(v)); } catch (_) {} };

// ---------- Kernen: holder styr på de mods, der er slået til, og kalder deres kroge ----------
class Kerne {
  constructor() { this.moduler = []; this.aktive = []; this.kraft = { fart: 1, hop: 1, fald: 0, usynlig: false, øje: 1, række: 0 }; this.usårlig = 0; this.api = null; this.flyvFri = false; }   // flyvFri: dragen må flyve, selv om et andet mod siger nej
  har(id) { return this.moduler.some(m => m.def.id === id); }
  // Hent filerne til de mods, der er slået til (går én galt, springes den over)
  async hent({ VÆRKTØJ, VERDENER }) {
    for (const def of MODS) {
      if (!modTil(def.id)) continue;
      try {
        const modul = await import(`./mods/${def.fil}`);
        if (modul.værktøj) for (const [id, v] of Object.entries(modul.værktøj)) VÆRKTØJ[id] = { ...v, mod: def.id };
        if (modul.verdener) for (const v of modul.verdener) if (!VERDENER.some(x => x.id === v.id)) VERDENER.push({ ...v, mod: def.id });
        this.moduler.push({ def, modul });
      } catch (fejl) { console.error(`Mod'et ${def.navn} kunne ikke hentes`, fejl); }
    }
    document.body.classList.toggle("har-mods", this.moduler.length > 0);
    return this;
  }
  // Verdenen er klar: start hvert mod (et mod kan vælge kun at virke i nogle verdener ved at svare ingenting)
  start(api) {
    this.api = api; api.kerne = this; api.kraft = this.kraft;
    this.lys = new api.THREE.Color(0, 0, 0); this.mørkVerden = !!api.cfg.altidNat;
    api.mod = id => this.aktive.find(a => a.id === id) || null;
    api.skadSpiller = (n, fra) => this.skadSpiller(n, fra);
    // ⭐ stjerner fra mods tæller med i verdenens stjerner (tælleren vises, så snart man har fået den første)
    api.stjerne = n => { api.cfg.point = true; document.body.classList.add("med-point"); api.nyePoint(n); };
    // Læg en ting fra et mod i hotbaren — men kun første gang i hver verden, så barnets egen hotbar får lov at være
    // (den tager pladsen fra en almindelig byggeblok — ikke fra fakler, senge, døre, værktøj eller det, man holder)
    api.givEnGang = navn => {
      const g = api.gemt.modGivet ??= [], hb = api.gemt.hotbar, v = navn.slice(2);
      if (g.includes(navn) || !api.VÆRKTØJ[v]) return;
      g.push(navn);
      if (hb.some(s => s.v === v)) return;
      const almindelig = s => { const b = s.blok != null && api.BLOKKE[s.blok]; return b && !b.lyser && !b.seng && !b.dør && !b.tnt && !b.kryds; };
      let plads = -1;
      for (let i = hb.length - 1; i >= 0 && plads < 0; i--) if (i !== api.gemt.valgt && almindelig(hb[i])) plads = i;
      if (plads < 0 || hb.filter(almindelig).length <= 2) return;   // der skal også være plads til at bygge: tingen ligger under 🧩 i inventaret
      hb[plads] = { v }; api.gemSnart();
    };
    lavHud();
    for (const { def, modul } of this.moduler) {
      try { const a = modul.start?.(api); if (a) { a.id = def.id; this.aktive.push(a); } }
      catch (fejl) { console.error(`Mod'et ${def.navn} kunne ikke starte`, fejl); }
    }
  }
  // Kald en krog i alle mods (et mod, der fejler, må ikke vælte de andre)
  kald(navn, ...a) {
    for (const m of this.aktive) if (m[navn]) { try { m[navn](...a); } catch (fejl) { this.fejl(m, fejl); } }
  }
  // … og spørg dem: svarer det første, der siger `svar` (fx true = "det tog jeg mig af", false = "det må man ikke")
  spørg(navn, svar, ...a) {
    for (const m of this.aktive) if (m[navn]) { try { if (m[navn](...a) === svar) return true; } catch (fejl) { this.fejl(m, fejl); } }
    return false;
  }
  fejl(m, fejl) { if (!m.fejlVist) { m.fejlVist = true; console.error(`Fejl i mod'et ${m.id}`, fejl); } }
  opdater(dt, tid) {
    this.usårlig = Math.max(0, this.usårlig - dt);
    Object.assign(this.kraft, { fart: 1, hop: 1, fald: 0, usynlig: false, øje: 1, række: 0 });   // hvert mod lægger sine kræfter på igen hvert billede
    this.kald("opdater", dt, tid);
  }
  // Hvert billede: mods tegner deres ting — og kan lyse verdenen lidt op (natsyn, en fakkel i hånden)
  tegn(dt, tid) {
    if (!this.aktive.length) return;
    const { nyU, valgtTing, BLOKKE } = this.api, s = valgtTing();
    this.lys.setRGB(0, 0, 0);
    if (this.mørkVerden && s.blok != null && BLOKKE[s.blok]?.lyser) this.lys.setRGB(0.2, 0.15, 0.09);   // faklen i hånden lyser lidt op i de mørke verdener
    this.kald("tegn", dt, tid);
    if (nyU?.uNatsyn) nyU.uNatsyn.value.lerp(this.lys, Math.min(1, dt * 4));
  }
  tryk(t) {
    if (this.spørg("låst", true, t)) return true;                   // fx Overlevelse: den ting har man ikke bygget endnu
    if (this.spørg("tryk", true, t)) return true;
    return !!t.værk?.mod;                                           // et mod-værktøj sætter aldrig en blok
  }
  // Spilleren bliver ramt: et skub væk, et rødt glimt — og mister hjerter, hvis "Hjerter og sult" er slået til
  skadSpiller(n, fra) {
    const { sp, Lyd } = this.api;
    if (this.usårlig > 0 || this.spørg("skjold", true, n, fra)) return false;
    this.usårlig = 0.7;
    if (fra) {
      const dx = sp.pos.x - fra.x, dz = sp.pos.z - fra.z, l = Math.hypot(dx, dz) || 1;
      sp.vel.x = dx / l * 7; sp.vel.z = dz / l * 7; sp.vel.y = Math.max(sp.vel.y, 5); sp.jord = false;
    }
    Lyd.av(); glimt("rgba(220,20,30,.45)");
    this.api.ryst(0.25);
    this.kald("skade", n);
    return true;
  }
}

// Et kort, farvet glimt over hele skærmen (rødt = av, grønt = helbredt)
let glimtEl = null, glimtT = 0;
export function glimt(farve) {
  if (!glimtEl) { glimtEl = document.createElement("div"); glimtEl.id = "modGlimt"; document.body.appendChild(glimtEl); }
  glimtEl.style.background = `radial-gradient(ellipse at center, transparent 35%, ${farve} 100%)`;
  glimtEl.style.transition = "none"; glimtEl.style.opacity = "1";
  clearTimeout(glimtT);
  glimtT = setTimeout(() => { glimtEl.style.transition = "opacity .5s"; glimtEl.style.opacity = "0"; }, 60);
}

// Der, hvor mods viser deres egne ting på skærmen (hjerter, stopur, bossens liv …)
let hud = null;
function lavHud() {
  if (hud) return hud;
  hud = document.createElement("div"); hud.id = "modHud";
  document.body.appendChild(hud);
  return hud;
}
// Et felt i mod-hud'en: plads = "top" (midt foroven), "venstre" (under knapperne) eller "bund" (over hotbaren)
export function hudFelt(plads, klasse = "") {
  const el = document.createElement("div");
  el.className = `mod-felt mod-${plads} ${klasse}`;
  // felterne i venstre side står under hinanden i én søjle, så drikke, "Stå af" og tyngdekraft ikke ligger oven i hinanden
  let mor = lavHud();
  if (plads === "venstre") {
    mor = mor.querySelector(".mod-søjle") || mor.appendChild(Object.assign(document.createElement("div"), { className: "mod-søjle" }));
  }
  mor.appendChild(el);
  return el;
}
// Et vindue med en overskrift og et gitter af valg (rygsækken, heksegryden …) — bruger spillets egne overlay-klasser
export function modVindue(id, titel) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div"); el.id = id; el.className = "overlay skjult";
    el.innerHTML = `<button class="mc lille luk" aria-label="Luk">✖</button><div class="indhold"><div class="panel mod-panel"><h2></h2><div class="mod-krop"></div></div></div>`;
    document.body.appendChild(el);
  }
  el.querySelector("h2").textContent = titel;
  return { el, krop: el.querySelector(".mod-krop"), lukKnap: el.querySelector(".luk") };
}

export async function indlæsMods(spil) { return new Kerne().hent(spil); }
export const ingenMods = () => new Kerne();

// ---------- Mod-portalen: her henter man mods og slår dem til og fra ----------
const SPØGELSER = n => (n ? "👻".repeat(n) : "🙂");
const UHYGGE = ["Ikke uhyggeligt", "Lidt uhyggeligt", "Uhyggeligt", "Meget uhyggeligt"];
export function lavPortal({ vis, luk, Lyd, vedÆndring }) {
  const el = document.createElement("div");
  el.id = "mods"; el.className = "overlay skjult";
  el.innerHTML = `<button class="mc lille luk" aria-label="Luk">✖</button>
    <div class="indhold">
      <h1 class="logo" style="font-size: clamp(34px, 7vw, 56px)">MODS</h1>
      <div class="mod-faner"></div>
      <div class="verden-her mod-forklaring"></div>
      <div class="mod-filter"></div>
      <div class="verden-grid" id="modGrid"></div>
      <button class="mc mod-brug skjult">▶ Brug ændringerne</button>
    </div>`;
  document.body.appendChild(el);
  const grid = el.querySelector("#modGrid"), brug = el.querySelector(".mod-brug"), filterEl = el.querySelector(".mod-filter");
  const fanerEl = el.querySelector(".mod-faner"), forklaring = el.querySelector(".mod-forklaring");
  // To faner: mods (ting, monstre og kræfter i de verdener, man har) og baner (helt nye verdener)
  const FANER = { mods: ["🧩 Mods", "Hent et mod, og slå det til. Det virker i alle dine verdener. 👻 viser, hvor uhyggeligt det er."],
    baner: ["🗺️ Baner", "En bane er en helt ny verden. Hent den, og vælg den bagefter under 🌍 Verdener."] };
  let filter = "alle", fane = "mods";
  const FILTRE = [["alle", "⭐ Alle"], ["uhygge", "👻 Uhyggelige"], ["andet", "🙂 Andre"], ["til", "✅ Slået til"]];
  const ændret = () => [...tilstand.til].sort().join() !== fraStart;
  const lukPortal = () => { Lyd.klik(); if (ændret()) vedÆndring(); else luk("mods"); };
  el.querySelector(".luk").addEventListener("click", lukPortal);
  brug.addEventListener("click", lukPortal);

  function kort(m) {
    const k = document.createElement("div");
    k.className = "verden-kort mod-kort" + (modTil(m.id) ? " til" : "");
    k.style.background = `linear-gradient(165deg, ${m.farver[0]}, ${m.farver[1]})`;
    const hentet = tilstand.hentet.includes(m.id);
    // Øverst et rigtigt billede fra spillet, så man kan se, hvad man får (mangler billedet, vises boksen uden)
    k.innerHTML = `<img class="mod-billede" src="mods/billeder/${m.id}.jpg" alt="" loading="lazy" onerror="this.remove()">
      <div class="verden-top"><span class="verden-ikon">${m.ikon}</span><span class="mod-uhygge" title="${UHYGGE[m.uhygge]}">${SPØGELSER(m.uhygge)}</span></div>
      <div class="verden-navn">${m.navn}</div><div class="verden-tekst">${m.tekst}</div>
      <div class="mod-bar skjult"><div class="mod-fyld"></div></div><div class="mod-status"></div>`;
    const knap = document.createElement("button");
    knap.className = "mc";
    knap.textContent = !hentet ? "⬇ Hent" : modTil(m.id) ? "✅ Slået til" : "⭕ Slået fra";
    knap.addEventListener("click", () => (tilstand.hentet.includes(m.id) ? skift(m) : hent(m, k, knap)));
    k.appendChild(knap);
    return k;
  }
  // "Download": en lille bjælke, mens mod'et bliver gjort klar — og så er det slået til
  function hent(m, k, knap) {
    Lyd.klar(); Lyd.klik();
    knap.disabled = true;
    const bar = k.querySelector(".mod-bar"), fyld = k.querySelector(".mod-fyld"), status = k.querySelector(".mod-status");
    bar.classList.remove("skjult");
    let p = 0;
    (function trin() {
      p = Math.min(100, p + 5 + Math.random() * 11);
      fyld.style.width = p + "%";
      status.textContent = `${m.hent[Math.min(m.hent.length - 1, Math.floor(p / 100 * m.hent.length))]} ${Math.round(p)}%`;
      Lyd.klik();
      if (p < 100) { setTimeout(trin, 80 + Math.random() * 90); return; }
      tilstand.hentet.push(m.id); tilstand.til.push(m.id); gemTilstand();
      Lyd.æg();
      setTimeout(tegn, 500);
    })();
  }
  function skift(m) {
    Lyd.klar(); Lyd.vælg();
    const i = tilstand.til.indexOf(m.id);
    if (i >= 0) tilstand.til.splice(i, 1); else tilstand.til.push(m.id);
    gemTilstand(); tegn();
  }
  function tegn() {
    fanerEl.innerHTML = "";
    for (const [id, [navn]] of Object.entries(FANER)) {
      const f = document.createElement("button"), antal = MODS.filter(m => !!m.bane === (id === "baner")).length;
      f.className = "mc mod-fane" + (id === fane ? " valgt" : ""); f.textContent = `${navn} (${antal})`;
      f.addEventListener("click", () => { fane = id; Lyd.klik(); tegn(); });
      fanerEl.appendChild(f);
    }
    forklaring.textContent = FANER[fane][1];
    filterEl.innerHTML = "";
    for (const [id, navn] of FILTRE) {
      const f = document.createElement("button");
      f.className = "inv-fane" + (id === filter ? " valgt" : ""); f.style.setProperty("--kat", "#8a4ad8");
      f.textContent = navn;
      f.addEventListener("click", () => { filter = id; Lyd.klik(); tegn(); });
      filterEl.appendChild(f);
    }
    grid.innerHTML = "";
    const viste = MODS.filter(m => !!m.bane === (fane === "baner")).filter(m => filter === "alle" || (filter === "uhygge" ? m.uhygge >= 2 : filter === "andet" ? m.uhygge < 2 : modTil(m.id)));
    for (const m of viste) grid.appendChild(kort(m));
    if (!viste.length) grid.innerHTML = `<div class="verden-her">${filter === "til" ? "Du har ikke slået nogen til endnu." : "Der er ingen her."}</div>`;
    brug.classList.toggle("skjult", !ændret());
  }
  return { vis() { tegn(); vis("mods"); }, antalTil: () => tilstand.til.length };
}

// ---------- Udseendet (portalen og mod-hud'en) ----------
const stil = document.createElement("style");
stil.textContent = `
  #modGlimt { position: fixed; inset: 0; pointer-events: none; opacity: 0; z-index: 4; }
  #modHud { position: fixed; inset: 0; pointer-events: none; z-index: 5; display: none; font-family: inherit; }
  .i-gang #modHud { display: block; }
  .foto #modHud { display: none !important; }
  .mod-billede { display: block; width: 100%; aspect-ratio: 8 / 5; object-fit: cover; border: 3px solid #111; margin-bottom: 8px; background: #0006; }
  .mod-faner { display: flex; gap: 10px; justify-content: center; margin: 4px 0 10px; }
  .mod-fane { min-width: 0; padding: 12px 18px; font-size: 20px; opacity: .65; }
  .mod-fane.valgt { opacity: 1; outline: 4px solid #fff; }
  .mod-felt { position: absolute; color: #fff; text-shadow: 2px 2px 0 #000; font-size: 20px; }
  .mod-top { top: 10px; left: 50%; transform: translateX(-50%); text-align: center; }
  .mod-søjle { position: absolute; top: 64px; left: 10px; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
  .mod-felt.mod-venstre { position: static; }
  .mod-bund { bottom: calc(env(safe-area-inset-bottom, 0px) + 92px); left: 50%; transform: translateX(-50%); text-align: center; white-space: nowrap; }
  .mod-felt button { pointer-events: auto; }
  .mod-filter { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin: 4px 0 12px; }
  .mod-kort.til { outline: 4px solid #7dff6a; }
  .mod-kort .verden-top { justify-content: space-between; }
  .mod-uhygge { font-size: 22px; background: rgba(0,0,0,.35); padding: 2px 8px; border-radius: 4px; }
  .mod-bar { height: 16px; background: #2a2a2a; border: 3px solid #111; margin: 6px 0 2px; }
  .mod-fyld { height: 100%; width: 0; background: linear-gradient(#b98aff, #7a3ad8); transition: width .08s; }
  .mod-status { min-height: 18px; font-size: 14px; color: #fff; text-shadow: 1px 1px 0 #000; }
  .mod-brug { margin-top: 16px; position: sticky; bottom: 8px; }
  .mod-panel { max-width: 720px; }
  .mod-krop { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .mod-valg { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 6px; min-width: 0; width: 100%; font-size: 16px; }
  .mod-valg b { font-size: 34px; line-height: 1; }
  .mod-valg small { font-size: 13px; opacity: .85; }
  .mod-valg img { width: 44px; height: 44px; image-rendering: pixelated; }
  .mod-linje { grid-column: 1 / -1; font-size: 18px; margin: 6px 0 0; }
  .slot .mod-antal { position: absolute; right: 2px; bottom: 0; font-size: 15px; color: #fff; text-shadow: 1px 1px 0 #000, -1px -1px 0 #000; pointer-events: none; }
  .slot.mod-tom img { opacity: .3; }
`;
document.head.appendChild(stil);
