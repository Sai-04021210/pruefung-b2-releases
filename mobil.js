// One part on a phone or iPad: loads its answers and content, saves, and does what the Mac window did (window.MAC).
"use strict";
(async () => {
  const id = new URLSearchParams(location.search).get("t"), teil = TEILE.find(t => t.id === id && !t.seite), $ = s => document.querySelector(s);
  const start = () => location.replace("index.html");
  if (!teil) return start();
  document.title = teil.name;
  let msgT; const say = window.say = t => { const m = $("#msg"); m.textContent = t; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => m.hidden = true, 8000); };
  window.saveFailed = () => say("Deine Antwort konnte nicht gespeichert werden. Ist der Speicher voll?");

  /* ---------- answers ---------- */
  let saving, last;
  const flush = () => { clearTimeout(saving); if (last && !window.gesperrt) { const t = JSON.stringify(last); Handy.save(id, t); Protokoll.stand(id, t); } last = null; };
  Protokoll.seite(id, new URLSearchParams(location.search).has("test") ? { wie: "set" } : new URLSearchParams(location.search).has("weiter") ? { wie: "weiter" } : {}); Protokoll.stand(id);
  Protokoll.folge(id, () => { const p = MAC.api?.state().pos; return !p ? "" : document.body.classList.contains("ingame") ? "runde" : [p.set, p.step, p.i].join("|"); });
  window.MAC = { state: null, flush, save(S) { last = S; clearTimeout(saving); saving = setTimeout(flush, 250); }, ready };
  addEventListener("pagehide", () => { merke(); flush(); });

  /* ---------- where you stopped: the first page offers to go on there ---------- */
  const ORT = "pruefung.zuletzt"; let dabei = false;
  function merke() {
    if (!dabei || !MAC.api || typeof APP === "undefined" && !window.APP) return;
    try {
      const S = MAC.api.state(), { set, step, i } = S.pos, s = APP.sets.find(x => x.id === set), st = APP.steps.find(x => x.id === step), lauf = MAC.api.laeuft();
      if (!s || !st && step !== "exam") return;
      if (step === "exam" && !lauf) { if (S.ans[set]?.exam?.v) { const z = JSON.parse(localStorage.getItem(ORT) || "null"); if (z?.p === id && z.pos.set === set) localStorage.removeItem(ORT); } return; }   // this set is finished
      const n = lauf ? Object.keys(lauf.ans).length : 0, text = s.name.replace(/ · .*/, "") + " · " + (st ? st.label + ", Aufgabe " + (i + 1) : "Ganze Aufgabe, " + n + (n === 1 ? " Antwort" : " Antworten"));
      localStorage.setItem(ORT, JSON.stringify({ p: id, pos: { set, step, i }, lauf, text, t: Date.now() }));
    } catch (e) { console.warn("where:", e); }
  }
  document.addEventListener("click", e => { if (!e.isTrusted || !e.target.closest?.("main") || e.target.closest("nav,.zur,.wb-mod")) return; setTimeout(() => { if (!document.body.classList.contains("ingame") && !["train", "miss", "cheat", "today"].includes(MAC.api?.state().pos.step)) { dabei = true; merke(); } }, 30); });
  document.addEventListener("input", () => { dabei = true; });
  // the diary: where he is, and when a round or an exam set starts and stops
  let war = {}; const schau = () => {
    if (!Protokoll.an || !MAC.api) return; const { set, step, i } = MAC.api.state().pos, spiel = document.body.classList.contains("ingame"), lauf = !!MAC.api.laeuft(), ort = spiel ? "" : [set, step, i].join("|");
    if (spiel !== !!war.spiel) Protokoll.log(spiel ? "runde-start" : "runde-ende", { p: id }); if (lauf !== !!war.lauf) Protokoll.log(lauf ? "set-start" : "set-ende", { p: id, set });
    if (ort && ort !== war.ort) Protokoll.log("ort", { p: id, set, step, i }); war = { spiel, lauf, ort: ort || war.ort };
  };
  document.addEventListener("click", () => setTimeout(schau, 40)); addEventListener("pagehide", schau);
  setInterval(() => { if (!document.hidden) { merke(); schau(); } }, 5000); document.addEventListener("visibilitychange", () => document.hidden && merke());

  /* ---------- Claude is not in this app: the question is copied, so it can be pasted into the Claude app ---------- */
  window.claude = { use: async n => n !== "sample" ? null : async frage => {
    let ok = false; try { ok = await Handy.copy(frage) !== false; } catch (e) { console.warn("copy:", e); }
    throw Object.assign(Error("none"), { info: ok ? "Claude ist nicht in dieser App. Die Frage mit deinem Text ist kopiert: Öffne die Claude-App und füge sie dort ein." : "Claude ist nicht in dieser App. Benutze dafür die App auf deinem Mac." });
  } };

  /* ---------- content: the files of this part, also the recordings ---------- */
  const netz = window.fetch.bind(window), EIGEN = /^(a\/)?[A-Za-z0-9_-]+\.(json|mp3)$/;
  window.fetch = (was, ...r) => typeof was === "string" && EIGEN.test(was) ? Quelle.inhalt(id + "/" + was) : netz(was, ...r);
  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(Error(src)); document.body.append(s); });
  const clips = {};
  new MutationObserver(() => {
    document.querySelectorAll("audio[src$='.mp3']").forEach(async a => {
      const src = a.getAttribute("src"); a.removeAttribute("src"); a.preload = "metadata";
      try { a.src = await (clips[src] ??= fetch(src).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })))); }
      catch (e) { delete clips[src]; say("Diese Aufnahme fehlt in deiner Inhaltsdatei."); }
    });
    const platz = MAC.api && $(".homebody:not(:has(.heuteziel)) .startrow, .end:not(:has(.heuteziel)) .go"), z = platz && Ziel.zeile(teil, MAC.api.state());
    if (z) { const d = document.createElement("div"), p = document.createElement("span"); d.className = "heuteziel" + (z.fertig ? " fertig" : ""); p.textContent = z.text; d.append(p, Ziel.kreise(z.z, z.r, z.t)); platz.matches(".go") ? platz.before(d) : platz.after(d); }
    const nav = $("nav.top:not(:has(.zur))"); if (!nav) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "zur"; b.setAttribute("aria-label", "Alle Prüfungsteile");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>';
    b.onclick = start; nav.prepend(b);
  }).observe($("main"), { childList: true, subtree: true });

  /** The back button of the phone: one step back inside the part, then to all parts. */
  window.handyBack = () => { const b = $("body.ingame .g-x, .end .quiet, .stat .back") || $(".top [data-step=train]:not([aria-current=true])"); b ? b.click() : start(); };
  Handy.catchBack(true);

  /* ---------- sound ---------- */
  function ready(api) {
    MAC.api = api; const au = api.au; Protokoll.ton(au);
    // Safari only plays by itself after the player was started once by a tap
    const frei = () => { document.removeEventListener("click", frei, true); if (!au.paused || au.dataset.s) return; au.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAgD4AAIA+AAABAAgAZGF0YQAAAAA="; au.play().catch(() => {}); };
    document.addEventListener("click", frei, true);
    // the screen stays on while you listen, and the talk waits while you are in another app
    let war = false;
    au.addEventListener("play", () => Handy.awake(true)); for (const e of ["pause", "ended"]) au.addEventListener(e, () => Handy.awake(false));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { flush(); war = !au.paused && !au.ended; if (war) au.pause(); }
      else if (war) { war = false; au.play().catch(() => {}); }
    });
  }

  try {
    const r = await Quelle.stand(id);
    if (r.ok) MAC.state = await r.json(); else if (r.status !== 404) throw Error("answers " + r.status);   // never start empty over answers that could not be read
  } catch (e) { console.error(e); return say("Deine Antworten konnten nicht gelesen werden. Schließ die App und öffne sie noch einmal."); }
  try {
    for (const f of ["data.js", "def.js", "karten.js", "train.js", "welt.js", "app.js"]) {
      if (["train.js", "app.js"].includes(f)) { await script(f); continue; }
      await script(Quelle.script ? await Quelle.script(id + "/" + f) : "inhalt/" + id + "/" + f);
    }
    if (new URLSearchParams(location.search).has("weiter")) {
      const z = JSON.parse(localStorage.getItem(ORT) || "null");
      if (z?.p === id && APP.sets.some(x => x.id === z.pos.set)) { MAC.api.go(z.pos); if (z.lauf && z.pos.step === "exam" && !MAC.api.state().ans[z.pos.set]?.exam?.v) MAC.api.laufe(z.lauf); dabei = true; }
    }
    if (new URLSearchParams(location.search).has("test")) {   // from the first page: straight to the next exam set, at exam speed if the part has that
      MAC.api.go({ step: "today" }); ($("[data-today$='|exam']") || $("[data-today]") || $("[data-step=sets]"))?.click();
    }
  } catch (e) { console.error(e); say("Dieser Teil fehlt in deiner Inhaltsdatei."); setTimeout(start, 2500); }
})();
