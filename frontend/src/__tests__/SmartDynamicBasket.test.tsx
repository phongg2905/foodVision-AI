import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import * as recommendations from '../shared/api/recommendationsApi';
import * as aiDetectApi from '../shared/api/aiDetectApi';
import { MOCK_MAIN_INGREDIENTS, MOCK_PANTRY_INGREDIENTS } from '../shared/api/mockData';
import type { RecommendResponse } from '../shared/api/types';

describe('Smart Dynamic Ingredient Basket — 8 Acceptance Scenarios (PROMPT §5)', () => {
  beforeEach(() => {
    import.meta.env.VITE_API_MOCK_MODE = 'true';
    window.sessionStorage.clear();
    window.localStorage?.clear?.();
    window.history.replaceState(null, '', '/?tab=kitchen');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('thêm giỏ nhanh không trùng nguyên liệu và giữ từ khóa tìm kiếm', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByTestId('ingredient-card-ca-chua'));
    await user.keyboard('/');
    const input = screen.getByTestId('ingredient-gallery-search');
    expect(input).toHaveFocus();
    await user.type(input, 'trung');
    await user.click(screen.getByTestId('quick-combo-egg-soup'));
    expect(input).toHaveValue('trung');
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('3 nguyên liệu');
    expect(screen.getByTestId('ingredient-card-trung-ga')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('1. Chọn liên tiếp, bỏ chọn, lọc danh mục và tìm không dấu luôn đồng bộ thẻ, giỏ mây, thanh nổi và sheet', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Kiểm tra hàng đầu tiên ưu tiên đúng 6 nguyên liệu chủ lực khi có trong danh mục
    const cardsGrid = await screen.findByTestId('ingredient-cards-grid');
    const firstSix = Array.from(cardsGrid.querySelectorAll('button')).slice(0, 6);
    expect(firstSix.map((el) => el.getAttribute('data-testid'))).toEqual([
      'ingredient-card-ca-chua',
      'ingredient-card-trung-ga',
      'ingredient-card-dau-hu',
      'ingredient-card-thit-ba-chi',
      'ingredient-card-ca-rot',
      'ingredient-card-bong-cai-xanh',
    ]);
    // Không tạo button lồng nhau trong thẻ nguyên liệu
    for (const card of firstSix) {
      expect(card.querySelector('button')).toBeNull();
    }

    // Chọn 3 nguyên liệu liên tiếp -> giữ nguyên trang chọn, không tự mở sheet hay nhảy kết quả
    await user.click(screen.getByTestId('ingredient-card-ca-chua'));
    await user.click(screen.getByTestId('ingredient-card-trung-ga'));
    await user.click(screen.getByTestId('ingredient-card-dau-hu'));

    expect(screen.queryByTestId('basket-sheet')).not.toBeInTheDocument();
    expect(screen.queryByTestId('recommend-studio-grid')).not.toBeInTheDocument();
    expect(screen.queryByTestId('virtual-basket')).not.toBeInTheDocument();
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('3 nguyên liệu');
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('Xem món phù hợp');
    expect(screen.queryByTestId('ingredient-cat-selected')).not.toBeInTheDocument();

    // Lọc danh mục "Thịt & trứng" và tìm không dấu "trung ga" lọc chính xác
    await user.click(screen.getByTestId('ingredient-cat-protein'));
    const search = screen.getByLabelText('Tìm nguyên liệu đang có');
    await user.type(search, 'trung ga');
    expect(within(screen.getByTestId('ingredient-cards-grid')).getAllByRole('button')).toHaveLength(1);
    expect(screen.getByTestId('ingredient-card-trung-ga')).toHaveAttribute('aria-pressed', 'true');

    // Bộ lọc rỗng hiển thị nút "Xem tất cả"
    await user.clear(search);
    await user.type(search, 'khong-ton-tai-xyz');
    expect(screen.getByTestId('ingredient-gallery-empty')).toBeInTheDocument();
    await user.click(screen.getByTestId('ingredient-gallery-reset-btn'));
    expect(search).toHaveValue('');
    expect(screen.getByTestId('ingredient-cat-all')).toHaveAttribute('aria-pressed', 'true');

    // Mở BasketSheet đồng bộ đúng 3 mục
    await user.click(screen.getByTestId('floating-basket-open-btn'));
    const sheet = await screen.findByTestId('basket-sheet');
    expect(sheet).toHaveTextContent('Giỏ bếp của bạn (3)');
    expect(within(sheet).getByTestId('virtual-basket')).toHaveAttribute('data-item-count', '3');
    expect(within(sheet).getByTestId('selected-chip-ca-chua')).toBeInTheDocument();
    expect(within(sheet).getByTestId('selected-chip-trung-ga')).toBeInTheDocument();
    expect(within(sheet).getByTestId('selected-chip-dau-hu')).toBeInTheDocument();
  });

  it('2. Giỏ mẫu Canh mây 15 phút rồi quét ảnh trùng cà chua bảo toàn 3 mục cũ và chỉ thêm ID mới', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Mở giỏ mẫu -> chọn Canh mây 15 phút (trung-ga, ca-chua, hanh-la)
    await user.click(await screen.findByTestId('kitchen-starter-combos-btn'));
    await user.click(await screen.findByTestId('starter-combo-egg-soup'));
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('3 nguyên liệu');

    // Gắn sao ưu tiên Trứng gà để kiểm tra bảo toàn ưu tiên sau khi quét
    await user.click(screen.getByTestId('floating-basket-open-btn'));
    await user.click(await screen.findByTestId('toggle-main-trung-ga'));
    expect(screen.getByTestId('toggle-main-trung-ga')).toHaveAttribute('aria-pressed', 'true');

    // Mở Quét ảnh AI từ giỏ -> ảnh mẫu basket-hitl nhận diện ca-chua (trùng) & dau-hu (mới)
    await user.click(screen.getByTestId('basket-sheet-scan-more'));
    await user.upload(await screen.findByTestId('vision-file-input'), await readScanFile('basket-hitl'));
    await user.click(await screen.findByTestId('hitl-apply-btn'));

    // Kết quả: 4 mục (giữ 3 mục cũ + thêm Đậu hũ, bỏ qua 1 Cà chua trùng)
    await waitFor(() => {
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('4 nguyên liệu');
    });
    expect(screen.getByText(/Đã thêm Đậu hũ · Bỏ qua 1 mục trùng/i)).toBeInTheDocument();

    // Kiểm tra thứ tự và ngôi sao Trứng gà vẫn nguyên vẹn
    await user.click(screen.getByTestId('floating-basket-open-btn'));
    const sheet = await screen.findByTestId('basket-sheet');
    const rows = within(sheet).getAllByRole('listitem');
    expect(rows.map((r) => r.getAttribute('data-testid'))).toEqual([
      'selected-chip-trung-ga',
      'selected-chip-ca-chua',
      'selected-chip-hanh-la',
      'selected-chip-dau-hu',
    ]);
    expect(within(sheet).getByTestId('toggle-main-trung-ga')).toHaveAttribute('aria-pressed', 'true');
  });

  it('3. Quét ảnh trả về ngược thứ tự không làm ghi đè kết quả mới và giữ nguyên giỏ khi lỗi/hủy', async () => {
    const user = userEvent.setup();
    let resolveSlow!: (val: aiDetectApi.DetectImageWithMetaResult) => void;
    const slowPromise = new Promise<aiDetectApi.DetectImageWithMetaResult>((r) => {
      resolveSlow = r;
    });
    const tomato = MOCK_MAIN_INGREDIENTS.find((i) => i.slug === 'ca-chua')!;
    const egg = MOCK_MAIN_INGREDIENTS.find((i) => i.slug === 'trung-ga')!;
    const validInspection: aiDetectApi.DetectImageWithMetaResult['inspection'] = {
      ok: true,
      mimeType: 'image/jpeg',
      exifOrientation: 1,
      swapsAxes: false,
    };

    vi.spyOn(aiDetectApi, 'detectIngredientsFromImage')
      .mockReturnValueOnce(slowPromise)
      .mockResolvedValueOnce({
        response: {
          scan_id: 'scan-fast',
          model_version: 'yolo11m-v1.2',
          detections: [],
          suggested_ingredients: [{ ingredient_id: egg.id, name_vi: egg.name_vi, max_confidence: 0.95 }],
          clear_ingredients: [{ ingredient_id: egg.id, name_vi: egg.name_vi, max_confidence: 0.95 }],
          uncertain_ingredients: [],
        },
        inspection: validInspection,
      });

    render(<App />);
    await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
    await user.click(screen.getByTestId('kitchen-camera-mode-tab'));

    // Kích hoạt request 1 (chậm) rồi tải ảnh thứ 2 (nhanh) trong lúc request 1 đang chạy
    await user.upload(await screen.findByTestId('vision-file-input'), await readScanFile('basket-hitl'));
    const secondFile = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'second.jpg', {
      type: 'image/jpeg',
    });
    await user.upload(screen.getByTestId('vision-file-input'), secondFile);

    await waitFor(() => {
      expect(screen.getByTestId('hitl-apply-btn')).toHaveTextContent('Thêm vào tủ bếp (1)');
    });

    // Request 1 về trễ -> phải bị bỏ qua, không ghi đè request 2
    await act(async () => {
      resolveSlow({
        response: {
          scan_id: 'scan-slow',
          model_version: 'yolo11m-v1.2',
          detections: [],
          suggested_ingredients: [{ ingredient_id: tomato.id, name_vi: tomato.name_vi, max_confidence: 0.91 }],
          clear_ingredients: [{ ingredient_id: tomato.id, name_vi: tomato.name_vi, max_confidence: 0.91 }],
          uncertain_ingredients: [],
        },
        inspection: validInspection,
      });
    });

    await user.click(screen.getByTestId('hitl-apply-btn'));
    expect(screen.getByTestId('ingredient-card-trung-ga')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('ingredient-card-ca-chua')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('ingredient-card-dau-hu')).toHaveAttribute('aria-pressed', 'true');
  });

  it('4. Gắn sao ưu tiên rồi xóa và Hoàn tác khôi phục đúng vị trí & ngôi sao trong khi vẫn giữ các thao tác xen giữa', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByTestId('ingredient-card-ca-chua'));
    await user.click(screen.getByTestId('ingredient-card-trung-ga'));
    await user.click(screen.getByTestId('ingredient-card-dau-hu'));

    // Gắn sao cho Trứng gà (vị trí giữa) rồi xóa Trứng gà
    await user.click(screen.getByTestId('floating-basket-open-btn'));
    await user.click(await screen.findByTestId('toggle-main-trung-ga'));
    expect(screen.getByTestId('toggle-main-trung-ga')).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Xóa Trứng gà' }));

    // Đóng sheet, thực hiện thao tác xen giữa (thêm Thịt ba chỉ) rồi mở lại sheet bấm Hoàn tác
    await user.click(screen.getByTestId('basket-sheet-close'));
    await user.click(screen.getByTestId('ingredient-card-thit-ba-chi'));
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('3 nguyên liệu');

    await user.click(screen.getByTestId('floating-basket-open-btn'));
    await user.click(await screen.findByTestId('basket-sheet-undo-btn'));

    // Kết quả: Trứng gà được khôi phục đúng vị trí index 1 cùng ngôi sao ưu tiên, đồng thời Thịt ba chỉ xen giữa vẫn được giữ nguyên!
    const rows = within(screen.getByTestId('basket-sheet')).getAllByRole('listitem');
    expect(rows.map((r) => r.getAttribute('data-testid'))).toEqual([
      'selected-chip-ca-chua',
      'selected-chip-trung-ga',
      'selected-chip-dau-hu',
      'selected-chip-thit-ba-chi',
    ]);
    expect(screen.getByTestId('toggle-main-trung-ga')).toHaveAttribute('aria-pressed', 'true');
  });

  it('5. Đổi gia vị/thời gian, bấm Tìm món (hiển thị số món thật), sửa giỏ (không lộ số món cũ), mở chi tiết rồi quay lại còn nguyên giỏ', async () => {
    const user = userEvent.setup();
    const requests = vi.spyOn(recommendations, 'postRecommendations');
    render(<App />);

    await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
    await user.click(screen.getByTestId('ingredient-card-ca-chua'));

    // Trước khi bấm Tìm món -> thanh nổi hiển thị "Xem món phù hợp", không gọi API
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('Xem món phù hợp');
    expect(requests).not.toHaveBeenCalled();

    // Đổi gia vị (bỏ Nước mắm) + đặt thời gian 30 phút
    await user.click(screen.getByTestId('kitchen-options-btn'));
    await user.click(await screen.findByTestId('pantry-toggle-nuoc-mam'));
    await user.click(screen.getByTestId('desired-time-preset-30'));
    await user.click(screen.getByTestId('cook-options-done-btn'));

    // Bấm Tìm món -> nhận số món thật và CTA thanh nổi đổi thành "Chọn thêm"
    await user.click(screen.getByTestId('kitchen-find-recipes'));
    await waitFor(() => {
      expect(screen.getByTestId('recommend-studio-grid')).toBeInTheDocument();
      expect(screen.getByTestId('floating-basket-pick-more-cta')).toBeInTheDocument();
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent(/món có thể nấu ngay/i);
    });
    expect(requests.mock.lastCall?.[0]).toMatchObject({
      desired_hours: 0.5,
      excluded_pantry_ids: [MOCK_PANTRY_INGREDIENTS.find((p) => p.slug === 'nuoc-mam')!.id],
    });

    // Mở chi tiết công thức -> thanh nổi giỏ ẩn đi không đè thanh nấu -> quay lại vẫn còn nguyên giỏ và màn kết quả
    await user.click(screen.getByTestId('view-recipe-detail-dau-hu-sot-ca-chua'));
    await waitFor(() => {
      expect(screen.getByTestId('recipe-detail-view-dau-hu-sot-ca-chua')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('floating-basket-dock')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('recipe-detail-back-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('recommend-studio-grid')).toBeInTheDocument();
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('2 nguyên liệu');
    });

    // Bấm "Chọn thêm" rồi thêm 1 nguyên liệu mới -> không hiện số món cũ
    await user.click(screen.getByTestId('floating-basket-pick-more-cta'));
    await user.click(await screen.findByTestId('ingredient-card-trung-ga'));
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('3 nguyên liệu');
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('Xem món phù hợp');
  });

  it('6. Cô lập giỏ giữa User A và User B khi đổi tài khoản và bảo toàn phiên khi refresh', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Đăng nhập User A và chọn Đậu hũ
    await user.click(await screen.findByTestId('open-navigation-drawer'));
    await user.click(screen.getByTestId('drawer-open-auth-btn'));
    await user.click(screen.getByTestId('dev-login-user-a'));
    await waitFor(() => expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument());

    await user.click(await screen.findByTestId('ingredient-card-dau-hu'));
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('1 nguyên liệu');

    // Mô phỏng Refresh trang khi vẫn đang đăng nhập User A -> giữ phiên & giữ giỏ
    unmount();
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('1 nguyên liệu');
    });

    // Đăng xuất User A -> giỏ của User A phải được dọn sạch, không rò rỉ sang User B
    await user.click(screen.getByTestId('open-navigation-drawer'));
    await user.click(screen.getByTestId('drawer-signout-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('Chưa có nguyên liệu');
    });

    // Đăng nhập User B -> giỏ trống sạch, không thấy Đậu hũ của User A
    await user.click(screen.getByTestId('open-navigation-drawer'));
    await user.click(screen.getByTestId('drawer-open-auth-btn'));
    await user.click(screen.getByTestId('dev-login-user-b'));
    await waitFor(() => expect(screen.queryByTestId('auth-modal')).not.toBeInTheDocument());
    expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('Chưa có nguyên liệu');
  });

  it('7. Tôn trọng prefers-reduced-motion: không chạy hiệu ứng bay khi tắt chuyển động nhưng vẫn chọn và tìm món đầy đủ', async () => {
    const originalAnimate = HTMLElement.prototype.animate;
    const originalMatchMedia = window.matchMedia;
    const animateSpy = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      configurable: true,
      writable: true,
      value: animateSpy,
    });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    try {
      const requests = vi.spyOn(recommendations, 'postRecommendations').mockResolvedValue({
        items: [],
        total: 0,
        limit: 20,
      } as RecommendResponse);

      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByTestId('ingredient-card-ca-chua'));
      expect(animateSpy).not.toHaveBeenCalled();
      expect(screen.getByTestId('floating-basket-dock')).toHaveTextContent('1 nguyên liệu');

      await user.click(screen.getByTestId('kitchen-find-recipes'));
      await waitFor(() => expect(requests).toHaveBeenCalledTimes(1));
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'animate', {
        configurable: true,
        writable: true,
        value: originalAnimate,
      });
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('8. Dynamic Island: Chọn lẻ gọn không nhảy chiều cao, Undo Pill 5 giây khi xóa, Live Pulse khi chọn Giỏ mẫu và morph nội bộ không chồng modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    const dock = await screen.findByTestId('floating-basket-dock');
    expect(dock).toHaveAttribute('data-island-state', 'compact-empty');

    // Chạm 1 thẻ lẻ -> Island gọn ở compact-active (không bật dải pulse nhảy chiều cao), nút Tìm món sẵn sàng
    await user.click(screen.getByTestId('ingredient-card-ca-chua'));
    expect(dock).toHaveAttribute('data-island-state', 'compact-active');
    expect(screen.queryByTestId('island-live-pulse')).not.toBeInTheDocument();
    expect(screen.getByTestId('kitchen-find-recipes')).toBeEnabled();
    expect(screen.queryAllByRole('dialog')).toHaveLength(0);

    // Bỏ chọn Cà chua trực tiếp từ lưới -> Island chuyển sang undo-pill ngay trên thanh đảo
    await user.click(screen.getByTestId('ingredient-card-ca-chua'));
    expect(dock).toHaveAttribute('data-island-state', 'undo-pill');
    expect(screen.getByTestId('island-undo-banner')).toHaveTextContent('Đã xóa Cà chua');

    // Bấm Hoàn tác trực tiếp trên thanh đảo -> khôi phục Cà chua
    await user.click(screen.getByTestId('island-undo-btn'));
    expect(screen.getByTestId('ingredient-card-ca-chua')).toHaveAttribute('aria-pressed', 'true');
    expect(dock).toHaveTextContent('1 nguyên liệu');

    // Chọn Giỏ mẫu (thao tác hàng loạt có trùng mục) -> Island nở Live Pulse báo kết quả gộp
    await user.click(screen.getByTestId('kitchen-starter-combos-btn'));
    expect(await screen.findByTestId('starter-combos-sheet')).toHaveAttribute('data-island-state', 'expanded-starters');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    await user.click(screen.getByTestId('starter-combo-tofu'));
    expect(dock).toHaveAttribute('data-island-state', 'live-pulse');
    expect(screen.getByTestId('island-live-pulse')).toHaveTextContent(/Đã thêm 2 nguyên liệu · Bỏ qua 1 mục trùng/i);

    // Morph 1 thực thể duy nhất: compact -> expanded-basket -> expanded-options (1 hàng gộp) -> Quay lại giỏ
    await user.click(screen.getByTestId('floating-basket-open-btn'));
    expect(await screen.findByTestId('basket-sheet')).toHaveAttribute('data-island-state', 'expanded-basket');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    await user.click(screen.getByTestId('basket-open-options'));
    expect(await screen.findByTestId('cook-options-sheet')).toHaveAttribute('data-island-state', 'expanded-options');
    expect(screen.queryByTestId('basket-sheet')).not.toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    await user.click(screen.getByTestId('island-back-btn'));
    expect(await screen.findByTestId('basket-sheet')).toHaveAttribute('data-island-state', 'expanded-basket');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    // Escape thu gọn Island về compact và khôi phục focus về nút mở giỏ
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('floating-basket-open-btn')).toHaveFocus();
  });
});
import { readScanFile } from '../test/scanFiles';
