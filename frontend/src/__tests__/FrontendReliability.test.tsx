import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesiredTimeSelector } from '../shared/components/DesiredTimeSelector';
import { IngredientSearchBox } from '../features/search/components/IngredientSearchBox';
import { apiGetWithFallback } from '../shared/api/client';
import { MOCK_MAIN_INGREDIENTS } from '../shared/api/mockData';

function TimeHarness() {
  const [minutes, setMinutes] = useState<number | null>(30);
  return <DesiredTimeSelector desiredMinutes={minutes} onDesiredMinutesChange={setMinutes} />;
}

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('Frontend reliability', () => {
  it('keeps the applied time explicit when a custom value is invalid', () => {
    render(<TimeHarness />);
    const input = screen.getByRole('spinbutton');
    fireEvent.change(input, { target: { value: '900' } });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Đang áp dụng: 30 phút');
    expect(screen.getByRole('button', { name: '30 phút' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: '15 phút' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(input).toHaveValue(null);
  });

  it('does not silently replace a network failure with mock data when mode is unset', async () => {
    vi.stubEnv('VITE_API_MOCK_MODE', '');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const fallback = vi.fn(() => ({ items: [] }));
    await expect(apiGetWithFallback('/ingredients', {}, fallback)).rejects.toThrow('offline');
    expect(fallback).not.toHaveBeenCalled();
  });

  it('distinguishes a failed ingredient search from no matches and supports retry', async () => {
    vi.stubEnv('VITE_API_MOCK_MODE', 'false');
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ items: [MOCK_MAIN_INGREDIENTS[0]], total: 1, limit: 20, offset: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<IngredientSearchBox selectedIngredients={[]} onAddIngredient={vi.fn()} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'dau' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa kết nối được');
    expect(screen.queryByTestId('ingredient-search-empty')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.getByRole('option')).toHaveTextContent(MOCK_MAIN_INGREDIENTS[0].name_vi));
  });
});
