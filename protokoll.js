// The diary: what was practised, when, for how long, and every answer. Android keeps it and sends it to the learner's own private place
// (see Online.kt), only after he connected it. Without that, and on the iPad, nothing is written.
"use strict";
window.Protokoll = (() => {
  const H = window.Handy, netz = window.fetch.bind(window), BASIS = document.currentScript.src.replace(/protokoll\.js.*/, ""), AUS = ["pos", "due", "day", "tempo", "loop", "zoom"], TIEF = 3, LANG = 600;
  const an = !!H?.log, letzte = {};
  function log(e, d) { if (!an) return; try { H.log(JSON.stringify({ t: Date.now(), e, ...d })); } catch (x) { console.warn("log:", x); } }
  const ding = x => x && typeof x === "object" && !Array.isArray(x), text = x => JSON.stringify(x) ?? "";
  const ohne = x => { if (!ding(x)) return x; const { d, ...rest } = x; return rest; };   // d = a text that is still being written
  const kurz = x => { const s = text(x); return s.length > LANG ? s.slice(0, LANG) + " …" : x; };
  /** What is different, as {"ans.set1.words:0": {…}}. Lists that only grew show their new part. */
  function neues(alt, neu, pfad = [], aus = {}) {
    for (const k of Object.keys(neu)) {
      const a = alt?.[k], b = neu[k], p = [...pfad, k]; if (!pfad.length && AUS.includes(k) || p[0] === "offen" && k === "t" || text(ohne(a)) === text(ohne(b))) continue;
      if (ding(b) && p.length < TIEF) neues(ding(a) ? a : {}, b, p, aus);
      else aus[p.join(".")] = kurz(Array.isArray(b) && Array.isArray(a) && b.length > a.length && text(b.slice(0, a.length)) === text(a) ? b.slice(a.length) : ohne(b));
    }
    return aus;
  }
  /** Call with the saved text of a part, before the first change with nothing. */
  async function stand(id, neu) {
    if (!an) return;
    try {
      letzte[id] ??= netz(BASIS + "fortschritt/" + id + ".json").then(r => r.ok ? r.json() : {}).catch(() => ({}));
      if (!neu) return void await letzte[id];
      const b = JSON.parse(neu), war = letzte[id]; letzte[id] = Promise.resolve(b);
      const c = neues(await war, b); if (Object.keys(c).length) log("antwort", { p: id, c });
    } catch (x) { console.warn("log:", x); }
  }
  /** Time on a page. */
  function seite(p, mehr) { const von = Date.now(); log("seite", { p, ...mehr }); addEventListener("pagehide", () => log("weg", { p, sek: Math.round((Date.now() - von) / 1000) })); }

  /* ---------- every touch, from opening to closing. Only inside this app. ---------- */
  let teil = "", wo = () => "", karte = "", sheet = "", unten = null, rollT = 0;
  const wort = (e, n = 80) => (e?.getAttribute?.("aria-label") || e?.innerText || e?.textContent || "").replace(/\s+/g, " ").trim().slice(0, n);
  const ART = [["wort", ".wb"], ["wortknopf", ".wb-mod"], ["antwort", ".ans button,.opts button,.opt,.pill,[data-x],[data-w],[data-s],[data-ord],.tiles button,.kasten button,.wahl button"], ["weiter", ".next,.go,[data-act=next]"], ["ton", ".play,[data-play],.ton,audio"], ["menue", "nav,header,.steps"], ["knopf", "button,a,select,summary"], ["feld", "input,textarea"]];
  function beruehrt(e, x) {
    const z = e.target.closest ? e.target : e.target.parentElement, art = ART.find(([, q]) => z?.closest(q))?.[0] || "text", k = z?.closest("button,a,select,input,textarea,[data-s],[role=button]") || z;
    log(x.weit ? "wisch" : "tipp", { p: teil, was: art, txt: k?.matches?.("main,body,html") ? "" : k?.matches?.("input,textarea,select") ? "" : wort(k), wo: wo(), x: Math.round(e.clientX), y: Math.round(e.clientY), ms: Math.round(e.timeStamp - x.t), ...(x.weit ? { dx: Math.round(e.clientX - x.x), dy: Math.round(e.clientY - x.y) } : {}) });
  }
  /** Which card of a round is on the screen, and what came out. */
  function spiel() {
    const c = document.querySelector(".ingame .g-card"), s = document.querySelector(".ingame .g-sheet:not([hidden])"), k = c && !s ? wort(c, 160) : karte, h = s ? wort(s.querySelector(".g-head") || s, 160) : "";
    if (c && !s && k !== karte) log("karte", { p: teil, txt: k }); if (h && h !== sheet) log("ergebnis", { p: teil, txt: h, karte: karte.slice(0, 80) }); karte = c ? k : ""; sheet = h;
  }
  /** Starts on every page. [ort] tells which set, step and task is open. */
  function folge(p, ort) {
    if (!an) return; teil = p; if (ort) wo = () => { try { return ort() || ""; } catch (e) { return ""; } };
    addEventListener("pointerdown", e => { unten = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, true);
    addEventListener("pointerup", e => { if (!unten || !e.isTrusted) return; const u = unten; unten = null; beruehrt(e, { ...u, weit: Math.hypot(e.clientX - u.x, e.clientY - u.y) > 12 }); }, true);
    addEventListener("pointercancel", () => { unten = null; }, true);   // the page is scrolling: see below
    addEventListener("scroll", () => { clearTimeout(rollT); rollT = setTimeout(() => log("roll", { p: teil, y: Math.round(scrollY), von: Math.round(document.documentElement.scrollHeight - innerHeight) }), 400); }, { passive: true });
    document.addEventListener("change", e => { const f = e.target; if (f.matches?.("input,textarea,select")) log("eingabe", { p: teil, txt: String(f.value).slice(0, LANG), wo: wo() }); }, true);
    document.addEventListener("visibilitychange", () => log(document.hidden ? "weggeschaut" : "wieder-da", { p: teil }));
    addEventListener("DOMContentLoaded", () => { let w = 0; new MutationObserver(() => { clearTimeout(w); w = setTimeout(spiel, 30); }).observe(document.querySelector("main"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); });
  }
  /** A player for recordings. */
  function ton(a) { if (an) for (const [e, w] of [["play", "an"], ["pause", "aus"], ["ended", "ende"]]) a.addEventListener(e, () => /^data:/.test(a.src) || log("ton", { p: teil, wie: w, bei: Math.round(a.currentTime * 10) / 10, wo: wo() })); }
  return { an, log, stand, seite, neues, folge, ton };
})();
