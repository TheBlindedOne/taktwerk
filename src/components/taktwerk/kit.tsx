import { useEffect, useRef, useState } from "react";
import { Screen } from "@/components/taktwerk/ui";
import { useMidi } from "@/components/taktwerk/midi";
import { Mixer } from "@/lib/music/audio";
import {
  DRUM_LANES,
  GUITAR_LANES,
  NITRO_MAX,
  placeGuitarNote,
  type DrumLane,
  type GuitarLane,
} from "@/lib/music/model";
import { useTaktwerk } from "@/lib/music/store";

const PADS: { id: DrumLane; name: string; x: string; y: string; size: string }[] = [
  { id: "crash", name: "Crash", x: "22%", y: "12%", size: "size-16" },
  { id: "ride", name: "Ride", x: "78%", y: "14%", size: "size-16" },
  { id: "hat", name: "Hat", x: "18%", y: "36%", size: "size-14" },
  { id: "tom1", name: "Tom 1", x: "48%", y: "28%", size: "size-14" },
  { id: "tom2", name: "Tom 2", x: "76%", y: "40%", size: "size-14" },
  { id: "snare", name: "Snare", x: "38%", y: "56%", size: "size-16" },
  { id: "floor", name: "Floor", x: "74%", y: "64%", size: "size-16" },
  { id: "kick", name: "Kick", x: "46%", y: "80%", size: "size-16" },
];

export function KitScreen({ onBack }: { onBack: () => void }) {
  const mode = useTaktwerk((state) => state.settings.mode);
  const midiId = useTaktwerk((state) => state.settings.midiId);
  const drumMap = useTaktwerk((state) => state.settings.drumMap);
  const patch = useTaktwerk((state) => state.patch);
  const setDrumNote = useTaktwerk((state) => state.setDrumNote);
  const resetMap = useTaktwerk((state) => state.resetMap);
  const instrumentVol = useTaktwerk((state) => state.settings.instrumentVol);
  const master = useTaktwerk((state) => state.settings.master);
  const midi = useMidi();
  const mixer = useRef<Mixer | null>(null);
  const [armed, setArmed] = useState<DrumLane | null>(null);
  const [learn, setLearn] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [fret, setFret] = useState<{ lane: GuitarLane; fret: number } | null>(null);
  const [log, setLog] = useState("Noch kein Schlag.");

  const seenHit = useRef(midi.last?.perf ?? -1);

  useEffect(() => {
    return () => mixer.current?.close();
  }, []);

  const ensure = () => {
    if (!mixer.current) mixer.current = new Mixer();
    mixer.current.resume();
    mixer.current.setMix({ master, instrument: instrumentVol, metronome: 0, cues: 0 });
    return mixer.current;
  };

  useEffect(() => {
    if (!midi.last || midi.last.perf === seenHit.current) return;
    seenHit.current = midi.last.perf;
    const hit = midi.last;
    if (mode === "drums") {
      if (learn && armed) {
        setDrumNote(hit.note, armed);
        setLog(`Note ${hit.note} liegt jetzt auf ${DRUM_LANES.find((lane) => lane.id === armed)?.name}.`);
      }
      const lane = drumMap[String(hit.note)];
      if (lane) {
        setActive(lane);
        ensure().hit({ time: 0, lane, open: hit.note === 46 || hit.note === 23 }, hit.velocity / 127);
        if (!learn || !armed) {
          const zone = NITRO_MAX.find((row) => row.note === hit.note)?.zone;
          setLog(`${zone ?? `Note ${hit.note}`} · Velocity ${hit.velocity}`);
        }
      } else if (!learn || !armed) {
        setLog(`Note ${hit.note} ist nicht zugeordnet.`);
      }
      return;
    }
    const placed = placeGuitarNote(hit.note);
    if (!placed) {
      setLog(`Note ${hit.note} liegt außerhalb des Griffbretts.`);
      return;
    }
    setFret(placed);
    setActive(placed.lane);
    ensure().hit({ time: 0, lane: placed.lane, fret: placed.fret }, hit.velocity / 127);
    const name = GUITAR_LANES.find((lane) => lane.id === placed.lane)?.name;
    setLog(`${name}-Saite · Bund ${placed.fret} · Velocity ${hit.velocity}`);
  }, [midi.last]);

  const tapDrum = (lane: DrumLane) => {
    setActive(lane);
    if (learn) setArmed(lane);
    ensure().hit({ time: 0, lane, open: false }, 0.85);
    const name = DRUM_LANES.find((item) => item.id === lane)?.name;
    setLog(learn ? `${name} gewählt. Jetzt das Pad schlagen.` : `${name} am Bildschirm.`);
  };

  const tapFret = (lane: GuitarLane, value: number) => {
    setFret({ lane, fret: value });
    setActive(lane);
    ensure().hit({ time: 0, lane, fret: value }, 0.8);
    const name = GUITAR_LANES.find((item) => item.id === lane)?.name;
    setLog(`${name}-Saite · Bund ${value}`);
  };

  return (
    <Screen
      title={mode === "drums" ? "Schlagzeug" : "Gitarre"}
      kicker="Verbinden"
      onBack={onBack}
    >
      <div className="rounded-lg border border-line bg-elevated p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-medium">MIDI-Eingang</p>
          <button
            type="button"
            onClick={midi.connect}
            className="h-11 rounded-full bg-accent px-4 font-semibold text-accent-foreground"
          >
            {midi.listening ? "Erneut suchen" : "MIDI erlauben"}
          </button>
        </div>
        {midi.supported === false ? (
          <p className="mt-3 text-sm text-muted">
            Safari auf iPhone und iPad kann kein USB-MIDI. Tippe die Pads an — am Windows-PC mit Chrome oder
            Edge spricht das Nitro Max direkt mit der Seite.
          </p>
        ) : (
          <label className="mt-3 block text-sm text-muted">
            Gerät
            <select
              className="mt-1 h-12 w-full rounded-md border border-line bg-surface px-3 text-foreground"
              value={midiId ?? ""}
              onChange={(event) => patch({ midiId: event.target.value || null })}
            >
              <option value="">Alle Eingänge</option>
              {midi.inputs.map((input) => (
                <option key={input.id} value={input.id}>
                  {input.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {midi.error ? <p className="mt-2 text-sm text-late">{midi.error}</p> : null}
        <p className="mt-3 text-sm text-foreground">{log}</p>
      </div>

      {mode === "drums" ? (
        <>
          <div className="relative mx-auto mt-6 aspect-[4/5] w-full max-w-sm">
            {PADS.map((pad) => {
              const on = active === pad.id;
              const chosen = armed === pad.id;
              return (
                <button
                  key={pad.id}
                  type="button"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    tapDrum(pad.id);
                  }}
                  className={`pad-hit absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-xs font-semibold ${pad.size} ${
                    on
                      ? "border-accent bg-accent text-accent-foreground"
                      : chosen
                        ? "border-accent bg-surface text-accent"
                        : "border-line bg-surface text-foreground"
                  }`}
                  style={{ left: pad.x, top: pad.y }}
                >
                  {pad.name}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={learn}
              onClick={() => {
                setLearn((value) => !value);
                setArmed(null);
              }}
              className={`h-11 rounded-full px-4 text-sm font-semibold ${
                learn ? "bg-accent text-accent-foreground" : "border border-line text-muted"
              }`}
            >
              Pad zuordnen
            </button>
            <button
              type="button"
              onClick={() => {
                resetMap();
                setLog("Alesis Nitro Max wieder geladen.");
              }}
              className="h-11 rounded-full border border-line px-4 text-sm font-semibold text-muted"
            >
              Nitro Max laden
            </button>
          </div>
          <p className="mt-3 text-sm text-dim">
            Werkseinstellung vom Nitro Max ist schon drin. USB an den Rechner, Chrome oder Edge, dann MIDI
            erlauben. Ein Schlag lässt das Teil hier aufleuchten.
          </p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {DRUM_LANES.map((lane) => {
              const notes = Object.entries(drumMap)
                .filter(([, id]) => id === lane.id)
                .map(([note]) => note)
                .sort((a, b) => Number(a) - Number(b));
              return (
                <li key={lane.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                  <span>{lane.name}</span>
                  <span className="tabular-nums text-muted">{notes.length ? notes.join(" · ") : "—"}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto">
            <div className="min-w-[36rem]">
              <div className="mb-1 grid grid-cols-[2rem_repeat(13,minmax(0,1fr))] text-center text-xs text-dim">
                <span />
                {Array.from({ length: 13 }, (_, index) => (
                  <span key={index}>{index}</span>
                ))}
              </div>
              {GUITAR_LANES.map((lane) => (
                <div key={lane.id} className="grid grid-cols-[2rem_repeat(13,minmax(0,1fr))]">
                  <span className="grid place-items-center font-display text-lg">{lane.name}</span>
                  {Array.from({ length: 13 }, (_, value) => {
                    const on = fret?.lane === lane.id && fret.fret === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-label={`${lane.name} Bund ${value}`}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          tapFret(lane.id, value);
                        }}
                        className={`pad-hit h-11 border-b border-l border-line ${
                          on ? "bg-accent text-accent-foreground" : "bg-surface text-transparent"
                        }`}
                      >
                        ·
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <p className="mt-4 text-sm text-dim">
            Stimmung E-A-D-G-H-E. Der Verstärker muss per USB eine MIDI-Note schicken. Die Saite leuchtet auf
            dem Bund, den die Tonhöhe trifft. Ohne MIDI tippst du das Griffbrett an.
          </p>
        </>
      )}
    </Screen>
  );
}
