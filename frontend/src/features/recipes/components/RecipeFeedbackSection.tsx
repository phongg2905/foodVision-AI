import React from 'react';
import { Star } from 'lucide-react';
import { Button } from '../../../shared/ui';

export interface RecipeFeedbackSectionProps {
  isAuthenticated: boolean;
  activeScanId: string | null;
  rating: number;
  note: string;
  isSubmitting: boolean;
  banner: { tone: 'success' | 'error'; text: string } | null;
  onRatingChange: (star: number) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onOpenAuth: () => void;
}

export const RecipeFeedbackSection: React.FC<RecipeFeedbackSectionProps> = ({
  isAuthenticated,
  activeScanId,
  rating,
  note,
  isSubmitting,
  banner,
  onRatingChange,
  onNoteChange,
  onSubmit,
  onOpenAuth,
}) => (
  <section
    id="recipe-feedback"
    aria-label="Đánh giá công thức"
    data-testid="recipe-feedback-section"
    className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
  >
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h2 className="font-serif text-[21px] font-bold text-ink">
          Đánh giá trải nghiệm nấu món này
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
          Chấm mức độ hài lòng về định lượng và hướng dẫn chế biến để lưu nhật
          ký phản hồi cho công thức.
        </p>
        {activeScanId && (
          <span className="mt-3 inline-flex rounded-chip bg-warm px-2.5 py-1 text-[12px] font-semibold text-muted">
            Đang gắn với phiên quét nguyên liệu hiện tại
          </span>
        )}
      </div>

      <div className="lg:col-span-7">
        {isAuthenticated ? (
          <form onSubmit={onSubmit} className="space-y-3.5">
            <div
              role="radiogroup"
              aria-label="Chọn số sao đánh giá"
              className="flex flex-wrap items-center gap-1.5"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= rating;
                const isTabStop = rating > 0 ? rating === star : star === 1;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} sao`}
                    data-testid={`feedback-star-${star}`}
                    tabIndex={isTabStop ? 0 : -1}
                    disabled={isSubmitting}
                    onClick={() => onRatingChange(star)}
                    onKeyDown={(event) => {
                      if (isSubmitting) return;
                      let nextStar: number | null = null;
                      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                        nextStar = Math.min(5, star + 1);
                      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                        nextStar = Math.max(1, star - 1);
                      } else if (event.key === 'Home') {
                        nextStar = 1;
                      } else if (event.key === 'End') {
                        nextStar = 5;
                      }
                      if (nextStar !== null) {
                        event.preventDefault();
                        onRatingChange(nextStar);
                        event.currentTarget.parentElement
                          ?.querySelector<HTMLButtonElement>(
                            `[data-testid="feedback-star-${nextStar}"]`
                          )
                          ?.focus();
                      }
                    }}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-control-sm border border-border bg-canvas transition hover:border-primary"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        filled
                          ? 'fill-primary text-primary'
                          : 'text-border-strong'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-[13.5px] font-semibold text-ink tabular-nums">
                {rating > 0 ? `${rating}/5 sao` : 'Chọn số sao'}
              </span>
            </div>

            <div>
              <label
                htmlFor="recipe-feedback-note"
                className="block text-[13.5px] font-semibold text-ink"
              >
                Ghi chú trải nghiệm (tùy chọn, tối đa 500 ký tự)
              </label>
              <textarea
                id="recipe-feedback-note"
                data-testid="feedback-note-input"
                disabled={isSubmitting}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                placeholder="Chia sẻ cảm nhận về định lượng, thời gian nấu hoặc hương vị..."
                className="mt-1.5 w-full rounded-control border border-border-strong bg-canvas/60 px-3.5 py-2.5 text-[14px] text-ink placeholder:text-muted focus:border-primary focus:bg-surface focus:outline-none"
              />
              <div className="mt-1 text-right text-[12px] text-muted tabular-nums">
                {note.length}/500
              </div>
            </div>

            {banner && (
              <p
                role={banner.tone === 'error' ? 'alert' : 'status'}
                data-testid="feedback-status-message"
                className={`rounded-control-sm border px-3.5 py-2 text-[13.5px] font-medium ${
                  banner.tone === 'success'
                    ? 'border-olive-border bg-olive-soft text-olive-text'
                    : 'border-danger-border bg-danger-soft text-danger'
                }`}
              >
                {banner.text}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              data-testid="feedback-submit-btn"
              disabled={isSubmitting || rating < 1}
              isLoading={isSubmitting}
            >
              {isSubmitting ? 'Đang gửi...' : 'Gửi đánh giá'}
            </Button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-canvas/85 p-4 text-[14px] text-muted">
            <span>
              Đăng nhập tài khoản để chấm điểm sao và lưu ghi chú cho công thức
              này.
            </span>
            <Button
              variant="outline"
              size="sm"
              data-testid="feedback-login-prompt-btn"
              onClick={onOpenAuth}
            >
              Đăng nhập để đánh giá
            </Button>
          </div>
        )}
      </div>
    </div>
  </section>
);
