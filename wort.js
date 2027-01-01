// The word bank: tap a German word, and it is kept with its sentence. On an answer button a tap is an answer, so there:
// switch on "Wort?" and tap the word, or hold the word, or tap it after the answer.
// Loaded on every page. On the first page only the list is used. No meanings yet, it only collects.
"use strict";
window.Woerter = (() => {
  const ID = "woerter", H = window.Handy, BASIS = document.currentScript.src.replace(/wort\.js.*/, ""), netz = window.fetch.bind(window), HALTEN = 430, WEIT = 10, MAX = 5000;
  const SB = /\/sb\//.test(location.pathname), teil = SB ? "sprachbausteine-teil-1" : new URLSearchParams(location.search).get("t") || "";
  const T = { wort: "Wort speichern", satz: "Ganzen Satz speichern", satzDa: "Satz gespeichert", satzNeu: "Satz gespeichert", da: "Steht in deiner Wortbank", weg: "Entfernen", neu: n => `Gespeichert. ${n} ${n === 1 ? "Wort" : "Wörter"}` };
  let L = null, S_ = [], runde = [];   // the words, the whole sentences, and what is new in this round
  const heute = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const bereit = (async () => {
    const r = await (window.Quelle ? Quelle.stand(ID) : netz(BASIS + "fortschritt/" + ID + ".json"));
    if (r.ok) { const d = await r.json(); S_ = d.saetze || []; L = d.woerter; let sauber = false; for (const x of L) { const neu = x.s.replace(/^AB Geschäftsführung.*?TOP \d+(?=\p{Lu})/u, "").replace(/^\d+ · /, ""); if (neu !== x.s) { x.s = neu; sauber = true; } } if (sauber) sichern(); } else if (r.status === 404) L = []; else throw Error("words " + r.status);   // never write an empty list over one that could not be read
  })().catch(e => console.error("word bank:", e));
  const sichern = () => { if (!window.gesperrt) H.save(ID, JSON.stringify({ woerter: L, saetze: S_ })); };
  const finde = w => L.find(x => x.w.toLowerCase() === w.toLowerCase());
  function dazu(w, satz, a) { const x = finde(w); if (x) return x; if (L.length >= MAX) return null; const y = { w, s: satz, p: teil, d: heute() }; if (a) y.a = a; L.push(y); runde.push(w); sichern(); return y; }
  function weg(w) { L = L.filter(x => x.w.toLowerCase() !== w.toLowerCase()); sichern(); }

  const findeSatz = s => S_.find(x => x.s === s);
  function dazuSatz(s, w, a) { if (findeSatz(s) || S_.length >= MAX) return; const y = { s, x: w, p: teil, d: heute() }; if (a) y.a = a; S_.push(y); runde.push(s.length > 60 ? s.slice(0, 58) + " …" : s); sichern(); }
  function wegSatz(s) { S_ = S_.filter(x => x.s !== s); sichern(); }

  /* ---------- which word is under the finger ---------- */
  const WORT = /[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*/gu, TUT = "button,a,input,textarea,select,summary,label,audio,[role=button],[data-s]" + (SB ? ",.w,.fragt" : "");
  function unter(x, y) {
    const e = document.elementFromPoint(x, y); if (!e || !e.closest("main")) return null;
    const drin = (r, m) => x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m, r = document.createRange(), gang = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; n = gang.nextNode();) {
      if (!n.data.trim()) continue; r.selectNodeContents(n); if (![...r.getClientRects()].some(q => drin(q, 4))) continue;
      for (const m of n.data.matchAll(WORT)) { if (m[0].length < 2) continue; r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = [...r.getClientRects()].find(q => drin(q, 4)); if (q) return { w: m[0], n, i: m.index, e: n.parentElement, r: q }; }
    }
    return null;
  }
  const text_ = e => !e.closest("svg,nav,.ingame .g-top");   // every text in the app is German; not the words inside a drawing
  /* The whole sentence around a word. A gap becomes ___, a line break ends a sentence, "z. B." and "18. Mai" do not. */
  const LUECKE = ".luecke,.gap,.gapin,input,select", KURZ = /(?:^|[\s(])(?:\p{L}|\d{1,2}|bzw|ca|Nr|Dr|Prof|Str|usw|evtl|inkl|exkl|Tel|Abs|Mio|Mrd|vgl|ggf|max|min|zzgl|bzgl|Art|Std|Min|Sek)\.\s*$/u;
  const teiler = window.Intl?.Segmenter ? new Intl.Segmenter("de", { granularity: "sentence" }) : null;
  function lies(e, n, i) {   // the text of e, and where the word stands in it
    let t = "", ort = -1; const geh = k => {
      if (k.nodeType === 3) { if (k === n) ort = t.length + i; t += k.data; return; }
      if (k.nodeType !== 1 || k.matches("svg,audio,script,style,.wb,s") && !k.contains(n)) return;   // <s> = a wrong answer that was crossed out
      if (k.tagName === "B" && !k.contains(n) && /^[a-jx]$/.test(k.textContent.trim()) && k.closest("button")) return;   // the letter of an answer
      if (k !== e && k.matches(LUECKE)) { if (k.contains(n)) k.childNodes.forEach(geh); else t += /\p{L}{2,}/u.test(k.textContent) ? k.textContent : "___"; return; }
      if (k.tagName === "BR") { t += "\n"; return; }
      const block = k !== e && !/^(inline|contents)/.test(getComputedStyle(k).display); if (block) t += "\n"; k.childNodes.forEach(geh); if (block) t += "\n";
    }; geh(e); return [t, ort];
  }
  const glatt = t => t.replace(/\(?\b\d+\)?\s*_{2,}/g, "___").replace(/\s+/g, " ").replace(/^[\s=•–-]+/, "").replace(/^\d+ · /, "").trim();
  function satz(f) {
    let e = f.e; while (e.parentElement && !e.matches("button,li,p,main") && /^(inline|contents)$/.test(getComputedStyle(e).display)) e = e.parentElement;
    let [t, ort] = lies(e, f.n, f.i || 0); if (ort < 0) ort = Math.max(0, t.indexOf(f.w));
    const von = t.lastIndexOf("\n", ort - 1) + 1, bis = t.indexOf("\n", ort); t = t.slice(von, bis < 0 ? undefined : bis); ort -= von;
    const roh = teiler ? [...teiler.segment(t)].map(x => x.segment) : t.match(/[^.!?]+[.!?]*\s*|[.!?]+\s*/g) || [t], teile = [];
    for (const x of roh) teile.length && KURZ.test(teile.at(-1)) ? teile[teile.length - 1] += x : teile.push(x);
    let p = 0; for (const x of teile) { if (ort < p + x.length) return glatt(x).slice(0, 500); p += x.length; }
    return glatt(t).slice(0, 500);
  }
  /** For a word on an answer: the task it belongs to, because the answer alone is no context. */
  function aufgabe(f) {
    const b = f.e.closest("button"); if (!b) return "";
    const hier = SB && document.querySelector(".luecke.hier"); if (hier) return glatt(lies(hier.closest(".s") || hier.parentElement)[0]).slice(0, 400);
    const box = b.closest(".item,.g-card,#task"); if (!box) return "";
    const nr = box.querySelector(".q")?.textContent.match(/Lücke\s+(\d+)/)?.[1];   // the sentence with this gap
    if (nr) { const m = [...document.querySelectorAll("main mark")].find(m => RegExp("^\\s*" + nr + "\\s*_").test(m.textContent)); if (m) return satz({ w: nr, n: document.createTreeWalker(m, NodeFilter.SHOW_TEXT).nextNode(), i: 0, e: m }); }
    const k = (box.querySelector(".q") || box).cloneNode(true); k.querySelectorAll("button,svg,audio,.fb,.play,.dots").forEach(x => x.remove()); k.querySelectorAll("p,div,h2,h3,li,br").forEach(x => x.after(" ")); return glatt(k.textContent).slice(0, 400);
  }

  /* ---------- the bubble ---------- */
  let blase = null, zeit = 0;
  const zu = () => { clearTimeout(zeit); blase?.remove(); blase = null; };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const knopf = (c, t, f) => { const b = el("button", c, t); b.type = "button"; b.onclick = f; return b; };
  function fertig(text) { if (!blase) return; blase.replaceChildren(el("p", "wb-ok", text)); clearTimeout(zeit); zeit = setTimeout(zu, 1300); }
  async function frag(f) {
    await bereit; if (!L) return; zu(); const m = document.querySelector("#msg"); if (m) m.hidden = true; const s = satz(f), r = f.r, b = blase = el("div", "wb"); b.setAttribute("role", "dialog"); b.setAttribute("aria-label", f.w);
    const wort = el("b", "", f.w), a = aufgabe(f), kurz = s.split(" ").length < 4 && a.split(" ").length > 3, voll = kurz ? a : s, ganz = voll.split(" ").length > 2; wort.lang = "de"; b.append(wort);
    if (ganz) { const q = el("q", "", voll); q.lang = "de"; b.append(q); }
    const tasten = el("div", "wb-tasten"), tipp = () => { try { H.tap?.(1); } catch (e) {} }, ok = (k, t) => { k.replaceWith(el("p", "wb-ok", "✓ " + t)); clearTimeout(zeit); zeit = setTimeout(zu, tasten.querySelector("button") ? 3500 : 1300); };
    if (finde(f.w)) tasten.append(el("span", "", T.da), knopf("wb-weg", T.weg, () => { weg(f.w); zu(); }));
    else { const k = knopf("wb-ja", T.wort, () => { tipp(); if (dazu(f.w, s, a)) ok(k, T.neu(L.length)); }); tasten.append(k); }
    if (ganz) { if (findeSatz(voll)) tasten.append(el("p", "wb-ok", "✓ " + T.satzDa)); else { const k = knopf("wb-satz", T.satz, () => { tipp(); dazuSatz(voll, f.w, kurz ? "" : a); ok(k, T.satzNeu); }); tasten.append(k); } }
    b.append(tasten);
    document.body.append(b);
    const h = b.offsetHeight, w = b.offsetWidth, oben = r.top - h - 10 > 6 ? r.top - h - 10 : Math.min(innerHeight - h - 8, r.bottom + 10);
    b.style.top = oben + "px"; b.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; zeit = setTimeout(zu, 12000);
  }

  /* ---------- tap and hold ---------- */
  let halt = 0, start = null, schluck = false, modus = false, zuletzt = 0;
  const WEITER = ".wb,.wb-mod,nav,header,.steps,.next,.go,.g-x,.g-play,[data-act],[data-play],input,textarea,select,audio,#player,#wort";   // these work as always, also when "Wort?" is on
  const schalter = knopf("wb-mod", "Wort?", () => stelle(!modus));
  function stelle(an) { modus = an; schalter.textContent = an ? "Fertig" : "Wort?"; schalter.setAttribute("aria-pressed", an); schalter.setAttribute("aria-label", an ? "Fertig, wieder antworten" : "Ein Wort merken"); document.body.classList.toggle("wb-an", an); zu(); if (an) einmal("pruefung.wortmodus", "Tippe auf ein Wort, auch in den Antworten. Dann tippe auf „Fertig“."); }
  const einmal = (k, t) => { try { if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); } catch (e) { return; } window.say?.(t); };
  /** In a game the switch stands in the bar at the top, everywhere else at the edge of the screen. */
  function setze() { const bar = document.querySelector(".ingame .g-top"), ort = bar || document.body; if (schalter.parentNode !== ort) bar ? bar.insertBefore(schalter, bar.lastElementChild) : ort.append(schalter); }
  const los = () => { clearTimeout(halt); halt = 0; };
  function anmelden() {
    addEventListener("pointerdown", e => {
      schluck = false; los(); if (e.target.closest?.(".wb")) return; start = { x: e.clientX, y: e.clientY }; if (e.button || e.target.closest?.("input,textarea,select")) return;
      halt = setTimeout(() => { const f = unter(start.x, start.y); if (!f) return; schluck = true; try { H.tap?.(0); } catch (e) {} frag(f); }, HALTEN);
    }, true);
    addEventListener("pointermove", e => { if (halt && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > WEIT) los(); }, true);
    for (const n of ["pointerup", "pointercancel"]) addEventListener(n, los, true);
    // an answered option is switched off and gets no click: a tap on it can only mean the word
    addEventListener("pointerup", e => {
      if (schluck || !start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > WEIT) return;
      const b = document.elementFromPoint(e.clientX, e.clientY)?.closest("button:disabled"), f = b && unter(e.clientX, e.clientY); if (f) { zuletzt = Date.now(); frag(f); }
    }, true);
    addEventListener("scroll", () => { los(); if (blase && !blase.querySelector(".wb-ok")) zu(); }, true);
    addEventListener("contextmenu", e => { if (!e.target.closest?.("input,textarea,a")) e.preventDefault(); });
    addEventListener("click", e => {
      if (e.target.closest?.(".wb")) return;
      if (schluck) { schluck = false; e.preventDefault(); e.stopImmediatePropagation(); return; }   // the finger was held: this is not an answer
      if (Date.now() - zuletzt < 400) return e.stopPropagation();
      if (modus && e.isTrusted && e.target.closest?.("main") && !e.target.closest(WEITER)) { e.preventDefault(); e.stopImmediatePropagation(); const f = unter(e.clientX, e.clientY); f ? frag(f) : zu(); return; }   // nothing is answered while "Wort?" is on
      if (modus && e.isTrusted && e.target.closest?.("nav,header,.steps,.next,.go,.g-x") && !e.target.closest(".wb-mod")) stelle(false);
      const offen = !!blase; zu(); if (!e.isTrusted || !e.clientX && !e.clientY) return;
      if (e.target.closest?.(TUT) && !e.target.matches(".g-sheet")) return;
      const f = unter(e.clientX, e.clientY); if (f && text_(f.e) && !f.e.closest(TUT)) { e.stopPropagation(); frag(f); }
      else if (offen) e.stopPropagation();
    }, true);
    // Sprachbausteine Teil 1 already explains the words of its letters: the same question stands below the explanation
    if (SB) addEventListener("DOMContentLoaded", () => { const box = document.querySelector("#wort"); new MutationObserver(async () => {
      const w = document.querySelector(".w.an"); if (box.hidden || !w || box.querySelector(".wb-ja,.wb-da")) return; await bereit; const m = w.textContent.match(WORT)?.[0]; if (!L || !m || box.querySelector(".wb-ja,.wb-da")) return;
      if (finde(m)) return void box.append(el("p", "wb-da", "✓ " + T.da)); const s = satz({ w: m, e: w }), b = knopf("wb-ja", T.wort, () => { if (dazu(m, s)) b.replaceWith(el("p", "wb-da", "✓ " + T.neu(L.length))); }); box.append(b); if (!findeSatz(s)) { const c = knopf("wb-satz", T.satz, () => { dazuSatz(s, m); c.replaceWith(el("p", "wb-da", "✓ " + T.satzNeu)); }); box.append(c); }
    }).observe(box, { childList: true, attributes: true, attributeFilter: ["hidden"] }); });
    // said once: how it works
    const tipp = () => einmal("pruefung.worttipp2", "Wort nicht bekannt? Tippe darauf. In den Antworten: Tippe zuerst auf „Wort?“.");
    addEventListener("load", () => setTimeout(tipp, 1800));
    stelle(false); addEventListener("DOMContentLoaded", () => { setze(); new MutationObserver(setze).observe(document.querySelector("main"), { childList: true, subtree: true }); new MutationObserver(setze).observe(document.body, { attributes: true, attributeFilter: ["class"] }); });
  }
  /* ---------- the end of a round: the words of this round, and the copy for the computer ---------- */
  function ende(e) {
    if (runde.length) { const d = el("div", "heuteziel fertig wb-runde"), p = el("p", "wb-chips"); p.lang = "de"; p.append(...runde.map(w => el("span", "", w))); d.append(el("span", "", "Neu in deiner Wortbank"), p); (e.querySelector(".go") || e.lastElementChild).before(d); runde = []; }
    try { H.copyWords?.(); } catch (x) { console.warn(x); }
  }
  if (H && !document.querySelector("#start")) addEventListener("DOMContentLoaded", () => new MutationObserver(() => { const e = document.querySelector(SB ? ".schluss:not([data-wb])" : ".end:not([data-wb])"); if (e) { e.dataset.wb = 1; ende(e); } }).observe(document.querySelector("main"), { childList: true, subtree: true }));
  if (H && !document.querySelector("#start")) anmelden();

  /* ---------- for the first page ---------- */
  const text = (liste, name) => { const zeile = (x, i) => `${i + 1}. ${x.w ? x.w + " – " : ""}„${x.s}“${x.a ? " [Aufgabe: " + x.a + "]" : ""} (${name(x.p)}, ${x.d.split("-").reverse().join(".")})`, w = liste.filter(x => x.w), s = liste.filter(x => !x.w);
    return [w.length && "Meine unbekannten Wörter aus der App Prüfung B2 (" + w.length + "):\n" + w.map(zeile).join("\n"), s.length && "Meine Sätze aus der App Prüfung B2 (" + s.length + "):\n" + s.map(zeile).join("\n")].filter(Boolean).join("\n\n"); };
  return { bereit, liste: () => L, saetze: () => S_, alle: () => [...(L || []), ...S_], weg, wegSatz, text, neue: () => [...(L || []), ...S_].filter(x => !x.g), gesendet(liste) { for (const x of liste) x.g = 1; sichern(); } };
})();
