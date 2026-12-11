import type { PresetDefinition } from '../../shared/presets';

interface PresetStripProps {
  presets: readonly PresetDefinition[];
  activePresetId: string | null;
  onSelectPreset: (preset: PresetDefinition) => void;
}

export function PresetStrip({ presets, activePresetId, onSelectPreset }: PresetStripProps) {
  const activePreset = presets.find((p) => p.id === activePresetId) ?? null;

  return (
    <div className="space-y-1.5">
      <fieldset className="strip-scroll-x edge-fade-x no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto border-0 p-0 pr-8 md:flex-wrap md:overflow-visible md:pr-0">
        <legend className="sr-only">Smart presets</legend>
        {presets.map((preset) => {
          const active = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              aria-pressed={active}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.98] md:min-h-[34px] md:px-2.5 md:text-[12.5px] ${
                active
                  ? 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--fg)]'
                  : 'border-[var(--border)] bg-transparent text-[var(--fg-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </fieldset>
      {activePreset ? (
        <p className="text-[12px] text-[var(--fg-muted)]">{activePreset.description}</p>
      ) : null}
    </div>
  );
}
