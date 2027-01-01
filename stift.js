// The pen: what is drawn with the S Pen (or Apple Pencil) stays on the page. The pen draws, the finger scrolls and taps as always;
// a short tap with the pen is a tap too. Lines are kept for each task, tied to the paragraph they were drawn on.
"use strict";
(() => {
  const ORT = "pruefung.striche", MAXZ = 400000, TAPP = 9, NS = "http://www.w3.org/2000/svg", BLOCK = "p,li,h2,h3,td,.q,.s,.pill,.opt,.item,button,.txt,.papier,.how,main", sb = /\/sb\//.test(location.pathname);
  const NICHT = "input,textarea,select,audio,nav,header,.steps,.wb,.wb-mod,.stift,.g-sheet,.neben,#player,#fuss,dialog";
  const stift = e => e.pointerType === "pen" || window.STIFT_PROBE && e.pointerType === "touch";   // the probe is for bau/test/stift.py
  let alle = {}; try { alle = JSON.parse(localStorage.getItem(ORT)) || {}; } catch (e) { console.warn(e); }
  let linie = null, radier = false, geschluckt = 0, warte = 0, sauber = 0, schluessel = "";

  /** Which task is on the screen. Nothing in the games: there the pen swipes like a finger. */
  function seite() {
    if (document.body.classList.contains("ingame")) return "";
    if (sb) { const b = document.querySelector("section.blatt[id^='b-']"); return b ? "sb|" + b.id : ""; }
    const p = window.MAC?.api?.state().pos; if (!p || p.step === "train" || p.step === "today") return "";
    return [new URLSearchParams(location.search).get("t"), p.set, p.step, p.step === "exam" ? 0 : p.i].join("|");
  }
  /** A name for a paragraph that stays the same when the page is drawn again: its text, in the letters (where gaps get filled) its place. */
  const text = e => { if (e.tagName === "MAIN") return "MAIN|"; if (sb) return e.tagName + "|#" + [...document.querySelectorAll("main " + e.tagName)].indexOf(e); let h = 0; for (const c of e.textContent.replace(/\s+/g, " ").trim().slice(0, 60)) h = (h * 31 + c.codePointAt(0)) | 0; return e.tagName + "|" + h; };
  const gleiche = k => k === "MAIN|" ? [document.querySelector("main")] : [...document.querySelectorAll("main " + k.split("|")[0])].filter(e => text(e) === k);

  const svg = document.createElementNS(NS, "svg"); svg.id = "striche"; svg.setAttribute("aria-hidden", "true");
  const weg = P => P.length < 2 ? "" : "M" + P[0] + P.slice(1).map((p, i) => { const q = P[i + 2]; return q ? `Q${p} ${(p[0] + q[0]) / 2},${(p[1] + q[1]) / 2}` : "L" + p; }).join("");
  const pfad = d => { const e = document.createElementNS(NS, "path"); e.setAttribute("d", d); return e; };
  /** The points of a kept line, where its paragraph is now. */
  function lage(s) { const e = gleiche(s.k)[s.n]; if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; const f = r.width / s.b, P = []; for (let i = 0; i < s.p.length; i += 2) P.push([Math.round(r.left + scrollX + s.p[i] * f), Math.round(r.top + scrollY + s.p[i + 1] * f)]); return P; }
  function male() {
    warte = 0; const k = seite(), L = alle[k] || []; if (k !== schluessel) { schluessel = k; radier = false; }
    svg.setAttribute("width", document.documentElement.clientWidth); svg.setAttribute("height", 1); svg.replaceChildren(...L.map(s => { const P = lage(s); return P ? pfad(weg(P)) : null; }).filter(Boolean));
    if (linie) svg.append(linie.e); leiste(L.length);
  }
  const neu = () => { warte ||= requestAnimationFrame(male); };
  function sichern() {
    for (const k in alle) if (!alle[k].length) delete alle[k];
    let t = JSON.stringify(alle); while (t.length > MAXZ) { delete alle[Object.keys(alle)[0]]; t = JSON.stringify(alle); }   // the oldest task first
    try { localStorage.setItem(ORT, t); } catch (e) { console.warn("pen:", e); }
  }

  /* ---------- the small bar: only when there are lines ---------- */
  const knopf = (t, name, f) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-label", name); b.onclick = f; return b; };
  const bar = document.createElement("div"); bar.className = "stift"; bar.hidden = true;
  const gummi = knopf("Radierer", "Radierer", () => { radier = !radier; male(); });
  bar.append(knopf("↶", "Letzten Strich zurücknehmen", () => { alle[seite()]?.pop(); sichern(); male(); }), gummi, knopf("Alles weg", "Alle Striche auf dieser Seite löschen", () => { delete alle[seite()]; sichern(); male(); }));
  function leiste(n) { bar.hidden = !n; if (!n) radier = false; gummi.setAttribute("aria-pressed", radier); document.body.classList.toggle("radiert", radier); }

  /* ---------- drawing ---------- */
  function radiere(x, y) { const k = seite(), L = alle[k] || [], n = L.length; alle[k] = L.filter(s => !lage(s)?.some(([a, b], i, P) => { const q = P[i + 1] || [a, b]; const l = Math.hypot(q[0] - a, q[1] - b) || 1, t = Math.max(0, Math.min(1, ((x - a) * (q[0] - a) + (y - b) * (q[1] - b)) / (l * l))); return Math.hypot(a + t * (q[0] - a) - x, b + t * (q[1] - b) - y) < 14; })); if (alle[k].length !== n) { sichern(); neu(); } }
  addEventListener("pointerdown", e => {
    geschluckt = 0;   // a new touch: its click counts again
    if (!stift(e) || !e.isPrimary || !e.target.closest?.("main") || e.target.closest(NICHT) || !seite()) return;
    const weiche = radier || !!(e.buttons & 34) || e.button === 5;   // the button on the pen, or its other end
    linie = { id: e.pointerId, ziel: e.target, P: [[e.pageX, e.pageY]], weiche, e: pfad("") }; if (!weiche) svg.append(linie.e);
  }, true);
  addEventListener("pointermove", e => {
    if (!linie || e.pointerId !== linie.id) return;
    for (const c of e.getCoalescedEvents?.() || [e]) { const x = Math.round(c.pageX * 10) / 10, y = Math.round(c.pageY * 10) / 10, l = linie.P.at(-1); if (Math.hypot(x - l[0], y - l[1]) >= 1.5) { linie.P.push([x, y]); if (linie.weiche) radiere(x, y); } }
    if (!linie.weiche) linie.e.setAttribute("d", weg(linie.P));
  }, true);
  const fertig = e => {
    if (!linie || e.pointerId !== linie.id) return; const { P, ziel, weiche, e: z } = linie; linie = null; z.remove();
    const X = P.map(p => p[0]), Y = P.map(p => p[1]), gross = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)); if (gross < TAPP) return neu();   // a tap
    geschluckt = e.timeStamp; if (weiche) return neu();
    // tied to the paragraph under the middle of the line, so a line across a whole article stays there too
    const mitte = document.elementFromPoint((Math.min(...X) + Math.max(...X)) / 2 - scrollX, (Math.min(...Y) + Math.max(...Y)) / 2 - scrollY), b = (mitte?.closest("main") ? mitte : ziel).closest(BLOCK), r = b.getBoundingClientRect(), t = text(b), k = seite(); if (!k || !r.width) return neu();
    const s = { k: t, n: Math.max(0, gleiche(t).indexOf(b)), b: Math.round(r.width), p: P.flatMap(p => [Math.round(p[0] - scrollX - r.left), Math.round(p[1] - scrollY - r.top)]) };
    const L = alle[k] || []; delete alle[k]; alle[k] = [...L, s]; sichern(); window.Protokoll?.log("strich", { wo: k, txt: b.textContent.replace(/\s+/g, " ").trim().slice(0, 80) }); male();
  };
  addEventListener("pointerup", fertig, true); addEventListener("pointercancel", fertig, true);
  addEventListener("touchmove", e => { if (linie && e.cancelable) e.preventDefault(); }, { passive: false, capture: true });   // the page must not scroll under the pen
  addEventListener("contextmenu", e => { if (linie || e.pointerType === "pen") e.preventDefault(); }, true);
  addEventListener("click", e => {
    if (geschluckt && e.timeStamp - geschluckt < 350 && !e.target.closest?.(".stift")) { e.preventDefault(); e.stopImmediatePropagation(); return; }   // a line over an answer is no answer
    if (e.target.closest?.("[data-act=xstart],[data-act=xagain]")) { delete alle[seite()]; sichern(); }   // the set once more: a clean page
  }, true);

  addEventListener("DOMContentLoaded", () => {
    document.body.append(svg, bar); const o = new MutationObserver(neu); o.observe(document.querySelector("main"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] }); o.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    addEventListener("resize", neu); document.fonts?.ready.then(neu); neu();
  });
})();
