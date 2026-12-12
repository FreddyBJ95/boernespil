import { VERDENER, udenKanterType } from "../../spil/broekraft/verdener.js";
export { udenKanterType };

// Hemmelige verdener kan kun besøges gennem spillets egen historie.
export const verdensvalg = (liste = VERDENER) => liste.filter(v => !v.skjult);

// Banen (verdenstypen) bag en oprettet verden: ikon, navn, tekst og himmelfarver. Også skjulte, hvis de findes på disken.
export const baneFor = (type, liste = VERDENER) => liste.find(v => v.id === type) || { id: type, navn: type, ikon: "🌍", tekst: "", himmel: ["#4a9df5", "#cde8ff"] };

// Verdener uden kanter har samme størrelse, uanset den sidste valgte endelige størrelse.
export const udenKanter = verden => verden?.uendelig === true || (verden?.uendelig === undefined && udenKanterType(verden?.type));
export const størrelsestekst = verden => udenKanter(verden) ? "uden kanter" : `${verden.bredde} × ${verden.dybde}`;
