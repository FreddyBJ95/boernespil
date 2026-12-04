import { join } from "node:path";
import { spawn } from "node:child_process";
import { Buffer } from "node:buffer";

// Læs kun profiler og IPv4-adresser. Ingen navne, firewall-ændringer eller administratorprompt.
const KOMMANDO = `$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[System.Text.UTF8Encoding]::new(); @(
  Get-NetConnectionProfile | ForEach-Object {
    $ipListe = @(Get-NetIPAddress -InterfaceIndex $_.InterfaceIndex -AddressFamily IPv4 | Select-Object -ExpandProperty IPAddress)
    [pscustomobject]@{ profil=$_.NetworkCategory.ToString(); adresser=$ipListe }
  }
) | ConvertTo-Json -Compress -Depth 4`;

// PowerShell køres skjult: Windows-programmet har intet vindue, og uden windowsHide ville der blinke
// et sort vindue op hvert minut. Deno.Command kan ikke skjule vinduet, det kan node:child_process.
export const powershell = () => join(Deno.env.get("SystemRoot") || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
export function kørSkjult(program, args, { env, tid = 5000, maks = 65536 } = {}) {
  return new Promise((resolve, reject) => {
    const barn = spawn(program, args, { stdio: ["ignore", "pipe", "ignore"], windowsHide: true, env });
    const dele = []; let antal = 0;
    const timer = setTimeout(() => barn.kill(), tid);
    barn.stdout.on("data", del => { antal += del.length; if (antal > maks) barn.kill(); else dele.push(del); });
    barn.on("error", fejl => { clearTimeout(timer); reject(fejl); });
    barn.on("close", kode => {
      clearTimeout(timer);
      if (kode !== 0 || antal > maks) reject(new Error(`${program} mislykkedes`));
      else resolve(new TextDecoder().decode(Buffer.concat(dele)).replace(/^\uFEFF/, ""));
    });
  });
}

function læsWindows() {
  return kørSkjult(powershell(), ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", KOMMANDO])
    .catch(() => { throw new Error("Netværkstjek mislykkedes"); });
}

// Kun netkort med adresser, serveren faktisk lytter på, er relevante.
export function læsProfiler(tekst, adresser) {
  const rå = JSON.parse(tekst), liste = Array.isArray(rå) ? rå : [rå];
  return liste.flatMap(p => {
    if (!p || !Array.isArray(p.adresser)) throw new Error("Ugyldigt netværkssvar");
    const ips = p.adresser.filter(ip => adresser.includes(ip));
    return ips.length ? [{ adresser: ips, profil: ["Public", "Private", "DomainAuthenticated"].includes(p.profil) ? p.profil : "Unknown" }] : [];
  });
}

// Status gemmes et minut; samtidige browserpolls deler ét tjek, også ved fejl.
export class Netværkstjek {
  constructor({ platform = Deno.build.os, kør = læsWindows, nu = Date.now } = {}) {
    Object.assign(this, { platform, kør, nu }); this.udløb = 0;
  }
  async hent(adresser) {
    if (this.platform !== "windows") return { status: "ikke-windows", profiler: [] };
    if (this.arbejde) return await this.arbejde;
    if (this.svar && this.nu() < this.udløb) return this.svar;
    this.arbejde = (async () => {
      try {
        const profiler = læsProfiler(await this.kør(), adresser);
        this.svar = { status: profiler.length && profiler.every(p => p.profil !== "Unknown") ? "klar" : "ukendt", profiler };
      } catch { this.svar = { status: "ukendt", profiler: [] }; }
      this.udløb = this.nu() + 60000;
      return this.svar;
    })();
    try { return await this.arbejde; } finally { this.arbejde = null; }
  }
}
