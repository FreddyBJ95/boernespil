// ===== Skrivemaskinens temaer, skrifttyper og ord =====

// ---------- Temaerne: hvert tema har sine egne farver, sin skrifttype og sine ord ----------
export const TEMAER = {
  broekraft: {
    navn: "Broekraft", ikon: "⛏️", skrift: "blokke", point: "💎", tastelyd: "klik", sejr: "brag", gnister: ["💥", "🧨", "🔥", "💎"], farver: ["#3f9a22", "#6b6b6b", "#12a9ae", "#d99a00", "#e0400f", "#8a5a2b"],
    ord: [["KO", "🐮"], ["TNT", "🧨"], ["ILD", "🔥"], ["SNE", "❄️"], ["HUS", "🏠"], ["TOG", "🚂"], ["FÅR", "🐑"], ["TRÆ", "🌳"], ["GRIS", "🐷"],
      ["STEN", "🪨"], ["LAVA", "🌋"], ["VAND", "💧"], ["HØNE", "🐔"], ["SENG", "🛏️"], ["BOMBE", "💣"], ["HAKKE", "⛏️"], ["SVÆRD", "🗡️"], ["RAKET", "🚀"], ["ZOMBIE", "🧟"], ["DIAMANT", "💎"], ["KAMPVOGN", "🪖"]],
  },
  fart: {
    navn: "Fuld fart", ikon: "🏎️", skrift: "ild", point: "🏆", tastelyd: "motor", sejr: "vroom", gnister: ["🔥", "💨", "🏁", "⚡"],
    farver: ["#ffb020", "#ff5a1f", "#fff200", "#ff2d2d", "#ffffff"],
    ord: [["BIL", "🚗"], ["FLY", "✈️"], ["TOG", "🚂"], ["HJUL", "🛞"], ["RACER", "🏎️"], ["MOTOR", "⚙️"], ["POKAL", "🏆"], ["GRAVKO", "🚜"],
      ["POLITI", "🚓"], ["LASTBIL", "🚚"], ["BRANDBIL", "🚒"], ["MOTORCYKEL", "🏍️"], ["HELIKOPTER", "🚁"], ["MONSTERTRUCK", "🛻"]],
  },
  dino: {
    navn: "Dinoland", ikon: "🦖", skrift: "tusch", point: "🦴", tastelyd: "tramp", sejr: "brøl", gnister: ["🦴", "🌋", "🔥", "🦖"],
    farver: ["#9be03a", "#ffb020", "#ff6a3d", "#5fe0c0", "#ffe14a"],
    ord: [["HAJ", "🦈"], ["ULV", "🐺"], ["ÆG", "🥚"], ["DINO", "🦖"], ["LØVE", "🦁"], ["ØGLE", "🦎"], ["TAND", "🦷"], ["TIGER", "🐯"], ["DRAGE", "🐉"],
      ["BJØRN", "🐻"], ["SLANGE", "🐍"], ["VULKAN", "🌋"], ["GORILLA", "🦍"], ["SKORPION", "🦂"], ["KROKODILLE", "🐊"]],
  },
  rummet: {
    navn: "Rummet", ikon: "🚀", skrift: "robot", point: "👽", tastelyd: "laser", sejr: "lasere", gnister: ["⚡", "💫", "🚀", "🛸"], farver: ["#7df3ff", "#ff7df0", "#b8ff6a", "#ffe14a", "#9fb4ff"],
    ord: [["SOL", "☀️"], ["UFO", "🛸"], ["MÅNE", "🌙"], ["JORD", "🌍"], ["RAKET", "🚀"], ["ROBOT", "🤖"], ["LASER", "🔫"], ["KOMET", "☄️"], ["PLANET", "🪐"],
      ["STJERNE", "⭐"], ["RUMVÆSEN", "👽"]],
  },
  pirat: {
    navn: "Piraterne", ikon: "🏴‍☠️", skrift: "eventyr", point: "💰", tastelyd: "klik", sejr: "brag", gnister: ["💰", "⚓", "💥", "🦜"],
    farver: ["#b8202a", "#1e5f9a", "#2c7a3a", "#7a4a1c", "#111111"],
    ord: [["Ø", "🏝️"], ["HAJ", "🦈"], ["SKAT", "💰"], ["SKIB", "⛵"], ["KORT", "🗺️"], ["HVAL", "🐋"], ["ANKER", "⚓"], ["PIRAT", "🏴‍☠️"], ["KANON", "💣"],
      ["SABEL", "🗡️"], ["KRABBE", "🦀"], ["PAPEGØJE", "🦜"], ["BLÆKSPRUTTE", "🐙"]],
  },
  helt: {
    navn: "Superhelte", ikon: "🦸", skrift: "ild", point: "⚡", tastelyd: "laser", sejr: "lasere", gnister: ["⚡", "💥", "⭐", "💪"],
    farver: ["#e21b2c", "#1b3fd6", "#111111", "#e8890a", "#0a9a4a"],
    ord: [["LYN", "⚡"], ["BUE", "🏹"], ["HELT", "🦸"], ["NINJA", "🥷"], ["MASKE", "🎭"], ["SKURK", "🦹"], ["STÆRK", "💪"], ["KRAFT", "💥"],
      ["SKJOLD", "🛡️"], ["SUPERHELT", "🦸"]],
  },
  enhjoerning: {
    navn: "Enhjørning", ikon: "🦄", skrift: "haand", point: "⭐", tastelyd: "pop", sejr: "fest", gnister: ["✨", "💖", "🌈", "⭐"], farver: ["#ff4fa8", "#b04cff", "#ff8a3d", "#2bb8ff", "#ff5c7a", "#8a5cff"],
    ord: [["FE", "🧚"], ["KAT", "🐱"], ["SLOT", "🏰"], ["KAGE", "🎂"], ["KRONE", "👑"], ["HJERTE", "💖"], ["BLOMST", "🌸"], ["STJERNE", "⭐"],
      ["REGNBUE", "🌈"], ["JORDBÆR", "🍓"], ["ENHJØRNING", "🦄"], ["SOMMERFUGL", "🦋"]],
  },
};

// ---------- Skrifttyperne (alle findes på iPad i forvejen, så de virker uden net) ----------
export const SKRIFTER = [
  { id: "blokke", navn: "Blokke", ikon: "🧱" },
  { id: "ild", navn: "Ild", ikon: "🔥", familie: '"DIN Condensed", "Avenir Next Condensed", "Arial Narrow", Impact, sans-serif' },
  { id: "staal", navn: "Stål", ikon: "⚔️", familie: 'Copperplate, Rockwell, "Arial Black", serif' },
  { id: "robot", navn: "Robot", ikon: "🤖", familie: 'Menlo, "Courier New", monospace' },
  { id: "rund", navn: "Rund", ikon: "⚪", familie: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif' },
  { id: "tusch", navn: "Tusch", ikon: "🖍️", familie: '"Marker Felt", "Comic Sans MS", fantasy' },
  { id: "kridt", navn: "Kridt", ikon: "🧑‍🏫", familie: 'Chalkduster, "Chalkboard SE", "Comic Sans MS", cursive', farver: ["#fff", "#ffe98a", "#ffb3d1", "#a8e9ff", "#b9f5a6"] },
  { id: "haand", navn: "Håndskrift", ikon: "✍️", familie: '"Bradley Hand", Noteworthy, "Segoe Print", cursive' },
  { id: "skrivemaskine", navn: "Skrivemaskine", ikon: "📠", familie: '"American Typewriter", "Courier New", monospace' },
  { id: "eventyr", navn: "Eventyr", ikon: "📜", familie: 'Papyrus, "Luminari", fantasy' },
];

// ---------- Flere ord med billede (bruges i 🔎-legen og når man selv skriver dem) ----------
export const EKSTRA = [["IS", "🍦"], ["OST", "🧀"], ["MOR", "👩"], ["FAR", "👨"], ["JUL", "🎄"], ["WC", "🚽"], ["BØH", "👻"], ["HAHA", "😂"], ["PRUT", "💨"],
  ["BOLD", "⚽"], ["GAVE", "🎁"], ["ÆBLE", "🍎"], ["NÆSE", "👃"], ["YOYO", "🪀"], ["NISSE", "🎅"], ["PIZZA", "🍕"], ["BANAN", "🍌"], ["BAMSE", "🧸"],
  ["CYKEL", "🚲"], ["ZEBRA", "🦓"], ["SNEMAND", "⛄"], ["XYLOFON", "🎶"]];

// ---------- Trylleord: skriver man dem selv, sker der noget ekstra (lyden står i lyd.js) ----------
export const TRYLLEORD = {
  TNT: "brag", BOMBE: "brag", KANON: "brag", VULKAN: "brag",
  DINO: "brøl", DRAGE: "brøl", LØVE: "brøl", BØH: "brøl", TIGER: "brøl",
  BIL: "vroom", RACER: "vroom", MOTOR: "vroom", MONSTERTRUCK: "vroom", MOTORCYKEL: "vroom",
  LASER: "lasere", ROBOT: "lasere", UFO: "lasere", LYN: "lasere",
  PRUT: "prut", WC: "prut",
};
