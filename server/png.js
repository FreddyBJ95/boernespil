// ===== Små PNG-billeder uden ekstra biblioteker =====
// Bruges til kortene over verdenerne i kontrolpanelet og til programikonet på Windows.
import { deflateSync } from "node:zlib";

// CRC-32, som PNG kræver efter hver del af filen
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Én del af filen: længde, navn, indhold og kontrolsum
function del(navn, indhold) {
  const ud = new Uint8Array(12 + indhold.length), v = new DataView(ud.buffer);
  v.setUint32(0, indhold.length);
  ud.set(new TextEncoder().encode(navn), 4);
  ud.set(indhold, 8);
  v.setUint32(8 + indhold.length, crc(ud.subarray(4, 8 + indhold.length)));
  return ud;
}

// rgba: bredde × højde pixels med r, g, b, a efter hinanden (linje for linje, oppefra)
export function lavPng(bredde, højde, rgba) {
  const linje = bredde * 4, rå = new Uint8Array((linje + 1) * højde);
  for (let y = 0; y < højde; y++) rå.set(rgba.subarray(y * linje, (y + 1) * linje), y * (linje + 1) + 1);   // filter 0 foran hver linje
  const hoved = new Uint8Array(13), v = new DataView(hoved.buffer);
  v.setUint32(0, bredde); v.setUint32(4, højde);
  hoved[8] = 8; hoved[9] = 6;                                   // 8 bit pr. farve, RGBA
  const dele = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), del("IHDR", hoved), del("IDAT", deflateSync(rå)), del("IEND", new Uint8Array())];
  const ud = new Uint8Array(dele.reduce((n, d) => n + d.length, 0));
  let i = 0;
  for (const d of dele) { ud.set(d, i); i += d.length; }
  return ud;
}
