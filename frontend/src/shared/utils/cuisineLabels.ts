import { CuisineCode } from '../api/types';

export const CUISINE_LABELS: Record<CuisineCode, string> = {
  VN: 'Món Việt',
  EU: 'Món Âu',
  US: 'Món Mỹ',
};

export const CUISINE_DESC_MAP: Record<CuisineCode, string> = {
  VN: 'Hương vị cơm nhà Việt Nam hài hòa, nguyên liệu tươi ngon dễ chuẩn bị',
  EU: 'Phong cách ẩm thực Châu Âu thanh lịch, cân bằng dưỡng chất mỗi ngày',
  US: 'Phong cách chế biến hiện đại, gọn gàng và phù hợp bữa ăn bận rộn',
};

export const CUISINE_OPTIONS: ReadonlyArray<{
  value: CuisineCode | null;
  label: string;
}> = [
  { value: null, label: 'Ẩm thực: Tất cả' },
  { value: 'VN', label: `Ẩm thực: ${CUISINE_LABELS.VN}` },
  { value: 'EU', label: `Ẩm thực: ${CUISINE_LABELS.EU}` },
  { value: 'US', label: `Ẩm thực: ${CUISINE_LABELS.US}` },
];

export const CUISINE_PILLS: ReadonlyArray<{
  code: CuisineCode;
  label: string;
}> = [
  { code: 'VN', label: CUISINE_LABELS.VN },
  { code: 'EU', label: CUISINE_LABELS.EU },
  { code: 'US', label: CUISINE_LABELS.US },
];

export function getCuisineLabel(code: CuisineCode): string {
  return CUISINE_LABELS[code] ?? code;
}
