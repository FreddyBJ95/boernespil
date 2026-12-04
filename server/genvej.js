// ===== Genvej på skrivebordet og i Start-menuen (Windows) =====
// En voksen kan med én knap i kontrolpanelet lægge "Broekraft Server" med græsblok-ikonet på skrivebordet
// og i Start-menuen. Genvejen peger på det program, der kører lige nu. Der ændres intet andet.
import { kørSkjult, powershell } from "./netvaerk.js";

// Kun det færdige Windows-program kan få en genvej (ikke "deno task start" eller Mac/Linux)
// (programmets navn tages efter sidste \ eller /, så det virker ens, uanset hvor testen kører)
export const kanLaveGenvej = (os = Deno.build.os, program = Deno.execPath()) =>
  os === "windows" && /^BroekraftServer.*\.exe$/i.test(program.split(/[\\/]/).pop());

// Programmets sti kommer ind som miljøvariabel, så den aldrig bliver en del af selve PowerShell-koden
const KOMMANDO = `$ErrorActionPreference = 'Stop'
$skal = New-Object -ComObject WScript.Shell
foreach ($mappe in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
  $genvej = $skal.CreateShortcut((Join-Path $mappe 'Broekraft Server.lnk'))
  $genvej.TargetPath = $env:BROEKRAFT_PROGRAM
  $genvej.WorkingDirectory = Split-Path $env:BROEKRAFT_PROGRAM
  $genvej.IconLocation = $env:BROEKRAFT_PROGRAM + ',0'
  $genvej.Description = 'Broekraft Server til familien'
  $genvej.Save()
}`;

// PowerShell får koden som -EncodedCommand (UTF-16LE i base64), så tegn som ' og $ ikke skal citeres
export const kodet = tekst => btoa(String.fromCharCode(...new Uint8Array(Uint16Array.from(tekst, t => t.charCodeAt(0)).buffer)));

export async function lavGenvej({ program = Deno.execPath(), kør = kørSkjult, os = Deno.build.os } = {}) {
  if (!kanLaveGenvej(os, program)) throw new Error("Genveje kan kun laves af Windows-programmet BroekraftServer.exe");
  try {
    await kør(powershell(), ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", kodet(KOMMANDO)],
      { env: { ...Deno.env.toObject(), BROEKRAFT_PROGRAM: program }, tid: 15000 });
  } catch { throw new Error("Genvejen kunne ikke laves. Prøv igen, eller træk BroekraftServer.exe ud på skrivebordet med højre museknap."); }
}
