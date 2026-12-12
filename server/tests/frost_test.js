import { strict as assert } from "node:assert";
import { Verdenslager, metadata, erUendelig } from "../verdener.js";
import { døgnFor } from "../rum.js";
import { rensEffekt } from "../effekt.js";
import { udenKanter } from "../kontrol/verdensvalg.js";
import { lavLand, STØRRELSE, MIDT } from "../../spil/broekraft/uendelig.js";
import { lavStøj } from "../../spil/broekraft/verden.js";
import { ID } from "../../spil/broekraft/blokke.js";
import { udenKanterType, landSlags } from "../../spil/broekraft/verdener.js";

// Frostlandet (server 0.6.6): den uendelige verden af sne og is — uden kanter, ligesom Den uendelige verden

Deno.test("Frost: verdenen er uden kanter, går døgnet rundt og vises sådan i kontrolpanelet", () => {
  assert.equal(udenKanterType("frost"), true); assert.equal(udenKanterType("uendelig"), true); assert.equal(udenKanterType("græsø"), false);
  assert.equal(landSlags("frost"), "frost"); assert.equal(landSlags("uendelig"), undefined);
  const m = metadata({ navn: "Snelandet", type: "frost", bredde: 128, frø: 4242 });
  assert.equal(m.version, "0.2.0"); assert.equal(m.bredde, STØRRELSE); assert.equal(m.dybde, STØRRELSE);
  assert.equal(erUendelig(m), true);
  assert.equal(døgnFor(m), "cyklus");
  assert.equal(udenKanter({ type: "frost" }), true);
  // en gammel, endelig frost-fil (version 0.1.0) læses stadig som en endelig verden
  const gammel = metadata({ ...m, version: "0.1.0", bredde: 128, dybde: 128 }, { læst: true });
  assert.equal(gammel.version, "0.1.0"); assert.equal(erUendelig(gammel), false);
});

Deno.test("Frost: workerens søjler er byte-identiske med tablettens Frostland og forskellige fra Den uendelige verden", async () => {
  const rod = await Deno.makeTempDir({ prefix: "broekraft-frost-" });
  const lager = new Verdenslager(rod), meta = metadata({ navn: "Snelandet", type: "frost", frø: 12345 });
  await lager.gem(meta, null);
  const { data } = await lager.indlæs(meta.id);
  try {
    const frost = lavLand({ støj: lavStøj(meta.frø), ID, BY: 64, frø: meta.frø, slags: "frost" });
    const almindelig = lavLand({ støj: lavStøj(meta.frø), ID, BY: 64, frø: meta.frø });
    const hjem = MIDT >> 4;
    for (const [cx, cz] of [[hjem, hjem], [hjem + 1, hjem + 1], [hjem + 3, hjem - 20], [hjem - 5, hjem + 9]]) {
      const søjle = await data.indlæs(cx, cz);
      assert.deepEqual(søjle, frost.søjle(cx, cz));
    }
    const ens = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    assert.equal(ens(await data.indlæs(hjem + 1, hjem + 1), almindelig.søjle(hjem + 1, hjem + 1)), false);   // isslottet står her
  } finally {
    await data.luk();
    await Deno.remove(rod, { recursive: true });
  }
});

Deno.test("Frost: snebolde, isstrålen og nordlys-beskederne godkendes — og kun med rigtige felter", () => {
  const rum = { meta: { bredde: 256, dybde: 256, højde: 64 }, spillere: new Map() };
  const s = { id: "a", version: "0.2.0", x: 64, y: 20, z: 64 };
  const ok = b => rensEffekt(rum, s, { t: "effekt", ...b });
  assert.ok(ok({ slags: "skud", type: "snebold", x: 64, y: 21, z: 64, vx: 1, vy: 0.1, vz: 0 }));
  assert.ok(ok({ slags: "isstråle", x: 64, y: 21, z: 64, vx: 0, vy: 0, vz: 1 }));
  assert.equal(ok({ slags: "isstråle", x: 64, y: 21, z: 64, vx: 3, vy: 0, vz: 0 }), null);          // for lang retning
  assert.equal(ok({ slags: "isstråle", x: 90, y: 21, z: 64, vx: 1, vy: 0, vz: 0 }), null);          // for langt væk
  for (const type of ["krystal", "yeti", "fest"]) assert.ok(ok({ slags: "nordlys", type, x: 70, y: 22, z: 60, nr: 3 }));
  assert.deepEqual(ok({ slags: "nordlys", type: "krystal", x: 70, y: 22, z: 60, nr: 3, ekstra: 1 }),
    { t: "effekt", slags: "nordlys", fra: "a", type: "krystal", x: 70, y: 22, z: 60, nr: 3 });
  assert.equal(ok({ slags: "nordlys", type: "drage", x: 70, y: 22, z: 60, nr: 3 }), null);         // ukendt type
  assert.equal(ok({ slags: "nordlys", type: "krystal", x: 70, y: 22, z: 60, nr: 6 }), null);       // kun seks krystaller
  assert.equal(ok({ slags: "nordlys", type: "krystal", x: 70, y: 22, z: 60, nr: 1.5 }), null);
  assert.equal(ok({ slags: "nordlys", type: "krystal", x: 120, y: 22, z: 60, nr: 1 }), null);      // for langt fra spilleren
});
