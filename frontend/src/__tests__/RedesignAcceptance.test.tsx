import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { resetMockPreferencesStore } from '../shared/api/preferencesApi';
import { resetMockUserFeaturesStore } from '../shared/api/userFeaturesApi';

describe('FoodVision UI/UX Redesign V2 Acceptance (Plain Language, Olive/Terracotta Chips, Recommendation Hierarchy, Fullscreen Mobile Cooking Mode & Profile)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'true');
    window.sessionStorage?.clear?.();
    window.localStorage?.clear?.();
    window.history.replaceState({}, '', '/');
    resetMockUserFeaturesStore();
    resetMockPreferencesStore();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it('HOME01, Plain Language & Layout Modes: Trang chủ không chứa đánh giá 5 sao giả, không lộ thuật ngữ HITL/EXIF/metadata và phân tách Full/Compact Footer', async () => {
    render(<App />);
    const home = await screen.findByTestId('home-view');
    expect(home).toBeInTheDocument();

    expect(screen.queryByLabelText(/5 trên 5 sao/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Vào bếp gọn hơn cùng FoodVision' })
    ).toBeInTheDocument();
    expect(home.textContent).not.toMatch(/HITL|EXIF|metadata/i);
    expect(screen.queryByTestId('compact-app-footer')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('hero-open-kitchen-btn'));
    expect(await screen.findByTestId('kitchen-studio-workspace')).toBeInTheDocument();
    expect(screen.getByTestId('compact-app-footer')).toBeInTheDocument();
  });

  it('FIND & REC-EXP V2: Tự thu gọn nguyên liệu phổ biến khi đã chọn, chip Olive/Terracotta, tách nhóm Có thể nấu ngay trong tab Tất cả và giải thích 4 tiêu chí', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByTestId('hero-open-kitchen-btn'));
    expect(await screen.findByTestId('toggle-quick-ingredients')).toHaveAttribute(
      'aria-expanded',
      'true'
    );

    // Chọn nguyên liệu qua ô tìm kiếm -> tự động thu gọn danh sách nguyên liệu phổ biến; khi mở lại chọn tiếp 2 món vẫn mượt
    const searchInput = screen.getByRole('combobox', {
      name: 'Nhập nguyên liệu đang có',
    });
    await user.type(searchInput, 'đậu hũ');
    await user.click(await screen.findByTestId('suggestion-item-dau-hu'));
    await waitFor(() => {
      expect(screen.getByTestId('toggle-quick-ingredients')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    });

    // Mở lại khay phổ biến để chọn thêm cà chua và kiểm tra màu ngữ nghĩa: thường = olive (#EEF3E8), chính = terracotta (#F9EDE6)
    await user.click(screen.getByTestId('toggle-quick-ingredients'));
    await user.click(screen.getByTestId('suggestion-item-ca-chua'));

    const tofuChip = screen.getByTestId('selected-chip-dau-hu');
    const tomatoChip = screen.getByTestId('selected-chip-ca-chua');
    expect(tofuChip.className).toContain('bg-olive-soft');

    await user.click(screen.getByTestId('toggle-main-dau-hu'));
    expect(screen.getByTestId('selected-chip-dau-hu').className).toContain(
      'bg-primary-soft'
    );
    expect(tomatoChip.className).toContain('bg-olive-soft');

    // Tab Tất cả tách rõ nhóm Có thể nấu ngay trước nhóm Cần bổ sung
    await user.click(screen.getByTestId('kitchen-find-recipes'));
    const readyGroup = await screen.findByTestId('studio-ready-group');
    const missingGroup = await screen.findByTestId('studio-missing-group');
    expect(within(readyGroup).getByText('Đậu hũ sốt cà chua')).toBeInTheDocument();
    expect(within(missingGroup).getAllByTestId(/^missing-ingredients-/).length).toBeGreaterThan(0);
    expect(within(missingGroup).queryByText('Đậu hũ sốt cà chua')).not.toBeInTheDocument();

    // Bấm mở hướng dẫn 4 tiêu chí tính điểm phù hợp
    await user.click(screen.getByRole('button', { name: /Cách tính điểm phù hợp/i }));
    expect(screen.getByTestId('scoring-criteria-guide')).toHaveTextContent(
      'không phải tỷ lệ phần trăm nguyên liệu đang có'
    );
  });

  it('REC02 V2: Cooking Mode hỗ trợ Xem bước sau độc lập với Hoàn thành & tiếp theo, đồng bộ progressbar bước hoàn thành và khôi phục focus khi Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    const openRecipeBtn = await screen.findByTestId('open-recipe-dau-hu-sot-ca-chua');
    await user.click(openRecipeBtn);

    const openCookingBtn = await screen.findByTestId('open-cooking-mode-btn');
    await user.click(openCookingBtn);

    const dialog = screen.getByTestId('cooking-mode-dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Bước 1/2');
    expect(
      within(dialog).getByRole('progressbar', {
        name: 'Tiến độ bước nấu đã hoàn thành',
      })
    ).toHaveAttribute('aria-valuenow', '0');

    // Xem bước sau mà chưa đánh dấu hoàn thành -> progress vẫn là 0
    await user.click(screen.getByTestId('cooking-skip-next-btn'));
    expect(dialog).toHaveTextContent('Bước 2/2');
    expect(
      within(dialog).getByRole('progressbar', {
        name: 'Tiến độ bước nấu đã hoàn thành',
      })
    ).toHaveAttribute('aria-valuenow', '0');

    // Quay lại bước 1 rồi bấm Hoàn thành & tiếp theo -> progress tăng lên 1
    await user.click(screen.getByRole('button', { name: 'Bước trước' }));
    expect(dialog).toHaveTextContent('Bước 1/2');
    await user.click(screen.getByTestId('cooking-complete-next-btn'));
    expect(dialog).toHaveTextContent('Bước 2/2');
    expect(
      within(dialog).getByRole('progressbar', {
        name: 'Tiến độ bước nấu đã hoàn thành',
      })
    ).toHaveAttribute('aria-valuenow', '1');

    // Thoát bằng Escape -> đóng modal, khôi phục focus về nút mở và đồng bộ checkbox ngoài
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('cooking-mode-dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('checkbox', { name: 'Hoàn thành bước 1' })).toBeChecked();
    expect(document.activeElement).toBe(openCookingBtn);
  });

  it('PRO01 & PRO02: Hồ sơ hiển thị lưu ý giới hạn an toàn dị ứng/nhiễm chéo và cho phép Hoàn tác thay đổi chưa lưu', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId('open-navigation-drawer'));
    await user.click(screen.getByTestId('drawer-nav-preferences'));
    await user.click(screen.getByTestId('dev-login-user-a'));

    expect(await screen.findByTestId('preferences-view')).toBeInTheDocument();
    expect(screen.getByText(/nhiễm chéo/i)).toBeInTheDocument();

    const allergyInput = screen.getByTestId('allergic-search-input');
    await user.type(allergyInput, 'cà chua');
    await user.click(await screen.findByTestId('add-allergic-option-ca-chua'));

    expect(screen.getByTestId('allergic-chip-ca-chua')).toBeInTheDocument();
    expect(screen.getByTestId('save-preferences-btn')).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(screen.queryByTestId('allergic-chip-ca-chua')).not.toBeInTheDocument();
    expect(screen.getByTestId('save-preferences-btn')).toBeDisabled();
  });
});
