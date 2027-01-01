// The first page: all parts, what is due today, and the files (content, answers).
"use strict";
(async () => {
  const FEST = 3, $ = s => document.querySelector(s), main = $("#start");
  const el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.filter(y => y != null && y !== "")); return e; };
  const btn = (c, f, ...x) => { const b = el("button", c, ...x); b.type = "button"; b.onclick = f; return b; };
  const viele = (n, eins, mehr) => n + " " + (n === 1 ? eins : mehr);
  let msgT; window.say = t => { const m = $("#msg"); m.textContent = t; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => m.hidden = true, 8000); };
  window.saveFailed = () => say("Deine Antwort konnte nicht gespeichert werden. Ist der Speicher voll?");
  addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
  Handy.catchBack(false);

  const lies = async p => { try { const r = await p; return r.ok ? await r.json() : null; } catch (e) { console.warn(e); return null; } };
  const inhalt = await lies(Quelle.inhalt("teile.json"));
  if (!inhalt?.teile) return gruss();

  const L = await Promise.all(TEILE.map(async t => { const da = inhalt.teile[t.id]; return Ziel.stand(t, da ? await lies(Quelle.stand(t.id)) : null, da?.karten || 0); }));
  const e = Ziel.rechne(L), tage = e.tage;
  const auf = (x, test) => () => { location.href = x.t.seite ? x.t.seite + (test ? "?test=1" : "") : "teil.html?t=" + x.t.id + (test ? "&test=1" : ""); };
  // first what is due, then a part that was not trained today, the weakest one first
  const da = L.filter(x => x.alle), naechster = da.slice().sort((a, b) => b.faellig - a.faellig || a.heute - b.heute || a.fest / a.alle - b.fest / b.alle)[0];
  const kachel = x => {
    const kz = el("span", "kz" + (x.t.k.length > 2 ? " lang" : ""), x.t.k); kz.style.fontFamily = `"${x.t.font}","Source Sans 3",sans-serif`;
    const name = el("b", "", x.t.name), spiel = el("small", "", x.t.spiel); name.lang = "de"; spiel.lang = "de";
    const balken = el("i"); balken.style.setProperty("--p", (x.alle ? x.fest / x.alle * 100 : 0) + "%");
    const b = btn("teil", auf(x), kz, el("span", "", name, spiel), el("span", "stand", balken, x.alle ? x.faellig ? x.faellig + " fällig" : x.fest + " von " + x.alle : "fehlt"));
    b.style.setProperty("--f", x.t.hell); b.style.setProperty("--s", x.t.schrift); b.disabled = !x.alle; b.dataset.teil = x.t.id;
    b.setAttribute("aria-label", `${x.t.name}, ${x.t.spiel} ${x.fest} von ${x.alle} Karten sitzen, ${x.faellig} zum Wiederholen`); return b;
  };
  const pfeil = el("span"); pfeil.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  // first the exam sets of today, then the rounds with cards
  const test = e.platz.find(p => !p.da)?.x, dran = test || naechster, los = dran && auf(dran, test);
  const mix = el("ol", "mix", ...e.platz.map(p => { const b = btn(p.da ? "da" : p.x === test ? "dran" : "", auf(p.x, !p.da), el("span", "kz" + (p.x.t.k.length > 2 ? " lang" : ""), p.x.t.k), el("b", "", p.x.t.name), el("small", "", p.da ? "geschafft" : p.x === test ? "jetzt" : "offen")); b.style.setProperty("--f", p.x.t.hell); b.style.setProperty("--s", p.x.t.schrift); return el("li", "", b); }));
  const [titel, satz] = Ziel.worte(e);
  // go on where you stopped last time
  let z = null; try { z = JSON.parse(localStorage.getItem("pruefung.zuletzt") || "null"); } catch (x) {} const zx = z && da.find(x => x.t.id === z.p);
  const zeit = t => { const d = new Date(t), h = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), gleich = n => d.toDateString() === new Date(Date.now() - n * 864e5).toDateString(); return (gleich(0) ? "heute" : gleich(1) ? "gestern" : d.toLocaleDateString("de-DE", { day: "numeric", month: "long" })) + ", " + h + " Uhr"; };
  const zuletzt = zx ? btn("zuletzt", () => { location.href = (zx.t.seite ? zx.t.seite + "?" : "teil.html?t=" + zx.t.id + "&") + "weiter=1"; }, el("span", "kz" + (zx.t.k.length > 2 ? " lang" : ""), zx.t.k), el("span", "", el("small", "", "Hier weitermachen"), el("b", "", zx.t.name), el("small", "", z.text), el("small", "", zeit(z.t))), pfeil.cloneNode(true)) : "";
  if (zx) { zuletzt.style.setProperty("--f", zx.t.hell); zuletzt.style.setProperty("--s", zx.t.schrift); }
  // an old content file still has the English texts
  let alt = false; try { const r = await Quelle.inhalt("lesen-teil-1/def.js"); alt = r.ok && />Class<|Modelltest p\./.test(await r.text()); } catch (x) { console.warn(x); }
  const neueDatei = alt ? el("section", "altdatei", el("h2", "", "Deine Übungen sind noch auf Englisch"), el("p", "", "Du hast noch die alte Inhaltsdatei. Öffne einmal die neue, dann ist alles auf Deutsch. Deine Antworten bleiben."), btn("weiter", () => Handy.openFile(), el("span", "", el("b", "", "Neue Datei öffnen"), el("small", "", "Pruefung-B2-Inhalt.zip")), pfeil.cloneNode(true))) : "";
  const wochentag = x => new Date(x.d + "T12:00").toLocaleDateString("de-DE", { weekday: "short" }), tagName = x => x.vorher ? "noch nicht angefangen" : x.p >= 1 ? "Ziel geschafft" : x.p > 0 ? "zum Teil geschafft" : "nichts gemacht";
  const woche = el("ol", "woche", ...e.woche.map((x, i) => { const k = el("i", x.vorher ? "leer" : x.p >= 1 ? "voll" : x.p > 0 ? "halb" : i === 6 ? "heute" : "nichts"), li = el("li", i === 6 ? "jetzt" : "", k, el("span", "", i === 6 ? "Heute" : wochentag(x))); k.style.setProperty("--p", x.p * 100 + "%"); li.setAttribute("aria-label", wochentag(x) + ": " + tagName(x)); return li; }));
  const panel = el("section", "ziel", el("div", "zielkopf", el("h2", "", titel), el("p", "", satz)), Tacho.uhr(e.tempo), dran ? btn("weiter", los, el("span", "", el("b", "", (e.fertig ? "Noch mehr: " : test ? "" : "Karten: ") + dran.t.name), el("small", "", test ? "Ein Set wie in der Prüfung" : dran.faellig ? viele(dran.faellig, "Karte", "Karten") + " zum Wiederholen" : "Eine Runde, 3 Minuten")), pfeil) : "",
    el("div", "zielblatt", e.platz.length ? el("div", "", el("h3", "", "Deine Sets für heute"), mix) : "", el("div", "", Ziel.kreise(e.z, e.r, e.t), el("p", "legende", (e.z.t ? `${Math.min(e.t, e.z.t)} von ${viele(e.z.t, "Set", "Sets")} (S), ` : "") + `${Math.min(e.r, e.z.r)} von ${viele(e.z.r, "Runde", "Runden")}`)), woche));
  panel.dataset.lage = e.lage;

  // until the exam: what is done, what has begun, what is left, and where the plan is today
  const leiste = (name, text, fertig, begonnen, alle, plan) => { const b = el("div", "leiste", el("i", "fertig"), el("i", "begonnen")), m = el("i", "plan"); b.children[0].style.width = fertig / alle * 100 + "%"; b.children[1].style.width = begonnen / alle * 100 + "%"; m.style.left = plan * 100 + "%"; if (plan > 0) b.append(m); return el("div", "strecke", el("p", "", el("b", "", name), el("span", "", text)), b); };
  const art = x => x.heute || x.testsHeute ? "gut" : x.faellig ? "faellig" : x.neu ? "neu" : "ruhe", NAME = { gut: "heute geübt", faellig: "zum Wiederholen", neu: "noch neu", ruhe: "heute frei" };
  const ring = x => { const b = btn("ring " + art(x), auf(x), el("span", "", x.t.k)); b.style.setProperty("--p", Math.min(1, x.tests.length / x.t.tests) * 100 + "%"); b.setAttribute("aria-label", `${x.t.name}: ${Math.min(x.t.tests, x.tests.length)} von ${x.t.tests} Sets, ${NAME[art(x)]}`); return b; };
  const zahl = a => da.filter(x => art(x) === a).length, wach = !!(e.r || e.t), plan = Math.round(e.weg * e.testsAlle), hinten = plan - e.testsDa;
  const stand = el("section", "weg", el("p", "fabel", wach ? hinten > 0 ? "Der Hase ist wach. Jetzt lauf!" : "Der Hase läuft!" : "Der Hase schläft. Ein Set weckt ihn auf!"), Tacho.rennen(e.testsDa / e.testsAlle, e.weg, wach), leiste("Prüfungssets geschafft", `${e.testsDa} von ${e.testsAlle}`, e.testsDa, 0, e.testsAlle, 0), leiste("Karten im Kopf", `${e.fest} von ${e.alle}`, e.schritte / FEST, Math.max(0, e.begonnen - e.schritte / FEST), e.alle, 0),
    e.weg > 0 ? el("p", "urteil " + (hinten > 0 ? "schlecht" : "gut"), hinten > 0 ? `Du bist ${viele(hinten, "Set", "Sets")} hinter der Schildkröte. Hol sie ein!` : "Du bist vor der Schildkröte. Weiter so!") : "",
    el("div", "ringe", ...da.map(ring)), el("p", "legende farbig", ...["gut", "faellig", "neu", "ruhe"].filter(zahl).map(a => el("span", a, zahl(a) + " " + NAME[a]))));

  // the words you did not know
  await Woerter.bereit; const bank = el("section", "bank"), box = el("dialog", "liste"), teilName = id => TEILE.find(t => t.id === id)?.name || "";
  async function schick(liste) { try { await Handy.share(Woerter.text(liste, teilName)); } catch (x) { if (x?.name !== "AbortError") say("Das Senden hat nicht geklappt."); return; } Woerter.gesendet(liste); zeigBank(); }
  function zeigBank() {
    const W = Woerter.liste(); if (!W) return bank.replaceChildren(el("p", "", "Deine Wörter konnten nicht gelesen werden. Schließ die App und öffne sie noch einmal."));
    const neu = Woerter.neue(), letzte = W.slice(-6).reverse(), SA = Woerter.saetze(), alle = Woerter.alle();
    bank.replaceChildren(el("p", "zahl", el("b", "", String(W.length)), " " + (W.length === 1 ? "Wort" : "Wörter") + (SA.length ? ` und ${viele(SA.length, "Satz", "Sätze")}` : "") + (neu.length ? `, ${neu.length} neu` : "")),
      W.length ? Object.assign(el("p", "chips", ...letzte.map(x => el("span", "", x.w))), { lang: "de" }) : el("p", "hin", "Tippe in einem Teil auf ein Wort, das du nicht kennst. In den Antworten: Tippe zuerst auf „Wort?“. Hier findest du es mit seinem Satz wieder."),
      alle.length ? el("div", "unten", btn("haupt", () => schick(neu.length ? neu : alle), neu.length ? `${neu.length} neue an Claude senden` : "Alle an Claude senden"), btn("", () => { zeigListe(); box.showModal(); Handy.catchBack(true); }, "Alle ansehen")) : "", autom());
  }
  /** Android: the words as a database file go to the folder in OneDrive. OneDrive has to be asked every time, Android does not offer it as a place to save. */
  function autom() {
    if (!Handy.shareWords) return ""; let v = {}; try { v = JSON.parse(Handy.wordsLink()); } catch (x) {}
    let am = 0; try { am = +localStorage.getItem("pruefung.dbgesendet") || 0; } catch (x) {}
    return el("div", "autom", el("p", "", el("b", "", "Lernstand als Datei")), el("p", "hin", "Alle Antworten, Zeiten, Wörter und Sätze kommen als Datei Lernstand-Handy.db in diesen Ordner in OneDrive. Wähle in OneDrive zuerst oben dein privates Konto (Personal), dann den Ordner."), el("p", "ordner", inhalt.ordner || "dein Deutsch-Ordner"),
      btn("", () => { try { localStorage.setItem("pruefung.dbgesendet", Date.now()); } catch (x) {} Handy.shareWords(); }, "An OneDrive senden"), am ? el("p", "hin", "Zuletzt: " + zeit(am)) : "", v.platz ? el("p", v.fehler ? "schlecht" : "gut", v.fehler ? "Die Kopie nach " + v.platz + " hat nicht geklappt." : "Auch kopiert nach " + v.platz) : "");
  }
  /** Android: the learning progress goes to his own private repository by itself. */
  function onlineTeil() {
    if (!Handy.onlineState) return ""; const v = JSON.parse(Handy.onlineState());
    if (v.an) return el("section", "bank", el("p", v.fehler ? "schlecht" : "gut", v.fehler || "Verbunden. Dein Lernstand wird von allein gesendet."), v.zeit ? el("p", "hin", "Zuletzt gesendet: " + zeit(v.zeit)) : "", el("div", "unten", btn("", () => Handy.onlineNow(), "Jetzt senden"), btn("", () => Handy.onlineOff(), "Verbindung trennen")));
    const a = el("a", "knopf", "1. Schlüssel auf GitHub machen"); a.href = "https://github.com/settings/personal-access-tokens/new?name=Pruefung-B2-Handy&description=Lernstand+aus+der+App&target_name=Sai-04021210&expires_in=60&contents=write";
    return el("section", "bank", el("p", "", "Die App schickt deinen Lernstand von allein in deinen privaten Ordner auf GitHub: jedes Tippen, jede Antwort, Punkte, Zeiten, Wörter und Sätze. Deine Stimme wird nie gesendet."), el("p", "hin", "Auf GitHub: Wähle „Only select repositories“ und dann pruefung-b2-daten. Tippe auf „Generate token“ und kopiere den Schlüssel."), el("div", "unten", a, btn("", () => Handy.onlineConnect(), "2. Schlüssel einfügen")));
  }
  const online = el("div", "online"); const zeigOnline = () => { const x = onlineTeil(); online.replaceChildren(...(x ? [el("h2", "", "Online für Claude"), x] : [])); };
  window.wortStand = () => { if (!box.open) zeigBank(); zeigOnline(); };
  function zeigListe() {
    const W = Woerter.alle().reverse(), tag = d => new Date(d + "T12:00").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    box.replaceChildren(el("div", "kopf", el("h2", "", "Meine Wortbank"), btn("", () => box.close(), "Schließen")), ...[...new Set(W.map(x => x.d))].flatMap(d => [el("h3", "", tag(d)), el("ul", "", ...W.filter(x => x.d === d).map(x => {
      const w = el("b", x.w ? "" : "satz", x.w || "Satz"), s = el("span", ""), wort = x.w || x.x || "", wo = wort ? x.s.indexOf(wort) : -1; if (wo < 0) s.append(x.s); else s.append(x.s.slice(0, wo), el("mark", "", wort), x.s.slice(wo + wort.length));
      const b = btn("weg", () => { x.w ? Woerter.weg(x.w) : Woerter.wegSatz(x.s); zeigListe(); zeigBank(); }, "✕"); b.setAttribute("aria-label", (x.w || "Satz") + " entfernen");
      return el("li", "", el("div", "", w, s, x.a ? el("small", "", "Aufgabe: " + x.a) : "", el("small", "", teilName(x.p) + (x.g ? ", gesendet" : ""))), b);
    }))]), W.length ? "" : el("p", "", "Noch keine Wörter."));
  }
  box.addEventListener("close", () => Handy.catchBack(false)); window.handyBack = () => box.close(); document.body.append(box); zeigBank(); zeigOnline();
  Protokoll.seite("start"); Protokoll.folge("start"); Protokoll.log("ziel", { sets: e.t, sollSets: e.z.t, runden: e.r, sollRunden: e.z.r, tempo: e.tempo, setsGesamt: e.testsDa, mix: e.z.mix });

  main.replaceChildren(
    el("div", "kopf", el("h1", "", "Prüfung B2"), el("p", "", tage > 1 ? "noch " + tage + " Tage" : tage === 1 ? "morgen" : tage === 0 ? "Heute. Viel Erfolg!" : "")),
    neueDatei, zuletzt, tage > 0 && da.length ? panel : "", tage > 0 && da.length ? el("h2", "", "Bis zur Prüfung") : "", tage > 0 && da.length ? stand : "",
    el("h2", "", "Meine Wortbank"), bank, online,
    ...[...new Set(TEILE.map(t => t.g))].flatMap(g => [Object.assign(el("h2", "", g), { lang: "de" }), el("div", "reihe", ...L.filter(x => x.t.g === g).map(kachel))]),
    da.length < L.length ? el("p", "hin", "Ein paar Teile fehlen. Öffne einmal die neue Inhaltsdatei.") : "",
    el("h2", "", "Deine Dateien"),
    el("div", "unten", btn("", () => Handy.openFile(), "Datei öffnen (Inhalte oder Antworten)"), btn("", () => Handy.saveFile(), "Meine Antworten als Datei speichern"), btn("", () => Handy.checkForUpdates(), "Nach Updates suchen")),
    el("p", "hin", "Version " + Handy.version()));

  // the clock goes on while the app stays open
  let stunde = Ziel.jetzt().getHours(); const weiter = () => { if (!document.hidden && Ziel.jetzt().getHours() !== stunde) location.reload(); }; document.addEventListener("visibilitychange", weiter); setInterval(weiter, 60000);

  function gruss() {
    const f = el("div", "farben", ...TEILE.map(t => { const i = el("i"); i.style.background = t.hell; return i; }));
    const seite = el("div", "gruss", f, el("h1", "", "Prüfung B2"), el("p", "", "Alle Teile der Prüfung in einer App. Sie braucht einmal deine Inhaltsdatei: die Übungen, die Spiele und die Aufnahmen."),
      btn("weiter", () => Handy.openFile(), el("span", "", el("b", "", "Inhaltsdatei öffnen"), el("small", "", "Pruefung-B2-Inhalt.zip"))),
      el("p", "hin", "Kopiere die Datei zuerst auf dieses Gerät. Sie bleibt hier, auch nach einem Update."));
    main.replaceChildren(seite); Handy.willkommen?.(seite);
  }
})();
