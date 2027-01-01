// Only in the Android app: one small drawing for every word. The orange part is what the word means.
// All drawings are made here from simple shapes, 120 x 80; the colours come from training.css.
"use strict";
window.bilder = (() => {
  /* ---------- shapes: l line, f grey, p paper, h orange, hl orange line, hs thick orange, s thick grey, s1 thin grey, w white line ---------- */
  const W = (d, c = "l") => `<path class="${c}" d="${d}"/>`;
  const C = (x, y, r, c = "f") => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
  const R = (x, y, w, h, c = "f", r = 5) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const T = (x, y, t, c = "t") => `<text class="${c}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  const pfeil = (x, y, c = "l") => W(`M${x - 7} ${y - 6}L${x} ${y}L${x - 7} ${y + 6}`, c);
  const haken = (x, y, c = "hl") => W(`M${x - 8} ${y}l6 7l11-14`, c);
  const kreuz = (x, y, c = "hl") => W(`M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14`, c);
  const mensch = (x, y, c = "f") => C(x, y, 7, c) + W(`M${x - 11} ${y + 27}q0-17 11-17q11 0 11 17z`, c);

  /* ---------- time: the past is on the left, "jetzt" is the short line ---------- */
  const zeit = (jetzt = 60) => W("M6 50H112") + pfeil(113, 50) + (jetzt ? W(`M${jetzt} 42v16`) + T(jetzt, 72, "jetzt") : "");
  const strecke = (a, b, c = "hs") => W(`M${a} 50H${b}`, c);
  const fahne = x => W(`M${x} 56V16`) + W(`M${x} 17h20l-6 7l6 7h-20z`, "f");

  /* ---------- the rain story: rain is the reason, the umbrella is the result ---------- */
  const wolke = c => W("M14 34a9 9 0 0 1 1-18a13 13 0 0 1 25-3a10.5 10.5 0 0 1 2 21z", c) + W("M19 42l-3 9M29 42l-3 9M39 42l-3 9", c === "h" ? "hl" : "l");
  const schirm = c => mensch(92, 47, c) + W("M70 34a22 20 0 0 1 44 0z", c) + W("M106 34v30");
  const nass = c => mensch(92, 47, c) + W("M78 20l-3 9M92 16l-3 9M106 20l-3 9");
  const dann = W("M52 44h12") + pfeil(66, 44);

  /* ---------- places: the orange ball and the box ---------- */
  const kiste = (x, y, art) => R(x, y, 36, 28, art ? "d" : "f") + (art === "wo" ? T(x + 18, y + 21, "?", "tg") : art === "da" ? W(`M${x + 11} ${y + 14}h.1M${x + 18} ${y + 14}h.1M${x + 25} ${y + 14}h.1`) : "");
  const boden = W("M12 70H108", "s1");
  const ORT = {
    auf: a => boden + kiste(42, 41, a) + C(60, 30, 10, "h"),
    über: a => boden + kiste(42, 41, a) + W("M22 30Q60-8 96 26", "hl") + W("M96 14l1 13l-12-2", "hl"),
    an: a => boden + kiste(56, 41, a) + C(45, 59, 10, "h"),
    um: a => kiste(42, 27, a) + W("M29 60A38 30 0 1 1 92 60", "hl") + W("M81 61l11-1l1-11", "hl"),
    von: a => boden + kiste(16, 41, a) + W("M60 55h38", "hl") + pfeil(101, 55, "hl"),
    zu: a => boden + kiste(68, 41, a) + W("M18 55h38", "hl") + pfeil(60, 55, "hl"),
    mit: a => boden + kiste(50, 41, a) + C(39, 59, 10, "h") + W("M36 38q16-22 32-4", "hl"),
    ohne: () => boden + R(60, 41, 36, 28) + C(36, 57, 11, "d") + W("M23 71L49 43", "hl"),
    bei: a => boden + W("M54 40l22-20l22 20v30H54z", a ? "d" : "f") + R(76, 52, 12, 18, "p", 1) + mensch(36, 43, "h"),
    in: () => boden + W("M38 34v36h44V34") + C(60, 57, 10, "h") + W("M60 10v26M52 29l8 8l8-8", "hl"),
    für: a => R(38, 38, 44, 32, a ? "d" : "f") + R(34, 27, 52, 12, "h", 3) + W("M60 39v31M60 26q-20-20-22-8q2 8 22 8q20 0 22-8q-2-12-22 8", "hl"),
    durch: a => W("M42 10v20M42 52v20M78 10v20M78 52v20", "s") + (a === "wo" ? T(60, 32, "?", "tg") : "") + W("M10 41h92", "hl") + pfeil(106, 41, "hl"),
    gegen: a => W("M92 12v58", "s") + (a ? T(108, 48, a === "wo" ? "?" : "…", "tg") : "") + W("M12 41h66M70 32l9 9l-9 9", "hl"),
    unter: () => boden + W("M30 32h60M36 32v36M84 32v36", "l") + C(60, 57, 10, "h"),
    aus: () => W("M34 36v34h52V36") + C(48, 58, 8, "h") + C(70, 58, 8, "h") + W("M60 44V14M52 21l8-8l8 8", "hl"),
  };

  const ORT_SAGT = { auf: "Ein Ball liegt oben, die Kiste ist unter ihm", über: "Ein Pfeil geht in einem Bogen von links nach rechts oben an der Kiste vorbei", an: "Ein Ball berührt die Kiste an der Seite", um: "Ein Pfeil geht im Kreis, die Kiste ist in der Mitte", von: "Ein Pfeil geht von der Kiste weg", zu: "Ein Pfeil geht bis zur Kiste", mit: "Ein Ball und eine Kiste sind zusammen",
    ohne: "Der Ball fehlt, nur die Kiste ist da", bei: "Eine Person steht neben einem Haus", in: "Ein Ball fällt in einen Behälter", für: "Ein Geschenk", durch: "Ein Pfeil geht zwischen Wänden hindurch", aus: "Etwas kommt aus einem Behälter heraus", gegen: "Ein Pfeil trifft auf eine Wand", unter: "Ein Ball liegt unter einem Tisch" };

  /* ---------- all pictures: [kind, what a screen reader says, drawing]. Pictures of one kind are never offered together ---------- */
  const B = {
    seit: ["seit", "Es hat früher angefangen und dauert bis jetzt", () => zeit(74) + strecke(20, 74) + C(20, 50, 7, "h")],
    kurzem: ["seit", "Es hat vor wenigen Tagen angefangen", () => zeit(74) + strecke(54, 74) + C(54, 50, 7, "h")],
    vor: ["vor", "Ein Punkt in der Vergangenheit", () => zeit(84) + W("M84 36Q54 4 28 34M27 23l0 12l11-3", "hl") + C(26, 50, 7, "h")],
    ab: ["nachher", "Es beginnt an einem Tag und geht dann weiter", () => zeit(26) + strecke(56, 102) + pfeil(113, 50, "hl") + C(56, 50, 7, "h")],
    bis: ["vor", "Es geht bis zu einem Punkt, dann ist Schluss", () => zeit(22) + strecke(22, 84, "s") + W("M90 26v36", "hs")],
    während: ["während", "Zwei Dinge in der gleichen Zeit", () => W("M22 8v62M98 8v62", "s1") + R(22, 16, 76, 18, "h") + R(22, 42, 76, 18)],
    vorher: ["vor", "Die Zeit vor einem Termin", () => zeit(0) + strecke(16, 74) + fahne(84)],
    nachher: ["nachher", "Die Zeit nach einem Termin", () => zeit(0) + fahne(24) + strecke(36, 98)],
    fertig: ["nachher", "Erst ist das eine fertig, dann kommt das andere", () => R(8, 22, 42, 36, "h") + W("M20 40l7 8l13-16", "w") + W("M55 40h12") + pfeil(69, 40) + R(74, 22, 40, 36) + T(94, 47, "2", "tg")],
    sofort: ["bald", "Jetzt gleich, ohne zu warten", () => zeit(34) + W("M64 4L46 32h13l-6 22l24-30H63z", "h")],
    zeitnah: ["bald", "Schon bald", () => zeit(34) + W("M34 36Q46 16 58 33M48 32l11 2l1-11", "hl") + C(61, 50, 7, "h")],
    zwischen: ["zwischen", "In der Mitte von zwei Punkten", () => zeit(0) + fahne(16) + fahne(86) + strecke(26, 76)],
    schon: ["schon", "Es ist schon fertig", () => zeit(80) + C(38, 27, 17, "h") + W("M30 27l6 7l11-14", "w")],
    noch: ["noch", "Es geht weiter", () => zeit(52) + strecke(12, 52, "s") + strecke(58, 100) + pfeil(113, 50, "hl")],
    jetzt: ["bald", "In diesem Moment", () => zeit(60) + C(60, 50, 9, "h") + W("M60 32V20M43 37l-8-8M77 37l8-8", "hl")],
    wachsen: ["zwischen", "Nach einiger Zeit ist es anders geworden", () => W("M8 66h104", "s1") + W("M22 66V52M22 56q-10 0-10-9q10 0 10 9q0-8 9-9q0 9-9 9") + W("M42 50h14") + pfeil(58, 50) + W("M88 66V44", "hl") + C(88, 27, 20, "h")],
    immer: ["immer", "Jeden Tag, jedes Mal", () => zeit(0) + [16, 34, 52, 70, 88].map(x => C(x, 50, 6.5, "h")).join("")],
    wann: ["wann", "Frage nach der Zeit", () => C(48, 40, 27, "p") + W("M48 24v17l11 7", "hl") + T(96, 53, "?", "tq")],
    grund: ["regen", "Es regnet: Das ist der Grund für den Schirm", () => wolke("h") + dann + schirm("f")],
    folge: ["regen", "Es regnet, die Folge ist der Schirm", () => wolke("f") + dann + schirm("h")],
    gegengrund: ["gegen", "Eine Person geht ohne Schirm. Orange ist der Regen", () => wolke("h") + W("M50 44h18", "s1") + nass("f")],
    trotzdem: ["gegen", "Es regnet. Orange ist die Person, sie geht ohne Schirm", () => wolke("f") + W("M50 44h18", "s1") + nass("h")],
    aber: ["gegen", "Eine Sache ist gut, eine ist nicht gut", () => R(10, 20, 42, 40) + haken(30, 41, "l") + R(68, 20, 42, 40, "h") + kreuz(89, 40, "w")],
    sondern: ["sondern", "Nicht das eine, das andere ist richtig", () => R(10, 20, 42, 40) + kreuz(31, 40, "l") + R(68, 20, 42, 40, "h") + haken(88, 41, "w")],
    ziel: ["weg", "Das ist das Ziel", () => C(78, 40, 30, "p") + C(78, 40, 19) + C(78, 40, 8, "h") + W("M8 40h62M8 40l-1-6M15 40l-6-8M15 40l-6 8", "hl")],
    schluessel: ["weg", "So macht man es: Der Schlüssel öffnet das Schloss", () => C(20, 40, 11, "hr") + W("M31 40h30M50 41v9M60 41v8", "hl") + W("M82 36V26a11 11 0 0 1 22 0v10") + R(76, 36, 34, 28) + C(93, 50, 3.5, "k")],
    fest: ["fest", "Es gibt etwas zu feiern", () => R(28, 44, 64, 26) + W("M28 54q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0") + W("M60 44V29", "hl") + W("M60 26q-8-7 0-16q8 9 0 16z", "h") + W("M18 18l5 7M102 18l-5 7M10 42h8M110 42h-8", "hl")],
    plus: ["plus", "Und noch etwas dazu", () => R(8, 24, 36, 34) + W("M52 41h16M60 33v16", "hl") + R(76, 24, 36, 34, "h")],
    beide: ["plus", "Das eine und das andere", () => R(8, 24, 36, 34, "h") + T(26, 48, "1", "tw") + W("M52 41h16M60 33v16") + R(76, 24, 36, 34, "h") + T(94, 48, "2", "tw")],
    fall: ["fall", "Zwei Wege: nur in diesem Fall", () => W("M60 52Q62 36 88 16", "s") + W("M60 74V52Q60 36 34 18", "hs") + W("M30 32V14h18", "hl")],
    vielleicht: ["fall", "Zwei Wege, vielleicht dieser", () => W("M60 52Q62 36 88 16", "s") + W("M60 74V52Q60 36 40 22", "hs") + T(24, 28, "?", "tq")],
    info: ["info", "Eine Information, sie ist sicher", () => W("M12 10h96v44H52l-14 14V54H12z", "p") + haken(32, 33) + W("M50 26h44M50 38h30", "s1")],
    janein: ["janein", "Eine Frage: ja oder nein?", () => W("M10 10h100v44H52l-14 14V54H10z", "p") + T(29, 39, "Ja", "tg") + T(54, 41, "?", "tq") + T(85, 39, "Nein", "tg")],
    art: ["art", "Frage: auf welche Art?", () => W("M10 62q18-40 36-14t34-20", "hl") + T(100, 48, "?", "tq")],
    auswahl: ["auswahl", "Frage: welches von mehreren?", () => R(8, 44, 28, 26) + R(46, 44, 28, 26, "h") + R(84, 44, 28, 26) + T(60, 34, "?", "tq")],
    mass: ["mass", "Frage: wie weit?", () => R(8, 44, 104, 24, "p") + W("M22 44v9M36 44v13M50 44v9M64 44v13M78 44v9M92 44v13") + W("M8 28h50", "hl") + pfeil(62, 28, "hl") + T(86, 36, "?", "tq")],
    leider: ["leider", "Es ist schade", () => C(60, 40, 30, "h") + W("M50 30v6M70 30v6M46 57q14-14 28 0", "w")],
    herz: ["herz", "Sehr freundlich, von Herzen", () => W("M60 72Q20 46 24 24Q38 2 60 22Q82 2 96 24Q100 46 60 72z", "h")],
    stern: ["stern", "Mehr als alles andere", () => W("M60 6l10 21l23 3l-17 16l4 23l-20-11l-20 11l4-23l-17-16l23-3z", "h") + C(14, 60, 6) + C(106, 60, 6)],
    mehr: ["mehr", "Eine größere Zahl", () => R(18, 50, 20, 20) + R(50, 34, 20, 36) + R(82, 10, 20, 60, "h")],
    nicht: ["nicht", "Nein", () => C(60, 40, 29, "hr") + W("M40 60L80 20", "hl")],
    nochmal: ["um", "Noch einmal", () => W("M84 22A30 30 0 1 0 90 46M87 6v18H69", "hl") + T(60, 49, "2", "tg")],
    ausnahme: ["ausnahme", "Nur dieses eine Mal", () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => R(14 + i % 4 * 25, 14 + (i > 3) * 28, 18, 20, i === 6 ? "h" : "f", 4)).join("")],
    brief: ["brief", "Mit diesem Brief", () => R(18, 14, 84, 54, "p") + W("M20 18l40 28l40-28", "hl")],
    dir: ["sie", "Etwas für Sie: Dativ", () => mensch(94, 28, "h") + R(8, 34, 26, 22) + W("M42 45h24", "hl") + pfeil(70, 45, "hl")],
    sie: ["sie", "Sie als Person: Akkusativ", () => mensch(80, 28, "h") + W("M14 45h38", "hl") + pfeil(56, 45, "hl")],
    rolle: ["rolle", "In der Rolle von", () => mensch(60, 42, "f") + W("M47 34q-14-20 5-19q8-12 16 0q19-1 5 19z", "h")],
    warnung: ["warnung", "Achtung, sonst gibt es ein Problem", () => W("M60 8L98 70H22z", "h") + W("M60 28v20M60 59v.1", "w")],
    erstens: ["erstens", "Das kommt zuerst", () => R(8, 26, 30, 30, "h") + T(23, 48, "1", "tw") + R(46, 26, 30, 30) + T(61, 48, "2", "tg") + R(84, 26, 30, 30) + T(99, 48, "3", "tg")],
    zuletzt: ["zuletzt", "Das kommt am Ende", () => R(8, 26, 30, 30) + T(23, 48, "1", "tg") + R(46, 26, 30, 30) + T(61, 48, "2", "tg") + R(84, 26, 30, 30, "h") + T(99, 48, "3", "tw")],
    betreff: ["betreff", "Das Thema in einem Brief", () => R(28, 6, 64, 68, "p") + R(36, 15, 48, 13, "h", 3) + W("M38 40h44M38 50h44M38 60h28", "s1")],
    drinnen: ["in", "Ein Punkt liegt im Kreis", () => C(60, 40, 32) + C(60, 40, 9, "h")],
    draussen: ["draussen", "Ein Punkt liegt nicht im Kreis", () => C(46, 40, 30) + C(100, 40, 9, "h")],
    laut: ["laut", "Ein Dokument sagt etwas", () => R(10, 10, 44, 60, "p") + W("M19 24h26M19 35h26M19 46h16", "s1") + W("M64 40h12", "hl") + W("M82 20h30v28H98l-9 10V48h-7z", "h")],
    gegenueber: ["gegenueber", "Zwei Häuser stehen einander gegenüber", () => boden + W("M8 42l16-15l16 15v28H8z") + W("M80 42l16-15l16 15v28H80z", "h") + W("M48 56h24M54 50l-6 6l6 6M66 50l6 6l-6 6")],
    dank: ["ja", "Das hat geholfen", () => C(60, 40, 30, "h") + W("M46 41l10 11l19-24", "w")],
    oder: ["oder", "Nur eins von beiden", () => R(8, 24, 36, 34, "h") + T(26, 48, "1", "tw") + T(60, 50, "?", "tg") + R(76, 24, 36, 34, "h") + T(94, 48, "2", "tw")],
    keins: ["keins", "Das eine nicht und das andere auch nicht", () => R(10, 20, 42, 40) + kreuz(31, 40) + R(68, 20, 42, 40) + kreuz(89, 40)],
    geplant: ["geplant", "Ein Termin, der wahrscheinlich stimmt", () => R(14, 14, 62, 56, "p") + W("M14 32h62M30 7v14M60 7v14") + R(37, 42, 16, 15, "h", 3) + T(98, 54, "?", "tq")],
    froh: ["froh", "Mit Freude", () => C(60, 40, 30, "h") + W("M50 30v5M70 30v5M46 47q14 15 28 0", "w")],
    warum: ["warum", "Frage nach dem Grund", () => wolke("f") + T(88, 54, "?", "tq")],
    was: ["auswahl", "Frage nach einer Sache", () => R(38, 20, 44, 42, "d") + T(60, 51, "?", "tq")],
    spiegel: ["sie", "Die gleiche Person noch einmal", () => mensch(46, 36, "h") + W("M62 58Q104 52 92 28Q80 10 58 24M60 13l-3 12l12 1", "hl")],
    mir: ["sie", "Etwas für mich: Dativ", () => mensch(94, 28, "h") + R(8, 34, 26, 22) + W("M42 45h24", "hl") + pfeil(70, 45, "hl")],
    blitz: ["", "Blitz", () => W("M68 2L38 44h19l-9 34l36-46H64z", "h")],
    nach: ["", "Eine Lupe sucht etwas", () => boden + kiste(68, 41) + C(38, 34, 18, "hr") + W("M51 47l15 15", "hs")],   // fragen nach
    /* fixed phrases */
    geld: ["", "Geld", () => R(10, 24, 72, 42, "p") + C(42, 45, 11) + C(88, 48, 20, "h") + T(88, 56, "€", "tw")],
    prozent: ["", "Weniger bezahlen", () => W("M14 40L42 12h62v56H42z", "h") + C(38, 40, 4, "p") + T(74, 49, "%", "tw")],
    kalender: ["", "Ein Termin", () => R(26, 14, 68, 56, "p") + W("M26 32h68M42 7v14M78 7v14") + R(39, 43, 16, 14, "f", 3) + R(65, 43, 16, 14, "h", 3)],
    paket: ["", "Eine Lieferung", () => R(26, 20, 68, 50) + R(51, 20, 18, 24, "h", 1) + W("M26 44h68", "s1")],
    gespraech: ["", "Zwei Personen sprechen", () => W("M8 8h58v32H30l-10 10V40H8z", "p") + W("M18 19h36M18 29h22", "s1") + W("M52 32h60v28h-10v12l-12-12H52z", "h")],
    werkzeug: ["", "Ein Fehler wird repariert", () => W("M28 68L68 28", "hs") + W("M62 36q-10-22 14-28l-3 13l11 9l13-4q-4 24-28 18z", "h")],
    laden: ["", "Ein Geschäft", () => R(26, 34, 68, 36, "p") + W("M18 36l10-24h64l10 24z", "h") + R(50, 46, 20, 24, "f", 1)],
    vertrag: ["", "Ein Dokument", () => R(34, 6, 52, 68, "p") + W("M44 20h32M44 30h32M44 40h20", "s1") + W("M44 60q6-12 10 0t12-3t10 1", "hl")],
    daumen: ["", "Ja, das ist gut", () => C(60, 40, 30, "h") + W("M46 41l10 11l19-24", "w")],
    kaffee: ["", "Es ist schon dabei", () => W("M78 38h8q9 0 9 9t-9 9h-8") + W("M30 30h48v22q0 16-16 16H46q-16 0-16-16z", "h") + W("M44 22q-4-6 0-12M62 22q-4-6 0-12")],
  };
  for (const x of Object.keys(ORT)) for (const [vor, art] of [["", ""], ["da:", "da"], ["wo:", "wo"]]) B[vor + x] = [{ durch: "weg", mit: "an", zu: "plus" }[x] || x, ORT_SAGT[x], () => ORT[x](art)];
  for (const [x, nomen] of [["der", "der"], ["die", "die"], ["das", "das"], ["den", "der"], ["dem", "der"]]) B["rel:" + x] = ["rel", "Das Wort zeigt zurück auf ein Nomen mit " + nomen, () => R(6, 42, 52, 28) + T(32, 62, nomen, "tg") + R(66, 42, 52, 28, "h") + T(92, 62, x, "tw") + W("M93 34Q64 4 34 30M34 18v13l12-2", "hl")];

  /* ---------- which picture belongs to which word ---------- */
  const PAARE = `grund weil denn da wegen aufgrund|folge deshalb daher deswegen folglich sodass weshalb darum|gegengrund obwohl trotz|trotzdem trotzdem|aber aber jedoch|sondern sondern|ziel damit
    seit seit seitdem bisher|kurzem kurzem|vor vor|ab ab|bis bis|während während solange|vorher bevor voraus vorfeld|nachher nach danach|fertig nachdem|sofort sobald sofort umgehend|zeitnah zeitnah|zwischen zwischen dazwischen zwischenzeitlich
    schon bereits schon|noch noch weiterhin|jetzt jetzt zurzeit|wachsen mittlerweile|immer immer jederzeit|wann wann|schluessel indem|wo:durch wodurch|da:durch dadurch|fest anlässlich|plus außerdem auch sowie ergänzend unter_anderem|beide sowohl als_auch
    fall wenn|vielleicht falls|info dass|janein ob|art wie|auswahl welche welcher|mass inwieweit|leider leider|herz herzlich herzlichen|stern besonders|mehr mehr|nicht nicht|nochmal nochmals|ausnahme ausnahmsweise|brief hiermit|dir ihnen|sie sie|rolle als
    rel:der der|rel:die die|rel:das das|auf auf|über über|an an|um um|von von vom|zu zu zur|mit mit|ohne ohne|bei bei|in in|für für|da:auf darauf|da:über darüber|da:an daran|da:von davon|da:zu dazu|da:bei dabei|da:für dafür|wo:auf worauf|wo:über worüber
    trotzdem dennoch|aber allerdings zwar|sondern stattdessen statt|gegen gegen|da:gegen dagegen|warnung sonst andernfalls|erstens zunächst|zuletzt schließlich|fertig daraufhin|folge somit demnach|fall sofern|grund zumal infolge|vorher ehe|betreff bezüglich hinsichtlich|drinnen innerhalb|draussen außerhalb
    aus aus|durch durch|unter unter|laut laut gemäß|gegenueber gegenüber|dank dank selbstverständlich|oder entweder oder|keins weder|mehr je|wo:mit womit|wo:für wofür|wo:an woran|wo:um worum|da:aus daraus|wachsen inzwischen|seit bislang|zeitnah demnächst|ab künftig|geplant voraussichtlich|froh gern|vielleicht gegebenenfalls|stern insbesondere|warum warum|was was|spiegel sich|mir mir|rel:den den|rel:dem dem`;
  const WORT = Object.fromEntries(PAARE.split(/[|\n]/).flatMap(z => { const [b, ...w] = z.trim().split(/\s+/); return w.map(x => [x.replace("_", " "), b]); }));
  // fixed phrases: the first rule that fits
  const PHRASE = [["prozent", /rabatt|skonto/i], ["kaffee", /inbegriffen/], ["kalender", /termin|gültig|fällig/i], ["geld", /€|betrag|kosten|steuer|rechnung/i], ["werkzeug", /fehler /i], ["paket", /liefer|bestellung (aufgeben|wieder)/i], ["gespraech", /verbindung|absprache|rückfragen/i], ["laden", /geschäft|kunden/i],
    ["daumen", /zustimmung|bestätig/i], ["fall", /entscheidung/i], ["stern", /interesse|aufmerksam/i], ["herz", /danke/i], ["brief", /anlage|bezugnehmend/i], ["dir", /verfügung/i], ["vertrag", /./]];
  // too close to the word itself, or only a question of the ending
  const NICHT_RATEN = ["rel", "sie", "art", "auswahl", "nicht", "ja"];

  const zuWort = w => WORT[w.toLowerCase()];
  const zuPhrase = t => PHRASE.find(([, r]) => r.test(t))[0];
  const artVon = b => B[b][0];
  /** The drawing as an element. "still" means decoration: the text next to it already says everything. */
  function bild(name, { still = false, cls = "" } = {}) {
    const [, sagt, malen] = B[name], t = document.createElement("template");
    t.innerHTML = `<svg class="bild ${cls}" data-b="${name}" viewBox="0 0 120 80">${malen()}</svg>`;
    const s = t.content.firstChild;
    if (still) s.setAttribute("aria-hidden", "true"); else { s.setAttribute("role", "img"); s.setAttribute("aria-label", sagt); }
    return s;
  }
  const ratbar = w => !!zuWort(w) && !NICHT_RATEN.includes(artVon(zuWort(w)));
  /** Pictures that mean nearly the same are never offered together either. */
  const NAH = [["daraufhin", "folge"], ["warum", "folge"], ["gern", "herzlich"], ["voraussichtlich", "gegebenenfalls"]].map(p => p.map(x => artVon(B[x] ? x : zuWort(x))));
  const nah = (a, b) => a === b || NAH.some(p => p.includes(a) && p.includes(b));
  return { nah, bild, zuWort, zuPhrase, artVon, ratbar, alle: () => Object.keys(B) };
})();
