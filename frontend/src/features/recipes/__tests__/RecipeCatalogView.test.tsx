import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as recipesApi from '../../../shared/api/recipesApi';
import * as appRouteUtils from '../../../shared/utils/useAppRoute';
import { MOCK_RECIPES } from '../../../shared/api/mockData';
import { RecipeCatalogView } from '../RecipeCatalogView';

describe('RecipeCatalogView (FR-01, AC-01, AC-02, F1)', () => {
  beforeEach(() => {
    import.meta.env.VITE_API_MOCK_MODE = 'true';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('AC-01: Hiển thị danh sách công thức chuẩn Backend và lọc 1 chạm theo nền ẩm thực (cuisine_code) & thời gian tối đa (max_total_minutes)', async () => {
    const user = userEvent.setup();
    render(<RecipeCatalogView />);

    await waitFor(() => {
      expect(screen.getByText('Canh cà chua trứng')).toBeInTheDocument();
    });

    const euButton = screen.getByRole('button', { name: 'Món Âu' });
    await user.click(euButton);
    expect(euButton).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      expect(
        screen.getByText('Bông cải xanh và nấm áp chảo bơ tỏi')
      ).toBeInTheDocument();
      expect(screen.getByText('Mì Ý sốt cà chua thịt băm')).toBeInTheDocument();
      expect(screen.queryByText('Canh cà chua trứng')).not.toBeInTheDocument();
    });

    const quick15Button = screen.getByRole('button', { name: '≤ 15 phút' });
    await user.click(quick15Button);
    expect(quick15Button).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      expect(
        screen.getByText('Bông cải xanh và nấm áp chảo bơ tỏi')
      ).toBeInTheDocument();
      expect(
        screen.queryByText('Mì Ý sốt cà chua thịt băm')
      ).not.toBeInTheDocument();
    });
  });

  it('AC-02: Tìm kiếm từ khóa tiếng Việt không dấu, xóa lọc bằng nút × và hiển thị trạng thái rỗng kèm nút Xóa bộ lọc', async () => {
    const user = userEvent.setup();
    render(<RecipeCatalogView />);

    await waitFor(() => {
      expect(screen.getByText('Canh cà chua trứng')).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText('Tìm tên món ăn');

    await user.type(searchInput, 'mi y sot ca chua');
    expect(
      await screen.findByRole('option', { name: /Mì Ý sốt cà chua thịt băm/ })
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('recipe-catalog-grid')).getByText(
        'Canh cà chua trứng'
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Bỏ từ khóa tìm kiếm' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tìm' }));

    await waitFor(() => {
      expect(screen.getByText('Mì Ý sốt cà chua thịt băm')).toBeInTheDocument();
      expect(screen.queryByText('Canh cà chua trứng')).not.toBeInTheDocument();
    });

    // Nút × trong ô tìm phải xóa cả draft lẫn truy vấn đang áp dụng
    await user.click(screen.getByRole('button', { name: 'Xóa nội dung tìm món' }));
    await waitFor(() => {
      expect(screen.getByText('Canh cà chua trứng')).toBeInTheDocument();
    });
    expect(searchInput).toHaveValue('');

    await user.type(searchInput, 'mon an khong ton tai xyz');
    expect(screen.queryByTestId('recipes-empty-state')).not.toBeInTheDocument();
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByTestId('recipes-empty-state')).toBeInTheDocument();
      expect(
        screen.getByText('Không tìm thấy công thức phù hợp')
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('recipes-empty-state')
      ).toHaveTextContent('mon an khong ton tai xyz');
    });

    const resetButtons = screen.getAllByRole('button', { name: /Xóa bộ lọc/i });
    await user.click(resetButtons[resetButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByText('Canh cà chua trứng')).toBeInTheDocument();
    });
  });

  it('chỉ áp dụng từ khóa khi chọn gợi ý; Escape không thay đổi danh sách', async () => {
    const user = userEvent.setup();
    render(<RecipeCatalogView />);
    await screen.findByText('Canh cà chua trứng');
    const input = screen.getByRole('combobox', { name: 'Tìm tên món ăn' });
    await user.type(input, 'canh');
    await screen.findByRole('option', { name: /Canh cà chua trứng/ });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('recipe-catalog-grid')).getByText(
        'Đậu hũ sốt cà chua'
      )
    ).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, 'canh');
    await user.click(
      await screen.findByRole('option', { name: /Canh cà chua trứng/ })
    );
    await waitFor(() =>
      expect(
        within(screen.getByTestId('recipe-catalog-grid')).queryByText(
          'Đậu hũ sốt cà chua'
        )
      ).not.toBeInTheDocument()
    );
    expect(input).toHaveValue('Canh cà chua trứng');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('hiển thị đúng phạm vi trang, cuộn về đầu khi chuyển trang và ẩn khung ảnh rỗng / Nấu 0p', async () => {
    const user = userEvent.setup();
    const scrollSpy = vi
      .spyOn(appRouteUtils, 'safeScrollToTop')
      .mockImplementation(() => {});
    const noPhotoSalad = {
      ...MOCK_RECIPES[0],
      id: 'salad-001',
      slug: 'goi-xoai-khong-anh',
      name_vi: 'Gỏi xoài xanh giòn mát',
      cover_image_url: null,
      prep_minutes: 10,
      cook_minutes: 0,
      total_minutes: 10,
    };

    vi.spyOn(recipesApi, 'listRecipes')
      .mockResolvedValueOnce({
        items: [noPhotoSalad],
        total: 25,
        limit: 12,
        offset: 0,
      })
      .mockResolvedValueOnce({
        items: [MOCK_RECIPES[1]],
        total: 25,
        limit: 12,
        offset: 12,
      });

    render(<RecipeCatalogView pageSize={12} />);

    expect(await screen.findByText('Gỏi xoài xanh giòn mát')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Hiển thị 1–1 / 25 công thức · Trang 1/3');
    expect(screen.getByText('Sơ chế 10p · Không cần nấu')).toBeInTheDocument();
    expect(screen.queryByText(/Chưa cập nhật ảnh món/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Nấu 0p/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Trang 2' }));
    expect(scrollSpy).toHaveBeenCalled();
    expect(await screen.findByText(MOCK_RECIPES[1].name_vi)).toBeInTheDocument();
  });
});
