import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { Ingredient } from '../../../shared/api/types';
import { matchesIngredientQuery } from '../../../shared/utils/vietnamese';

interface ScanExtrasProps {
  ingredients: Ingredient[];
  selected: Ingredient[];
  extras: Ingredient[];
  onChange: (items: Ingredient[]) => void;
}

export function ScanExtras({ ingredients, selected, extras, onChange }: ScanExtrasProps) {
  const [query, setQuery] = useState('');
  const ids = new Set(selected.map(item => item.id));
  const matches = query.trim() ? ingredients.filter(item =>
    !ids.has(item.id) && matchesIngredientQuery(item, query.trim())
  ).slice(0, 6) : [];

  return (
    <div className="mt-3 text-sm">
      {extras.map(item => (
        <button key={item.id} type="button" aria-label={`Bỏ ${item.name_vi} đã thêm`}
          className="flex min-h-11 w-full items-center justify-between border-b border-border font-medium text-ink"
          onClick={() => onChange(extras.filter(extra => extra.id !== item.id))}>
          {item.name_vi} <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ))}
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold text-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />Thêm nguyên liệu bị bỏ sót
        </summary>
        <input type="search" aria-label="Tìm nguyên liệu bổ sung" placeholder="Tìm nguyên liệu…"
          value={query} onChange={event => setQuery(event.target.value)}
          className="min-h-11 w-full rounded-control border border-border-strong px-3 text-base text-ink placeholder:text-muted" />
        {query.trim() && !matches.length && <p role="status" className="mt-2 text-muted">Không có nguyên liệu mới phù hợp.</p>}
        {matches.map(item => (
          <button key={item.id} type="button" className="flex min-h-11 w-full items-center gap-2 rounded-chip px-2 text-left text-ink hover:bg-warm"
            onClick={() => { onChange([...extras, item]); setQuery(''); }}>
            <Plus className="h-4 w-4" aria-hidden="true" />{item.name_vi}
          </button>
        ))}
      </details>
    </div>
  );
}
