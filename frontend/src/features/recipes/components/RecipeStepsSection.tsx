import React from 'react';
import { Play } from 'lucide-react';
import { RecipeStepView } from '../../../shared/api/types';

export interface RecipeStepsSectionProps {
  sortedSteps: RecipeStepView[];
  completedSteps: number[];
  onResetSteps: () => void;
  onToggleStepCompleted: (stepNo: number) => void;
  onOpenCookingMode: () => void;
}

export const RecipeStepsSection: React.FC<RecipeStepsSectionProps> = ({
  sortedSteps,
  completedSteps,
  onResetSteps,
  onToggleStepCompleted,
  onOpenCookingMode,
}) => (
  <section
    id="recipe-instructions"
    aria-label="Các bước chế biến"
    className="rounded-[20px] border border-border bg-surface p-5 shadow-card sm:p-7"
  >
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-serif text-[22px] font-bold text-ink sm:text-[25px]">
        Các bước chế biến ({sortedSteps.length} bước)
      </h2>

      <div className="flex flex-wrap items-center gap-2">
        {completedSteps.length > 0 && (
          <button
            type="button"
            className="fv-filter-chip"
            onClick={onResetSteps}
          >
            Bắt đầu lại
          </button>
        )}
        {sortedSteps.length > 0 && (
          <button
            type="button"
            onClick={onOpenCookingMode}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm border border-primary bg-primary-soft px-3.5 py-1.5 text-[13px] font-semibold text-primary-hover transition hover:bg-primary hover:text-white sm:min-h-[40px]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Chế độ nấu từng bước</span>
          </button>
        )}
      </div>
    </div>

    <p role="status" className="mt-3 text-[14px] text-muted">
      Đã hoàn thành {completedSteps.length}/{sortedSteps.length} bước. Đánh dấu
      khi xong để theo dõi trong lần xem này.
    </p>

    <progress
      aria-label="Tiến độ nấu món"
      value={completedSteps.length}
      max={Math.max(1, sortedSteps.length)}
      className="fv-progress-bar mt-2.5 h-2 w-full overflow-hidden rounded-full"
    />

    <ol data-testid="recipe-steps-list" className="mt-5 space-y-3.5">
      {sortedSteps.map((step) => {
        const isDone = completedSteps.includes(step.step_no);
        return (
          <li
            key={step.step_no}
            className={`flex items-start gap-4 rounded-panel p-4 transition sm:p-5 ${
              isDone
                ? 'bg-olive-soft/75'
                : 'bg-canvas/85'
            }`}
          >
            <label className="flex min-h-[44px] min-w-[54px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-control-sm bg-surface px-2 py-1.5 shadow-sm select-none">
              <span className="text-[12px] font-bold text-muted">
                Bước {step.step_no}
              </span>
              <input
                type="checkbox"
                aria-label={`Hoàn thành bước ${step.step_no}`}
                checked={isDone}
                onChange={() => onToggleStepCompleted(step.step_no)}
                className="h-5 w-5 cursor-pointer accent-olive"
              />
            </label>

            <div className="flex-1 space-y-1.5 pt-0.5">
              <p className="max-w-[70ch] text-[16px] leading-[1.68] text-ink">
                {step.instruction}
              </p>

              {step.estimated_minutes !== null && (
                <p className="text-[12.5px] font-semibold text-muted tabular-nums">
                  Ước tính {step.estimated_minutes} phút
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  </section>
);
