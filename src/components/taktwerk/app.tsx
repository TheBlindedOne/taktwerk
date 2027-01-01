import { useEffect, useState } from "react";
import { Home } from "@/components/taktwerk/home";
import { KitScreen } from "@/components/taktwerk/kit";
import { LibraryScreen } from "@/components/taktwerk/library";
import { MidiProvider } from "@/components/taktwerk/midi";
import { PlayScreen } from "@/components/taktwerk/play";
import { SettingsScreen } from "@/components/taktwerk/settings";
import { SummaryScreen } from "@/components/taktwerk/summary";
import { getChart } from "@/lib/music/catalog";
import type { PlayResult } from "@/lib/music/model";
import { useTaktwerk } from "@/lib/music/store";

type Origin = "exercises" | "stages";

type View =
  | { name: "home" }
  | { name: "kit" }
  | { name: "settings" }
  | { name: "exercises" }
  | { name: "stages" }
  | { name: "play"; chartId: string; back: Origin }
  | { name: "summary"; chartId: string; back: Origin; result: PlayResult; isBest: boolean };

export function Taktwerk() {
  const [view, setView] = useState<View>({ name: "home" });
  const setHydrated = useTaktwerk((state) => state.setHydrated);
  const saveScore = useTaktwerk((state) => state.saveScore);

  useEffect(() => {
    void useTaktwerk.persist.rehydrate().finally(() => setHydrated());
  }, [setHydrated]);

  const chart = view.name === "play" || view.name === "summary" ? getChart(view.chartId) : undefined;

  return (
    <MidiProvider>
      {view.name === "home" ? (
        <Home
          onOpen={(name) => {
            if (name === "kit") setView({ name: "kit" });
            else if (name === "settings") setView({ name: "settings" });
            else if (name === "exercises") setView({ name: "exercises" });
            else setView({ name: "stages" });
          }}
        />
      ) : null}
      {view.name === "kit" ? <KitScreen onBack={() => setView({ name: "home" })} /> : null}
      {view.name === "settings" ? <SettingsScreen onBack={() => setView({ name: "home" })} /> : null}
      {view.name === "exercises" ? (
        <LibraryScreen
          kind="exercise"
          onBack={() => setView({ name: "home" })}
          onPlay={(chartId) => setView({ name: "play", chartId, back: "exercises" })}
        />
      ) : null}
      {view.name === "stages" ? (
        <LibraryScreen
          kind="stage"
          onBack={() => setView({ name: "home" })}
          onPlay={(chartId) => setView({ name: "play", chartId, back: "stages" })}
        />
      ) : null}
      {view.name === "play" && chart ? (
        <PlayScreen
          key={chart.id}
          chart={chart}
          onExit={() => setView(view.back === "stages" ? { name: "stages" } : { name: "exercises" })}
          onDone={(result) => {
            const isBest = saveScore(result, chart.title);
            setView({ name: "summary", chartId: chart.id, back: view.back, result, isBest });
          }}
        />
      ) : null}
      {view.name === "summary" ? (
        <SummaryScreen
          chartId={view.chartId}
          result={view.result}
          isBest={view.isBest}
          onRetry={() => setView({ name: "play", chartId: view.chartId, back: view.back })}
          onBack={() => setView(view.back === "stages" ? { name: "stages" } : { name: "exercises" })}
        />
      ) : null}
    </MidiProvider>
  );
}
