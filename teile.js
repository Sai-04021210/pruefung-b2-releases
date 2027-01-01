// The 16 parts in the order of the exam: folder in the content file, letters on the tile, name, game, its colours and font,
// how many exam sets it has, and for parts without an exam mode how many tasks one set has.
"use strict";
window.TEILE = [
  { id: "lesen-teil-1", k: "L1", name: "Lesen Teil 1", spiel: "Passt das?", font: "Anton", hell: "#ffd23f", schrift: "#1d1a12", g: "Lesen", tests: 11 },
  { id: "lesen-teil-2", k: "L2", name: "Lesen Teil 2", spiel: "Goldwaage", font: "DM Serif Display", hell: "#0c7c78", schrift: "#ffffff", g: "Lesen", tests: 11 },
  { id: "lesen-teil-3", k: "L3", name: "Lesen Teil 3", spiel: "Schlüsseldienst", font: "Bungee", hell: "#1d2b53", schrift: "#ffffff", g: "Lesen", tests: 11 },
  { id: "lesen-teil-4", k: "L4", name: "Lesen Teil 4", spiel: "Stempel!", font: "Special Elite", hell: "#f6a98c", schrift: "#2a1510", g: "Lesen", tests: 11 },
  { id: "lesen-und-schreiben", k: "LS", name: "Lesen und Schreiben", spiel: "Bitte lächeln!", font: "Fredoka", hell: "#c4b0f0", schrift: "#21153f", g: "Lesen", tests: 12 },
  { id: "sprachbausteine-teil-1", k: "SB1", name: "Sprachbausteine Teil 1", spiel: "Bis zum Gipfel", font: "Source Sans 3", hell: "#ffec9e", schrift: "#1746b5", g: "Sprachbausteine", tests: 27, seite: "sb/index.html" },   // its own pages, see ui/sb/bruecke.js
  { id: "sprachbausteine-teil-2", k: "SB2", name: "Sprachbausteine Teil 2", spiel: "Stein auf Stein", font: "Titan One", hell: "#4aa3df", schrift: "#08202f", g: "Sprachbausteine", tests: 15 },
  { id: "hoeren-teil-1", k: "H1", name: "Hören Teil 1", spiel: "Moment mal!", font: "Righteous", hell: "#e3a35c", schrift: "#2a1609", g: "Hören", tests: 4 },
  { id: "hoeren-teil-2", k: "H2", name: "Hören Teil 2", spiel: "Wer meint was?", font: "Bangers", hell: "#ff86ae", schrift: "#33091e", g: "Hören", tests: 4 },
  { id: "hoeren-teil-3", k: "H3", name: "Hören Teil 3", spiel: "Nächste Folie!", font: "Unbounded", hell: "#4d1752", schrift: "#ffffff", g: "Hören", tests: 4 },
  { id: "hoeren-teil-4", k: "H4", name: "Hören Teil 4", spiel: "Nach dem Piep!", font: "Nunito", hell: "#3ecf8e", schrift: "#05261a", g: "Hören", tests: 4 },
  { id: "hoeren-und-schreiben", k: "HS", name: "Hören und Schreiben", spiel: "Notiert!", font: "Patrick Hand", hell: "#cfe0ff", schrift: "#0d1c40", g: "Hören", tests: 6 },
  { id: "forumsbeitrag", k: "F", name: "Forumsbeitrag", spiel: "Einsteigen!", font: "Barlow Condensed", hell: "#8fd3f4", schrift: "#0a2530", g: "Schreiben", tests: 14, aufgaben: 20 },
  { id: "sprechen-teil-1", k: "S1", name: "Sprechen Teil 1", spiel: "Bühne frei!", font: "Limelight", hell: "#8b0f1a", schrift: "#ffffff", g: "Sprechen", tests: 8, aufgaben: 19 },
  { id: "sprechen-teil-2", k: "S2", name: "Sprechen Teil 2", spiel: "Ping-Pong", font: "Saira Condensed", hell: "#ff9a2e", schrift: "#2c1703", g: "Sprechen", tests: 8, aufgaben: 7 },
  { id: "sprechen-teil-3", k: "S3", name: "Sprechen Teil 3", spiel: "Brückenbau", font: "Staatliches", hell: "#a7dbd8", schrift: "#0b2a2c", g: "Sprechen", tests: 6, aufgaben: 27 },
];
// Where the content and the answers come from. On the iPad ipad.js has already put its own functions here.
window.Quelle ??= { inhalt: p => fetch("inhalt/" + p), stand: id => fetch("fortschritt/" + id + ".json") };
