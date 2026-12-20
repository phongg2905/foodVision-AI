import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../../shared/ui';
import { HeroImageShowcase } from './HeroImageShowcase';

export interface NewtasteHeroProps {
  onOpenKitchen: () => void;
  onExploreRecipes?: () => void;
}

export const NewtasteHero: React.FC<NewtasteHeroProps> = ({
  onOpenKitchen,
  onExploreRecipes,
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
        </div>

        {/* Cụm 3 ảnh ẩm thực */}
        <HeroImageShowcase />
      </div>
    </section>
  );
};
