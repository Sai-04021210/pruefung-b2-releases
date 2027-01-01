// Only in the iPad and iPhone version: does in Safari what the Kotlin part does on Android (window.Handy), and gives out the
// content and the answers (window.Quelle). The content is not on the web page: the user opens the ZIP once, and it stays here.
"use strict";
(() => {
  const VERSION = "1.11.0", STAND = "pruefung.stand.", INHALT = "pruefung.inhalt", LAGER = "pruefung-inhalt-";
  const TEIL = "(?:" + ["lesen-teil-1", "lesen-teil-2", "lesen-teil-3", "lesen-teil-4", "lesen-und-schreiben", "sprachbausteine-teil-2", "hoeren-teil-1", "hoeren-teil-2", "hoeren-teil-3", "hoeren-teil-4", "hoeren-und-schreiben", "forumsbeitrag", "sprechen-teil-1", "sprechen-teil-2", "sprechen-teil-3"].join("|") + ")";
  const SB = "sprachbausteine-teil-1", WEB = document.currentScript.src.replace(/ipad\.js.*/, "");
  const ERLAUBT = new RegExp("^(teile\\.json|" + SB + "/(briefe\\.json|audio/marken\\.json|audio/(brief|lehrer)/[A-Za-z0-9_-]{1,40}\\.mp3)|" + TEIL + "/((data|def|karten|welt)\\.js|[a-z0-9]{1,20}\\.mp3|a/[A-Za-z0-9_-]{1,40}\\.json))$"), NUR = new RegExp("^(" + TEIL + "|" + SB + "|woerter)$");
  const MAX_DATEIEN = 800, MAX_BYTES = 300 * 1024 * 1024, MAX_ANTWORTEN = 20 * 1024 * 1024, VERSUCHE = 6, SKRIPTE = ["data.js", "def.js", "karten.js", "welt.js"];
  const NICHTS = "Diese Datei gehört nicht zu Prüfung B2, oder sie ist nicht vollständig. Es wurde nichts geändert.";
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const ding = x => !!x && typeof x === "object" && !Array.isArray(x);

  /* ---------- content and answers come from the iPad, not from the web ---------- */
  const lager = async () => { const name = localStorage.getItem(INHALT); return name && await caches.has(name) ? name : null; };   // set only when every file is there
  const inhalt = async pfad => { const name = ERLAUBT.test(pfad) && await lager(); return name && await (await caches.open(name)).match(WEB + pfad) || new Response("", { status: 404 }); };
  window.Quelle = {
    inhalt,
    async stand(id) { const t = localStorage.getItem(STAND + id); return t === null ? new Response("", { status: 404 }) : new Response(t); },
    async script(pfad) { const r = await inhalt(pfad); if (!r.ok) throw Error(pfad); return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: "text/javascript;charset=utf-8" })); },
  };

  /* ---------- the ZIP file ---------- */
  /** The whole file at once. Safari sometimes fails to read a chosen file, so it gets more than one try. */
  async function lesen(datei) {
    for (let versuch = 1; ; versuch++) try { return new Uint8Array(await datei.arrayBuffer()); } catch (e) { if (versuch >= VERSUCHE) throw e; console.warn("read again:", e); await new Promise(r => setTimeout(r, 200 * versuch)); }
  }
  /** The files in a ZIP, as [name, function that gives the bytes]. The list is at the end, so a file that was cut off is refused. */
  function zipLesen(alles) {
    const v = new DataView(alles.buffer), text = (a, n) => new TextDecoder().decode(alles.subarray(a, a + n)), aus = [];
    let e = alles.length - 22; const vorne = Math.max(0, alles.length - 65557); while (e >= vorne && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < vorne || e < 0) throw Error("no end of the ZIP");
    for (let i = 0, zahl = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); i < zahl; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw Error("broken list in the ZIP");
      const n = v.getUint16(p + 28, true), x = { name: text(p + 46, n), art: v.getUint16(p + 10, true), klein: v.getUint32(p + 20, true), gross: v.getUint32(p + 24, true), kopf: v.getUint32(p + 42, true) };
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (ERLAUBT.test(x.name)) aus.push(x);   // folders and what macOS adds are left out
    }
    if (aus.length > MAX_DATEIEN || aus.reduce((s, x) => s + x.gross, 0) > MAX_BYTES) throw Error("too large");
    return aus.map(x => [x.name, async () => {
      if (v.getUint32(x.kopf, true) !== 0x04034b50) throw Error("broken file in the ZIP");
      const a = x.kopf + 30 + v.getUint16(x.kopf + 26, true) + v.getUint16(x.kopf + 28, true), roh = alles.subarray(a, a + x.klein);
      const b = x.art === 0 ? roh : x.art === 8 ? new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()) : null;
      if (b?.length !== x.gross) throw Error("incomplete: " + x.name);
      return b;
    }]);
  }
  /** Writes next to the present content. Only when everything is there does the new content take over. */
  async function inhaltLaden(alles, melde) {
    const dateien = zipLesen(alles), namen = new Set(dateien.map(x => x[0])), liste = dateien.find(([n]) => n === "teile.json"); if (!liste) throw Error("no teile.json");
    const d = JSON.parse(new TextDecoder().decode(await liste[1]())), ids = Object.keys(d.teile || {});
    if (d.format !== "pruefung-inhalt" || !ids.length || ids.some(id => !NUR.test(id) || (id === SB ? ["briefe.json"] : SKRIPTE).some(s => !namen.has(id + "/" + s)))) throw Error("not our content");
    if (await lager() && !confirm("Neue Inhalte laden? Die Übungen und Aufnahmen auf diesem Gerät werden durch die Datei ersetzt. Deine Antworten bleiben.")) return false;
    const name = LAGER + String(Date.now()).padStart(15, "0"), neu = await caches.open(name), ART = { json: "application/json", mp3: "audio/mpeg", js: "text/javascript" };
    try {
      let n = 0; for (const [pfad, hol] of dateien) { await neu.put(WEB + pfad, new Response(await hol(), { headers: { "content-type": ART[pfad.split(".").pop()] } })); melde(++n + " von " + dateien.length + " Dateien"); }
      localStorage.setItem(INHALT, name);
    } catch (e) { await caches.delete(name); throw e; }
    for (const k of await caches.keys()) if (k.startsWith(LAGER) && k !== name) await caches.delete(k);
    await navigator.storage?.persist?.(); return true;
  }

  /* ---------- saved answers ---------- */
  const alleAntworten = () => { const teile = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(STAND)) teile[k.slice(STAND.length)] = JSON.parse(localStorage.getItem(k)); } return teile; };
  function antwortenLaden(t) {
    let d = JSON.parse(t.replace(/^\uFEFF/, "")); if (ding(d) && ding(d.erg)) d = { format: "pruefung-antworten", teile: { [SB]: d } };   // a file from the Sprachbausteine app
    const ids = ding(d) && d.format === "pruefung-antworten" && ding(d.teile) ? Object.keys(d.teile) : [];
    if (!ids.length || ids.some(id => !NUR.test(id) || !ding(d.teile[id]) || (id === "woerter" ? !Array.isArray(d.teile[id].woerter) : !ding(d.teile[id][id === SB ? "erg" : "ans"])))) throw Error("no answers");
    if (!confirm("Diese Antworten laden? Sie ersetzen die Antworten auf diesem Gerät in " + ids.length + (ids.length === 1 ? " Teil." : " Teilen."))) return false;
    const vorher = ids.map(id => [id, localStorage.getItem(STAND + id)]);
    window.gesperrt = true;   // the open page must not save its old answers over the new ones
    try { for (const id of ids) localStorage.setItem(STAND + id, JSON.stringify(d.teile[id])); }
    catch (e) { for (const [id, alt] of vorher) alt === null ? localStorage.removeItem(STAND + id) : localStorage.setItem(STAND + id, alt); window.gesperrt = false; throw e; }
    return true;
  }
  async function geoeffnet(datei) {
    const box = el("dialog"), p = el("p", "", "Einen Moment …"); box.append(el("h2", "", "Die Datei wird gelesen"), p); box.id = "laden"; box.addEventListener("cancel", e => e.preventDefault());
    document.body.append(box); box.showModal();
    try {
      if (datei.size > MAX_BYTES) throw Error("too large");
      const alles = await lesen(datei), zip = alles[0] === 80 && alles[1] === 75;   // PK
      if (!zip && datei.size > MAX_ANTWORTEN) throw Error("too large");
      if (zip ? await inhaltLaden(alles, t => p.textContent = t) : antwortenLaden(new TextDecoder().decode(alles))) return location.reload();
    } catch (e) { console.warn("file:", e); alert(e?.name === "QuotaExceededError" ? "Auf diesem Gerät ist nicht genug Platz. Es wurde nichts geändert." : e?.name === "NotReadableError" ? "Die Datei konnte nicht gelesen werden. Bitte versuch es noch einmal." : NICHTS); }
    box.remove();
  }

  /* ---------- new versions: loaded in the background, used on the first page only ---------- */
  let dienst = null, gewollt = false;
  function wechseln() {
    if (!navigator.serviceWorker.controller) return;   // the first visit: there is nothing old to replace
    if (!dienst?.waiting || gewollt || !document.querySelector("#start") || document.querySelector("dialog[open],#datei")) return;
    gewollt = true; dienst.waiting.postMessage("jetzt");
  }
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (gewollt) location.reload(); });
    addEventListener("load", async () => {
      try { dienst = await navigator.serviceWorker.register(WEB + "sw.js"); } catch (e) { return console.warn("offline:", e); }
      const warte = () => dienst.installing?.addEventListener("statechange", e => { if (e.target.state === "installed") wechseln(); });
      dienst.addEventListener("updatefound", warte); warte(); wechseln();
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { wechseln(); dienst?.update().catch(() => {}); } });
  }

  let wach = null, soll = false;
  window.Handy = {
    geraet: "iPad", version: () => VERSION, tap() {}, catchBack() {},
    save(id, t) { try { localStorage.setItem(STAND + id, t); } catch (e) { console.warn("save:", e); window.saveFailed?.(); } },
    async copy(t) { await navigator.clipboard.writeText(t); return true; },
    async share(text) { if (navigator.share) return navigator.share({ text }); await navigator.clipboard.writeText(text); window.say?.("Kopiert."); },
    async awake(an) { soll = an; try { if (an && !wach) { const w = await navigator.wakeLock?.request("screen"); if (!w) return; if (!soll) return void w.release(); wach = w; w.addEventListener("release", () => { if (wach === w) wach = null; }); } else if (!an && wach) { const w = wach; wach = null; await w.release(); } } catch (e) { console.warn("awake:", e); } },
    openFile() {
      const i = el("input"); i.type = "file"; i.accept = ".zip,.json,application/zip,application/json"; i.id = "datei"; i.hidden = true;
      i.onchange = () => { const f = i.files[0]; i.remove(); if (f) geoeffnet(f); }; i.oncancel = () => i.remove(); document.querySelector("#datei")?.remove(); document.body.append(i); i.click();
    },
    async saveFile() {
      const teile = alleAntworten(); if (!Object.keys(teile).length) return say("Es gibt noch keine Antworten.");
      const f = new File([JSON.stringify({ format: "pruefung-antworten", teile })], "Pruefung-B2-Antworten.json", { type: "application/json" });
      try {
        if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
        const a = el("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      } catch (e) { if (e?.name !== "AbortError") { console.warn("share:", e); say("Das Speichern hat nicht geklappt."); } }
    },
    async checkForUpdates() {
      try { await dienst.update(); say(dienst.installing || dienst.waiting ? "Die neue Version wird geladen." : "Du hast die neueste Version."); wechseln(); } catch (e) { console.warn("update:", e); say("Dafür brauchst du Internet."); }
    },
    /** In a Safari tab the content would be saved in the wrong place: the icon has its own storage. */
    willkommen(seite) {
      if (navigator.standalone !== false || matchMedia("(display-mode: standalone)").matches) return;
      const ol = el("ol"); for (const t of ["Tippe in Safari auf „Teilen“ (das Viereck mit dem Pfeil).", "Tippe auf „Zum Home-Bildschirm“.", "Öffne das neue Symbol „Prüfung B2“. Dort lädst du einmal deine Inhaltsdatei."]) ol.append(el("li", "", t));
      seite.replaceChildren(seite.firstChild, el("h1", "", "Leg die App zuerst auf den Home-Bildschirm"), ol);
    },
  };
})();
