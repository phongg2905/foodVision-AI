import React, { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Ingredient, RecommendDraftPayload } from '../../../shared/api/types';
import * as ingredientsApi from '../../../shared/api/ingredientsApi';
import { MOCK_MAIN_INGREDIENTS } from '../../../shared/api/mockData';
import { IngredientKitchenView } from '../IngredientKitchenView';

const StatefulKitchenHarness: React.FC<{
  onRecommend?: (payload: RecommendDraftPayload) => void;
}> = ({ onRecommend }) => {
  const [selectedIngredients, setSelectedIngredients] = useState<Ingredient[]>(
    []
  );
  const [excludedPantryIds, setExcludedPantryIds] = useState<string[]>([]);

  return (
    <IngredientKitchenView
      selectedIngredients={selectedIngredients}
      onSelectedIngredientsChange={setSelectedIngredients}
      excludedPantryIds={excludedPantryIds}
      onExcludedPantryIdsChange={setExcludedPantryIds}
      onTriggerRecommend={onRecommend}
    />
  );
};

describe('IngredientKitchenView (FR-18, FR-05, AC-07, AC-08, F1 — Smart Dynamic Basket)', () => {
  beforeEach(() => {
    import.meta.env.VITE_API_MOCK_MODE = 'true';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('AC-08: Hiển thị CTA Quét ảnh khi giỏ trống và chuyển sang nút Tìm món khi có >= 1 nguyên liệu chính', async () => {
    const user = userEvent.setup();
    render(<StatefulKitchenHarness />);

    expect(screen.getByTestId('floating-basket-scan-cta')).toBeInTheDocument();
    expect(screen.queryByTestId('kitchen-find-recipes')).not.toBeInTheDocument();

    const tofuCard = await screen.findByTestId('ingredient-card-dau-hu');
    await user.click(tofuCard);

    expect(tofuCard).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('kitchen-find-recipes')).toBeEnabled();
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent(
      '1 nguyên liệu'
    );

    // Chạm lại vào thẻ để bỏ chọn -> trở về trạng thái giỏ trống
    await user.click(tofuCard);
    expect(tofuCard).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('floating-basket-scan-cta')).toBeInTheDocument();
    expect(screen.queryByTestId('kitchen-find-recipes')).not.toBeInTheDocument();
  });

  it('AC-07 & F1: Tìm kiếm tiếng Việt có dấu, không dấu, đồng nghĩa vùng miền ("đậu phụ" -> Đậu hũ, "ngô" -> Bắp ngọt) đúng UUID chuẩn Backend', async () => {
    const user = userEvent.setup();
    const onRecommend = vi.fn();
    render(<StatefulKitchenHarness onRecommend={onRecommend} />);

    const input = await screen.findByLabelText('Tìm nguyên liệu đang có');

    // 1. Tìm bằng từ đồng nghĩa miền Bắc "đậu phụ" -> khớp "Đậu hũ"
    await user.type(input, 'đậu phụ');
    const tofuCard = await screen.findByTestId('ingredient-card-dau-hu');
    await user.click(tofuCard);
    expect(tofuCard).toHaveAttribute('aria-pressed', 'true');

    // 2. Tìm lại bằng không dấu "dau hu" -> thẻ giữ nguyên trạng thái đã chọn, không tạo bản sao
    await user.clear(input);
    await user.type(input, 'dau hu');
    expect(await screen.findByTestId('ingredient-card-dau-hu')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent(
      '1 nguyên liệu'
    );

    // 3. Tìm bằng từ đồng nghĩa "ngô" -> khớp "Bắp ngọt" (bap-ngot)
    await user.clear(input);
    await user.type(input, 'ngô');
    const cornCard = await screen.findByTestId('ingredient-card-bap-ngot');
    await user.click(cornCard);

    await user.click(screen.getByTestId('kitchen-find-recipes'));
    expect(onRecommend).toHaveBeenCalledTimes(1);
    expect(onRecommend).toHaveBeenCalledWith({
      ingredient_ids: [
        '11111111-1111-4111-8111-111111111103', // Đậu hũ
        '11111111-1111-4111-8111-111111111219', // Bắp ngọt
      ],
      excluded_pantry_ids: [],
    });
  });

  it('FR-05, ADR-008 & F1: 5 gia vị sẵn có (Muối, Đường, Nước mắm, Dầu ăn, Tiêu xay) mặc định checked, không tăng N và gửi đúng UUID chuẩn Backend', async () => {
    const user = userEvent.setup();
    const onRecommend = vi.fn();
    render(<StatefulKitchenHarness onRecommend={onRecommend} />);

    await user.click(await screen.findByTestId('ingredient-card-ca-chua'));
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent(
      '1 nguyên liệu'
    );

    await user.click(screen.getByTestId('kitchen-options-btn'));
    const optionsSheet = await screen.findByTestId('cook-options-sheet');

    const pantrySlugs = ['muoi', 'duong', 'nuoc-mam', 'dau-an', 'tieu-xay'];
    for (const slug of pantrySlugs) {
      const label = await within(optionsSheet).findByTestId(
        `pantry-toggle-${slug}`
      );
      const checkbox = label.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeChecked();
    }

    await user.click(within(optionsSheet).getByTestId('pantry-toggle-nuoc-mam'));
    await user.click(within(optionsSheet).getByTestId('pantry-toggle-tieu-xay'));
    await user.click(within(optionsSheet).getByTestId('cook-options-done-btn'));

    // Bật/tắt pantry tuyệt đối không làm thay đổi số nguyên liệu chính N
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent(
      '1 nguyên liệu'
    );

    await user.click(screen.getByTestId('kitchen-find-recipes'));
    expect(onRecommend).toHaveBeenCalledWith({
      ingredient_ids: ['11111111-1111-4111-8111-111111111101'],
      excluded_pantry_ids: [
        '11111111-1111-4111-8111-111111111107', // Nước mắm
        '11111111-1111-4111-8111-111111111110', // Tiêu xay
      ],
    });
  });

  it('F1: Lọc cứng category !== "pantry" khi nạp danh mục nguyên liệu chính từ API', async () => {
    vi.spyOn(ingredientsApi, 'searchMainIngredients').mockResolvedValue({
      items: [
        ...MOCK_MAIN_INGREDIENTS.slice(0, 4),
        {
          id: '11111111-1111-4111-8111-111111111106',
          slug: 'muoi',
          name_vi: 'Muối',
          category: 'pantry',
          is_active: true,
        },
      ],
      total: 5,
      limit: 50,
      offset: 0,
    });

    render(<StatefulKitchenHarness />);
    await waitFor(() => {
      expect(screen.getByTestId('ingredient-card-ca-chua')).toBeInTheDocument();
    });
    expect(
      screen.queryByTestId('ingredient-card-muoi')
    ).not.toBeInTheDocument();
  });

  it('Điều hướng bàn phím (phím "/" focus tìm kiếm, Escape đóng BasketSheet và khôi phục focus)', async () => {
    const user = userEvent.setup();
    render(<StatefulKitchenHarness />);

    await screen.findByTestId('ingredient-card-dau-hu');
    await user.keyboard('/');
    expect(screen.getByLabelText('Tìm nguyên liệu đang có')).toHaveFocus();

    const openBasketBtn = screen.getByTestId('floating-basket-open-btn');
    openBasketBtn.focus();
    await user.click(openBasketBtn);
    expect(await screen.findByTestId('basket-sheet')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('basket-sheet')).not.toBeInTheDocument();
    });
    expect(openBasketBtn).toHaveFocus();
  });
});
