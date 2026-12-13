import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../../shared/ui';
import { HeroImageShowcase } from './HeroImageShowcase';

export interface QuickStarterPreset {
  id: string;
  label: string;
  shortLabel: string;
  slugs: string[];
}

export const HERO_STARTER_PRESETS: QuickStarterPreset[] = [
  {
    id: 'tofu-tomato',
    label: 'Đậu hũ · Cà chua · Hành lá',
    shortLabel: 'Đậu hũ · Cà chua',
    slugs: ['dau-hu', 'ca-chua', 'hanh-la'],
  },
  {
    id: 'egg-soup',
    label: 'Trứng gà · Cà chua · Hành lá',
    shortLabel: 'Canh trứng',
    slugs: ['trung-ga', 'ca-chua', 'hanh-la'],
  },
  {
    id: 'beef-onion',
    label: 'Thịt bò · Hành tây · Tỏi',
    shortLabel: 'Bò xào hành',
    slugs: ['thit-bo', 'hanh-tay', 'toi'],
  },
];

export interface NewtasteHeroProps {
  onOpenKitchen: () => void;
  onExploreRecipes?: () => void;
  onApplyPreset?: (slugs: string[]) => void;
}

export const NewtasteHero: React.FC<NewtasteHeroProps> = ({
  onOpenKitchen,
  onExploreRecipes,
  onApplyPreset,
}) => {
  const handleExploreClick = () => {
    if (onExploreRecipes) {
      onExploreRecipes();
      return;
    }
    const el = document.getElementById('popular-recipes');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-label="Giới thiệu FoodVision AI"
      className="relative flex items-center py-3 sm:py-6 lg:min-h-[calc(100dvh-var(--fv-header-height,70px)-1rem)] lg:py-8"
    >
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Khối tiêu đề, định vị ngắn & CTA chính */}
        <div className="lg:col-span-5">
          <h1 className="font-serif text-[32px] font-bold leading-[1.14] tracking-[-0.02em] text-ink sm:max-w-[17ch] sm:text-[42px] lg:max-w-[15ch] lg:text-[48px]">
            Biến nguyên liệu sẵn có thành bữa ngon tròn vị
          </h1>

          <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-muted sm:mt-3.5 sm:text-[15.5px]">
            Nhập nguyên liệu sẵn có hoặc chụp ảnh rổ đồ ăn để nhận thực đơn nấu
            ngay trong vài giây.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">
            <Button
              variant="primary"
              size="lg"
              data-testid="hero-open-kitchen-btn"
              rightIcon={<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
              onClick={onOpenKitchen}
              className="min-h-[48px] px-6 text-[14.5px] sm:min-h-[50px] sm:px-7 sm:text-[15px]"
            >
              Tìm món từ nguyên liệu
            </Button>

            <Button
              variant="outline"
              size="lg"
              data-testid="hero-explore-recipes-btn"
              onClick={handleExploreClick}
              className="min-h-[48px] px-5 text-[14.5px] sm:min-h-[50px] sm:px-6 sm:text-[15px]"
            >
              Xem kho công thức
            </Button>
          </div>

          {onApplyPreset && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 text-[12px] font-semibold text-muted">
                Thử nhanh:
              </span>
              {HERO_STARTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`hero-preset-${preset.id}`}
                  onClick={() => onApplyPreset(preset.slugs)}
                  className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-chip border border-border-strong/70 bg-surface px-2.5 text-[12px] font-medium text-ink transition hover:border-primary hover:bg-primary-soft hover:text-primary-hover sm:min-h-[32px]"
                >
                  {preset.shortLabel}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cụm 3 ảnh ẩm thực */}
        <HeroImageShowcase />
      </div>
    </section>
  );
};
