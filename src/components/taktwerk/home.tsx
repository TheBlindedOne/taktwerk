import { ModeSwitch } from "@/components/taktwerk/ui";
import { useMidi } from "@/components/taktwerk/midi";
import { useTaktwerk } from "@/lib/music/store";

type HomeProps = {
  onOpen: (view: "kit" | "exercises" | "stages" | "settings") => void;
};

export function Home({ onOpen }: HomeProps) {
  const mode = useTaktwerk((state) => state.settings.mode);
  const patch = useTaktwerk((state) => state.patch);
  const last = useTaktwerk((state) => state.last);
  const midi = useMidi();
  const status =
    midi.supported === false
      ? "Tippen statt USB"
      : midi.listening && midi.inputs.length > 0
        ? midi.inputs.length === 1
          ? midi.inputs[0]!.name
          : `${midi.inputs.length} MIDI-Eingänge`
        : "MIDI nicht verbunden";

  const rows = [
    {
      id: "kit" as const,
      index: "01",
      title: mode === "drums" ? "Schlagzeug verbinden" : "Gitarre verbinden",
      text: mode === "drums" ? "Nitro Max, Pads, Zuordnung" : "USB-Amp, Griffbrett, MIDI",
    },
    { id: "exercises" as const, index: "02", title: "Übungen", text: "Einsteiger bis Profi" },
    { id: "stages" as const, index: "03", title: "Stages", text: "Eigene Songs, nach Genre" },
    { id: "settings" as const, index: "04", title: "Einstellungen", text: "Lautstärke, Tempo, Versatz" },
  ];

  return (
    <main className="safe-b min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 py-6 sm:py-10">
        <p className="text-xs font-medium tracking-widest text-accent uppercase">Übungsraum</p>
        <h1 className="mt-2 font-display text-6xl leading-none sm:text-7xl">TAKTWERK</h1>
        <p className="mt-3 max-w-sm text-muted">Schlagzeug und E-Gitarre. Noten von rechts, treffen auf der Linie.</p>
        <div className="mt-6">
          <ModeSwitch value={mode} onChange={(next) => patch({ mode: next })} />
        </div>
        <p className="mt-3 text-sm text-dim">{status}</p>
        <nav className="mt-8 border-t border-line" aria-label="Hauptmenü">
          {rows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => onOpen(row.id)}
              className="flex w-full items-baseline gap-4 border-b border-line py-5 text-left"
            >
              <span className="w-8 font-display text-xl text-accent">{row.index}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-3xl leading-none">{row.title}</span>
                <span className="mt-1 block text-sm text-muted">{row.text}</span>
              </span>
            </button>
          ))}
        </nav>
        <div className="mt-auto pt-8">
          {last ? (
            <p className="text-sm text-muted">
              Zuletzt <span className="text-foreground">{last.title}</span>
              <span className="tabular-nums"> · {last.accuracy}%</span>
            </p>
          ) : (
            <p className="text-sm text-dim">Noch keine Runde. Die erste Übung dauert unter eine Minute.</p>
          )}
        </div>
      </div>
    </main>
  );
}
