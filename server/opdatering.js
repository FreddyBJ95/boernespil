// ===== Findes der en ny udgave af Broekraft Server? =====
// Serveren slår op i den offentlige liste over udgivelser på GitHub, når den starter, og derefter hver 6. time.
// Der sendes intet om familien: det er et almindeligt opslag uden navne, verdener eller adresser.
// Uden internet står der bare "ukendt", og serveren virker som før. Slås fra med --ingen-opdateringstjek.
import { UDGAVE } from "./verdener.js";

export const UDGIVELSER = "https://api.github.com/repos/FreddyBJ95/boernespil/releases?per_page=30";
const TAG = /^server-v(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/;

// Er udgave a nyere end b? Tal for tal, så 0.6.10 er nyere end 0.6.9
export function nyere(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

// Den nyeste færdige serverudgivelse i GitHubs svar. Linket bygges selv ud fra tagget, så panelet kun linker til GitHub.
export function nyesteUdgivelse(liste) {
  let bedst = null;
  for (const u of Array.isArray(liste) ? liste : []) {
    const m = TAG.exec(typeof u?.tag_name === "string" ? u.tag_name : "");
    if (!m || u.draft || u.prerelease) continue;
    const udgave = `${Number(m[1])}.${Number(m[2])}.${Number(m[3])}`;
    if (!bedst || nyere(udgave, bedst.udgave)) {
      bedst = { udgave, adresse: `https://github.com/FreddyBJ95/boernespil/releases/tag/${m[0]}` };
    }
  }
  return bedst;
}

export class Opdateringstjek {
  // hent: fetch (kan skiftes ud i test) · interval: tid mellem tjek · igenVedFejl: prøv hurtigere igen uden net
  constructor({ udgave = UDGAVE, hent = (...a) => fetch(...a), interval = 6 * 3600e3, igenVedFejl = 15 * 60e3, ventMax = 10000 } = {}) {
    Object.assign(this, { udgave, hent, interval, igenVedFejl, ventMax });
    this.svar = { status: "ukendt", udgave };
    this.stoppet = false;
  }

  // Det seneste svar: status er "ny", "nyeste" eller "ukendt" — det venter aldrig på nettet
  status() { return this.svar; }

  // Første tjek nu, derefter af sig selv
  start() { if (!this.stoppet && !this.timer && !this.arbejde) this.arbejde = this.tjek(); return this.arbejde; }

  async tjek() {
    let næste = this.interval;
    const styring = this.styring = new AbortController();
    const vagt = setTimeout(() => styring.abort(), this.ventMax);
    try {
      const svar = await this.hent(UDGIVELSER, {
        headers: { accept: "application/vnd.github+json", "user-agent": `BroekraftServer/${this.udgave}` },
        signal: styring.signal,
      });
      if (!svar.ok) throw new Error(`GitHub svarede ${svar.status}`);
      const tekst = await svar.text();
      if (tekst.length > 2_000_000) throw new Error("Svaret er for stort");
      const nyeste = nyesteUdgivelse(JSON.parse(tekst)), tjekket = new Date().toISOString(), før = this.svar.status;
      this.svar = nyeste && nyere(nyeste.udgave, this.udgave)
        ? { status: "ny", udgave: this.udgave, nyeste: nyeste.udgave, adresse: nyeste.adresse, tjekket }
        : { status: "nyeste", udgave: this.udgave, tjekket };
      if (this.svar.status === "ny" && før !== "ny") this.vedNy?.(this.svar);
    } catch {
      næste = this.igenVedFejl;                                  // intet net: behold det, vi vidste i forvejen
    } finally {
      clearTimeout(vagt);
      this.styring = null; this.arbejde = null;
    }
    clearTimeout(this.timer);                                     // aldrig to ure på én gang
    if (!this.stoppet) this.timer = setTimeout(() => { this.timer = null; this.arbejde = this.tjek(); }, næste);
  }

  stop() {
    this.stoppet = true;
    clearTimeout(this.timer); this.timer = null;
    this.styring?.abort();
  }
}
