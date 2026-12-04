import { strict as assert } from "node:assert";
import { inflateSync } from "node:zlib";
import { ID } from "../../spil/broekraft/blokke.js";
import { kortPixels, tegnKort, Eksempelkort, EKSEMPEL, KORTSIDE } from "../kort.js";
import { lavPng } from "../png.js";
import { lavIco } from "../windows/lav-ikon.js";
import { kanLaveGenvej, kodet, lavGenvej } from "../genvej.js";
import { fejlside } from "../main.js";

// Læs pixels tilbage fra en af vores egne PNG-filer (RGBA, filter 0 på hver linje)
function læsPng(png) {
  const v = new DataView(png.buffer, png.byteOffset), bredde = v.getUint32(16), højde = v.getUint32(20);
  let i = 8; const idat = [];
  while (i < png.length) {
    const n = v.getUint32(i), navn = new TextDecoder().decode(png.subarray(i + 4, i + 8));
    if (navn === "IDAT") idat.push(png.subarray(i + 8, i + 8 + n));
    i += 12 + n;
  }
  const rå = inflateSync(new Uint8Array(idat.flatMap(d => [...d]))), px = new Uint8Array(bredde * højde * 4);
  for (let y = 0; y < højde; y++) px.set(rå.subarray(y * (bredde * 4 + 1) + 1, (y + 1) * (bredde * 4 + 1)), y * bredde * 4);
  return { bredde, højde, px };
}

// En lille prøveverden: græs i højde 10, et stentårn, en blomst og et hul ned under havet
function prøveverden(bredde = 16, dybde = 16, højde = 32) {
  const data = new Uint8Array(bredde * dybde * højde), lag = bredde * dybde;
  const sæt = (x, y, z, id) => { data[x + z * bredde + y * lag] = id; };
  for (let x = 0; x < bredde; x++) for (let z = 0; z < dybde; z++) for (let y = 0; y <= 10; y++) sæt(x, y, z, y === 10 ? ID["Græs"] : ID.Jord);
  for (let y = 11; y <= 20; y++) sæt(8, y, 8, ID.Sten);
  sæt(3, 11, 3, ID["Rød blomst"]);
  for (let y = 3; y <= 10; y++) sæt(12, y, 12, 0);              // hul: bunden (y = 2) ligger under havets flade
  return { data, meta: { bredde, dybde, højde, type: "græsø" } };
}
const farve = (k, x, z) => [...k.rgba.subarray((x + z * k.bredde) * 4, (x + z * k.bredde) * 4 + 3)];

Deno.test("Kort: øverste blok ovenfra, tynde planter ses ikke, og havet farver dybe huller blå", () => {
  const { data, meta } = prøveverden(), k = kortPixels(data, meta);
  assert.equal(k.bredde, 16); assert.equal(k.højde, 16); assert.equal(k.rgba.length, 16 * 16 * 4);
  const græs = farve(k, 5, 5), sten = farve(k, 8, 8), blomst = farve(k, 3, 3), hul = farve(k, 12, 12);
  assert.ok(græs[1] > græs[0] && græs[1] > græs[2], "græs er grønt");
  assert.ok(Math.abs(sten[0] - sten[2]) < 30, "sten er gråt");
  assert.deepEqual(blomst, græs, "blomsten ses ikke ovenfra");
  assert.ok(hul[2] > hul[1] && hul[2] > hul[0], "hullet under havet er blåt");
  for (let i = 3; i < k.rgba.length; i += 4) assert.equal(k.rgba[i], 255);
});

Deno.test("Kort: store verdener bliver højst 256 pixels, og PNG'en kan læses tilbage", () => {
  const stor = new Uint8Array(512 * 512 * 4); stor.fill(ID["Græs"], 0, 512 * 512);
  const k = kortPixels(stor, { bredde: 512, dybde: 512, højde: 4, type: "græsø" });
  assert.equal(k.bredde, KORTSIDE); assert.equal(k.højde, KORTSIDE);
  const { data, meta } = prøveverden(), png = tegnKort(data, meta), læst = læsPng(png);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(læst.bredde, 16); assert.deepEqual([...læst.px], [...kortPixels(data, meta).rgba]);
  const lille = læsPng(lavPng(2, 1, new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])));
  assert.deepEqual([...lille.px], [1, 2, 3, 4, 5, 6, 7, 8]);
});

Deno.test("Eksempelkort: én ad gangen, huskes, prøves igen efter fejl, og skjulte baner afvises", async () => {
  const kald = []; let fejl = true;
  const eks = new Eksempelkort({ lav: type => { kald.push(type); if (type === "zombie" && fejl) { fejl = false; throw new Error("ups"); } return new Uint8Array([kald.length]); } });
  const [a, b] = await Promise.all([eks.hent("græsø"), eks.hent("græsø")]);
  assert.equal(a, b); assert.deepEqual(kald, ["græsø"]);
  await assert.rejects(eks.hent("zombie"), /ups/);
  assert.ok((await eks.hent("zombie")) instanceof Uint8Array);
  assert.deepEqual(kald, ["græsø", "zombie", "zombie"]);
  await assert.rejects(eks.hent("guldslot"), /Ukendt verdenstype/);
  await assert.rejects(eks.hent("findes-ikke"), /Ukendt verdenstype/);
  // Det rigtige eksempel bruger generatoren og giver et kort på 128 × 128
  const ægte = læsPng(await new Eksempelkort().hent("pirat"));
  assert.equal(ægte.bredde, EKSEMPEL.bredde); assert.equal(ægte.højde, EKSEMPEL.dybde);
});

Deno.test("Windows: programikonet har seks størrelser, og 256 er en PNG", () => {
  const ico = lavIco(), v = new DataView(ico.buffer);
  assert.equal(v.getUint16(2, true), 1); assert.equal(v.getUint16(4, true), 6);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => ico[6 + 16 * i]), [16, 24, 32, 48, 64, 0]);
  const plads = v.getUint32(6 + 16 * 5 + 12, true);
  assert.deepEqual([...ico.subarray(plads + 1, plads + 4)], [80, 78, 71]);
  // Den gemte fil er lavet med windows/lav-ikon.js: de små billeder er ens, og PNG'en har de samme pixels
  // (selve PNG-pakningen kan afhænge af zlib-udgaven)
  const gemt = Deno.readFileSync(new URL("../windows/broekraft.ico", import.meta.url));
  assert.deepEqual(gemt.subarray(6, 6 + 16 * 5), ico.subarray(6, 6 + 16 * 5));
  assert.deepEqual(gemt.subarray(6 + 16 * 6, plads), ico.subarray(6 + 16 * 6, plads));
  assert.deepEqual(læsPng(gemt.subarray(new DataView(gemt.buffer).getUint32(6 + 16 * 5 + 12, true))).px, læsPng(ico.subarray(plads)).px);
});

Deno.test("Windows: genvej kun fra BroekraftServer.exe, og stien sendes som miljøvariabel", async () => {
  assert.equal(kanLaveGenvej("windows", "C:\\Programmer\\BroekraftServer.exe"), true);
  assert.equal(kanLaveGenvej("windows", "C:\\deno\\deno.exe"), false);
  assert.equal(kanLaveGenvej("darwin", "/Programmer/BroekraftServer"), false);
  await assert.rejects(lavGenvej({ os: "linux", program: "/x/BroekraftServer", kør: () => {} }), /Windows/);
  let kald;
  await lavGenvej({ os: "windows", program: "C:\\Spil\\BroekraftServer.exe", kør: async (...a) => { kald = a; } });
  const [, args, { env }] = kald, kode = args[args.indexOf("-EncodedCommand") + 1];
  const script = new TextDecoder("utf-16le").decode(Uint8Array.from(atob(kode), t => t.charCodeAt(0)));
  assert.match(script, /CreateShortcut/); assert.ok(!script.includes("C:\\Spil"));
  assert.equal(env.BROEKRAFT_PROGRAM, "C:\\Spil\\BroekraftServer.exe");
  assert.equal(new TextDecoder("utf-16le").decode(Uint8Array.from(atob(kodet("a'$b")), t => t.charCodeAt(0))), "a'$b");
  await assert.rejects(lavGenvej({ os: "windows", program: "C:\\BroekraftServer.exe", kør: async () => { throw new Error("nej"); } }), /Genvejen kunne ikke laves/);
});

Deno.test("Opstart: fejlsiden viser fejlen som tekst, ikke som HTML", () => {
  const side = fejlside(new Error("<script>alert(1)</script> & port 8443"));
  assert.ok(side.includes("&lt;script&gt;alert(1)&lt;/script&gt; &amp; port 8443"));
  assert.ok(!side.includes("<script>"));
});
