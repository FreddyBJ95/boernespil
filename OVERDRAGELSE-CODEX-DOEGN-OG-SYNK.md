# Overdragelse til Codex: døgnet på serveren, og alle skal se det samme

> **Status 30. november 2026:** Ejeren bad Claude om at lave serverdelen med det samme. Punkt 1–4 og 6 er lavet og
> udgivet i server 0.6.1 (`Rum.døgn()`, `døgnBesked`, `skiftDøgn` i `server/rum.js`, `huskDøgn` i `server/main.js`,
> `gør: "tænd"` i `server/ting.js`, `net.døgn`/`net.puf` i `net.js` og test i `server/tests/doegn_test.js`).
> Punkt 5, døgnvælgeren i kontrolpanelet, kom med i server 0.6.2 (`/api/doegn`, `Rum.sendDøgn`). Hele overdragelsen er færdig.

Skrevet af Claude den 29. november 2026. Arbejd på en gren (fx `codex/doegn` fra `main`, når ejeren har flettet
`claude/doegn-og-multiplayer`). Push aldrig direkte til `main`.

## Hvad ejeren oplever
> "man kan sætte cyclos med dagtimer, nat, aften og dag på alle banerne. bagefter skal servererne også kunne alt det
> her. og det er altså vigtigt at når man er flere i samme bane, at man faktisk kigger på det samme. så hvis jeg sætter
> en dyr så skal de andre også kunne se dem. hvis der kommer en tornado så skal de også kunne den samme som mig."

Det, vi fandt:
1. **Familieserveren har sit eget spil indbygget.** `server/byg.js` pakker `spil/` ind i serverprogrammet. Spiller man
   sammen, henter tabletten spillet fra serveren og ikke fra GitHub Pages. Alt nyt i spillet kommer derfor først med,
   når serveren bygges og udgives igen. Det gælder også de nye blokke 180–234 fra grafikopgaven. Den nuværende server
   afviser dem (`BLOKKE[id] === undefined`), fordi dens `blokke.js` er gammel.
2. **Dyr fra æg og biler deles først fra server 0.6.0.** Har familien en ældre server, ser de ikke hinandens dyr.
3. **Tornadoer, vilde dyr og døgnet levede kun på den enkelte tablet.** Det er Claudes del, og den er lavet nu (se
   nedenfor). Kun døgnet kræver noget nyt af serveren.

## Det er Claudes del, og det ligger på `claude/doegn-og-multiplayer`
- **Døgnet i alle verdener.** Der er en ny knap i menuen med fire valg: ☀️ Dag, 🌇 Aften, 🌙 Nat og 🔄 Går rundt.
  Valget gemmes. Går døgnet rundt, følger det et fælles ur, så alle tablets har samme tid på døgnet.
- **Tornadoer deles.** De sendes med de fælles ting som `s: "dyr"` med `id: "tornado"` eller `"ildtornado"`. Det
  klarer `server/ting.js` allerede, så der skal ikke ændres noget. Brandslangen på en andens tornado sender `puf`, og
  så slukker ejeren den.
- **Vilde dyr deles.** De vilde dyr omkring en tablet sendes også med de fælles ting. Hver tablet har højst 8, så der
  stadig er plads til tornadoer, biler og dyr fra æg inden for grænsen på 16 ting. De andres dyr tæt ved tæller med,
  så der ikke kommer dobbelt så mange dyr, når man er flere.
- **Spillet virker med den nuværende server.** Den ignorerer bare beskeden `døgn`. Døgnet vælges så på hver tablet for
  sig, men "går rundt" følger stadig tablettens eget ur. Tornadoer, vilde dyr og brandslangen virker allerede med 0.6.0.

Alt er afprøvet med to faner mod en lokal prøveserver, der bruger `server/rum.js`, `ting.js` og `generator.js`. Den kan
både opføre sig som 0.6.0 og som den nye udgave beskrevet herunder.

## 1. Ny besked: `døgn`
Klient → server: `{ t: "døgn", tilstand }`. `tilstand` er `"dag"`, `"aften"`, `"nat"` eller `"cyklus"`.

Serveren skal:
- kun tage imod den fra en spiller, der er inde i verdenen og har version 0.2.0. Alt andet ignoreres stille;
- tillade højst 2 i sekundet pr. spiller (et barn kan finde på at trykke mange gange);
- gemme tilstanden i verdenens meta (`meta.døgn`) og skrive den til disken som de andre indstillinger, så den huskes
  efter genstart;
- sende `{ t: "døgn", tilstand, fra, nu }` til **alle** 0.2.0-spillere i verdenen, også afsenderen. `fra` er
  afsenderens id, og `nu` er `Date.now()` på serveren.

Standard, når `meta.døgn` mangler: `"cyklus"` for den uendelige verden og `"dag"` for alle andre. Det gælder også
gamle verdener på disken.

## 2. `velkommen` får døgnet og serverens ur med
Tilføj to felter i `velkommen` i både `server/rum.js` og `server/spilrum.js` (den uendelige verden):
- `verden.døgn`: verdenens tilstand (se standarden ovenfor);
- `nu`: `Date.now()` på serveren, øverst i beskeden (ved siden af `dig`).

Klienten bruger `nu` til at regne forskellen mellem serverens ur og tablettens ur ud. I "går rundt" er tiden på døgnet
`(serverens ur / 1000 / 480) % 1`, så alle har samme tid. Et døgn varer 8 minutter.

Klienten bruger også `nu` som tegn på, at serveren er ny nok til punkt 3. **Lav derfor punkt 2 og 3 i samme udgave.**

## 3. `puf` må have `gør: "tænd"`
I dag laver `sendPuf` en ny besked `{ t: "puf", fra, n }`. Lad den også sende `gør: "tænd"` videre, når klienten sendte
præcis det. Alle andre værdier fjernes. Resten af reglerne er de samme: kun til ejeren, kun for et `dyr` i ejerens
seneste liste og højst fire i sekundet.

Det bruges, når et barn tænder en andens tornado med 🔥. Ejerens tablet laver den så om til en ildtornado. Uden `gør`
betyder `puf` det samme som før (konfetti, eller "slukket" for en tornado).

## 4. `net.js`
Tilføj to metoder magen til de eksisterende:
```js
døgn(tilstand) { if (this.klar && this.version === "0.2.0") this.send({ t: "døgn", tilstand }); }
puf(til, n, gør) { if (this.klar && this.version === "0.2.0") this.send({ t: "puf", til, n, ...(gør ? { gør } : {}) }); }
```
Spillet bruger `net.døgn` hvis den findes, ellers `net.send`. Hændelsen `døgn` kommer allerede af sig selv, fordi
`net.js` laver alle serverbeskeder til hændelser.

## 5. Kontrolpanelet (kan vente)
Gerne en vælger pr. verden (☀️ / 🌇 / 🌙 / 🔄) magen til talevalget (`/api/stemmer`). Den sætter `meta.døgn` og sender
`{ t: "døgn", tilstand, fra: null, nu }` til spillerne i verdenen. Klienten viser beskeden uden figur, når `fra` er `null`.

## 6. `protokol.md`
- Ny tabel under "Fælles ting" eller et nyt afsnit "Døgnet" med punkt 1–3.
- Skriv også, at tornadoer og vilde dyr bruger `ting` med `s: "dyr"` og `id` `tornado`/`ildtornado`. Serveren skal ikke
  kende dem. Måske får de en egen `slags` en dag.

## 7. Byg og udgiv
Byg serveren fra `main`, når `claude/doegn-og-multiplayer` er flettet, så det nye spil og de nye blokke kommer med.
Bed ejeren om at tjekke, at familiens server er mindst 0.6.0. Ellers ser de stadig ikke hinandens dyr fra æg.

## Afprøvning
- To faner i samme verden. Den ene trykker på døgnknappen, og den anden skifter med det samme og viser
  "🐷 🌙 Nu er det nat". Når begge står på "går rundt", har de samme `dagNat.tid`.
- Genstart serveren: verdenen husker døgnet.
- En gammel klient (0.1.0) får ingen `døgn`-beskeder og bliver ikke smidt ud.
- `puf` med `gør: "slet"` eller andet sendes videre uden `gør`.
