// ===== Den uendelige verden: landet laves stykke for stykke (søjler på 16 × 16), mens man går =====
// Samme frø giver altid det samme land, så kun det, børnene bygger og graver, skal gemmes.
// Årstiderne ligger efter sted: nord (−z) er vinter, syd (+z) sommer, øst (+x) efterår og vest (−x) forår.
// Midt i ligger hjemmet: en plads med lygter, en togstation, stenringen, spådamens telt, en butik,
// guldkisten og en luftballon — og fire stier og fire togbaner ud til årstiderne.
// Ude i landet: landsbyer (med en spådame i et telt), krystalgrotter i bjergene, kæmpetræer med
// trætophus og langt mod syd en dinojungle.
// Filen har ingen imports, så både spillet (spil.js) og serveren (verdener.js) kan bruge den.

export const STØRRELSE = 65536;                 // blokke i hver retning — i praksis uendeligt for små ben
export const MIDT = STØRRELSE / 2;              // her starter man (så koordinaterne aldrig bliver negative)
export const HAVNIVEAU = 14;                    // vandet går op til og med denne højde
export const HJEMHØJDE = 18;                    // pladsen derhjemme ligger i denne højde
export const TOG_Y = 24;                        // togbanen kører på søjler i denne højde (og i tunnel gennem bjergene)
export const STATION_HVER = 400;                // en station for hver 400 blokke ud ad hver bane
export const BANELÆNGDE = 2400;                 // så langt ud går banerne (seks stationer)

// De fire togbaner fra stationen derhjemme
export const BANER = [
  { navn: "vinter", ikon: "❄️", tekst: "Vinterlandet", dx: 0, dz: -1 },
  { navn: "sommer", ikon: "☀️", tekst: "Sommerlandet", dx: 0, dz: 1 },
  { navn: "efterår", ikon: "🍂", tekst: "Efterårslandet", dx: 1, dz: 0 },
  { navn: "forår", ikon: "🌸", tekst: "Forårslandet", dx: -1, dz: 0 },
];

// Tingene på hjemmepladsen (verdens-koordinater)
const H0 = HJEMHØJDE + 1;
export const HJEMSTED = {
  spådame: { x: MIDT + 12, y: H0, z: MIDT - 12 },          // teltet (spådamen står i midten)
  butik: { x: MIDT - 12, y: H0, z: MIDT + 12 },            // boden (købmanden står bag disken)
  kiste: { x: MIDT + 3, y: H0, z: MIDT + 3 },              // guldkisten
  ballon: { x: MIDT - 12, y: H0, z: MIDT - 12 },           // luftballonen står fortøjet her
  station: { x: MIDT, y: TOG_Y + 1, z: MIDT },             // perronen oven over pladsen
  sokler: [15, 75, 135, 195, 255, 315].map(g => {          // stenringens seks sokler
    const a = g * Math.PI / 180;
    return { x: MIDT + Math.round(Math.cos(a) * 8.5), y: H0 + 2, z: MIDT + Math.round(Math.sin(a) * 8.5) };
  }),
};

// Dyrene, der bor hvert sted (dyr.js) — i dinojunglen er turbo-dinoerne farlige: de skubber en omkuld
export const ÅRSTIDSDYR = {
  hjem: ["ko", "gris", "hone", "kanin"],
  forår: ["faar", "kanin", "hone", "and", "kylling", "kylling"],
  sommer: ["ko", "gris", "hest", "hone"],
  efterår: ["gris", "hest", "egern", "faar", "pindsvin", "egern"],
  vinter: ["pingvin", "rensdyr", "pingvin"],
  jungle: ["triceratops", "langhals", "dinounge", "dino", "dino"],
};

// Natmonstrene, der kommer frem, når det bliver mørkt (dyr.js) — ved solopgang bliver de til konfetti
export const NATMONSTRE = {
  hjem: ["zombie", "skelet", "flagermus", "slimklat"],
  forår: ["slimklat", "zombie", "flagermus"],
  sommer: ["mumie", "skelet", "flagermus"],
  efterår: ["graeskarmand", "skelet", "flagermus", "graeskarmand"],
  vinter: ["snetrold", "skelet", "flagermus"],
  jungle: ["mumie", "slimklat", "zombie"],
};

// ---------- Frostlandet (lavLand med slags: "frost"): det samme hjem og de samme togbaner, men et land af sne og is ----------
// Mod nord gletsjeren (isspir og et istårn), mod syd snefyrreskoven (høje graner), mod øst ishavet (isbjerge på det
// frosne hav) og mod vest krystaldalen (lysende krystaller). Hjemme står isslottet, og ude i landet ligger seks
// nordlyskrystaller, som børnene skal finde og bringe hjem til slottet (frost.js).
export const FROSTBANER = [
  { navn: "gletsjer", ikon: "🏔️", tekst: "Gletsjeren", dx: 0, dz: -1 },
  { navn: "snefyr", ikon: "🌲", tekst: "Snefyrreskoven", dx: 0, dz: 1 },
  { navn: "ishav", ikon: "🧊", tekst: "Ishavet", dx: 1, dz: 0 },
  { navn: "krystal", ikon: "💎", tekst: "Krystaldalen", dx: -1, dz: 0 },
];
export const FROSTDYR = {
  hjem: ["pingvin", "snehare", "rensdyr", "pingvin"],
  gletsjer: ["isbjorn", "rensdyr", "snehare", "isbjorn"],
  snefyr: ["polarraev", "rensdyr", "snehare", "snugle", "polarraev"],
  ishav: ["pingvin", "sael", "hvalros", "isbjorn", "pingvin", "sael"],
  krystal: ["snehare", "polarraev", "snugle", "pingvin"],
  isoer: ["drillenisse", "tossetoilet", "pingvin", "sael", "drillenisse", "tossetoilet"],
};
export const FROSTMONSTRE = {
  hjem: ["gnavensnemand", "frostspogelse", "snetrold"],
  gletsjer: ["isgolem", "snetrold", "frostspogelse"],
  snefyr: ["snetrold", "gnavensnemand", "flagermus"],
  ishav: ["frostspogelse", "isgolem", "gnavensnemand"],
  krystal: ["frostspogelse", "isgolem", "gnavensnemand"],
  isoer: ["frostspogelse", "isgolem", "frostspogelse"],
};
// Isslottet derhjemme (sydøst for pladsen) og de seks sokler, hvor nordlyskrystallerne svæver, når de er fundet
export const ISSLOT = { x: MIDT + 22, z: MIDT + 22, r: 7 };
export const ISSLOT_SOKLER = [0, 60, 120, 180, 240, 300].map(g => {
  const a = g * Math.PI / 180;
  return { x: ISSLOT.x + Math.round(Math.cos(a) * 4), y: HJEMHØJDE + 1, z: ISSLOT.z + Math.round(Math.sin(a) * 4) };
});
// De seks nordlyskrystaller: hvor de ligger, og hvordan stedet ser ud (lavLand bygger stederne)
export const NORDLYSKRYSTALLER = [
  { id: "taarn", ikon: "🏔️", navn: "Gletsjerkrystallen", x: MIDT + 46, z: MIDT - 330, slags: "istårn", hvor: "på toppen af istårnet på gletsjeren mod nord" },
  { id: "gran", ikon: "🌲", navn: "Skovkrystallen", x: MIDT - 52, z: MIDT + 310, slags: "kæmpegran", hvor: "oppe i den store kæmpegran i snefyrreskoven mod syd" },
  { id: "isbjerg", ikon: "🧊", navn: "Havkrystallen", x: MIDT + 320, z: MIDT + 44, slags: "isbjerg", hvor: "inde i det store isbjerg ude på ishavet mod øst" },
  { id: "ring", ikon: "💎", navn: "Dalkrystallen", x: MIDT - 310, z: MIDT - 50, slags: "krystalring", hvor: "midt i krystalringen i krystaldalen mod vest" },
  { id: "yeti", ikon: "🦍", navn: "Yetiens krystal", x: MIDT - 170, z: MIDT - 470, slags: "yetihule", hvor: "hos den store yeti i hans hule oppe i bjergene langt mod nord" },
  { id: "iglo", ikon: "🛖", navn: "Igloo-krystallen", x: MIDT + 230, z: MIDT - 210, slags: "iglobyen", hvor: "i høvdingens store igloo i iglobyen mod nordøst" },
];

// ---------- Isøerne: en øgruppe langt mod sydøst i Frostlandet, hvor alt er lavet af is ----------
// Man flyver derhen med raketten fra raketrampen derhjemme (isoerne.js). Der ligger Raketøen med isbyen, Lavinebjerget
// (sne til snebomberne), Toiletøen med tossetoiletterne, Nisseøen med drillenisserne — og en masse små isøer i et åbent hav.
export const ISØERNE = { x: MIDT + 1100, z: MIDT + 1100, r: 300 };
export const ISØER = [
  { id: "raket", navn: "Raketøen", ikon: "🚀", x: ISØERNE.x, z: ISØERNE.z, r: 42, h: HJEMHØJDE },
  { id: "lavine", navn: "Lavinebjerget", ikon: "🏔️", x: ISØERNE.x + 30, z: ISØERNE.z - 150, r: 54, h: HAVNIVEAU + 40, bjerg: true },
  { id: "toilet", navn: "Toiletøen", ikon: "🚽", x: ISØERNE.x - 130, z: ISØERNE.z + 70, r: 28, h: HAVNIVEAU + 3, dyr: ["tossetoilet", "tossetoilet", "pingvin", "tossetoilet", "sael"] },
  { id: "nisse", navn: "Nisseøen", ikon: "🧝", x: ISØERNE.x + 125, z: ISØERNE.z + 95, r: 30, h: HAVNIVEAU + 5, dyr: ["drillenisse", "drillenisse", "pingvin", "drillenisse", "snehare"] },
];
// Raketramperne: hjemme (sydvest for pladsen) og på Raketøen. Raketten står midt på rampen
export const RAKETRAMPER = { hjem: { x: MIDT - 24, z: MIDT + 22, h: HJEMHØJDE }, ø: { x: ISØERNE.x + 25, z: ISØERNE.z, h: HJEMHØJDE } };

const glat = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash(x, z, s) {                         // et fast "tilfældigt" tal mellem 0 og 1 for hvert sted
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const RETNINGER = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Alle felter i et gitter med feltstørrelsen celle, som rører firkanten (x0, z0)–(x1, z1)
function iCeller(celle, x0, z0, x1, z1, fn) {
  for (let gx = Math.floor(x0 / celle); gx <= Math.floor(x1 / celle); gx++) for (let gz = Math.floor(z0 / celle); gz <= Math.floor(z1 / celle); gz++) fn(gx, gz);
}

// Husk svaret for hvert felt (det samme felt spørges om fra mange søjler)
function husket(fn) {
  const m = new Map();
  return (gx, gz) => {
    const k = gx * 100003 + gz;
    if (m.has(k)) return m.get(k);
    if (m.size > 4000) m.clear();
    const v = fn(gx, gz); m.set(k, v);
    return v;
  };
}

// støj: lavStøj(frø) fra verden.js · ID: blokkenes numre · BY: verdenens højde · frø: et helt tal
// slags: "frost" giver Frostlandet (ellers de fire årstider)
export function lavLand({ støj, ID, BY, frø, slags }) {
  const frost = slags === "frost";
  const S = (x, z, skala, f) => støj(x / skala + f, z / skala - f * 0.7);
  const H = (x, z, n) => hash(x, z, (frø + n * 7919) | 0);
  const TOP = BY - 6, SNE = Math.min(38, BY - 10), TRÆGRÆNSE = SNE - 3;
  const BLOMSTER = [ID.Tulipan, ID["Hvid blomst"], ID["Blå blomst"], ID["Gul blomst"], ID["Rød blomst"]];
  const LØV = [ID["Orange blade"], ID["Røde blade"], ID["Gule blade"]];
  const BLOKKE_KRYDS = new Set([...BLOMSTER, ID["Højt græs"], ID.Bregne, ID["Tør busk"], ID["Lille svamp"], ID.Solsikke, ID.Lian, ID.Jordbær, ID.Glødesvamp, ID["Is i vaffel"], ID.Iskrystal, ID.Istap]);
  const EGN = { vinter: "gletsjer", sommer: "snefyr", efterår: "ishav", forår: "krystal" };   // Frostlandets egne i stedet for årstiderne
  // Jorden er flad omkring krystalstederne (i højden h ud til r, og blødt over i landet ud til ud) — uanset verdenens frø
  const STEDHØJDE = { istårn: [24, 10, 30], kæmpegran: [20, 13, 30], isbjerg: [HAVNIVEAU - 4, 22, 40], krystalring: [20, 16, 34], yetihule: [27, 19, 36], iglobyen: [HAVNIVEAU + 3, 40, 62] };
  const FLADE = frost ? NORDLYSKRYSTALLER.map(k => { const [h, r, ud] = STEDHØJDE[k.slags]; return { x: k.x, z: k.z + (k.slags === "iglobyen" ? -6 : 0), h, r, ud }; }) : [];
  const nærSted = (x, z, r) => FLADE.some(f => Math.abs(x - f.x) < r && Math.abs(z - f.z) < r);

  // Hvilken årstid er det her? Grænserne bugter sig mere og mere, jo længere ud man kommer
  function årstid(x, z) {
    const rx = x - MIDT, rz = z - MIDT, d = Math.hypot(rx, rz);
    if (d < 40 + S(x, z, 12, 50) * 10) return "hjem";
    if (frost && Math.hypot(x - ISØERNE.x, z - ISØERNE.z) < ISØERNE.r + 20 + (S(x, z, 40, 1800) - 0.5) * 30) return "isoer";
    const bugt = 140 * glat(40, 220, d);
    const wx = rx + (S(x, z, 70, 100) - 0.5) * bugt + (S(x, z, 6, 130) - 0.5) * 12;
    const wz = rz + (S(x, z, 70, 200) - 0.5) * bugt + (S(x, z, 6, 230) - 0.5) * 12;
    const å = Math.abs(wz) > Math.abs(wx) ? (wz < 0 ? "vinter" : "sommer") : wx > 0 ? "efterår" : "forår";
    return frost ? EGN[å] : å;
  }
  // Frostlandet: hvor meget af gletsjeren (nord) og ishavet (øst) er der her? (0–1, bløde overgange, så der ikke kommer mure)
  function frostVægt(x, z) {
    const rx = x - MIDT, rz = z - MIDT, bugt = 140 * glat(40, 220, Math.hypot(rx, rz));
    const wx = rx + (S(x, z, 70, 100) - 0.5) * bugt, wz = rz + (S(x, z, 70, 200) - 0.5) * bugt;
    return { nord: glat(0, 50, -wz - Math.abs(wx)), øst: glat(0, 45, wx - Math.abs(wz)) };
  }
  // Som årstid(), men dybt inde i sommerlandet ligger dinojunglen
  function område(x, z) {
    const å = årstid(x, z);
    if (å === "sommer" && Math.hypot(x - MIDT, z - MIDT) > 380 && S(x, z, 110, 1000) > 0.55) return "jungle";
    return å;
  }

  // ---------- Isøerne: havbunden, de fire store øer og de små isøer imellem dem ----------
  const nærIsøerne = (x, z, ud = 0) => frost && Math.hypot(x - ISØERNE.x, z - ISØERNE.z) < ISØERNE.r + ud;
  const ØCELLE = 48;
  const småø = husket((gx, gz) => {
    if (H(gx, gz, 151) > 0.55) return null;
    const x = gx * ØCELLE + 8 + Math.floor(H(gx, gz, 152) * 32), z = gz * ØCELLE + 8 + Math.floor(H(gx, gz, 153) * 32);
    if (!nærIsøerne(x, z, -45) || ISØER.some(ø => Math.hypot(x - ø.x, z - ø.z) < ø.r + 26)) return null;
    return { id: "lille", x, z, r: 6 + H(gx, gz, 154) * 9, h: HAVNIVEAU + 1 + Math.floor(H(gx, gz, 155) * 4) };
  });
  // Hvor højt er der her, og hvilken ø står man på? (bjerget er en spids top, de andre er flade med en glat isstrand)
  function isø(x, z) {
    let h = HAVNIVEAU - 7 + S(x, z, 30, 1400) * 3, bedst = null;
    const prøv = ø => {
      if (Math.abs(x - ø.x) > ø.r * 1.6 || Math.abs(z - ø.z) > ø.r * 1.6) return;
      const d = Math.hypot(x - ø.x, z - ø.z) / (ø.r * (0.82 + S(x, z, 14, 1500) * 0.36));
      if (d >= 1.3) return;
      const øh = ø.bjerg
        ? HAVNIVEAU - 3 + (ø.h - HAVNIVEAU + 3) * Math.pow(Math.max(0, 1 - d * d), 0.9) + S(x, z, 9, 1600) * 5 * Math.max(0, 1 - d)
        : HAVNIVEAU - 5 + (ø.h - HAVNIVEAU + 5) * glat(1.2, 0.82, d) + (S(x, z, 11, 1700) - 0.5) * 2 * glat(1, 0.5, d);
      if (øh > h) h = øh;
      if (d < 1.05 && (!bedst || ø.id !== "lille")) bedst = ø;
    };
    for (const ø of ISØER) prøv(ø);
    const gx = Math.floor(x / ØCELLE), gz = Math.floor(z / ØCELLE);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const ø = småø(gx + i, gz + j); if (ø) prøv(ø); }
    return { h, ø: bedst };
  }
  const isøVed = (x, z) => (nærIsøerne(x, z, 20) ? isø(x, z).ø : null);
  const nærRampe = (x, z, r) => Object.values(RAKETRAMPER).some(p => Math.abs(x - p.x) < r && Math.abs(z - p.z) < r);

  // Landets højde: store lave områder (søer og hav), bløde bakker og høje bjerge
  const bjergHer = (x, z) => glat(0.58, 0.82, S(x, z, 95, 600));
  function højde(x, z) {
    const d = Math.hypot(x - MIDT, z - MIDT);
    const land = S(x, z, 150, 300), bakker = S(x, z, 38, 400) * 0.65 + S(x, z, 13, 500) * 0.35;
    let h = 7 + land * 14 + bakker * 7 + bjergHer(x, z) * (16 + S(x, z, 20, 700) * 16);
    if (frost) {                                   // gletsjeren rejser sig mod nord, og mod øst synker landet ned i ishavet
      const v = frostVægt(x, z);
      h += v.nord * (5 + bjergHer(x, z) * 10 + bakker * 6);
      h = h * (1 - v.øst * 0.75) + (HAVNIVEAU - 5 + land * 8) * v.øst * 0.75;
      for (const f of FLADE) {
        if (Math.abs(x - f.x) >= f.ud || Math.abs(z - f.z) >= f.ud) continue;
        const k = glat(f.ud, f.r, Math.hypot(x - f.x, z - f.z));
        h = h * (1 - k) + f.h * k;
      }
      const dI = Math.hypot(x - ISØERNE.x, z - ISØERNE.z);        // Isøerne: landet synker blødt ned i et åbent hav med øer
      if (dI < ISØERNE.r + 60) { const w = glat(ISØERNE.r + 60, ISØERNE.r, dI); h = h * (1 - w) + isø(x, z).h * w; }
    }
    const hjem = glat(90, 34, d);                  // fladt og tørt omkring hjemmet
    h = h * (1 - hjem) + HJEMHØJDE * hjem;
    return Math.max(2, Math.min(TOP, Math.round(h)));
  }

  // Overfladen et sted: højde, årstid, øverste blok og blokken under den
  function overflade(x, z) {
    const h = højde(x, z), å = område(x, z), rx = x - MIDT, rz = z - MIDT, d = Math.hypot(rx, rz);
    const plads = d <= 5.5;
    const sti = !plads && ((d < 170 && (Math.abs(rx) <= 1 || Math.abs(rz) <= 1)) || (d < 17 && (Math.abs(rx + rz) <= 1 || Math.abs(rx - rz) <= 1)));
    const vand = h < HAVNIVEAU;
    const stejl = Math.max(Math.abs(højde(x + 1, z) - h), Math.abs(højde(x - 1, z) - h), Math.abs(højde(x, z + 1) - h), Math.abs(højde(x, z - 1) - h)) >= 3;
    let top = ID.Græs, under = ID.Jord;
    if (frost && å === "isoer") {                  // Isøerne: alt er is — rimfrost på øerne, sne på Lavinebjerget og blåis på klipperne
      const ø = isø(x, z).ø;
      if (vand) { top = ID.Pakis; under = ID.Blåis; }
      else if (stejl) { top = ID.Blåis; under = ID.Blåis; }
      else if (ø?.bjerg) { top = ID.Sne; under = ID.Pakis; }
      else if (h <= HAVNIVEAU + 1) { top = ID.Is; under = ID.Pakis; }            // en glat isstrand hele vejen rundt
      else { top = ID.Rimfrost; under = ID.Pakis; }
      return { h, å, top, under, vand, plads, sti, ø };
    }
    if (frost) {                                   // Frostlandet: sne overalt, is på klipperne og sneklodser på pladsen og stierne
      if (plads || sti) top = ID.Snemursten;
      else if (vand) { top = ID.Grus; under = ID.Sand; }
      else if (stejl) { top = å === "gletsjer" || h >= SNE ? ID.Pakis : ID.Sten; under = top; }
      else { top = ID.Sne; under = å === "gletsjer" && h > 26 ? ID.Pakis : ID.Jord; }
      return { h, å, top, under, vand, plads, sti };
    }
    if (plads) top = ID.Fliser;
    else if (vand || h <= HAVNIVEAU + 1) { top = !vand && å === "vinter" ? ID.Sne : ID.Sand; under = ID.Sand; }   // søbund og strand (med sne om vinteren)
    else if (sti) top = ID.Sand;                                                  // stierne ud til årstiderne
    else if (h >= SNE) { top = ID.Sne; under = ID.Sten; }                         // sne på bjergtoppene
    else if (stejl) { top = ID.Sten; under = ID.Sten; }                           // klipper
    else if (å === "vinter") top = ID.Sne;
    else if (å === "efterår" && H(x, z, 3) < 0.35) top = ID["Tørt græs"];
    else if (å === "jungle") top = H(x, z, 3) < 0.4 ? ID["Mørkt græs"] : ID.Græs;
    return { h, å, top, under, vand, plads, sti };
  }

  // Blomster, græs, græskar, svampe og bregner oven på jorden
  function plante(x, z, o) {
    if (o.vand || o.plads || o.sti || o.top === ID.Sand || o.top === ID.Sten || o.h >= SNE) return 0;
    const r = H(x, z, 5), v = H(x, z, 6);
    if (o.å === "isoer") return o.top === ID.Rimfrost && r < 0.025 ? ID.Iskrystal : 0;
    if (frost) return o.top !== ID.Sne ? 0 : o.å === "krystal" ? (r < 0.03 ? ID.Iskrystal : r < 0.045 ? ID["Tør busk"] : 0) : r < 0.008 ? ID["Tør busk"] : 0;
    if (o.å !== "sommer" && o.å !== "vinter" && H(x, z, 7) < 0.02 && S(x, z, 45, 800) > 0.6) return ID.Glødesvamp;   // glødende svampe i skovene (de lyser om natten)
    switch (o.å) {
      case "forår": return r < 0.07 ? BLOMSTER[Math.floor(v * 4)] : r < 0.15 ? ID["Højt græs"] : 0;
      case "sommer":
        if (S(x, z, 28, 900) > 0.66) return r < 0.4 ? ID.Solsikke : r < 0.5 ? ID["Gul blomst"] : 0;   // solsikkemarker
        if (S(x, z, 22, 950) > 0.7) return r < 0.3 ? ID.Jordbær : r < 0.38 ? ID["Højt græs"] : 0;          // jordbærmarker
        return r < 0.035 ? BLOMSTER[3 + Math.floor(v * 2)] : r < 0.12 ? ID["Højt græs"] : 0;
      case "jungle": return r < 0.14 ? ID.Bregne : r < 0.24 ? ID["Højt græs"] : 0;
      case "efterår": return r < 0.008 ? ID.Græskar : r < 0.024 ? ID["Lille svamp"] : r < 0.04 ? ID["Tør busk"] : r < 0.08 ? ID["Højt græs"] : 0;
      case "vinter": return r < 0.01 ? ID["Tør busk"] : 0;
      default: return r < 0.03 ? BLOMSTER[Math.floor(v * 5)] : r < 0.09 ? ID["Højt græs"] : 0;
    }
  }

  // Står der et træ her? Svarer med træet (eller null). Skovene er der, hvor der står mange
  function træ(x, z) {
    const r = H(x, z, 9);
    if (r > 0.1) return null;                      // hurtigt nej de fleste steder
    const o = overflade(x, z);
    const strand = o.å === "sommer" && o.top === ID.Sand && !o.vand && !o.sti && !o.plads;   // palmer på sommerstrandene
    if (o.vand || o.plads || o.sti || (o.top === ID.Sand && !strand) || o.top === ID.Sten || o.h >= TRÆGRÆNSE || o.h + 12 >= BY) return null;
    if (o.å === "hjem" && Math.hypot(x - MIDT, z - MIDT) < 20) return null;         // pladsen derhjemme skal være åben
    if (Math.abs(x - MIDT) < 7 || Math.abs(z - MIDT) < 7) return null;              // ingen træer hen over togbanerne
    const skov = glat(0.5, 0.72, S(x, z, 45, 800));
    if (frost && o.å === "isoer") {                // Isøerne: istræer af blåis med isblade — men ikke i isbyen eller på raketrampen
      if (o.top !== ID.Rimfrost || nærRampe(x, z, 8) || Math.hypot(x - ISØER[0].x, z - ISØER[0].z) < 22) return null;
      return r < 0.024 ? { x, z, h: o.h, å: "isoer", v: H(x, z, 11) } : null;
    }
    if (frost) {                                   // Frostlandet: graner — tæt skov mod syd, næsten ingen på gletsjeren og havet
      if (Math.abs(x - ISSLOT.x) < 13 && Math.abs(z - ISSLOT.z) < 13) return null;   // pladsen om isslottet
      if (nærRampe(x, z, 8)) return null;
      if (nærSted(x, z, 24)) return null;
      if (o.top !== ID.Sne) return null;
      const t = { hjem: 0.003, gletsjer: 0.002, snefyr: 0.045, ishav: 0.003, krystal: 0.01 }[o.å] * (1 + skov * 5);
      return r < t ? { x, z, h: o.h, å: o.å, v: H(x, z, 11) } : null;
    }
    const tæthed = strand ? 0.06 : o.å === "hjem" ? 0.003 : o.å === "jungle" ? 0.06
      : { forår: 0.012, sommer: 0.007, efterår: 0.016, vinter: 0.012 }[o.å] * (1 + skov * 5);
    return r < tæthed ? { x, z, h: o.h, å: o.å, v: H(x, z, 11), palme: strand } : null;
  }

  // Tegn et træ. put(x, y, z, id, stamme) sætter kun blokke inde i den søjle, der er ved at blive lavet
  function tegnTræ({ x, z, h, å, v, palme }, put) {
    if (palme) {                                   // palme: en høj stamme og store blade, der hænger ned
      const top = h + 6 + (Math.floor(v * 100) % 2);
      for (let y = h + 1; y < top; y++) put(x, y, z, ID.Palmestamme, true);
      put(x, top, z, ID.Palmeblade);
      for (const [dx, dz] of RETNINGER) {
        put(x + dx, top, z + dz, ID.Palmeblade); put(x + dx * 2, top, z + dz * 2, ID.Palmeblade); put(x + dx * 3, top - 1, z + dz * 3, ID.Palmeblade);
      }
      return;
    }
    const skive = (y, r, blade) => {               // et rundt lag blade
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (dx * dx + dz * dz <= r * r + 0.6) put(x + dx, y, z + dz, blade);
    };
    if (å === "isoer") {                           // istræ: en stamme af blåis, en krone af isblade og en lysende top
      const top = h + 4 + Math.floor(v * 3);
      for (let y = h + 1; y < top; y++) put(x, y, z, ID.Blåis, true);
      skive(top - 2, 1, ID.Isblade); skive(top - 1, 2, ID.Isblade); skive(top, 2, ID.Isblade); skive(top + 1, 1, ID.Isblade);
      put(x, top + 2, z, v < 0.35 ? ID.Glødeis : ID.Iskrystal);
      return;
    }
    if (å === "jungle") {                          // junglens høje træer med lianer, der hænger ned
      const top = h + 9 + Math.floor(v * 4);
      for (let y = h + 1; y < top; y++) put(x, y, z, ID.Junglestamme, true);
      skive(top - 1, 3, ID.Jungleblade); skive(top, 3, ID.Jungleblade); skive(top + 1, 2, ID.Jungleblade);
      for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2]]) {
        const l = 1 + Math.floor(H(x + dx, z + dz, 13) * 3);
        for (let k = 1; k <= l; k++) put(x + dx, top - 1 - k, z + dz, ID.Lian);
      }
      return;
    }
    let stamme = ID.Træstamme, blade = ID.Blade, form = v < 0.25 ? "stor" : "eg";
    if (å === "vinter" || frost) { form = "gran"; blade = ID.Snegran; }
    else if (å === "forår") { if (v < 0.6) { form = "kirsebær"; blade = ID.Kirsebærblade; } else { form = "birk"; stamme = ID.Birkestamme; } }
    else if (å === "efterår") { blade = LØV[Math.floor(v * 3)]; if (v > 0.66) { form = "birk"; stamme = ID.Birkestamme; } }
    const y0 = h + 1, top = y0 + { eg: 4, stor: 6, birk: 5, kirsebær: 4, gran: 7 }[form] + (Math.floor(v * 100) % 2) + (frost && å === "snefyr" ? 2 + Math.floor(v * 3) : 0);
    for (let y = y0; y < top; y++) put(x, y, z, stamme, true);
    if (form === "gran") {                         // en spids kegle — og nogle af dem er pyntede juletræer
      const jul = H(x, z, 12) < (frost ? 0.14 : 0.1);
      for (let y = y0 + 2; y <= top; y++) {
        const r = Math.max(0, Math.round((top - y) * 0.45));
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          const d = dx * dx + dz * dz;
          if (d > r * r + 0.6) continue;
          put(x + dx, y, z + dz, jul && d > (r - 1) * (r - 1) && (dx + dz + y) % 3 === 0 ? ID.Lyskæde : blade);
        }
      }
      put(x, top + 1, z, jul ? ID.Glimmerguld : frost && å === "krystal" ? ID.Iskrystal : blade);   // en guldstjerne (eller en iskrystal) i toppen
      if (jul) for (const [dx, dz] of [[1, 1], [-1, 0], [0, -1]]) if (højde(x + dx, z + dz) === h) put(x + dx, h + 1, z + dz, ID.Gave);   // gaver under træet
    } else if (form === "kirsebær") { skive(top - 1, 3, blade); skive(top, 3, blade); skive(top + 1, 2, blade); }
    else if (form === "birk") { skive(top - 2, 1, blade); skive(top - 1, 2, blade); skive(top, 2, blade); skive(top + 1, 1, blade); }
    else { const r = form === "stor" ? 3 : 2; skive(top - 2, r - 1, blade); skive(top - 1, r, blade); skive(top, r, blade); skive(top + 1, r - 1, blade); }
  }

  // ---------- Frostlandet: høje isspir på gletsjeren og lysende krystalspir i krystaldalen ----------
  function isspir(x, z) {
    if (!frost) return null;
    const r = H(x, z, 81);
    if (r > 0.007) return null;                    // hurtigt nej de fleste steder
    const o = overflade(x, z);
    if (o.vand || o.plads || o.sti || nærBane(x, z, 7) || (o.å !== "gletsjer" && o.å !== "krystal") || (o.å === "gletsjer" && r > 0.005)) return null;
    if (nærSted(x, z, 40)) return null;
    const høj = Math.min(BY - 3 - o.h, 7 + Math.floor(H(x, z, 82) * (o.å === "gletsjer" ? 16 : 9)));
    return høj < 5 ? null : { x, z, h: o.h, å: o.å, høj, tyk: H(x, z, 83) < 0.35 ? 2 : 1.2 };
  }
  // Tegn et spir: en spids søjle, der bliver smallere opad (put sætter kun inde i søjlen, der bliver lavet)
  function tegnSpir({ x, z, h, å, høj, tyk }, put) {
    const krystal = å === "krystal";
    for (let y = 1; y <= høj; y++) {
      const r = tyk * (1 - y / (høj + 1.5)) + 0.35;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        if (dx * dx + dz * dz > r * r + 0.2) continue;
        put(x + dx, h + y, z + dz, krystal || (!dx && !dz) || y > høj * 0.7 ? ID.Blåis : ID.Pakis, true);
      }
    }
    if (krystal) { put(x, h + høj + 1, z, ID.Iskrystal); for (const [dx, dz] of RETNINGER) put(x + dx * 2, h + 1, z + dz * 2, ID.Iskrystal); }
  }
  // Isbjerge ude på ishavet: store bjerge af pakket is med blå striber og sne på toppen
  const ISBJERG_CELLE = 44;
  const isbjerg = husket((gx, gz) => {
    if (!frost || H(gx, gz, 91) > 0.5) return null;
    const x = gx * ISBJERG_CELLE + 8 + Math.floor(H(gx, gz, 92) * 28), z = gz * ISBJERG_CELLE + 8 + Math.floor(H(gx, gz, 93) * 28);
    if (nærBane(x, z, 16) || Math.hypot(x - MIDT, z - MIDT) < 100 || årstid(x, z) !== "ishav" || højde(x, z) >= HAVNIVEAU - 1) return null;
    if (nærSted(x, z, 50)) return null;            // ikke i vejen for krystalstederne
    return { x, z, r: 4 + H(gx, gz, 94) * 5, top: 4 + Math.floor(H(gx, gz, 95) * 11) };
  });
  // Hvor højt et isbjerg når op her (0 = intet isbjerg)
  function isbjergHøjde(x, z) {
    const gx = Math.floor(x / ISBJERG_CELLE), gz = Math.floor(z / ISBJERG_CELLE);
    let bedst = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const b = isbjerg(gx + i, gz + j);
      if (!b) continue;
      const d = Math.hypot(x - b.x, z - b.z) / (b.r * (0.85 + S(x, z, 5, 1200) * 0.3));
      if (d < 1) bedst = Math.max(bedst, HAVNIVEAU + Math.round(b.top * Math.pow(1 - d * d, 0.7)));
    }
    return bedst;
  }
  // Hvor man kommer frem, når slæden kører én hen til en nordlyskrystal: lige uden for stedet, med front mod det
  // (spil.js sætter én ned på jorden, når den er lavet)
  function frostSted(id) {
    const k = NORDLYSKRYSTALLER.find(n => n.id === id);
    if (!k) return null;
    const [dx, dz] = { istårn: [0, 8], kæmpegran: [0, 11], isbjerg: [-18, 0], krystalring: [0, 15], yetihule: [0, 21], iglobyen: [0, 10] }[k.slags];
    return { x: k.x + dx + 0.5, z: k.z + dz + 0.5, yaw: Math.atan2(dx, dz) };
  }

  // ---------- Landsbyer: små huse om en brønd, og et telt, hvor der bor en spådame ----------
  const LANDSBY_CELLE = 224;
  const nærBane = (x, z, r) => Math.abs(x - MIDT) < r || Math.abs(z - MIDT) < r;
  const IGLOBY = NORDLYSKRYSTALLER.find(k => k.slags === "iglobyen");
  const landsby = husket((gx, gz) => {
    if (frost && Math.floor(IGLOBY.x / LANDSBY_CELLE) === gx && Math.floor(IGLOBY.z / LANDSBY_CELLE) === gz) {   // iglobyen: altid her, på en flad plads
      const h = Math.max(HAVNIVEAU + 1, Math.min(30, højde(IGLOBY.x, IGLOBY.z))), huse = [];
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, hx = Math.round(IGLOBY.x + Math.cos(a) * 12), hz = Math.round(IGLOBY.z + 3 + Math.sin(a) * 12);
        huse.push({ x: hx, z: hz, h, dør: Math.abs(IGLOBY.x - hx) > Math.abs(IGLOBY.z + 3 - hz) ? [Math.sign(IGLOBY.x - hx), 0] : [0, Math.sign(IGLOBY.z + 3 - hz)], telt: i === 0 });
      }
      return { x: IGLOBY.x, z: IGLOBY.z + 3, h, å: "ishav", huse, igloby: true };
    }
    const BY = ISØER[0];
    if (frost && Math.floor(BY.x / LANDSBY_CELLE) === gx && Math.floor(BY.z / LANDSBY_CELLE) === gz) {   // isbyen på Raketøen
      const huse = [];
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + Math.PI / 6, hx = Math.round(BY.x + Math.cos(a) * 13), hz = Math.round(BY.z + Math.sin(a) * 13);
        huse.push({ x: hx, z: hz, h: BY.h, dør: Math.abs(BY.x - hx) > Math.abs(BY.z - hz) ? [Math.sign(BY.x - hx), 0] : [0, Math.sign(BY.z - hz)], telt: i === 0 });
      }
      return { x: BY.x, z: BY.z, h: BY.h, å: "isoer", huse, isby: true };
    }
    if (frost && nærIsøerne(gx * LANDSBY_CELLE + LANDSBY_CELLE / 2, gz * LANDSBY_CELLE + LANDSBY_CELLE / 2, 200)) return null;
    if (H(gx, gz, 21) > 0.6) return null;
    const x = gx * LANDSBY_CELLE + 40 + Math.floor(H(gx, gz, 22) * (LANDSBY_CELLE - 80));
    const z = gz * LANDSBY_CELLE + 40 + Math.floor(H(gx, gz, 23) * (LANDSBY_CELLE - 80));
    if (Math.hypot(x - MIDT, z - MIDT) < 180 || nærBane(x, z, 32) || nærSted(x, z, 80)) return null;
    const o = overflade(x, z);
    if (o.vand || o.h >= TRÆGRÆNSE - 4 || o.h + 12 >= BY) return null;
    const n = 4 + Math.floor(H(gx, gz, 24) * 3), huse = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + H(gx, gz, 25) * 0.6;
      const hx = Math.round(x + Math.cos(a) * 12), hz = Math.round(z + Math.sin(a) * 12), hh = højde(hx, hz);
      if (hh < HAVNIVEAU + 1 || Math.abs(hh - o.h) > 6) continue;
      const dør = Math.abs(x - hx) > Math.abs(z - hz) ? [Math.sign(x - hx), 0] : [0, Math.sign(z - hz)];
      huse.push({ x: hx, z: hz, h: hh, dør, telt: huse.length === 0 });
    }
    return huse.length ? { x, z, h: o.h, å: o.å, huse } : null;
  });
  // Alle landsbyer, hvis midte ligger i firkanten (til kortet og spådamerne i spil.js)
  function landsbyer(x0, z0, x1, z1) {
    const ud = [];
    iCeller(LANDSBY_CELLE, x0, z0, x1, z1, (gx, gz) => { const l = landsby(gx, gz); if (l && l.x >= x0 && l.x <= x1 && l.z >= z0 && l.z <= z1) ud.push(l); });
    return ud;
  }

  // ---------- Krystalgrotter inde i bjergene: en hule med glødende krystaller og en skattekiste ----------
  const GROTTE_CELLE = 112;
  const grotte = husket((gx, gz) => {
    if (H(gx, gz, 31) > 0.6) return null;
    const x = gx * GROTTE_CELLE + 20 + Math.floor(H(gx, gz, 32) * 72), z = gz * GROTTE_CELLE + 20 + Math.floor(H(gx, gz, 33) * 72);
    if (bjergHer(x, z) < 0.5 || nærBane(x, z, 20) || nærSted(x, z, 60) || nærIsøerne(x, z, 80)) return null;
    const h = højde(x, z);
    if (h < 30) return null;
    const y = Math.max(HAVNIVEAU + 3, h - 12);
    let bedst = null;                              // tunnelen går ud til den side, hvor bjerget er lavest
    for (const [dx, dz] of RETNINGER) for (let k = 7; k <= 40; k++) {
      if (højde(x + dx * k, z + dz * k) <= y) { if (!bedst || k < bedst.k) bedst = { dx, dz, k }; break; }
    }
    return bedst ? { x, y, z, ...bedst } : null;
  });

  // ---------- Kæmpetræer: en tyk stamme, en trappe rundt om, og et trætophus med en skattekiste ----------
  const KÆMPE_CELLE = 176;
  const kæmpetræ = husket((gx, gz) => {
    if (frost || H(gx, gz, 41) > 0.45) return null;
    const x = gx * KÆMPE_CELLE + 30 + Math.floor(H(gx, gz, 42) * 116), z = gz * KÆMPE_CELLE + 30 + Math.floor(H(gx, gz, 43) * 116);
    if (Math.hypot(x - MIDT, z - MIDT) < 120 || nærBane(x, z, 16)) return null;
    const o = overflade(x, z);
    if (o.vand || o.top === ID.Sten || o.top === ID.Sand || o.h >= TRÆGRÆNSE - 2 || o.å === "vinter" || o.h + 29 >= BY) return null;
    return { x, z, h: o.h, å: o.å };
  });

  // ---------- Isboder ved strandene i sommerlandet ----------
  const ISBOD_CELLE = 96;
  const isbod = husket((gx, gz) => {
    if (H(gx, gz, 71) > 0.6 || årstid(gx * ISBOD_CELLE + 48, gz * ISBOD_CELLE + 48) !== "sommer") return null;
    for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {     // led efter en tør, flad plet lige ved vandet
      const x = gx * ISBOD_CELLE + 3 * ((i * 7 + gx) % 32), z = gz * ISBOD_CELLE + 3 * ((j * 11 + gz) % 32), h = højde(x, z);
      if (h !== HAVNIVEAU + 1 || nærBane(x, z, 6) || Math.hypot(x - MIDT, z - MIDT) < 60) continue;
      if ([[-2, -2], [2, -2], [-2, 2], [2, 2]].some(([dx, dz]) => højde(x + dx, z + dz) < HAVNIVEAU || højde(x + dx, z + dz) > h + 1)) continue;
      if (område(x, z) === "sommer") return { x, z, h };
    }
    return null;
  });

  // ---------- Vandfald ned ad bjergsiderne ----------
  const VANDFALD_CELLE = 80;
  const vandfald = husket((gx, gz) => {
    if (H(gx, gz, 61) > 0.7) return null;
    for (let k = 0; k < 40; k++) {
      const x = gx * VANDFALD_CELLE + 8 + Math.floor(H(gx * 31 + k, gz, 62) * (VANDFALD_CELLE - 16));
      const z = gz * VANDFALD_CELLE + 8 + Math.floor(H(gx, gz * 31 + k, 63) * (VANDFALD_CELLE - 16));
      if (bjergHer(x, z) < 0.4 || nærBane(x, z, 12) || nærSted(x, z, 50) || nærIsøerne(x, z, 80)) continue;
      const h = højde(x, z);
      if (h < 22 || h >= SNE) continue;
      for (const [dx, dz] of RETNINGER) {                         // ned ad bjergsiden: mindst 6 blokke på højst 6 skridt
        if (højde(x + dx, z + dz) >= h) continue;
        let n = 1;
        while (n < 6 && højde(x + dx * (n + 1), z + dz * (n + 1)) < højde(x + dx * n, z + dz * n)) n++;
        const fod = højde(x + dx * n, z + dz * n);
        if (h - fod >= 6 && fod >= HAVNIVEAU) return { x, z, h, dx, dz, n, fod };
      }
    }
    return null;
  });

  // Lav en søjle på 16 × 16 blokke (cx, cz tæller i søjler). Svarer med blokkene som (x + z·16 + y·256)
  function søjle(cx, cz) {
    const data = new Uint8Array(256 * BY), x0 = cx * 16, z0 = cz * 16, x1 = x0 + 15, z1 = z0 + 15;
    const inde = (x, y, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= 1 && y < BY;
    const nr = (x, y, z) => (x - x0) + (z - z0) * 16 + y * 256;
    const put = (x, y, z, id, stamme) => {         // blade og blomster kun i luft — stammer går igennem
      if (!inde(x, y, z)) return;
      const i = nr(x, y, z);
      if (!data[i] || stamme) data[i] = id;
    };
    const sæt = (x, y, z, id) => { if (inde(x, y, z)) data[nr(x, y, z)] = id; };   // bygninger: altid
    const hent = (x, y, z) => (inde(x, y, z) ? data[nr(x, y, z)] : 0);
    const rører = (xa, za, xb, zb) => xb >= x0 && xa <= x1 && zb >= z0 && za <= z1;

    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const o = overflade(x, z), i = (x - x0) + (z - z0) * 16;
      data[i] = ID.Bundsten;
      for (let y = 1; y <= o.h; y++) data[i + y * 256] = y === o.h ? o.top : y >= o.h - 3 ? o.under : ID.Sten;
      if (o.vand) {                                // søer og hav — og is på dem om vinteren
        for (let y = o.h + 1; y <= HAVNIVEAU && y < BY; y++) data[i + y * 256] = ID.Vand;
        if (frost) {                               // Frostlandet: alt vand er frosset — med et hul hist og her, og isbjerge på havet
          const ib = o.å === "ishav" ? isbjergHøjde(x, z) : 0;
          if (ib) for (let y = o.h + 1; y <= ib && y < BY; y++) data[i + y * 256] = y === ib ? ID.Sne : (y + (x >> 2)) % 5 === 0 ? ID.Blåis : ID.Pakis;
          else if (o.å === "isoer") { if (S(x, z, 8, 1300) > 0.8) data[i + HAVNIVEAU * 256] = ID.Is; }   // Isøerne: åbent hav med isflager
          else if (!(o.å === "ishav" && S(x, z, 7, 1100) > 0.8)) data[i + HAVNIVEAU * 256] = ID.Is;
        } else if (o.å === "vinter") data[i + HAVNIVEAU * 256] = ID.Is;
      } else if ((o.å === "vinter" || frost) && o.top === ID.Sne && !o.sti && o.h + 4 < BY && H(x, z, 51) < 0.0015) {
        data[i + (o.h + 1) * 256] = ID.Sne; data[i + (o.h + 2) * 256] = ID.Sne; data[i + (o.h + 3) * 256] = ID.Græskar;   // en snemand
      } else if (o.h + 1 < BY) {
        const p = plante(x, z, o);
        if (p) data[i + (o.h + 1) * 256] = p;
      }
    }
    // træer fra søjlen selv og lidt uden for (kronerne rækker ind over kanten)
    for (let z = z0 - 3; z <= z1 + 3; z++) for (let x = x0 - 3; x <= x1 + 3; x++) {
      const t = træ(x, z);
      if (t) tegnTræ(t, put);
      const sp = isspir(x, z);
      if (sp) tegnSpir(sp, put);
    }

    // Gør en firkant flad i højden h: jord under, luft over (til huse og telte)
    const flad = (xa, za, xb, zb, h, top) => {
      for (let x = Math.max(xa, x0); x <= Math.min(xb, x1); x++) for (let z = Math.max(za, z0); z <= Math.min(zb, z1); z++) {
        for (let y = 1; y < h; y++) if (!hent(x, y, z) || hent(x, y, z) === ID.Vand) sæt(x, y, z, ID.Jord);
        sæt(x, h, z, top);
        for (let y = h + 1; y <= Math.min(BY - 1, h + 12); y++) sæt(x, y, z, 0);
      }
    };
    const vægFor = å => frost ? ID["Mørk stamme"] : ({ vinter: ID.Planker, efterår: ID.Mursten, forår: ID["Hvid puds"], sommer: ID["Gul puds"] }[å] || ID.Planker);
    // En igloo af sneklodser: en rund kuppel, en lille tunnel ud mod midten og en lanterne, der hænger i loftet
    const iglo = ({ x, z, h, dør: [ddx, ddz] }, r = 3) => {
      if (!rører(x - r - 2, z - r - 2, x + r + 2, z + r + 2)) return;
      flad(x - r - 1, z - r - 1, x + r + 1, z + r + 1, h, ID.Sne);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (let y = 1; y <= r + 1; y++) {
        const d = Math.hypot(dx, dz, (y - 0.5) * 1.1);
        if (d <= r + 0.5) sæt(x + dx, h + y, z + dz, d > r - 0.6 ? ID.Snemursten : 0);
      }
      for (let k = r - 1; k <= r + 1; k++) {                          // tunnelen ind
        const tx = x + ddx * k, tz = z + ddz * k;
        for (const s of [-1, 1]) for (let y = 1; y <= 2; y++) sæt(tx + ddz * s, h + y, tz + ddx * s, ID.Snemursten);
        for (let s = -1; s <= 1; s++) sæt(tx + ddz * s, h + 3, tz + ddx * s, ID.Snemursten);
        sæt(tx, h + 1, tz, 0); sæt(tx, h + 2, tz, 0); sæt(tx, h, tz, ID.Snemursten);
      }
      sæt(x - ddx * r, h + 2, z - ddz * r, ID.Blåis);                     // et vindue af blåis bagest
      sæt(x + ddz * r, h + 2, z + ddx * r, ID.Blåis);
      sæt(x, h + r - 1, z, ID.Lanterne);
    };
    // Et lille hus med dør ind mod landsbyens midte, vinduer og et spidst tag
    const hus = ({ x, z, h, dør: [ddx, ddz] }, å) => {
      if (!rører(x - 3, z - 3, x + 3, z + 3)) return;
      const væg = vægFor(å), tag = å === "vinter" || frost ? ID.Sne : ID.Tagsten;
      flad(x - 3, z - 3, x + 3, z + 3, h, å === "vinter" || frost ? ID.Sne : ID.Græs);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        sæt(x + dx, h, z + dz, ID.Planker);
        const kant = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        for (let y = h + 1; y <= h + 3; y++) sæt(x + dx, y, z + dz, kant ? væg : 0);
      }
      for (const [dx, dz] of RETNINGER) {
        if (dx === ddx && dz === ddz) { sæt(x + dx * 2, h + 1, z + dz * 2, 0); sæt(x + dx * 2, h + 2, z + dz * 2, 0); }
        else sæt(x + dx * 2, h + 2, z + dz * 2, ID.Glas);
      }
      for (let lag = 0; lag < 4; lag++) {        // taget: fire lag, der bliver mindre og mindre
        const r = 3 - lag;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) sæt(x + dx, h + 4 + lag, z + dz, tag);
      }
      sæt(x, h + 3, z, ID.Lampe);
      if (frost) for (let k = -3; k <= 3; k += 2) for (const [ax, az] of [[k, 3], [k, -3], [3, k], [-3, k]]) if (hent(x + ax, h + 3, z + az) === 0) sæt(x + ax, h + 3, z + az, ID.Istap);   // istapper under tagskægget
    };
    // Et hus af is i isbyen: vægge af pakis med vinduer af blåis, et tag af blåis med istapper, en isseng og glødeis i loftet
    const ishus = ({ x, z, h, dør: [ddx, ddz] }) => {
      if (!rører(x - 3, z - 3, x + 3, z + 3)) return;
      flad(x - 3, z - 3, x + 3, z + 3, h, ID.Rimfrost);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        sæt(x + dx, h, z + dz, ID.Snemursten);
        const kant = Math.abs(dx) === 2 || Math.abs(dz) === 2, hjørne = Math.abs(dx) === 2 && Math.abs(dz) === 2;
        for (let y = h + 1; y <= h + 3; y++) sæt(x + dx, y, z + dz, kant ? (hjørne ? ID.Blåis : ID.Pakis) : 0);
      }
      for (const [dx, dz] of RETNINGER) {
        if (dx === ddx && dz === ddz) { sæt(x + dx * 2, h + 1, z + dz * 2, 0); sæt(x + dx * 2, h + 2, z + dz * 2, 0); }
        else sæt(x + dx * 2, h + 2, z + dz * 2, ID.Blåis);
      }
      for (let lag = 0; lag < 3; lag++) {          // taget: en lav pyramide af blåis
        const r = 3 - lag;
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) sæt(x + dx, h + 4 + lag, z + dz, lag === 2 ? ID.Glødeis : ID.Blåis);
      }
      for (let k = -3; k <= 3; k += 2) for (const [ax, az] of [[k, 3], [k, -3], [3, k], [-3, k]]) if (hent(x + ax, h + 3, z + az) === 0) sæt(x + ax, h + 3, z + az, ID.Istap);
      sæt(x - ddx, h + 1, z - ddz, ID.Isseng);                     // en isseng bagerst — man kan sove i den
      sæt(x, h + 3, z, ID.Glødeis);
    };
    // Spådamens telt: stribet stof, en spids top og en lampe i loftet
    const telt = ({ x, z, h, dør: [ddx, ddz] }, græs) => {
      if (!rører(x - 3, z - 3, x + 3, z + 3)) return;
      flad(x - 3, z - 3, x + 3, z + 3, h, græs);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        sæt(x + dx, h, z + dz, ID.Planker);
        const kant = Math.abs(dx) === 2 || Math.abs(dz) === 2, stof = (dx + dz) & 1 ? (frost ? ID["Blå uld"] : ID["Lilla uld"]) : frost ? ID["Hvid uld"] : ID["Lyserød uld"];
        for (let y = h + 1; y <= h + 2; y++) sæt(x + dx, y, z + dz, kant ? stof : 0);
        sæt(x + dx, h + 3, z + dz, frost ? ID["Blå uld"] : ID["Lilla uld"]);
      }
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) sæt(x + dx, h + 4, z + dz, frost ? ID["Hvid uld"] : ID["Lyserød uld"]);
      sæt(x, h + 5, z, frost ? ID.Iskrystal : ID["Gul uld"]);
      sæt(x, h + 3, z, ID.Lampe);
      sæt(x + ddx * 2, h + 1, z + ddz * 2, 0); sæt(x + ddx * 2, h + 2, z + ddz * 2, 0);
    };

    // ---- landsbyer ----
    iCeller(LANDSBY_CELLE, x0 - 60, z0 - 60, x1 + 60, z1 + 60, (gx, gz) => {
      const l = landsby(gx, gz);
      const R = l?.igloby ? 36 : l?.isby ? 24 : 20;
      if (!l || !rører(l.x - R, l.z - R, l.x + R, l.z + R)) return;
      const græs = l.isby ? ID.Rimfrost : l.å === "vinter" || frost ? ID.Sne : ID.Græs;
      if (l.igloby) flad(l.x - 18, l.z - 33, l.x + 18, l.z + 16, l.h, ID.Sne);   // iglobyen ligger på en stor, flad plads
      if (l.isby) flad(l.x - 19, l.z - 19, l.x + 19, l.z + 19, l.h, ID.Rimfrost); // isbyen: en stor, flad plads af rimfrost
      for (const b of l.huse) {                    // stier fra brønden hen til husene
        const n = Math.max(Math.abs(b.x - l.x), Math.abs(b.z - l.z));
        for (let k = 0; k <= n; k++) {
          const x = Math.round(l.x + (b.x - l.x) * k / n), z = Math.round(l.z + (b.z - l.z) * k / n);
          if (!inde(x, 1, z)) continue;
          const y = højde(x, z);
          const yy = l.igloby ? l.h : y;
          if (yy >= HAVNIVEAU) { sæt(x, yy, z, frost ? ID.Snemursten : ID.Sand); if (hent(x, yy + 1, z) && hent(x, yy + 1, z) !== ID.Træstamme) sæt(x, yy + 1, z, 0); }
        }
      }
      // i Frostlandet bor man i iglooer (og i bjælkehytter inde i snefyrreskoven)
      for (const b of l.huse) { if (b.telt) telt(b, græs); else if (l.isby) ishus(b); else if (frost && l.å !== "snefyr") iglo(b); else hus(b, l.å); }
      flad(l.x - 2, l.z - 2, l.x + 2, l.z + 2, l.h, græs);              // brønden
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) sæt(l.x + dx, l.h + 1, l.z + dz, dx || dz ? (frost ? ID.Pakis : ID.Borgsten) : ID.Vand);
      sæt(l.x, l.h, l.z, ID.Vand);
      for (const [dx, dz] of [[-1, -1], [1, 1]]) { sæt(l.x + dx, l.h + 2, l.z + dz, ID.Hegn); sæt(l.x + dx, l.h + 3, l.z + dz, ID.Hegn); }
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) sæt(l.x + dx, l.h + 4, l.z + dz, frost ? ID.Snemursten : ID.Tagsten);
      if (l.igloby) {                                                 // høvdingens store igloo nord for brønden — med nordlyskrystallen
        const k = IGLOBY, gx = k.x, gz = k.z - 22;
        iglo({ x: gx, z: gz, h: l.h, dør: [0, 1] }, 6);
        sæt(gx, l.h + 1, gz - 1, ID.Pakis); sæt(gx, l.h + 2, gz - 1, ID.Nordlyskrystal);
        for (const [dx, dz] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) sæt(gx + dx, l.h + 1, gz + dz, ID.Iskrystal);
        for (let k2 = 7; k2 <= 24; k2++) sæt(gx, l.h, gz + k2, ID.Snemursten);   // stien ned til brønden
      }
    });

    // ---- krystalgrotter ----
    iCeller(GROTTE_CELLE, x0 - 50, z0 - 50, x1 + 50, z1 + 50, (gx, gz) => {
      const g = grotte(gx, gz);
      if (!g || !rører(g.x - 50, g.z - 50, g.x + 50, g.z + 50)) return;
      for (let x = Math.max(x0, g.x - 7); x <= Math.min(x1, g.x + 7); x++) for (let z = Math.max(z0, g.z - 7); z <= Math.min(z1, g.z + 7); z++) {
        for (let y = g.y - 1; y <= g.y + 6; y++) {
          const d = ((x - g.x) / 6.5) ** 2 + ((z - g.z) / 6.5) ** 2 + ((y - g.y) / 5.5) ** 2;
          if (y >= g.y && d < 1) sæt(x, y, z, 0);                       // selve hulen (med fladt gulv)
          else if (d < 1.35 && hent(x, y, z)) {
            if (H(x * 7 + y, z, 34) < 0.12) sæt(x, y, z, frost ? ID.Blåis : ID.Glødesten);   // glødende sten (eller blåis) i væggene
            else if (frost) sæt(x, y, z, ID.Pakis);
          }
        }
        const d2 = ((x - g.x) / 6.5) ** 2 + ((z - g.z) / 6.5) ** 2;
        if (d2 < 0.8 && H(x, z, 35) < 0.18) sæt(x, g.y, z, frost ? ID.Iskrystal : ID.Krystal);  // krystaller på gulvet
      }
      for (let k = 0; k <= g.k + 2; k++) for (let s = -1; s <= 1; s++) {  // tunnelen ud af bjerget
        const x = g.x + g.dx * k + (g.dz ? s : 0), z = g.z + g.dz * k + (g.dx ? s : 0);
        for (let y = g.y; y <= g.y + 2; y++) sæt(x, y, z, 0);
        if (k > 6 && s === 0 && k % 5 === 0) sæt(x, g.y + 2, z, ID.Lampe);
      }
      sæt(g.x - g.dx * 3, g.y, g.z - g.dz * 3, ID.Skattekiste);
    });

    // ---- kæmpetræer ----
    iCeller(KÆMPE_CELLE, x0 - 12, z0 - 12, x1 + 12, z1 + 12, (gx, gz) => {
      const t = kæmpetræ(gx, gz);
      if (!t || !rører(t.x - 10, t.z - 10, t.x + 10, t.z + 10)) return;
      const { x, z, h } = t, blade = t.å === "forår" ? ID.Kirsebærblade : t.å === "efterår" ? ID["Orange blade"] : t.å === "jungle" ? ID.Jungleblade : ID.Blade;
      const top = h + 24, hus = h + 13;
      for (let y = top - 4; y <= top + 3; y++) {                        // en stor, rund krone
        const r = 8 - Math.abs(y - top) * 1.2;
        for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) if (dx * dx + dz * dz <= r * r && (y > top - 3 || H(x + dx, z + dz, 44) < 0.8)) put(x + dx, y, z + dz, blade);
      }
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let y = h + 1; y < top; y++) sæt(x + dx, y, z + dz, ID.Træstamme);
      for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {   // trætophuset: et gulv med et gelænder
        const d = dx * dx + dz * dz;
        if (d > 18.5 || (Math.abs(dx) <= 1 && Math.abs(dz) <= 1)) continue;
        sæt(x + dx, hus, z + dz, ID.Planker);
        for (let y = hus + 1; y <= hus + 3; y++) sæt(x + dx, y, z + dz, 0);
        if (d > 12.5 && !(dx === 4 && Math.abs(dz) <= 1)) sæt(x + dx, hus + 1, z + dz, ID.Hegn);
      }
      sæt(x + 3, hus + 1, z - 1, ID.Skattekiste); sæt(x - 3, hus + 3, z, ID.Lampe);
      const ring = [];                                                // trappen snor sig op rundt om stammen
      for (let i = -2; i <= 2; i++) ring.push([2, i]); for (let i = 1; i >= -2; i--) ring.push([i, 2]);
      for (let i = 1; i >= -2; i--) ring.push([-2, i]); for (let i = -1; i <= 1; i++) ring.push([i, -2]);
      for (let i = 0; i < hus - h; i++) {
        const [dx, dz] = ring[i % ring.length];
        sæt(x + dx, h + 1 + i, z + dz, ID.Planker);
        for (let y = h + 2 + i; y <= h + 4 + i && y < hus; y++) sæt(x + dx, y, z + dz, 0);
      }
      sæt(x - 2, hus, z, 0); sæt(x - 2, hus, z - 1, 0);                  // hullet i gulvet, hvor trappen kommer op
    });

    // ---- isboderne: fire pæle, et stribet tag og en disk med is ----
    iCeller(ISBOD_CELLE, x0 - 4, z0 - 4, x1 + 4, z1 + 4, (gx, gz) => {
      const b = isbod(gx, gz);
      if (!b || !rører(b.x - 3, b.z - 3, b.x + 3, b.z + 3)) return;
      const { x, z, h } = b;
      flad(x - 2, z - 2, x + 2, z + 2, h, ID.Sand);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) sæt(x + dx, h + 4, z + dz, (dx + 2) & 1 ? ID["Hvid uld"] : ID["Lyserød uld"]);
      for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = h + 1; y <= h + 3; y++) sæt(x + dx, y, z + dz, ID.Hegn);
      for (let dx = -1; dx <= 1; dx++) { sæt(x + dx, h + 1, z + 2, ID.Planker); sæt(x + dx, h + 2, z + 2, ID["Is i vaffel"]); }
      sæt(x - 1, h + 1, z - 1, ID.Is); sæt(x + 1, h + 1, z - 1, ID.Is);         // fryseren
      sæt(x, h + 3, z, ID.Lampe);
    });

    // ---- vandfaldene: en kløft i bjergsiden, hvor vandet falder lodret ned fra en kilde og løber ud i en sø ----
    iCeller(VANDFALD_CELLE, x0 - 12, z0 - 12, x1 + 12, z1 + 12, (gx, gz) => {
      const v = vandfald(gx, gz);
      if (!v || !rører(v.x - 10, v.z - 10, v.x + 10, v.z + 10)) return;
      const { x, z, h, dx, dz, n, fod } = v, px = -dz, pz = dx;      // px, pz: på tværs af faldet
      const VAND = frost ? ID.Blåis : ID.Vand;                         // i Frostlandet er vandfaldene frosset til blåis
      for (let s = -1; s <= 2; s++) {
        const kant = s === -1 || s === 2;
        for (const k of [-1, 0]) sæt(x + dx * k + px * s, h, z + dz * k + pz * s, kant ? ID.Sten : VAND);   // kilden oppe på kanten
        for (let k = 1; k <= n; k++) {                                // kløften: lodrette klippevægge og en å i bunden
          const fx = x + dx * k + px * s, fz = z + dz * k + pz * s;
          if (kant) for (let y = fod + 1; y <= Math.min(h, højde(fx, fz)); y++) sæt(fx, y, fz, ID.Sten);   // klippevægge langs kløften
          else for (let y = fod + 1; y <= Math.max(fod + 4, højde(fx, fz)); y++) sæt(fx, y, fz, 0);
          sæt(fx, fod, fz, kant ? ID.Sten : VAND);
          if (k === 1 && !kant) for (let y = fod + 1; y <= h; y++) sæt(fx, y, fz, VAND);   // selve faldet
        }
      }
      const sx = x + dx * (n + 2), sz = z + dz * (n + 2);              // søen for foden af faldet
      for (let a = -1; a <= 1; a++) for (let s = -1; s <= 2; s++) {
        const fx = sx + px * s + dx * a, fz = sz + pz * s + dz * a, g = højde(fx, fz);
        if (g > fod + 2 || g < fod - 3) continue;
        for (let y = fod; y <= g + 1; y++) sæt(fx, y, fz, y === fod ? (frost ? ID.Is : ID.Vand) : 0);
      }
      for (let s = 0; s <= 1; s++) { const fx = x + dx * (n + 1) + px * s, fz = z + dz * (n + 1) + pz * s; sæt(fx, fod, fz, frost ? ID.Is : ID.Vand); for (let y = fod + 1; y <= fod + 3; y++) sæt(fx, y, fz, 0); }
    });

    // ---- hjemmet ----
    if (rører(MIDT - 22, MIDT - 22, MIDT + 22, MIDT + 22)) {
      const hh = HJEMHØJDE;
      for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {  // fire lygtepæle
        sæt(MIDT + dx, hh + 1, MIDT + dz, ID.Hegn); sæt(MIDT + dx, hh + 2, MIDT + dz, ID.Hegn); sæt(MIDT + dx, hh + 3, MIDT + dz, ID.Lampe);
      }
      for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {   // perronen oven over pladsen
        const x = MIDT + dx, z = MIDT + dz, kant = Math.abs(dx) === 4 || Math.abs(dz) === 4;
        sæt(x, TOG_Y, z, dx === 0 ? ID.Skinner : dz === 0 ? ID["Skinner øst-vest"] : ID.Planker);
        const åben = Math.abs(dx) <= 1 || Math.abs(dz) <= 1 || (dx === 4 && (dz === -3 || dz === -4));
        if (kant && !åben) sæt(x, TOG_Y + 1, z, ID.Hegn);
        if (Math.abs(dx) === 4 && Math.abs(dz) === 4) for (let y = hh + 1; y < TOG_Y; y++) sæt(x, y, z, ID.Mursten);
      }
      for (let j = 0; j <= 5; j++) for (const dz of [-3, -4]) {        // trappen op til perronen
        const x = MIDT + 5 + j, z = MIDT + dz, top = TOG_Y - j;
        for (let y = hh + 1; y <= top; y++) sæt(x, y, z, ID.Planker);
        for (let y = top + 1; y <= top + 3; y++) sæt(x, y, z, 0);
      }
      for (const s of HJEMSTED.sokler) {                               // stenringen
        sæt(s.x, hh + 1, s.z, ID.Borgsten); sæt(s.x, hh + 2, s.z, ID.Stensokkel);
      }
      telt({ x: HJEMSTED.spådame.x, z: HJEMSTED.spådame.z, h: hh, dør: [-1, 0] }, ID.Græs);
      const b = HJEMSTED.butik;                                        // butikken: en disk, fire pæle og en stribet markise
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        for (let y = hh + 1; y <= hh + 5; y++) sæt(b.x + dx, y, b.z + dz, 0);
        sæt(b.x + dx, hh + 4, b.z + dz, dz & 1 ? ID["Hvid uld"] : frost ? ID["Blå uld"] : ID["Rød uld"]);
      }
      for (let dz = -2; dz <= 2; dz++) sæt(b.x + 2, hh + 1, b.z + dz, ID.Planker);
      sæt(b.x + 2, hh + 2, b.z - 1, ID.Græskar); sæt(b.x + 2, hh + 2, b.z, ID.Ost); sæt(b.x + 2, hh + 2, b.z + 1, ID.Kage);
      for (const [dx, dz] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) for (let y = hh + 1; y <= hh + 3; y++) sæt(b.x + dx, y, b.z + dz, ID.Hegn);
      sæt(HJEMSTED.kiste.x, hh + 1, HJEMSTED.kiste.z, ID.Guldkiste);     // guldkisten på pladsen
      sæt(HJEMSTED.ballon.x + 2, hh + 1, HJEMSTED.ballon.z, ID.Hegn);     // ballonens fortøjningspæl
    }
    if (frost) bygFrost();

    // ---- Frostlandet: isslottet derhjemme og de seks steder, hvor nordlyskrystallerne ligger ----
    function bygFrost() {
      const kasse = (xa, ya, za, xb, yb, zb, id) => { for (let x = Math.max(xa, x0); x <= Math.min(xb, x1); x++) for (let z = Math.max(za, z0); z <= Math.min(zb, z1); z++) for (let y = ya; y <= yb; y++) sæt(x, y, z, id); };
      const rundt = (cx, cz, r, fn) => { for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) for (let dz = -Math.ceil(r); dz <= Math.ceil(r); dz++) { const d = Math.hypot(dx, dz); if (d <= r) fn(cx + dx, cz + dz, d, dx, dz); } };
      const fundament = (x, z, g) => { for (let y = 1; y <= g; y++) if (!hent(x, y, z) || hent(x, y, z) === ID.Vand || hent(x, y, z) === ID.Is || BLOKKE_KRYDS.has(hent(x, y, z))) sæt(x, y, z, ID.Pakis); };
      // en vindeltrappe rundt om en midte (16 trin pr. omgang) fra højden fra og op til til
      const RING = []; for (let i = -2; i <= 2; i++) RING.push([2, i]); for (let i = 1; i >= -2; i--) RING.push([i, 2]); for (let i = 1; i >= -2; i--) RING.push([-2, i]); for (let i = -1; i <= 1; i++) RING.push([i, -2]);
      const vindeltrappe = (cx, cz, fra, til, trin) => {
        for (let i = 0; fra + i < til; i++) {
          const [dx, dz] = RING[i % RING.length], y = fra + i;
          sæt(cx + dx, y, cz + dz, trin);
          for (let yy = y + 1; yy <= y + 3 && yy < til; yy++) sæt(cx + dx, yy, cz + dz, 0);
          if (fra + i + 1 >= til) sæt(cx + dx, til, cz + dz, 0);        // hullet, hvor trappen kommer op
        }
      };
      const hh = HJEMHØJDE;

      // Raketramperne (derhjemme og på Raketøen): en rund plads af sneklodser med en ring af glødeis — raketten står i midten
      for (const r of Object.values(RAKETRAMPER)) {
        if (!rører(r.x - 6, r.z - 6, r.x + 6, r.z + 6)) continue;
        rundt(r.x, r.z, 5.2, (x, z, d) => {
          fundament(x, z, r.h - 1);
          sæt(x, r.h, z, d > 4.2 ? ID.Glødeis : (Math.round(d) & 1 ? ID.Blåis : ID.Snemursten));
          for (let y = r.h + 1; y <= Math.min(BY - 1, r.h + 16); y++) sæt(x, y, z, 0);
        });
      }

      // Isslottet: mure af pakis med vinduer af blåis, fire tårne med krystaller i toppen og en åben gård
      // med seks sokler, hvor nordlyskrystallerne svæver, når de er fundet (frost.js)
      const { x: sx, z: sz, r: SR } = ISSLOT;
      if (rører(sx - SR - 4, sz - SR - 4, sx + SR + 4, sz + SR + 4)) {
        kasse(sx - SR - 3, hh, sz - SR - 3, sx + SR + 3, hh, sz + SR + 3, ID.Snemursten);
        kasse(sx - SR - 3, hh + 1, sz - SR - 3, sx + SR + 3, hh + 16, sz + SR + 3, 0);
        for (let dx = -SR; dx <= SR; dx++) for (let dz = -SR; dz <= SR; dz++) {
          const x = sx + dx, z = sz + dz, kant = Math.abs(dx) === SR || Math.abs(dz) === SR;
          sæt(x, hh, z, kant ? ID.Snemursten : (dx + dz) & 1 ? ID.Pakis : ID.Blåis);   // gulvet: et skakbræt af is, man kan glide på
          if (!kant) continue;
          for (let y = 1; y <= 7; y++) sæt(x, hh + y, z, y >= 3 && y <= 5 && (dx + dz) % 3 === 0 ? ID.Blåis : ID.Pakis);
          if ((dx + dz) % 2 === 0) sæt(x, hh + 8, z, ID.Snemursten);       // murtinder
          if ((dx + dz) % 4 === 0) sæt(x, hh + 6, z + (dz === SR ? -1 : dz === -SR ? 1 : 0) + 0, ID.Pakis);
        }
        for (const [dx, dz] of [[-SR, 0], [0, -SR]]) for (let s = -1; s <= 1; s++) for (let y = 1; y <= 3; y++) {   // porte mod pladsen (vest og nord)
          sæt(sx + dx + (dx ? 0 : s), hh + y, sz + dz + (dz ? 0 : s), 0);
          sæt(sx + dx + (dx ? 0 : s), hh + 4, sz + dz + (dz ? 0 : s), ID.Blåis);
        }
        for (const [cx, cz] of [[sx - SR, sz - SR], [sx + SR, sz - SR], [sx - SR, sz + SR], [sx + SR, sz + SR]]) {   // fire tårne
          rundt(cx, cz, 2.3, (x, z, d) => {
            for (let y = 1; y <= 11; y++) sæt(x, hh + y, z, d < 1.3 ? (y < 11 ? 0 : ID.Pakis) : y % 4 === 2 && d > 1.9 ? ID.Blåis : ID.Pakis);
            sæt(x, hh, z, ID.Pakis);
          });
          for (let l = 0; l < 4; l++) rundt(cx, cz, 2.3 - l * 0.7, (x, z) => sæt(x, hh + 12 + l, z, l % 2 ? ID.Blåis : ID.Snemursten));   // spidst tag
          sæt(cx, hh + 16, cz, ID.Iskrystal);
          sæt(cx, hh + 10, cz, ID.Lanterne);
        }
        for (const p of ISSLOT_SOKLER) { sæt(p.x, hh + 1, p.z, ID.Snemursten); sæt(p.x, hh + 2, p.z, ID.Pakis); }   // seks sokler
        sæt(sx, hh + 1, sz, ID.Pakis); sæt(sx, hh + 2, sz, ID.Iskrystal);     // nordlysbrønden i midten
        for (const [dx, dz] of [[-SR + 1, -SR + 1], [SR - 1, -SR + 1], [-SR + 1, SR - 1], [SR - 1, SR - 1]]) sæt(sx + dx, hh + 1, sz + dz, ID.Iskrystal);
        for (let k = SR + 1; k <= SR + 3; k++) for (let s = -1; s <= 1; s++) { sæt(sx - k, hh, sz + s, ID.Snemursten); sæt(sx + s, hh, sz - k, ID.Snemursten); }
      }

      for (const k of NORDLYSKRYSTALLER) {
        const g = Math.max(HAVNIVEAU + 1, højde(k.x, k.z));
        if (k.slags === "istårn" && rører(k.x - 7, k.z - 7, k.x + 7, k.z + 7)) {
          // Istårnet på gletsjeren: et rundt tårn af pakis med en vindeltrappe indeni og krystallen på toppen
          const top = Math.min(BY - 6, g + 24), R = 4;
          rundt(k.x, k.z, R + 0.5, (x, z, d, dx, dz) => {
            fundament(x, z, g);
            sæt(x, g, z, ID.Snemursten);
            for (let y = g + 1; y < top; y++) sæt(x, y, z, d > R - 0.7 ? ((y - g) % 6 === 3 && (!dx || !dz) ? ID.Blåis : ID.Pakis) : Math.abs(dx) <= 1 && Math.abs(dz) <= 1 ? ID.Pakis : 0);
            sæt(x, top, z, ID.Snemursten);
            for (let y = top + 1; y <= top + 4; y++) sæt(x, y, z, d > R - 0.2 && y === top + 1 ? ID.Hegn : 0);
          });
          vindeltrappe(k.x, k.z, g + 1, top, ID.Snemursten);
          for (let y = g + 1; y <= g + 3; y++) for (const s of [-1, 0, 1]) { sæt(k.x + s, y, k.z + R, 0); sæt(k.x + s, y, k.z + R - 1, 0); }   // døren mod syd
          sæt(k.x, g + 1, k.z + R - 1, 0);
          sæt(k.x, top + 1, k.z, ID.Pakis); sæt(k.x, top + 2, k.z, ID.Nordlyskrystal);
          for (const [dx, dz] of [[-3, 0], [3, 0], [0, -3]]) sæt(k.x + dx, top + 1, k.z + dz, ID.Iskrystal);
        }
        if (k.slags === "kæmpegran" && rører(k.x - 10, k.z - 10, k.x + 10, k.z + 10)) {
          // Kæmpegranen: en tyk stamme, grene i lag med lyskæder, en trappe rundt om og et platform med krystallen
          const top = Math.min(BY - 4, g + 30), hus = Math.min(top - 8, g + 20);
          rundt(k.x, k.z, 9, (x, z) => fundament(x, z, g));
          for (const [y0, r] of [[g + 8, 7], [g + 12, 6], [g + 16, 5]]) rundt(k.x, k.z, r, (x, z, d) => { sæt(x, y0, z, ID.Snegran); if (d > r - 1.2 && (x + z) % 3 === 0) sæt(x, y0 + 1, z, ID.Lyskæde); });
          for (let y = hus + 2; y <= top; y++) rundt(k.x, k.z, Math.max(0.5, (top - y) * 0.6), (x, z, d) => sæt(x, y, z, d > (top - y) * 0.6 - 1.1 && (x * 3 + y) % 7 === 0 ? ID.Lyskæde : ID.Snegran));
          sæt(k.x, top + 1, k.z, ID.Glimmerguld);
          for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let y = g + 1; y < top - 2; y++) sæt(k.x + dx, y, k.z + dz, ID.Træstamme);
          rundt(k.x, k.z, 4.4, (x, z, d, dx, dz) => {                     // platformen med gelænder
            if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) return;
            sæt(x, hus, z, ID.Planker);
            for (let y = hus + 1; y <= hus + 3; y++) sæt(x, y, z, 0);
            if (d > 3.5) sæt(x, hus + 1, z, ID.Hegn);
          });
          vindeltrappe(k.x, k.z, g + 1, hus, ID.Planker);
          sæt(k.x + 3, hus + 1, k.z, ID.Nordlyskrystal); sæt(k.x - 3, hus + 3, k.z, ID.Lanterne);
        }
        if (k.slags === "isbjerg" && rører(k.x - 34, k.z - 16, k.x + 16, k.z + 16)) {
          // Det store isbjerg: en hule midt i, en tunnel ind fra vest (fra hjemmet) og krystallen på en sokkel
          const top = HAVNIVEAU + 17, cy = HAVNIVEAU + 4;
          rundt(k.x, k.z, 14, (x, z, d) => {
            const r = d / (13 * (0.9 + S(x, z, 5, 1300) * 0.2));
            if (r >= 1) return;
            const ty = Math.min(top, HAVNIVEAU + Math.round(17 * Math.pow(1 - r * r, 0.75)));
            for (let y = 1; y <= ty; y++) if (y > højde(x, z) || !hent(x, y, z)) sæt(x, y, z, y === ty ? ID.Sne : (y + x) % 5 === 0 ? ID.Blåis : ID.Pakis);
          });
          rundt(k.x, k.z, 7, (x, z, d) => {
            for (let y = HAVNIVEAU + 1; y <= cy + 5; y++) if (d * d / 49 + ((y - cy) / 6) ** 2 < 1) sæt(x, y, z, 0);
            sæt(x, HAVNIVEAU, z, ID.Pakis);
            if (d > 5.5 && H(x, z, 96) < 0.3) sæt(x, HAVNIVEAU + 1, z, ID.Iskrystal);
          });
          for (let kx = k.x - 30; kx <= k.x - 5; kx++) for (let s = -1; s <= 1; s++) {   // tunnelen ind
            for (let y = HAVNIVEAU + 1; y <= HAVNIVEAU + 3; y++) if (hent(kx, y, k.z + s) === ID.Pakis || hent(kx, y, k.z + s) === ID.Blåis || hent(kx, y, k.z + s) === ID.Sne) sæt(kx, y, k.z + s, 0);
            if (hent(kx, HAVNIVEAU, k.z + s) !== ID.Is) sæt(kx, HAVNIVEAU, k.z + s, ID.Pakis);
            if (s === 0 && kx % 5 === 0 && hent(kx, HAVNIVEAU + 4, k.z) === ID.Pakis) sæt(kx, HAVNIVEAU + 3, k.z, ID.Lanterne);
          }
          sæt(k.x + 3, HAVNIVEAU + 1, k.z, ID.Pakis); sæt(k.x + 3, HAVNIVEAU + 2, k.z, ID.Nordlyskrystal);
        }
        if (k.slags === "krystalring" && rører(k.x - 14, k.z - 14, k.x + 14, k.z + 14)) {
          // Krystalringen: otte høje søjler af blåis i en ring, krystaller i græsset og krystallen i midten
          rundt(k.x, k.z, 13, (x, z, d) => {
            for (let y = 1; y < g; y++) if (!hent(x, y, z) || hent(x, y, z) === ID.Vand || hent(x, y, z) === ID.Is) sæt(x, y, z, ID.Jord);
            sæt(x, g, z, d > 9.5 && d < 10.5 ? ID.Snemursten : ID.Sne);
            for (let y = g + 1; y <= g + 14; y++) sæt(x, y, z, 0);
            if (d > 3 && d < 8 && H(x, z, 97) < 0.12) sæt(x, g + 1, z, ID.Iskrystal);
          });
          for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4, px = Math.round(k.x + Math.cos(a) * 10), pz = Math.round(k.z + Math.sin(a) * 10), høj = 6 + (i % 3) * 2;
            for (let y = g + 1; y <= g + høj; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (y < g + høj || !dx) sæt(px + dx, y, pz + dz, ID.Blåis);
            sæt(px, g + høj + 1, pz, ID.Iskrystal);
          }
          kasse(k.x - 1, g + 1, k.z - 1, k.x + 1, g + 1, k.z + 1, ID.Pakis);
          sæt(k.x, g + 2, k.z, ID.Nordlyskrystal);
        }
        if (k.slags === "yetihule" && rører(k.x - 16, k.z - 16, k.x + 16, k.z + 22)) {
          // Yetiens hule: et snedækket bjerg med en stor hule indeni, hvor yetien passer på sin krystal
          rundt(k.x, k.z, 15, (x, z, d) => {
            const ty = g + Math.round(15 * Math.pow(Math.max(0, 1 - (d / 15) ** 2), 0.6));
            for (let y = 1; y <= Math.min(BY - 3, ty); y++) if (!hent(x, y, z) || y > højde(x, z)) sæt(x, y, z, y === ty ? ID.Sne : y > ty - 3 ? ID.Pakis : ID.Sten);
          });
          rundt(k.x, k.z, 9, (x, z, d) => {
            for (let y = g + 1; y <= g + 7; y++) if ((d / 9) ** 2 + ((y - g - 1) / 7) ** 2 < 1) sæt(x, y, z, 0);
            sæt(x, g, z, ID.Pakis);
            if (d > 7.5 && H(x, z, 98) < 0.35) sæt(x, g + 1, z, ID.Iskrystal);
          });
          for (let kz = k.z + 6; kz <= k.z + 19; kz++) for (let s = -1; s <= 1; s++) {   // indgangen mod syd
            for (let y = g + 1; y <= g + 4; y++) sæt(k.x + s, y, kz, 0);
            sæt(k.x + s, g, kz, ID.Pakis);
          }
          for (const [dx, dz] of [[-4, -4], [4, -4], [-5, 2], [5, 2]]) sæt(k.x + dx, g + 4, k.z + dz, ID.Lanterne);
          kasse(k.x - 3, g + 1, k.z - 7, k.x + 3, g + 1, k.z - 6, ID.Høballe);   // yetiens seng
          sæt(k.x + 5, g + 1, k.z - 4, ID.Pakis); sæt(k.x + 5, g + 2, k.z - 4, ID.Nordlyskrystal);
        }
      }
    }

    // ---- togbanerne: på søjler i luften og i tunnel gennem bjergene, med stationer ----
    const spor = (x, z, o, r, langsZ) => {
      sæt(x, TOG_Y, z, o === 0 ? (langsZ ? ID.Skinner : ID["Skinner øst-vest"]) : ID.Planker);
      for (let y = TOG_Y + 1; y <= Math.min(BY - 1, TOG_Y + 4); y++) sæt(x, y, z, 0);
    };
    const pille = (x, z) => { for (let y = 1; y < TOG_Y; y++) if (!hent(x, y, z) || hent(x, y, z) === ID.Vand || hent(x, y, z) === ID.Is || BLOKKE_KRYDS.has(hent(x, y, z))) sæt(x, y, z, ID.Mursten); };
    // en søjle for hver 8 blokke — tæt på hjemmet to søjler og en bjælke, så stien kan gå under banen
    const søjler = (r, ved) => {
      if (r % 8) return;
      if (r < 175) { ved(-2, pille); ved(2, pille); for (let o = -2; o <= 2; o++) ved(o, (x, z) => sæt(x, TOG_Y - 1, z, ID.Mursten)); }
      else ved(0, pille);
    };
    const station = (px, pz, langsZ) => {          // perron og en trappe ned (eller op) til landet
      for (let l = -4; l <= 4; l++) for (let o = -3; o <= 3; o++) {
        const x = langsZ ? px + o : px + l, z = langsZ ? pz + l : pz + o;
        if (Math.abs(o) >= 2) { sæt(x, TOG_Y, z, ID.Planker); for (let y = TOG_Y + 1; y <= Math.min(BY - 1, TOG_Y + 4); y++) sæt(x, y, z, 0); }
        if (Math.abs(o) === 3 && Math.abs(l) >= 2) sæt(x, TOG_Y + 1, z, ID.Hegn);
      }
      for (const l of [0, 1]) {
        let y = TOG_Y;
        for (let k = 4; k < 30; k++) {
          const x = langsZ ? px + k : px + l, z = langsZ ? pz + l : pz + k, g = højde(x, z);
          if (y === g) break;
          y += g > y ? 1 : -1;
          for (let yy = Math.max(1, Math.min(y, g)); yy <= y; yy++) sæt(x, yy, z, ID.Planker);
          for (let yy = y + 1; yy <= Math.min(BY - 1, y + 3); yy++) sæt(x, yy, z, 0);
        }
      }
    };
    if (x1 >= MIDT - 30 && x0 <= MIDT + 30) for (let z = z0; z <= z1; z++) {     // nord–syd
      const r = Math.abs(z - MIDT);
      if (r < 5 || r > BANELÆNGDE) continue;
      for (let o = -1; o <= 1; o++) spor(MIDT + o, z, o, r, true);
      søjler(r, (o, fn) => fn(MIDT + o, z));
      if (r % STATION_HVER === 0) station(MIDT, z, true);
    }
    if (z1 >= MIDT - 30 && z0 <= MIDT + 30) for (let x = x0; x <= x1; x++) {     // øst–vest
      const r = Math.abs(x - MIDT);
      if (r < 5 || r > BANELÆNGDE) continue;
      for (let o = -1; o <= 1; o++) spor(x, MIDT + o, o, r, false);
      søjler(r, (o, fn) => fn(x, MIDT + o));
      if (r % STATION_HVER === 0) station(x, MIDT, false);
    }
    // stationerne ligger tæt på banen, men trappen kan række ind i nabosøjlen
    for (const b of BANER) for (let k = 1; k * STATION_HVER <= BANELÆNGDE; k++) {
      const px = MIDT + b.dx * k * STATION_HVER, pz = MIDT + b.dz * k * STATION_HVER, langsZ = b.dz !== 0;
      if (rører(px - 32, pz - 32, px + 32, pz + 32) && !(langsZ ? (px >= x0 && px <= x1 && pz >= z0 && pz <= z1) : (pz >= z0 && pz <= z1 && px >= x0 && px <= x1))) station(px, pz, langsZ);
    }
    return data;
  }

  return { søjle, årstid, område, højde, landsbyer, frostSted, isøVed };
}
