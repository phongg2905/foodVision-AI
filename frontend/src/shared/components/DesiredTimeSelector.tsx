import React, { useEffect, useId, useState } from 'react';

export interface DesiredTimeSelectorProps {
  desiredMinutes: number | null;
  onDesiredMinutesChange: (minutes: number | null) => void;
  testIdPrefix?: string;
  activeTone?: 'saffron' | 'espresso';
  compact?: boolean;
  explainStrictMode?: boolean;
  hideHelper?: boolean;
}

const TIME_PRESETS: Array<{
  value: number | null;
  label: string;
  shortLabel: string;
}> = [
  { value: null, label: 'Linh hoạt', shortLabel: 'Linh hoạt' },
  { value: 15, label: '15 phút', shortLabel: '15p' },
  { value: 30, label: '30 phút', shortLabel: '30p' },
  { value: 45, label: '45 phút', shortLabel: '45p' },
  { value: 60, label: '60 phút', shortLabel: '60p' },
];

export const DesiredTimeSelector: React.FC<DesiredTimeSelectorProps> = ({
  desiredMinutes,
  onDesiredMinutesChange,
  testIdPrefix = 'desired-time-preset',
  activeTone = 'saffron',
  compact = false,
  explainStrictMode = false,
  hideHelper = false,
}) => {
  const errorId = useId();
  const [inputError, setInputError] = useState<string | null>(null);
  const isPresetValue =
    desiredMinutes === null ||
    TIME_PRESETS.some((p) => p.value === desiredMinutes);
  const [customInput, setCustomInput] = useState(
    !isPresetValue && desiredMinutes !== null ? String(desiredMinutes) : ''
  );

  useEffect(() => {
    if (
      desiredMinutes === null ||
      TIME_PRESETS.some((p) => p.value === desiredMinutes)
    ) {
      setCustomInput('');
    } else {
      setCustomInput(String(desiredMinutes));
    }
  }, [desiredMinutes]);

  const handlePresetClick = (value: number | null) => {
    setCustomInput('');
    setInputError(null);
    onDesiredMinutesChange(value);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setCustomInput(raw);
    setInputError(null);
    if (raw.trim() === '') {
      onDesiredMinutesChange(null);
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 720) {
      onDesiredMinutesChange(Math.round(parsed));
    } else {
      setInputError(
        `Nhập từ 1 đến 720 phút. Đang áp dụng: ${
          desiredMinutes === null ? 'linh hoạt' : `${desiredMinutes} phút`
        }.`
      );
    }
  };

  const activeClass =
    activeTone === 'saffron'
      ? 'border-primary bg-primary text-white'
      : 'border-ink bg-ink text-white';

  return (
    <div
      role="group"
      aria-label="Chọn thời gian nấu mong muốn"
      className={compact ? 'flex flex-wrap items-center gap-1' : 'flex flex-wrap items-center gap-2'}
    >
      {TIME_PRESETS.map((preset) => {
        const isActive = desiredMinutes === preset.value;
        return (
          <button
            key={preset.label}
            type="button"
            data-testid={`${testIdPrefix}-${preset.value ?? 'flexible'}`}
            aria-pressed={isActive}
            aria-label={compact && preset.value !== null ? preset.label : undefined}
            onClick={() => handlePresetClick(preset.value)}
            className={`inline-flex items-center justify-center rounded-chip border font-semibold tabular-nums transition-colors ${
              compact
                ? 'min-h-[44px] px-2.5 py-0.5 text-[12.5px] sm:min-h-[28px] sm:px-2 sm:text-[12px]'
                : 'min-h-[42px] px-3.5 py-1.5 text-[13px]'
            } ${
              isActive
                ? activeClass
                : 'border-border bg-surface text-ink hover:border-border-strong hover:bg-warm/60'
            }`}
          >
            {compact ? preset.shortLabel : preset.label}
          </button>
        );
      })}

      <label
        className={`fv-search-control inline-flex items-center rounded-chip border bg-surface text-ink ${
          compact
            ? 'min-h-[44px] gap-1 border-border-hover px-2 py-0.5 text-[12.5px] sm:min-h-[28px] sm:px-1.5 sm:text-[12px]'
            : 'min-h-[42px] gap-1.5 border-border-strong px-3 py-1 text-[13px]'
        }`}
      >
        <input
          type="number"
          min={1}
          max={720}
          inputMode="numeric"
          step={1}
          aria-invalid={Boolean(inputError)}
          aria-describedby={inputError ? errorId : undefined}
          value={customInput}
          onChange={handleCustomChange}
          placeholder="Khác"
          aria-label="Nhập thời gian nấu mong muốn (phút)"
          data-testid={`${testIdPrefix}-custom-input`}
          className={`fv-search-input bg-transparent font-semibold text-ink tabular-nums placeholder:font-normal placeholder:text-muted focus:outline-none ${
            compact
              ? 'w-9 text-[12.5px] [appearance:textfield] sm:text-[12px] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
              : 'w-12 text-[13px]'
          }`}
        />
        <span className="text-[12px] text-muted">
          {compact ? 'p' : 'phút'}
        </span>
      </label>

      {!hideHelper && (
        <p className="w-full text-[12.5px] leading-relaxed text-muted">
          {explainStrictMode
            ? 'Chọn số phút, rồi chọn ưu tiên hoặc giới hạn ở bên dưới.'
            : 'Ưu tiên xếp cao món hoàn thành gần thời gian này. Muốn loại hẳn món nấu lâu, dùng thêm bộ lọc “Thời gian tối đa” ở danh sách kết quả.'}
        </p>
      )}

      {inputError && (
        <p id={errorId} role="alert" className="w-full text-[13px] font-medium text-danger">
          {inputError}
        </p>
      )}
    </div>
  );
};
