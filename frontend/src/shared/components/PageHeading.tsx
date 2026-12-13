import type { ReactNode } from 'react';

interface PageHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
  compact?: boolean;
}

export function PageHeading({
  eyebrow,
  title,
  description,
  children,
  compact = false,
}: PageHeadingProps) {
  return (
    <header
      className={`fv-page-heading ${compact ? 'fv-page-heading-compact' : ''}`}
    >
      <div className="max-w-2xl">
        {eyebrow && <p className="fv-eyebrow">{eyebrow}</p>}
        <h1
          className={`${eyebrow ? 'mt-2' : ''} font-serif text-[28px] font-bold leading-[1.18] tracking-tight text-ink sm:text-[36px]`}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </header>
  );
}
