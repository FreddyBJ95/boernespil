import { strict as assert } from "node:assert";
import { nyere, nyesteUdgivelse, Opdateringstjek, UDGIVELSER } from "../opdatering.js";

// Et falsk GitHub-svar med en liste over udgivelser
const svar = (liste, status = 200) => async () => new Response(JSON.stringify(liste), { status });
const udgivelse = (tag, ekstra = {}) => ({ tag_name: tag, draft: false, prerelease: false, html_url: "https://ondt.example/", ...ekstra });

Deno.test("Opdatering: udgaver sammenlignes tal for tal", () => {
  assert.equal(nyere("0.6.10", "0.6.9"), true);
  assert.equal(nyere("1.0.0", "0.9.9"), true);
  assert.equal(nyere("0.6.2", "0.6.2"), false);
  assert.equal(nyere("0.6.1", "0.6.2"), false);
});

Deno.test("Opdatering: kun færdige server-v-udgivelser tæller, og linket peger altid på GitHub", () => {
  const nyeste = nyesteUdgivelse([
    udgivelse("server-v0.6.1"), udgivelse("server-v0.6.10"), udgivelse("server-v0.6.9"),
    udgivelse("server-v9.9.9", { draft: true }), udgivelse("server-v8.0.0", { prerelease: true }),
    udgivelse("spil-v5.0.0"), udgivelse("server-v1.0"), udgivelse("server-v1.0.0-beta"), { tag_name: 7 }, null,
  ]);
  assert.deepEqual(nyeste, { udgave: "0.6.10", adresse: "https://github.com/FreddyBJ95/boernespil/releases/tag/server-v0.6.10" });
  assert.equal(nyesteUdgivelse({ besked: "Not Found" }), null);
  assert.equal(nyesteUdgivelse([]), null);
});

Deno.test("Opdatering: en nyere udgave giver status ny én gang, og samme udgave giver nyeste", async () => {
  const kald = [], fundet = [];
  const tjek = new Opdateringstjek({ udgave: "0.6.2", hent: async (url, valg) => { kald.push([url, valg.headers["user-agent"]]); return await svar([udgivelse("server-v0.7.0"), udgivelse("server-v0.6.2")])(); } });
  tjek.vedNy = s => fundet.push(s.nyeste);
  try {
    assert.deepEqual(tjek.status(), { status: "ukendt", udgave: "0.6.2" });   // før første svar
    await tjek.tjek(); await tjek.tjek();
    const s = tjek.status();
    assert.equal(s.status, "ny"); assert.equal(s.nyeste, "0.7.0"); assert.equal(s.udgave, "0.6.2");
    assert.equal(s.adresse, "https://github.com/FreddyBJ95/boernespil/releases/tag/server-v0.7.0");
    assert.deepEqual(fundet, ["0.7.0"]);                                     // vinduet får beskeden én gang
    assert.deepEqual(kald[0], [UDGIVELSER, "BroekraftServer/0.6.2"]);
  } finally { tjek.stop(); }
  const samme = new Opdateringstjek({ udgave: "0.7.0", hent: svar([udgivelse("server-v0.7.0")]) });
  try { await samme.tjek(); assert.equal(samme.status().status, "nyeste"); } finally { samme.stop(); }
});

Deno.test("Opdatering: uden net eller med fejl fra GitHub beholdes det seneste svar", async () => {
  let fejl = true;
  const tjek = new Opdateringstjek({ udgave: "0.6.2", hent: async () => { if (fejl) throw new TypeError("intet net"); return await svar([udgivelse("server-v0.6.3")])(); } });
  try {
    await tjek.tjek(); assert.equal(tjek.status().status, "ukendt");
    fejl = false; await tjek.tjek(); assert.equal(tjek.status().status, "ny");
    fejl = true; await tjek.tjek(); assert.equal(tjek.status().status, "ny");
  } finally { tjek.stop(); }
  const afvist = new Opdateringstjek({ udgave: "0.6.2", hent: svar({ besked: "rate limit" }, 403) });
  try { await afvist.tjek(); assert.equal(afvist.status().status, "ukendt"); } finally { afvist.stop(); }
  const ødelagt = new Opdateringstjek({ udgave: "0.6.2", hent: async () => new Response("ikke json") });
  try { await ødelagt.tjek(); assert.equal(ødelagt.status().status, "ukendt"); } finally { ødelagt.stop(); }
});

Deno.test("Opdatering: et svar, der hænger, afbrydes, og stop rydder op", async () => {
  const tjek = new Opdateringstjek({ udgave: "0.6.2", ventMax: 30, hent: (_url, { signal }) => new Promise((_ok, nej) => signal.addEventListener("abort", () => nej(new Error("afbrudt")))) });
  try { await tjek.tjek(); assert.equal(tjek.status().status, "ukendt"); assert.ok(tjek.timer); }
  finally { tjek.stop(); }
  assert.equal(tjek.timer, null);
});
