import { strict as assert } from "node:assert";
import { BroekraftServer } from "../main.js";
import { Verdenslager, metadata } from "../verdener.js";
import { Rum, DØGN } from "../rum.js";
import { sendTing, sendPuf } from "../ting.js";
import { forbind } from "../../spil/broekraft/net.js";

// En spiller med en falsk socket, der husker JSON-beskeder (binære klumper springes over)
function spiller(id, version = "0.2.0") {
  const beskeder = [];
  return { id, version, figur: "gris", beskeder,
    socket: { readyState: 1, bufferedAmount: 0, close() {}, send(data) { if (typeof data === "string") beskeder.push(JSON.parse(data)); } } };
}
function testRum(type = "græsø") {
  const meta = metadata({ navn: "Test", type: "græsø", bredde: 128, maksSpillere: 4 });
  const data = new Uint8Array(128 * 128 * 64); data.fill(26, 0, 128 * 128);
  const rum = new Rum({ ...meta, type }, data);
  return rum;
}
const døgnBeskeder = s => s.beskeder.filter(b => b.t === "døgn");

Deno.test("Døgn: velkommen har serverens ur og verdenens døgn, med dag eller cyklus som standard", () => {
  const rum = testRum(), a = spiller("a"), før = Date.now();
  rum.ind(a);
  const v = a.beskeder.find(b => b.t === "velkommen");
  assert.ok(v.nu >= før && v.nu <= Date.now());
  assert.equal(v.verden.døgn, "dag");
  assert.equal(testRum("uendelig").døgn(), "cyklus");
  rum.meta.døgn = "nonsens"; assert.equal(rum.døgn(), "dag");    // et ukendt valg på disken giver standarden
  rum.meta.døgn = "aften"; assert.equal(rum.døgn(), "aften");
  assert.deepEqual([...DØGN], ["dag", "aften", "nat", "cyklus"]);
});

Deno.test("Døgn: et skift sendes til alle 0.2.0-spillere, også afsenderen, og huskes til nye spillere", () => {
  const rum = testRum(), a = spiller("a"), b = spiller("b"), gammel = spiller("gammel", "0.1.0"), gemt = [];
  rum.vedDøgn = t => gemt.push(t);
  for (const s of [a, b, gammel]) rum.ind(s);
  rum.besked(a, { t: "døgn", tilstand: "nat" }, 1000);
  for (const s of [a, b]) {
    const [d] = døgnBeskeder(s);
    assert.equal(d.tilstand, "nat"); assert.equal(d.fra, "a"); assert.ok(Number.isFinite(d.nu));
  }
  assert.equal(døgnBeskeder(gammel).length, 0);                    // gamle tablets får ingen døgn-beskeder
  assert.equal(rum.meta.døgn, "nat"); assert.deepEqual(gemt, ["nat"]);
  const c = spiller("c"); rum.ind(c);
  assert.equal(c.beskeder.find(m => m.t === "velkommen").verden.døgn, "nat");
});

Deno.test("Døgn: ugyldige valg, gamle klienter og for mange tryk ignoreres", () => {
  const rum = testRum(), a = spiller("a"), gammel = spiller("gammel", "0.1.0"), ude = spiller("ude");
  rum.ind(a); rum.ind(gammel);
  for (const tilstand of ["middag", "", null, 3, undefined]) rum.besked(a, { t: "døgn", tilstand }, 1000);
  rum.besked(gammel, { t: "døgn", tilstand: "nat" }, 1000);
  rum.besked(ude, { t: "døgn", tilstand: "nat" }, 1000);            // ikke i verdenen
  assert.equal(døgnBeskeder(a).length, 0); assert.equal(rum.døgn(), "dag");
  rum.besked(a, { t: "døgn", tilstand: "aften" }, 2000);
  rum.besked(a, { t: "døgn", tilstand: "nat" }, 2100);
  rum.besked(a, { t: "døgn", tilstand: "cyklus" }, 2200);           // højst to skift i sekundet
  assert.deepEqual(døgnBeskeder(a).map(d => d.tilstand), ["aften", "nat"]);
  rum.besked(a, { t: "døgn", tilstand: "cyklus" }, 3100);
  assert.equal(rum.døgn(), "cyklus");
});

Deno.test("Puf: kun gør \"tænd\" sendes videre til ejeren", () => {
  const rum = testRum(), a = spiller("a"), b = spiller("b");
  rum.ind(a); rum.ind(b);
  sendTing(rum, a, { t: "ting", liste: [{ n: 1, s: "dyr", id: "tornado", x: 66, y: 20, z: 64, yaw: 0 }] }, 1000);
  assert.equal(sendPuf(rum, b, { t: "puf", til: "a", n: 1, gør: "tænd" }, 1000), true);
  assert.deepEqual(a.beskeder.at(-1), { t: "puf", fra: "b", n: 1, gør: "tænd" });
  for (const [i, gør] of ["slet", "TÆND", 1, { x: 1 }].entries()) {
    assert.equal(sendPuf(rum, b, { t: "puf", til: "a", n: 1, gør }, 3000 + i * 1000), true);
    assert.deepEqual(a.beskeder.at(-1), { t: "puf", fra: "b", n: 1 });
  }
});

// Vent på at en betingelse bliver sand (gemningen sker lidt efter beskeden)
async function ventPå(tjek, ms = 3000) {
  const slut = Date.now() + ms;
  while (Date.now() < slut) { if (await tjek()) return true; await new Promise(r => setTimeout(r, 20)); }
  return false;
}

Deno.test("Døgn over WebSocket: alle skifter, og verdenen husker døgnet efter genstart", async () => {
  const rod = await Deno.makeTempDir({ prefix: "broekraft-doegn-" }), lager = new Verdenslager(rod);
  const meta = metadata({ navn: "Døgnverden", type: "græsø", bredde: 128, maksSpillere: 4 });
  const data = new Uint8Array(128 * 128 * 64); data.fill(26, 0, 128 * 128);
  await lager.gem(meta, data);
  const app = new BroekraftServer({ lager }); await app.init(); await app.start(meta.id);
  const http = Deno.serve({ hostname: "127.0.0.1", port: 0, onListen() {} }, (req, info) => app.håndter(req, info));
  app.port = http.addr.port;
  const url = `ws://127.0.0.1:${http.addr.port}/ws`, klienter = [];
  try {
    const a = await forbind(url, { figur: "gris" }), b = await forbind(url, { figur: "ko" });
    klienter.push(a, b);
    await a.vælg(meta.id); await b.vælg(meta.id);
    assert.equal(a.info.verden.døgn, "dag"); assert.ok(Number.isFinite(a.info.nu));
    const hosB = new Promise(r => b.addEventListener("døgn", e => r(e.detail), { once: true }));
    a.døgn("nat");
    const d = await hosB;
    assert.equal(d.tilstand, "nat"); assert.equal(d.fra, a.info.dig);
    assert.ok(await ventPå(async () => (await lager.meta(meta.id)).døgn === "nat"), "meta.json skal huske døgnet");
    assert.equal(app.metadata.get(meta.id).døgn, "nat");
    a.luk(); b.luk(); await new Promise(r => setTimeout(r, 30));
    await app.stop(meta.id); await app.start(meta.id);                // genstart verdenen
    const c = await forbind(url, { figur: "and" }); klienter.push(c);
    await c.vælg(meta.id);
    assert.equal(c.info.verden.døgn, "nat");
  } finally {
    for (const k of klienter) k.luk();
    await new Promise(r => setTimeout(r, 30));
    await app.luk(); await http.shutdown(); await Deno.remove(rod, { recursive: true });
  }
});

// Kontrolpanelet: et lager i hukommelsen, så testen kun prøver main.js' handlinger
function hukommelseslager() {
  const disk = new Map();
  return {
    disk,
    gemMeta: async m => { disk.set(m.id, { ...disk.get(m.id), meta: { ...m } }); },
    gem: async (m, d) => { disk.set(m.id, { meta: { ...m }, data: d.slice() }); },
    indlæs: async id => ({ meta: { ...disk.get(id).meta }, data: disk.get(id).data.slice() }),
  };
}
const post = (app, sti, krop) => app.api(new Request(`http://127.0.0.1${sti}`, { method: "POST", body: JSON.stringify(krop) }), sti);

Deno.test("Kontrolpanel: en voksen vælger døgnet, tablets skifter uden figur, og status viser valget og udgaven", async () => {
  const lager = hukommelseslager(), ny = { status: "ny", udgave: "0.6.2", nyeste: "0.7.0", adresse: "https://github.com/FreddyBJ95/boernespil/releases/tag/server-v0.7.0" };
  const app = new BroekraftServer({ lager, opdateringstjek: { status: () => ny, stop() {} } });
  const meta = metadata({ navn: "Panelverden", type: "græsø", bredde: 128, maksSpillere: 4 });
  const data = new Uint8Array(128 * 128 * 64); data.fill(26, 0, 128 * 128);
  await lager.gem(meta, data); app.metadata = new Map([[meta.id, { ...meta }]]);
  await app.start(meta.id);
  const a = spiller("a"), gammel = spiller("gammel", "0.1.0"), rum = app.rum.get(meta.id);
  rum.ind(a); rum.ind(gammel);
  try {
    let status = await (await app.api(new Request("http://127.0.0.1/api/status"), "/api/status")).json();
    assert.equal(status.verdener[0].døgn, "dag"); assert.deepEqual(status.opdatering, ny);
    assert.equal((await post(app, "/api/doegn", { id: meta.id, tilstand: "nat" })).status, 200);
    assert.deepEqual(døgnBeskeder(a).map(d => [d.tilstand, d.fra]), [["nat", null]]);
    assert.equal(døgnBeskeder(gammel).length, 0);
    assert.equal(lager.disk.get(meta.id).meta.døgn, "nat"); assert.equal(rum.døgn(), "nat");
    status = await (await app.api(new Request("http://127.0.0.1/api/status"), "/api/status")).json();
    assert.equal(status.verdener[0].døgn, "nat");
    assert.equal((await post(app, "/api/doegn", { id: meta.id, tilstand: "middag" })).status, 400);
    assert.equal((await post(app, "/api/doegn", { id: "ukendt", tilstand: "dag" })).status, 404);
    await app.stop(meta.id);                                          // en stoppet verden kan også få et nyt døgn
    assert.equal((await post(app, "/api/doegn", { id: meta.id, tilstand: "aften" })).status, 200);
    await app.start(meta.id); assert.equal(app.rum.get(meta.id).døgn(), "aften");
    assert.deepEqual(app.opdatering(), ny);
    assert.deepEqual(new BroekraftServer({ lager }).opdatering().status, "ukendt");   // uden tjek: ukendt
  } finally { await app.luk(); }
});
