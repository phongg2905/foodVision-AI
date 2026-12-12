import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Cpu,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  listAdminAIModels,
  listAdminAuditLogs,
  listAdminNutritionTags,
  listAdminRecipes,
  patchAdminNutritionTag,
  setAdminAIModelStatus,
  setAdminRecipeStatus,
} from '../../shared/api/adminApi';
import {
  AdminAIModel,
  AdminAuditLog,
  AdminRecipeView,
  NutritionTag,
} from '../../shared/api/types';
import { useAuth } from '../auth/AuthContext';

type AdminSubTab = 'recipes' | 'models' | 'tags' | 'audit';

export const AdminCmsView: React.FC = () => {
  const { user } = useAuth();
  const [subTab, setSubTab] = useState<AdminSubTab>('recipes');
  const [recipes, setRecipes] = useState<AdminRecipeView[]>([]);
  const [models, setModels] = useState<AdminAIModel[]>([]);
  const [tags, setTags] = useState<NutritionTag[]>([]);
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAll = async () => {
    setErrorMessage(null);
    try {
      const [rRes, mRes, tRes, lRes] = await Promise.all([
        listAdminRecipes(50, 0),
        listAdminAIModels(20, 0),
        listAdminNutritionTags(50, 0),
        listAdminAuditLogs(30, 0),
      ]);
      setRecipes(rRes.items);
      setModels(mRes.items);
      setTags(tRes.items);
      setLogs(lRes.items);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể tải dữ liệu Admin CMS.'
      );
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAll();
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <section
        data-testid="admin-cms-forbidden"
        className="mx-auto max-w-xl rounded-[22px] bg-[#FFF8F0] p-8 text-center shadow-[0_12px_30px_rgba(24,21,18,0.06)]"
      >
        <ShieldCheck
          className="mx-auto h-8 w-8 text-[#9F2D19]"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-serif text-2xl font-bold text-[#181512]">
          Khu vực Quản trị CMS
        </h1>
        <p className="mt-2 text-[13.5px] text-[#595047]">
          Yêu cầu tài khoản có vai trò Quản trị viên (Admin) để quản lý công
          thức, mô hình AI, nhãn dinh dưỡng và nhật ký kiểm toán.
        </p>
      </section>
    );
  }

  const handleToggleRecipeStatus = async (rec: AdminRecipeView) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const nextStatus = rec.status === 'published' ? 'archived' : 'published';
    try {
      const updated = await setAdminRecipeStatus(rec.id, nextStatus);
      setRecipes((prev) =>
        prev.map((item) => (item.id === rec.id ? updated : item))
      );
      setStatusMessage(
        `Đã chuyển "${rec.name_vi}" sang trạng thái ${updated.status}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái công thức (vi phạm quy tắc BR-01).'
      );
    }
  };

  const handleToggleModel = async (mdl: AdminAIModel) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const nextStatus = mdl.status === 'active' ? 'archived' : 'active';
    try {
      await setAdminAIModelStatus(mdl.id, nextStatus);
      await loadAll();
      setStatusMessage(
        `Đã cập nhật trạng thái mô hình ${mdl.version} -> ${nextStatus}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể kích hoạt/chuyển trạng thái mô hình AI.'
      );
    }
  };

  const handleToggleTag = async (tag: NutritionTag) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const nextActive = !(tag.is_active ?? true);
    try {
      const updated = await patchAdminNutritionTag(tag.id, nextActive);
      setTags((prev) => prev.map((t) => (t.id === tag.id ? updated : t)));
      setStatusMessage(
        `Đã ${nextActive ? 'kích hoạt' : 'ẩn'} nhãn dinh dưỡng "${tag.name_vi}".`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể cập nhật nhãn.'
      );
    }
  };

  return (
    <section data-testid="admin-cms-view" className="space-y-6 py-2">
      <div className="border-b border-[#CDB9A2] pb-4">
        <h1 className="font-serif text-3xl font-bold text-[#181512]">
          Quản trị Hệ thống CMS (FR-13 .. FR-17)
        </h1>
        <p className="mt-1 text-[13.5px] text-[#595047]">
          Kiểm duyệt công thức (BR-01), quản lý phiên bản mô hình AI, nhãn dinh
          dưỡng tầng 1 và nhật ký kiểm toán.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'recipes', label: `Công thức (${recipes.length})`, Icon: BookOpen },
            { id: 'models', label: `Mô hình AI (${models.length})`, Icon: Cpu },
            { id: 'tags', label: `Nhãn dinh dưỡng (${tags.length})`, Icon: Tag },
            { id: 'audit', label: `Audit Logs (${logs.length})`, Icon: Activity },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            data-testid={`admin-tab-${id}`}
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
              subTab === id
                ? 'bg-[#181512] text-white'
                : 'bg-[#FFF8F0] text-[#4A4037] hover:bg-[#EFE2D2]'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {statusMessage && (
        <p className="rounded-[12px] bg-[#E5EFE3] px-4 py-2.5 text-[13px] font-medium text-[#1F5623]">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="rounded-[12px] bg-[#FDF1EE] px-4 py-2.5 text-[13px] font-medium text-[#9F2D19]"
        >
          {errorMessage}
        </p>
      )}

      <div className="rounded-[22px] bg-[#FFF8F0] p-6 shadow-[0_10px_28px_rgba(24,21,18,0.06)]">
        {subTab === 'recipes' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#E4D5C3] text-[11.5px] uppercase text-[#6B5E52]">
                <tr>
                  <th className="py-2 pr-3">Tên món</th>
                  <th className="py-2 pr-3">Slug</th>
                  <th className="py-2 pr-3">Trạng thái</th>
                  <th className="py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4D6]">
                {recipes.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#181512]">
                      {rec.name_vi}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[12px] text-[#595047]">
                      {rec.slug}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                          rec.status === 'published'
                            ? 'bg-[#E5EFE3] text-[#1F5623]'
                            : 'bg-[#EFE2D2] text-[#4A4037]'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleRecipeStatus(rec)}
                        className="rounded-full border border-[#D9C7B2] px-3 py-1 text-[12px] font-semibold text-[#B4490E] hover:bg-[#EFE2D2]"
                      >
                        {rec.status === 'published' ? 'Lưu trữ' : 'Xuất bản'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'models' && (
          <div className="space-y-3">
            {models.map((mdl) => (
              <div
                key={mdl.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E4D5C3] bg-white p-4"
              >
                <div>
                  <p className="font-semibold text-[#181512]">
                    {mdl.version} ({mdl.family})
                  </p>
                  <p className="text-[12px] text-[#595047]">
                    Dataset: {mdl.dataset_version} · conf &gt;={' '}
                    {mdl.confidence_threshold} · Trạng thái:{' '}
                    <strong>{mdl.status}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleModel(mdl)}
                  className="rounded-full bg-[#B4490E] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#963B0A]"
                >
                  {mdl.status === 'active' ? 'Lưu trữ' : 'Kích hoạt'}
                </button>
              </div>
            ))}
          </div>
        )}

        {subTab === 'tags' && (
          <div className="space-y-2.5">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E4D5C3] bg-white p-3.5"
              >
                <div>
                  <p className="text-[13.5px] font-semibold text-[#181512]">
                    {tag.name_vi}{' '}
                    <span className="font-mono text-[11.5px] text-[#6B5E52]">
                      ({tag.code})
                    </span>
                  </p>
                  {tag.description && (
                    <p className="text-[12px] text-[#595047]">
                      {tag.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleTag(tag)}
                  className={`rounded-full px-3.5 py-1 text-[12px] font-semibold ${
                    tag.is_active !== false
                      ? 'bg-[#E5EFE3] text-[#1F5623]'
                      : 'bg-[#EFE2D2] text-[#595047]'
                  }`}
                >
                  {tag.is_active !== false ? 'Đang bật' : 'Đang ẩn'}
                </button>
              </div>
            ))}
          </div>
        )}

        {subTab === 'audit' && (
          <div className="overflow-x-auto">
            {logs.length === 0 ? (
              <p className="text-[13px] text-[#595047]">
                Chưa có bản ghi kiểm toán nào trong phiên hiện tại.
              </p>
            ) : (
              <table className="w-full text-left text-[12.5px]">
                <thead className="border-b border-[#E4D5C3] text-[11px] uppercase text-[#6B5E52]">
                  <tr>
                    <th className="py-2 pr-3">Hành động</th>
                    <th className="py-2 pr-3">Thực thể</th>
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE4D6]">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-3 font-semibold text-[#181512]">
                        {log.action}
                      </td>
                      <td className="py-2 pr-3 text-[#595047]">
                        {log.entity_type}
                      </td>
                      <td className="py-2 pr-3 font-mono text-[11.5px]">
                        {log.entity_id.slice(0, 8)}
                      </td>
                      <td className="py-2 text-[#595047]">{log.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
