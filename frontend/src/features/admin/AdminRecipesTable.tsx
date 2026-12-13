import React from 'react';
import { Pencil } from 'lucide-react';
import { AdminRecipeView, RecipeStatus } from '../../shared/api/types';

const STATUS_LABELS: Record<RecipeStatus, string> = {
  draft: 'Bản nháp',
  published: 'Đã xuất bản',
  archived: 'Lưu trữ',
};

function formatShortDate(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return iso;
  }
}

export interface AdminRecipesTableProps {
  recipes: AdminRecipeView[];
  isWritePending: boolean;
  onEdit: (recipeId: string) => void;
  onStatusTransition: (rec: AdminRecipeView, nextStatus: RecipeStatus) => void;
}

export const AdminRecipesTable: React.FC<AdminRecipesTableProps> = ({
  recipes,
  isWritePending,
  onEdit,
  onStatusTransition,
}) => (
  <div
    role="region"
    aria-label="Bảng dữ liệu — cuộn ngang để xem đầy đủ"
    tabIndex={0}
    className="fv-table-scroll overflow-x-auto"
  >
    <table className="w-full border-collapse text-left text-[13.5px]">
      <thead>
        <tr className="border-b border-cms-divider text-[12px] font-semibold text-cms-muted">
          <th className="px-4 py-3">Tên công thức &amp; Slug</th>
          <th className="px-4 py-3">Trạng thái</th>
          <th className="px-4 py-3">Cập nhật lúc</th>
          <th className="px-4 py-3 text-right">Thao tác</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-cms-divider">
        {recipes.map((rec) => (
          <tr
            key={rec.id}
            data-testid={`admin-recipe-row-${rec.slug}`}
            className="transition hover:bg-cms-subtle/70"
          >
            <td className="px-4 py-3">
              <strong className="block font-semibold text-cms-ink">
                {rec.name_vi}
              </strong>
              <span className="text-[12px] text-cms-muted">{rec.slug}</span>
            </td>

            <td className="px-4 py-3 whitespace-nowrap">
              <span
                data-testid={`admin-recipe-status-${rec.slug}`}
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  rec.status === 'published'
                    ? 'bg-cms-ink text-cms-surface'
                    : rec.status === 'draft'
                      ? 'bg-cms-accent-soft text-cms-danger'
                      : 'bg-cms-chip text-cms-muted'
                }`}
              >
                {STATUS_LABELS[rec.status]}
              </span>
            </td>

            <td className="px-4 py-3 whitespace-nowrap text-[12.5px] text-cms-muted tabular-nums">
              {formatShortDate(rec.updated_at)}
            </td>

            <td className="px-4 py-3 text-right whitespace-nowrap">
              <div className="inline-flex items-center justify-end gap-2">
                <button
                  type="button"
                  data-testid={`admin-edit-recipe-${rec.slug}`}
                  onClick={() => onEdit(rec.id)}
                  disabled={isWritePending}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-chip border border-cms-input-border bg-cms-input px-3 py-1 text-[12px] font-semibold text-cms-ink hover:border-cms-ink sm:min-h-[34px]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sửa</span>
                </button>

                {rec.status !== 'published' && (
                  <button
                    type="button"
                    data-testid={`admin-publish-recipe-${rec.slug}`}
                    onClick={() => onStatusTransition(rec, 'published')}
                    disabled={isWritePending}
                    className="min-h-[44px] rounded-chip bg-cms-primary px-3 py-1 text-[12px] font-semibold text-white hover:bg-cms-primary-hover sm:min-h-[34px]"
                  >
                    Xuất bản
                  </button>
                )}

                {rec.status === 'published' && (
                  <button
                    type="button"
                    data-testid={`admin-archive-recipe-${rec.slug}`}
                    onClick={() => onStatusTransition(rec, 'archived')}
                    disabled={isWritePending}
                    className="min-h-[44px] rounded-chip bg-cms-chip px-3 py-1 text-[12px] font-semibold text-cms-body-strong hover:bg-cms-chip-hover sm:min-h-[34px]"
                  >
                    Lưu trữ
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
