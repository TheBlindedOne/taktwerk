import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import type { Instrument } from "@/lib/music/model";

export function Screen({
  title,
  kicker,
  onBack,
  children,
}: {
  title: string;
  kicker?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <main className="safe-b min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-5 py-5 sm:py-8">
        <header className="mb-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Zurück"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-foreground"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="min-w-0">
            {kicker ? (
              <p className="text-xs font-medium tracking-widest text-accent uppercase">{kicker}</p>
            ) : null}
            <h1 className="truncate font-display text-3xl leading-none sm:text-4xl">{title}</h1>
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}

export function ModeSwitch({
  value,
  onChange,
}: {
  value: Instrument;
  onChange: (mode: Instrument) => void;
}) {
  const options: { id: Instrument; label: string }[] = [
    { id: "drums", label: "Schlagzeug" },
    { id: "guitar", label: "Gitarre" },
  ];
  return (
    <div className="grid grid-cols-2 rounded-full border border-line bg-elevated p-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`h-11 rounded-full text-sm font-semibold ${
            value === option.id ? "bg-accent text-accent-foreground" : "text-muted"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block border-b border-line py-3">
      <span className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-accent">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
