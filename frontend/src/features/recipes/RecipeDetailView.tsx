import React, { useEffect, useRef, useState } from 'react';
import { Heart, Play } from 'lucide-react';
import { ApiClientError } from '../../shared/api/client';
import { getRecipeById } from '../../shared/api/recipesApi';
import {
  addFavorite,
  removeFavorite,
  submitRecipeFeedback,
} from '../../shared/api/userFeaturesApi';
import { RecipeDetail, RecommendationItem } from '../../shared/api/types';
import { Button, EmptyState, InlineAlert } from '../../shared/ui';
import { ActionToast } from '../../shared/ui/ActionToast';
import { CUISINE_LABELS } from '../../shared/utils/cuisineLabels';
import { useRequestScope } from '../../shared/utils/useRequestScope';
import { useUnsavedChanges } from '../../shared/utils/useUnsavedChanges';
import { useAuth } from '../auth/AuthContext';
import { CookingModeModal } from './components/CookingModeModal';
import { RecipeFeedbackSection } from './components/RecipeFeedbackSection';
import { RecipeIngredientsSection } from './components/RecipeIngredientsSection';
import { RecipeMetaFooter } from './components/RecipeMetaFooter';
import { RecipeNutritionSection } from './components/RecipeNutritionSection';
import { RecipeOverviewCard } from './components/RecipeOverviewCard';
import { RecipeStepsSection } from './components/RecipeStepsSection';

export interface RecipeDetailViewProps {
  recipeId: string;
  backLabel: string;
  recommendationContext?: RecommendationItem;
  activeScanId?: string | null;
  isFavorited?: boolean;
  isFavoritePending?: boolean;
  onToggleFavorite?: (recipeId: string) => void;
  onFavoriteChange?: (recipeId: string, nextSaved: boolean) => void;
  onBack: () => void;
}

export const RecipeDetailView: React.FC<RecipeDetailViewProps> = ({
  recipeId,
  backLabel,
  recommendationContext,
  activeScanId = null,
  isFavorited,
  isFavoritePending = false,
  onToggleFavorite,
  onFavoriteChange,
  onBack,
}) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { start: startMutation } = useRequestScope(
    `${user?.id ?? 'guest'}:${recipeId}`
  );
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isScalingServings, setIsScalingServings] = useState(false);
  const [loadErrorStatus, setLoadErrorStatus] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [checkedPrepIds, setCheckedPrepIds] = useState<Set<string>>(
    () => new Set()
  );
  const [retryTick, setRetryTick] = useState(0);
  const [servingsOverride, setServingsOverride] = useState<{
    forRecipeId: string;
    servings: number;
  } | null>(null);

  const [isCookingModeOpen, setIsCookingModeOpen] = useState(false);
  const [activeCookingStepIdx, setActiveCookingStepIdx] = useState(0);
  const [showCookingIngredients, setShowCookingIngredients] = useState(false);
  const [isNutritionOpen, setIsNutritionOpen] = useState(false);
  const cookingTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeCookingMode = () => {
    setIsCookingModeOpen(false);
    cookingTriggerRef.current?.focus({ preventScroll: true });
  };

  const [localFavorited, setLocalFavorited] = useState<boolean>(
    Boolean(isFavorited)
  );
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);

  const [feedbackRating, setFeedbackRating] = useState<number>(0);
  const [feedbackNote, setFeedbackNote] = useState<string>('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setIsSubmittingFeedback(false);
    setIsTogglingFavorite(false);
  }, [recipeId, user?.id]);

  const feedbackOwner = useRef(user?.id);
  useEffect(() => {
    if (feedbackOwner.current && feedbackOwner.current !== user?.id) {
      setFeedbackRating(0);
      setFeedbackNote('');
      setFeedbackBanner(null);
    }
    feedbackOwner.current = user?.id;
  }, [user?.id]);

  const { markSaved: markFeedbackSaved } = useUnsavedChanges(
    recipeId,
    JSON.stringify([feedbackRating, feedbackNote]),
    isSubmittingFeedback,
    JSON.stringify([0, ''])
  );

  useEffect(() => {
    setLocalFavorited(Boolean(isFavorited));
  }, [isFavorited, recipeId]);

  useEffect(() => {
    setCompletedSteps([]);
    setCheckedPrepIds(new Set());
    setIsCookingModeOpen(false);
    setActiveCookingStepIdx(0);
    setIsNutritionOpen(false);
    setFeedbackBanner(null);
    setFavoriteError(null);
    setFeedbackNote('');
    setFeedbackRating(0);
  }, [recipeId]);

  const activeServingsParam =
    servingsOverride?.forRecipeId === recipeId
      ? servingsOverride.servings
      : undefined;

  useEffect(() => {
    let isCancelled = false;
    const controller = new AbortController();
    const isSameLoadedRecipe = recipe?.id === recipeId;

    if (isSameLoadedRecipe && activeServingsParam !== undefined) {
      setIsScalingServings(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);
    setLoadErrorStatus(null);

    getRecipeById(recipeId, activeServingsParam, controller.signal)
      .then((detail) => {
        if (!isCancelled && !controller.signal.aborted) {
          setRecipe(detail);
        }
      })
      .catch((err: unknown) => {
        if (
          isCancelled ||
          controller.signal.aborted ||
          (err &&
            typeof err === 'object' &&
            (err as { name?: string }).name === 'AbortError')
        ) {
          return;
        }
        setLoadErrorStatus(err instanceof ApiClientError ? err.status : null);
        if (!isSameLoadedRecipe) setRecipe(null);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Không thể tải thông tin chi tiết công thức.'
        );
      })
      .finally(() => {
        if (!isCancelled && !controller.signal.aborted) {
          setIsLoading(false);
          setIsScalingServings(false);
        }
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipeId, activeServingsParam, retryTick]);

  const matchedIdSet = new Set(
    recommendationContext?.matched_ingredient_ids ?? []
  );
  const missingIdSet = new Set(
    recommendationContext?.missing_required_ingredient_ids ?? []
  );

  if (isLoading) {
    return (
      <div aria-label="Đang tải chi tiết công thức" className="space-y-6 py-3">
        <div className="h-9 w-48 animate-pulse rounded-control-sm bg-skeleton" />
        <div className="grid grid-cols-1 gap-8 rounded-[20px] border border-border bg-surface p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-11 w-3/4 animate-pulse rounded-control-sm bg-skeleton" />
            <div className="h-16 w-full animate-pulse rounded-control-sm bg-warm" />
            <div className="h-24 w-full animate-pulse rounded-control bg-canvas" />
          </div>
          <div className="aspect-[4/3] w-full animate-pulse rounded-card bg-skeleton lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="space-y-6 py-3">
        <button
          type="button"
          data-testid="recipe-detail-back-btn"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-primary transition hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          <span>{backLabel}</span>
        </button>

        <EmptyState
          role="alert"
          data-testid="recipe-detail-error"
          title={
            loadErrorStatus === 404
              ? 'Không tìm thấy công thức món ăn'
              : 'Chưa tải được công thức món ăn'
          }
          description={
            errorMessage ??
            'Công thức không tồn tại hoặc chưa được xuất bản công khai.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={onBack}>
                {backLabel}
              </Button>
              <Button
                variant="outline"
                onClick={() => setRetryTick((n) => n + 1)}
              >
                Thử lại
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const baseServings =
    typeof recipe.base_servings === 'number' && recipe.base_servings > 0
      ? recipe.base_servings
      : 2;
  const currentServings =
    typeof recipe.servings === 'number' && recipe.servings > 0
      ? recipe.servings
      : baseServings;
  const isPortionScaled = currentServings !== baseServings;

  const handleChangeServings = (nextServings: number) => {
    const clamped = Math.min(Math.max(Math.round(nextServings), 1), 20);
    setServingsOverride({ forRecipeId: recipeId, servings: clamped });
  };

  const sortedIngredients = [...recipe.ingredients].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const mainIngredients = sortedIngredients.filter(
    (item) => item.category !== 'pantry'
  );
  const pantryIngredients = sortedIngredients.filter(
    (item) => item.category === 'pantry'
  );
  const sortedSteps = [...recipe.steps].sort((a, b) => a.step_no - b.step_no);

  const recipeTags = [
    CUISINE_LABELS[recipe.cuisine_code],
    `Hoàn thiện ${recipe.total_minutes} phút`,
    ...recipe.nutrition_evidence.map((ev) => ev.tag.name_vi),
  ];

  const savedFavorite =
    isFavorited !== undefined ? isFavorited : localFavorited;

  const handleToggleFavoriteClick = async () => {
    if (isTogglingFavorite || isFavoritePending) return;
    if (onToggleFavorite) {
      onToggleFavorite(recipe.id);
      return;
    }
    if (!isAuthenticated) {
      openAuthModal('signin');
      return;
    }
    const request = startMutation('favorite', false);
    if (!request) return;
    setIsTogglingFavorite(true);
    setFavoriteError(null);
    try {
      if (savedFavorite) {
        await removeFavorite(recipe.id, request.signal);
        if (!request.isCurrent()) return;
        setLocalFavorited(false);
        onFavoriteChange?.(recipe.id, false);
      } else {
        await addFavorite(recipe.id, request.signal);
        if (!request.isCurrent()) return;
        setLocalFavorited(true);
        onFavoriteChange?.(recipe.id, true);
      }
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setFavoriteError(
        err instanceof Error
          ? err.message
          : 'Chưa thể cập nhật trạng thái yêu thích. Vui lòng thử lại.'
      );
    } finally {
      if (request.isCurrent()) setIsTogglingFavorite(false);
      request.finish();
    }
  };

  const handleTogglePrepItem = (key: string) => {
    setCheckedPrepIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleStepCompleted = (stepNo: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepNo)
        ? prev.filter((n) => n !== stepNo)
        : [...prev, stepNo]
    );
  };

  const openCookingMode = () => {
    if (sortedSteps.length === 0) return;
    const firstIncompleteIdx = sortedSteps.findIndex(
      (s) => !completedSteps.includes(s.step_no)
    );
    setActiveCookingStepIdx(firstIncompleteIdx >= 0 ? firstIncompleteIdx : 0);
    setIsCookingModeOpen(true);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal('signin');
      return;
    }
    if (feedbackRating < 1 || isSubmittingFeedback) return;
    const request = startMutation('feedback', false);
    if (!request) return;
    setIsSubmittingFeedback(true);
    setFeedbackBanner(null);

    try {
      const res = await submitRecipeFeedback(
        {
          recipe_id: recipe.id,
          scan_id: activeScanId ?? null,
          rating: feedbackRating,
          note: feedbackNote.trim() || null,
        },
        request.signal
      );
      if (!request.isCurrent()) return;
      markFeedbackSaved(JSON.stringify([feedbackRating, feedbackNote]));
      setFeedbackBanner({
        tone: 'success',
        text: `Đã ghi nhận đánh giá ${res.rating}/5 sao của bạn cho món ${recipe.name_vi}.`,
      });
    } catch (err: unknown) {
      if (!request.isCurrent()) return;
      setFeedbackBanner({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Chưa thể gửi đánh giá lúc này. Vui lòng thử lại.',
      });
    } finally {
      if (request.isCurrent()) setIsSubmittingFeedback(false);
      request.finish();
    }
  };

  const completedCount = completedSteps.length;

  return (
    <article
      data-testid={`recipe-detail-view-${recipe.slug}`}
      className="space-y-5 pb-20 pt-1 sm:space-y-6 sm:pb-2"
    >
      {/* Thanh điều hướng quay lại & thao tác yêu thích gọn gàng */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          data-testid="recipe-detail-back-btn"
          onClick={onBack}
          className="px-1.5 text-[13.5px] text-primary hover:bg-primary-soft hover:text-primary-hover"
        >
          <span aria-hidden="true">←</span>
          <span>{backLabel}</span>
        </Button>

        <Button
          variant={savedFavorite ? 'primary' : 'outline'}
          size="sm"
          data-testid="recipe-favorite-toggle-btn"
          aria-pressed={savedFavorite}
          disabled={isTogglingFavorite || isFavoritePending}
          aria-busy={isTogglingFavorite || isFavoritePending}
          leftIcon={
            <Heart
              className={`h-4 w-4 shrink-0 ${savedFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          }
          onClick={() => void handleToggleFavoriteClick()}
        >
          {isTogglingFavorite || isFavoritePending
            ? 'Đang cập nhật…'
            : savedFavorite
              ? 'Đã lưu'
              : 'Lưu món'}
        </Button>
      </div>

      <ActionToast
        message={feedbackBanner?.tone === 'success' ? feedbackBanner.text : null}
      />
      {favoriteError && <InlineAlert tone="danger">{favoriteError}</InlineAlert>}
      {errorMessage && (
        <InlineAlert
          tone="danger"
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRetryTick((n) => n + 1)}
            >
              Thử cập nhật khẩu phần
            </Button>
          }
        >
          Chưa cập nhật được khẩu phần. Công thức vẫn hiển thị định lượng cho{' '}
          {currentServings} người.
        </InlineAlert>
      )}

      <RecipeOverviewCard
        recipe={recipe}
        hasSteps={sortedSteps.length > 0}
        baseServings={baseServings}
        currentServings={currentServings}
        isPortionScaled={isPortionScaled}
        isScalingServings={isScalingServings}
        hasUsdaNutrition={Boolean(recipe.usda_nutrition)}
        cookingTriggerRef={cookingTriggerRef}
        onOpenCookingMode={openCookingMode}
        onJumpToNutrition={() => setIsNutritionOpen(true)}
        onChangeServings={handleChangeServings}
        onResetServings={() => setServingsOverride(null)}
      />

      <RecipeIngredientsSection
        mainIngredients={mainIngredients}
        pantryIngredients={pantryIngredients}
        matchedIdSet={matchedIdSet}
        missingIdSet={missingIdSet}
        checkedPrepIds={checkedPrepIds}
        baseServings={baseServings}
        currentServings={currentServings}
        onTogglePrepItem={handleTogglePrepItem}
      />

      <RecipeStepsSection
        sortedSteps={sortedSteps}
        completedSteps={completedSteps}
        onResetSteps={() => setCompletedSteps([])}
        onToggleStepCompleted={toggleStepCompleted}
        onOpenCookingMode={openCookingMode}
      />

      <RecipeNutritionSection
        recipe={recipe}
        recommendationContext={recommendationContext}
        currentServings={currentServings}
        isScalingServings={isScalingServings}
        isNutritionOpen={isNutritionOpen}
        onNutritionOpenChange={setIsNutritionOpen}
      />

      <RecipeFeedbackSection
        isAuthenticated={isAuthenticated}
        activeScanId={activeScanId}
        rating={feedbackRating}
        note={feedbackNote}
        isSubmitting={isSubmittingFeedback}
        banner={feedbackBanner}
        onRatingChange={(star) => {
          setFeedbackRating(star);
          setFeedbackBanner(null);
        }}
        onNoteChange={setFeedbackNote}
        onSubmit={handleFeedbackSubmit}
        onOpenAuth={() => openAuthModal('signin')}
      />

      <RecipeMetaFooter recipe={recipe} recipeTags={recipeTags} />

      {/* Thanh CTA nấu từng bước dính gọn đáy màn hình trên mobile */}
      {!isCookingModeOpen && sortedSteps.length > 0 && (
        <div
          data-testid="mobile-sticky-cooking-bar"
          className="fv-mobile-cooking-bar fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-surface/95 px-4 py-2.5 shadow-popover backdrop-blur-sm sm:hidden"
        >
          <span className="text-[12.5px] font-semibold text-muted tabular-nums">
            Đã xong {completedCount}/{sortedSteps.length} bước
          </span>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />}
            onClick={openCookingMode}
            className="min-h-[44px] px-4 text-[13.5px]"
          >
            {completedCount > 0 ? 'Tiếp tục chế độ nấu' : 'Bắt đầu nấu'}
          </Button>
        </div>
      )}

      <CookingModeModal
        open={isCookingModeOpen}
        recipeName={recipe.name_vi}
        sortedSteps={sortedSteps}
        sortedIngredients={sortedIngredients}
        activeStepIdx={activeCookingStepIdx}
        completedSteps={completedSteps}
        showIngredients={showCookingIngredients}
        baseServings={baseServings}
        currentServings={currentServings}
        isFavorited={savedFavorite}
        onToggleFavorite={() => void handleToggleFavoriteClick()}
        onJumpToFeedback={() => {
          document
            .getElementById('recipe-feedback')
            ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        }}
        onSelectStep={setActiveCookingStepIdx}
        onToggleStepCompleted={toggleStepCompleted}
        onToggleShowIngredients={() =>
          setShowCookingIngredients((prev) => !prev)
        }
        onClose={closeCookingMode}
      />
    </article>
  );
};
