export interface KitchenResultsSummaryMeta {
  draftKey: string;
  totalCount: number;
  readyCount: number;
  isLoading: boolean;
  hasError: boolean;
}

export function formatBasketSubtitle(
  count: number,
  currentDraftKey: string,
  resultsMeta: KitchenResultsSummaryMeta | null
): string {
  if (count === 0) return 'Chưa có nguyên liệu';
  if (resultsMeta && resultsMeta.draftKey === currentDraftKey) {
    if (resultsMeta.isLoading) return 'Đang tính món phù hợp…';
    if (!resultsMeta.hasError) {
      if (resultsMeta.readyCount > 0) {
        return `${resultsMeta.readyCount} món có thể nấu ngay`;
      }
      if (resultsMeta.totalCount > 0) {
        return `${resultsMeta.totalCount} món gợi ý phù hợp`;
      }
      return 'Chưa có món khớp bộ lọc';
    }
  }
  return 'Xem món phù hợp';
}

export interface KitchenStarterCombo {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  coverSlug: string;
  slugs: string[];
}

export const KITCHEN_STARTER_COMBOS: readonly KitchenStarterCombo[] = [
  {
    id: 'combo-tofu',
    shortTitle: 'Bữa chay',
    title: 'Bữa chay thanh đạm',
    subtitle: 'Đậu hũ · Cà chua · Hành lá',
    coverSlug: 'dau-hu-sot-ca-chua',
    slugs: ['dau-hu', 'ca-chua', 'hanh-la'],
  },
  {
    id: 'combo-egg-soup',
    shortTitle: 'Canh mây',
    title: 'Canh mây 15 phút',
    subtitle: 'Trứng gà · Cà chua · Hành lá',
    coverSlug: 'canh-ca-chua-trung',
    slugs: ['trung-ga', 'ca-chua', 'hanh-la'],
  },
  {
    id: 'combo-beef',
    shortTitle: 'Giàu đạm',
    title: 'Đổi vị giàu đạm',
    subtitle: 'Thịt bò · Hành tây · Tỏi',
    coverSlug: 'bo-xao-ot-chuong-hanh-tay',
    slugs: ['thit-bo', 'hanh-tay', 'toi'],
  },
];
