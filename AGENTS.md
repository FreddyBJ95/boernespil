# Regler for AI-agenter i Børnespil

Små browserspil til børn på 3–6 år. Sitet udgives via GitHub Pages fra `main`, og børnenes tablets
henter automatisk alt der lander på `main`. **Push derfor aldrig direkte til `main`** — arbejd på en
gren (fx `codex/server`) og lad ejeren flette.

## Arbejdsdeling
- **Codex:** funktioner og server — Broekraft Server (`server/`), netværk (`spil/broekraft/net.js`),
  simulering af vand/lava/ild (`spil/broekraft/simulering.js`), byggeworkflows (`.github/workflows/`).
- **Claude:** design og 3D — alt der tegnes og vises: forsiden, spillenes HTML/CSS, 3D-verdenen,
  teksturer, dyr, lyde og integrationen af server/simulering i selve spillet.

Filer der tilhører Claude må ikke ændres, bortset fra de små, præcist beskrevne ændringer i
`OVERDRAGELSE-CODEX.md`: `index.html`, `style.css`, `effekter.js`, alle `spil/*/index.html`,
`spil/broekraft/spil.js`, `dyr.js`, `lyd.js` og tegne-/mesh-delen af `verden.js` og `blokke.js`.

## Kodestil
- Danske navne og kommentarer (`verden`, `blok`, `sæt`, `hent` …), ligesom resten af koden. Æ/ø/å er fine i navne.
- Rene ES-moduler, 2 mellemrum indrykning, ingen byggetrin og ingen frameworks i spillene.
- Hold funktioner små og skriv en kort kommentar over hver del, så en forælder kan følge med.
- Spillene skal virke på iPad (Safari) og være uden fejl i konsollen.
- Nye blokke tilføjes altid **nederst** i `BLOKKE` i `spil/broekraft/blokke.js`, så gemte verdener passer.

## Aktuel opgave
Se `OVERDRAGELSE-CLAUDE-BRUDPUNKT.md`: ejeren har bestilt et selvstændigt Codex-spil med egne Blender-modeller,
grafik, fysik og kædereaktioner på grenen `codex/brudpunkt`. Kun lyde genbruges fra den separate Nedrivning-opgave.
Opgave H med spillerum er færdig. Server 0.6.1 har det nye spil indbygget og døgnet på serveren. Server 0.6.2 har
døgnvælgeren i kontrolpanelet og fortæller selv om nye udgaver (`server/opdatering.js`). Døgn-overdragelsen er færdig.
Server 0.6.3: Windows-programmet har græsblok-ikon og intet cmd-vindue (`--no-terminal`; PowerShell køres skjult via
`kørSkjult` i `server/netvaerk.js`, aldrig med `Deno.Command`). Kontrolpanelet viser banerne og verdenerne som kort ovenfra
(`server/kort.js`) og kan lukke serveren og lægge en genvej på skrivebordet (`server/genvej.js`).
Server 0.6.6: Frostlandet (`frost`) er en ny verden uden kanter af sne og is (`spil/broekraft/frost.js`, `lavLand` med
`slags: "frost"`). Serveren afgør "uden kanter" med `udenKanterType`/`landSlags` fra `spil/broekraft/verdener.js`, så
nye uendelige verdener kun skal skrives ét sted. Fundne nordlyskrystaller står som blokke på soklerne i isslottet, så de
er de samme for alle; effekterne `nordlys` og `isstråle` fortæller de andre det med det samme.
Server 0.6.7: Isøerne i Frostlandet (`spil/broekraft/isoerne.js`, øerne bygges i `uendelig.js`): raketten fra raketrampen,
snebomber med laviner (`spil/broekraft/lavine.js` bruges af både tablet og server — serveren lægger sneen), tossetoiletter,
drillenisser og senge (`spil/broekraft/soevn.js`). Når alle sover, spoler serveren det fælles ur frem (`meta.døgnSkub`).
Server 0.6.8: rettelse — `Isøerne.tryk` skal have en `THREE.Raycaster` (`ray`, ikke `ray.ray`); ellers går hvert tryk i
Frostlandet galt. Afprøv tryk med touch-hændelser på lærredet, ikke kun ved at kalde funktionerne direkte.
Mods (grenen `claude/mods`, se `OVERDRAGELSE-CODEX-MODS.md`): Broekraft har en mod-portal (`spil/broekraft/mods.js`, fanerne Mods og Baner) og 30 mods
i `spil/broekraft/mods/`. Mods virker kun, når man spiller alene. **Bloklisten er fuld (256 slags, én byte pr. blok)** — nye
blokke kræver, at lagerformatet udvides først.
