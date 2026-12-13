import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
} from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white border border-transparent shadow-sm hover:bg-primary-hover disabled:bg-border disabled:text-muted',
  secondary:
    'bg-warm text-ink border border-border-soft hover:border-primary hover:bg-canvas hover:text-primary-hover disabled:opacity-60',
  outline:
    'bg-surface text-ink border border-border-strong hover:border-ink hover:bg-warm/55 disabled:opacity-55',
  ghost:
    'bg-transparent text-muted border border-transparent hover:bg-warm/70 hover:text-ink disabled:opacity-50',
  danger:
    'bg-danger text-white border border-transparent hover:bg-danger-hover disabled:opacity-60',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] sm:min-h-[40px] px-3.5 py-1.5 text-[13px] rounded-control-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-[14px] rounded-control',
  lg: 'min-h-[48px] px-6 py-3 text-[15px] rounded-control',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  )
);
Button.displayName = 'Button';

export type BadgeTone =
  | 'neutral'
  | 'warm'
  | 'brand'
  | 'olive'
  | 'warning'
  | 'danger';

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'bg-warm text-ink border-border-soft',
  warm: 'bg-canvas text-muted border-border',
  brand: 'bg-primary-soft text-primary-hover border-brand-border',
  olive: 'bg-olive-soft text-olive-strong border-olive-border',
  warning: 'bg-warning-soft text-warning border-warning-border',
  danger: 'bg-danger-soft text-danger border-danger-border',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  icon,
  className = '',
  children,
  ...rest
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-chip border px-2.5 py-0.5 text-[12px] font-semibold leading-snug ${BADGE_TONES[tone]} ${className}`}
    {...rest}
  >
    {icon}
    {children}
  </span>
);

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const ALERT_STYLES: Record<
  AlertTone,
  { box: string; icon: React.ReactNode }
> = {
  info: {
    box: 'border-border bg-surface text-ink',
    icon: <Info className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />,
  },
  success: {
    box: 'border-olive-border bg-olive-soft text-olive-text',
    icon: (
      <CheckCircle2
        className="h-4 w-4 shrink-0 text-olive"
        aria-hidden="true"
      />
    ),
  },
  warning: {
    box: 'border-warning-border bg-warning-soft text-warning-text',
    icon: (
      <AlertTriangle
        className="h-4 w-4 shrink-0 text-warning"
        aria-hidden="true"
      />
    ),
  },
  danger: {
    box: 'border-danger-border bg-danger-soft text-danger-hover',
    icon: (
      <AlertCircle
        className="h-4 w-4 shrink-0 text-danger"
        aria-hidden="true"
      />
    ),
  },
};

export interface InlineAlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
  action?: React.ReactNode;
}

export const InlineAlert: React.FC<InlineAlertProps> = ({
  tone = 'info',
  title,
  action,
  className = '',
  children,
  ...rest
}) => {
  const cfg = ALERT_STYLES[tone];
  const defaultRole =
    tone === 'danger' || tone === 'warning' ? 'alert' : 'status';
  return (
    <div
      role={rest.role ?? defaultRole}
      className={`flex flex-wrap items-start justify-between gap-3 rounded-control border px-4 py-3 text-[14px] leading-relaxed ${cfg.box} ${className}`}
      {...rest}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span className="mt-0.5">{cfg.icon}</span>
        <div className="min-w-0 space-y-0.5">
          {title && <p className="font-semibold">{title}</p>}
          <div>{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
  children,
  ...rest
}) => (
  <div
    className={`mx-auto flex max-w-xl flex-col items-center justify-center rounded-card border border-border bg-surface px-6 py-10 text-center shadow-card sm:px-8 ${className}`}
    {...rest}
  >
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-warm text-primary">
        {icon}
      </div>
    )}
    <h2 className="font-serif text-[22px] font-bold leading-snug text-ink">
      {title}
    </h2>
    {description && (
      <p className="mt-2 max-w-[48ch] text-[14.5px] leading-relaxed text-muted">
        {description}
      </p>
    )}
    {children}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const RecipeCardSkeleton: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => (
  <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
    {!compact && <div className="aspect-[4/3] w-full animate-pulse bg-skeleton" />}
    <div className={compact ? 'flex items-start justify-between gap-3 p-4' : 'space-y-3 p-4'}>
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="h-4 w-28 animate-pulse rounded bg-skeleton" />
        <div className="h-6 w-4/5 animate-pulse rounded bg-skeleton-strong" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-warm" />
        {!compact && <div className="h-4 w-2/3 animate-pulse rounded bg-warm" />}
      </div>
      {compact && (
        <div className="h-[66px] w-[88px] shrink-0 animate-pulse rounded-control-sm bg-skeleton" />
      )}
    </div>
  </div>
);

export { AppLink, type AppLinkProps } from './AppLink';
export { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';
export { ConfirmDialogHost } from './ConfirmDialogHost';
export {
  SelectInput,
  TextInput,
  type SelectInputProps,
  type SelectOption,
  type TextInputProps,
} from './FormControls';
