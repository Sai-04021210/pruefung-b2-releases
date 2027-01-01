// The goal of the day over all parts: five exam sets with a new mix every day, a few rounds with cards, how it is going now, and the last 7 days.
// Used by the first page (start.js), and as one line inside a part (mobil.js).
"use strict";
window.Ziel = (() => {
  const PRUEFUNG = "2027-02-05", FEST = 3, PLAETZE = [["Lesen"], ["Sprachbausteine"], ["Hören"], ["Lesen"], ["Schreiben", "Sprechen"]];   // the five sets of a day, by group of parts
  const RUNDEN = 3, MIN_RUNDE = 3, MIN_TEST = 10, VON = 9, BIS = 21, ABEND = 18;   // minutes are estimates; hours of a normal day
  const jetzt = () => window.JETZT ? new Date(window.JETZT) : new Date();
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const plus = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return iso(d); };
  const zwischen = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);
  const merk = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)) || {}; localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(k, e); } return {}; };

  /** What one part has saved: cards, rounds of each day, and the day on which each exam test was finished. */
  function stand(t, S, alle, heute = iso(jetzt())) {
    const B = Object.values((t.seite ? S?.lern : S?.tr?.b) || {}), tests = [];
    if (t.seite) for (const r of Object.values(S?.erg || {})) { if (r?.length) tests.push(r.at(-1).d); }
    else for (const [id, A] of Object.entries(S?.ans || {})) {
      if (id === "_tr") continue;
      if (!t.aufgaben) { if (A.exam?.got != null && A.exam.v != null) tests.push(iso(new Date(A.exam.t))); continue; }
      const da = Object.values(A).filter(a => a?.v != null); if (da.length >= t.aufgaben) tests.push(iso(new Date(Math.max(...da.map(a => a.t || 0)))));   // no exam mode: every step of the set is done
    }
    const runden = (t.seite ? S?.runden : S?.tr?.r) || {};
    return { t, alle, fest: B.filter(b => b.s >= FEST).length, schritte: B.reduce((n, b) => n + Math.max(0, Math.min(FEST, b.s)), 0), gesehen: B.length, faellig: B.filter(b => b.f <= heute).length, neu: !B.length, runden, heute: runden[heute] || 0, tests, testsHeute: tests.filter(d => d === heute).length };
  }

  /** The parts for today: in each group the one with the fewest finished sets, and not the same as yesterday if there is another one. */
  function mische(L, plaetze, gestern) {
    const mix = [], anteil = x => x.tests.length / x.t.tests;
    for (const g of plaetze) {
      const x = L.filter(x => x.alle && g.includes(x.t.g) && !mix.includes(x.t.id)).sort((a, b) => anteil(a) - anteil(b) || gestern.includes(a.t.id) - gestern.includes(b.t.id) || (a.tests.slice().sort().at(-1) || "").localeCompare(b.tests.slice().sort().at(-1) || ""))[0];
      if (x) mix.push(x.t.id);
    }
    return mix;
  }
  /** The places of today. A set of another part of the same group counts too. */
  function plaetze(L, mix) {
    const frei = Object.fromEntries(L.map(x => [x.t.id, x.testsHeute])), aus = mix.map(id => { const x = L.find(y => y.t.id === id), da = frei[id] > 0; if (da) frei[id]--; return { x, da }; }), art = x => PLAETZE.findIndex(g => g.includes(x.t.g));
    for (const p of aus) if (!p.da) { const y = L.find(y => frei[y.t.id] > 0 && art(y) === art(p.x)); if (y) { frei[y.t.id]--; p.x = y; p.da = true; } }
    return aus;
  }

  /** Everything the first page shows. The goal is fixed when the day starts, so it does not run away. */
  function rechne(L) {
    const n = jetzt(), heute = iso(n), tage = zwischen(heute, PRUEFUNG), summe = f => L.reduce((s, x) => s + f(x), 0), ziele = merk("pruefung.ziele");
    const alle = summe(x => x.alle), testsAlle = summe(x => x.alle ? x.t.tests : 0), testsDa = summe(x => Math.min(x.t.tests, x.tests.length)), r = summe(x => x.heute);
    if (!ziele[heute]?.mix && alle) {
      const mix = mische(L, tage <= 1 ? PLAETZE.slice(0, 2) : PLAETZE, ziele[plus(heute, -1)]?.mix || []);   // the day before the exam: light
      ziele[heute] = { r: RUNDEN, t: mix.length, mix };
      for (const d of Object.keys(ziele)) if (d < plus(heute, -30)) delete ziele[d];
      merk("pruefung.ziele", ziele);
    }
    const z = ziele[heute] || { r: RUNDEN, t: 0, mix: [] }, platz = plaetze(L, z.mix), t = platz.filter(p => p.da).length;
    const anteil = (a, b, y) => (Math.min(a, y.r) * MIN_RUNDE + Math.min(b, y.t) * MIN_TEST) / (y.r * MIN_RUNDE + y.t * MIN_TEST);   // by time
    const offenR = Math.max(0, z.r - r), offenT = Math.max(0, z.t - t), minuten = Math.max(5, Math.round((offenR * MIN_RUNDE + offenT * MIN_TEST) / 5) * 5);
    const wann = L.flatMap(x => [...Object.keys(x.runden), ...x.tests]).sort()[0] || heute;
    const woche = [-6, -5, -4, -3, -2, -1, 0].map(i => { const d = plus(heute, i); return { d, vorher: d < wann, p: anteil(summe(x => x.runden[d] || 0), d === heute ? t : summe(x => x.tests.filter(y => y === d).length), ziele[d] || z) }; });
    const fertig = !offenR && !offenT, uhr = n.getHours() + n.getMinutes() / 60, soll = Math.max(0, Math.min(1, (uhr - VON) / (BIS - VON)));
    const erster = wann === heute && !r && !t;   // nobody is late before the first round
    const lage = fertig ? "gruen" : erster ? "gelb" : uhr >= ABEND ? "rot" : anteil(r, t, z) + .12 >= soll ? "gelb" : "orange";
    // the speed: 50 = just in time for this hour, 100 = done. In the evening everything that is open is too slow.
    const a = anteil(r, t, z), noetig = Math.max(.01, soll - .12);
    let tempo = fertig ? 100 : a >= soll - .12 ? 50 + 45 * Math.min(1, Math.max(0, a + .12 - soll) / .6) : 50 * a / noetig; if (erster) tempo = 0; else if (lage === "rot") tempo = Math.min(45, tempo);
    const weg = Math.max(0, Math.min(1, zwischen(wann, heute) / Math.max(1, zwischen(wann, PRUEFUNG) - 2)));   // the plan: the same amount every day since the first one
    const e = { platz, tempo: Math.round(tempo), heute, tage, z, r, t, offenR, offenT, minuten, fertig, lage, uhr, woche, gestern: woche[5], alle, fest: summe(x => x.fest), begonnen: summe(x => x.gesehen), schritte: summe(x => x.schritte), testsAlle, testsDa, weg };
    merk("pruefung.heute", { d: heute, z, r, t, offen: platz.filter(p => !p.da).map(p => p.x.t.g), je: Object.fromEntries(L.map(x => [x.t.id, [x.heute, x.testsHeute]])) });
    return e;
  }

  const offen = e => [e.offenT && (e.offenT === 1 ? "ein Prüfungsset" : e.offenT + " Prüfungssets"), e.offenR && (e.offenR === 1 ? "eine Runde" : e.offenR + " Runden")].filter(Boolean).join(" und ");
  /** Two lines: the state, and what to do now. */
  function worte(e) {
    const rest = Math.max(1, Math.round(24 - e.uhr)), was = offen(e), zeit = `ungefähr ${e.minuten} Minuten`;
    if (e.fertig) return ["Für heute geschafft!", e.tage > 1 ? "Du hast heute alles gemacht. Bis morgen!" : "Du hast alles gemacht. Schlaf gut vor der Prüfung."];
    if (e.lage === "rot") return [`Nur noch ${rest === 1 ? "eine Stunde" : rest + " Stunden"} heute!`, `Noch offen: ${was}, ${zeit}. Fang jetzt an.`];
    if (e.lage === "orange") return [e.tempo < 25 ? "Schildkröten-Tempo!" : "Schneller, bitte!", `Noch offen: ${was}, ${zeit}.`];
    if (!e.r && !e.t) return [e.gestern.vorher || e.gestern.p >= 1 ? "Motor an!" : "Gestern warst du nicht fertig", `Heute: ${was}, ${zeit}.`];
    return ["Hasen-Tempo!", `Noch offen: ${was}, ${zeit}.`];
  }

  /** Inside a part: the same goal in one line. S = the answers of this part as they are now. */
  function zeile(teil, S) {
    const m = merk("pruefung.heute"), heute = iso(jetzt()); if (m.d !== heute || !m.z) return null;
    const x = stand(teil, S, 1, heute), alt = m.je[teil.id] || [0, 0], r = m.r - alt[0] + x.heute, zaehlt = g => ["Schreiben", "Sprechen"].includes(g) ? "S" : g, t = m.t + Math.min(Math.max(0, x.testsHeute - alt[1]), (m.offen || []).filter(g => zaehlt(g) === zaehlt(teil.g)).length), offenR = Math.max(0, m.z.r - r), offenT = Math.max(0, m.z.t - t);
    return { z: m.z, r, t, fertig: !offenR && !offenT, text: !offenR && !offenT ? "Du hast dein Ziel für heute geschafft!" : `Heute noch offen: ${offen({ offenR, offenT })}` };
  }
  /** Circles: one for each round, squares for the exam tests. Green = done. */
  function kreise(z, r, t) {
    const k = document.createElement("span"); k.className = "kreise"; k.setAttribute("role", "img"); k.setAttribute("aria-label", `Heute geschafft: ${Math.min(t, z.t)} von ${z.t} Prüfungssets und ${Math.min(r, z.r)} von ${z.r} Runden`);
    const neu = (c, da) => { const i = document.createElement("i"); i.className = c + (da ? " da" : ""); k.append(i); };
    for (let i = 0; i < z.t; i++) neu("t", i < t); for (let i = 0; i < z.r; i++) neu("k", i < r); return k;
  }
  return { stand, rechne, worte, zeile, kreise, iso, jetzt };
})();
