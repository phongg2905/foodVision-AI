import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

describe('Luồng End-to-End GĐ2..GĐ4 (Mockup A): Khám phá -> Gợi ý từ tủ bếp + Lưới 4 Cột -> Chi tiết', () => {
  beforeEach(() => {
    import.meta.env.VITE_API_MOCK_MODE = 'true';
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('Cho phép mở chi tiết từ trang Khám phá công thức và quay lại bình thường', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByTestId('open-recipe-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('open-recipe-dau-hu-sot-ca-chua'));

    await waitFor(() => {
      expect(
        screen.getByTestId('recipe-detail-view-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId('nutrition-disclaimer')).toBeInTheDocument();

    await user.click(screen.getByTestId('recipe-detail-back-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('recipe-catalog-grid')).toBeInTheDocument();
    });
  });

  it('Tìm món sau khi chọn Đậu hũ, Cà chua, nguyên liệu chính và thời gian, rồi xem chi tiết', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?tab=kitchen');
    render(<App />);

    await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
    await user.click(screen.getByTestId('ingredient-card-ca-chua'));
    await user.click(screen.getByTestId('floating-basket-open-btn'));
    await user.click(await screen.findByTestId('toggle-main-dau-hu'));
    await user.click(screen.getByTestId('basket-open-options'));
    await user.click(await screen.findByTestId('desired-time-preset-30'));
    await user.click(screen.getByTestId('cook-options-done-btn'));
    expect(screen.queryByTestId('recommend-studio-grid')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('kitchen-find-recipes'));

    await waitFor(() => {
      expect(screen.getByTestId('recommend-studio-grid')).toBeInTheDocument();
      expect(
        screen.getByTestId('recommendation-card-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('studio-tab-ready'));
    expect(
      screen.getByTestId('recommendation-card-dau-hu-sot-ca-chua')
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('recommendation-card-canh-ca-chua-trung')
    ).not.toBeInTheDocument();

    await user.click(screen.getByTestId('studio-tab-all'));

    await user.click(
      screen.getByTestId('view-recipe-detail-dau-hu-sot-ca-chua')
    );

    await waitFor(() => {
      expect(
        screen.getByTestId('recipe-detail-view-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });
    expect(
      screen.getByTestId('detail-recommendation-summary')
    ).toBeInTheDocument();
    const scoreDetails = screen.getByTestId('detail-recommendation-summary');
    expect(scoreDetails).not.toHaveAttribute('open');
    expect(screen.getByTestId('recipe-main-ingredients').compareDocumentPosition(scoreDetails) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.click(screen.getByText(/Vì sao món này được gợi ý/));
    expect(scoreDetails).toHaveAttribute('open');

    await user.click(screen.getByTestId('recipe-detail-back-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('recommend-studio-grid')).toBeInTheDocument();
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('2 nguyên liệu');
    });
  });

  it('Hỗ trợ chọn bộ nguyên liệu mẫu 1-chạm, làm sạch UUID cũ trong sessionStorage (F1) và xử lý nút Back trình duyệt (popstate)', async () => {
    // Gài thử UUID cũ không khớp chuẩn trong sessionStorage -> App phải tự ánh xạ sang UUID chuẩn Backend và loại bỏ rác
    window.sessionStorage.setItem(
      'foodvision_kitchen_draft_v1',
      JSON.stringify({
        selectedIngredients: [
          {
            id: '11111111-1111-4111-8111-000000000001',
            slug: 'dau-hu',
            name_vi: 'Đậu hũ',
            category: 'protein',
            is_active: true,
          },
          {
            id: '99999999-9999-4999-8999-999999999999',
            slug: 'nguyen-lieu-rac',
            name_vi: 'Nguyên liệu rác',
            category: 'other',
            is_active: true,
          },
        ],
        mainIngredientIds: ['11111111-1111-4111-8111-000000000001'],
        excludedPantryIds: [],
      })
    );

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId('open-navigation-drawer'));
    await user.click(screen.getByTestId('drawer-nav-kitchen'));
    expect(window.location.search).toBe('?tab=kitchen');

    await user.click(await screen.findByTestId('floating-basket-open-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('selected-chip-dau-hu')).toBeInTheDocument();
      expect(
        screen.queryByTestId('selected-chip-nguyen-lieu-rac')
      ).not.toBeInTheDocument();
    });

    // Bấm xóa Đậu hũ rồi mở Giỏ mẫu 1-chạm từ sheet
    await user.click(screen.getByRole('button', { name: 'Xóa Đậu hũ' }));
    await user.click(await screen.findByTestId('basket-sheet-starters'));
    await user.click(await screen.findByTestId('starter-combo-tofu'));
    await user.click(await screen.findByTestId('kitchen-find-recipes'));

    await waitFor(() => {
      expect(
        screen.getByTestId('view-recipe-detail-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByTestId('view-recipe-detail-dau-hu-sot-ca-chua')
    );
    await waitFor(() => {
      expect(window.location.search).toContain('tab=kitchen');
      expect(window.location.search).toContain(
        'recipe=22222222-2222-4222-8222-222222222201'
      );
      expect(
        screen.getByTestId('recipe-detail-view-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });

    await act(async () => {
      window.history.replaceState(
        { tab: 'kitchen', recipeId: null },
        '',
        '/?tab=kitchen'
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('recommend-studio-grid')).toBeInTheDocument();
      expect(
        screen.getByTestId('recommendation-card-dau-hu-sot-ca-chua')
      ).toBeInTheDocument();
    });
  });
  it('gõ trên header chỉ mở gợi ý; Enter xác nhận rồi mới chuyển sang kho công thức', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId('home-view');
    const input = screen.getByRole('combobox', { name: 'Tìm nhanh công thức trên thanh đầu trang' });
    await user.type(input, 'canh');
    await screen.findByRole('option', { name: /Canh cà chua trứng/ });
    expect(screen.getByTestId('home-view')).toBeInTheDocument();
    expect(window.location.search).toBe('');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(await screen.findByTestId('recipes-page-view')).toBeInTheDocument();
    const params = new URLSearchParams(window.location.search);
    expect(params.get('tab')).toBe('recipes');
    expect(params.get('q')).toBe('Canh cà chua trứng');
    expect(screen.getByRole('combobox', { name: 'Tìm tên món ăn' })).toHaveValue('Canh cà chua trứng');
    expect(await screen.findByTestId('recipe-card-canh-ca-chua-trung')).toBeInTheDocument();
    expect(screen.queryByTestId('recipe-card-dau-hu-sot-ca-chua')).not.toBeInTheDocument();
  });

});
