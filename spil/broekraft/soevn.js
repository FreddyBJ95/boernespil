// ===== Sengene: tryk på en seng om aftenen eller om natten, så sover man til det bliver morgen =====
// Alene: skærmen bliver mørk, der kommer Zzz og en lille vuggevise — og så står solen op.
// Sammen: man ligger og venter, til alle i verdenen sover. Så spoler serveren det fælles ur frem til morgen
// for alle på én gang (server/rum.js: sov og døgn med morgen). Man kan altid trykke "Stå op" og lege videre.

import { DØGNTILSTANDE } from "./dagnat.js";

export const SENGETID = 0.62, MORGEN = 0.95;     // samme tider som serveren: fra solnedgang til solopgang

const STIL = `
#søvn { position: fixed; inset: 0; z-index: 61; display: grid; place-items: center; opacity: 0; pointer-events: none;
  visibility: hidden; transition: opacity .9s, visibility .9s; color: #fff;
  background: radial-gradient(circle at 50% 40%, #2a3a7a 0%, #141a3e 55%, #070a1e 100%); }
#søvn.vis { opacity: 1; pointer-events: auto; visibility: visible; }
#søvn .måne { font-size: 120px; animation: søvnVug 3s ease-in-out infinite; filter: drop-shadow(0 0 30px #fff6b088); }
#søvn .zzz { position: absolute; top: 26%; left: 58%; font: 900 44px system-ui, sans-serif; color: #bcd6ff; }
#søvn .zzz span { position: absolute; opacity: 0; animation: søvnZ 3s ease-in infinite; }
#søvn .zzz span:nth-child(2) { animation-delay: 1s; font-size: 34px; }
#søvn .zzz span:nth-child(3) { animation-delay: 2s; font-size: 26px; }
#søvn .tekst { position: absolute; bottom: 26%; font: 800 28px system-ui, sans-serif; text-align: center; padding: 0 20px; }
#søvn button { position: absolute; bottom: 10%; font: 800 26px system-ui, sans-serif; padding: 14px 30px; border-radius: 40px;
  border: 4px solid #ffd23f; background: #fff6d0; color: #5a3a00; cursor: pointer; }
@keyframes søvnVug { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg) translateY(-8px); } }
@keyframes søvnZ { 0% { transform: translate(0, 0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(60px, -90px); opacity: 0; } }
`;

export class Søvn {
  // s: { dagNat, online, net() → forbindelsen, lyd, besked, sig, sætDøgn(tilstand), eventyr() → Eventyr,
  //      antal() → hvor mange spillere i verdenen (sammen), stopFlyv() }
  constructor(s) {
    this.s = s;
    this.sover = false; this.sovende = new Set(); this.t = 0;
    const st = document.createElement("style"); st.textContent = STIL; document.head.appendChild(st);
    this.lag = document.createElement("div"); this.lag.id = "søvn";
    this.lag.innerHTML = `<div class="måne">🌙</div><div class="zzz"><span>Z</span><span>Z</span><span>Z</span></div>
      <div class="tekst"></div><button>☀️ Stå op</button>`;
    this.lag.querySelector("button").addEventListener("click", () => this.ståOp());
    document.body.appendChild(this.lag);
  }

  // Må man sove nu? Om aftenen og om natten (eller når døgnet står fast på aften eller nat)
  kanSove() {
    const d = this.s.dagNat;
    if (!d) return false;
    if (d.tilstand === "aften" || d.tilstand === "nat") return true;
    if (d.tilstand !== "cyklus") return false;
    return d.tid >= SENGETID && d.tid < MORGEN;
  }

  // Tryk på en seng
  tryk() {
    if (this.sover) return;
    if (!this.kanSove()) {
      this.s.besked("☀️ Det er dag! Du kan sove i sengen, når det bliver aften.", 3000);
      this.s.sig?.("Det er dag! Du kan sove i sengen, når det bliver aften.");
      return;
    }
    this.s.stopFlyv?.();
    this.sover = true; this.t = 0;
    this.lag.classList.add("vis");
    this.s.lyd.godnat?.();
    if (this.s.online) { this.s.net()?.sov?.(true); this.sovende.add("mig"); this.visTekst(); }
    else { this.lag.querySelector(".tekst").textContent = "Godnat … sov godt 💤"; }
  }

  // Hvad står der på skærmen, mens man sover sammen med de andre?
  visTekst() {
    const alle = Math.max(1, this.s.antal?.() || 1), sover = Math.min(alle, this.sovende.size);
    this.lag.querySelector(".tekst").textContent = alle <= 1 ? "Godnat … sov godt 💤"
      : `😴 ${sover} af ${alle} sover … Når alle sover, bliver det morgen!`;
  }

  // Sammen: en anden spiller går i seng eller står op (server: sover)
  andenSover(id, ja, hvem) {
    if (ja) this.sovende.add(id); else this.sovende.delete(id);
    if (ja && !this.sover) this.s.besked(`😴 ${hvem} er gået i seng`, 2500);
    if (this.sover) this.visTekst();
  }
  ud(id) { this.sovende.delete(id); if (this.sover) this.visTekst(); }

  // Godmorgen! Solen står op (alene: med det samme · sammen: når serveren siger morgen)
  morgen() {
    this.sovende.clear();
    if (!this.sover) return;
    this.sover = false;
    setTimeout(() => this.lag.classList.remove("vis"), 400);
    this.s.lyd.godmorgen?.();
    this.s.besked("☀️ Godmorgen! Du har sovet hele natten.", 3500);
    this.s.eventyr?.()?.hændelse("sov");
  }

  // Stå op før tid (sammen: de andre får det at vide)
  ståOp() {
    if (!this.sover) return;
    this.sover = false; this.sovende.delete("mig");
    if (this.s.online) this.s.net()?.sov?.(false);
    this.lag.classList.remove("vis");
    this.s.lyd.klik?.();
  }

  // Alene: efter en lille lur bliver det morgen. Sammen: står solen op af sig selv, vågner man også
  opdater(dt) {
    if (!this.sover) return;
    this.t += dt;
    const d = this.s.dagNat;
    if (!this.s.online && this.t > 3.5) {
      if (d.tilstand === "cyklus") d.tid = MORGEN;          // spol natten over, mens skærmen er mørk
      else if (DØGNTILSTANDE.includes(d.tilstand)) this.s.sætDøgn("dag");
      this.morgen();
    } else if (this.s.online && this.t > 2 && !this.kanSove()) {
      this.s.net()?.sov?.(false);                          // det blev morgen af sig selv
      this.morgen();
    }
  }
}
