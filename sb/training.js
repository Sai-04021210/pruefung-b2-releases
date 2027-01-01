// Only in the Android app: short mixed rounds that bring every building block back until it stays.
// Loaded before app.js and uses its helpers (el, btn, S, D, today, ...) when a page is shown.
"use strict";
window.training = (() => {
  const NEU = 4, FAELLIG = 8, FEHLER = 3;    // the most of each kind in one round
  const FEST = 3;                            // right on three different days
  const ABSTAND = [1, 2, 5, 9, 14];          // days until it comes back
  const LETZTE = 12;                         // days before the exam in which everything comes once more
  const SPAETER = 3;                         // cards until a mistake comes back in the same round
  const PUNKTE = 10, SERIE_MAX = 5, SICHER = 3, WIEDER = 3;   // points: right, extra per answer in a row, "ganz sicher" (won or lost), right after a mistake
  const GOLD = .9, SILBER = .75, BEST_AB = 8;   // medals by the share right at the first try; a best round has at least 8 cards
  const ZIEL_MAX = 6, BLITZ_S = 60, BLITZ_AB = 8;
  const VERB_ENDE = ["K-NS", "W", "D", "Pr"];

  /** The content for the phone: only the letters of the wanted parts, and the extra words of mehr.js. The file itself is not changed. */
  function vorbereiten(d, teile) {
    const extra = i => Object.fromEntries(Object.entries(MEHR).map(([w, x]) => [w, i ? x[0] : [x[1], x[2]]])), neu = { ...d, wort: { ...extra(0), ...d.wort }, kat: { ...extra(1), ...d.kat } };
    return teile.includes(2) ? neu : { ...neu, briefe: Object.fromEntries(Object.entries(d.briefe).filter(([, L]) => L.teil === 1)), plan2: [], mini: [], formeln: [] };
  }

  /* ---------- the building blocks: w:word, f:phrase, p:verb with preposition ---------- */
  const lern = () => S.lern ||= {};
  const stufe = k => lern()[k]?.s ?? -1;
  const worte = () => GRUPPEN.flatMap(g => g[1]).filter(w => SAETZE[w] && D.wort[w]).map(w => "w:" + w);
  const alle = () => [...worte(), ...D.formeln.map((_, i) => "f:" + i), ...D.praep.map((_, i) => "p:" + i)];
  const teil = k => [k[0], k.slice(2)];
  const NAME = { voraus: "im Voraus", vorfeld: "im Vorfeld", kurzem: "seit Kurzem", ihnen: "Ihnen", sie: "Sie" };
  const phrase = q => q.s.replace("…", q.a);
  const verbMit = q => q.s.replace(/ \(.*/, "") + " " + q.a;
  const kasusVon = q => q.k === "Akk" ? "Akkusativ" : "Dativ";
  function name(k) { const [t, x] = teil(k); return t === "w" ? NAME[x] || x : t === "f" ? phrase(D.formeln[x]) : verbMit(D.praep[x]); }

  /** One answer. A block climbs at most one step a day, so "sitzt" really means three different days. */
  function merke(k, ok) {
    const L = lern()[k] ||= { s: 0, f: today, r: 0, w: 0 }, vorher = L.s;
    if (ok) { L.r++; if (L.d !== today || !L.s) L.s = Math.min(ABSTAND.length, L.s + 1); } else { L.w++; L.s = Math.max(0, L.s - 1); }
    if (!ok) L.f = plus(today, 1);
    else if (L.d !== today || !vorher) L.f = wann(ABSTAND[L.s - 1]);
    else if (L.f <= today) L.f = plus(today, 1);   // a second right answer on the same day does not move it further away
    L.d = today; delete L.j; save(); return L.s - vorher;
  }
  /** The next date. What would come after the exam comes once more in the last days before it, on the emptiest of them. */
  function wann(tage) {
    const f = plus(today, tage), von = plus(EXAM, -LETZTE), ende = plus(EXAM, -2); if (f <= ende || today >= von) return f;
    const voll = {}; for (const l of bekannt().map(k => lern()[k])) voll[l.f] = (voll[l.f] || 0) + 1;
    let best = ende; for (let d = ende; d >= von; d = plus(d, -1)) if ((voll[d] || 0) < (voll[best] || 0)) best = d;
    return best;
  }

  /* ---------- what a round contains ---------- */
  function neue(n) {
    const w = worte().filter(k => stufe(k) < 0), rest = alle().filter(k => k[0] !== "w" && stufe(k) < 0);
    const f = rest.filter(k => k[0] === "f"), p = rest.filter(k => k[0] === "p"), mix = f.length >= p.length ? [f[0], p[0]] : [p[0], f[0]];
    const extra = w.length ? mix.filter(Boolean).slice(0, 1) : [...f.slice(0, n / 2), ...p].slice(0, n);
    return [...w.slice(0, n - extra.length), ...extra];
  }
  const gibt = k => { const [t, x] = teil(k); return t === "w" ? !!(SAETZE[x] && D.wort[x]) : !!(t === "f" ? D.formeln : D.praep)[x]; };
  const bekannt = () => Object.keys(lern()).filter(gibt);
  const faellig = () => bekannt().filter(k => lern()[k].f <= today).sort((a, b) => !!lern()[b].j - !!lern()[a].j || stufe(a) - stufe(b));   // j: missed in the Blitz
  /** A round for one station: its new words, then its known ones, filled up with what is due. */
  function stapelFuer(ks) {
    const neu = ks.filter(k => stufe(k) < 0).slice(0, NEU), alt = shuffle(ks.filter(k => stufe(k) >= 0)).slice(0, FAELLIG), mehr = faellig().filter(k => !ks.includes(k)).slice(0, Math.max(0, BEST_AB - alt.length - 2 * neu.length));
    return [...neu.map(k => ({ k, neu: true })), ...shuffle([...neu.map(k => ({ k, zwei: true })), ...[...alt, ...mehr].map(k => ({ k }))])];
  }
  function stapel() {
    const alt = faellig().slice(0, FAELLIG), falsch = due().slice(0, FEHLER), neu = neue(alt.length >= FAELLIG ? 2 : NEU);
    const rest = [...alt.map(k => ({ k })), ...falsch.map(m => ({ m }))];
    if (neu.length + rest.length < 6) {   // nearly everything is known: the weakest ones again
      const da = new Set(alt), mehr = shuffle(bekannt().filter(k => !da.has(k))).sort((a, b) => stufe(a) - stufe(b));
      rest.push(...mehr.slice(0, 10 - neu.length - rest.length).map(k => ({ k })));
    }
    // new ones first and close together, so that the difference is clear; then again, mixed with the rest
    return [...neu.map(k => ({ k, neu: true })), ...shuffle([...rest, ...neu.map(k => ({ k, zwei: true }))])];
  }

  /* ---------- sentences ---------- */
  function satz(w) {
    const L = lern()["w:" + w], liste = SAETZE[w], [text, falsch] = liste[((L?.r || 0) + (L?.w || 0)) % liste.length].split("|");
    const [, vor, wort, nach] = /^(.*)\{(.+?)\}(.*)$/.exec(text), verb = /\*(.+?)\*/.exec(text)?.[1];
    const gross = !vor || /[.!?] $/.test(vor), form = x => gross ? x[0].toUpperCase() + x.slice(1) : x;
    return { w, vor, wort, nach: nach.replace(/\*/g, ""), roh: nach, verb, falsch: falsch.split(",").map(form) };
  }
  function kategorie(w, verb) {
    const c = D.kat[w.toLowerCase()]; if (!c) return null;
    return c.length < 2 ? c[0] : (verb ? c.find(x => x[0] === "K") : c.find(x => x[0] !== "K")) || c[0];
  }
  function grund(s) {
    const k = kategorie(s.w, s.verb);
    if (s.verb && VERB_ENDE.includes(k)) return `Das Verb „${s.verb}“ steht am Ende.`;
    if (s.verb && k === "K-1") return `Das Verb „${s.verb}“ steht direkt danach.`;
    if (s.verb && k === "K-0") return `Danach kommt ein normaler Satz: erst das Subjekt, dann das Verb „${s.verb}“.`;
    return "";
  }
  /** Why the other word does not fit: another kind of word, or the same kind with another meaning. */
  function warumNicht(x, s) {
    const w = x.toLowerCase(), k = kategorie(w, s.verb), d = D.wort[w];
    if (!k || !d) return `„${x}“ passt hier nicht.`;
    return k !== kategorie(s.w, s.verb) ? `„${w}“ ist etwas anderes: ${KATS[k][0]}.` : `„${w}“ heißt: ${d[0]}`;
  }

  /* ---------- how the sentence goes on after a word ---------- */
  const BAU = { "K-NS": ["…", "Verb"], "K-1": ["Verb", "ich", "…"], "K-0": ["ich", "Verb", "…"] }, OHNE_BAU = ["sondern", "sowie", "sowohl", "als auch", "jedoch", "entweder", "oder", "weder", "zwar"];
  const FALL = { Genitiv: "aufgrund wegen trotz anlässlich während bezüglich hinsichtlich innerhalb außerhalb statt infolge", Dativ: "ab bei mit nach seit von vom zu zur aus gemäß gegenüber", "Genitiv oder Dativ": "laut dank", Akkusativ: "für um ohne bis durch gegen", "Dativ oder Akkusativ": "an auf in über vor zwischen unter" };
  /** Small tiles in the order of the sentence, the verb in orange: one row for each way to use the word. */
  function satzbau(w) {
    const cats = D.kat[w] || [], k = OHNE_BAU.includes(w) ? null : cats.find(c => BAU[c]) || (cats.includes("W") || cats.includes("Pr") && D.wort[w] && /^d(er|ie|as|en|em)$/.test(w) || /^wo/.test(w) ? "K-NS" : null), fall = Object.keys(FALL).find(f => FALL[f].split(" ").includes(w));
    const reihe = teile => el("div", "bau", el("b", "", NAME[w] || w), ...teile.map(t => el("span", t === "Verb" ? "v" : "", t)));
    return [k && reihe(BAU[k]), fall && reihe([fall])].filter(Boolean);
  }
  const ordnung = w => $$("span", satzbau(w)[0] || el("i")).map(x => x.textContent).join();
  /** Picture, word and sentence order together, to compare two words. */
  const tafel = (w, cls) => el("div", "tafel " + cls, bilder.bild(bilder.zuWort(w), { still: true }), el("b", "", NAME[w] || w), ...satzbau(w).slice(0, 1));

  /* ---------- cards. Each one calls fertig(ok, explanation, whole sentence, { right word, chosen word }) once ---------- */
  const loch = () => { const l = el("span", "loch", "\u00a0"); l.setAttribute("role", "img"); l.setAttribute("aria-label", "Lücke"); return l; };
  const fuell = (l, t) => { l.removeAttribute("role"); l.removeAttribute("aria-label"); l.textContent = t; l.classList.add("voll"); };
  const hoeren = t => btn("ton", "Anhören", () => speak(t));
  /** The picture and four words, or the word and four pictures. The others are of another kind, so only one is right. */
  function bildKarte(w, fertig) {
    const b = bilder.zuWort(w), arten = new Set([bilder.artVon(b)]), nah = satz(w).falsch.map(x => x.toLowerCase()), alleW = worte().map(k => k.slice(2)).filter(bilder.ratbar), d = D.wort[w];
    const andere = [...nah.filter(x => alleW.includes(x)), ...shuffle(alleW)].filter(x => { const a = bilder.artVon(bilder.zuWort(x)); return ![...arten].some(y => bilder.nah(a, y)) && arten.add(a); }).slice(0, 3), opts = shuffle([w, ...andere]);
    const mitWort = Math.random() < .5, box = el("div", "antworten bilder" + (mitWort ? " zwei" : ""));
    for (const x of opts) {
      const q = btn("", mitWort ? "" : NAME[x] || x, () => {
        const ok = x === w; $$("button", box).forEach(y => { y.disabled = true; if (y.dataset.w === w) y.classList.add("gut"); }); if (!ok) q.classList.add("schlecht");
        fertig(ok, [el("b", "", (NAME[w] || w) + ": "), d[0], ...(ok ? [] : [el("br"), warumNicht(x, { w })])], d[1], { w, x });
      });
      q.dataset.w = x; if (mitWort) q.append(bilder.bild(bilder.zuWort(x))); box.append(q);
    }
    return mitWort ? [el("p", "auftrag", "Welches Bild passt?"), el("p", "gross", NAME[w] || w), box] : [el("p", "auftrag", "Welches Wort passt zum Bild?"), bilder.bild(b, { cls: "gross-bild" }), box];
  }
  function auswahl(opts, richtig, fertig) {
    const box = el("div", "antworten" + (opts.length === 2 ? " zwei" : ""));
    for (const x of opts) {
      const b = btn("", x, () => {
        const ok = x === richtig; $$("button", box).forEach(q => { q.disabled = true; if (q.textContent === richtig) q.classList.add("gut"); });
        if (!ok) b.classList.add("schlecht"); fertig(ok, x);
      }); box.append(b);
    }
    return box;
  }
  function wortKarte(w, art, fertig) {
    const s = satz(w), l = loch(), ganz = s.vor + s.wort + s.nach, d = D.wort[w], sag = [el("b", "", (NAME[w] || w) + ": "), d[0] + " ", grund(s)];
    if (art === "bild" && bilder.ratbar(w)) return bildKarte(w, fertig);
    if (art === "verb" && s.verb) return verbKarte(s, ok => fertig(ok, sag, ganz, { w }));
    if (["verb", "bauen"].includes(art) && /^[a-zäöüß]{4,12}$/i.test(s.wort)) return bauKarte([s.vor, l, s.nach], l, s.wort, d[0], ok => fertig(ok, sag, ganz, { w }));
    const opts = shuffle([s.wort, ...s.falsch.slice(0, art === "zwei" ? 1 : 3)]);
    return [el("p", "auftrag", "Welches Wort passt?"), el("p", "frage", s.vor, l, s.nach), auswahl(opts, s.wort, (ok, x) => { fuell(l, s.wort); fertig(ok, ok ? sag : [...sag, el("br"), warumNicht(x, s)], ganz, { w, x: x.toLowerCase() }); })];
  }
  /** The verb is missing: tap the place where it belongs. */
  function verbKarte(s, fertig) {
    const [, davor, danach, rest] = /^(.*?)\*.+?\*([^,.?!]*)(.*)$/.exec(s.roh), teile = x => x.trim().split(/\s+/).filter(Boolean), a = teile(davor), alleW = [...a, ...teile(danach)];
    const box = el("div", "antworten stellen");
    alleW.concat(null).forEach((t, i) => {
      const p = btn("platz", "", () => {
        const ok = i === a.length; $$(".platz", box).forEach((q, n) => { q.disabled = true; if (n === a.length) { q.classList.add("gut"); q.textContent = s.verb; q.setAttribute("aria-label", "Richtig: " + s.verb); } });
        if (!ok) p.classList.add("schlecht"); fertig(ok);
      });
      p.setAttribute("aria-label", t ? "Verb vor „" + t + "“" : "Verb am Ende"); box.append(p); if (t) box.append(el("span", "", t));
    });
    return [el("p", "auftrag", "Wohin gehört das Verb?"), el("p", "gross verb", s.verb), el("p", "frage", s.vor, el("b", "", s.wort), " …", rest.length > 1 ? el("span", "still", rest) : ""), box];
  }
  /** Build the word from its letters: the first one is given, one slip is allowed. */
  function bauKarte(frage, l, wort, sinn, fertig) {
    let n = 1, falsch = 0; const kacheln = el("div", "kacheln"), zeig = () => { l.textContent = wort.slice(0, n) + " _".repeat(wort.length - n); l.setAttribute("aria-label", wort.slice(0, n) + ", noch " + viele(wort.length - n, "Buchstabe", "Buchstaben")); };
    l.classList.add("bau"); zeig();
    const ende = ok => { $$("button", kacheln).forEach(b => b.disabled = true); fuell(l, wort); fertig(ok); };
    for (const c of shuffle([...wort.slice(1)])) {
      const b = btn("", c, () => {
        if (c === wort[n]) { b.disabled = true; n++; zeig(); if (n === wort.length) ende(falsch < 2); }
        else { b.classList.remove("nein"); void b.offsetWidth; b.classList.add("nein"); if (++falsch > 2) ende(false); }
      }); kacheln.append(b);
    }
    return [el("p", "auftrag", "Bau das Wort"), el("p", "frage", ...frage), el("p", "still", "Bedeutung: " + sinn), kacheln];
  }
  function formelKarte(q, art, fertig) {
    const [vor, nach] = q.s.split("…"), l = loch(), ganz = phrase(q), sag = [el("b", "", ganz + ": "), q.m + "."];
    if (["verb", "bauen"].includes(art) && /^[a-zäöüß]{4,13}$/i.test(q.a)) return bauKarte([vor, l, nach], l, q.a, q.m, ok => fertig(ok, sag, ganz));
    return [el("p", "auftrag", "Was sagt man?"), el("p", "frage", vor, l, nach), el("p", "still", "Bedeutung: " + q.m), auswahl(shuffle(art === "zwei" ? [q.a, q.b] : [q.a, q.b, q.c]), q.a, ok => { fuell(l, q.a); fertig(ok, sag, ganz); })];
  }
  function praepKarte(q, art, fertig) {
    const t = new RegExp("(^|\\s)" + q.a + "(?=\\s)").exec(q.b), i = t.index + t[1].length, l = loch(), sag = [el("b", "", verbMit(q) + " + " + kasusVon(q))];
    if (art === "verb") return [el("p", "auftrag", "Welcher Kasus kommt danach?"), el("p", "gross", verbMit(q)), auswahl(["Akkusativ", "Dativ"], kasusVon(q), ok => fertig(ok, sag, q.b))];
    return [el("p", "auftrag", "Welche Präposition?"), el("p", "frage", q.b.slice(0, i), l, q.b.slice(i + q.a.length)), auswahl(shuffle([q.a, ...q.f.slice(0, art === "zwei" ? 1 : 3)]), q.a, ok => { fuell(l, q.a); fertig(ok, sag, q.b); })];
  }
  /** A gap from one of your letters that was wrong before. */
  function fehlerKarte(k, fertig) {
    const { L, g } = find(k), f = S.fehler[k], l = loch(), hier = x => x.includes("{" + g.n + "}");
    const p = L.betreff && hier(L.betreff) ? [L.betreff] : L.saetze.find(x => x.some(hier)), i = p.findIndex(hier), text = p.slice(Math.max(0, i - 1), i + 2).map(x => plain(L, x.replace(/^• /, ""), g.n)).join(" ");
    let o = Object.keys(g.opt || L.box).filter(y => y === g.a || !right(g, y)); if (L.box) o = [g.a, ...(f.w && !right(g, f.w) ? [f.w] : []), ...shuffle(o.filter(x => !right(g, x) && x !== f.w))].slice(0, 4);
    return [el("p", "auftrag", "Dein Fehler aus: " + L.titel), el("p", "frage", words(text, () => l)), auswahl(shuffle(o).map(x => wordOf(L, g, x)), wordOf(L, g, g.a), (ok, x) => {
      fuell(l, shown(L, g, g.a)); ok ? better(k) : wrong(L.id, g, o.find(y => wordOf(L, g, y) === x)); fertig(ok, [g.grund, !ok && g.falle ? " " + g.falle : ""], "");
    })];
  }
  const ZWEITEILIG = ["entweder", "weder", "zwar", "sowohl", "als auch"];
  function neuKarte(k, weiter) {
    const [t, x] = teil(k), q = t === "f" ? D.formeln[x] : D.praep[x], c = el("div", "karte neu");
    const [art, sinn, bsp] = t === "w" ? [ZWEITEILIG.includes(x) ? "Konnektor aus zwei Teilen" : D.kat[x].map(y => KATS[y][0]).join(" oder "), ...D.wort[x]] : t === "f" ? ["Feste Wendung", q.m, ""] : ["Verb mit Präposition, danach " + kasusVon(q), "", q.b];
    const b = t === "w" ? bilder.zuWort(x) : t === "f" ? bilder.zuPhrase(phrase(q)) : q.a, falsch = t === "w" && SAETZE[x].flatMap(z => z.split("|")[1].split(",")).find(y => D.wort[y] && bilder.zuWort(y));
    const reihen = t === "w" ? satzbau(x) : t === "p" ? [el("div", "bau", el("b", "", q.a), el("span", "v", kasusVon(q)))] : [];
    c.append(el("div", "bildfeld", el("p", "marke", "Neu"), bilder.bild(b, { cls: "gross-bild" })), el("p", "gross", name(k)), reihen.length ? el("div", "reihen", ...reihen) : el("p", "still", art), sinn ? el("p", "sinn", sinn) : "", bsp ? el("p", "beispiel", bsp) : "",
      falsch ? el("div", "nicht", bilder.bild(bilder.zuWort(falsch), { still: true }), el("p", "", "Nicht verwechseln mit ", el("b", "", NAME[falsch] || falsch), ": " + D.wort[falsch][0])) : "", el("div", "paar knoepfe", hoeren(bsp || name(k)), btn("go", "Verstanden", weiter)));
    return c;
  }
  const ART = ["zwei", "vier", "verb", "bauen"];
  const artVon = x => { const s = stufe(x.k); return x.zwei ? Math.random() < .5 ? "bild" : "vier" : s < 1 ? "zwei" : s < ART.length ? ART[s] : [...ART.slice(1), "bild"][Math.floor(Math.random() * 4)]; };
  function karte(x, fertig) {
    if (x.m) return fehlerKarte(x.m, fertig);
    const [t, y] = teil(x.k), a = x.art || artVon(x);
    return t === "w" ? wortKarte(y, a, fertig) : t === "f" ? formelKarte(D.formeln[y], a, fertig) : praepKarte(D.praep[y], a, fertig);
  }

  /* ---------- one round ---------- */
  function lauf(host, rechts) {
    const balken = el("i"), zahl = el("span", "serie", rechts), platz = el("div"), links = el("span"), rennen = el("span", "rennen");
    host.replaceChildren(el("div", "lauf", el("div", "strich", balken), zahl), el("div", "unterlauf", links, rennen), platz); window.serie = 0;
    /** How far you are ahead of your own best, in points. */
    const gegen = (n, wer) => { rennen.textContent = n > 0 ? n + " vor " + wer : n < 0 ? -n + " hinter " + wer : "gleichauf mit " + wer; rennen.classList.toggle("vorn", n > 0); };
    return { zahl, platz, links, gegen, weite: p => balken.style.width = Math.max(0, Math.min(100, p)) + "%" };
  }
  const geschafft = () => weg.stationen(gibt).filter(s => s.ks.every(k => stufe(k) >= FEST)).map(s => s.titel);
  function runde(host, ks) {
    const Q = ks ? stapelFuer(ks) : stapel(), R = { ok: 0, n: 0, beste: 0, punkte: 0, hoch: new Set(), falle: new Set() }, { zahl, platz, weite, links, gegen } = lauf(host, "0"), best = S.best?.q, vorher = schritte(), fertigeVorher = geschafft(); let ganzeZahl = Q.length;
    const stand = () => { weite((ganzeZahl - Q.length) / ganzeZahl * 100); zahl.textContent = R.punkte; links.textContent = window.serie > 1 ? window.serie + " in Folge" : ""; if (best && R.n) gegen(Math.round(R.punkte - best * R.n), "deiner Bestrunde"); };
    function zaehl(x, ok, sicher) {
      if (!x.wieder) { R.n++; if (ok) R.ok++; }
      if (x.k && merke(x.k, ok) > 0) R.hoch.add(x.k);
      window.serie = ok ? window.serie + 1 : 0; R.beste = Math.max(R.beste, window.serie); window.handyTon?.(ok);
      R.punkte = Math.max(0, R.punkte + (!ok ? 0 : x.wieder ? WIEDER : PUNKTE + Math.min(SERIE_MAX, window.serie - 1)) + (sicher ? ok ? SICHER : -SICHER : 0));
      if (sicher) { const z = S.sicher ||= [0, 0]; z[1]++; if (ok) z[0]++; }
      if (!ok && x.k) { R.falle.add(x.k); if ((x.mal || 0) < 3) { Q.splice(SPAETER, 0, { k: x.k, wieder: true, mal: (x.mal || 0) + 1, art: "vier" }); ganzeZahl++; } }
      save(); stand();
    }
    function zeig() {
      const x = Q.shift(); if (!x) return ende();
      scrollTo(0, 0);
      if (x.neu && !x.gesehen) return platz.replaceChildren(neuKarte(x.k, () => { Q.unshift({ ...x, gesehen: true }); zeig(); }));
      let sicher = false; const c = el("div", "karte"), sagt = el("div", "sagt"), s = btn("sicher", "Ich bin ganz sicher", () => { sicher = !sicher; s.setAttribute("aria-pressed", sicher); });
      sagt.hidden = true; s.setAttribute("aria-pressed", "false");
      c.append(...karte(x, (ok, warum, ganz, wer) => {
        s.disabled = true; zaehl(x, ok, sicher); sagt.classList.toggle("falsch", !ok);
        const zwei = !ok && wer?.x && wer.x !== wer.w && bilder.zuWort(wer.x) && D.wort[wer.x] && (bilder.zuWort(wer.x) !== bilder.zuWort(wer.w) || !!satzbau(wer.x)[0] && ordnung(wer.x) !== ordnung(wer.w));
        sagt.append(el("p", "", el("strong", "", ok ? sicher ? "Sicher und richtig. " : "Richtig. " : sicher ? "Du warst sicher, aber: " : "Noch nicht. "), ...warum), zwei ? el("div", "vergleich", tafel(wer.w, "gut"), tafel(wer.x, "schlecht")) : "", ganz && !zwei ? el("p", "ganz", ganz) : "", el("div", "paar knoepfe", ganz ? hoeren(ganz) : "", btn("go", "Weiter", zeig)));
        sagt.hidden = false; $("p", sagt).id = "warum"; $(".go", sagt).setAttribute("aria-describedby", "warum"); $(".go", sagt).focus({ preventScroll: true });
      }), s, sagt); platz.replaceChildren(c);
    }
    function ende() {
      const q = R.n ? R.punkte / R.n : 0, zaehlt = R.n >= BEST_AB, rekord = zaehlt && q > (best || 0), m = R.ok >= R.n * GOLD ? 0 : R.ok >= R.n * SILBER ? 1 : 2, soviel = schritte() - vorher;
      (S.runden ||= {})[today] = (S.runden[today] || 0) + 1; (S.med ||= [0, 0, 0])[m]++; if (rekord) S.best = { q }; save(true);
      const n = (ks ? ks.filter(k => stufe(k) < 0) : neue(NEU)).map(name), hoch = [...R.hoch].filter(k => !R.falle.has(k)), c = el("div", "karte schluss"), block = (t, x) => { if (x.length) c.append(el("h2", "", t), chips(x)); };
      c.append(weg.medaille(m), el("p", "gross", R.ok + " von " + R.n), el("p", "still", weg.MEDAILLE[m] + ": beim ersten Versuch richtig"));
      if (zaehlt) c.append(vergleichsBalken(q, best, rekord));
      if (soviel) c.append(el("p", "mitte", el("b", "", (soviel > 0 ? "+" : "−") + viele(Math.abs(soviel), "Schritt", "Schritte")), " auf dem Weg. ", standText()));
      for (const t of geschafft().filter(t => !fertigeVorher.includes(t))) c.append(el("p", "beweis mitte", "Station geschafft: ", el("b", "", t)));
      block("Das sitzt jetzt", hoch.filter(k => stufe(k) >= FEST)); block("Stärker geworden", hoch.filter(k => stufe(k) < FEST)); block("Kommt morgen wieder", [...R.falle]);
      c.append(btn("go", "Noch eine Runde", () => runde(host, ks)), n.length ? el("p", "still mitte", "Als Nächstes neu: " + n.slice(0, 3).join(", ")) : "", btn("b", "Für jetzt fertig", () => go("training")));
      host.replaceChildren(c); scrollTo(0, 0);
    }
    stand(); zeig();
  }
  const komma = n => n.toFixed(1).replace(".", ",");
  /** This round and your best round as two bars, in points per card, because rounds are not equally long. */
  function vergleichsBalken(jetzt, best, rekord) {
    const max = Math.max(jetzt, best || 0, 1), zeile = (t, n, cls) => { const i = el("i", cls); i.style.width = n / max * 100 + "%"; return el("div", "", el("span", "", t), el("div", "", i), el("b", "", komma(n))); };
    return el("div", "duell", zeile("Diese Runde", jetzt, "du"), best ? zeile("Bestrunde", best, "") : "", el("small", "", "Punkte pro Karte"), rekord ? el("p", "", best ? "Neue Bestrunde!" : "Deine erste Bestrunde. Schlag sie!") : "");
  }
  const chips = ks => { const d = el("div", "steine"); for (const k of ks) d.append(stein(k)); return d; };
  function stein(k) {
    const s = stufe(k), [t, x] = teil(k), mehr = () => t === "w" ? D.wort[x] : t === "f" ? [D.formeln[x].m] : ["Danach kommt " + kasusVon(D.praep[x]) + ".", D.praep[x].b];
    const b = btn("stein fragt " + (s < 0 ? "neu" : s >= FEST ? "fest" : "arbeit"), name(k), () => card(b, name(k), ...mehr()));
    b.setAttribute("aria-label", name(k) + ", " + (s < 0 ? "neu" : s >= FEST ? "sitzt" : "in Arbeit")); return b;
  }

  /* ---------- 60 seconds, two choices, against your own record ---------- */
  function blitz(host) {
    const K = bekannt(), bis = performance.now() + BLITZ_S * 1000, { zahl, platz, weite, gegen } = lauf(host, "0"); let q = [], punkte = 0, aus = false;
    const uhr = setInterval(() => {
      const r = bis - performance.now(); weite(r / BLITZ_S / 10); if (S.blitz) gegen(punkte - Math.round(S.blitz * (1 - Math.max(0, r) / BLITZ_S / 1000)), "deinem Rekord");
      if (host.isConnected && r > 0) return;
      aus = true; clearInterval(uhr); if (host.isConnected) ende();
    }, 100);
    const zeig = () => {
      if (aus) return; if (!q.length) q = shuffle(K.slice());
      const k = q.pop(), c = el("div", "karte");
      c.append(...karte({ k, art: "zwei" }, ok => {
        if (aus) return;
        const L = lern()[k]; if (ok) { L.r++; punkte++; } else { L.w++; L.f = L.d = today; L.j = 1; }   // a mistake here comes back in the next round
        window.serie = ok ? window.serie + 1 : 0; window.handyTon?.(ok); zahl.textContent = punkte; save(); setTimeout(zeig, ok ? 350 : 1500);
      })); platz.replaceChildren(c);
    };
    function ende() {
      const alt = S.blitz || 0; if (punkte > alt) S.blitz = punkte; save(true);
      host.replaceChildren(el("div", "karte schluss", el("p", "gross", String(punkte)), el("p", "still", punkte > alt ? alt ? "Neuer Rekord. Vorher waren es " + alt + "." : "Dein erster Rekord." : "Dein Rekord ist " + alt + "."),
        btn("go", "Noch einmal", () => blitz(host)), btn("b", "Für jetzt fertig", () => go("training")))); scrollTo(0, 0);
    }
    zeig();
  }

  /* ---------- the first page ---------- */
  function ziel() {   // rounds a day, so that every block has been seen before the last days and nothing due is left over
    const offen = alle().filter(k => stufe(k) < 0).length, tage = Math.max(1, between(today, EXAM) - LETZTE), heute = S.runden?.[today] || 0;
    return Math.max(2, Math.min(ZIEL_MAX, Math.max(Math.ceil(offen / tage / NEU), heute + Math.ceil(faellig().length / FAELLIG))));
  }
  function letzteBriefe() {   // the newest result of each part, together
    const r = TEILE.map(t => order(t).filter(id => !isNew(id)).map(last).sort((a, b) => a.d < b.d ? 1 : -1)[0]);
    return r.every(Boolean) ? r.reduce((s, x) => s + x.p, 0) : null;
  }
  const spiel = start => { const h = el("div", "spiel"); closeWord(); $("#main").replaceChildren(h); scrollTo(0, 0); start(h); };
  const kachel = (titel, klein, fn) => { const b = btn("kachel", "", fn); b.append(el("b", "", titel), el("small", "", klein)); return b; };
  /* one step: one block right on a new day, three steps until it stays */
  const schritte = () => alle().reduce((n, k) => n + Math.max(0, Math.min(FEST, stufe(k))), 0), alleSchritte = () => alle().length * FEST;
  /** Where you should be today to be at the top two days before the exam: the same number of steps every day since your first round. */
  function plan() {
    const von = Object.keys(S.runden || {}).sort()[0] || today, tage = between(von, plus(EXAM, -2));
    return tage > 0 ? Math.min(1, between(von, today) / tage) : 1;
  }
  const vorsprung = () => schritte() - Math.round(plan() * alleSchritte());
  function standText() {
    if (today >= EXAM) return "";
    const n = vorsprung(), t = viele(Math.abs(n), "Schritt", "Schritte");
    return n > 0 ? "Du bist " + t + " vor dem Plan." : n < 0 ? "Der Plan ist " + t + " vor dir. Hol ihn ein!" : "Du und der Plan sind gleichauf.";
  }
  function stationsListe() {
    const L = weg.stationen(gibt).map(s => ({ ...s, n: s.ks.length, fest: s.ks.filter(k => stufe(k) >= FEST).length, arbeit: s.ks.filter(k => stufe(k) >= 0).length })), hier = L.findIndex(s => s.arbeit < s.n);
    return L.map((s, i) => ({ ...s, hier: i === hier }));
  }
  /** One station: its words with picture, meaning and state, and a round only for them. */
  function station(s) {
    spiel(host => {
      const zeile = k => {
        const [t, x] = teil(k), n = stufe(k), q = t === "f" ? D.formeln[x] : D.praep[x], b = t === "w" ? bilder.zuWort(x) : t === "f" ? bilder.zuPhrase(phrase(q)) : q.a, [sinn, bsp] = t === "w" ? D.wort[x] : t === "f" ? [q.m, ""] : ["danach " + kasusVon(q), q.b];
        const z = btn("wortzeile fragt", "", () => card(z, name(k), sinn, bsp)), punkte = el("span", "stufen"); for (let i = 0; i < FEST; i++) punkte.append(el("i", i < n ? "an" : ""));
        punkte.setAttribute("role", "img"); punkte.setAttribute("aria-label", n >= FEST ? "sitzt" : n < 0 ? "neu" : viele(n, "Schritt", "Schritte") + " von " + FEST); z.append(bilder.bild(b, { still: true }), el("span", "", el("b", "", name(k)), el("small", "", sinn)), punkte); return z;
      };
      host.append(el("div", "stationskopf", bilder.bild(s.bild, { still: true, cls: "gross-bild" }), el("h1", "", s.titel), el("p", "still", s.fest + " von " + s.n + " sitzen")), btn("go los", "Diese Station üben", () => spiel(h => runde(h, s.ks))), el("div", "wortliste", ...s.ks.map(zeile)));
    });
  }
  const mitBild = (b, name) => { b.prepend(bilder.bild(name, { still: true })); return b; };
  function seite() {
    const heute = S.runden?.[today] || 0, z = ziel(), left = between(today, EXAM), n = bekannt().length, lb = letzteBriefe(), offen = openMistakes().length, m = el("div", "seite start"), A = alle(), fest = A.filter(k => stufe(k) >= FEST).length, neu = neue(NEU).length, alt = Math.min(FAELLIG, faellig().length);
    m.append(el("div", "szene", weg.berg(schritte() / alleSchritte(), plan()), el("div", "tafelschrift", el("b", "", String(fest)), el("span", "", "von " + A.length + " sitzen"), el("span", "", left > 0 ? "Noch " + viele(left, "Tag", "Tage") : left ? "Die Prüfung ist vorbei" : "Heute ist Prüfung. Viel Erfolg!"))));
    const los = btn("go los", "", () => spiel(runde)); los.append(el("b", "", heute ? "Nächste Runde" : "Los geht’s"), el("small", "", [alt && alt + " zum Wiederholen", neu && neu + " neu"].filter(Boolean).join(", ") || "Etwa 3 Minuten")); m.append(los);
    const punkte = el("div", "punktreihe"); for (let i = 0; i < z; i++) punkte.append(el("i", i < heute ? "an" : ""));
    if (left > 0) m.append(el("p", "stand" + (vorsprung() < 0 ? " hinten" : ""), n ? standText() : "Hier beginnt dein Weg zum Gipfel."), el("div", "heute", punkte, el("span", "", heute >= z ? "Tagesziel geschafft" : "Heute " + heute + " von " + z + " Runden")));
    m.append(el("div", "paar", mitBild(kachel("Blitz", n < BLITZ_AB ? "Nach der zweiten Runde" : S.blitz ? "60 Sekunden, Rekord " + S.blitz : "60 Sekunden", () => n < BLITZ_AB ? say("Der Blitz beginnt nach deiner zweiten Runde.") : spiel(blitz)), "blitz"),
      mitBild(kachel("Prüfungsbriefe", lb === null ? "Wie in der Prüfung" : "Zuletzt " + lb + " von " + 6 * TEILE.length, () => go("heute")), "brief")));
    m.append(el("div", "schrank", ...(S.med || [0, 0, 0]).map((x, i) => el("div", x ? "" : "leer", weg.medaille(i), el("b", "", String(x)))), el("div", "rekord", el("b", "", S.best ? komma(S.best.q) : "–"), el("span", "", "Punkte pro Karte, deine Bestrunde"))));
    if (S.sicher?.[1] >= 10) m.append(el("p", "beweis", "Wenn du „ganz sicher“ sagst, stimmt es in ", el("b", "", Math.round(S.sicher[0] / S.sicher[1] * 100) + " %"), " der Fälle."));
    if (offen) m.append(btn("zeile", "Meine Fehler aus den Briefen: " + offen, () => go("fehler")));
    const L = stationsListe(); m.append(el("h2", "", "Deine Stationen"), el("p", "still", "Alle Wörter aus deinen Briefen für Teil 1, danach mehr Wörter für B2. Tipp auf eine Station."), weg.pfad(L, i => station(L[i])));
    return m;
  }
  return { vorbereiten, seite, spielt: () => !!$(".spiel"), alle, stufe, stapel, karte, neuKarte, merke, ziel, vorsprung };
})();
