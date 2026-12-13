import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Star,
  Timer,
  X,
} from 'lucide-react';
import {
  RecipeIngredientView,
  RecipeStepView,
} from '../../../shared/api/types';
import { Button } from '../../../shared/ui';
import { useManagedDialog } from '../../../shared/utils/useManagedDialog';
import { renderIngredientQuantity } from './recipeDetailUtils';

export interface CookingModeModalProps {
  open: boolean;
  recipeName: string;
  sortedSteps: RecipeStepView[];
  sortedIngredients: RecipeIngredientView[];
  activeStepIdx: number;
  completedSteps: number[];
  showIngredients: boolean;
  baseServings: number;
  currentServings: number;
  isFavorited?: boolean;
  onToggleFavorite?: () => void;
  onJumpToFeedback?: () => void;
  onSelectStep: (idx: number) => void;
  onToggleStepCompleted: (stepNo: number) => void;
  onToggleShowIngredients: () => void;
  onClose: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CookingModeModal: React.FC<CookingModeModalProps> = ({
  open,
  recipeName,
  sortedSteps,
  sortedIngredients,
  activeStepIdx,
  completedSteps,
  showIngredients,
  baseServings,
  currentServings,
  isFavorited = false,
  onToggleFavorite,
  onJumpToFeedback,
  onSelectStep,
  onToggleStepCompleted,
  onToggleShowIngredients,
  onClose,
}) => {
  const modalRef = useManagedDialog(open, onClose);
  const currentStep = sortedSteps[activeStepIdx];
  const stepMinutes = currentStep?.estimated_minutes ?? null;
  const initialSeconds =
    stepMinutes !== null && stepMinutes > 0 ? Math.round(stepMinutes * 60) : 0;

  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(initialSeconds);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerDone, setTimerDone] = useState<boolean>(false);
  const [isFinishedView, setIsFinishedView] = useState<boolean>(false);

  // Reset timer cleanly when switching steps or reopening modal
  useEffect(() => {
    setTimerSecondsLeft(initialSeconds);
    setIsTimerRunning(false);
    setTimerDone(false);
  }, [activeStepIdx, initialSeconds, open]);

  useEffect(() => {
    if (!open) {
      setIsFinishedView(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !isTimerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          setTimerDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [open, isTimerRunning]);

  // Hỗ trợ phím mũi tên trái/phải khi đang thao tác trên laptop/máy tính bảng
  useEffect(() => {
    if (!open || isFinishedView) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (event.key === 'ArrowLeft' && activeStepIdx > 0) {
        event.preventDefault();
        onSelectStep(activeStepIdx - 1);
      } else if (
        event.key === 'ArrowRight' &&
        activeStepIdx < sortedSteps.length - 1
      ) {
        event.preventDefault();
        onSelectStep(activeStepIdx + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isFinishedView, activeStepIdx, sortedSteps.length, onSelectStep]);

  if (!open || !currentStep) {
    return null;
  }

  const completedCount = completedSteps.length;
  const isCurrentStepCompleted = completedSteps.includes(currentStep.step_no);

  const dialogNode = (
    <div
      ref={modalRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cooking-mode-title"
      data-testid="cooking-mode-dialog"
      className="fixed inset-0 z-modal flex items-stretch justify-center bg-ink/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
    >
      <div className="flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-surface sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-hero sm:border sm:border-border sm:shadow-popover">
        {/* Header cố định đầu màn hình chế độ nấu */}
        <div className="fv-safe-top flex items-center justify-between gap-3 border-b border-border bg-canvas px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-primary">
              {isFinishedView
                ? 'Hoàn tất món ăn'
                : `Chế độ nấu · Bước ${activeStepIdx + 1}/${sortedSteps.length}`}
            </p>
            <h2
              id="cooking-mode-title"
              className="truncate font-serif text-[18px] font-bold text-ink sm:text-[21px]"
            >
              {recipeName}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Thoát chế độ nấu"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control-sm border border-border-strong bg-surface text-ink transition hover:bg-warm"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isFinishedView ? (
          /* Màn hình hoàn tất ấm áp (Peak-End) */
          <div
            data-testid="cooking-completion-screen"
            className="flex flex-1 flex-col items-center justify-center p-6 text-center sm:p-10"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-olive-soft text-olive">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-serif text-[24px] font-bold text-ink sm:text-[28px]">
              Món ăn đã sẵn sàng thưởng thức!
            </h3>
            <p className="mt-2 max-w-[44ch] text-[14.5px] leading-relaxed text-muted">
              Bạn đã hoàn thành {completedCount}/{sortedSteps.length} bước của
              món <strong className="text-ink">{recipeName}</strong>. Chúc bữa
              cơm gia đình thật ngon miệng!
            </p>

            <div className="mt-6 flex w-full max-w-sm flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center">
              {onToggleFavorite && !isFavorited && (
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<Heart className="h-4 w-4" aria-hidden="true" />}
                  onClick={onToggleFavorite}
                >
                  Lưu vào món yêu thích
                </Button>
              )}
              {onJumpToFeedback && (
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<Star className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => {
                    onClose();
                    onJumpToFeedback();
                  }}
                >
                  Đánh giá món này
                </Button>
              )}
              <Button variant="ghost" size="md" onClick={onClose}>
                Quay lại công thức
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Nội dung hướng dẫn cỡ chữ lớn, dễ đọc trong bếp */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-semibold tabular-nums">
                  <span className="text-olive-strong">
                    Đã hoàn thành {completedCount}/{sortedSteps.length} bước
                  </span>
                  <span className="text-muted">
                    Đang xem bước {activeStepIdx + 1}/{sortedSteps.length}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label="Tiến độ bước nấu đã hoàn thành"
                  aria-valuenow={completedCount}
                  aria-valuemin={0}
                  aria-valuemax={sortedSteps.length}
                  className="h-2 w-full overflow-hidden rounded-full bg-warm"
                >
                  <div
                    className="h-full rounded-full bg-olive transition-[width] duration-200"
                    style={{
                      width: `${Math.round(
                        (completedCount / Math.max(1, sortedSteps.length)) * 100
                      )}%`,
                    }}
                  />
                </div>

                {sortedSteps.length > 1 && (
                  <div
                    role="group"
                    aria-label="Chuyển nhanh tới bước nấu"
                    className="flex flex-wrap items-center gap-1.5 pt-1"
                  >
                    {sortedSteps.map((st, sIdx) => {
                      const isStepActive = sIdx === activeStepIdx;
                      const isStepDone = completedSteps.includes(st.step_no);
                      return (
                        <button
                          key={st.step_no}
                          type="button"
                          aria-label={`Xem bước ${st.step_no}${isStepDone ? ' (đã xong)' : ''}`}
                          aria-current={isStepActive ? 'step' : undefined}
                          onClick={() => onSelectStep(sIdx)}
                          className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-chip border px-2 text-[12px] font-bold tabular-nums transition sm:h-9 sm:min-w-[36px] ${
                            isStepActive
                              ? 'border-primary bg-primary text-white'
                              : isStepDone
                                ? 'border-olive-hover bg-olive-soft text-olive-deep'
                                : 'border-border bg-canvas text-muted hover:border-border-strong'
                          }`}
                        >
                          <span>{st.step_no}</span>
                          {isStepDone && !isStepActive && (
                            <span aria-hidden="true">✓</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-card bg-canvas/90 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-chip bg-primary px-2.5 py-1 text-[12px] font-bold text-white">
                    Bước {currentStep.step_no}
                  </span>

                  {initialSeconds > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="cooking-timer-toggle"
                        aria-pressed={isTimerRunning}
                        onClick={() => {
                          if (timerSecondsLeft === 0) {
                            setTimerSecondsLeft(initialSeconds);
                            setTimerDone(false);
                            setIsTimerRunning(true);
                          } else {
                            setIsTimerRunning((prev) => !prev);
                          }
                        }}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-chip border px-3 text-[12.5px] font-semibold tabular-nums transition sm:min-h-[34px] ${
                          timerDone
                            ? 'border-olive-border bg-olive-soft text-olive-deep'
                            : isTimerRunning
                              ? 'border-primary bg-primary-soft text-primary-hover'
                              : 'border-border-strong bg-surface text-ink hover:border-primary hover:text-primary'
                        }`}
                      >
                        {isTimerRunning ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : timerSecondsLeft < initialSeconds &&
                          timerSecondsLeft > 0 ? (
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {timerDone
                            ? 'Hết giờ!'
                            : isTimerRunning || timerSecondsLeft < initialSeconds
                              ? formatCountdown(timerSecondsLeft)
                              : `Hẹn giờ ${stepMinutes} phút`}
                        </span>
                      </button>

                      {(isTimerRunning || timerSecondsLeft < initialSeconds) && (
                        <button
                          type="button"
                          aria-label="Đặt lại đồng hồ bước này"
                          onClick={() => {
                            setIsTimerRunning(false);
                            setTimerDone(false);
                            setTimerSecondsLeft(initialSeconds);
                          }}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-chip border border-border-strong bg-surface text-muted transition hover:text-ink sm:h-[34px] sm:w-[34px]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {timerDone && (
                  <p
                    role="status"
                    className="mt-2.5 rounded-chip bg-olive-soft px-3 py-1.5 text-[13px] font-semibold text-olive-deep"
                  >
                    Đã hết thời gian ước tính cho bước {currentStep.step_no} — kiểm
                    tra món ăn trước khi sang bước tiếp theo.
                  </p>
                )}

                <p className="mt-4 text-[19px] leading-[1.7] text-ink sm:text-[22px]">
                  {currentStep.instruction}
                </p>

                <label className="mt-5 flex min-h-[48px] w-full cursor-pointer items-center gap-3 rounded-control border border-border-strong bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink select-none sm:inline-flex sm:w-auto">
                  <input
                    type="checkbox"
                    checked={isCurrentStepCompleted}
                    onChange={() => onToggleStepCompleted(currentStep.step_no)}
                    className="h-5 w-5 shrink-0 accent-olive"
                  />
                  <span>
                    {isCurrentStepCompleted
                      ? `Đã xong bước ${currentStep.step_no}`
                      : `Đánh dấu xong bước ${currentStep.step_no}`}
                  </span>
                </label>
              </div>

              <div>
                <button
                  type="button"
                  aria-expanded={showIngredients}
                  onClick={onToggleShowIngredients}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control-sm border border-border bg-canvas px-3.5 py-1.5 text-[13.5px] font-semibold text-primary transition hover:border-primary sm:min-h-[42px]"
                >
                  <span>
                    {showIngredients
                      ? 'Ẩn bảng nguyên liệu'
                      : `Xem nguyên liệu & định lượng (${currentServings} người)`}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      showIngredients ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {showIngredients && (
                  <ul className="mt-2.5 divide-y divide-border rounded-control border border-border bg-surface px-4 py-2 text-[13.5px]">
                    {sortedIngredients.map((ing) => (
                      <li
                        key={`${ing.ingredient_id}-${ing.sort_order}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <span className="font-medium text-ink">
                          {ing.name_vi}
                          {!ing.is_required && (
                            <span className="ml-1.5 text-[12px] font-normal text-muted">
                              (tùy chọn)
                            </span>
                          )}
                        </span>
                        <span className="font-semibold text-ink tabular-nums">
                          {renderIngredientQuantity(
                            ing,
                            baseServings,
                            currentServings
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Thanh điều khiển chân màn hình gọn 1 hàng trên mobile (>= 48px) */}
            <div className="fv-safe-bottom border-t border-border bg-canvas px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="lg"
                    aria-label="Bước trước"
                    disabled={activeStepIdx === 0}
                    leftIcon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => onSelectStep(Math.max(0, activeStepIdx - 1))}
                    className="px-3 text-[13.5px] sm:px-4"
                  >
                    <span className="sm:hidden" aria-hidden="true">Trước</span>
                    <span className="hidden sm:inline" aria-hidden="true">Bước trước</span>
                  </Button>

                  {activeStepIdx < sortedSteps.length - 1 && (
                    <Button
                      variant="outline"
                      size="lg"
                      data-testid="cooking-skip-next-btn"
                      rightIcon={
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      }
                      onClick={() =>
                        onSelectStep(
                          Math.min(sortedSteps.length - 1, activeStepIdx + 1)
                        )
                      }
                      className="hidden border-border px-3 text-[13px] text-muted hover:border-border-strong hover:text-ink sm:inline-flex"
                    >
                      Xem bước sau
                    </Button>
                  )}
                </div>

                {activeStepIdx < sortedSteps.length - 1 ? (
                  <Button
                    variant="primary"
                    size="lg"
                    data-testid="cooking-complete-next-btn"
                    rightIcon={
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    }
                    onClick={() => {
                      if (!completedSteps.includes(currentStep.step_no)) {
                        onToggleStepCompleted(currentStep.step_no);
                      }
                      onSelectStep(
                        Math.min(sortedSteps.length - 1, activeStepIdx + 1)
                      );
                    }}
                    className="flex-1 px-4 text-[14px] sm:flex-initial sm:px-5"
                  >
                    Hoàn thành &amp; tiếp theo
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    data-testid="cooking-finish-btn"
                    leftIcon={
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    }
                    onClick={() => {
                      if (!completedSteps.includes(currentStep.step_no)) {
                        onToggleStepCompleted(currentStep.step_no);
                      }
                      setIsFinishedView(true);
                    }}
                    className="flex-1 bg-olive px-4 text-[14px] hover:bg-olive-strong sm:flex-initial sm:px-5"
                  >
                    Hoàn tất món ăn
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(dialogNode, document.body);
  }
  return dialogNode;
};
