# Overdragelse til Codex: Broekrafts mods

Claude har på grenen `claude/mods` lavet en mod-portal til Broekraft (🧩 Mods på startskærmen og i menuen) og 15 mods.
Barnet "henter" et mod i portalen og slår det til eller fra; valget ligger i `localStorage` under `broekraft-mods`.

## Sådan er det bygget
- `spil/broekraft/mods.js`: listen `MODS`, portalen, og kernen der kalder modsenes kroge (`opdater`, `tryk`, `sat`, `knust` …).
- `spil/broekraft/mods/*.js`: ét mod pr. fil. `vaesner.js` er det fælles monster- og kæledyrssystem.
- `spil.js` kalder kernen få steder (søg efter 🧩). Uden mods slået til sker der ingenting.

## Det, serveren skal vide
1. **Mods virker kun, når man spiller alene.** Online bruger `spil.js` `ingenMods()`, og knapperne har klassen `kun-alene`.
   Skal mods virke sammen med andre, skal serveren kende monstrene, livet og de nye verdener — det er ikke lavet.
2. **Ti nye blokke nederst i `BLOKKE`** (nummer 246–255): Kontakt, Kontakt (tændt), Strømkabel, Strømlampe,
   Strømlampe (tændt), Faldlem, Faldlem (åben), Heksegryde, Startflag og Målflag. De har `kat: "mods"` og `mod: "<id>"`
   og vises kun i inventaret, når deres mod er slået til — altså aldrig online.
3. **Bloklisten er nu fuld: 256 slags.** Verdenen gemmer én byte pr. blok (`Uint8Array` i `verden.js`, `net.js`,
   `server/rum.js`, `server/uendelig-lager.js`). Skal der flere blokke til senere, skal formatet udvides til to bytes
   alle de steder — det er en opgave for Codex, og gemte verdener skal kunne læses bagefter.
4. **Tre nye verdener** (`slot`, `skov`, `huler`) findes kun, når deres mod er slået til; de lægges i `VERDENER` af
   `mods.js` og kendes ikke af serveren.
5. `sw.js` har de nye filer i offline-listen (`boernespil-v109`).
