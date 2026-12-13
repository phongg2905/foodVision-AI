import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { HeroImageShowcase } from '../features/recipes/components/HeroImageShowcase';
import { RecipeImage } from '../shared/components/RecipeImage';
import { resolveRecipeCoverUrl } from '../shared/utils/recipeCover';

it('uses a credited photograph only for its matching dish and retains failure fallback', () => {
  expect(resolveRecipeCoverUrl('dau-hu-sot-ca-chua', null)).toBe('/recipes/dau-hu-sot-ca-chua.jpg');
  expect(resolveRecipeCoverUrl('bo-xao-ot-chuong-hanh-tay', null)).toBe('/recipes/bo-xao-ot-chuong-hanh-tay.jpg');
  expect(resolveRecipeCoverUrl('dau-hu-nhoi-thit-sot-ca-chua', null)).toBe('/recipes/dau-hu-nhoi-thit-sot-ca-chua.jpg');
  render(<RecipeImage slug="canh-ca-chua-trung" name="Canh cà chua trứng" />);
  expect(screen.getByText(/NNU-10-HanRongrong.*CC BY 3.0/)).toBeInTheDocument();
  fireEvent.error(screen.getByRole('img', { name: 'Canh cà chua trứng' }));
  expect(screen.getByRole('img', { name: /chưa cập nhật ảnh món/ })).toBeInTheDocument();
});

it('reserves bottom-right corner space when creditPlacement is bottom-left and supports external hero attribution', () => {
  const { rerender } = render(
    <RecipeImage
      slug="dau-hu-sot-ca-chua"
      name="Đậu hũ sốt cà chua"
      creditPlacement="bottom-left"
    />
  );
  const pill = screen.getByTestId('recipe-image-credit');
  expect(pill).toHaveTextContent(/Mickey Đại Phát.*CC BY-SA 4\.0/);
  expect(pill.className).toContain('right-[4rem]');

  rerender(
    <RecipeImage
      slug="dau-hu-sot-ca-chua"
      name="Đậu hũ sốt cà chua"
      showCredit={false}
    />
  );
  expect(screen.queryByTestId('recipe-image-credit')).not.toBeInTheDocument();

  render(<HeroImageShowcase />);
  expect(screen.queryByTestId('recipe-image-credit')).not.toBeInTheDocument();
  expect(screen.queryByTestId('hero-active-credit')).not.toBeInTheDocument();
});
