import React from 'react';
import { Plus } from 'lucide-react';
import { RecipeImage } from '../../../../shared/components/RecipeImage';
import { KITCHEN_STARTER_COMBOS } from '../../utils/kitchenBasketHelpers';

export interface IslandStartersContentProps {
  onSelectCombo: (slugs: string[], sourceRect: DOMRect | null) => void;
}

export const IslandStartersContent: React.FC<IslandStartersContentProps> = ({
  onSelectCombo,
}) => {
  return (
    <div className="fv-island-view">
      <p className="mb-3.5 text-[13.5px] leading-relaxed text-[#665B50]">
        Chọn một giỏ để thêm nhanh các nguyên liệu. Các mục đã có sẽ được giữ
        nguyên.
      </p>

      <div className="grid grid-cols-1 gap-3">
        {KITCHEN_STARTER_COMBOS.map((combo) => (
          <button
            key={combo.id}
            type="button"
            data-testid={`starter-${combo.id}`}
            onClick={(event) =>
              onSelectCombo(
                combo.slugs,
                event.currentTarget.getBoundingClientRect()
              )
            }
            className="group flex flex-row items-stretch overflow-hidden rounded-[18px] border border-[#E5D7C8] bg-white text-left shadow-card transition-[transform,border-color,background-color] duration-150 hover:-translate-y-0.5 hover:border-[#B54A20] hover:bg-[#FFF9F2]"
          >
            <div className="relative h-[110px] w-[116px] shrink-0 overflow-hidden bg-[#F4EEE2] sm:w-[144px]">
              <RecipeImage
                slug={combo.coverSlug}
                name={combo.title}
                showCredit
                showPlaceholderLabel={false}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 p-3.5">
              <div>
                <h3 className="font-serif text-[17px] font-bold leading-snug text-[#24211D] group-hover:text-[#B54A20]">
                  {combo.title}
                </h3>
                <p className="mt-1 text-[13px] text-[#665B50]">
                  {combo.subtitle}
                </p>
              </div>

              <span className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#B54A20]">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Thêm vào giỏ</span>
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
