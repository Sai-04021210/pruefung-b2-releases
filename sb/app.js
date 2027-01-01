// Sprachbausteine: one set per day until the exam. The letters are in briefe.json, the answers in fortschritt.json.
"use strict";
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
function el(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter(k => k !== null && k !== undefined && k !== ""));
  return e;
}
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const APP = !!window.ipc, tell = m => window.ipc?.postMessage(JSON.stringify(m));
const TEST = location.hash.startsWith("#selbsttest");
const START = "2026-12-27", EXAM = "2027-02-05", DAYS = 40;   // 27 days with new letters, then 13 days at exam speed
const KATS = {
  "K-NS": ["Konnektor, Verb am Ende", "weil dass sobald obwohl bevor falls nachdem"], "K-1": ["Konnektor, Verb direkt danach", "deshalb trotzdem außerdem daher folglich"], "K-0": ["Konnektor, normaler Satz danach", "denn aber sondern und oder"],
  W: ["Fragewort", "ob wann wie warum wer"], P: ["Präposition", "für auf wegen mit trotz bei"], D: ["da-, hier- oder wo-Wort", "dafür hiermit worüber daran wodurch"],
  A: ["Adverb oder Adjektiv", "bereits leider zeitnah sofort besonders"], N: ["Nomen", "Vertrag Anfrage Frist"], V: ["Verb", "benötigen"], Pr: ["Pronomen", "uns sich mir"],
};
const PROOF = {
  lehrer: L => "Lösung aus dem Unterricht" + (L.tag ? " vom " + L.tag : ""), offiziell: L => "Offizielle Lösung" + (L.tag ? ", im Unterricht am " + L.tag : ""),
  claude: () => "Ohne offizielle Lösung. Von Claude gelöst und noch einmal geprüft.", eigen: () => "",
};
const TEILE = window.Handy ? [1] : [1, 2];   // the phone trains only Teil 1; to bring Teil 2 back, change this line
const HOME = window.Handy ? "training" : "heute";   // the phone starts with the training rounds
let D, S, AUD = {}, view = HOME, today, active = null;

/* ---------- dates ---------- */
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const day = s => new Date(s + "T12:00:00");
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const between = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const nr = s => between(START, s) + 1;
const lang = s => day(s).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
const clock = s => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "";
const viele = (n, eins, mehr) => n + " " + (n === 1 ? eins : mehr);

/* ---------- saving ---------- */
let saving;
function save(now) {
  clearTimeout(saving);
  const go = () => { const s = JSON.stringify(S); if (APP) tell({ c: "save", s }); else try { localStorage.setItem("bausteine", s); } catch {} };
  now ? go() : saving = setTimeout(go, 250);
}
window.saveFailed = e => say("Speichern hat nicht geklappt: " + e, 9000);
const fresh = () => ({ v: 1, tage: {}, erg: {}, offen: {}, fehler: {}, quiz: {}, wort: {}, zoom: 1, tempo: 1 });
let sayT;
function say(t, ms = 4500) { const m = $("#msg"); m.textContent = t; m.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => m.hidden = true, ms); }

/* ---------- letters ---------- */
const last = id => S.erg[id]?.at(-1), best = id => Math.max(-1, ...(S.erg[id] || []).map(r => r.p));
const right = (g, a) => !!a && (a === g.a || a === g.auch);
const wordOf = (L, g, k) => (g.opt || L.box)[k];
const NOUN = { vorfeld: "Vorfeld", kurzem: "Kurzem" };
// Is the gap the first word of a sentence? After "Sehr geehrte …," the letter goes on with a small letter.
function big(L, n) {
  let body = false;
  for (const p of L.saetze) {
    if (/^Sehr geehrte/.test(p[0])) { body = false; continue; }
    for (const s of p) { if (s.startsWith("{" + n + "}")) return body; body = true; }
  }
  return false;
}
function shown(L, g, k) {
  let w = wordOf(L, g, k); w = NOUN[w] || w;
  return big(L, g.n) ? w[0].toUpperCase() + w.slice(1) : w;
}
const total = L => L.luecken.length;
const pts = n => String(n / 2).replace(".", ",");

/* ---------- the plan ---------- */
const order = t => D["plan" + t];
const isNew = id => !S.erg[id]?.length;
const allSeen = t => !order(t).some(isNew);   // from then on: old letters at exam speed, without help
function pick(t) {
  const list = order(t), taken = S.tage[today]?.["t" + t] || [];
  const n = list.find(id => isNew(id) && !taken.includes(id));
  if (n) return n;
  return list.filter(id => !taken.includes(id)).sort((a, b) => last(a).p - last(b).p || S.erg[a].length - S.erg[b].length || (last(a).d < last(b).d ? -1 : 1))[0];
}
const begin = id => S.offen[id] = { a: {}, t: 0, h: 0 };
function tag() {
  if (!S.tage[today]) {
    const T = S.tage[today] = { t1: [], t2: [], mini: null, sort: 0, quiz: [] };
    for (const t of TEILE) { const id = pick(t); T["t" + t].push(id); if (!S.offen[id]) begin(id); }
    T.mini = D.mini.find(isNew) || null; if (T.mini && !S.offen[T.mini]) begin(T.mini);
    T.quiz = quizSet();
    save();
  }
  return S.tage[today];
}
const doneOn = (id, d) => (S.erg[id] || []).some(r => r.d === d);
function dayState(d) {
  const T = S.tage[d]; if (!T) return 0;
  const fertig = TEILE.filter(t => T["t" + t].some(id => doneOn(id, d))).length;
  return fertig === TEILE.length ? 2 : fertig ? 1 : 0;
}
const streak = () => { let n = 0, d = dayState(today) === 2 ? today : plus(today, -1); while (dayState(d) === 2) { n++; d = plus(d, -1); } return n; };

/* ---------- old mistakes come back after 1, 3, 7 and 14 days ---------- */
const STEP = [1, 3, 7, 14];
const key = (id, n) => id + "#" + n;
function wrong(id, g, a) { const k = key(id, g.n), f = S.fehler[k] || { n: 0 }; S.fehler[k] = { n: f.n + 1, s: 0, f: plus(today, 1), w: a || f.w }; }
function better(k) { const f = S.fehler[k]; if (!f) return; f.s++; if (f.s >= STEP.length) f.ok = today; else f.f = plus(today, STEP[f.s]); }
const known = k => !!D.briefe[k.split("#")[0]];   // other letters may have been loaded since
const due = () => Object.keys(S.fehler).filter(k => known(k) && !S.fehler[k].ok && S.fehler[k].f <= today).sort((a, b) => S.fehler[a].f < S.fehler[b].f ? -1 : 1);
const openMistakes = () => Object.keys(S.fehler).filter(k => known(k) && !S.fehler[k].ok);
const find = k => { const [id, n] = k.split("#"), L = D.briefe[id]; return { id, L, g: L.luecken.find(g => g.n === +n) }; };

/* ---------- words: a click shows the meaning in simple German ---------- */
const TOKEN = /\{\d+\}|[A-Za-zÄÖÜäöüßéćčñúıž]+(?:-[A-Za-zÄÖÜäöüß]+)*-?|\d+|[^A-Za-zÄÖÜäöüßéćčñúıž\d{]+|\{/g;
function words(text, gap) {
  const f = document.createDocumentFragment();
  for (const t of text.match(TOKEN) || []) {
    if (/^\{\d+\}$/.test(t)) f.append(gap(+t.slice(1, -1)));
    else if (D.form[t] !== undefined) { const s = el("span", "w", t); s.dataset.g = D.form[t]; f.append(s); }
    else f.append(t);
  }
  return f;
}
let voice = null, sayWait;
function pickVoice() {
  const score = v => /premium/i.test(v.name + v.voiceURI) ? 3 : /enhanced|erweitert/i.test(v.name + v.voiceURI) ? 2 : /anna|petra|helena/i.test(v.name) ? 1 : 0;
  voice = speechSynthesis.getVoices().filter(v => v.lang.startsWith("de")).sort((a, b) => score(b) - score(a))[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(t) {
  if (window.Handy) { aud.pause(); return Handy.speak(t); }   // Android has its own voice
  if (!window.speechSynthesis) return;
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  clearTimeout(sayWait); speechSynthesis.cancel(); aud.pause(); if (!voice) pickVoice();
  const u = window.lastSaid = new SpeechSynthesisUtterance(t); u.lang = "de-DE"; u.rate = .9; if (voice) u.voice = voice;
  sayWait = setTimeout(() => speechSynthesis.speak(u), busy ? 120 : 0);   // the Mac drops a sentence that follows a stop at once
}
const closeWord = () => { $("#wort").hidden = true; $$(".w.an, .fragt.an").forEach(x => x.classList.remove("an")); };
function card(at, title, mean, ex) {
  closeWord(); at.classList.add("an");
  const box = $("#wort"), r = at.getBoundingClientRect();
  box.replaceChildren(el("b", "", title), el("span", "", mean), ex ? el("em", "", ex) : "", btn("ton", "Anhören", () => speak(ex || title.replace(/\(.*?\)|…/g, "")))); box.hidden = false;
  box.style.left = Math.max(10, Math.min(scrollX + r.left, scrollX + innerWidth - box.offsetWidth - 14)) + "px";
  box.style.top = scrollY + (r.bottom + box.offsetHeight + 16 > innerHeight ? r.top - box.offsetHeight - 8 : r.bottom + 7) + "px";
}
// a word from the box: meaning and example, otherwise the entry of the word list
function boxWord(at, w) {
  const x = D.wort[w.toLowerCase()], g = D.glossar[D.form[w]];
  if (x) card(at, NOUN[w] || w, ...x); else if (g) card(at, ...g);
}
document.addEventListener("click", e => {
  const w = e.target.closest(".w");
  if (w) card(w, ...D.glossar[w.dataset.g]); else if (!e.target.closest("#wort, .fragt")) closeWord();
});

/* ---------- sound ---------- */
const aud = new Audio(); let now = null, turn = 0;
const row = m => now?.marks.forEach((x, i) => x.el.forEach(e => e?.classList.toggle("liest", i === m)));
// keeps the spoken sentence on the screen, as long as the person has not scrolled away
function follow(m) {
  const e = now.marks[m]?.el[0], seen = e => { const r = e.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight - 70; };
  if (!e) return;
  if (!seen(e) && (!now.last || seen(now.last))) e.scrollIntoView({ block: "center" });
  now.last = e;
}
async function play(file, title, marks, from = 0, until = 0) {
  if (now?.file === file && now.from === from && !now.done) return aud.paused ? aud.play() : aud.pause();
  const me = ++turn; window.speechSynthesis?.cancel(); window.Handy?.hush(); row(-1);
  try {
    if (now?.file !== file) {
      const r = await fetch(file); if (!r.ok) throw 0;
      const url = URL.createObjectURL(await r.blob());
      if (me !== turn) return URL.revokeObjectURL(url);
      if (aud.src) URL.revokeObjectURL(aud.src);
      await new Promise((ok, no) => { aud.onloadedmetadata = ok; aud.onerror = no; aud.src = url; });   // Safari ignores a jump before this
      if (me !== turn) return;
    }
    now = { file, title, marks, from, until }; aud.playbackRate = S.tempo; aud.currentTime = from;
    $("#trk").textContent = title; $("#player").hidden = false; await aud.play();
  } catch (e) { if (me === turn && e?.name !== "AbortError") { stop(); say("Dieses Audio fehlt noch."); } }
  signs();
}
function stop() { turn++; aud.pause(); row(-1); now = null; $("#player").hidden = true; signs(); }
const signs = () => $$(".ton[data-f]").forEach(b => b.classList.toggle("an", !!now && !aud.paused && b.dataset.f === now.file && +b.dataset.v === now.from));
function sound(text, file, title, marks, dark, from = 0, until = 0) { const b = btn("ton" + (dark ? " dunkel" : ""), text, () => play(file, title, marks(), from, until)); b.dataset.f = file; b.dataset.v = from; return b; }
aud.onplay = aud.onpause = () => { $("#play").textContent = aud.paused ? "Weiter" : "Pause"; signs(); };
aud.ontimeupdate = () => {
  if (!now) return;
  const p = aud.duration ? aud.currentTime / aud.duration : 0; $("#pos").value = p; $("#pos").style.setProperty("--p", p * 100 + "%"); $("#time").textContent = clock(aud.currentTime) + " / " + clock(aud.duration);
  let m = -1; now.marks?.forEach((x, i) => { if (x.t <= aud.currentTime + .05) m = i; }); if (m !== now.m) { now.m = m; row(m); follow(m); }
  if (now.until && !now.done && aud.currentTime >= now.until) { if (S.loop) aud.currentTime = now.from; else { now.done = true; aud.pause(); } }
};
aud.onended = () => { if (!now) return; if (S.loop) { aud.currentTime = now.from; aud.play(); } else { now.done = true; row(-1); } };
function setupPlayer() {
  const speed = () => { $("#speed").textContent = String(S.tempo).replace(".", ",") + "×"; aud.playbackRate = S.tempo; };
  $("#play").onclick = () => aud.paused ? aud.play() : aud.pause();
  $("#back").onclick = () => aud.currentTime = Math.max(0, aud.currentTime - 5);
  $("#pos").oninput = e => { if (aud.duration) aud.currentTime = e.target.value * aud.duration; };
  $("#speed").onclick = () => { S.tempo = { 1: .85, .85: .7, .7: 1.2, 1.2: 1 }[S.tempo] || 1; speed(); save(); };
  $("#loop").onclick = () => { S.loop = !S.loop; $("#loop").setAttribute("aria-pressed", S.loop); save(); };
  $("#stop").onclick = stop; $("#loop").setAttribute("aria-pressed", !!S.loop); speed();
}

/* ---------- one letter: read, fill in, check, understand ---------- */
function brief(id, o = {}) {
  const L = D.briefe[id], T1 = !!L.box, W = S.offen[id], R = W ? null : last(id);
  if (!W && !R) { begin(id); return brief(id, o); }
  const sec = el("section", "blatt"), A = W ? W.a : R.a, G = L.luecken; sec.id = "b-" + id;
  let cur = W ? (G.find(g => !A[g.n]) || G[0]).n : 0, hint = 0;
  const examMode = !!L.teil && allSeen(L.teil) && !o.frei;

  // head
  const t = L.teil, idx = t ? order(t).indexOf(id) + 1 : 0;
  sec.append(el("div", "vor", el("span", "zahl", t ? "Teil " + t : "Kurz dazu"), el("h2", "", L.titel),
    el("span", "rechts", t ? "Brief " + idx + " von " + order(t).length : L.reihe), el("p", "wer", (L.sorte ? L.sorte + ". " : "") + L.wer),
    W && T1 && t && !Object.keys(S.erg).length ? el("p", "wer", window.Handy ? "Tippe auf eine Lücke und dann auf ein Wort im Kasten. Tippe auf ein Wort im Brief, dann siehst du die Bedeutung." : "Klick auf ein Wort im Brief, dann siehst du die Bedeutung. Antworten kannst du auch mit den Tasten a bis j.") : null));

  // the letter
  const gaps = {}, sents = [], paper = el("div", "papier");
  const gap = n => {
    const b = btn("luecke", "", () => { if (!W) return jump(n); cur === n && A[n] ? put(n, null) : go(n); });
    gaps[n] = b; return b;
  };
  if (L.betreff) { const x = el("span", "s", "Betreff: ", words(L.betreff, gap)); sents.push({ i: -1, k: 0, el: x }); paper.append(el("p", "betreff", x)); }
  let ul = null;
  L.saetze.forEach((p, i) => {
    if (p[0].startsWith("•")) {
      if (!ul) paper.append(ul = el("ul"));
      const txt = p.join(" ").slice(2);
      if (/\{\d/.test(txt)) { const x = el("span", "s", words(txt, gap)); p.forEach((_, k) => sents.push({ i, k, el: x })); return ul.append(el("li", "satz", x)); }
      const cells = txt.split(" · "), end = cells.length > 1 ? cells.pop() : null;
      return ul.append(el("li", "", el("span", "", words(cells.join(", "), gap)), end ? el("span", "", end) : null));
    }
    ul = null;
    const sign = /freundlich|Freundliche/.test(p[0]) && !/[.!?]$/.test(p[0]) || i > L.saetze.length - 3 && !/[.!?:]$/.test(p.join(""));
    const par = el("p", sign && i < L.saetze.length - 1 ? "eng" : "");
    p.forEach((s, k) => { const x = el("span", "s", words(s, gap)); sents.push({ i, k, el: x }); par.append(x, " "); });
    paper.append(par);
  });

  // right side
  const side = el("div", "neben"), box = el("div", "kasten"), sheet = el("div", "kasten bogen" + (T1 ? "" : " zwei")), help = el("div", "hilfe"), uhr = el("span", "uhr");
  if (T1) {
    const ol = el("ol", "woerter" + (Object.keys(L.box).length > 10 || !L.teil ? " kurz" : ""));
    for (const [k, w] of Object.entries(L.box)) {
      const b = btn(W ? "" : "fragt", "", () => W ? used(k) ? put(used(k), null) : put(cur, k) : boxWord(b, w)); b.dataset.k = k;
      b.append(el("b", "", k), el("span", "", L.teil ? w.toUpperCase() : w), el("small")); ol.append(el("li", "", b));
    }
    box.append(ol);
  } else {
    const ol = el("ol", "wahl");
    for (const g of G) {
      const c = el("div");
      for (const [k, w] of Object.entries(g.opt)) { const b = btn("", "", () => W && put(g.n, A[g.n] === k ? null : k)); b.dataset.k = k; b.append(el("b", "", k), el("span", "", R ? words(w) : w)); c.append(b); }
      const li = el("li", "", el("b", "", String(g.n)), c); li.dataset.n = g.n; ol.append(li);
    }
    box.append(ol);
  }
  const keys = T1 ? Object.keys(L.box) : ["a", "b", "c"];
  sheet.setAttribute("aria-label", "Antwortbogen");
  for (const g of G) {
    const r = el("div", "", el("b", "", String(g.n))); r.dataset.n = g.n;
    for (const k of keys) { const b = btn("", k, () => W && put(g.n, A[g.n] === k ? null : k)); b.dataset.k = k; b.setAttribute("aria-label", "Lücke " + g.n + ", Antwort " + k); r.append(b); }
    sheet.append(r);
  }
  const used = k => +Object.keys(A).find(n => A[n] === k) || 0;
  const go = n => { cur = n; hint = 0; active = api; paint(); };
  function put(n, k) {
    if (T1 && k) for (const m in A) if (A[m] === k) delete A[m];
    k ? A[n] = k : delete A[n];
    active = api; hint = 0;
    const free = G.map(g => g.n).filter(x => !A[x]);
    cur = k ? free.find(x => x > n) || free[0] || n : n;
    asked = false; paint(); save();
  }
  const zeit = () => { uhr.textContent = clock(W.t) + (examMode ? " von 7:00" : ""); uhr.classList.toggle("spaet", examMode && W.t > 420); };

  function paint() {
    for (const g of G) {
      const b = gaps[g.n], a = A[g.n]; b.classList.toggle("voll", !!a || !W); b.classList.toggle("hier", !!W && cur === g.n);
      if (W) { b.textContent = a ? shown(L, g, a) : g.n; b.setAttribute("aria-label", "Lücke " + g.n + (a ? ": " + shown(L, g, a) : ", leer")); continue; }
      const ok = right(g, a); b.classList.add(ok ? "gut" : "schlecht"); b.replaceChildren(...(ok ? [shown(L, g, a)] : [a ? el("s", "", shown(L, g, a)) : "", shown(L, g, g.a)]));
    }
    $$("[data-k]", box).forEach(b => {
      const k = b.dataset.k;
      if (T1) { const n = used(k); b.classList.toggle("weg", !!n); $("small", b).textContent = n || ""; b.classList.toggle("matt", !!W && hint > 2 && !n && !cands(cur).includes(k)); return; }
      const n = +b.closest("li").dataset.n, g = G.find(g => g.n === n); b.setAttribute("aria-pressed", A[n] === k);
      b.classList.toggle("matt", !!W && hint > 2 && n === cur && k === strike(g));
      if (R) { b.classList.toggle("gut", right(g, k)); b.classList.toggle("schlecht", A[n] === k && !right(g, k)); }
    });
    $$("[data-n]", box).forEach(li => li.classList.toggle("hier", !!W && +li.dataset.n === cur));
    $$("[data-n]", sheet).forEach(r => {
      const n = +r.dataset.n, g = G.find(g => g.n === n); r.classList.toggle("hier", !!W && n === cur);
      $$("button", r).forEach(b => { const k = b.dataset.k; b.setAttribute("aria-pressed", A[n] === k); if (R) { b.classList.toggle("gut", right(g, k) && (A[n] === k || k === g.a)); b.classList.toggle("schlecht", A[n] === k && !right(g, k)); } });
    });
    if (W) showHint();
  }
  const cands = n => { const g = G.find(g => g.n === n); return keys.filter(k => (D.kat[L.box[k].toLowerCase()] || []).includes(g.kat)); };
  const strike = g => ["a", "b", "c"].filter(k => !right(g, k)).at(g.n % 2);

  // help in three steps: the way he learned it (drone: verb, neighbours, word)
  const hilfe = btn("b", "Hilfe", () => { if (hint < 3) { hint++; W.h++; active = api; paint(); save(); side.scrollTop = side.scrollHeight; } });
  function showHint() {
    help.hidden = !hint; hilfe.hidden = examMode || !L.teil; hilfe.disabled = hint > 2; hilfe.textContent = hint ? "Mehr Hilfe" : "Hilfe";
    if (!hint) return;
    const g = G.find(g => g.n === cur), out = [];
    if (T1) {
      out.push(el("p", "", el("em", "", "Verb: "), VERB[g.vp](g.verb)));
      if (hint > 1) out.push(el("p", "", el("em", "", "Nachbarn: "), g.sig));
      if (hint > 2) out.push(el("p", "", el("em", "", "Du suchst: "), KATS[g.kat][0] + ". Im Kasten passen dazu nur die dunklen Wörter."));
    } else {
      out.push(el("p", "", el("em", "", "Brief: "), L.sorte + ". " + L.wer));
      if (hint > 1) out.push(el("p", "", el("em", "", "Schau hin: "), g.sig));
      if (hint > 2) out.push(el("p", "", el("em", "", "Falsch: "), "Eine Antwort ist jetzt durchgestrichen."));
    }
    help.replaceChildren(...out);
  }

  // check
  let asked = false;
  const pruef = btn("go", "Prüfen", check);
  function check() {
    const empty = G.filter(g => !A[g.n]).length;
    if (empty && !asked) { asked = true; pruef.textContent = "Trotzdem prüfen"; return say(viele(empty, "Lücke ist", "Lücken sind") + " noch leer. Rate lieber: Für eine falsche Antwort gibt es keinen Abzug.", 7000); }
    $("#msg").hidden = true;
    const p = G.filter(g => right(g, A[g.n])).length;
    for (const g of G) if (L.teil) right(g, A[g.n]) ? better(key(id, g.n)) : wrong(id, g, A[g.n]);
    (S.erg[id] ||= []).push({ d: today, p, t: W.t, h: W.h, a: { ...A } }); delete S.offen[id]; save(true);
    const neu = brief(id, o); sec.replaceWith(neu); refresh(); $(".punkte", neu).scrollIntoView({ block: "start" }); neu.querySelector(".punkte").focus?.({ preventScroll: true });
  }
  if (W) side.append(box, sheet, el("div", "tun", pruef, hilfe, uhr), help); else side.append(box, sheet);
  if (W) zeit();
  sec.append(el("div", "arbeit", paper, side));

  // after checking: reasons, first the wrong ones
  const jump = n => { const li = $(`[data-w="${n}"]`, sec); open(li, true); li.scrollIntoView({ block: "center" }); };
  const open = (li, on) => { $(".text", li).hidden = !on; $(".mehr", li).hidden = on; };
  if (R) {
    const T = AUD.lehrer?.[id], B = AUD.brief?.[id], list = el("ol", "warum");
    const reason = n => $(`[data-w="${n}"]`, list), marksT = letter => T.m.map(([n, t]) => ({ t, el: letter ? [gaps[n], reason(n)] : [reason(n), gaps[n]] }));
    sec.append(el("div", "punkte", el("strong", "", R.p + " von " + total(L) + " richtig"), L.teil ? el("span", "", pts(R.p) + " von " + pts(total(L)) + " Punkten") : null,
      R.t ? el("span", "", clock(R.t) + " Minuten") : null, R.h ? el("span", "", viele(R.h, "Hilfe", "Hilfen")) : null, R.d !== today ? el("span", "", "am " + lang(R.d)) : null));
    for (const g of G) {
      const ok = right(g, A[g.n]), txt = el("div", "text", el("p", "", words(g.grund)), g.falle ? el("p", "", el("b", "", "Falle: "), words(g.falle)) : null);
      if (g.lehrer || T) {
        const at = T?.m.find(([n]) => n === g.n)?.[1], until = T?.m.find(([n, t]) => n !== g.n && t > at)?.[1];
        txt.append(el("p", "lehrer", el("b", "", "Dein Lehrer: "), g.lehrer ? words(g.lehrer + " ") : "", at !== undefined ? sound("Hören", "audio/lehrer/" + id + ".mp3", "Dein Lehrer erklärt: " + L.titel, () => marksT(false), false, at, until) : null));
      }
      const li = el("li", "", el("div", "zeile", el("b", "", String(g.n)), el("span", "wort", shown(L, g, g.a)), g.auch ? el("span", "art", "oder " + shown(L, g, g.auch)) : null,
        ok ? null : el("span", "deins", A[g.n] ? "Du: " + shown(L, g, A[g.n]) : "Du: leer"), g.kat ? el("span", "art", KATS[g.kat][0]) : null, btn("mehr", "Warum?", () => open(li, true))), txt);
      li.dataset.w = g.n; list.append(li); open(li, !ok);
    }
    sec.append(list);
    const tun = el("div", "unten");
    if (B) tun.append(sound("Brief hören", "audio/brief/" + id + ".mp3", L.titel, () => B.m.map(([i, k, t]) => ({ t, el: [sents.find(s => s.i === i && s.k === k)?.el] })), true));
    if (T) tun.append(sound("Dein Lehrer erklärt den Brief, " + clock(T.d) + " Minuten", "audio/lehrer/" + id + ".mp3", "Dein Lehrer erklärt: " + L.titel, () => marksT(true), true));
    tun.append(btn("b", "Noch einmal lösen", () => { begin(id); save(); const n = brief(id, o); sec.replaceWith(n); n.scrollIntoView(); }));
    sec.append(tun, el("p", "quelle", [L.quelle.replace(/, \d+\.\d+\.$/, ""), PROOF[L.nachweis](L)].filter(Boolean).map(x => x.replace(/\.$/, "")).join(". ") + "."));
  }
  const api = {
    sec, W, tick() { W.t++; zeit(); if (W.t % 15 === 0) save(); }, key(e) {
      const k = e.key.toLowerCase();
      if (keys.includes(k)) { used(k) && T1 && used(k) !== cur ? put(cur, k) : put(cur, k); return true; }
      const i = G.findIndex(g => g.n === cur);
      if (["arrowdown", "arrowright"].includes(k)) return go(G[(i + 1) % G.length].n), true;
      if (["arrowup", "arrowleft"].includes(k)) return go(G[(i + G.length - 1) % G.length].n), true;
      if (k === "backspace" || k === "delete") return put(cur, null), true;
      if (k === "enter" && !e.target.closest?.("button")) return check(), true;
      return false;
    },
  };
  sec.api = api; paint(); return sec;
}
const VERB = {
  E1: v => `„${v}“ steht am Ende vom Satzteil, und die Lücke ist am Anfang. Das ist ein Nebensatz.`,
  EM: v => `„${v}“ steht am Ende, aber die Lücke ist in der Mitte. Das Verb hilft hier nicht. Schau auf die Wörter daneben.`,
  P1: v => `„${v}“ kommt direkt nach der Lücke. Die Lücke ist also Position 1.`,
  S: v => `Die Lücke und die Wörter rechts daneben sind zusammen Position 1. Danach kommt „${v}“.`,
  M: v => `„${v}“ steht schon links. Die Lücke ist in der Mitte. Schau auf die Wörter daneben.`,
  0: v => `Nach der Lücke kommt ein normaler Satz: „${v}“ steht auf Position 2.`,
  X: v => v ? `Hier gibt es nur „${v}“, kein Verb auf Position 2. Schau auf die Wörter daneben.` : "In diesem Satzteil gibt es kein Verb. Schau auf die Wörter daneben.",
};
document.addEventListener("click", e => { const s = e.target.closest("section.blatt"); if (s?.api?.W) active = s.api; });
let act = 0;
for (const e of ["pointermove", "pointerdown", "keydown", "wheel", "scroll"]) addEventListener(e, () => act = Date.now(), { passive: true, capture: true });
setInterval(() => {
  if (document.hidden || Date.now() - act > 9e4) return;
  const s = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest("section.blatt"); if (s?.api?.W) s.api.tick();
}, 1000);
document.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && ["+", "=", "-", "0"].includes(e.key)) { S.zoom = e.key === "0" ? 1 : Math.round(10 * Math.min(1.8, Math.max(.7, S.zoom + (e.key === "-" ? -.1 : .1)))) / 10; zoom(); save(); return e.preventDefault(); }
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches("input")) return;
  if (e.key === "Escape") return closeWord();
  if (active?.sec.isConnected && active.W && active.key(e)) e.preventDefault();
});
const zoom = () => tell({ c: "zoom", z: S.zoom });   // the whole page, by the app

/* ---------- warming up: old mistakes ---------- */
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = (L, s, n) => s.replace(/\{(\d+)\}/g, (_, m) => +m === n ? "{" + m + "}" : shown(L, L.luecken.find(g => g.n === +m), L.luecken.find(g => g.n === +m).a));
function mistake(k, next, pos) {
  const { L, g } = find(k), c = el("div", "karte"), f = S.fehler[k], T1 = !!L.box;
  const para = L.betreff?.includes("{" + g.n + "}") ? [L.betreff] : L.saetze.find(p => p.some(s => s.includes("{" + g.n + "}"))), i = para.findIndex(s => s.includes("{" + g.n + "}"));
  const text = para.slice(Math.max(0, i - 1), i + 2).map(s => plain(L, s.replace(/^• /, ""), g.n)).join(" ");
  let opts = Object.keys(g.opt || L.box);
  if (T1) { const rest = shuffle(opts.filter(x => !right(g, x) && x !== f.w)); opts = [g.a, ...(f.w && !right(g, f.w) ? [f.w] : []), ...rest].slice(0, 4).sort(); }
  const slot = el("span", "loch", "\u00a0"), ans = el("div", "antworten"), tell = el("div", "sagt"); tell.hidden = true;
  c.append(el("div", "oben", el("span", "", L.titel), el("span", "", pos)), el("p", "frage", words(text, () => slot)), ans, tell);
  for (const x of opts) {
    const b = btn("", wordOf(L, g, x), () => {
      const ok = right(g, x); $$("button", ans).forEach(q => { q.disabled = true; if (right(g, q.dataset.x)) q.classList.add("gut"); }); if (!ok) b.classList.add("schlecht");
      slot.textContent = shown(L, g, g.a); slot.style.color = "var(--good)"; slot.style.fontWeight = 700;
      if (ok) better(k); else wrong(L.id, g, x); save();
      const w = S.fehler[k], when = w.ok ? "Das sitzt. Dieser Satz kommt nicht mehr." : "Dieser Satz kommt " + (between(today, w.f) === 1 ? "morgen" : "in " + between(today, w.f) + " Tagen") + " noch einmal.";
      tell.append(el("p", "", el("strong", "", ok ? "Richtig. " : "Leider falsch. "), g.grund, !ok && g.falle ? " " + g.falle : ""), el("p", "", when), btn("go", "Weiter", next)); tell.hidden = false; $(".go", tell).focus({ preventScroll: true });
    });
    b.dataset.x = x; ans.append(b);
  }
  return c;
}
function run(host, items, make, end) {
  let i = 0, ok = 0;
  const step = () => { const c = i < items.length ? make(items[i], good => { if (good) ok++; i++; step(); }, i + 1 + " von " + items.length) : end(ok); host.replaceChildren(c); };
  step();
}
/* sorting the ten words into the ten categories */
function sorter(w, next, pos) {
  const cats = D.kat[w.toLowerCase()], c = el("div", "karte"), ans = el("div", "antworten kat"), tell = el("div", "sagt"); tell.hidden = true;
  c.append(el("div", "oben", el("span", "", "Was für ein Wort ist das?"), el("span", "", pos)), el("p", "gross", w.toUpperCase()), ans, tell);
  const now = Object.values(D.briefe[tag().t1[0]].box);   // no example from today's box
  for (const [k, [name, more]] of Object.entries(KATS)) {
    if (k === "V") continue;
    const ex = more.split(" ").filter(x => !now.includes(x)).slice(0, 3).join(", ");
    const b = btn("", "", () => {
      const ok = cats.includes(k); $$("button", ans).forEach(q => { q.disabled = true; if (cats.includes(q.dataset.x)) q.classList.add("gut"); }); if (!ok) b.classList.add("schlecht");
      const q = S.wort[w] ||= [0, 0]; q[ok ? 0 : 1]++; save();
      tell.append(el("p", "", el("strong", "", ok ? "Richtig. " : "Nein. "), cats.length > 1 ? "Dieses Wort kann beides sein: " + cats.map(x => KATS[x][0]).join(" und ") + "." : KATS[cats[0]][0] + "."), el("p", "", el("b", "", (NOUN[w] || w) + ": "), D.wort[w.toLowerCase()][0]), el("p", "beispiel", D.wort[w.toLowerCase()][1]), btn("go", "Weiter", () => next(ok))); tell.hidden = false; $(".go", tell).focus({ preventScroll: true });
    });
    b.append(name, el("small", "", ex)); b.dataset.x = k; ans.append(b);
  }
  return c;
}
/* phrases and prepositions */
function quizSet() {
  const all = [...D.formeln.map((_, i) => "f" + i), ...D.praep.map((_, i) => "p" + i)];
  const rank = k => { const q = S.quiz[k]; return !q ? 1 : q[1] <= today ? 0 : 2; };
  const take = (c, n) => shuffle(all.filter(k => k[0] === c)).sort((a, b) => rank(a) - rank(b) || (S.quiz[a]?.[1] < S.quiz[b]?.[1] ? -1 : 0)).slice(0, n);
  return shuffle([...take("f", 4), ...take("p", 4)]);
}
function quizCard(k, next, pos) {
  const F = k[0] === "f", q = (F ? D.formeln : D.praep)[+k.slice(1)], c = el("div", "karte"), ans = el("div", "antworten"), tell = el("div", "sagt"); tell.hidden = true;
  const opts = shuffle(F ? [q.a, q.b, q.c] : [q.a, ...q.f]);
  c.append(el("div", "oben", el("span", "", F ? "Welches Wort gehört dazu?" : "Welche Präposition?"), el("span", "", pos)), el("p", "gross", F ? q.s : q.s + " …"), F ? el("p", "", "Bedeutung: " + q.m) : "", ans, tell);
  for (const x of opts) {
    const b = btn("", x, () => {
      const ok = x === q.a; $$("button", ans).forEach(z => { z.disabled = true; if (z.textContent === q.a) z.classList.add("gut"); }); if (!ok) b.classList.add("schlecht");
      const s = ok ? Math.min(3, (S.quiz[k]?.[0] ?? -1) + 1) : 0; S.quiz[k] = [s, plus(today, ok ? STEP[s] : 1)]; save();
      tell.append(el("p", "", el("strong", "", ok ? "Richtig. " : "Leider falsch. "), F ? q.s.replace("…", q.a) : q.s.replace(/ \(.*/, "") + " " + q.a + " + " + (q.k === "Akk" ? "Akkusativ" : "Dativ") + ": " + q.b), btn("go", "Weiter", () => next(ok))); tell.hidden = false; $(".go", tell).focus({ preventScroll: true });
    });
    ans.append(b);
  }
  return c;
}

/* ---------- pages ---------- */
// to one exercise of today: scrolls on the Mac, opens its own screen on the phone
const zu = id => window.handyZu ? handyZu(id) : $("#" + id)?.scrollIntoView();
const PAGES = {
  training: () => window.training.seite(),
  heute() {
    const T = tag(), n = nr(today), left = between(today, EXAM), m = el("div");
    const h = el("div", "kopf", el("h1", "", n < 1 ? "Bald geht es los" : !left ? "Heute ist Prüfung. Viel Erfolg!" : left < 0 ? "Die Prüfung ist vorbei" : "Tag " + n + " von " + DAYS),
      el("p", "", lang(today) + (left > 0 ? ". Noch " + viele(left, "Tag", "Tage") + " bis zur Prüfung." : ".") + (left > 0 && allSeen(1) && allSeen(2) ? " Jetzt kommt das Prüfungstempo: alte Briefe, ohne Hilfe." : "")));
    const cal = el("div", "tage"); let month = "", ol;
    for (let i = 0; i < DAYS; i++) {
      const d = plus(START, i), s = dayState(d), b = el(s ? "button" : "span", (s === 2 ? "voll" : s ? "teil" : "") + (d === today ? " jetzt" : ""), String(day(d).getDate()));
      const mo = day(d).toLocaleDateString("de-DE", { month: "long" }); if (mo !== month) { ol = el("ol"); cal.append(el("div", "", el("small", "", month = mo), ol)); }
      b.title = lang(d); if (s) { b.type = "button"; b.onclick = () => go("alle", { tag: d }); } ol.append(el("li", "", b));
    }
    ol.append(el("li", "", el("span", "ziel", "5. Prüfung"))); h.append(cal);
    const plan = el("ol", "plan"); h.append(plan); m.append(h);
    const block = (id, title, small, ok) => { const b = btn("", "", () => zu(id)); b.dataset.ziel = id; b.append(el("b", "", title), el("small", "", small)); const li = el("li", ok ? "ok" : "", b); li.hidden = !!window.Handy && ["warm", "quiz"].includes(id); plan.append(li); };   // on the phone the rounds do this part

    // 1 warming up
    const D1 = T.due ||= due().slice(0, 10), rest = D1.filter(k => S.fehler[k] && !S.fehler[k].ok && S.fehler[k].f <= today);
    const warm = el("section", "blatt"), host = el("div"); warm.id = "warm";
    const sortWords = () => Object.values(D.briefe[T.t1[0]].box), sorting = () => run(host, shuffle(sortWords().slice()), sorter, ok => {
      T.sort = 1; T.sortOk = ok; save(); refresh(); return el("div", "karte", el("p", "", el("strong", "", ok + " von 10 richtig sortiert. "), "Diese zehn Wörter stehen gleich im Kasten von Teil 1."), el("div", "sagt", btn("go", "Zu Teil 1", () => zu("b-" + T.t1[0]))));
    });
    warm.append(el("div", "vor", el("span", "zahl", "Warm werden"), el("h2", "", rest.length ? "Deine Fehler von früher" : "Zehn Wörter sortieren"),
      el("p", "wer", rest.length ? "Diese Sätze waren schwer für dich. Heute klappt es besser." : "Das sind die Wörter für den Brief von heute. Sortieren ist der erste Schritt.")), host);
    if (rest.length) run(host, rest, (k, nx, p) => mistake(k, () => nx(true), p), () => { refresh(); return el("div", "karte", el("p", "", el("strong", "", "Geschafft. "), "Jetzt noch die zehn Wörter für den Brief von heute."), el("div", "sagt", btn("go", "Zehn Wörter sortieren", sorting))); });
    else if (T.sort) host.append(el("div", "karte", el("p", "", el("strong", "", "Fertig. "), (T.sortOk ?? 10) + " von 10 Wörtern waren richtig."), el("div", "sagt", btn("b", "Noch einmal sortieren", sorting)))); else sorting();
    m.append(warm); block("warm", "Warm werden", rest.length ? viele(rest.length, "alter Fehler", "alte Fehler") : "10 Wörter sortieren", !!T.sort && !rest.length);

    // 2 and 3: the letters
    for (const t of TEILE) for (const id of T["t" + t]) { m.append(brief(id)); const r = doneOn(id, today) && last(id); block("b-" + id, "Teil " + t, r ? r.p + " von 6 richtig" : D.briefe[id].titel, !!r); }

    // 4 a short extra
    if (T.mini) { m.append(brief(T.mini)); const r = doneOn(T.mini, today) && last(T.mini); block("b-" + T.mini, "Kurz dazu", r ? r.p + " von " + total(D.briefe[T.mini]) + " richtig" : D.briefe[T.mini].titel, !!r); }
    const q = el("section", "blatt"), qh = el("div"); q.id = "quiz";
    const quiz = () => run(qh, T.quiz, quizCard, ok => { T.quizOk = ok; save(); refresh(); return el("div", "karte", el("p", "", el("strong", "", ok + " von " + T.quiz.length + " richtig. "), "Was falsch war, kommt morgen wieder.")); });
    q.append(el("div", "vor", el("span", "zahl", "Zum Schluss"), el("h2", "", "Acht feste Wendungen"), el("p", "wer", "Vier für die Geschäftsbriefe, vier Verben mit Präposition.")), qh);
    if (T.quizOk === undefined) quiz(); else qh.append(el("div", "karte", el("p", "", el("strong", "", "Fertig. "), T.quizOk + " von " + T.quiz.length + " waren richtig."), el("div", "sagt", btn("b", "Acht neue Wendungen", () => { T.quiz = quizSet(); delete T.quizOk; save(); quiz(); }))));
    m.append(q); block("quiz", "Zum Schluss", "8 feste Wendungen", T.quizOk !== undefined);

    // 5 done
    const end = el("section", "blatt"); end.id = "ende"; m.append(end);
    return m;
  },
  alle(o = {}) {
    const m = el("div", "seite");
    if (o.brief) { m.append(btn("b", "Zurück zur Liste", () => go("alle", { f: o.f }))); m.append(brief(o.brief, { frei: true })); return m; }
    const all = [...order(1), ...order(2), ...D.mini], F = { alle: ["Alle", () => true], 1: ["Teil 1", id => D.briefe[id].teil === 1], 2: ["Teil 2", id => D.briefe[id].teil === 2], 0: ["Kurz", id => !D.briefe[id].teil], neu: ["Noch neu", isNew], rot: ["Mit Fehlern", id => !isNew(id) && last(id).p < total(D.briefe[id])], ton: ["Mit deinem Lehrer", id => AUD.lehrer?.[id]] };
    const f = o.tag ? null : o.f || "alle", show = o.tag ? all.filter(id => doneOn(id, o.tag)) : all.filter(F[f][1]);
    m.append(el("h1", "", o.tag ? lang(o.tag) : "Alle Briefe"), el("p", "", o.tag ? "Das hast du an diesem Tag gelöst." : (TEILE.length > 1 ? "27 Briefe für Teil 1, 27 für Teil 2 und 8 kurze Übungen." : order(1).length + " Briefe für Teil 1.") + " Du kannst jeden Brief immer wieder lösen."));
    const fl = el("div", "filter"); for (const k of TEILE.length > 1 ? ["alle", "1", "2", "0", "neu", "rot", "ton"] : ["alle", "neu", "rot", "ton"]) { const b = btn("", F[k][0], () => go("alle", { f: k })); b.setAttribute("aria-pressed", k === f); fl.append(b); } m.append(fl);
    const ul = el("ul", "liste");
    for (const id of show) {
      const L = D.briefe[id], r = last(id), p = best(id), b = btn("", "", () => go("alle", { brief: id, f: f || "alle" }));
      b.append(el("small", "", L.teil ? "Teil " + L.teil : "Kurz"), el("b", "", L.titel), el("small", "q", L.nachweis === "eigen" ? "Neu geschrieben" : L.quelle.split(",")[0]), el("span", "stand" + (r && p === total(L) ? " top" : ""), r ? "bestens " + p + " von " + total(L) : "neu"));
      b.lastChild.textContent = r ? p + " von " + total(L) : "neu"; ul.append(el("li", "", b));
    }
    m.append(show.length ? ul : el("p", "", "Hier ist noch nichts.")); return m;
  },
  fehler() {
    const m = el("div", "seite"), list = openMistakes(), ok = Object.keys(S.fehler).filter(k => known(k) && S.fehler[k].ok).length, dd = due();
    m.append(el("h1", "", "Meine Fehler"), el("p", "", list.length ? viele(list.length, "Lücke übst", "Lücken übst") + " du gerade noch" + (ok ? ", " + ok + " sitzen schon" : "") + ". Jeder Fehler kommt nach 1, 3, 7 und 14 Tagen wieder." : ok ? "Alles sitzt. " + viele(ok, "Fehler ist", "Fehler sind") + " schon weg." : "Noch keine Fehler. Löse zuerst einen Brief."));
    if (list.length) {
      const host = el("div"); host.style.marginTop = "20px"; m.append(host);
      const start = ks => run(host, ks, (k, nx, p) => mistake(k, () => nx(true), p), () => { setTimeout(() => go("fehler")); return el("div"); });
      host.append(el("div", "unten", dd.length ? btn("go", "Heute fällig: " + dd.length + " üben", () => start(dd)) : null, btn(dd.length ? "b" : "go", "Alle " + list.length + " üben", () => start(shuffle(list.slice())))));
    }
    // how good is every category?
    const st = {}; for (const id in S.erg) { const L = D.briefe[id]; if (!L?.teil) continue; for (const r of S.erg[id]) for (const g of L.luecken) { const k = g.kat ? KATS[g.kat][0] : "Teil 2: feste Wendungen", x = st[k] ||= [0, 0]; x[1]++; if (right(g, r.a[g.n])) x[0]++; } }
    const rows = Object.entries(st).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
    if (rows.length) { const g = el("div", "balken"); for (const [k, [a, b]] of rows) { const i = el("i", a / b < .6 ? "rot" : ""); i.style.setProperty("--w", a / b * 100 + "%"); g.append(el("span", "", k), i, el("span", "", a + " von " + b)); } m.append(el("h2", "", "Was kannst du schon?"), el("p", "", "Oben steht, was du am meisten üben musst."), g); }
    if (list.length) {
      const ul = el("ul", "fehl");
      for (const k of list.sort((a, b) => S.fehler[a].f < S.fehler[b].f ? -1 : 1)) {
        const { id, L, g } = find(k), f = S.fehler[k], s = [L.betreff || "", ...L.saetze.flat()].find(s => s.includes("{" + g.n + "}")), [a, b] = plain(L, s.replace(/^• /, ""), g.n).split("{" + g.n + "}"), t = between(today, f.f);
        ul.append(el("li", "", el("span", "satz", a, el("b", "", shown(L, g, g.a)), b), el("small", "", t <= 0 ? "heute" : t === 1 ? "morgen" : "in " + t + " Tagen"), el("small", "", L.titel + (f.w ? ". Du: " + wordOf(L, g, f.w) : "")), btn("mehr", "", () => {}))); ul.lastChild.lastChild.remove();
        void id;
      }
      m.append(el("h2", "", "Diese Sätze übst du noch"), ul);
    }
    return m;
  },
  regeln() { const m = el("div", "seite"); m.innerHTML = RULES; if (TEILE.length < 2) $(".teil2", m).remove(); fillRules(m); return m; },
};
function drawEnd(end, T) {
  const done = T.t1.concat(T.t2).filter(id => doneOn(id, today)), p = done.reduce((s, id) => s + last(id).p, 0), s = streak(), open = $$(".plan li:not(.ok, [hidden]) b").map(b => b.textContent);
  end.replaceChildren(el("div", "vor", el("span", "zahl", "Ende"), el("h2", "", open.length ? dayState(today) === 2 ? (TEILE.length > 1 ? "Beide Briefe sind fertig" : "Der Brief ist fertig") : "Noch nicht ganz fertig" : "Fertig für heute")));
  if (done.length) end.append(el("p", "", p + " von " + 6 * done.length + " Lücken waren richtig. Das sind " + pts(p) + " von " + pts(6 * done.length) + " Punkten." + (s > 1 ? " Du übst jetzt " + s + " Tage in Folge." : "")));
  if (open.length) end.append(el("p", "", "Noch offen: " + [...new Set(open)].join(", ") + "."));
  const n1 = pick(1), n2 = pick(2), more = t => btn("b", "Noch ein Brief Teil " + t, () => { const id = pick(t); T["t" + t].push(id); if (!S.offen[id]) begin(id); save(); render(); zu("b-" + id); });
  if (dayState(today) === 2) end.append(el("div", "unten", n1 ? more(1) : null, n2 ? more(2) : null));
  const morgen = [n1, n2].filter(Boolean); if (nr(today) < DAYS && morgen.length === TEILE.length) end.append(el("p", "quelle", "Morgen: " + morgen.map(id => D.briefe[id].titel).join(" und ") + "."));
}
// after an answer: only the overview on top and the end change, the letters stay where they are
function refresh() {
  if (view !== "heute" || !$(".plan")) return;
  const old = $(".kopf"), T = tag(), y = scrollY, neu = PAGES.heute(); old.replaceWith($(".kopf", neu)); drawEnd($("#ende"), T); bar(); if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
}
const RULES = `
<h1>Regeln</h1><p>Deine Methode auf einer Seite. Die Listen kannst du zudecken und dich selbst abfragen.</p><div class="filter" id="sprung"></div>
<h2>Teil 1: Deine Drohne</h2><p>Zehn Wörter im Kasten, sechs Lücken. Vier Wörter bleiben übrig.</p>
<ol class="schritte">
<li><span><b>Abheben.</b> Lies zuerst den Betreff. Wer schreibt? An wen? Was will die Person? Dann sortiere die zehn Wörter.</span></li>
<li><span><b>Höhe 1: nur ein Satzteil.</b> Schneide von Komma bis Komma oder von Punkt bis Punkt. Lies nur diesen Teil.</span></li>
<li><span><b>Höhe 2: das Verb.</b> Wo steht es? Am Ende, direkt nach der Lücke oder schon links? Die Tabelle unten sagt dir, was fehlt.</span></li>
<li><span><b>Höhe 3: die Nachbarn.</b> Links steht oft das Verb mit seiner Präposition. Rechts siehst du den Kasus. Dann nimm das Wort, das auch vom Sinn passt.</span></li>
<li><span><b>Landen.</b> Übertrage alles auf den Antwortbogen. Lass nie eine Lücke leer.</span></li></ol>
<h2>Wo steht das Verb?</h2>
<table class="tab"><tr><th>Du siehst</th><th>Dann fehlt</th><th>Beispiel</th></tr>
<tr><td>Verb am Ende, Lücke am Anfang</td><td>Konnektor oder Fragewort</td><td class="ex"><mark>Sobald</mark> ich Ihre Antwort <mark>habe</mark>, …</td></tr>
<tr><td>Verb direkt nach der Lücke</td><td>Konnektor auf Position 1, Adverb oder da-Wort</td><td class="ex"><mark>Daher</mark> <mark>muss</mark> ich mich umsehen.</td></tr>
<tr><td>Nach der Lücke ein normaler Satz</td><td>denn, aber, sondern</td><td class="ex">…, <mark>denn</mark> ich <mark>arbeite</mark> bis 18 Uhr.</td></tr>
<tr><td>Lücke in der Mitte</td><td>Präposition, da-Wort, Adverb oder Nomen</td><td class="ex">Ich habe mich <mark>um</mark> die Stelle beworben.</td></tr>
<tr><td>Rechts kommt „dass“ oder „zu“ + Infinitiv</td><td>da-Wort</td><td class="ex">Ich bedanke mich <mark>dafür</mark>, dass …</td></tr></table>
<h2>Die Kategorien und ihre Wörter</h2><p>Alle Wörter, die in den 27 Kästen stehen. Klick auf ein Wort, dann siehst du die Bedeutung und ein Beispiel. Einige Wörter haben zwei Kategorien.</p><table class="tab" id="kat"></table>
<h2>Diese Wörter waren am häufigsten richtig</h2><p>So oft waren sie die Lösung in den 19 Briefen aus deinem Kurs und deinen Büchern.</p><div class="wolke" id="oft"></div>
<h2>Verben und Adjektive mit Präposition</h2><p><button class="b" data-zu="praep">Zudecken und abfragen</button></p><table class="tab" id="praep"></table>
<div class="teil2"><h2>Teil 2: Wer schreibt was?</h2><p>Lies den Betreff. Dann weißt du, ob der Kunde schreibt oder die Firma. Oft sind alle drei Antworten grammatisch richtig, aber nur eine passt zum Brief.</p>
<table class="tab"><tr><th>Brief</th><th>Wer?</th><th>Typischer Satz</th></tr>
<tr><td>1. Anfrage</td><td>Kunde</td><td class="ex">Könnten Sie uns bitte ein unverbindliches Angebot zusenden?</td></tr>
<tr><td>2. Angebot</td><td>Firma</td><td class="ex">Gern unterbreiten wir Ihnen folgendes Angebot.</td></tr>
<tr><td>3. Auftrag oder Bestellung</td><td>Kunde</td><td class="ex">Hiermit bestellen wir zu den genannten Konditionen …</td></tr>
<tr><td>4. Auftragsbestätigung</td><td>Firma</td><td class="ex">Vielen Dank für Ihre Bestellung, die wir hiermit bestätigen.</td></tr>
<tr><td>5. Lieferung und Rechnung</td><td>Firma</td><td class="ex">Der Rechnungsbetrag ist innerhalb von 30 Tagen fällig.</td></tr>
<tr><td>6. Reklamation</td><td>Kunde</td><td class="ex">Leider haben Sie uns die falsche Ware geliefert.</td></tr>
<tr><td>7. Zahlungserinnerung oder Mahnung</td><td>Firma</td><td class="ex">Bis heute konnten wir keinen Zahlungseingang feststellen.</td></tr></table>
<h2>Feste Wendungen für Teil 2</h2><p><button class="b" data-zu="formel">Zudecken und abfragen</button></p><table class="tab" id="formel"></table></div>
<h2>Das sagt dein Lehrer</h2><p>Seine Erklärungen aus dem Unterricht, kurz zusammengefasst. <span id="zzahl"></span></p><ul class="zitate" id="zitate"></ul>`;
function fillRules(m) {
  const row = (...c) => el("tr", "", ...c), td = (x, cls = "") => el("td", cls, el("span", "", x));
  const cells = {}, cnt = {}; for (const id of order(1)) { const L = D.briefe[id]; for (const w of Object.values(L.box)) for (const k of D.kat[w.toLowerCase()]) (cells[k] ||= new Set()).add(NOUN[w] || w); if (L.nachweis !== "eigen") for (const g of L.luecken) { const w = L.box[g.a]; cnt[w] = (cnt[w] || 0) + 1; } }
  for (const k in KATS) if (cells[k]) {
    const list = el("td", "ex kat");
    for (const w of [...cells[k]].sort((a, b) => a.localeCompare(b, "de"))) { const b = btn("fragt", w, () => boxWord(b, w)); list.append(b, " "); }
    $("#kat", m).append(row(el("th", "", KATS[k][0]), list));
  }
  for (const [w, n] of Object.entries(cnt).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de")).filter(x => x[1] > 1)) $("#oft", m).append(el("span", "", w, el("b", "", n + "×")));
  for (const p of D.praep) $("#praep", m).append(row(el("th", "", p.s), td(p.a + " + " + p.k + ".", "lsg"), td(p.b, "ex lsg")));
  for (const f of D.formeln) $("#formel", m).append(row(el("th", "", f.s), td(f.a, "lsg"), td(f.m)));
  let wait = 0;
  for (const id of [...order(1), ...order(2), ...D.mini]) for (const g of D.briefe[id].luecken) if (g.lehrer) { if (isNew(id)) wait++; else $("#zitate", m).append(el("li", "", g.lehrer, el("small", "", D.briefe[id].titel + ", Lücke " + g.n))); }
  if (wait) $("#zzahl", m).textContent = "Nach jedem Brief kommen neue dazu. " + wait + " warten noch.";
  $$("h2", m).forEach(h => $("#sprung", m).append(btn("", h.textContent.replace(/^Teil 1: Deine/, "Deine").replace(/^Diese Wörter.*/, "Häufige Wörter").replace(/^Verben und.*/, "Präpositionen").replace(/^Teil 2: /, "").replace(/ für Teil 2$/, "").replace(/^Die Kategorien.*/, "Kategorien"), () => h.scrollIntoView())));
  $$("[data-zu]", m).forEach(b => b.onclick = () => { const t = $("#" + b.dataset.zu, m), on = t.classList.toggle("zu"); $$(".auf", t).forEach(x => x.classList.remove("auf")); b.textContent = on ? "Alles zeigen" : "Zudecken und abfragen"; });
  $$(".lsg", m).forEach(c => c.onclick = () => $$(".lsg", c.parentNode).forEach(x => x.classList.add("auf")));
}
let opt = {};
function bar() {
  const n = $$(".plan li").length, left = between(today, EXAM);
  $("#rest").textContent = n ? $$(".plan .ok").length + " von " + n + " fertig" : left > 0 ? "Noch " + viele(left, "Tag", "Tage") + " bis zur Prüfung" : "";
}
function render() {
  closeWord(); active = null; $("#main").replaceChildren(PAGES[view](opt));
  $$("#top [data-go]").forEach(b => b.dataset.go === view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if ($("#ende")) drawEnd($("#ende"), tag()); bar();
  const s = $("section.blatt"); if (s?.api?.W) active = s.api;
}
function go(v, o = {}) { view = v; opt = o; render(); scrollTo({ top: 0, behavior: "instant" }); }
$$("#top [data-go]").forEach(b => b.onclick = () => go(b.dataset.go));

/* ---------- start ---------- */
const load = async (f, or) => { try { const r = await fetch(f); return r.ok ? await r.json() : or; } catch { return or; } };
async function boot() {
  D = await load("briefe.json"); AUD = await load("audio/marken.json", {});
  if (!D && window.ohneInhalt) return ohneInhalt();
  const alleBriefe = D.briefe; if (window.Handy) D = training.vorbereiten(D, TEILE);
  let s = null;
  if (APP) try { const r = await fetch("fortschritt.json"); if (r.ok) s = await r.json(); else if (r.status !== 404) throw Error(r.status); }
  catch (e) { console.warn("fortschritt.json:", e); return $("#main").replaceChildren(el("div", "seite", el("h1", "", "Deine Antworten sind gerade nicht lesbar"), el("p", "", "Schließ die App und öffne sie noch einmal. Es wurde nichts gelöscht."))); }   // never start empty and save over them
  if (!APP) try { s = JSON.parse(localStorage.getItem("bausteine")); } catch {}
  S = Object.assign(fresh(), s || {}); today = window.HEUTE || iso(new Date());
  for (const id in S.offen) if (!alleBriefe[id]) delete S.offen[id];
  { const T = S.tage[today]; if (T && TEILE.length < 2) { T.t2 = []; T.mini = null; if (T.quiz.some(k => k[0] === "f")) { T.quiz = quizSet(); delete T.quizOk; } } if (T && [...T.t1, ...T.t2, ...(T.mini ? [T.mini] : [])].some(id => !D.briefe[id])) delete S.tage[today]; if (T?.due) T.due = T.due.filter(known); }
  zoom(); setupPlayer(); render();
  // still open the next morning? Then show the new day.
  const wake = () => { const d = window.HEUTE || iso(new Date()); if (d !== today) { today = d; go(HOME); } };
  addEventListener("focus", wake); document.addEventListener("visibilitychange", wake); setInterval(wake, 60000);
  addEventListener("pagehide", () => save(true));
  if (TEST) { const t = document.createElement("script"); t.src = "test.js"; document.body.append(t); }
}
boot();
