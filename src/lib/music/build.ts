import type { Chart, ChartNote, GuitarLane, Instrument, LaneId, Level } from "@/lib/music/model";

export type Feel =
  | "rock"
  | "punk"
  | "halftime"
  | "gallop"
  | "dbeat"
  | "blast"
  | "stomp"
  | "train";

export type GStyle = "strum" | "chug" | "riff" | "lead";
export type Part = "intro" | "verse" | "chorus" | "break";
type Grid = Partial<Record<LaneId, string>>;

export type Piece = {
  id: string;
  title: string;
  instrument: Instrument;
  kind: "exercise" | "stage";
  level: Level;
  bpm: number;
  bars: number;
  genre?: string;
  genreId?: string;
  focus?: string;
  blurb?: string;
  feel?: Feel;
  style?: GStyle;
  seq?: number[];
  custom?: (bar: number) => Grid;
};

const FILLS: Record<"easy" | "full", Grid> = {
  easy: { hat: "x.x.x.x.x.x.x.x.", kick: "x...............", snare: "....x.......x.xx" },
  full: {
    hat: "x.x.x.x.x.x.....",
    kick: "x...............",
    tom1: "........x.x.....",
    tom2: "..........x.x...",
    floor: ".............x.x",
  },
};

function fretChar(fret: number): string {
  const value = Math.max(0, Math.min(22, fret));
  if (value < 10) return String(value);
  return String.fromCharCode(97 + value - 10);
}

function parseFret(char: string): number {
  if (char >= "0" && char <= "9") return Number(char);
  return 10 + char.charCodeAt(0) - 97;
}

function paint(pattern: string, fret: number): string {
  return pattern.replaceAll("x", fretChar(fret));
}

function repeatChar(char: string, count: number): string {
  return char.repeat(Math.max(0, count));
}

function quarters(events: { lane: LaneId; fret: number }[]): Grid {
  const grid: Grid = {};
  events.forEach((event, index) => {
    const cell = repeatChar(".", index * 4) + fretChar(event.fret) + repeatChar(".", 15 - index * 4);
    grid[event.lane] = mergeRow(grid[event.lane], cell);
  });
  return grid;
}

function mergeRow(current: string | undefined, next: string): string {
  if (!current) return next;
  return current
    .split("")
    .map((char, index) => (next[index] && next[index] !== "." ? next[index]! : char))
    .join("");
}

function drumBar(feel: Feel, part: Part, barInPart: number, level: Level, fill: boolean): Grid {
  if (fill) return level === "beginner" ? FILLS.easy : FILLS.full;
  const chorus = part === "chorus";
  const busy = chorus || level === "pro";
  const alt = barInPart % 2 === 1;

  if (feel === "halftime" || part === "break") {
    const grid: Grid = {
      kick: alt ? "x.......x...x..." : "x...............",
      snare: "........x.......",
      hat: busy ? "xxxxxxxxxxxxxxxx" : "x.x.x.x.x.x.x.x.",
    };
    if (chorus && barInPart === 0) grid.crash = "x...............";
    if (level !== "beginner") grid.floor = "x...............";
    return grid;
  }

  if (feel === "gallop") {
    const grid: Grid = {
      kick: level === "beginner" ? "x..x....x..x...." : "x..xx...x..xx...",
      snare: "....x.......x...",
      ride: busy ? "xxxxxxxxxxxxxxxx" : "x.x.x.x.x.x.x.x.",
    };
    if (chorus && barInPart === 0) grid.crash = "x...............";
    return grid;
  }

  if (feel === "dbeat") {
    return {
      kick: "x..x..x.x..x..x.",
      snare: "..x...x...x...x.",
      hat: "xxxxxxxxxxxxxxxx",
      ...(chorus && barInPart === 0 ? { crash: "x..............." } : {}),
    };
  }

  if (feel === "blast") {
    return {
      kick: "x.x.x.x.x.x.x.x.",
      snare: "x.x.x.x.x.x.x.x.",
      hat: "xxxxxxxxxxxxxxxx",
      ...(barInPart % 4 === 0 ? { crash: "x..............." } : {}),
    };
  }

  if (feel === "stomp") {
    const grid: Grid = alt
      ? {
          kick: "x...x...x...x...",
          snare: "....x.......x...",
          hat: busy ? "xxxxxxxxxxxxxxxx" : "x.x.x.x.x.x.x.x.",
        }
      : {
          kick: "x...x...x...x...",
          snare: "x...x...x...x...",
          floor: "x...x...x...x...",
          hat: "x.x.x.x.x.x.x.x.",
        };
    if (chorus && barInPart === 0) grid.crash = "x...............";
    return grid;
  }

  if (feel === "train") {
    return {
      kick: alt ? "x...x.x.x......." : "x.......x...x...",
      snare: "....x.......x...",
      ride: busy ? "xxxxxxxxxxxxxxxx" : "x.x.x.x.x.x.x.x.",
      ...(chorus && barInPart === 0 ? { crash: "x..............." } : {}),
    };
  }

  if (feel === "punk") {
    return {
      kick: alt ? "x...x...x...x..." : "x.......x.......",
      snare: "....x.......x...",
      hat: busy ? "xxxxxxxxxxxxxxxx" : "x.x.x.x.x.x.x.x.",
      ...(chorus && barInPart === 0 ? { crash: "x..............." } : {}),
    };
  }

  const grid: Grid = {
    kick: busy ? (alt ? "x...x.x.x...x..." : "x...x...x...x...") : alt ? "x.........x....." : "x.......x.......",
    snare: "....x.......x...",
    hat:
      chorus && level !== "beginner"
        ? "x.x.x.x.x.o.x.o."
        : busy
          ? "xxxxxxxxxxxxxxxx"
          : "x.x.x.x.x.x.x.x.",
  };
  if (part === "intro") {
    return {
      kick: "x.......x.......",
      hat: "x.x.x.x.x.x.x.x.",
    };
  }
  if (chorus && barInPart === 0) grid.crash = "x...............";
  return grid;
}

function guitarBar(
  style: GStyle,
  seq: number[],
  part: Part,
  absoluteBar: number,
  level: Level,
): Grid {
  const root = seq[Math.floor(absoluteBar / 2) % seq.length] ?? 0;
  if (style === "strum") {
    const eighths = (part === "chorus" || level === "pro") && level !== "beginner";
    const pattern = eighths ? "x.x.x.x.x.x.x.x." : "x...x...x...x...";
    const grid: Grid = {
      E: paint(pattern, root),
      a: paint(level === "beginner" ? "x...x...x...x..." : pattern, root + 2),
    };
    return grid;
  }
  if (style === "chug") {
    const pattern =
      part === "break"
        ? "x.......x......."
        : level === "beginner"
          ? "x...x...x...x..."
          : level === "intermediate"
            ? "x.x.x.x.x.x.x.x."
            : "xxxxxxxxxxxxxxxx";
    let step = absoluteBar * 8;
    const low = pattern
      .split("")
      .map((char) => {
        if (char === ".") return ".";
        const fret = seq[step % seq.length] ?? 0;
        step += 1;
        return fretChar(fret);
      })
      .join("");
    const fifth = low
      .split("")
      .map((char, index) => (index % 4 === 0 && char !== "." ? fretChar(parseFret(char) + 2) : "."))
      .join("");
    return level === "beginner" ? { E: low } : { E: low, a: fifth };
  }
  if (style === "lead") {
    const step = level === "pro" && part === "chorus" ? 1 : 2;
    let cursor = absoluteBar * Math.floor(16 / step);
    let row = "";
    for (let index = 0; index < 16; index += 1) {
      if (index % step === 0) {
        row += fretChar((seq[cursor % seq.length] ?? 0) + (part === "chorus" ? 12 : 7));
        cursor += 1;
      } else row += ".";
    }
    return { g: row };
  }
  const step = level === "pro" ? 1 : 2;
  let cursor = absoluteBar * Math.floor(16 / step);
  let row = "";
  for (let index = 0; index < 16; index += 1) {
    if (index % step === 0) {
      row += fretChar(seq[cursor % seq.length] ?? 0);
      cursor += 1;
    } else row += ".";
  }
  return { E: row };
}

function form(piece: Piece): Part[] {
  if (piece.custom || piece.kind === "exercise") {
    return Array.from({ length: piece.bars }, () => "verse");
  }
  const intro = piece.level === "beginner" ? 0 : 4;
  const shape: Part[] =
    piece.level === "pro"
      ? ["verse", "chorus", "break", "chorus"]
      : ["verse", "chorus", "verse", "chorus"];
  const rest = Math.max(shape.length, piece.bars - intro);
  const base = Math.floor(rest / shape.length);
  let leftover = rest - base * shape.length;
  const parts: Part[] = Array.from({ length: intro }, () => "intro");
  for (const name of shape) {
    const extra = leftover > 0 ? 1 : 0;
    leftover -= extra;
    for (let index = 0; index < base + extra; index += 1) parts.push(name);
  }
  return parts.slice(0, piece.bars);
}

function pushGrid(notes: ChartNote[], bpm: number, bar: number, grid: Grid) {
  const sixteenth = 60000 / bpm / 4;
  const start = bar * sixteenth * 16;
  for (const [lane, row] of Object.entries(grid)) {
    if (!row) continue;
    const cells = row.padEnd(16, ".").slice(0, 16);
    for (let index = 0; index < cells.length; index += 1) {
      const char = cells[index]!;
      if (char === "." || char === " ") continue;
      const note: ChartNote = {
        time: Math.round(start + index * sixteenth),
        lane: lane as LaneId,
      };
      if (char === "o") note.open = true;
      else if (char === "x") note.open = false;
      else note.fret = parseFret(char);
      notes.push(note);
    }
  }
}

export function buildChart(piece: Piece): Chart {
  const parts = form(piece);
  const notes: ChartNote[] = [];
  let run = 0;
  parts.forEach((part, bar) => {
    run = bar === 0 || parts[bar - 1] !== part ? 0 : run + 1;
    const ending =
      piece.kind === "stage" &&
      piece.level !== "beginner" &&
      (part === "verse" || part === "chorus") &&
      bar + 1 < parts.length &&
      parts[bar + 1] !== part &&
      run >= 3;
    if (piece.instrument === "drums") {
      const grid = piece.custom
        ? piece.custom(bar)
        : drumBar(piece.feel ?? "rock", part, run, piece.level, ending);
      pushGrid(notes, piece.bpm, bar, grid);
      return;
    }
    const grid = piece.custom
      ? piece.custom(bar)
      : guitarBar(piece.style ?? "strum", piece.seq ?? [0, 5, 7, 5], part, bar, piece.level);
    pushGrid(notes, piece.bpm, bar, grid);
  });
  notes.sort((a, b) => a.time - b.time || a.lane.localeCompare(b.lane));
  const unique: ChartNote[] = [];
  for (const note of notes) {
    const prev = unique[unique.length - 1];
    if (prev && prev.time === note.time && prev.lane === note.lane) {
      if (note.open) prev.open = true;
      continue;
    }
    unique.push(note);
  }
  return {
    id: `${piece.instrument}-${piece.id}`,
    title: piece.title,
    instrument: piece.instrument,
    kind: piece.kind,
    level: piece.level,
    genre: piece.genre,
    genreId: piece.genreId,
    bpm: piece.bpm,
    bars: piece.bars,
    focus: piece.focus,
    blurb: piece.blurb,
    notes: unique,
  };
}

export function powerChord(fret: number, pattern = "x...x...x...x..."): Grid {
  return { E: paint(pattern, fret), a: paint(pattern, fret + 2) };
}

export function stringQuarters(order: GuitarLane[], fret = 0): (bar: number) => Grid {
  return (bar) => {
    const lane = order[bar % order.length] ?? "E";
    return { [lane]: paint("x...x...x...x...", fret) };
  };
}

export { quarters, paint, fretChar };
