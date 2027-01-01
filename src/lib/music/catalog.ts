import { buildChart, powerChord, quarters, stringQuarters, type Piece } from "@/lib/music/build";
import type { Chart, Instrument, Level } from "@/lib/music/model";
import { GENRES } from "@/lib/music/model";

const SONGS: Omit<Piece, "instrument">[] = [
  { id: "stadionfeuer", title: "Stadionfeuer", kind: "stage", level: "beginner", bpm: 112, bars: 24, genre: "Rock", genreId: "rock", feel: "rock", style: "strum", seq: [0, 5, 7, 5], blurb: "Gerader Rock mit viel Luft." },
  { id: "lederlicht", title: "Leder und Licht", kind: "stage", level: "intermediate", bpm: 122, bars: 32, genre: "Rock", genreId: "rock", feel: "rock", style: "strum", seq: [0, 7, 5, 3], blurb: "Achtel-Akkorde, größerer Chorus." },
  { id: "zugabe", title: "Letzte Zugabe", kind: "stage", level: "pro", bpm: 132, bars: 40, genre: "Rock", genreId: "rock", feel: "train", style: "strum", seq: [5, 7, 0, 10], blurb: "Ride-Drive und dichte Anschläge." },
  { id: "rotervorhang", title: "Roter Vorhang", kind: "stage", level: "beginner", bpm: 116, bars: 24, genre: "Hard Rock", genreId: "hardrock", feel: "rock", style: "strum", seq: [0, 3, 5, 0], blurb: "Theatral, aber langsam genug." },
  { id: "kettenfunke", title: "Kettenfunke", kind: "stage", level: "intermediate", bpm: 128, bars: 32, genre: "Hard Rock", genreId: "hardrock", feel: "punk", style: "riff", seq: [0, 0, 3, 5, 3, 7], blurb: "Kurzes Riff, harter Backbeat." },
  { id: "nachtprogramm", title: "Nachtprogramm", kind: "stage", level: "pro", bpm: 140, bars: 40, genre: "Hard Rock", genreId: "hardrock", feel: "gallop", style: "chug", seq: [0, 1, 0, 3], blurb: "Gallop unter einem dunklen Riff." },
  { id: "keller", title: "Drei-Noten-Keller", kind: "stage", level: "beginner", bpm: 108, bars: 24, genre: "Alternative", genreId: "alternative", feel: "rock", style: "riff", seq: [0, 5, 7], blurb: "Drei Töne, den ganzen Song." },
  { id: "garagentor", title: "Garagentor", kind: "stage", level: "intermediate", bpm: 136, bars: 32, genre: "Alternative", genreId: "alternative", feel: "punk", style: "riff", seq: [0, 3, 5, 3, 7, 5], blurb: "Garage, schnell, ohne Schnörkel." },
  { id: "neonkeller", title: "Neonkeller", kind: "stage", level: "pro", bpm: 152, bars: 40, genre: "Alternative", genreId: "alternative", feel: "dbeat", style: "riff", seq: [0, 1, 0, 5, 3, 0], blurb: "Treibender Beat, enges Riff." },
  { id: "eisenchor", title: "Eisenchor", kind: "stage", level: "beginner", bpm: 120, bars: 24, genre: "Heavy Metal", genreId: "metal", feel: "rock", style: "chug", seq: [0, 0, 3, 5], blurb: "Erste Metal-Viertel, klarer Puls." },
  { id: "nordwind", title: "Nordwind", kind: "stage", level: "intermediate", bpm: 150, bars: 32, genre: "Heavy Metal", genreId: "metal", feel: "gallop", style: "chug", seq: [0, 0, 7, 0, 5, 3], blurb: "Gallop und Powerchords." },
  { id: "aschezug", title: "Aschezug", kind: "stage", level: "pro", bpm: 168, bars: 40, genre: "Heavy Metal", genreId: "metal", feel: "gallop", style: "chug", seq: [0, 1, 0, 0, 3, 0, 6, 5], blurb: "Langer Zug, wenig Pausen." },
  { id: "funkenlinie", title: "Funkenlinie", kind: "stage", level: "beginner", bpm: 128, bars: 24, genre: "Melodic Death", genreId: "melodeath", feel: "gallop", style: "riff", seq: [0, 3, 5, 7, 5, 3], blurb: "Melodie in Achteln, noch luftig." },
  { id: "wintersatz", title: "Wintersatz", kind: "stage", level: "intermediate", bpm: 164, bars: 32, genre: "Melodic Death", genreId: "melodeath", feel: "gallop", style: "lead", seq: [0, 3, 5, 7, 10, 7, 5, 3], blurb: "Lage wechselt im Chorus." },
  { id: "glutader", title: "Glutader", kind: "stage", level: "pro", bpm: 176, bars: 40, genre: "Melodic Death", genreId: "melodeath", feel: "blast", style: "lead", seq: [0, 2, 3, 5, 7, 8, 7, 5], blurb: "Blast im Chorus, Melodie bleibt." },
  { id: "halbeallee", title: "Halbe Allee", kind: "stage", level: "beginner", bpm: 96, bars: 24, genre: "Metalcore", genreId: "metalcore", feel: "halftime", style: "chug", seq: [0, 0, 1, 0], blurb: "Halftime, große Schläge." },
  { id: "nackenlinie", title: "Nackenlinie", kind: "stage", level: "intermediate", bpm: 148, bars: 32, genre: "Metalcore", genreId: "metalcore", feel: "gallop", style: "chug", seq: [0, 0, 8, 7, 0, 5], blurb: "Gallop, dann eine Pause zum Atmen." },
  { id: "letzterrefrain", title: "Letzter Refrain", kind: "stage", level: "pro", bpm: 172, bars: 40, genre: "Metalcore", genreId: "metalcore", feel: "dbeat", style: "chug", seq: [0, 1, 0, 3, 0, 6], blurb: "Schnell, synkopiert, kein Leerlauf." },
  { id: "abgrund", title: "Langsamer Abgrund", kind: "stage", level: "beginner", bpm: 88, bars: 24, genre: "Deathcore", genreId: "deathcore", feel: "halftime", style: "chug", seq: [0, 0, 0, 1], blurb: "Langsam, schwer, gut zählbar." },
  { id: "gruftlicht", title: "Gruftlicht", kind: "stage", level: "intermediate", bpm: 112, bars: 32, genre: "Deathcore", genreId: "deathcore", feel: "halftime", style: "chug", seq: [0, 1, 0, 0, 6, 5], blurb: "Breakdown mit kurzen Ausbrüchen." },
  { id: "schwarzertakt", title: "Schwarzer Takt", kind: "stage", level: "pro", bpm: 150, bars: 40, genre: "Deathcore", genreId: "deathcore", feel: "blast", style: "chug", seq: [0, 0, 1, 0, 3, 0], blurb: "Blast und wieder runter in die Hälfte." },
  { id: "werkshalle", title: "Werkshalle", kind: "stage", level: "beginner", bpm: 108, bars: 24, genre: "Industrial", genreId: "industrial", feel: "stomp", style: "riff", seq: [0, 0, 3, 5], blurb: "Stampfen auf jeder Viertel." },
  { id: "stahlpuls", title: "Stahlpuls", kind: "stage", level: "intermediate", bpm: 124, bars: 32, genre: "Industrial", genreId: "industrial", feel: "stomp", style: "riff", seq: [0, 3, 5, 3, 0, 7], blurb: "Maschine, aber mit Melodie." },
  { id: "nachtschicht", title: "Nachtschicht", kind: "stage", level: "pro", bpm: 134, bars: 40, genre: "Industrial", genreId: "industrial", feel: "stomp", style: "chug", seq: [0, 1, 0, 5, 0, 3, 6, 5], blurb: "Enger Puls, wenig Gnade." },
];

const DRUM_EXERCISES: Piece[] = [
  { id: "kick", title: "Viertel-Kick", instrument: "drums", kind: "exercise", level: "beginner", bpm: 80, bars: 8, focus: "Bassdrum auf jeder Viertel", custom: () => ({ kick: "x...x...x...x..." }) },
  { id: "snare", title: "Backbeat", instrument: "drums", kind: "exercise", level: "beginner", bpm: 80, bars: 8, focus: "Snare auf 2 und 4", custom: () => ({ snare: "....x.......x..." }) },
  { id: "hat", title: "Achtel-Hi-Hat", instrument: "drums", kind: "exercise", level: "beginner", bpm: 90, bars: 8, focus: "Rechte Hand gleichmäßig", custom: () => ({ hat: "x.x.x.x.x.x.x.x.", snare: "....x.......x...", kick: "x.......x......." }) },
  { id: "rock", title: "Einfacher Rockbeat", instrument: "drums", kind: "exercise", level: "beginner", bpm: 100, bars: 12, focus: "Kick, Snare, Hat zusammen", feel: "rock" },
  { id: "kick8", title: "Achtel-Bassdrum", instrument: "drums", kind: "exercise", level: "beginner", bpm: 92, bars: 8, focus: "Fuß in Achteln, Hände bleiben", custom: () => ({ kick: "x.x.x.x.x.x.x.x.", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." }) },
  { id: "hat16", title: "Sechzehntel-Hi-Hat", instrument: "drums", kind: "exercise", level: "intermediate", bpm: 96, bars: 8, focus: "Handgelenk locker lassen", custom: () => ({ hat: "xxxxxxxxxxxxxxxx", snare: "....x.......x...", kick: "x.......x...x..." }) },
  { id: "open", title: "Offene Hi-Hat", instrument: "drums", kind: "exercise", level: "intermediate", bpm: 100, bars: 8, focus: "Offen auf dem Offbeat", custom: () => ({ hat: "x.x.x.x.x.o.x.x.x.o.", snare: "....x.......x...", kick: "x.......x......." }) },
  { id: "ride", title: "Ride-Pattern", instrument: "drums", kind: "exercise", level: "intermediate", bpm: 108, bars: 12, focus: "Rechte Hand auf der Ride", feel: "train" },
  { id: "half", title: "Halftime", instrument: "drums", kind: "exercise", level: "intermediate", bpm: 92, bars: 8, focus: "Snare nur auf 3", feel: "halftime" },
  { id: "gallop", title: "Gallop", instrument: "drums", kind: "exercise", level: "intermediate", bpm: 126, bars: 8, focus: "Fuß: lang, kurz-kurz", feel: "gallop" },
  { id: "fill", title: "Tom-Fill", instrument: "drums", kind: "exercise", level: "intermediate", bpm: 104, bars: 8, focus: "Alle vier Takte ein Fill", custom: (bar) => (bar % 4 === 3 ? { hat: "x.x.x.x.x.x.....", kick: "x...............", tom1: "........x.x.....", tom2: "..........x.x...", floor: ".............x.x" } : { hat: "x.x.x.x.x.x.x.x.", snare: "....x.......x...", kick: "x.......x......." }) },
  { id: "stomp", title: "Stampfer", instrument: "drums", kind: "exercise", level: "beginner", bpm: 100, bars: 8, focus: "Kick und Snare zusammen", feel: "stomp" },
  { id: "dbeat", title: "D-Beat", instrument: "drums", kind: "exercise", level: "pro", bpm: 150, bars: 8, focus: "Kick gegen die Snare", feel: "dbeat" },
  { id: "blast", title: "Blastbeat", instrument: "drums", kind: "exercise", level: "pro", bpm: 160, bars: 8, focus: "Achtel, Hände und Fuß", feel: "blast" },
  { id: "linear", title: "Linear", instrument: "drums", kind: "exercise", level: "pro", bpm: 110, bars: 8, focus: "Nie zwei Stimmen zugleich", custom: () => ({ hat: "x...x...x...x...", snare: ".x...x...x...x..", kick: "..x...x...x...x." }) },
];

const GUITAR_EXERCISES: Piece[] = [
  { id: "opens", title: "Leersaiten", instrument: "guitar", kind: "exercise", level: "beginner", bpm: 72, bars: 6, focus: "Jede Saite vier Viertel", custom: stringQuarters(["e", "b", "g", "d", "a", "E"]) },
  { id: "low-e", title: "Viertel auf E", instrument: "guitar", kind: "exercise", level: "beginner", bpm: 80, bars: 8, focus: "Tiefe E-Saite, Bund 0", custom: () => ({ E: "0...0...0...0..." }) },
  { id: "power", title: "Powerchords", instrument: "guitar", kind: "exercise", level: "beginner", bpm: 88, bars: 8, focus: "E und A zusammen", custom: (bar) => powerChord([0, 5, 7, 3][bar % 4] ?? 0) },
  { id: "eighths", title: "Achtel-Anschlag", instrument: "guitar", kind: "exercise", level: "beginner", bpm: 100, bars: 8, focus: "Gleichmäßige Achtel", custom: (bar) => powerChord([0, 5][bar % 2] ?? 0, "x.x.x.x.x.x.x.x.") },
  { id: "chroma", title: "Chromatik", instrument: "guitar", kind: "exercise", level: "beginner", bpm: 76, bars: 8, focus: "Vier Bünde aufwärts", custom: (bar) => { const start = (bar % 4) * 4; const frets = [0, 1, 2, 3].map((step) => (start + step) % 12); return { E: frets.map((fret) => `${fret > 9 ? String.fromCharCode(97 + fret - 10) : fret}...`).join("") }; } },
  { id: "penta", title: "Pentatonik", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 96, bars: 8, focus: "Moll-Pentatonik in Achteln", style: "riff", seq: [0, 3, 5, 7, 10, 7, 5, 3] },
  { id: "chug8", title: "Palm-Mute Achtel", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 110, bars: 8, focus: "Dämpfen, nicht schlagen", style: "chug", seq: [0, 0, 0, 3] },
  { id: "chug16", title: "Sechzehntel-Chugs", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 96, bars: 8, focus: "Alle Sechzehntel auf E", custom: () => ({ E: "0000000000000000" }) },
  { id: "switch", title: "Saitenwechsel", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 90, bars: 8, focus: "E und A im Wechsel", custom: () => ({ E: "0...0...5...5...", a: "..3...3...7...7." }) },
  { id: "sync", title: "Synkopenriff", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 112, bars: 8, focus: "Nicht auf jede Viertel", custom: () => ({ E: "0..0..3.5..0..3.", a: "2.....5.7.....5." }) },
  { id: "gallopg", title: "Gallop-Riff", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 132, bars: 8, focus: "Lang, kurz-kurz", custom: () => ({ E: "0..00...0..33...", a: "2.....2.2.....5." }) },
  { id: "changes", title: "Akkordwechsel", instrument: "guitar", kind: "exercise", level: "intermediate", bpm: 120, bars: 8, focus: "Jeder Takt ein neuer Griff", custom: (bar) => powerChord([0, 3, 5, 7, 8, 7, 5, 3][bar] ?? 0, "x.x.x.x.x.x.x.x.") },
  { id: "arp", title: "Arpeggio", instrument: "guitar", kind: "exercise", level: "pro", bpm: 92, bars: 8, focus: "Eine Note pro Saite", custom: (bar) => (bar % 2 === 0 ? quarters([{ lane: "E", fret: 0 }, { lane: "a", fret: 2 }, { lane: "d", fret: 2 }, { lane: "g", fret: 2 }]) : quarters([{ lane: "g", fret: 4 }, { lane: "d", fret: 4 }, { lane: "a", fret: 2 }, { lane: "E", fret: 0 }])) },
  { id: "high", title: "Hohe Lage", instrument: "guitar", kind: "exercise", level: "pro", bpm: 108, bars: 8, focus: "Ab Bund 12", style: "lead", seq: [0, 3, 5, 7, 5, 3] },
  { id: "metalriff", title: "Metal-Riff", instrument: "guitar", kind: "exercise", level: "pro", bpm: 150, bars: 8, focus: "Sechzehntel, zwei Saiten", style: "chug", seq: [0, 0, 0, 1, 0, 3, 0, 6] },
];

const cache = new Map<string, Chart>();

function piecesFor(instrument: Instrument): Piece[] {
  if (instrument === "drums") {
    return [
      ...DRUM_EXERCISES,
      ...SONGS.map((song) => ({ ...song, instrument: "drums" as const })),
    ];
  }
  return [
    ...GUITAR_EXERCISES,
    ...SONGS.map((song) => ({ ...song, instrument: "guitar" as const })),
  ];
}

export function getChart(id: string): Chart | undefined {
  const cached = cache.get(id);
  if (cached) return cached;
  const instrument: Instrument | null = id.startsWith("drums-")
    ? "drums"
    : id.startsWith("guitar-")
      ? "guitar"
      : null;
  if (!instrument) return undefined;
  const raw = id.slice(instrument.length + 1);
  const piece = piecesFor(instrument).find((item) => item.id === raw);
  if (!piece) return undefined;
  const chart = buildChart(piece);
  cache.set(chart.id, chart);
  return chart;
}

export function listCharts(instrument: Instrument, kind: "exercise" | "stage"): Chart[] {
  return piecesFor(instrument)
    .filter((piece) => piece.kind === kind)
    .map((piece) => getChart(`${instrument}-${piece.id}`)!);
}

export function listLevels(): Level[] {
  return ["beginner", "intermediate", "pro"];
}

export { GENRES };
