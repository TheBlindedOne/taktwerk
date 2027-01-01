import { Star } from "lucide-react";
import { critique, starsFor } from "@/lib/music/critique";
import { getChart } from "@/lib/music/catalog";
import { laneName, type PlayResult } from "@/lib/music/model";

export function SummaryScreen({
  chartId,
  result,
  isBest,
  onRetry,
  onBack,
}: {
  chartId: string;
  result: PlayResult;
  isBest: boolean;
  onRetry: () => void;
  onBack: () => void;
}) {
  const chart = getChart(chartId);
  const text = critique(result);
  const stars = starsFor(result.accuracy);
  const total = result.perfect + result.early + result.late + result.miss;

  return (
    <main className="safe-b min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-5 py-8">
        <p className="text-xs font-medium tracking-widest text-accent uppercase">
          {isBest ? "Neuer Bestwert" : "Runde zu Ende"}
        </p>
        <h1 className="mt-2 font-display text-5xl leading-none">{chart?.title ?? "Fertig"}</h1>
        <p className="mt-3 font-display text-3xl">{text.headline}</p>
        <div className="mt-4 flex items-end gap-6">
          <p className="font-display text-7xl leading-none tabular-nums">{result.accuracy}%</p>
          <div>
            <div className="flex gap-1" aria-label={`${stars} von 3`}>
              {[0, 1, 2].map((index) => (
                <Star
                  key={index}
                  className={`size-5 ${index < stars ? "fill-accent text-accent" : "text-dim"}`}
                />
              ))}
            </div>
            <p className="mt-1 tabular-nums text-muted">{result.score} Punkte</p>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          <Stat label="Genau" value={result.perfect} tone="text-perfect" />
          <Stat label="Zu früh" value={result.early} tone="text-early" />
          <Stat label="Zu spät" value={result.late} tone="text-late" />
          <Stat label="Daneben" value={result.miss} tone="text-muted" />
        </dl>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="rounded-lg border border-line bg-surface p-4">
            <h2 className="font-display text-2xl">Was sitzt</h2>
            <ul className="mt-2 space-y-2 text-sm text-muted">
              {text.good.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
          <article className="rounded-lg border border-line bg-surface p-4">
            <h2 className="font-display text-2xl">Woran noch</h2>
            <ul className="mt-2 space-y-2 text-sm text-muted">
              {text.work.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        </div>
        <ul className="mt-6">
          {result.lanes.map((lane) => {
            const laneTotal = lane.perfect + lane.early + lane.late + lane.miss;
            const hits = laneTotal - lane.miss;
            return (
              <li key={lane.lane} className="border-b border-line py-3">
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <span className="font-medium">{laneName(lane.lane)}</span>
                  <span className="tabular-nums text-sm text-muted">
                    {laneTotal ? Math.round((hits / laneTotal) * 100) : 0}%
                  </span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-elevated">
                  <span className="bg-perfect" style={{ width: share(lane.perfect, laneTotal) }} />
                  <span className="bg-early" style={{ width: share(lane.early, laneTotal) }} />
                  <span className="bg-late" style={{ width: share(lane.late, laneTotal) }} />
                  <span className="bg-dim" style={{ width: share(lane.miss, laneTotal) }} />
                </div>
              </li>
            );
          })}
        </ul>
        {total === 0 ? <p className="mt-4 text-sm text-dim">In dieser Runde kam kein Schlag an.</p> : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="h-12 rounded-full bg-accent px-5 font-semibold text-accent-foreground"
          >
            Nochmal
          </button>
          <button
            type="button"
            onClick={onBack}
            className="h-12 rounded-full border border-line px-5 font-semibold"
          >
            Zurück zur Liste
          </button>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="bg-surface px-3 py-3">
      <dt className="text-xs text-dim">{label}</dt>
      <dd className={`font-display text-3xl tabular-nums ${tone}`}>{value}</dd>
    </div>
  );
}

function share(count: number, total: number) {
  return `${total ? (count / total) * 100 : 0}%`;
}
