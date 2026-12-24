// ===== Mod: Strøm og maskiner =====
// Blokkene ligger under 🧩 i inventaret (blokke.js):
//  Kontakt     tryk på den, så tænder eller slukker den
//  Strømkabel  fører strømmen videre (i alle seks retninger)
//  Strømlampe  lyser, når der er strøm                           Faldlem    åbner sig, når der er strøm
// Døre ved siden af et kabel går op, og TNT bliver tændt. Et helt net af kabler regnes ud på én gang, hver gang
// noget ændrer sig: er der en tændt kontakt i nettet, har det hele strøm.
const NABO = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], MAKS = 700;

export function start(api) {
  const { verden, BLOKKE, ID, Lyd, besked } = api;
  const nøgle = (x, y, z) => `${x},${y},${z}`, slags = id => BLOKKE[id]?.strøm;
  const leder = id => { const s = slags(id); return s === "kabel" || s === "kontakt" || s === "kilde"; };
  let tip = false;

  // Regn nettet omkring (x, y, z) ud og tænd eller sluk alt i det
  function regn(x0, y0, z0) {
    const start = [[x0, y0, z0], ...NABO.map(([dx, dy, dz]) => [x0 + dx, y0 + dy, z0 + dz])].filter(p => leder(verden.hent(...p)));
    const set = new Set();
    for (const s of start) {
      if (set.has(nøgle(...s))) continue;
      const net = [], kø = [s]; let strøm = false;
      set.add(nøgle(...s));
      while (kø.length && net.length < MAKS) {
        const p = kø.pop(), id = verden.hent(...p), sl = slags(id);
        net.push(p);
        if (sl === "kilde") strøm = true;
        for (const [dx, dy, dz] of NABO) {
          const q = [p[0] + dx, p[1] + dy, p[2] + dz], k = nøgle(...q);
          if (!set.has(k) && verden.inde(...q) && leder(verden.hent(...q))) { set.add(k); kø.push(q); }
        }
      }
      for (const p of net) {
        for (const [dx, dy, dz] of NABO) brug(p[0] + dx, p[1] + dy, p[2] + dz, strøm);
      }
    }
    api.gemSnart();
  }
  // Det, der bruger strømmen: lamper og faldlemme skifter, døre går op og i, og TNT bliver tændt
  function brug(x, y, z, strøm) {
    const id = verden.hent(x, y, z), b = BLOKKE[id];
    if (!b) return;
    if (b.strøm === "bruger" && !!b.tændt !== strøm) verden.sæt(x, y, z, ID[b.skifter]);
    else if (b.dør && !!b.åben !== strøm && ID[b.dør] != null) api.skiftDør({ x, y, z, id });   // begge halvdele af døren
    else if (b.tnt && strøm) api.tændTNT(x, y, z);
  }
  const vedStrøm = (x, y, z) => slags(verden.hent(x, y, z)) || NABO.some(([dx, dy, dz]) => leder(verden.hent(x + dx, y + dy, z + dz)));

  return {
    tryk({ hit, valgt }) {
      if (!hit || valgt.hammer) return false;
      const b = BLOKKE[hit.id];
      if (b.strøm !== "kontakt" && b.strøm !== "kilde") return false;
      verden.sæt(hit.x, hit.y, hit.z, ID[b.skifter]); Lyd.modLyd("klik");
      regn(hit.x, hit.y, hit.z);
      if (b.strøm === "kontakt") Lyd.modLyd("zap");
      return true;
    },
    sat(s, x, y, z) {
      if (!vedStrøm(x, y, z)) return;
      regn(x, y, z);
      if (!tip && slags(s.blok)) { tip = true; setTimeout(() => besked("⚡ Sæt en kontakt, et kabel og en lampe ved siden af hinanden — og tryk på kontakten", 5000), 600); }
    },
    knust(hit) {
      if (slags(hit.id)) for (const [dx, dy, dz] of NABO) brug(hit.x + dx, hit.y + dy, hit.z + dz, false);   // det, den gav strøm til, slukker
      for (const [dx, dy, dz] of NABO) if (leder(verden.hent(hit.x + dx, hit.y + dy, hit.z + dz))) regn(hit.x + dx, hit.y + dy, hit.z + dz);
    },
  };
}
