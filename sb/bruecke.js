// Sprachbausteine Teil 1 is its own set of pages (taken from the Sprachbausteine app by bau/engine.py).
// This file comes first and joins them to this app: content, answers, voice, and the way back to all parts.
"use strict";
(() => {
  const ID = "sprachbausteine-teil-1", H = window.Handy, zuAllen = () => location.replace("../index.html");
  const Q = window.Quelle ?? { inhalt: p => netz("../inhalt/" + p), stand: id => netz("../fortschritt/" + id + ".json") };
  const netz = window.fetch.bind(window), EIGEN = /^(briefe\.json|audio\/marken\.json|audio\/(brief|lehrer)\/[A-Za-z0-9_-]{1,40}\.mp3)$/;
  window.fetch = (was, ...r) => was === "fortschritt.json" ? Q.stand(ID) : typeof was === "string" && EIGEN.test(was) ? Q.inhalt(ID + "/" + was) : netz(was, ...r);

  /* ---------- the back button: first inside these pages, then to all parts ---------- */
  let innen = false, drin = () => {};
  Object.defineProperty(window, "handyBack", { get: () => () => innen ? drin() : zuAllen(), set(f) { drin = f; } });
  Object.defineProperty(window, "ohneInhalt", { get: () => zuAllen, set() {} });

  /* ---------- Safari: German voice, and sound that needs one tap first ---------- */
  let warten = 0, frei = false;
  function sprich(t) {
    if (!window.speechSynthesis) return;
    const war = speechSynthesis.speaking || speechSynthesis.pending; clearTimeout(warten); speechSynthesis.cancel(); if (!voice) pickVoice();
    const u = window.lastSaid = new SpeechSynthesisUtterance(t); u.lang = "de-DE"; u.rate = .9; if (voice) u.voice = voice;
    if (war) warten = setTimeout(() => speechSynthesis.speak(u), 120); else speechSynthesis.speak(u);
  }
  if (H.geraet) document.addEventListener("click", e => { if (frei || !e.target.closest?.(".ton[data-f]") || now) return; frei = true; aud.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAgD4AAIA+AAABAAgAZGF0YQAAAAA="; aud.play().catch(() => {}); }, true);

  const neu = {
    geraet: H.geraet, version: () => H.version(), tap: k => H.tap(k),
    save(t) { if (!window.gesperrt) { H.save(ID, t); window.Protokoll?.stand(ID, t); } },
    catchBack(an) { innen = an; },
    speak: t => H.geraet ? sprich(t) : H.speak(t),
    hush() { if (!H.geraet) return H.hush(); clearTimeout(warten); window.speechSynthesis?.cancel(); },
    openFile: () => H.openFile(), saveFile: () => H.saveFile(), checkForUpdates: () => H.checkForUpdates(),
  };
  try { window.Handy = neu; } catch (e) { console.warn(e); }
  if (window.Handy !== neu) Object.defineProperty(window, "Handy", { value: neu });
  H.catchBack(true); window.Protokoll?.seite(ID); window.Protokoll?.folge(ID, () => [view, opt.brief || "", document.querySelector(".luecke.hier")?.textContent || ""].join("|")); window.Protokoll?.stand(ID);
  document.addEventListener("DOMContentLoaded", () => {
    const b = document.createElement("button"); b.type = "button"; b.id = "alleTeile"; b.setAttribute("aria-label", "Alle Prüfungsteile"); b.onclick = zuAllen; document.querySelector("#top").prepend(b);
    document.querySelector("#top strong").textContent = "Sprachbausteine 1";
    // from the first page: straight to the next new letter
    if (new URLSearchParams(location.search).has("test")) new MutationObserver((l, o) => { if (!document.querySelector(".los")) return; o.disconnect(); const L = order(1); go("alle", { brief: L.find(isNew) || L.slice().sort((a, b) => best(a) - best(b))[0] }); }).observe(document.querySelector("main"), { childList: true, subtree: true });
    // where you stopped: an open letter with answers. ?weiter=1 opens it again
    const ORT = "pruefung.zuletzt", merke = () => { try {
      const f = document.querySelector("section.blatt[id^='b-']"), b = f?.id.slice(2), z = JSON.parse(localStorage.getItem(ORT) || "null"), W = b && S.offen[b], n = W ? Object.keys(W.a).length : 0;
      if (n) localStorage.setItem(ORT, JSON.stringify({ p: ID, brief: b, text: D.briefe[b].titel + ", " + n + (n === 1 ? " Lücke" : " Lücken") + " gefüllt", t: Date.now() }));
      else if (b && !W && z?.p === ID && z.brief === b) localStorage.removeItem(ORT);
    } catch (e) { console.warn("where:", e); } };
    document.addEventListener("click", e => { if (e.target.closest?.("main")) setTimeout(merke, 30); }); addEventListener("pagehide", merke);
    if (new URLSearchParams(location.search).has("weiter")) new MutationObserver((l, o) => { if (!document.querySelector(".los")) return; o.disconnect(); const z = JSON.parse(localStorage.getItem(ORT) || "null"); if (z?.p === ID && D.briefe[z.brief]) go("alle", { brief: z.brief }); }).observe(document.querySelector("main"), { childList: true, subtree: true });
    window.Protokoll?.ton(aud); aud.addEventListener("play", () => H.awake(true)); for (const e of ["pause", "ended"]) aud.addEventListener(e, () => H.awake(false));
  });
})();
