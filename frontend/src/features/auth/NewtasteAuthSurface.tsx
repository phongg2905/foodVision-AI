import { useRequestScope } from '../../shared/utils/useRequestScope';
import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button, TextInput } from '../../shared/ui';
import { DEV_PROFILE_PRESETS, useAuth } from './AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface NewtasteAuthSurfaceProps {
  initialMode?: 'signin' | 'signup' | 'forgot';
  contextMessage?: string;
  headingRef?: React.RefObject<HTMLHeadingElement>;
}

export const NewtasteAuthSurface: React.FC<NewtasteAuthSurfaceProps> = ({
  initialMode = 'signin',
  contextMessage,
  headingRef,
}) => {
  const {
    authNotice,
    signInWithPassword,
    signUpWithPassword,
    requestPasswordReset,
    isDevTokenAvailable,
    signInWithDevPreset,
  } = useAuth();

  const { start } = useRequestScope(initialMode);
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [feedback, setFeedback] = useState<{
    tone: 'error' | 'success';
    text: string;
  } | null>(null);

  const internalHeadingRef = useRef<HTMLHeadingElement>(null);
  const resolvedHeadingRef = headingRef ?? internalHeadingRef;

  useEffect(() => {
    setMode(initialMode);
    setIsSubmitting(false);
    setFieldErrors({});
    setFeedback(null);
  }, [initialMode]);

  const switchMode = (nextMode: 'signin' | 'signup' | 'forgot') => {
    if (isSubmitting) return;
    setMode(nextMode);
    setFieldErrors({});
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const nextFieldErrors: {
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextFieldErrors.email = 'Vui lòng nhập địa chỉ email.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextFieldErrors.email =
        'Địa chỉ email chưa đúng định dạng (ví dụ: ban@example.com).';
    }

    if (mode !== 'forgot') {
      if (!password) {
        nextFieldErrors.password = 'Vui lòng nhập mật khẩu.';
      } else if (mode === 'signup' && password.length < 6) {
        nextFieldErrors.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
      }
    }

    if (mode === 'signup') {
      if (!confirmPassword) {
        nextFieldErrors.confirmPassword =
          'Vui lòng nhập lại mật khẩu để xác nhận.';
      } else if (password !== confirmPassword) {
        nextFieldErrors.confirmPassword =
          'Mật khẩu xác nhận chưa trùng khớp. Vui lòng kiểm tra lại.';
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors({});

    const request = start('submit', false);
    if (!request) return;
    setIsSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithPassword(email, password);
        if (!request.isCurrent()) return;
        if (!res.ok && res.message) {
          setFeedback({ tone: 'error', text: res.message });
        }
      } else if (mode === 'signup') {
        const res = await signUpWithPassword(email, password, displayName);
        if (!request.isCurrent()) return;
        if (res.message) {
          setFeedback({
            tone: res.ok ? 'success' : 'error',
            text: res.message,
          });
        }
      } else {
        const res = await requestPasswordReset(email);
        if (!request.isCurrent()) return;
        if (res.message) {
          setFeedback({
            tone: res.ok ? 'success' : 'error',
            text: res.message,
          });
        }
      }
    } catch {
      if (request.isCurrent()) setFeedback({ tone: 'error', text: 'Chưa kết nối được dịch vụ tài khoản. Thông tin đã nhập vẫn được giữ; vui lòng thử lại.' });
    } finally {
      if (request.isCurrent()) setIsSubmitting(false);
      request.finish();
    }
  };

  const titleText =
    mode === 'signin'
      ? 'Đăng nhập'
      : mode === 'signup'
        ? 'Đăng ký tài khoản'
        : 'Đặt lại mật khẩu';

  return (
    <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-9">
      <div className="flex flex-col justify-between py-1 lg:col-span-6">
        <div className="pr-10 sm:pr-0">
          <span className="font-serif text-[23px] font-bold tracking-tight text-primary">
            FoodVision
          </span>

          <h2
            id="auth-modal-heading"
            ref={resolvedHeadingRef}
            tabIndex={-1}
            className="mt-2.5 font-serif text-[30px] font-bold leading-tight text-ink focus:outline-none sm:text-[34px]"
          >
            {titleText}
          </h2>

          <p className="mt-1.5 max-w-[44ch] text-[14px] leading-relaxed text-muted">
            {mode === 'forgot'
              ? 'Nhập email đã đăng ký để nhận liên kết khôi phục mật khẩu.'
              : (contextMessage ??
                'Đồng bộ công thức yêu thích, bộ lọc vị giác và lịch sử quét nguyên liệu của riêng bạn.')}
          </p>

          {authNotice && <p role="alert" className="mt-4 rounded-control bg-warning-soft p-3 text-sm text-warning">{authNotice}</p>}
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
            {mode === 'signup' && (
              <TextInput
                type="text"
                name="displayName"
                label="Tên hiển thị"
                data-testid="auth-display-name-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Minh Anh"
                maxLength={80}
              />
            )}

            <TextInput
              type="email"
              name="email"
              label="Email"
              autoComplete="email"
              required
              error={fieldErrors.email}
              errorId="auth-email-error"
              describedBy={
                !fieldErrors.email && feedback?.tone === 'error'
                  ? 'auth-feedback-banner'
                  : undefined
              }
              data-testid="auth-email-input"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="ban@example.com"
            />

            {mode !== 'forgot' && (
              <div>
                <div className="relative">
                  <TextInput
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    label={mode === 'signup' ? 'Tạo mật khẩu' : 'Mật khẩu'}
                    autoComplete={
                      mode === 'signin' ? 'current-password' : 'new-password'
                    }
                    required
                    minLength={6}
                    error={fieldErrors.password}
                    errorId="auth-password-error"
                    describedBy={
                      !fieldErrors.password && feedback?.tone === 'error'
                        ? 'auth-feedback-banner'
                        : undefined
                    }
                    data-testid="auth-password-input"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }
                    }}
                    placeholder="Tối thiểu 6 ký tự"
                    className="pr-12"
                  />
                  <button
                    type="button"
                    data-testid="auth-toggle-password-visibility"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1 top-[29px] inline-flex h-11 w-11 items-center justify-center rounded-chip text-muted transition hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {mode === 'signin' && (
                  <div className="mt-1 text-right">
                    <button
                      type="button"
                      data-testid="auth-tab-forgot"
                      onClick={() => switchMode('forgot')}
                      className="inline-flex min-h-[44px] items-center px-1 text-[13px] font-semibold text-primary hover:underline sm:min-h-[32px]"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === 'signup' && (
              <div className="relative">
                <TextInput
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  label="Xác nhận mật khẩu"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  error={fieldErrors.confirmPassword}
                  errorId="auth-confirm-password-error"
                  describedBy={
                    !fieldErrors.confirmPassword && feedback?.tone === 'error'
                      ? 'auth-feedback-banner'
                      : undefined
                  }
                  data-testid="auth-confirm-password-input"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  placeholder="Nhập lại mật khẩu"
                  className="pr-12"
                />
                <button
                  type="button"
                  data-testid="auth-toggle-confirm-visibility"
                  aria-pressed={showConfirmPassword}
                  aria-label={
                    showConfirmPassword
                      ? 'Ẩn mật khẩu xác nhận'
                      : 'Hiện mật khẩu xác nhận'
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-1 top-[29px] inline-flex h-11 w-11 items-center justify-center rounded-chip text-muted transition hover:text-ink"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}

            {feedback && (
              <p
                id="auth-feedback-banner"
                role={feedback.tone === 'error' ? 'alert' : 'status'}
                data-testid="auth-feedback-banner"
                className={`rounded-control-sm border px-4 py-2.5 text-[13.5px] leading-relaxed ${
                  feedback.tone === 'success'
                    ? 'border-olive-border bg-olive-soft text-olive-text'
                    : 'border-danger-border bg-danger-soft text-danger'
                }`}
              >
                {feedback.text}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              data-testid="auth-submit-btn"
              className="w-full"
            >
              {isSubmitting
                ? 'Đang xử lý...'
                : mode === 'signin'
                  ? 'Đăng nhập'
                  : mode === 'signup'
                    ? 'Đăng ký'
                    : 'Gửi liên kết khôi phục'}
            </Button>
          </form>

          {isDevTokenAvailable && (
            <div data-testid="dev-auth-switcher" className="mt-5">
              <div className="flex items-center gap-3 text-[12px] text-muted">
                <span className="h-px flex-1 bg-border" />
                <span>Hoặc chọn nhanh tài khoản thử nghiệm</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <div className="mt-3 space-y-2">
                {DEV_PROFILE_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    data-testid={`dev-login-${preset.key}`}
                    onClick={() => signInWithDevPreset(preset.key)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-control-sm border border-border-strong bg-canvas px-4 py-2 text-left text-[13.5px] transition hover:border-primary hover:bg-surface"
                  >
                    <span className="truncate">
                      <strong className="font-semibold text-ink">
                        {preset.displayName}
                      </strong>
                      <span className="ml-2 text-[12px] text-muted">
                        ·{' '}
                        {preset.key === 'admin'
                          ? 'Quản trị viên'
                          : 'Người dùng'}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12.5px] font-semibold text-primary">
                      Vào ngay →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 pt-1 text-center text-[13.5px] text-muted">
          {mode === 'signin' ? (
            <p className="inline-flex flex-wrap items-center justify-center gap-1">
              <span>Chưa có tài khoản?</span>
              <button
                type="button"
                data-testid="auth-tab-signup"
                onClick={() => switchMode('signup')}
                className="inline-flex min-h-[44px] items-center px-1.5 font-bold text-primary hover:underline sm:min-h-[32px]"
              >
                Đăng ký ngay
              </button>
            </p>
          ) : (
            <p className="inline-flex flex-wrap items-center justify-center gap-1">
              <span>Đã có tài khoản?</span>
              <button
                type="button"
                data-testid="auth-tab-signin"
                onClick={() => switchMode('signin')}
                className="inline-flex min-h-[44px] items-center px-1.5 font-bold text-primary hover:underline sm:min-h-[32px]"
              >
                Đăng nhập
              </button>
            </p>
          )}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="hidden grid-cols-2 gap-3 lg:col-span-6 lg:grid"
      >
        <div
          className={`relative overflow-hidden rounded-card bg-ink ${
            mode === 'forgot' ? 'min-h-[280px]' : 'min-h-[420px]'
          }`}
        >
          <img
            src="/recipes/bo-xao-ot-chuong-hanh-tay.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div
          className={`relative overflow-hidden rounded-card bg-ink ${
            mode === 'forgot' ? 'min-h-[280px]' : 'min-h-[420px]'
          }`}
        >
          <img
            src="/samples/basket-hitl.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
};
