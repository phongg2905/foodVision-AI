import React from 'react';
import { isPlainLeftClick } from '../utils/appRoutes';

export interface AppLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  onNavigate?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Liên kết ngữ nghĩa chuẩn <a href> cho điều hướng SPA:
 * - Click chuột trái thông thường: chặn tải lại trang và điều hướng trong ứng dụng.
 * - Ctrl/Cmd+Click, chuột giữa, Shift+Click hoặc chuột phải "Mở trong tab mới": giữ nguyên hành vi trình duyệt gốc.
 */
export const AppLink = React.forwardRef<HTMLAnchorElement, AppLinkProps>(
  ({ href, onNavigate, onClick, target, children, ...rest }, ref) => {
    const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      if (
        onNavigate &&
        (!target || target === '_self') &&
        isPlainLeftClick(event)
      ) {
        event.preventDefault();
        onNavigate(event);
      }
    };

    return (
      <a ref={ref} href={href} target={target} onClick={handleClick} {...rest}>
        {children}
      </a>
    );
  }
);
AppLink.displayName = 'AppLink';
