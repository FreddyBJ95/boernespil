// ===== Kortene i Gæt og leg =====
// Hvert kort: id (også filnavnet på billedet), navn, tegn (vises indtil billedet er klar) og leg (sådan spiller man det).
// Nyt kort: skriv en linje her. Nyt billede: læg billeder/<id>.webp i mappen, og skriv id'et i FÆRDIGE_BILLEDER og i sw.js.

export const BUNKER = [
  { id: "dyr", navn: "Dyr", tegn: "🦁", kort: [
    { id: "loeve", navn: "Løve", tegn: "🦁", leg: "Brøl højt, og ryst din manke" },
    { id: "elefant", navn: "Elefant", tegn: "🐘", leg: "Lav en snabel med armen, og tramp" },
    { id: "abe", navn: "Abe", tegn: "🐒", leg: "Klø dig under armene, og hop rundt" },
    { id: "kat", navn: "Kat", tegn: "🐱", leg: "Slik din pote, og sig mjav" },
    { id: "hund", navn: "Hund", tegn: "🐶", leg: "Log med halen, og gø" },
    { id: "ko", navn: "Ko", tegn: "🐮", leg: "Tyg græs, og sig muh" },
    { id: "gris", navn: "Gris", tegn: "🐷", leg: "Rul dig i mudderet, og sig øf" },
    { id: "hest", navn: "Hest", tegn: "🐴", leg: "Galopér rundt, og vrinsk" },
    { id: "hoene", navn: "Høne", tegn: "🐔", leg: "Bask med vingerne, og læg et æg" },
    { id: "froe", navn: "Frø", tegn: "🐸", leg: "Sid på hug, og hop. Sig kvæk" },
    { id: "kanin", navn: "Kanin", tegn: "🐰", leg: "Lav lange ører med hænderne, og hop" },
    { id: "slange", navn: "Slange", tegn: "🐍", leg: "Sno dig hen ad gulvet, og hvæs" },
    { id: "pingvin", navn: "Pingvin", tegn: "🐧", leg: "Vralt fra side til side med små, stive vinger" },
    { id: "giraf", navn: "Giraf", tegn: "🦒", leg: "Stræk halsen, og spis blade højt oppe" },
    { id: "krokodille", navn: "Krokodille", tegn: "🐊", leg: "Klap store kæber med armene" },
    { id: "ugle", navn: "Ugle", tegn: "🦉", leg: "Drej hovedet, gør store øjne, og sig uhu" },
    { id: "krabbe", navn: "Krabbe", tegn: "🦀", leg: "Gå sidelæns, og klip med kløerne" },
    { id: "skildpadde", navn: "Skildpadde", tegn: "🐢", leg: "Kravl meget langsomt, og gem hovedet" },
  ] },
  { id: "klods", navn: "Klodser", tegn: "🧱", kort: [
    { id: "prikkeko", navn: "Prikkeko", tegn: "🐮🩷", leg: "Sig muh, og prik dig selv på maven" },
    { id: "flyvegris", navn: "Flyvegris", tegn: "🐷☁️", leg: "Sig øf, mens du flyver med vingerne" },
    { id: "hattehoene", navn: "Hattehøne", tegn: "🐔🎩", leg: "Bask med vingerne, og løft på hatten" },
    { id: "girafand", navn: "Giraf-and", tegn: "🦆🦒", leg: "Vralt og sig rap, med meget lang hals" },
    { id: "turbosnegl", navn: "Turbosnegl", tegn: "🐌🚀", leg: "Kravl langsomt, og drøn så afsted" },
    { id: "danseskelet", navn: "Dansende skelet", tegn: "💀🕺", leg: "Dans med stive ben, og klapr med tænderne" },
    { id: "mumie", navn: "Søvnig mumie", tegn: "🥱🧻", leg: "Gå med strakte arme, og gab højt" },
    { id: "graeskarmand", navn: "Græskarmand", tegn: "🎃", leg: "Hop rundt, og grin hihihi" },
    { id: "lavaklump", navn: "Lavaklump", tegn: "🌋", leg: "Hop, og sig av, av, varmt" },
    { id: "ostemus", navn: "Ostemus", tegn: "🐭🧀", leg: "Pil som en mus, og gnask i osten" },
  ] },
  { id: "vaesner", navn: "Sjove væsner", tegn: "👻", kort: [
    { id: "genertrold", navn: "Genertrolden", tegn: "🙈", leg: "Gem dig bag dine ører, når nogen kigger på dig" },
    { id: "snemonster", navn: "Snemonster", tegn: "☃️", leg: "Tramp tungt, frys, og ryst af kulde" },
    { id: "spoegelse", navn: "Spøgelse", tegn: "👻", leg: "Svæv rundt, og sig buuuh" },
    { id: "drage", navn: "Drage", tegn: "🐲", leg: "Flyv rundt, og spyt ild" },
    { id: "dinosaur", navn: "Dinosaur", tegn: "🦖", leg: "Lav små arme, tramp, og brøl" },
    { id: "robot", navn: "Robot", tegn: "🤖", leg: "Gå helt stift, og sig bip bop" },
    { id: "enhjoerning", navn: "Enhjørning", tegn: "🦄", leg: "Lav et horn med hånden, og galopér" },
    { id: "rumvaesen", navn: "Rumvæsen", tegn: "👽", leg: "Vink med alle dine arme, og tal volapyk" },
  ] },
];

// Id'erne på de kort, der har fået deres billede. Resten viser tegnet i stedet.
export const FÆRDIGE_BILLEDER = new Set([
  "loeve", "elefant", "abe", "kat", "hund", "ko", "gris", "hest", "hoene",
  "froe", "kanin", "slange", "pingvin", "giraf", "krokodille", "ugle", "krabbe", "skildpadde",
  "prikkeko", "flyvegris", "hattehoene", "girafand", "turbosnegl", "danseskelet", "mumie", "graeskarmand", "lavaklump",
  "ostemus", "genertrold", "snemonster", "spoegelse", "drage", "dinosaur", "robot", "enhjoerning", "rumvaesen",
]);
