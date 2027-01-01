import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { onMidi } from "@/components/taktwerk/midi";
import { Mixer } from "@/lib/music/audio";
import {
  chartLengthMs,
  drumFromCode,
  formatClock,
  guitarFromCode,
  lanesFor,
  LEVEL_LABEL,
  pitchOf,
  type Chart,
  type ChartNote,
  type GuitarLane,
  type JudgmentName,
  type LaneId,
  type LaneStat,
  type PlayResult,
} from "@/lib/music/model";
import { useTaktwerk, type Settings } from "@/lib/music/store";

type LiveNote = ChartNote & {
  state: "pending" | JudgmentName;
  judgedAt: number;
};

type Phase = "ready" | "play" | "pause";

const JUDGE_LABEL: Record<JudgmentName, string> = {
  perfect: "Genau",
  early: "Zu früh",
  late: "Zu spät",
  miss: "Daneben",
};

function classify(dt: number, perfectMs: number): Exclude<JudgmentName, "miss"> {
  if (Math.abs(dt) <= perfectMs) return "perfect";
  return dt < 0 ? "early" : "late";
}

function emptyStats(chart: Chart): Record<string, LaneStat> {
  const stats: Record<string, LaneStat> = {};
  for (const lane of lanesFor(chart.instrument)) {
    stats[lane.id] = { lane: lane.id, perfect: 0, early: 0, late: 0, miss: 0, drift: 0 };
  }
  return stats;
}

export function PlayScreen({
  chart,
  onExit,
  onDone,
}: {
  chart: Chart;
  onExit: () => void;
  onDone: (result: PlayResult) => void;
}) {
  const settings = useTaktwerk((state) => state.settings);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const [phase, setPhase] = useState<Phase>("ready");
  const phaseRef = useRef<Phase>("ready");
  const [hud, setHud] = useState({ score: 0, combo: 0, accuracy: 100, songMs: 0, judge: null as JudgmentName | null });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const mixerRef = useRef<Mixer | null>(null);
  const notesRef = useRef<LiveNote[]>([]);
  const statsRef = useRef(emptyStats(chart));
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const strayRef = useRef(0);
  const audioStartRef = useRef(0);
  const nextBeatRef = useRef(0);
  const cueRef = useRef(0);
  const runningRef = useRef(false);
  const endedRef = useRef(false);
  const rafRef = useRef(0);
  const timerRef = useRef(0);
  const lastHudRef = useRef(0);
  const judgeRef = useRef<{ kind: JudgmentName; at: number } | null>(null);
  const recentRef = useRef<Record<string, number>>({});
  const sparksRef = useRef<{ x: number; y: number; color: string; at: number }[]>([]);
  const length = chartLengthMs(chart);

  const songNow = () => {
    const mixer = mixerRef.current;
    if (!mixer) return -10_000;
    return (mixer.ctx.currentTime - audioStartRef.current) * 1000;
  };

  const publish = (songMs: number) => {
    const stats = statsRef.current;
    let perfect = 0;
    let early = 0;
    let late = 0;
    let miss = 0;
    for (const lane of Object.values(stats)) {
      perfect += lane.perfect;
      early += lane.early;
      late += lane.late;
      miss += lane.miss;
    }
    const total = perfect + early + late + miss;
    const accuracy = total ? Math.round(((perfect + (early + late) * 0.55) / total) * 100) : 100;
    const mark = judgeRef.current;
    const judge = mark && performance.now() - mark.at < 560 ? mark.kind : null;
    setHud({ score: scoreRef.current, combo: comboRef.current, accuracy, songMs, judge });
  };

  const apply = (note: LiveNote, dt: number, kind: Exclude<JudgmentName, "miss">) => {
    note.state = kind;
    note.judgedAt = performance.now();
    const stat = statsRef.current[note.lane];
    if (stat) {
      stat[kind] += 1;
      stat.drift += dt;
    }
    comboRef.current += 1;
    maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
    const base = kind === "perfect" ? 100 : 60;
    scoreRef.current += Math.round(base * (1 + Math.min(comboRef.current, 40) * 0.04));
    judgeRef.current = { kind, at: performance.now() };
    publish(songNow());
  };

  const miss = (note: LiveNote) => {
    note.state = "miss";
    note.judgedAt = performance.now();
    const stat = statsRef.current[note.lane];
    if (stat) stat.miss += 1;
    comboRef.current = 0;
    judgeRef.current = { kind: "miss", at: performance.now() };
  };

  const findLane = (lane: LaneId, time: number, windowMs: number) => {
    let best: { note: LiveNote; dt: number; abs: number } | null = null;
    for (const note of notesRef.current) {
      if (note.state !== "pending" || note.lane !== lane) continue;
      const dt = time - note.time;
      if (dt < -windowMs || dt > windowMs) continue;
      const abs = Math.abs(dt);
      if (!best || abs < best.abs) best = { note, dt, abs };
    }
    return best;
  };

  const findPitch = (midi: number, time: number, windowMs: number) => {
    let best: { note: LiveNote; dt: number; abs: number } | null = null;
    for (const note of notesRef.current) {
      if (note.state !== "pending" || note.fret === undefined) continue;
      if (pitchOf(note.lane as GuitarLane, note.fret) !== midi) continue;
      const dt = time - note.time;
      if (dt < -windowMs || dt > windowMs) continue;
      const abs = Math.abs(dt);
      if (!best || abs < best.abs) best = { note, dt, abs };
    }
    return best;
  };

  const timeOf = (perf: number) => {
    const mixer = mixerRef.current;
    if (!mixer) return 0;
    const nowSong = (mixer.ctx.currentTime - audioStartRef.current) * 1000;
    return nowSong - (performance.now() - perf) + settingsRef.current.offsetMs;
  };

  const strike = (match: { note: LiveNote; dt: number } | null, sound: ChartNote, velocity: number, key: string, perf: number) => {
    if (perf - (recentRef.current[key] ?? 0) < 35) return;
    recentRef.current[key] = perf;
    mixerRef.current?.hit(sound, velocity);
    const windowMs = settingsRef.current.windowMs;
    if (!match) {
      strayRef.current += 1;
      return;
    }
    if (Math.abs(match.dt) > windowMs) return;
    const kind = classify(match.dt, settingsRef.current.perfectMs);
    apply(match.note, match.dt, kind);
    const lanes = lanesFor(chart.instrument);
    const index = lanes.findIndex((lane) => lane.id === match.note.lane);
    const canvas = canvasRef.current;
    if (canvas && index >= 0) {
      const colors = readColors();
      sparksRef.current.push({
        x: hitX(canvas),
        y: ((index + 0.5) / lanes.length) * canvas.clientHeight,
        color: colors[kind],
        at: performance.now(),
      });
    }
  };

  const finish = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    runningRef.current = false;
    window.clearInterval(timerRef.current);
    window.cancelAnimationFrame(rafRef.current);
    const stats = statsRef.current;
    const lanes = lanesFor(chart.instrument)
      .map((lane) => stats[lane.id]!)
      .filter((lane) => lane.perfect + lane.early + lane.late + lane.miss > 0);
    let perfect = 0;
    let early = 0;
    let late = 0;
    let miss = 0;
    for (const lane of lanes) {
      perfect += lane.perfect;
      early += lane.early;
      late += lane.late;
      miss += lane.miss;
    }
    const total = perfect + early + late + miss;
    const accuracy = total ? Math.round(((perfect + (early + late) * 0.55) / total) * 100) : 0;
    const result: PlayResult = {
      chartId: chart.id,
      score: scoreRef.current,
      comboMax: maxComboRef.current,
      accuracy,
      perfect,
      early,
      late,
      miss,
      stray: strayRef.current,
      lanes,
    };
    mixerRef.current?.close();
    mixerRef.current = null;
    onDoneRef.current(result);
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 2 || height < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const nextW = Math.floor(width * dpr);
    const nextH = Math.floor(height * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = readColors();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
    const lanes = lanesFor(chart.instrument);
    const laneH = height / lanes.length;
    const xHit = hitX(canvas);
    const song = runningRef.current ? songNow() : -4000;
    const px = Math.min(540, Math.max(240, width * 0.9)) * settingsRef.current.scroll;
    lanes.forEach((_, index) => {
      const y = index * laneH;
      ctx.fillStyle = index % 2 === 0 ? colors.elevated : colors.background;
      ctx.fillRect(0, y, width, laneH);
      ctx.strokeStyle = colors.line;
      ctx.beginPath();
      ctx.moveTo(0, y + laneH - 0.5);
      ctx.lineTo(width, y + laneH - 0.5);
      ctx.stroke();
    });
    ctx.fillStyle = colors.accent;
    ctx.fillRect(xHit - 1.5, 0, 3, height);
    const now = performance.now();
    for (const note of notesRef.current) {
      if (note.state !== "pending" && now - note.judgedAt > 320) continue;
      const x = xHit + ((note.time - song) / 1000) * px;
      if (x < -36 || x > width + 48) continue;
      const index = lanes.findIndex((lane) => lane.id === note.lane);
      if (index < 0) continue;
      const y = index * laneH + laneH / 2;
      const color =
        note.state === "pending"
          ? colors.foreground
          : note.state === "miss"
            ? colors.late
            : colors[note.state];
      ctx.globalAlpha = note.state === "miss" ? 0.45 : 1;
      if (note.fret !== undefined) {
        roundRect(ctx, x - 14, y - 12, 28, 24, 5, color);
        ctx.fillStyle = colors.ink;
        ctx.font = "600 13px Outfit, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(note.fret), x, y + 1);
      } else if (note.open) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const wide = note.lane === "crash" || note.lane === "ride" ? 18 : 13;
        roundRect(ctx, x - wide, y - 7, wide * 2, 14, 7, color);
      }
      ctx.globalAlpha = 1;
    }
    sparksRef.current = sparksRef.current.filter((spark) => now - spark.at < 280);
    for (const spark of sparksRef.current) {
      const age = (now - spark.at) / 280;
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = 2;
      for (let index = 0; index < 4; index += 1) {
        const angle = (Math.PI / 2) * index + 0.4;
        const len = 8 + age * 14;
        ctx.beginPath();
        ctx.moveTo(spark.x, spark.y);
        ctx.lineTo(spark.x + Math.cos(angle) * len, spark.y + Math.sin(angle) * len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  };

  const loop = () => {
    if (!runningRef.current) return;
    const song = songNow();
    const windowMs = settingsRef.current.windowMs;
    let missedNow = false;
    for (const note of notesRef.current) {
      if (note.state === "pending" && song > note.time + windowMs) {
        miss(note);
        missedNow = true;
      }
    }
    draw();
    const due = song < 0 ? 70 : 200;
    if (missedNow || performance.now() - lastHudRef.current > due) {
      lastHudRef.current = performance.now();
      publish(song);
    }
    if (song > length + windowMs + 600) {
      finish();
      return;
    }
    rafRef.current = window.requestAnimationFrame(loop);
  };

  const pump = () => {
    const mixer = mixerRef.current;
    if (!mixer || !runningRef.current) return;
    const look = 160;
    const song = songNow();
    const beatMs = 60000 / chart.bpm;
    while (nextBeatRef.current <= song + look && nextBeatRef.current <= length) {
      const when = audioStartRef.current + nextBeatRef.current / 1000;
      const beat = Math.round(nextBeatRef.current / beatMs);
      if (when >= mixer.ctx.currentTime - 0.03) {
        mixer.click(when, ((beat % 4) + 4) % 4 === 0);
      }
      nextBeatRef.current += beatMs;
    }
    const notes = notesRef.current;
    while (cueRef.current < notes.length && notes[cueRef.current]!.time <= song + look) {
      const note = notes[cueRef.current]!;
      const when = audioStartRef.current + note.time / 1000;
      if (when >= mixer.ctx.currentTime - 0.03) mixer.cue(note, when);
      cueRef.current += 1;
    }
  };

  const start = () => {
    if (phaseRef.current === "play" || endedRef.current) return;
    phaseRef.current = "play";
    const mixer = new Mixer();
    mixer.resume();
    mixer.setMix(mixOf(settingsRef.current));
    mixerRef.current = mixer;
    notesRef.current = chart.notes.map((note) => ({ ...note, state: "pending", judgedAt: 0 }));
    statsRef.current = emptyStats(chart);
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    strayRef.current = 0;
    const beatMs = 60000 / chart.bpm;
    const countMs = settingsRef.current.countIn ? beatMs * 4 : 0;
    audioStartRef.current = mixer.ctx.currentTime + countMs / 1000;
    nextBeatRef.current = -countMs;
    cueRef.current = 0;
    judgeRef.current = null;
    runningRef.current = true;
    phaseRef.current = "play";
    setPhase("play");
    timerRef.current = window.setInterval(pump, 25);
    rafRef.current = window.requestAnimationFrame(loop);
    publish(-countMs);
  };

  const pause = () => {
    if (phaseRef.current !== "play") return;
    runningRef.current = false;
    phaseRef.current = "pause";
    window.clearInterval(timerRef.current);
    window.cancelAnimationFrame(rafRef.current);
    void mixerRef.current?.ctx.suspend();
    setPhase("pause");
  };

  const resume = () => {
    const mixer = mixerRef.current;
    if (!mixer || phaseRef.current !== "pause") return;
    const frozen = songNow();
    const go = () => {
      if (phaseRef.current === "play" && runningRef.current) return;
      audioStartRef.current = mixer.ctx.currentTime - frozen / 1000;
      runningRef.current = true;
      phaseRef.current = "play";
      setPhase("play");
      window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(pump, 25);
      rafRef.current = window.requestAnimationFrame(loop);
    };
    mixer.resume();
    if (mixer.ctx.state === "running") go();
    else void mixer.ctx.resume().then(go);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (phaseRef.current === "ready" && event.code === "Enter") {
        event.preventDefault();
        start();
        return;
      }
      if (phaseRef.current !== "play") return;
      if (chart.instrument === "drums") {
        const hit = drumFromCode(event.code);
        if (!hit) return;
        event.preventDefault();
        const time = timeOf(performance.now());
        const match = findLane(hit.lane, time, settingsRef.current.windowMs);
        strike(match, { time: 0, lane: hit.lane, open: hit.open }, 0.9, hit.lane, performance.now());
        return;
      }
      const lane = guitarFromCode(event.code);
      if (!lane) return;
      event.preventDefault();
      const time = timeOf(performance.now());
      const match = findLane(lane, time, settingsRef.current.windowMs);
      const fret = match?.note.fret ?? 0;
      strike(match, { time: 0, lane, fret }, 0.85, lane, performance.now());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chart]);

  useEffect(() => {
    const stop = onMidi((hit) => {
      if (phaseRef.current !== "play") return;
      const time = timeOf(hit.perf);
      const velocity = hit.velocity / 127;
      if (chart.instrument === "drums") {
        const lane = settingsRef.current.drumMap[String(hit.note)];
        if (!lane) return;
        const open = hit.note === 46 || hit.note === 23 || hit.note === 21;
        const match = findLane(lane, time, settingsRef.current.windowMs);
        strike(match, { time: 0, lane, open }, velocity, `m${lane}`, hit.perf);
        return;
      }
      const match = findPitch(hit.note, time, settingsRef.current.windowMs);
      const sound = match?.note ?? { time: 0, lane: "E" as const, fret: Math.max(0, hit.note - 40) };
      strike(match, { time: 0, lane: sound.lane, fret: sound.fret }, velocity, `p${hit.note}`, hit.perf);
    });
    return () => {
      stop();
    };
  }, [chart]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  useEffect(() => {
    mixerRef.current?.setMix(mixOf(settings));
  }, [settings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const observer = new ResizeObserver(() => draw());
    if (canvas) observer.observe(canvas);
    draw();
    return () => {
      observer.disconnect();
      runningRef.current = false;
      window.clearInterval(timerRef.current);
      window.cancelAnimationFrame(rafRef.current);
      mixerRef.current?.close();
      mixerRef.current = null;
    };
  }, []);

  const lanes = lanesFor(chart.instrument);
  const count =
    phase === "play" && hud.songMs < 0
      ? String(Math.min(4, Math.max(1, Math.floor((hud.songMs + (60000 / chart.bpm) * 4) / (60000 / chart.bpm)) + 1)))
      : null;
  const progress = Math.max(0, Math.min(1, hud.songMs / length));

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <header className="safe-x flex items-center gap-3 border-b border-line py-2">
        <button
          type="button"
          onClick={onExit}
          className="h-11 shrink-0 rounded-full border border-line px-3 text-sm"
        >
          Zurück
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl leading-none">{chart.title}</h1>
          <p className="text-xs text-muted">
            {chart.bpm} BPM · {LEVEL_LABEL[chart.level]}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl leading-none tabular-nums">{hud.score}</p>
          <p className="text-xs tabular-nums text-muted">{hud.accuracy}%</p>
        </div>
        <button
          type="button"
          aria-label={phase === "pause" ? "Weiter" : "Pause"}
          onClick={() => (phase === "pause" ? resume() : pause())}
          disabled={phase === "ready"}
          className="grid size-11 place-items-center rounded-full border border-line disabled:opacity-40"
        >
          {phase === "pause" ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      </header>
      <div className="h-1 bg-line">
        <div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="relative flex min-h-0 flex-1">
        <div ref={labelRef} className="flex w-24 shrink-0 flex-col border-r border-line sm:w-32">
          {lanes.map((lane) => (
            <button
              key={lane.id}
              type="button"
              className="pad-hit flex min-h-11 flex-1 flex-col items-start justify-center border-b border-line px-2 text-left"
              onPointerDown={(event) => {
                if (phaseRef.current !== "play") return;
                event.preventDefault();
                const time = timeOf(performance.now());
                if (chart.instrument === "drums") {
                  const match = findLane(lane.id, time, settingsRef.current.windowMs);
                  strike(match, { time: 0, lane: lane.id }, 0.8, lane.id, performance.now());
                  return;
                }
                const match = findLane(lane.id, time, settingsRef.current.windowMs);
                strike(
                  match,
                  { time: 0, lane: lane.id, fret: match?.note.fret ?? 0 },
                  0.8,
                  lane.id,
                  performance.now(),
                );
              }}
            >
              <span className="font-display text-lg leading-none">{lane.name}</span>
              <span className="key-hint text-xs text-dim">{lane.key}</span>
            </button>
          ))}
        </div>
        <canvas ref={canvasRef} className="h-full min-w-0 flex-1" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {count ? <p className="font-display text-7xl text-accent">{count}</p> : null}
          {!count && hud.judge && phase === "play" ? (
            <p className={`font-display text-5xl ${judgeClass(hud.judge)}`}>{JUDGE_LABEL[hud.judge]}</p>
          ) : null}
          {hud.combo >= 8 && phase === "play" && !count ? (
            <p className="absolute top-4 font-display text-xl text-accent tabular-nums">{hud.combo}</p>
          ) : null}
        </div>
        {phase !== "play" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
            <div className="pointer-events-auto w-full max-w-sm rounded-lg border border-line bg-elevated px-5 py-6 text-center">
              <p className="font-display text-4xl">{phase === "pause" ? "Pause" : chart.title}</p>
              <p className="mt-2 text-sm text-muted">
                {chart.instrument === "drums"
                  ? "Teile links antippen, Tasten oder das Kit. Grün ist genau, lila zu früh, rot zu spät."
                  : "Saiten links, Tasten 1 bis 6 oder die Gitarre. Grün ist genau, lila zu früh, rot zu spät."}
              </p>
              <button
                type="button"
                onClick={phase === "pause" ? resume : start}
                className="mt-5 h-12 rounded-full bg-accent px-6 font-semibold text-accent-foreground"
              >
                {phase === "pause" ? "Weiter" : "Start"}
              </button>
              <p className="mt-3 text-xs tabular-nums text-dim">
                {formatClock(length)} · Hilfston und Metronom laufen mit
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function mixOf(settings: Settings) {
  return {
    master: settings.master,
    instrument: settings.instrumentVol,
    metronome: settings.metronome,
    cues: settings.cues,
  };
}

function hitX(canvas: HTMLCanvasElement) {
  const labels = canvas.parentElement?.querySelector("div")?.clientWidth ?? 96;
  const total = canvas.parentElement?.clientWidth ?? canvas.clientWidth + labels;
  return Math.max(22, Math.min(canvas.clientWidth * 0.38, total * 0.25 - labels));
}

function readColors() {
  const style = getComputedStyle(document.documentElement);
  const pick = (name: string) => style.getPropertyValue(name).trim();
  return {
    background: pick("--color-background"),
    elevated: pick("--color-elevated"),
    foreground: pick("--color-foreground"),
    accent: pick("--color-accent"),
    line: pick("--color-line"),
    perfect: pick("--color-perfect"),
    early: pick("--color-early"),
    late: pick("--color-late"),
    ink: pick("--color-accent-foreground"),
  };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function judgeClass(kind: JudgmentName) {
  if (kind === "perfect") return "text-perfect";
  if (kind === "early") return "text-early";
  return "text-late";
}
