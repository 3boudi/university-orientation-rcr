import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';
import './parts.css';

export { Icon } from './Icon';
export type { IconName, IconProps } from './Icon';

export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  name: string;
  size?: number;
  src?: string;
};

export function Avatar({ name, size = 32, src, className, style, ...rest }: AvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() ?? '')
    .join('');

  return (
    <span
      {...rest}
      className={`ss-avatar${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size, ...style }}
      aria-label={name}
    >
      {src ? <img src={src} alt="" /> : initials}
    </span>
  );
}

export function Check({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <span className="ss-check" data-on={on || undefined} style={{ width: size, height: size }} aria-hidden="true">
      {on && <Icon name="check" size={size * 0.7} stroke={2.2} />}
    </span>
  );
}

export interface MeterProps extends HTMLAttributes<HTMLSpanElement> {
  value: number;
  tone?: 'ink' | 'accent' | 'success' | 'warning' | 'danger';
}

export function Meter({ value, tone = 'accent', className, ...rest }: MeterProps) {
  const normalized = Math.max(0, Math.min(1, value));
  return (
    <span
      {...rest}
      className={`ss-meter${className ? ` ${className}` : ''}`}
      data-tone={tone}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={normalized}
    >
      <span className="ss-meter__fill" style={{ transform: `scaleX(${normalized})` }} />
    </span>
  );
}

export type RowProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  pad?: number;
  selected?: boolean;
  lead?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
};

export function Row({
  pad = 10,
  selected,
  lead,
  title,
  subtitle,
  meta,
  className,
  style,
  ...rest
}: RowProps) {
  return (
    <div
      {...rest}
      className={`ss-row${className ? ` ${className}` : ''}`}
      data-selected={selected || undefined}
      style={{ padding: pad, ...style }}
    >
      {lead && <span className="ss-row__lead">{lead}</span>}
      <span className="ss-row__body">
        <span className="ss-row__title">{title}</span>
        {subtitle && <span className="ss-row__subtitle">{subtitle}</span>}
      </span>
      {meta && <span className="ss-row__meta">{meta}</span>}
    </div>
  );
}

export interface BrandMarkProps extends HTMLAttributes<HTMLSpanElement> {
  brand?: string;
  name?: string;
  size?: number;
}

export function BrandMark({ brand, name, size = 24, ...rest }: BrandMarkProps) {
  const label = name ?? brand ?? '';
  return (
    <span {...rest} className={`ss-brand-mark${rest.className ? ` ${rest.className}` : ''}`} style={{ width: size, height: size, ...rest.style }} aria-label={label}>
      {label.slice(0, 1).toLocaleUpperCase()}
    </span>
  );
}

export interface PinProps extends HTMLAttributes<HTMLSpanElement> {
  on?: boolean;
  size?: number;
}

export function Pin({ on = false, size = 16, ...rest }: PinProps) {
  return (
    <span {...rest} className={`ss-pin${rest.className ? ` ${rest.className}` : ''}`} data-on={on || undefined} style={{ width: size, height: size, ...rest.style }} aria-hidden="true" />
  );
}

export function Divider({ className, ...rest }: HTMLAttributes<HTMLHRElement>) {
  return <hr {...rest} className={`ss-divider${className ? ` ${className}` : ''}`} />;
}

export function Spinner({ size = 18, className, ...rest }: HTMLAttributes<HTMLSpanElement> & { size?: number }) {
  return <span {...rest} className={`ss-spinner${className ? ` ${className}` : ''}`} style={{ width: size, height: size, ...rest.style }} role="status" aria-label="Loading" />;
}

export function Toast({ children, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`ss-toast${className ? ` ${className}` : ''}`} role="status">{children}</div>;
}

export function Tooltip({ children, className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={`ss-tooltip${className ? ` ${className}` : ''}`}>{children}</span>;
}

export function Menu({ children, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`ss-menu${className ? ` ${className}` : ''}`} role="menu">{children}</div>;
}

export function Facepile({ names = [], className, ...rest }: HTMLAttributes<HTMLSpanElement> & { names?: string[] }) {
  return (
    <span {...rest} className={`ss-facepile${className ? ` ${className}` : ''}`}>
      {names.map((name) => <Avatar key={name} name={name} size={24} />)}
    </span>
  );
}

export function Chip({ children, className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={`ss-chip${className ? ` ${className}` : ''}`}>{children}</span>;
}

export function Card({ children, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`ss-card${className ? ` ${className}` : ''}`}>{children}</div>;
}

export function Kbd({ children, className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <kbd {...rest} className={`ss-kbd${className ? ` ${className}` : ''}`}>{children}</kbd>;
}
