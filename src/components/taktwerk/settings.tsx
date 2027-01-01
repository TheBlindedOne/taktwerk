import { useState } from "react";
import { Screen, SliderField } from "@/components/taktwerk/ui";
import { useTaktwerk } from "@/lib/music/store";

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const settings = useTaktwerk((state) => state.settings);
  const patch = useTaktwerk((state) => state.patch);
  const resetScores = useTaktwerk((state) => state.resetScores);
  const [armedReset, setArmedReset] = useState(false);

  return (
    <Screen title="Einstellungen" kicker="Mischpult" onBack={onBack}>
      <section>
        <h2 className="font-display text-2xl">Lautstärke</h2>
        <SliderField
          label="Gesamt"
          min={0}
          max={1}
          step={0.01}
          value={settings.master}
          display={`${Math.round(settings.master * 100)}%`}
          onChange={(master) => patch({ master })}
        />
        <SliderField
          label="Instrument"
          min={0}
          max={1}
          step={0.01}
          value={settings.instrumentVol}
          display={`${Math.round(settings.instrumentVol * 100)}%`}
          onChange={(instrumentVol) => patch({ instrumentVol })}
        />
        <SliderField
          label="Metronom"
          min={0}
          max={1}
          step={0.01}
          value={settings.metronome}
          display={`${Math.round(settings.metronome * 100)}%`}
          onChange={(metronome) => patch({ metronome })}
        />
        <SliderField
          label="Hilfston"
          min={0}
          max={1}
          step={0.01}
          value={settings.cues}
          display={`${Math.round(settings.cues * 100)}%`}
          onChange={(cues) => patch({ cues })}
        />
        <p className="mt-2 text-sm text-dim">Der Hilfston spielt die Noten leise mit. Zum Prüfen runterdrehen.</p>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-2xl">Timing</h2>
        <SliderField
          label="Scroll"
          min={0.7}
          max={1.5}
          step={0.05}
          value={settings.scroll}
          display={`${settings.scroll.toFixed(2)}×`}
          onChange={(scroll) => patch({ scroll })}
        />
        <SliderField
          label="Fenster"
          min={80}
          max={180}
          step={5}
          value={settings.windowMs}
          display={`${settings.windowMs} ms`}
          onChange={(windowMs) =>
            patch({
              windowMs,
              perfectMs: Math.min(settings.perfectMs, windowMs - 10),
            })
          }
        />
        <SliderField
          label="Genau"
          min={25}
          max={80}
          step={5}
          value={settings.perfectMs}
          display={`${settings.perfectMs} ms`}
          onChange={(perfectMs) => patch({ perfectMs: Math.min(perfectMs, settings.windowMs - 10) })}
        />
        <SliderField
          label="Versatz"
          min={-80}
          max={80}
          step={1}
          value={settings.offsetMs}
          display={`${settings.offsetMs > 0 ? "+" : ""}${settings.offsetMs} ms`}
          onChange={(offsetMs) => patch({ offsetMs })}
        />
        <p className="mt-2 text-sm text-dim">
          Alles lila? Versatz nach rechts. Alles rot? Nach links. Einzählen bleibt auf der Eins.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={settings.countIn}
          onClick={() => patch({ countIn: !settings.countIn })}
          className="mt-4 flex h-12 w-full items-center justify-between rounded-md border border-line bg-surface px-4"
        >
          <span>Einzählen</span>
          <span className={settings.countIn ? "text-accent" : "text-dim"}>
            {settings.countIn ? "An" : "Aus"}
          </span>
        </button>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-2xl">Fortschritt</h2>
        <button
          type="button"
          onClick={() => {
            if (!armedReset) {
              setArmedReset(true);
              return;
            }
            resetScores();
            setArmedReset(false);
          }}
          className="mt-3 h-12 rounded-md border border-line px-4 text-muted"
        >
          {armedReset ? "Wirklich löschen" : "Bestwerte löschen"}
        </button>
      </section>
    </Screen>
  );
}
