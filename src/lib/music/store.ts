import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { defaultDrumMap, type DrumLane, type Instrument, type PlayResult } from "@/lib/music/model";

export type Settings = {
  master: number;
  instrumentVol: number;
  metronome: number;
  cues: number;
  scroll: number;
  windowMs: number;
  perfectMs: number;
  offsetMs: number;
  countIn: boolean;
  mode: Instrument;
  midiId: string | null;
  drumMap: Record<string, DrumLane>;
};

export type ScoreMark = {
  accuracy: number;
  score: number;
  at: number;
};

export type LastSession = ScoreMark & {
  chartId: string;
  title: string;
};

type State = {
  settings: Settings;
  scores: Record<string, ScoreMark>;
  last: LastSession | null;
  hydrated: boolean;
  patch: (partial: Partial<Settings>) => void;
  setDrumNote: (note: number, lane: DrumLane) => void;
  resetMap: () => void;
  saveScore: (result: PlayResult, title: string) => boolean;
  resetScores: () => void;
  setHydrated: () => void;
};

export const defaultSettings = (): Settings => ({
  master: 0.85,
  instrumentVol: 0.9,
  metronome: 0.55,
  cues: 0.35,
  scroll: 1,
  windowMs: 130,
  perfectMs: 45,
  offsetMs: 0,
  countIn: true,
  mode: "drums",
  midiId: null,
  drumMap: defaultDrumMap(),
});

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const useTaktwerk = create<State>()(
  persist(
    (set, get) => ({
      settings: defaultSettings(),
      scores: {},
      last: null,
      hydrated: false,
      patch: (partial) => set({ settings: { ...get().settings, ...partial } }),
      setDrumNote: (note, lane) => {
        const drumMap = { ...get().settings.drumMap, [String(note)]: lane };
        set({ settings: { ...get().settings, drumMap } });
      },
      resetMap: () => set({ settings: { ...get().settings, drumMap: defaultDrumMap() } }),
      saveScore: (result, title) => {
        const prev = get().scores[result.chartId];
        const better =
          !prev ||
          result.accuracy > prev.accuracy ||
          (result.accuracy === prev.accuracy && result.score > prev.score);
        const mark: ScoreMark = {
          accuracy: result.accuracy,
          score: result.score,
          at: Date.now(),
        };
        set({
          last: { ...mark, chartId: result.chartId, title },
          scores: better ? { ...get().scores, [result.chartId]: mark } : get().scores,
        });
        return better;
      },
      resetScores: () => set({ scores: {}, last: null }),
      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "taktwerk",
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? memoryStorage : window.localStorage,
      ),
      partialize: (state) => ({
        settings: state.settings,
        scores: state.scores,
        last: state.last,
      }),
    },
  ),
);
