import React from 'react';
import { RecipeIngredientView } from '../../../shared/api/types';

export const SERVINGS_OPTIONS = Array.from({ length: 20 }, (_, idx) => idx + 1);

export const MANDATORY_NUTRITION_DISCLAIMER =
  'Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu (ước tính khi có khối lượng chuẩn), không suy diễn từ ảnh chụp, không thay thế tư vấn y tế và người dùng cần tự kiểm tra thành phần dị ứng thực phẩm.';

export function isSafeHttpUrl(
  rawUrl: string | null | undefined
): rawUrl is string {
  if (!rawUrl) return false;
  return /^https?:\/\//i.test(rawUrl.trim());
}

export function formatNutrientNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function renderIngredientQuantity(
  item: RecipeIngredientView,
  baseServings: number,
  currentServings: number
): React.ReactNode {
  const hasGrams = typeof item.grams === 'number' && item.grams > 0;
  const formattedGrams = hasGrams ? `${formatNutrientNumber(item.grams!)}g` : null;
  const rawDisplay = item.display_quantity?.trim() ?? '';
  const isScaled = currentServings !== baseServings;

  if (!hasGrams) {
    return item.scaled_display_quantity?.trim() || rawDisplay || 'Vừa đủ';
  }

  const normalizedDisplay = rawDisplay.toLowerCase().replace(/\s+/g, '');
  const isPureGramDisplay = /^\d+([.,]\d+)?g$/.test(normalizedDisplay);

  if (!isScaled) {
    if (!rawDisplay || isPureGramDisplay) {
      return formattedGrams;
    }
    return `${rawDisplay} (${formattedGrams})`;
  }

  if (!rawDisplay || isPureGramDisplay) {
    return formattedGrams;
  }

  return (
    <span>
      <strong className="font-semibold text-ink">{formattedGrams}</strong>
      <span className="ml-1.5 text-[12px] font-normal text-muted">
        (chuẩn {baseServings} người: {rawDisplay})
      </span>
    </span>
  );
}
