export type Instrument = "drums" | "guitar";
export type Level = "beginner" | "intermediate" | "pro";
export type DrumLane =
  | "crash"
  | "ride"
  | "hat"
  | "tom1"
  | "tom2"
  | "snare"
  | "floor"
  | "kick";
export type GuitarLane = "e" | "b" | "g" | "d" | "a" | "E";
export type LaneId = DrumLane | GuitarLane;

export type ChartNote = {
  time: number;
  lane: LaneId;
  fret?: number;
  open?: boolean;
};

export type Chart = {
  id: string;
  title: string;
  instrument: Instrument;
  kind: "exercise" | "stage";
  level: Level;
  genre?: string;
  genreId?: string;
  bpm: number;
  bars: number;
  focus?: string;
  blurb?: string;
  notes: ChartNote[];
};

export type JudgmentName = "perfect" | "early" | "late" | "miss";

export type LaneStat = {
  lane: LaneId;
  perfect: number;
  early: number;
  late: number;
  miss: number;
  drift: number;
};

export type PlayResult = {
  chartId: string;
  score: number;
  comboMax: number;
  accuracy: number;
  perfect: number;
  early: number;
  late: number;
  miss: number;
  stray: number;
  lanes: LaneStat[];
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "Einsteiger",
  intermediate: "Fortgeschritten",
  pro: "Profi",
};

export const DRUM_LANES: { id: DrumLane; name: string; key: string; code: string }[] = [
  { id: "crash", name: "Crash", key: "A", code: "KeyA" },
  { id: "ride", name: "Ride", key: "L", code: "KeyL" },
  { id: "hat", name: "Hi-Hat", key: "J", code: "KeyJ" },
  { id: "tom1", name: "Tom 1", key: "D", code: "KeyD" },
  { id: "tom2", name: "Tom 2", key: "K", code: "KeyK" },
  { id: "snare", name: "Snare", key: "F", code: "KeyF" },
  { id: "floor", name: "Floor", key: "S", code: "KeyS" },
  { id: "kick", name: "Kick", key: "␣", code: "Space" },
];

export const GUITAR_LANES: {
  id: GuitarLane;
  name: string;
  key: string;
  code: string;
  open: number;
}[] = [
  { id: "e", name: "e", key: "1", code: "Digit1", open: 64 },
  { id: "b", name: "H", key: "2", code: "Digit2", open: 59 },
  { id: "g", name: "G", key: "3", code: "Digit3", open: 55 },
  { id: "d", name: "D", key: "4", code: "Digit4", open: 50 },
  { id: "a", name: "A", key: "5", code: "Digit5", open: 45 },
  { id: "E", name: "E", key: "6", code: "Digit6", open: 40 },
];

export const GENRES: { id: string; name: string }[] = [
  { id: "rock", name: "Rock" },
  { id: "hardrock", name: "Hard Rock" },
  { id: "alternative", name: "Alternative" },
  { id: "metal", name: "Heavy Metal" },
  { id: "melodeath", name: "Melodic Death" },
  { id: "metalcore", name: "Metalcore" },
  { id: "deathcore", name: "Deathcore" },
  { id: "industrial", name: "Industrial" },
];

export const NITRO_MAX: { note: number; lane: DrumLane; zone: string }[] = [
  { note: 36, lane: "kick", zone: "Kick" },
  { note: 38, lane: "snare", zone: "Snare" },
  { note: 40, lane: "snare", zone: "Snare-Rim" },
  { note: 37, lane: "snare", zone: "Cross-Stick" },
  { note: 48, lane: "tom1", zone: "Tom 1" },
  { note: 50, lane: "tom1", zone: "Tom-1-Rim" },
  { note: 45, lane: "tom2", zone: "Tom 2" },
  { note: 47, lane: "tom2", zone: "Tom-2-Rim" },
  { note: 43, lane: "floor", zone: "Floor Tom" },
  { note: 58, lane: "floor", zone: "Floor-Rim" },
  { note: 41, lane: "floor", zone: "Tom 4" },
  { note: 39, lane: "floor", zone: "Tom-4-Rim" },
  { note: 42, lane: "hat", zone: "Hi-Hat zu" },
  { note: 44, lane: "hat", zone: "Hi-Hat-Pedal" },
  { note: 46, lane: "hat", zone: "Hi-Hat auf" },
  { note: 23, lane: "hat", zone: "Hi-Hat halb" },
  { note: 21, lane: "hat", zone: "Splash" },
  { note: 49, lane: "crash", zone: "Crash" },
  { note: 57, lane: "crash", zone: "Crash 2" },
  { note: 55, lane: "crash", zone: "Crash-Rand" },
  { note: 51, lane: "ride", zone: "Ride" },
  { note: 53, lane: "ride", zone: "Ride-Bell" },
  { note: 59, lane: "ride", zone: "Ride-Rand" },
];

export function defaultDrumMap(): Record<string, DrumLane> {
  const map: Record<string, DrumLane> = {};
  for (const row of NITRO_MAX) map[String(row.note)] = row.lane;
  return map;
}

export function laneName(id: LaneId): string {
  return (
    DRUM_LANES.find((lane) => lane.id === id)?.name ??
    GUITAR_LANES.find((lane) => lane.id === id)?.name ??
    id
  );
}

export function lanesFor(instrument: Instrument) {
  return instrument === "drums" ? DRUM_LANES : GUITAR_LANES;
}

export function drumFromCode(code: string): { lane: DrumLane; open: boolean } | null {
  if (code === "KeyH") return { lane: "hat", open: true };
  const lane = DRUM_LANES.find((item) => item.code === code);
  return lane ? { lane: lane.id, open: false } : null;
}

export function guitarFromCode(code: string): GuitarLane | null {
  return GUITAR_LANES.find((item) => item.code === code)?.id ?? null;
}

export function pitchOf(lane: GuitarLane, fret: number): number {
  const open = GUITAR_LANES.find((item) => item.id === lane)?.open ?? 40;
  return open + fret;
}

export function placeGuitarNote(midi: number): { lane: GuitarLane; fret: number } | null {
  let best: { lane: GuitarLane; fret: number; score: number } | null = null;
  for (const lane of GUITAR_LANES) {
    const fret = midi - lane.open;
    if (fret < 0 || fret > 15) continue;
    const score = fret + (fret > 12 ? 4 : 0);
    if (!best || score < best.score) best = { lane: lane.id, fret, score };
  }
  return best ? { lane: best.lane, fret: best.fret } : null;
}

export function chartLengthMs(chart: Chart): number {
  const beat = 60000 / chart.bpm;
  const fromBars = chart.bars * 4 * beat;
  const last = chart.notes.length ? chart.notes[chart.notes.length - 1]!.time : 0;
  return Math.max(fromBars, last + beat);
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}
