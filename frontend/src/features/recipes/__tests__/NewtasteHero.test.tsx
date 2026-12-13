import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NewtasteHero } from '../components/NewtasteHero';
import {
  HERO_HOLD_MS,
  HERO_SHOWCASE_ITEMS,
  HERO_TRANSITION_MS,
} from '../components/HeroImageShowcase';

function getCardSlots() {
  const soup = screen
    .getByTestId('hero-showcase-card-tomato-egg-soup')
    .getAttribute('data-slot');
  const feast = screen
    .getByTestId('hero-showcase-card-vietnamese-feast')
    .getAttribute('data-slot');
  const salad = screen
    .getByTestId('hero-showcase-card-fresh-salad')
    .getAttribute('data-slot');
  return { soup, feast, salad };
}

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mql = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn(
      (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.add(cb);
      }
    ),
    removeEventListener: vi.fn(
      (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.delete(cb);
      }
    ),
    addListener: vi.fn((cb: (event: MediaQueryListEvent) => void) => {
      listeners.add(cb);
    }),
    removeListener: vi.fn((cb: (event: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    }),
    dispatchEvent: vi.fn(),
  };

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql)
  );

  return {
    mql,
    triggerChange(nextMatches: boolean) {
      mql.matches = nextMatches;
      listeners.forEach((cb) =>
        cb({ matches: nextMatches } as MediaQueryListEvent)
      );
    },
    listenerCount: () => listeners.size,
  };
}

describe('NewtasteHero & HeroImageShowcase', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('giữ nguyên nội dung hero, 3 ảnh gốc, các nút CTA và không dùng aria-live', () => {
    mockMatchMedia(false);
    const onOpenKitchen = vi.fn();
    const onExploreRecipes = vi.fn();
    const onApplyPreset = vi.fn();

    const { container } = render(
      <NewtasteHero
        onOpenKitchen={onOpenKitchen}
        onExploreRecipes={onExploreRecipes}
        onApplyPreset={onApplyPreset}
      />
    );

    expect(
      screen.getByRole('heading', {
        name: /Biến nguyên liệu sẵn có thành bữa ngon tròn vị/i,
      })
    ).toBeInTheDocument();

    for (const item of HERO_SHOWCASE_ITEMS) {
      const img = screen.getByAltText(item.alt) as HTMLImageElement;
      expect(img).toBeInTheDocument();
      expect(img.getAttribute('src')).toBe(item.src);
    }

    expect(getCardSlots()).toEqual({
      soup: 'left',
      feast: 'center',
      salad: 'right',
    });

    expect(container.querySelector('[aria-live]')).toBeNull();

    fireEvent.click(screen.getByTestId('hero-open-kitchen-btn'));
    expect(onOpenKitchen).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('hero-explore-recipes-btn'));
    expect(onExploreRecipes).toHaveBeenCalledTimes(1);

    // Giữ nút Tạm dừng (WCAG 2.2.2) và các chip thử nhanh; không lặp dòng ghi công dưới Hero
    expect(screen.getByText(/Thử nhanh:/i)).toBeInTheDocument();
    const toggleBtn = screen.getByTestId('hero-rotation-toggle-btn');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('hero-image-showcase')).toHaveAttribute('data-paused', 'true');
    fireEvent.click(screen.getByTestId('hero-preset-tofu-tomato'));
    expect(onApplyPreset).toHaveBeenCalledWith(['dau-hu', 'ca-chua', 'hanh-la']);
    expect(screen.queryByTestId('hero-active-credit')).not.toBeInTheDocument();
  });

  it('luân chuyển đúng thứ tự phải sang trái qua 2 vòng lặp đầy đủ và đánh dấu ảnh quay về bên phải', () => {
    mockMatchMedia(false);
    render(<NewtasteHero onOpenKitchen={vi.fn()} />);

    // Trạng thái ban đầu: soup (trái) - feast (giữa) - salad (phải)
    expect(getCardSlots()).toEqual({
      soup: 'left',
      feast: 'center',
      salad: 'right',
    });

    const expectedSequence = [
      // Bước 1: salad (phải -> giữa), feast (giữa -> trái), soup (trái -> phải)
      {
        slots: { soup: 'right', feast: 'left', salad: 'center' },
        wrappingTestId: 'hero-showcase-card-tomato-egg-soup',
      },
      // Bước 2: soup (phải -> giữa), salad (giữa -> trái), feast (trái -> phải)
      {
        slots: { soup: 'center', feast: 'right', salad: 'left' },
        wrappingTestId: 'hero-showcase-card-vietnamese-feast',
      },
      // Bước 3 (hết vòng 1): feast (phải -> giữa), soup (giữa -> trái), salad (trái -> phải)
      {
        slots: { soup: 'left', feast: 'center', salad: 'right' },
        wrappingTestId: 'hero-showcase-card-fresh-salad',
      },
      // Vòng 2 - Bước 4
      {
        slots: { soup: 'right', feast: 'left', salad: 'center' },
        wrappingTestId: 'hero-showcase-card-tomato-egg-soup',
      },
      // Vòng 2 - Bước 5
      {
        slots: { soup: 'center', feast: 'right', salad: 'left' },
        wrappingTestId: 'hero-showcase-card-vietnamese-feast',
      },
      // Vòng 2 - Bước 6 (hết vòng 2)
      {
        slots: { soup: 'left', feast: 'center', salad: 'right' },
        wrappingTestId: 'hero-showcase-card-fresh-salad',
      },
    ];

    for (const step of expectedSequence) {
      // Đứng yên 2s: trước 2000ms chưa chuyển
      act(() => {
        vi.advanceTimersByTime(HERO_HOLD_MS - 50);
      });

      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Đang trong 0.8s chuyển ảnh: slot mới đã áp dụng và thẻ quay về bên phải bật data-wrapping="true"
      expect(getCardSlots()).toEqual(step.slots);
      expect(
        screen.getByTestId(step.wrappingTestId).getAttribute('data-wrapping')
      ).toBe('true');

      // Không chồng chéo cập nhật khi đang chuyển
      act(() => {
        vi.advanceTimersByTime(HERO_TRANSITION_MS - 10);
      });
      expect(getCardSlots()).toEqual(step.slots);
      expect(
        screen.getByTestId(step.wrappingTestId).getAttribute('data-wrapping')
      ).toBe('true');

      // Kết thúc 0.8s chuyển ảnh: ổn định hoàn toàn
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(
        screen.getByTestId(step.wrappingTestId).getAttribute('data-wrapping')
      ).toBe('false');
    }
  });

  it('tạm dừng khi hover trong cụm ảnh và tự chạy lại khi chuột rời đi', () => {
    mockMatchMedia(false);
    render(<NewtasteHero onOpenKitchen={vi.fn()} />);

    const showcase = screen.getByTestId('hero-image-showcase');

    // 1. Tạm dừng khi rê chuột vào cụm ảnh
    fireEvent.mouseEnter(showcase);
    expect(showcase).toHaveAttribute('data-paused', 'true');
    act(() => {
      vi.advanceTimersByTime(HERO_HOLD_MS + HERO_TRANSITION_MS + 1000);
    });
    expect(getCardSlots()).toEqual({
      soup: 'left',
      feast: 'center',
      salad: 'right',
    });

    // 2. Chuột rời cụm ảnh -> tự chạy lại
    fireEvent.mouseLeave(showcase);
    expect(showcase).toHaveAttribute('data-paused', 'false');
    act(() => {
      vi.advanceTimersByTime(HERO_HOLD_MS + HERO_TRANSITION_MS);
    });
    expect(getCardSlots()).toEqual({
      soup: 'right',
      feast: 'left',
      salad: 'center',
    });
  });

  it('tạm dừng khi tab trình duyệt bị ẩn và chạy lại khi tab hiển thị', () => {
    mockMatchMedia(false);
    render(<NewtasteHero onOpenKitchen={vi.fn()} />);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => true,
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    act(() => {
      vi.advanceTimersByTime(HERO_HOLD_MS * 3);
    });
    expect(getCardSlots()).toEqual({
      soup: 'left',
      feast: 'center',
      salad: 'right',
    });

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    act(() => {
      vi.advanceTimersByTime(HERO_HOLD_MS + HERO_TRANSITION_MS);
    });
    expect(getCardSlots()).toEqual({
      soup: 'right',
      feast: 'left',
      salad: 'center',
    });
  });

  it('hiển thị bố cục tĩnh, không chạy timer khi prefers-reduced-motion: reduce và dọn sạch listener khi unmount', () => {
    const media = mockMatchMedia(true);
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout');

    const { unmount } = render(<NewtasteHero onOpenKitchen={vi.fn()} />);

    const showcase = screen.getByTestId('hero-image-showcase');

    expect(showcase).toHaveAttribute('data-reduced-motion', 'true');
    expect(showcase).toHaveAttribute('data-paused', 'true');
    expect(setTimeoutSpy).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(HERO_HOLD_MS * 5);
    });
    expect(getCardSlots()).toEqual({
      soup: 'left',
      feast: 'center',
      salad: 'right',
    });

    expect(media.listenerCount()).toBe(1);
    unmount();
    expect(media.listenerCount()).toBe(0);
  });
});
