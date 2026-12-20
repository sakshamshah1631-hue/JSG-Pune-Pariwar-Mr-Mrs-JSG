import React, { useEffect, useState } from 'react';
import { CRITERIA_BY_KEY } from '../data/eventConfig';
import { ScoreField } from '../types/event';
import { snapToTenTable } from '../lib/scoring';

interface TenTableScoreBoxProps {
  field: ScoreField;
  value: number;
  disabled?: boolean;
  onChange: (nextVal: number) => void;
  accentHex?: string;
}

export const TenTableScoreBox: React.FC<TenTableScoreBoxProps> = ({
  field,
  value,
  disabled = false,
  onChange,
  accentHex = '#F5C542',
}) => {
  const meta = CRITERIA_BY_KEY[field];
  const isMatchScore = field === 'matchScore';
  const negStep = isMatchScore ? -50 : -10;
  const posStep = isMatchScore ? 100 : 10;
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [snapNotice, setSnapNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!focused) setDraft(String(value));
  }, [value, focused]);

  const showNotice = (msg: string) => {
    setSnapNotice(msg);
    window.setTimeout(() => setSnapNotice(null), 1500);
  };

  const quickPresets = (() => {
    if (meta.allowNegative) {
      return meta.max <= 200
        ? [-100, -50, 0, 50, 100, 150, 200]
        : [-100, -50, 0, 100, 200, 300, 400, 500];
    }
    if (meta.max === 50) return [0, 10, 20, 30, 40, 50];
    if (meta.max === 100) return [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    if (meta.max === 150) return [0, 30, 60, 90, 120, 150];
    if (meta.max === 200) return [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
    return [0, 50, 100, 150, 200];
  })();

  const commitValue = (rawNum: number, warnIfAdjusted = false) => {
    const snapped = snapToTenTable(field, rawNum);
    if (warnIfAdjusted && snapped !== rawNum) {
      showNotice(
        isMatchScore
          ? `Limit ${meta.min} to ${meta.max} (+100/-50) -> ${snapped}`
          : `10-table only -> ${snapped}`
      );
    }
    setDraft(String(snapped));
    onChange(snapped);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = meta.allowNegative
      ? e.target.value.replace(/[^0-9-]/g, '')
      : e.target.value.replace(/[^0-9]/g, '');
    setDraft(raw);
    if (raw === '' || raw === '-') return;
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed % meta.step === 0 && parsed >= meta.min && parsed <= meta.max) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft === '' || draft === '-') {
      setDraft('0');
      onChange(0);
      return;
    }
    const parsed = Number(draft);
    commitValue(Number.isFinite(parsed) ? parsed : 0, true);
  };

  const handleStep = (delta: number) => {
    if (disabled) return;
    commitValue(value + delta);
  };

  const sliderMin = meta.min;
  const sliderMax = meta.max;
  const pct = Math.max(
    0,
    Math.min(100, Math.round(((value - sliderMin) / (sliderMax - sliderMin)) * 100))
  );

  return (
    <div
      className={`rounded-xl p-3 border transition-colors space-y-2 ${
        disabled
          ? 'bg-[#030926]/80 border-slate-700/50 opacity-85'
          : 'bg-[#040D32] border-slate-600/50 hover:border-amber-400/55'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-white uppercase tracking-wide">{meta.label}</div>
          <div className="text-[11px] text-slate-400">
            {isMatchScore
              ? `Limit ${meta.min} to ${meta.max} (+100 / -50)`
              : `10-table (${meta.min} to ${meta.max})`}
            {snapNotice && (
              <span className="ml-2 text-amber-300 font-bold">{snapNotice}</span>
            )}
          </div>
        </div>
        <div className="text-sm font-extrabold text-amber-300 tabular-nums">
          {value} <span className="text-[11px] text-slate-400 font-normal">/ {meta.max}</span>
        </div>
      </div>

      {/* Decrement / Exact Input / Increment */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => handleStep(negStep)}
          disabled={disabled || value <= meta.min}
          className={`h-9 rounded-lg border text-[11px] font-extrabold flex items-center justify-center disabled:opacity-35 shrink-0 ${
            isMatchScore
              ? 'min-w-[3rem] px-2 bg-red-950/80 border-red-400/70 text-red-200 hover:border-red-300'
              : 'w-8 bg-[#081A5C] border-slate-500/60 text-white hover:border-amber-400/70'
          }`}
          title={`Subtract ${Math.abs(negStep)}`}
        >
          {negStep}
        </button>

        <input
          type="text"
          inputMode="numeric"
          disabled={disabled}
          value={focused ? draft : String(value)}
          onFocus={(e) => {
            setFocused(true);
            setDraft(value === 0 ? '' : String(value));
            window.requestAnimationFrame(() => e.target?.select());
          }}
          onChange={handleTextChange}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              handleStep(posStep);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              handleStep(negStep);
            } else if (e.key === 'Enter') {
              e.currentTarget.blur();
            }
          }}
          placeholder="0"
          aria-label={`${meta.label} score`}
          className="w-full min-w-[44px] h-9 px-1 text-center text-base font-extrabold text-white bg-[#02071A] border border-amber-400/45 rounded-lg focus:outline-none focus:border-amber-300 tabular-nums disabled:opacity-60"
        />

        <button
          type="button"
          onClick={() => handleStep(posStep)}
          disabled={disabled || value >= meta.max}
          className={`h-9 rounded-lg border text-[11px] font-extrabold flex items-center justify-center disabled:opacity-35 shrink-0 ${
            isMatchScore
              ? 'min-w-[3.25rem] px-2 bg-emerald-950/80 border-emerald-400/70 text-emerald-200 hover:border-emerald-300'
              : 'w-8 bg-[#081A5C] border-slate-500/60 text-white hover:border-amber-400/70'
          }`}
          title={`Add ${posStep}`}
        >
          +{posStep}
        </button>
      </div>

      {/* 1-Tap Multiples of 10 Chips */}
      <div className="flex flex-wrap gap-1">
        {quickPresets.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={disabled}
            onClick={() => commitValue(preset)}
            className={`px-2 py-0.5 rounded text-[11px] font-bold border transition ${
              value === preset
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-[#02071A] text-slate-300 border-slate-700 hover:border-amber-400/50 disabled:opacity-45'
            }`}
          >
            {preset}
          </button>
        ))}
      </div>

      {!meta.allowNegative && (
        <>
          <input
            type="range"
            min={meta.min}
            max={meta.max}
            step={10}
            disabled={disabled}
            value={value}
            onChange={(e) => commitValue(Number(e.target.value))}
            style={{ accentColor: accentHex }}
            className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-40"
          />
          <div className="h-1 rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{ width: `${pct}%`, backgroundColor: accentHex }}
            />
          </div>
        </>
      )}
    </div>
  );
};
