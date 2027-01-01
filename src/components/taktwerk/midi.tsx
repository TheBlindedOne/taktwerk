import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTaktwerk } from "@/lib/music/store";

export type MidiHit = {
  note: number;
  velocity: number;
  perf: number;
};

type MidiValue = {
  supported: boolean | null;
  inputs: { id: string; name: string }[];
  error: string | null;
  last: MidiHit | null;
  listening: boolean;
  connect: () => void;
};

const MidiContext = createContext<MidiValue | null>(null);
const listeners = new Set<(hit: MidiHit) => void>();

export function onMidi(listener: (hit: MidiHit) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function MidiProvider({ children }: { children: ReactNode }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [inputs, setInputs] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<MidiHit | null>(null);
  const [listening, setListening] = useState(false);
  const [access, setAccess] = useState<MIDIAccess | null>(null);

  useEffect(() => {
    setSupported(typeof navigator !== "undefined" && "requestMIDIAccess" in navigator);
  }, []);

  useEffect(() => {
    if (!access) return;
    const refresh = () => {
      const list: { id: string; name: string }[] = [];
      access.inputs.forEach((input) => {
        list.push({ id: input.id, name: input.name || "MIDI-Eingang" });
      });
      setInputs(list);
    };
    const onMessage = (event: MIDIMessageEvent) => {
      const data = event.data;
      if (!data || data.length < 3) return;
      const status = data[0]! & 0xf0;
      const velocity = data[2] ?? 0;
      if (status !== 0x90 || velocity <= 0) return;
      const input = event.target as MIDIInput | null;
      const selected = useTaktwerk.getState().settings.midiId;
      if (selected && input?.id && selected !== input.id) return;
      const hit: MidiHit = {
        note: data[1] ?? 0,
        velocity,
        perf: event.timeStamp || performance.now(),
      };
      setLast(hit);
      listeners.forEach((listener) => listener(hit));
    };
    const bind = () => {
      refresh();
      access.inputs.forEach((input) => {
        input.onmidimessage = onMessage;
      });
    };
    bind();
    access.onstatechange = bind;
    return () => {
      access.onstatechange = null;
      access.inputs.forEach((input) => {
        input.onmidimessage = null;
      });
    };
  }, [access]);

  const connect = () => {
    if (!navigator.requestMIDIAccess) {
      setSupported(false);
      setError("Dieser Browser hat kein USB-MIDI.");
      return;
    }
    setError(null);
    void navigator
      .requestMIDIAccess({ sysex: false })
      .then((midi) => {
        setAccess(midi);
        setListening(true);
        setSupported(true);
      })
      .catch(() => {
        setError("MIDI wurde blockiert. Erlaube den Zugriff und versuch es noch einmal.");
      });
  };

  const value = useMemo(
    () => ({ supported, inputs, error, last, listening, connect }),
    [supported, inputs, error, last, listening],
  );

  return <MidiContext.Provider value={value}>{children}</MidiContext.Provider>;
}

export function useMidi() {
  const value = useContext(MidiContext);
  if (!value) throw new Error("MIDI fehlt");
  return value;
}
