import { laneName, type LaneStat, type PlayResult } from "@/lib/music/model";

export function starsFor(accuracy: number): number {
  if (accuracy >= 90) return 3;
  if (accuracy >= 75) return 2;
  if (accuracy >= 55) return 1;
  return 0;
}

export function critique(result: PlayResult): { headline: string; good: string[]; work: string[] } {
  const good: string[] = [];
  const work: string[] = [];
  const played = result.perfect + result.early + result.late + result.miss;
  const headline =
    result.accuracy >= 92
      ? "Das sitzt."
      : result.accuracy >= 80
        ? "Schon sehr spielbar."
        : result.accuracy >= 65
          ? "Der Takt ist da, die Kanten noch nicht."
          : "Noch holprig. Genau dafür ist der Raum da.";

  if (result.perfect > result.early + result.late) {
    good.push("Die meisten Treffer liegen genau auf der Linie.");
  } else if (result.accuracy >= 75) {
    good.push("Du bleibst im Fenster, auch wenn es noch nicht immer grün wird.");
  }
  if (result.comboMax >= 12) good.push(`Längste Serie: ${result.comboMax} Treffer am Stück.`);

  if (played > 0 && result.early > result.late * 1.35 && result.early > result.miss) {
    work.push("Du kommst oft zu früh. Warte, bis die Note die Linie wirklich berührt.");
  } else if (played > 0 && result.late > result.early * 1.35 && result.late > result.miss) {
    work.push("Du liegst hinter dem Beat. Setz den Schlag knapper auf die Linie.");
  }

  const ranked = result.lanes
    .map((lane) => {
      const total = lane.perfect + lane.early + lane.late + lane.miss;
      const hits = total - lane.miss;
      return { lane, total, hits, rate: total ? hits / total : 1 };
    })
    .filter((lane) => lane.total >= 4);

  ranked.sort((a, b) => b.rate - a.rate);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  if (best && best.rate >= 0.8) good.push(`${laneName(best.lane.lane)} ist dein sicherster Teil.`);
  if (worst && worst.rate < 0.65 && (worst !== best || ranked.length === 1)) {
    work.push(`${laneName(worst.lane.lane)} reißt am häufigsten aus.`);
    const drift = driftOf(worst.lane);
    if (drift <= -20) work.push(`${laneName(worst.lane.lane)} kommt dabei eher zu früh.`);
    if (drift >= 20) work.push(`${laneName(worst.lane.lane)} kommt dabei eher zu spät.`);
  }
  if (result.stray > played * 0.35 && result.stray > 6) {
    work.push("Viele Schläge lagen zwischen den Noten. Weniger ist hier mehr.");
  }
  if (good.length === 0) good.push("Du hast das Stück durchgespielt. Das zählt.");
  if (work.length === 0) work.push("Kein einzelner Teil fällt klar raus. Als Nächstes das Tempo mitzählen.");
  return { headline, good, work };
}

function driftOf(lane: LaneStat): number {
  const hits = lane.perfect + lane.early + lane.late;
  return hits ? lane.drift / hits : 0;
}
