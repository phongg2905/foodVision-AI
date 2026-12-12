import React, { useState } from 'react';
import { LogIn, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from './AuthContext';

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { signInAsDemo, signInWithSupabaseEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await signInWithSupabaseEmail(email.trim(), password);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Đăng nhập không thành công.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemo = (persona: 'userA' | 'userB' | 'admin') => {
    signInAsDemo(persona);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập tài khoản FoodVision AI"
      data-testid="auth-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181512]/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-[22px] bg-[#FFF8F0] p-6 text-[#181512] shadow-[0_24px_56px_rgba(24,21,18,0.28)]">
        <button
          type="button"
          aria-label="Đóng hộp thoại đăng nhập"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#595047] transition hover:bg-[#EFE2D2] hover:text-[#181512]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <h2 className="font-serif text-2xl font-bold text-[#181512]">
          Đăng nhập FoodVision
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#595047]">
          Lưu hồ sơ dị ứng, thiết bị bếp, món yêu thích và kích hoạt gợi ý cá
          nhân hóa bằng Hồi quy Logistic 18 chiều.
        </p>

        <div className="mt-5 space-y-2">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#6B5E52]">
            Tài khoản trải nghiệm nhanh (Dev / Hội đồng)
          </p>
          <button
            type="button"
            data-testid="demo-login-userA"
            onClick={() => handleDemo('userA')}
            className="flex w-full items-center justify-between rounded-[14px] border border-[#D9C7B2] bg-[#FFFDF9] px-4 py-2.5 text-left text-[13px] font-medium text-[#181512] transition hover:border-[#B4490E]"
          >
            <span className="inline-flex items-center gap-2">
              <User className="h-4 w-4 text-[#B4490E]" aria-hidden="true" />
              <span>Minh Anh (Thành viên)</span>
            </span>
            <span className="text-[11.5px] font-semibold text-[#B4490E]">
              Vào ngay
            </span>
          </button>

          <button
            type="button"
            data-testid="demo-login-userB"
            onClick={() => handleDemo('userB')}
            className="flex w-full items-center justify-between rounded-[14px] border border-[#D9C7B2] bg-[#FFFDF9] px-4 py-2.5 text-left text-[13px] font-medium text-[#181512] transition hover:border-[#B4490E]"
          >
            <span className="inline-flex items-center gap-2">
              <User className="h-4 w-4 text-[#8C6D46]" aria-hidden="true" />
              <span>Hoàng Nam (Người dùng độc lập B)</span>
            </span>
            <span className="text-[11.5px] font-semibold text-[#B4490E]">
              Vào ngay
            </span>
          </button>

          <button
            type="button"
            data-testid="demo-login-admin"
            onClick={() => handleDemo('admin')}
            className="flex w-full items-center justify-between rounded-[14px] border border-[#D9C7B2] bg-[#EFE2D2]/60 px-4 py-2.5 text-left text-[13px] font-medium text-[#181512] transition hover:border-[#B4490E]"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[#B4490E]"
                aria-hidden="true"
              />
              <span>Biên tập viên (Admin CMS)</span>
            </span>
            <span className="text-[11.5px] font-semibold text-[#B4490E]">
              Quản trị
            </span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-3 border-t border-[#E4D5C3] pt-4"
        >
          <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#6B5E52]">
            Hoặc đăng nhập bằng Supabase Email
          </p>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email tài khoản"
            className="w-full rounded-[12px] border border-[#D9C7B2] bg-white px-3.5 py-2 text-[13.5px] text-[#181512] focus:border-[#B4490E] focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu"
            className="w-full rounded-[12px] border border-[#D9C7B2] bg-white px-3.5 py-2 text-[13.5px] text-[#181512] focus:border-[#B4490E] focus:outline-none"
          />
          {errorMsg && (
            <p role="alert" className="text-[12.5px] font-medium text-[#9F2D19]">
              {errorMsg}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B4490E] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#963B0A] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Đang xác thực...' : 'Đăng nhập'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
