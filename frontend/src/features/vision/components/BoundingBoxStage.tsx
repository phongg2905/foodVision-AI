import React from 'react';
import {
  Detection,
  REVIEW_CONFIDENCE_THRESHOLD,
} from '../../../shared/api/types';

export interface BoundingBoxStageProps {
  imageUrl: string;
  imageAlt: string;
  detections: Detection[];
  exifOrientation: number;
  highlightedIngredientId?: string | null;
  confirmedUncertainIds?: Set<string>;
  relabelByOriginalId?: Record<string, { id: string; name_vi: string }>;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Hiển thị trực tiếp bức ảnh thực (không lồng hộp nền thừa) theo đúng chiều EXIF
 * (image-orientation: from-image) và vẽ khung giới hạn mảnh tinh tế bám khít 100% diện tích ảnh.
 */
export const BoundingBoxStage: React.FC<BoundingBoxStageProps> = ({
  imageUrl,
  imageAlt,
  detections,
  exifOrientation,
  highlightedIngredientId = null,
  confirmedUncertainIds,
  relabelByOriginalId = {},
}) => {
  const isExifRotated = exifOrientation > 1;
  const primaryIndexByKey = new Map<string, { idx: number; conf: number }>();
  detections.forEach((det, idx) => {
    const origId = det.ingredient_id ?? '';
    const relabeled = origId ? relabelByOriginalId[origId] : undefined;
    const key = relabeled?.id || origId || det.ingredient_name || det.class_name || String(idx);
    const prev = primaryIndexByKey.get(key);
    if (!prev || det.confidence > prev.conf) {
      primaryIndexByKey.set(key, { idx, conf: det.confidence });
    }
  });

  const isDenseScene = primaryIndexByKey.size > 6;
  let visibleUncertainLabels = 0;

  return (
    <div className="flex flex-col items-center">
      <div
        data-testid="bbox-upright-stage"
        data-exif-orientation={exifOrientation}
        className="relative inline-block max-w-full overflow-hidden rounded-panel bg-stage shadow-popover"
      >
        <img
          src={imageUrl}
          alt={imageAlt}
          data-testid="bbox-preview-image"
          style={{ imageOrientation: 'from-image' }}
          className="block max-h-[440px] w-auto max-w-full select-none"
        />

        <div
          data-testid="bbox-overlay-layer"
          className="pointer-events-none absolute inset-0"
        >
          {detections.map((det, idx) => {
            const x1 = clamp01(det.bbox.x1);
            const y1 = clamp01(det.bbox.y1);
            const x2 = Math.max(x1 + 0.02, clamp01(det.bbox.x2));
            const y2 = Math.max(y1 + 0.02, clamp01(det.bbox.y2));

            const originalId = det.ingredient_id ?? '';
            const relabeled = originalId
              ? relabelByOriginalId[originalId]
              : undefined;
            const effectiveId = relabeled?.id ?? originalId;
            const displayName =
              relabeled?.name_vi ?? det.ingredient_name ?? det.class_name;

            const isRawUncertain =
              det.needs_confirmation ||
              det.confidence < REVIEW_CONFIDENCE_THRESHOLD;
            const isConfirmedByUser =
              Boolean(originalId) &&
              Boolean(confirmedUncertainIds?.has(originalId));
            const showAsWarning = isRawUncertain && !isConfirmedByUser;

            const isHighlighted =
              Boolean(highlightedIngredientId) &&
              effectiveId === highlightedIngredientId;
            const hasActiveHighlight = Boolean(highlightedIngredientId);
            const groupKey = effectiveId || displayName || String(idx);
            const isPrimaryBox = primaryIndexByKey.get(groupKey)?.idx === idx;

            let allowDefaultLabel = isPrimaryBox;
            if (allowDefaultLabel && isDenseScene && showAsWarning) {
              if (visibleUncertainLabels >= 3) {
                allowDefaultLabel = false;
              } else {
                visibleUncertainLabels += 1;
              }
            }
            const showLabel = isHighlighted || (!hasActiveHighlight && allowDefaultLabel);
            const placeLabelOutsideTop = y1 >= 0.07;

            return (
              <div
                key={`${det.class_index}-${idx}`}
                data-testid={`bbox-item-${idx}`}
                data-needs-confirmation={showAsWarning ? 'true' : 'false'}
                style={{
                  left: `${(x1 * 100).toFixed(2)}%`,
                  top: `${(y1 * 100).toFixed(2)}%`,
                  width: `${((x2 - x1) * 100).toFixed(2)}%`,
                  height: `${((y2 - y1) * 100).toFixed(2)}%`,
                }}
                className={`absolute rounded-[6px] shadow-[0_0_0_1.5px_rgba(15,23,42,0.78)] transition-[border-color,background-color,box-shadow,opacity] duration-150 ${
                  showAsWarning
                    ? 'border-2 border-dashed border-[#fbbf24]'
                    : 'border-2 border-[#22c55e]'
                } ${
                  isHighlighted
                    ? showAsWarning
                      ? 'z-30 bg-[#fbbf24]/15 ring-2 ring-white opacity-100'
                      : 'z-30 bg-[#22c55e]/15 ring-2 ring-white opacity-100'
                    : hasActiveHighlight
                      ? 'z-10 bg-transparent opacity-15'
                      : 'z-10 bg-transparent opacity-95'
                }`}
              >
                {showLabel && (
                  <span
                    className={`absolute left-0 inline-block max-w-[150px] truncate whitespace-nowrap rounded-[5px] px-2 py-0.5 text-[11.5px] font-semibold leading-tight shadow-md ${
                      placeLabelOutsideTop ? '-top-[22px]' : 'top-0.5 left-0.5'
                    } ${
                      showAsWarning
                        ? 'bg-[#c2410c] text-white'
                        : 'bg-[#15803d] text-white'
                    }`}
                  >
                    {displayName}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isExifRotated && (
        <p
          data-testid="exif-orientation-badge"
          className="mt-2 text-center text-[12px] text-muted"
        >
          Ảnh chụp dọc đã được tự động xoay thẳng chiều hiển thị
        </p>
      )}
    </div>
  );
};
