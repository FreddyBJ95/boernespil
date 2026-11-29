// ===== Vandlandet i Broekraft =====
// Et badeland med et højt tårn og tre rutsjebaner, der ender i hver sin pool, et springbræt, palmer, parasoller
// og lamper nede i poolerne (de lyser i farver om aftenen). Opskriften bruges af verdener.js.
// Rutsjebanerne er en trappe af rutsjebaneblokke med glas på siderne — man glider ned af sig selv (spil.js).

export function bygVandland(a) {
  const { R, støj, ID, BX, BZ, top } = a, cx = Math.floor(BX / 2), cz = Math.floor(BZ / 2);
  const h = 10;                                                        // græsset ligger i højde 10
  const sæt = (x, y, z, id) => a.sæt(x, y, z, id), luft = (x, y, z) => !a.hent(x, y, z);
  const søjle = (x, z, y0, y1, id) => { for (let y = y0; y <= y1; y++) sæt(x, y, z, id); };

  // Jorden: græs og lidt sand, og fliser omkring startstedet
  a.terræn(() => h, (x, z, y) => {
    if (y === 0) return ID.Bundsten;
    if (y < h - 3) return ID.Sten;
    const sand = støj(x / 12 + 40, z / 12 + 90) > 0.68;
    return y < h ? (sand ? ID.Sand : ID.Jord) : sand ? ID.Sand : ID["Græs"];
  });
  for (let x = cx - 5; x <= cx + 5; x++) for (let z = cz - 5; z <= cz + 5; z++) sæt(x, h, z, (x + z) % 2 ? ID.Fliser : ID["Hvid puds"]);

  // En pool: fliser i bunden og på væggene, vand i, en hvid kant og en fliseflade rundt om — og lamper i væggene
  const pool = (x0, z0, x1, z1, dyb, lampe) => {
    for (let x = x0 - 2; x <= x1 + 2; x++) for (let z = z0 - 2; z <= z1 + 2; z++) {
      const inde = x >= x0 && x <= x1 && z >= z0 && z <= z1, kant = !inde && x >= x0 - 1 && x <= x1 + 1 && z >= z0 - 1 && z <= z1 + 1;
      if (inde) {
        sæt(x, h - dyb, z, ID.Poolfliser);
        for (let y = h - dyb + 1; y <= h; y++) sæt(x, y, z, ID.Vand);
        for (let y = h + 1; y <= h + 3; y++) sæt(x, y, z, 0);
      } else {
        for (let y = h - dyb; y < h; y++) sæt(x, y, z, ID.Poolfliser);
        sæt(x, h, z, kant ? ID.Poolkant : ID.Fliser);
        for (let y = h + 1; y <= h + 3; y++) sæt(x, y, z, 0);
      }
    }
    for (let x = x0 + 2; x <= x1 - 2; x += 4) { sæt(x, h - 1, z0 - 1, lampe); sæt(x, h - 1, z1 + 1, lampe); }
    for (let z = z0 + 2; z <= z1 - 2; z += 4) { sæt(x0 - 1, h - 1, z, lampe); sæt(x1 + 1, h - 1, z, lampe); }
  };

  // Tårnet nord for startstedet: hvidt med blå striber og en platform foroven
  const tx = cx - 2, tz = cz - 16, P = h + 12;                         // platformens gulv ligger i højde P
  for (let x = tx; x <= tx + 4; x++) for (let z = tz; z <= tz + 4; z++) {
    for (let y = h + 1; y < P; y++) sæt(x, y, z, y % 4 === 0 ? ID["Blå puds"] : ID["Hvid puds"]);
    sæt(x, P, z, (x + z) % 2 ? ID.Poolkant : ID.Fliser);
  }
  // En trappe hele vejen rundt om tårnet (ét trin ad gangen — man går selv op ad trinene)
  const ring = [];
  for (let x = tx - 1; x <= tx + 5; x++) ring.push([x, tz + 5]);
  for (let z = tz + 4; z >= tz; z--) ring.push([tx + 5, z]);
  ring.slice(0, 12).forEach(([x, z], i) => {
    sæt(x, h + 1 + i, z, ID.Planker);
    søjle(x, z, h + 1, h + i, ID["Hvid puds"]);
  });

  // En rutsjebane: en liste af felter [x, z] fra platformen og ned — én blok lavere for hvert felt, glas på siderne
  const rutsjebane = (felter, blok, glas) => {
    const sti = felter.map(([x, z], i) => [x, P - i, z]);
    sti.forEach(([x, y, z], i) => {
      sæt(x, y, z, blok);
      for (let k = 1; k <= 3; k++) sæt(x, y + k, z, 0);
      const før = i ? sti[i - 1] : null, efter = sti[i + 1];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if ((før && før[0] === nx && før[2] === nz) || (efter && efter[0] === nx && efter[2] === nz)) continue;
        if (!før && nx >= tx && nx <= tx + 4 && nz >= tz && nz <= tz + 4) continue;   // der, man går ud fra platformen
        if (luft(nx, y + 1, nz)) sæt(nx, y + 1, nz, glas);
      }
      if (i % 4 === 2 && y > h + 2) søjle(x, z, h + 1, y - 1, ID["Hvid puds"]);   // ben under rutsjebanen
    });
    return sti[sti.length - 1];
  };
  const lige = (x, z, dx, dz, n, start = 0) => Array.from({ length: n }, (_, i) => [x + dx * (i + start), z + dz * (i + start)]);

  // Tre pools (først — rutsjebanerne skal ende lige over vandet)
  const N = P - h;                                                     // så mange felter, til man er nede ved vandet
  pool(cx - 9, tz - N - 14, cx + 9, tz - N - 1, 4, ID["Turkis lampe"]);   // den store pool mod nord
  pool(tx - N - 12, tz - 5, tx - N - 1, tz + 9, 3, ID["Gul lampe"]);       // mod vest
  pool(tx + N + 1, tz - 10, tx + N + 12, tz + 2, 2, ID["Lyserød lampe"]);  // børnepoolen mod øst
  // Den røde: lige mod nord ned i den store pool
  rutsjebane(lige(tx + 2, tz - 1, 0, -1, N), ID["Rød rutsjebane"], ID["Rødt glas"]);
  // Den gule: lige mod vest ned i den vestlige pool
  rutsjebane(lige(tx - 1, tz + 2, -1, 0, N), ID["Gul rutsjebane"], ID["Gult glas"]);
  // Den blå: først mod nord og så rundt i et sving mod øst — ned i børnepoolen
  rutsjebane([...lige(tx + 4, tz - 1, 0, -1, 4), ...lige(tx + 4, tz - 4, 1, 0, N - 4, 1)], ID["Blå rutsjebane"], ID["Blåt glas"]);
  // Platformens rækværk af glas (undtagen hvor trappen kommer op, og hvor rutsjebanerne starter)
  for (let x = tx - 1; x <= tx + 5; x++) for (let z = tz - 1; z <= tz + 5; z++) {
    if (x >= tx && x <= tx + 4 && z >= tz && z <= tz + 4) continue;
    if (luft(x, P, z) && luft(x, P + 1, z)) sæt(x, P + 1, z, ID.Glas);
  }
  sæt(tx + 2, P + 1, tz + 2, ID["Gul lampe"]);                         // en lampe midt på platformen

  // Et springbræt ved den store pool: et lille tårn med et bræt, der kaster en højt op og ud i vandet
  { const x = cx + 5, z = tz - N - 14;                               // z = poolens nordlige række vand
    for (let y = h + 1; y <= h + 2; y++) for (const dx of [0, 1]) for (const dz of [1, 2]) sæt(x + dx, y, z - dz, ID["Hvid puds"]);
    sæt(x - 1, h + 1, z - 2, ID.Planker);                              // et trin op
    sæt(x, h + 2, z, ID.Springbræt); sæt(x + 1, h + 2, z, ID.Springbræt);
  }
  // Trampoliner og et legeområde syd for startstedet
  for (let i = 0; i < 4; i++) sæt(cx - 6 + i * 4, h, cz + 10, ID.Trampolin);

  // Palmer, parasoller og baderinge rundt omkring
  const palme = (x, z) => {
    const hp = 5 + Math.floor(R() * 2);
    søjle(x, z, h + 1, h + hp, ID.Palmestamme);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) sæt(x + dx, h + hp + (Math.abs(dx + dz) === 2 ? -1 : 0), z + dz, ID.Palmeblade);
    sæt(x, h + hp + 1, z, ID.Palmeblade);
  };
  for (let n = 0; n < a.antal(26); n++) {
    const x = 3 + Math.floor(R() * (BX - 6)), z = 3 + Math.floor(R() * (BZ - 6));
    const under = a.hent(x, h, z);
    if ((under !== ID["Græs"] && under !== ID.Sand) || a.nærStart(x, z, 7) || !luft(x, h + 1, z)) continue;
    let fri = true;
    for (let dx = -3; dx <= 3 && fri; dx++) for (let dz = -3; dz <= 3; dz++) if (!luft(x + dx, h + 1, z + dz)) { fri = false; break; }
    if (!fri) continue;
    if (R() < 0.45) palme(x, z); else sæt(x, h + 1, z, R() < 0.6 ? ID.Parasol : ID.Badering);
  }
  // Lamper på stolper langs kanten af poolerne (de tænder om aftenen og farver vandet)
  for (let n = 0; n < a.antal(40); n++) {
    const x = 2 + Math.floor(R() * (BX - 4)), z = 2 + Math.floor(R() * (BZ - 4));
    if (a.hent(x, h, z) !== ID.Fliser || !luft(x, h + 1, z) || a.nærStart(x, z, 6)) continue;
    søjle(x, z, h + 1, h + 2, ID.Hegn);
    sæt(x, h + 3, z, [ID["Turkis lampe"], ID["Gul lampe"], ID["Lyserød lampe"], ID["Grøn lampe"]][Math.floor(R() * 4)]);
  }
  a.pynt(a.antal(40), () => (R() < 0.5 ? ID["Lavendel"] : ID["Højt græs"]), [ID["Græs"]]);
  for (let x = 0; x < BX; x++) for (let z = 0; z < BZ; z++) {          // det højeste i hver søjle (til skyggerne og startstedet)
    let y = a.BY - 1;
    while (y > 0 && !a.hent(x, y, z)) y--;
    top[x + z * BX] = y;
  }
}
