import { useState } from "react";
import { Screen } from "@/components/taktwerk/ui";
import { listCharts } from "@/lib/music/catalog";
import { formatClock, GENRES, LEVEL_LABEL, type Level } from "@/lib/music/model";
import { useTaktwerk } from "@/lib/music/store";

export function LibraryScreen({
  kind,
  onBack,
  onPlay,
}: {
  kind: "exercise" | "stage";
  onBack: () => void;
  onPlay: (chartId: string) => void;
}) {
  const mode = useTaktwerk((state) => state.settings.mode);
  const scores = useTaktwerk((state) => state.scores);
  const [level, setLevel] = useState<Level | "all">("all");
  const [genre, setGenre] = useState(GENRES[0]!.id);
  const charts = listCharts(mode, kind).filter((chart) => {
    if (kind === "exercise") return level === "all" || chart.level === level;
    return chart.genreId === genre;
  });

  return (
    <Screen
      title={kind === "exercise" ? "Übungen" : "Stages"}
      kicker={mode === "drums" ? "Schlagzeug" : "Gitarre"}
      onBack={onBack}
    >
      {kind === "stage" ? (
        <>
          <div className="flex gap-2 overflow-x-auto pb-3" aria-label="Genres">
            {GENRES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={genre === item.id}
                onClick={() => setGenre(item.id)}
                className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${
                  genre === item.id ? "bg-accent text-accent-foreground" : "border border-line text-muted"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <p className="mb-2 text-sm text-dim">
            Eigene Stücke in diesen Stilrichtungen. Geschützte Originalsongs sind nicht dabei, damit du die
            Seite frei hosten kannst.
          </p>
        </>
      ) : (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-3" aria-label="Niveau">
          {(["all", "beginner", "intermediate", "pro"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={level === item}
              onClick={() => setLevel(item)}
              className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${
                level === item ? "bg-accent text-accent-foreground" : "border border-line text-muted"
              }`}
            >
              {item === "all" ? "Alle" : LEVEL_LABEL[item]}
            </button>
          ))}
        </div>
      )}
      <ul>
        {charts.map((chart) => {
          const best = scores[chart.id];
          const length = chart.bars * 4 * (60000 / chart.bpm);
          return (
            <li key={chart.id}>
              <button
                type="button"
                onClick={() => onPlay(chart.id)}
                className="flex w-full items-center gap-3 border-b border-line py-4 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-2xl leading-none">{chart.title}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {chart.focus ?? chart.blurb} · {chart.bpm} BPM · {formatClock(length)} ·{" "}
                    {LEVEL_LABEL[chart.level]}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums text-accent">{best ? `${best.accuracy}%` : "Neu"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}
