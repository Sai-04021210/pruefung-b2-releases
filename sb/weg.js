// Only in the Android app: the way to the exam as a hiking map. The mountain, its stations and the medals.
// Loaded before app.js; draws only, all numbers come from training.js.
"use strict";
window.weg = (() => {
  const JE_STATION = 10;   // verbs with preposition and fixed phrases are long lists: ten per station
  const BILD = { "Grund": "grund", "dass, ob, wenn": "janein", "Gegenteil": "trotzdem", "Zeit 1": "seit", "da-Wörter 1": "da:auf", "Präpositionen 1": "über", "Ziel und Ergebnis": "ziel", "Zeit 2": "während", "Schreiben an Firmen": "brief", "Grund mit Nomen": "fest", "da-Wörter 2": "da:von",
    "Fragen": "auswahl", "Präpositionen 2": "bei", "Und noch etwas": "plus", "wo-Wörter": "wo:über", "Wann?": "jetzt", "Kleine Wörter 1": "noch", "Kleine Wörter 2": "stern", "Feste Paare": "herz", "Präpositionen 3": "zwischen", "Höflich": "dir",
    "Gegenteil 2": "aber", "Reihenfolge und Ergebnis": "erstens", "Präpositionen 4": "gegen", "Zwei Teile": "oder", "sofern, zumal, ehe": "fall", "Mit Genitiv": "drinnen", "wo-Wörter 2": "wo:mit", "Wann? 2": "zeitnah", "Präpositionen 5": "laut", "Höflich und genau": "froh", "Fragen und Pronomen": "warum" };
  const VERB_BILD = ["um", "auf", "mit", "für"], PHRASE_BILD = ["vertrag", "paket", "geld", "gespraech"];
  const svg = html => { const t = document.createElement("template"); t.innerHTML = html; return t.content.firstChild; };

  /** All stations in learning order: { titel, bild, ks }. */
  function stationen(gibt) {
    const liste = (art, n, titel, bilder) => Array.from({ length: Math.ceil(n / JE_STATION) }, (_, i) => ({ titel: titel + " " + (i + 1), bild: bilder[i % bilder.length], ks: Array.from({ length: JE_STATION }, (_, j) => art + ":" + (i * JE_STATION + j)) }));
    return [...GRUPPEN.map(([titel, w]) => ({ titel, bild: BILD[titel] || "plus", ks: w.map(x => "w:" + x) })), ...liste("p", D.praep.length, "Verb und Präposition", VERB_BILD), ...liste("f", D.formeln.length, "Feste Wendungen", PHRASE_BILD)]
      .map(s => ({ ...s, ks: s.ks.filter(gibt) })).filter(s => s.ks.length);
  }

  /* ---------- the mountain ---------- */
  const ECKEN = [[34, 276], [90, 264], [150, 272], [208, 252], [152, 234], [98, 218], [142, 196], [206, 192], [262, 174], [226, 152], [180, 138], [216, 116], [262, 106], [242, 86], [250, 56]];
  const FEIN = 14;   // small steps between two corners
  /** A smooth line through the corners (Catmull-Rom), as many small points. */
  const PUNKTE = ECKEN.slice(0, -1).flatMap((b, i) => {
    const a = ECKEN[i - 1] || b, c = ECKEN[i + 1], d = ECKEN[i + 2] || c;
    return Array.from({ length: FEIN }, (_, n) => { const t = n / FEIN; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); });
  }).concat([ECKEN.at(-1)]);
  const linie = p => "M" + p.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
  const stelle = anteil => Math.round(Math.max(0, Math.min(1, anteil)) * (PUNKTE.length - 1));
  const baum = (x, y, g = 1) => `<path class="baum" d="M${x} ${y - 22 * g}l${8 * g} ${13 * g}h${-4 * g}l${6 * g} ${9 * g}h${-20 * g}l${6 * g} ${-9 * g}h${-4 * g}z"/>`;
  const hoehe = d => `<path class="hoehe" d="${d}"/>`;

  /** du and plan: how far up, 0 to 1. */
  function berg(du, plan) {
    const i = stelle(du), [x, y] = PUNKTE[i], [px, py] = PUNKTE[stelle(plan)], s = svg(`<svg class="berg" viewBox="0 0 360 312" role="img">
      <circle class="sonne" cx="322" cy="46" r="17"/>
      <path class="fern" d="M-10 214L40 150L84 178L138 116L180 158L300 96L370 150V312H-10z"/>
      <path class="fels" d="M-10 312V262L40 236L96 190L140 160L176 118L206 84L250 44L290 92L330 130L380 176V312z"/>
      <path class="schnee" d="M206 84L250 44L290 92L276 88L264 98L250 86L236 98L222 86z"/>
      ${hoehe("M-10 286Q70 240 150 254T370 226")}${hoehe("M60 226Q120 204 190 214T370 196")}${hoehe("M118 182Q180 160 240 170T360 160")}${hoehe("M166 134Q210 122 250 130T322 128")}
      ${baum(52, 262)}${baum(68, 256, .8)}${baum(300, 262, 1.1)}${baum(320, 250, .9)}${baum(338, 268, 1.2)}${baum(262, 226, .8)}${baum(278, 232, .9)}
      <path class="spur" d="${linie(PUNKTE)}"/><path class="gegangen" d="${linie(PUNKTE.slice(0, i + 1))}"/>
      <path class="mast" d="M250 56V24"/><path class="fahne" d="M250 24h26l-7 7l7 7h-26z"/>
      <g class="plan" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><circle r="6"/><text x="${px > 300 ? -11 : 11}" y="5" text-anchor="${px > 300 ? "end" : "start"}">Plan</text></g>
      <g class="du" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M0 0C-5-9-15-15-15-27a15 15 0 0 1 30 0C15-15 5-9 0 0z"/><text y="-22" text-anchor="middle">Du</text></g></svg>`);
    s.setAttribute("aria-label", "Dein Weg zur Prüfung: " + Math.round(du * 100) + " Prozent. Der Plan für heute: " + Math.round(plan * 100) + " Prozent."); return s;
  }

  /* ---------- the stations, one below the other on a winding trail ---------- */
  const ZEILE = 104, VERSATZ = [0, 34, 56, 34], MITTE = 42;
  function pfad(liste, tippen) {   // liste: { titel, bild, fest, arbeit, n, hier }
    const xs = liste.map((_, i) => MITTE + VERSATZ[i % VERSATZ.length]), y = i => (i + .5) * ZEILE;
    const d = xs.map((x, i) => i ? `C${xs[i - 1]} ${y(i - .5)} ${x} ${y(i - .5)} ${x} ${y(i)}` : `M${x} ${y(0)}`).join("");
    const box = el("div", "pfad", svg(`<svg class="faden" width="160" height="${liste.length * ZEILE}" aria-hidden="true"><path d="${d}"/></svg>`));
    liste.forEach((s, i) => {
      const fertig = s.fest === s.n, b = btn("station" + (fertig ? " fertig" : "") + (s.hier ? " hier" : ""), "", () => tippen(i)), kreis = el("span", "kreis", bilder.bild(s.bild, { still: true }));
      kreis.style.setProperty("--fest", s.fest / s.n * 100 + "%"); kreis.style.setProperty("--arbeit", s.arbeit / s.n * 100 + "%"); b.style.marginLeft = VERSATZ[i % VERSATZ.length] + "px";
      b.append(kreis, el("span", "name", s.hier ? el("em", "", "Du bist hier") : "", el("b", "", s.titel), el("small", "", fertig ? "Geschafft" : s.fest + " von " + s.n + " sitzen"))); box.append(b);
    });
    return box;
  }

  /* ---------- medals: 0 gold, 1 silver, 2 bronze ---------- */
  const MEDAILLE = ["Gold", "Silber", "Bronze"];
  function medaille(i) {
    const s = svg(`<svg class="medaille m${i}" viewBox="0 0 60 76" role="img"><path class="band" d="M14 0h14l8 30H24zM46 0H32l-8 30h12z"/><circle cx="30" cy="50" r="24"/><circle class="rand" cx="30" cy="50" r="18.5"/><text x="30" y="59" text-anchor="middle">${i + 1}</text></svg>`);
    s.setAttribute("aria-label", MEDAILLE[i]); return s;
  }
  return { stationen, berg, pfad, medaille, MEDAILLE };
})();
