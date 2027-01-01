// Only in the Android app and the iPad version (ipad/): joins the pages to the phone and shows one exercise at a time.
// Loaded before app.js; without the phone it does nothing.
"use strict";
if (window.Handy) {
  const root = document.documentElement; root.classList.add("handy");
  // app.js talks to the Mac app through window.ipc; here the same messages go to Android
  window.ipc = { postMessage(text) { const m = JSON.parse(text); if (m.c === "save" && !window.handyGesperrt) Handy.save(m.s); } };

  const IPAD = Handy.geraet === "iPad";   // it cannot vibrate

  /* ---------- sound and vibration ---------- */
  const LIGHT = 0, MEDIUM = 1, HEAVY = 2;
  const wahl = Object.assign({ ton: true, vib: true }, (() => { try { return JSON.parse(localStorage.getItem("handy")); } catch { return {}; } })());
  const fuehl = k => { if (wahl.vib) Handy.tap(k); };
  let audio = null;
  function klang(...notes) {   // [start in s, pitch in Hz]
    if (!wahl.ton) return;
    try { audio ||= new AudioContext(); audio.resume(); } catch (e) { console.warn("Ton:", e); return; }
    for (const [at, hz] of notes) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = "triangle"; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .16);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .18);
    }
  }
  // each right answer in a row sounds a little higher
  const gut = () => { const h = 2 ** (Math.min(window.serie || 0, 12) / 12); fuehl(MEDIUM); klang([0, 523 * h], [.09, 698 * h]); }, schlecht = () => { fuehl(HEAVY); klang([0, 220], [.12, 180]); };
  window.handyTon = ok => ok ? gut() : schlecht();

  /* ---------- one exercise at a time ---------- */
  let schritt = null;
  const deckt = n => n && n.offsetWidth > innerWidth / 2 ? n.offsetHeight : 0;   // on a wide iPad the answers stand beside the letter and cover nothing
  const offen = () => view === "heute" ? schritt : opt.brief ? "b-" + opt.brief : null;
  const plan = () => $$(".plan li:not([hidden])").map(li => ({ li, id: $("button", li).dataset.ziel, ok: li.classList.contains("ok"), name: $("b", li).textContent }));
  window.handyZu = id => { schritt = id; stop(); ordnen(); scrollTo(0, 0); blick(); };

  /** Shows what belongs on the screen now. Can run at any time; it changes only what is different. */
  function ordnen() {
    if (typeof S !== "object" || !$("#fuss")) return;
    if (schritt && view === "heute" && !document.getElementById(schritt)) schritt = null;
    const id = offen(), P = plan(), i = P.findIndex(p => p.id === id), naechste = P.find(p => !p.ok);
    const spielt = training.spielt(); root.classList.toggle("tief", !!id || spielt); root.classList.toggle("anders", view !== "heute");
    $$("section.blatt").forEach(s => { s.classList.toggle("jetzt", s.id === id); if (s.api) { s.classList.toggle("geloest", !s.api.W); dock(s); } });
    P.forEach(p => p.li.classList.toggle("naechste", p === naechste));
    if ($("#ende")) $("#ende").hidden = !!id || dayState(today) !== 2;
    text($("#wo"), spielt ? "Training" : !id ? "" : i < 0 ? "Übung" : P[i].name); if (P.length) text($("#rest"), i >= 0 ? i + 1 + " von " + P.length : P.filter(p => p.ok).length + " von " + P.length + " fertig");
    // when this exercise is done, one button leads to the next
    const sec = $("section.jetzt"), fertig = i >= 0 && P[i].ok && !$(".sagt:not([hidden]) .go", sec);
    $("#fuss").hidden = !fertig;
    if (fertig) text($("#weiter"), naechste ? "Weiter: " + naechste.name : "Fertig für heute");
    const d = $("section.jetzt:not(.geloest) .neben"); root.style.setProperty("--dock", deckt(d) + "px");
    zurueckAn();
  }
  const text = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };

  /** The answers stay at the bottom of the screen, below the letter. */
  function dock(s) {
    if (!s.api.W) return;
    const n = $(".neben", s);
    if (!$(".griff", n)) {
      const b = btn("griff", "", () => n.classList.toggle("klein")); b.append(el("b"), el("span")); n.prepend(b);
      new ResizeObserver(() => { if (s.isConnected && s.classList.contains("jetzt")) root.style.setProperty("--dock", deckt(n) + "px"); }).observe(n);
    }
    const alle = $$(".luecke", s), voll = alle.filter(x => x.classList.contains("voll")).length, hier = alle.findIndex(x => x.classList.contains("hier"));
    text($(".griff b", n), "Lücke " + (hier + 1) + " von " + alle.length); text($(".griff span", n), voll === alle.length ? "Alle voll" : voll + " gefüllt");
    s.classList.toggle("alles", voll === alle.length);
  }
  /** Brings the gap you are answering into the free space above the answers. */
  function blick() {
    const g = $("section.jetzt:not(.geloest) .luecke.hier"); if (!g) return;
    const r = g.getBoundingClientRect(), oben = 56, unten = innerHeight - deckt($("section.jetzt .neben"));
    if (r.top < oben + 50 || r.bottom > unten - 50) scrollBy({ top: r.top - oben - (unten - oben) * .4, behavior: "smooth" });
  }

  /* ---------- Back closes what is on top ---------- */
  let gefangen = null;
  function zurueckAn() { const an = !!$("dialog[open]") || !$("#wort").hidden || view !== HOME || training.spielt(); if (an !== gefangen) Handy.catchBack(gefangen = an); }
  function hoch() { stop(); if (opt.brief) go("alle", { f: opt.f }); else if (schritt && view === "heute") { schritt = null; ordnen(); scrollTo(0, 0); } else go(HOME); }
  window.handyBack = () => { const d = $("dialog[open]"); if (d) d.close(); else if (!$("#wort").hidden) closeWord(); else hoch(); ordnen(); };

  /* ---------- the first start: the letters are still missing ---------- */
  window.ohneInhalt = () => {
    root.classList.add("leer");
    $("#main").replaceChildren(el("div", "seite willkommen", el("h1", "", "Willkommen"),
      el("p", "", "Die Briefe und Aufnahmen sind nicht in der App, weil sie privat sind. Öffne jetzt einmal die Datei „Sprachbausteine-Inhalt.zip“. Danach bleibt alles auf dem " + (IPAD ? "iPad" : "Handy") + "."),
      btn("go", "Datei auswählen", () => Handy.openFile())));
    if (IPAD) Handy.willkommen($(".willkommen"));
  };

  document.addEventListener("DOMContentLoaded", () => {
    const row = (name, small, fn) => { const b = btn("", "", () => { box.close(); fn(); }); b.append(el("b", "", name), el("small", "", small)); return b; };
    const schalter = (k, name) => { const i = el("input"); i.type = "checkbox"; i.checked = wahl[k]; i.onchange = () => { wahl[k] = i.checked; localStorage.setItem("handy", JSON.stringify(wahl)); if (i.checked) gut(); }; return el("label", "", el("b", "", name), i); };
    const box = el("dialog", "", el("h2", "", "Mehr"), schalter("ton", "Töne bei richtig und falsch"), ...(IPAD ? [] : [schalter("vib", "Vibration")]),
      row("Nach Updates suchen", "Du hast Version " + Handy.version(), () => Handy.checkForUpdates()),
      row("Datei öffnen", "Briefe (ZIP) oder gesicherten Fortschritt laden", () => Handy.openFile()),
      row("Fortschritt sichern", "Als Datei speichern", () => { if (!S) return say("Lade zuerst die Briefe."); save(true); Handy.saveFile(); }),
      btn("b", "Schließen", () => box.close()));
    box.id = "mehr"; box.addEventListener("close", zurueckAn); document.body.append(box);
    const zurueck = btn("", "", hoch), mehr = btn("", "Mehr", () => { box.showModal(); zurueckAn(); }), weiter = btn("go", "", () => { const n = plan().find(p => !p.ok); if (n) handyZu(n.id); else hoch(); });
    zurueck.id = "zurueck"; zurueck.setAttribute("aria-label", "Zurück"); mehr.id = "mehrBtn"; weiter.id = "weiter";
    const wo = el("b"), fuss = el("div", "", weiter); wo.id = "wo"; fuss.id = "fuss"; fuss.hidden = true;
    // the phone has its own sections: rounds, today's letters, all letters, rules
    const nav = $("#top nav"), tr = btn("", "Training", () => go("training")); tr.dataset.go = "training"; nav.prepend(tr); $("[data-go=heute]", nav).textContent = "Briefe"; $("[data-go=alle]", nav).textContent = "Liste"; $("[data-go=fehler]", nav).remove();
    $("#top").prepend(zurueck, wo); $("#top").append(mehr); document.body.append(fuss);
    new MutationObserver(ordnen).observe($("#main"), { childList: true, subtree: true });
  });

  document.addEventListener("click", e => {
    ordnen(); setTimeout(zurueckAn);   // the word card opens after this
    if (e.target.closest(".tage") && !e.target.closest(".tage.auf button")) $(".tage").classList.toggle("auf");
    const b = e.target.closest("button"); if (!b) return;
    if (b.closest(".spiel .antworten")) return;   // the round itself knows whether it was right
    if (b.closest(".antworten")) return b.classList.contains("schlecht") ? schlecht() : gut();
    if (b.matches(".tun .go") && $(".jetzt.geloest")) { const r = last(offen().slice(2)); scrollTo(0, 0); return r.p === Object.keys(D.briefe[offen().slice(2)].luecken).length ? gut() : fuehl(MEDIUM); }
    fuehl(LIGHT);
    if (b.matches(".unten .b") && $(".jetzt:not(.geloest)")) scrollTo(0, 0);
    if (b.matches(".luecke")) $(".jetzt .neben")?.classList.remove("klein");
    if (b.matches(".luecke, .neben button:not(.griff)")) requestAnimationFrame(blick);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && typeof S === "object") { aud.pause(); save(true); } });
}
