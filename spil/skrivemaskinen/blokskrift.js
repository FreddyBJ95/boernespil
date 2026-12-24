// ===== Blokskriften: bogstaver bygget af små blokke, ligesom i Broekraft =====
// Hvert tegn er et lille gitter: "#" er en blok, "." er luft. Rækkerne er skilt med "/".

const TEGN = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#",
  B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".####/#..../#..../#..../#..../#..../.####",
  D: "####./#...#/#...#/#...#/#...#/#...#/####.",
  E: "#####/#..../#..../####./#..../#..../#####",
  F: "#####/#..../#..../####./#..../#..../#....",
  G: ".####/#..../#..../#.###/#...#/#...#/.####",
  H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: "###/.#./.#./.#./.#./.#./###",
  J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#",
  L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
  N: "#...#/##..#/#.#.#/#.#.#/#..##/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
  R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.",
  T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
  V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#",
  X: "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..",
  Z: "#####/....#/...#./..#../.#.../#..../#####",
  Æ: ".######/#..#.../#..#.../######./#..#.../#..#.../#..####",
  Ø: ".###./#..##/#.#.#/#.#.#/#.#.#/##..#/.###.",
  Å: "..#../.#.#./..#../.###./#...#/#####/#...#",
  0: ".##./#..#/#..#/#..#/#..#/#..#/.##.",
  1: ".#./##./.#./.#./.#./.#./###",
  2: ".###./#...#/....#/...#./..#../.#.../#####",
  3: "####./....#/....#/.###./....#/....#/####.",
  4: "#..#./#..#./#..#./#####/...#./...#./...#.",
  5: "#####/#..../####./....#/....#/#...#/.###.",
  6: ".###./#..../#..../####./#...#/#...#/.###.",
  7: "#####/....#/...#./..#../..#../..#../..#..",
  8: ".###./#...#/#...#/.###./#...#/#...#/.###.",
  9: ".###./#...#/#...#/.####/....#/....#/.###.",
  "!": "#/#/#/#/#/./#",
  "?": ".###./#...#/....#/...#./..#../...../..#..",
  ".": "././././././#",
  ",": "../../../../../.#/#.",
};

// Blokkenes farver. Græs har grøn top på de blokke, der ikke har noget over sig.
export const MATERIALER = {
  græs: { farver: ["#8a5a35", "#7a4d2c", "#96643c"], top: ["#5fbf3a", "#4fa82f", "#6fd044"] },
  sten: { farver: ["#8d8d8d", "#7c7c7c", "#9a9a9a"] },
  diamant: { farver: ["#4fe3e0", "#2fc9cf", "#8ff5ee"] },
  guld: { farver: ["#ffd23e", "#f0b81e", "#ffe678"] },
  lava: { farver: ["#ff6a1a", "#ff9a1f", "#e0400f", "#ffc93a"] },
  træ: { farver: ["#b07a3f", "#9c6a33", "#c08a4c"] },
};

const PX = 8;               // hver blok er 8 × 8 prikker
const gemt = new Map();     // færdige billeder, så hvert tegn kun tegnes én gang

// Et lille tilfældighedstal, der altid giver det samme for det samme frø (så et A altid ser ens ud)
function tilfældig(frø) {
  let t = frø;
  return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; };
}

// Findes tegnet i blokskriften?
export const harBlok = tegn => tegn in TEGN;

// Tegner ét tegn af blokke og giver et billede (data-URL) tilbage
export function tegnBlok(tegn, materiale) {
  const nøgle = tegn + materiale;
  if (gemt.has(nøgle)) return gemt.get(nøgle);
  const rækker = TEGN[tegn].split("/"), mat = MATERIALER[materiale] || MATERIALER.sten;
  const lærred = document.createElement("canvas");
  lærred.width = rækker[0].length * PX; lærred.height = rækker.length * PX;
  const c = lærred.getContext("2d"), rnd = tilfældig(tegn.charCodeAt(0) * 31 + materiale.length);
  rækker.forEach((række, y) => [...række].forEach((felt, x) => {
    if (felt !== "#") return;
    const øverst = mat.top && (y === 0 || rækker[y - 1][x] !== "#");
    tegnEnBlok(c, x * PX, y * PX, mat, øverst, rnd);
  }));
  const url = lærred.toDataURL();
  gemt.set(nøgle, url);
  return url;
}

// Én blok: spættede prikker, lys kant foroven og til venstre, mørk kant forneden og til højre
function tegnEnBlok(c, x0, y0, mat, øverst, rnd) {
  for (let y = 0; y < PX; y += 2) for (let x = 0; x < PX; x += 2) {
    const farver = øverst && y < 3 ? mat.top : mat.farver;
    c.fillStyle = farver[Math.floor(rnd() * farver.length)];
    c.fillRect(x0 + x, y0 + y, 2, 2);
  }
  c.fillStyle = "rgba(255,255,255,0.28)";
  c.fillRect(x0, y0, PX, 1); c.fillRect(x0, y0, 1, PX);
  c.fillStyle = "rgba(0,0,0,0.3)";
  c.fillRect(x0, y0 + PX - 1, PX, 1); c.fillRect(x0 + PX - 1, y0, 1, PX);
}
