import { strict as assert } from "node:assert";
import { Verdenslager, metadata } from "../verdener.js";
import { Rum, DØGNSEK, SENGETID, MORGEN } from "../rum.js";
import { UendeligtRum } from "../uendelig-rum.js";
import { ID } from "../../spil/broekraft/blokke.js";
import { MIDT } from "../../spil/broekraft/uendelig.js";
import { lavLavine, lavineFri, LAVINE_R } from "../../spil/broekraft/lavine.js";
import { BLOKKE } from "../../spil/broekraft/blokke.js";

// Isøerne (server 0.6.7): snebombernes laviner og sengene, hvor alle sover til det bliver morgen

// En spiller med en falsk socket, der husker JSON-beskeder (binære klumper springes over)
function spiller(id, version = "0.2.0") {
  const beskeder = [];
  return { id, version, figur: "gris", beskeder,
    socket: { readyState: 1, bufferedAmount: 0, close() {}, send(data) { if (typeof data === "string") beskeder.push(JSON.parse(data)); } } };
}
// En verden med en lang bakke, der går nedad mod øst (+x): højde 40 i vest og 1 i øst
const højde = x => Math.max(1, Math.min(40, Math.round(40 - x * 0.4)));
function bakkeRum(type = "græsø") {
  const meta = metadata({ navn: "Bakken", type: "græsø", bredde: 128, maksSpillere: 4 });
  const data = new Uint8Array(128 * 128 * 64);
  for (let x = 0; x < 128; x++) for (let z = 0; z < 128; z++) for (let y = 0; y < højde(x); y++) data[x + z * 128 + y * 128 * 128] = y === 0 ? ID.Bundsten : ID.Sten;
  return new Rum({ ...meta, type }, data);
}
const af = (s, t) => s.beskeder.filter(b => b.t === t);
const tælSne = rum => { let n = 0; for (let i = 0; i < rum.data.length; i++) if (rum.data[i] === ID.Sne) n++; return n; };
function kørLavinerFærdige(rum) { for (let i = 0; i < 200 && rum.laviner.length; i++) rum.lavineTick(0.25); }

// Sæt verdenens ur, så det er et bestemt sted i døgnet (0–1) lige nu
function sætTid(rum, tid) {
  const per = DØGNSEK * 1000;
  rum.meta.døgnSkub = (((tid * per - Date.now()) % per) + per) % per;
}
const tidNu = rum => (rum.ur() / 1000 / DØGNSEK) % 1;

Deno.test("Lavine: planen er ens hver gang, går ned ad bakken og lægger kun sne, hvor der er plads", () => {
  const rum = bakkeRum(), hent = (x, y, z) => rum.hent(x, y, z);
  const a = lavLavine({ hent, BLOKKE, ID, BY: 64, x: 40.3, y: højde(40) + 0.5, z: 64.5 });
  const b = lavLavine({ hent, BLOKKE, ID, BY: 64, x: 40.3, y: højde(40) + 0.5, z: 64.5 });
  assert.deepEqual(a, b);                                            // ingen tilfældighed: samme land giver samme lavine
  assert.equal(a.flad, false); assert.ok(a.dx > 0.8, `retning ${a.dx},${a.dz}`);
  const alle = a.bølger.flat();
  assert.ok(alle.length > 100 && alle.length <= 900, `${alle.length} blokke`);
  assert.ok(alle.some(p => p.x > 60), "lavinen når et godt stykke ned ad bakken");
  assert.ok(alle.every(p => Math.hypot(p.x - 40, p.z - 64) <= LAVINE_R));
  assert.ok(alle.every(p => lavineFri(BLOKKE, rum.hent(p.x, p.y, p.z))));
  // på en flad plet: en sneeksplosion hele vejen rundt
  const flad = lavLavine({ hent: (x, y, z) => (y === 0 ? ID.Sten : 0), BLOKKE, ID, BY: 64, x: 64.5, y: 1.5, z: 64.5 });
  assert.equal(flad.flad, true); assert.ok(flad.bølger.flat().length > 50);
});

Deno.test("Lavine: en snebombe lægger sneen bølge for bølge og fortæller alle det med bum", () => {
  const rum = bakkeRum(), a = spiller("a"), b = spiller("b");
  rum.ind(a); rum.ind(b);
  const før = tælSne(rum);
  rum.besked(a, { t: "brag", x: 40.3, y: højde(40) + 0.5, z: 64.5, slags: "lavine" }, 1000);
  for (const s of [a, b]) assert.deepEqual(af(s, "bum"), [{ t: "bum", x: 40.3, y: højde(40) + 0.5, z: 64.5, slags: "lavine" }]);
  assert.equal(rum.laviner.length, 1);
  assert.equal(tælSne(rum), før);                                    // ingen sne endnu — den kommer bølge for bølge
  rum.lavineTick(0.2);
  const lidt = tælSne(rum);
  assert.ok(lidt > før);
  kørLavinerFærdige(rum);
  assert.equal(rum.laviner.length, 0);
  assert.ok(tælSne(rum) > lidt + 50);
  assert.ok(rum.hent(40, højde(40) - 1, 64) === ID.Sten, "lavinen ødelægger ikke bakken");
});

Deno.test("Lavine: højst én pr. sekund pr. spiller, tre ad gangen, ikke for langt væk og ikke på en gammel slags", () => {
  const rum = bakkeRum(), a = spiller("a"), ude = spiller("ude");
  rum.ind(a);
  const kast = (nu, x = 40.3) => rum.besked(a, { t: "brag", x, y: højde(Math.floor(x)) + 0.5, z: 64.5, slags: "lavine" }, nu);
  kast(1000); kast(1500);                                            // den anden kommer for hurtigt
  assert.equal(rum.laviner.length, 1);
  kast(2100); kast(3200); kast(4300);                                // den fjerde må vente: tre ad gangen
  assert.equal(rum.laviner.length, 3);
  rum.besked(ude, { t: "brag", x: 40.3, y: 25, z: 64.5, slags: "lavine" }, 5000);   // ikke i verdenen
  assert.equal(rum.laviner.length, 3);
  kørLavinerFærdige(rum);
  a.x = 0.5; a.z = 0.5;
  rum.besked(a, { t: "brag", x: 127, y: 2, z: 127, slags: "lavine" }, 9000);   // mere end 96 blokke væk
  assert.equal(rum.laviner.length, 0);
});

Deno.test("Lavine: i en uendelig verden hentes og passes søjlerne på, til den sidste bølge sne er lagt", async () => {
  const rod = await Deno.makeTempDir({ prefix: "broekraft-lavine-" });
  const lager = new Verdenslager(rod), meta = metadata({ navn: "Lavinetest", type: "frost", frø: 77 });
  await lager.gemMeta(meta);
  const { data } = await lager.indlæs(meta.id);
  const rum = new UendeligtRum(meta, data);
  try {
    const x = MIDT + 60.5, z = MIDT - 40.5, midt = `${Math.floor(x) >> 4},${Math.floor(z) >> 4}`;
    let sne = 0;
    const sæt = rum.sæt.bind(rum);
    rum.sæt = (a, b, c, id) => { if (id === ID.Sne) sne++; return sæt(a, b, c, id); };
    const opgave = rum.startLavine(x, 60, z);
    assert.ok(rum.beskyttede.has(midt));
    for (let i = 0; i < 600 && !rum.laviner.length; i++) await new Promise(r => setTimeout(r, 50));
    assert.equal(rum.laviner.length, 1, "lavinen er gået i gang, når søjlerne er hentet");
    assert.ok(rum.beskyttede.has(midt), "søjlerne passes på, mens sneen lægges");
    kørLavinerFærdige(rum);
    await opgave;
    assert.equal(rum.beskyttede.has(midt), false);
    assert.ok(sne > 30, `${sne} sneblokke`);
    // stopper verdenen midt i en lavine, lægges resten med det samme — og afslut hænger ikke
    rum.startLavine(x, 60, z);
    for (let i = 0; i < 600 && !rum.laviner.length; i++) await new Promise(r => setTimeout(r, 50));
    const svar = await Promise.race([rum.afslut().then(() => "færdig"), new Promise(r => setTimeout(() => r("hænger"), 10000))]);
    assert.equal(svar, "færdig");
    assert.equal(rum.laviner.length, 0);
  } finally {
    if (!rum.stoppet) await rum.afslut();
    await data.luk();
    await Deno.remove(rod, { recursive: true });
  }
});

Deno.test("Søvn: velkommen og døgn bruger verdenens ur, der er skubbet frem af søvnen", () => {
  const rum = bakkeRum("uendelig"), a = spiller("a");
  rum.meta.døgnSkub = 3600000;
  const før = Date.now();
  rum.ind(a);
  const v = af(a, "velkommen")[0];
  assert.ok(v.nu >= før + 3600000 && v.nu <= Date.now() + 3600000);
  rum.meta.døgnSkub = "nonsens";                                     // et ukendt tal på disken: serverens eget ur
  assert.ok(Math.abs(rum.ur() - Date.now()) < 50);
  assert.ok(SENGETID < MORGEN && MORGEN < 1);
});

Deno.test("Søvn: når alle sover om natten, spoles uret frem til morgen for alle på én gang", () => {
  const rum = bakkeRum("uendelig"), a = spiller("a"), b = spiller("b"), gammel = spiller("gammel", "0.1.0"), skub = [];
  rum.vedSkub = s => skub.push(s);
  for (const s of [a, b, gammel]) rum.ind(s);
  assert.equal(rum.døgn(), "cyklus");
  sætTid(rum, 0.8);
  rum.besked(a, { t: "sov", ja: true }, 1000);
  for (const s of [a, b]) assert.deepEqual(af(s, "sover"), [{ t: "sover", id: "a", ja: true }]);
  assert.equal(af(gammel, "sover").length, 0);                       // gamle tablets kender ikke senge
  assert.equal(af(a, "døgn").length, 0);                             // b er stadig vågen
  const skubFør = rum.meta.døgnSkub;
  rum.besked(b, { t: "sov", ja: true }, 1000);                       // nu sover alle (den gamle tablet tæller ikke med)
  for (const s of [a, b]) {
    const [d] = af(s, "døgn");
    assert.equal(d.tilstand, "cyklus"); assert.equal(d.morgen, true); assert.equal(d.fra, null);
    const tid = (d.nu / 1000 / DØGNSEK) % 1;
    assert.ok(Math.abs(tid - MORGEN) < 0.001, `tid ${tid}`);
  }
  assert.ok(rum.meta.døgnSkub > skubFør); assert.deepEqual(skub, [rum.meta.døgnSkub]);
  assert.ok(Math.abs(tidNu(rum) - MORGEN) < 0.001);
  assert.equal(a.sover, false); assert.equal(b.sover, false);       // alle er vågne igen
});

Deno.test("Søvn: om dagen sker der ingenting, og fast nat bliver til dag", () => {
  const rum = bakkeRum("uendelig"), a = spiller("a"), døgn = [];
  rum.vedDøgn = t => døgn.push(t);
  rum.ind(a);
  sætTid(rum, 0.3);
  rum.besked(a, { t: "sov", ja: true }, 1000);
  assert.equal(af(a, "døgn").length, 0); assert.equal(a.sover, true);
  rum.besked(a, { t: "sov", ja: false }, 2000);
  assert.equal(a.sover, false);
  rum.meta.døgn = "nat";
  rum.besked(a, { t: "sov", ja: true }, 3000);
  const [d] = af(a, "døgn");
  assert.equal(d.tilstand, "dag"); assert.equal(d.morgen, true);
  assert.equal(rum.døgn(), "dag"); assert.deepEqual(døgn, ["dag"]);
});

Deno.test("Søvn: går den sidste vågne spiller, bliver det morgen — ugyldige og for mange beskeder ignoreres", () => {
  const rum = bakkeRum("uendelig"), a = spiller("a"), b = spiller("b"), ude = spiller("ude");
  rum.ind(a); rum.ind(b);
  sætTid(rum, 0.75);
  for (const ja of ["ja", 1, null, undefined]) rum.besked(a, { t: "sov", ja }, 1000);
  rum.besked(ude, { t: "sov", ja: true }, 1000);
  assert.equal(af(b, "sover").length, 0);
  rum.besked(a, { t: "sov", ja: true }, 2000);
  rum.besked(a, { t: "sov", ja: false }, 2100);
  rum.besked(a, { t: "sov", ja: true }, 2200);                      // højst to i sekundet
  assert.deepEqual(af(b, "sover").map(m => m.ja), [true, false]);
  rum.besked(a, { t: "sov", ja: true }, 3500);
  assert.equal(a.sover, true); assert.equal(af(a, "døgn").length, 0);
  rum.ud(b);                                                         // b går: nu sover alle, der er tilbage
  const [d] = af(a, "døgn");
  assert.equal(d.morgen, true);
  // man sover ikke med over i en anden verden
  const andet = bakkeRum("uendelig"), c = spiller("c");
  andet.ind(c); andet.besked(c, { t: "sov", ja: true }, 1000);
  rum.ind(c);
  assert.equal(c.sover, false);
});
