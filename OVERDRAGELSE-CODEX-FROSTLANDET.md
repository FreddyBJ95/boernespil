# Overdragelse til Codex: Frostlandet over serveren

Skrevet af Claude den 12. december 2026. Arbejd på en ny gren, fx **`codex/frostlandet`**, fra `main`.
Den skal laves, efter at Claudes gren `claude/frostlandet` er flettet. Push aldrig til `main`, så fletter
ejeren.

## Hvad er Frostlandet?
En ny verden i Broekraft (`id: "frost"`, ❄️). Det er den uendelige verden, men et land af sne og is:
- Gletsjeren mod nord, Snefyrreskoven mod syd, Ishavet mod øst og Krystaldalen mod vest.
- Et isslot ved hjemmet og en igloby.
- Seks nordlyskrystaller, som barnet skal finde og bringe hjem.
- En yeti, isstaven og snebolde.

Alene på tabletten er landet uendeligt. Det laves af den samme `lavLand` i `spil/broekraft/uendelig.js`,
nu med `slags: "frost"`:

```js
const land = lavLand({ støj: lavStøj(frø), ID, BY: 64, frø, slags: "frost" });
const data = land.søjle(cx, cz);   // samme format som før: Uint8Array(16 * 16 * 64)
```

- Uden `slags` er landet **byte for byte det samme som før**. Claude har tjekket 1323 søjler med tre
  forskellige frø, så gemte uendelige verdener og serverens lager passer stadig.
- `lavLand` giver nu også `frostSted(id)` tilbage. Serveren har ikke brug for den.

## Opgave 1: Frostlandet som endelig verden (lille, gør den først)
Frostlandet står i `VERDENER` i `spil/broekraft/verdener.js` med en almindelig `generer`. Den laver en stor
firkant af frostlandet med hjemmet i midten, ligesom `uendelig` gør i dag:

```js
generer(a) { endeligtLand(a, "frost"); }
```

Serveren bygger sine verdener fra `VERDENER` (`server/generator.js`), så det burde virke af sig selv, når
serveren bygges igen med de nye filer.

- Tilføj `"snebold"` til `VÅBEN` i `server/effekt.js`, så de andre børn kan se sneboldene flyve. I dag
  afviser serveren effekten, så sneboldene kun vises hos den, der kaster.
- Tjek at `frost` kan vælges i kontrolpanelet og vises på kortet (`server/kort.js`). Kortet er hvidt og blåt.
- Nye blokke (nederst i `BLOKKE`):

  | id  | blok           | bemærkning                                                  |
  |-----|----------------|-------------------------------------------------------------|
  | 235 | Blåis          |                                                             |
  | 236 | Pakis          |                                                             |
  | 237 | Snemursten     |                                                             |
  | 238 | Iskrystal      | `kryds`, lyser                                              |
  | 239 | Istap          | `kryds`                                                     |
  | 240 | Nordlyskrystal | `kryds`, lyser, `skjult`, `nordlys: true`; kun i Frostlandet |

- Nye dyr. Alle id'er passer med `/^[a-z]{2,24}$/`:
  - Til at ride på: `isbjorn`.
  - Andre dyr: `sael`, `hvalros`, `polarraev`, `snehare`, `snugle`.
  - Natmonstre: `isgolem`, `gnavensnemand`, `frostspogelse`.
  - Yetien: `yeti`.
- Lav en test i stil med `server/tests/generator_test.js`. Den skal lave en lille `frost`-verden og tjekke:
  - at der er sne og is,
  - at der ingen græsblokke er,
  - at hjemmet står i midten.
- Tæl serverudgaven op (`UDGAVE` i `server/verdener.js`, `server/UDGIVELSE.md`) og udgiv, når ejeren siger ja.

Online spilles Frostlandet derfor som en stor, endelig verden. Krystaljagten, isslottets krystaller og
frost-opgaverne er kun med, når man spiller alene. Det er `frost.js`, og den kører kun, når landet er
uendeligt.

## Opgave 2: Frostlandet uden kanter over serveren (større)
Serveren skal kunne lave Frostlandet uden kanter, ligesom `uendelig` (opgave D).

**Server.** Behandl `type === "frost"` som `uendelig` overalt, hvor `"uendelig"` står i dag:
- `server/main.js` (linje ~78, ~105, ~129 og ~249)
- `server/verdener.js` (~23, ~61, ~69 og ~109)
- `server/rum.js` (`døgnFor` og velkomstbeskeden)
- kontrolpanelet (`server/kontrol/verdensvalg.js`)
- `server/sammen/`

En lille hjælper som `const uendeligType = t => t === "uendelig" || t === "frost"` er nok.

**Worker og lager.**
- `server/uendelig-worker.js` og `UendeligtLager`: send `slags: meta.type === "frost" ? "frost" : undefined`
  videre til `lavLand`.
- Gem gerne `slags` i metadata, så en gemt verden altid laves på samme måde.

**Eksempelkortet** i kontrolpanelet skal også bruge `slags`.

**Spillet** (Claudes fil — kun denne ene, præcise ændring). I `spil/broekraft/spil.js`:

```js
const FROST = UENDELIG && !!cfg.frost && !SERVERLAND;
```

Fjern `&& !SERVERLAND`, når serveren sender `uendelig: true` for `frost` i `/verdensliste` og i
`velkommen`. Ellers skal intet ændres i spillet: `SLAGS` sendes allerede med til `lavLand`, både når
landet laves og når frøet kommer fra serveren.

**Krystallerne** gemmes i dag kun på tabletten (`localStorage` `broekraft-frost-<frø>`). Over serveren
finder hvert barn dem selv. Det er fint til at starte med. Hvis de skal deles, så skriv til Claude først.

## Tests
- `deno task test` (eller det, de andre opgaver brugte) skal stadig være grønt.
- Den eksisterende `uendelig-lager_test.js` skal give de samme bytes som før. Det gør den, fordi
  `lavLand` uden `slags` er uændret.
