// The speedometer of the day, and the race of the tortoise (the plan) and the rabbit (you) until the exam. Drawn here, no picture files.
"use strict";
window.Tacho = (() => {
  const MITTE = 120, RAD = 100, VON = -120, BIS = 120;   // the dial: middle, radius, angles of 0 and 100
  const punkt = (grad, r) => { const w = (grad - 90) * Math.PI / 180; return [MITTE + r * Math.cos(w), MITTE + r * Math.sin(w)].map(x => x.toFixed(1)).join(" "); };
  const winkel = v => VON + (BIS - VON) * v / 100;
  const bogen = (a, b, r) => `M${punkt(winkel(a), r)}A${r} ${r} 0 ${winkel(b) - winkel(a) > 180 ? 1 : 0} 1 ${punkt(winkel(b), r)}`;

  // both look to the right and stand on y = 40, in a box of 64 x 42
  const SCHILDKROETE = `<g class="beine" fill="#7a9a3a"><path d="M15 30l-4 10h9l3-9zM39 30l2 10h9l-3-10z"/><path d="M8 31L1 35l9 1z"/></g><path d="M46 29c2-9 5-14 10-14 5 0 8 3 7 7-1 5-6 5-8 7-2 3-5 3-9 0z" fill="#8fb347"/><circle cx="58.500" cy="20" r="1.500" fill="#1b1b1e"/><path d="M57 25q3 1 5-1" stroke="#4e6622" stroke-width="1.200" fill="none" stroke-linecap="round"/><path d="M7 32C8 15 17 7 28 7s20 8 21 25z" fill="#8a5a2b"/><path d="M28 7v25M28 13l-9 6-2 13M28 13l9 6 2 13M19 19l-9 2M37 19l9 2" stroke="#5f3b18" stroke-width="1.800" fill="none" stroke-linejoin="round"/><path d="M5 31h46c1 4-1 5-3 5H8c-2 0-4-1-3-5z" fill="#c08a4a"/>`;
  const HASE = `<g class="beine" fill="#d9d4cc"><path d="M14 29C8 33 4 36 1 37c-1 3 3 4 6 3 6-2 11-4 14-8z"/><path d="M40 29c6 2 11 4 16 4 2 2 0 5-3 4-6 0-12-1-17-4z"/></g><circle cx="7" cy="23" r="4.500" fill="#fff"/><path d="M8 26C9 17 17 14 26 15c8 1 14 2 18 6 3 4 2 9-3 11-8 3-19 4-27 1-4-1-6-4-6-7z" fill="#f3efe8"/><path d="M10 28c0-6 5-9 10-8 5 2 6 7 3 11-4 3-12 2-13-3z" fill="#e4dfd6"/><path d="M45 13C37 9 30 3 29 1c4-2 14 3 19 10z" fill="#f3efe8"/><path d="M44 11c-5-3-9-6-11-8 4 0 9 4 12 7z" fill="#f1a7a7"/><path d="M48 11c-5-5-7-9-7-11 4 0 9 5 11 11z" fill="#e4dfd6"/><path d="M42 20c0-6 5-10 11-9 5 1 9 5 9 8 0 4-6 6-11 6-5 1-9-1-9-5z" fill="#f3efe8"/><circle cx="54" cy="16" r="1.700" fill="#1b1b1e"/><path d="M60.500 17.500l3 .8-2.500 2z" fill="#e58a8a"/>`;
  const SCHLAEFT = `<circle cx="8" cy="33" r="4.500" fill="#fff"/><path d="M8 40C6 28 15 20 27 21c10 0 16 5 17 12l1 7z" fill="#f3efe8"/><path d="M12 40c-1-8 5-12 11-11 6 2 8 7 6 11z" fill="#e4dfd6"/><path d="M42 30c-8-2-15-1-17 1 2 3 12 5 19 3z" fill="#e4dfd6"/><path d="M41 31c-6-1-10-1-13 0 3 1 9 2 13 2z" fill="#f1a7a7"/><path d="M39 34c0-5 5-8 11-7 6 0 10 4 10 8 0 3-3 5-7 5H45c-4 0-6-2-6-6z" fill="#f3efe8"/><path d="M49 34q2.500 2 5 0" stroke="#1b1b1e" stroke-width="1.500" fill="none" stroke-linecap="round"/><path d="M59 34l3 .8-2.500 2z" fill="#e58a8a"/><g class="zzz" fill="currentColor" font-family="Source Sans 3,sans-serif" font-weight="900"><text x="47" y="23" font-size="10">z</text><text x="53" y="15" font-size="13">z</text></g>`;
  const tier = (was, c = "") => `<svg class="tier ${c}" viewBox="0 0 64 42" aria-hidden="true">${{ schildkroete: SCHILDKROETE, hase: HASE, schlaeft: SCHLAEFT }[was]}</svg>`;

  /** v = 0 to 100. 50 is exactly the speed you need today. */
  function uhr(v) {
    let teile = "";
    for (let i = 0; i <= 100; i += 5) { const gross = i % 20 === 0; teile += `<path d="M${punkt(winkel(i), RAD - 13)}L${punkt(winkel(i), RAD - (gross ? 25 : 19))}" stroke="#f5f3ee" stroke-width="${gross ? 3 : 1.5}"/>`; if (gross) { const [x, y] = punkt(winkel(i), RAD - 37).split(" "); teile += `<text x="${x}" y="${+y + 5}" font-size="15" font-weight="600" text-anchor="middle" fill="#f5f3ee">${i}</text>`; } }
    const farbe = v < 25 ? "#ff5a4d" : v < 50 ? "#ff9f3d" : v < 100 ? "#ffd23f" : "#3ed17c", d = document.createElement("div");
    d.className = "tacho"; d.setAttribute("role", "img"); d.setAttribute("aria-label", `Dein Tempo heute: ${v} von 100. 50 ist das Tempo, das du brauchst.`);
    d.innerHTML = `<svg viewBox="0 0 240 196" font-family="Source Sans 3,sans-serif">
      <defs><radialGradient id="tg" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#34363d"/><stop offset="1" stop-color="#0d0e11"/></radialGradient><linearGradient id="tr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f2"/><stop offset=".5" stop-color="#7f828a"/><stop offset="1" stop-color="#d6d7d9"/></linearGradient><clipPath id="tc"><path d="M0 0h240v196H0z"/></clipPath></defs>
      <g clip-path="url(#tc)"><circle cx="120" cy="120" r="118" fill="url(#tr)"/><circle cx="120" cy="120" r="111" fill="url(#tg)"/>
      <g fill="none" stroke-width="9"><path d="${bogen(0, 24.4, RAD - 4)}" stroke="#e5372b"/><path d="${bogen(25, 49.4, RAD - 4)}" stroke="#f28c28"/><path d="${bogen(50, 79.4, RAD - 4)}" stroke="#ffd23f"/><path d="${bogen(80, 100, RAD - 4)}" stroke="#2fb765"/></g>${teile}
      <text x="120" y="172" font-size="34" font-weight="900" text-anchor="middle" fill="${farbe}" class="zahl">${v}</text><text x="120" y="188" font-size="12" font-weight="600" text-anchor="middle" fill="#c9c7c0">km/h</text>
      <g class="nadel" style="--w:${winkel(v)}deg"><path d="M116.500 134L118.700 38h2.600L123.500 134z" fill="#ff3b2f"/></g><circle cx="120" cy="120" r="11" fill="#1b1c20" stroke="#8d9097" stroke-width="2.500"/><path d="M30 78C48 34 84 18 120 18s72 16 90 60C180 52 150 44 120 44S60 52 30 78z" fill="#fff" opacity=".06"/></g></svg>
      <span class="lampe links${v < 50 ? " an" : ""}">${tier("schildkroete")}</span><span class="lampe rechts${v >= 50 ? " an" : ""}">${tier("hase")}</span>`;
    return d;
  }

  /** Two lanes to the flag: ich, plan = 0 to 1. wach: the rabbit runs, otherwise it sleeps. */
  function rennen(ich, plan, wach) {
    const d = document.createElement("div"), bahn = (p, bild, c) => `<div class="bahn ${c}"><span style="--x:${Math.min(1, p).toFixed(4)}">${bild}</span></div>`; d.className = "rennen"; d.setAttribute("role", "img");
    d.setAttribute("aria-label", `Rennen bis zur Prüfung. Der Plan, eine Schildkröte, ist bei ${Math.round(plan * 100)} Prozent. Du, der Hase, bist bei ${Math.round(ich * 100)} Prozent${wach ? "" : ", und der Hase schläft"}.`);
    d.innerHTML = bahn(plan, tier("schildkroete", "geht") + "<b>Plan</b>", "p") + bahn(ich, tier(wach ? "hase" : "schlaeft", wach ? "rennt" : "schlaf") + "<b>Du</b>", "i") + '<svg class="flagge" viewBox="0 0 26 84" aria-hidden="true"><path d="M4 2v82" stroke="currentColor" stroke-width="3"/><path d="M5 3h20v18H5z" fill="#fff"/><path d="M5 3h5v4.500H5zM15 3h5v4.500h-5zM10 7.500h5V12h-5zM20 7.500h5V12h-5zM5 12h5v4.500H5zM15 12h5v4.500h-5zM10 16.500h5V21h-5zM20 16.500h5V21h-5z" fill="#1b1b1e"/></svg>';
    return d;
  }
  return { uhr, rennen, tier };
})();
