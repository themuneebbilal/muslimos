// Shared UI primitives for MuslimOS. Styles live in src/styles/ui.css.
// Every screen builds on these so headers, cards, rows and controls look and
// behave the same everywhere, in light and dark mode.
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { IconBack, IconSearch, IconClose } from '../Icons';

const cx = (...parts) => parts.filter(Boolean).join(' ');

/** Page wrapper: fade-in and consistent vertical rhythm. */
export function Page({ className, children, ...rest }) {
  return <div className={cx('ui-page', className)} {...rest}>{children}</div>;
}

/**
 * Page header. On desktop it shows the back button (if any) beside the title.
 * On mobile the back button lives in the top bar, so it is hidden here.
 */
export function PageHeader({ eyebrow, title, titleAr, subtitle, onBack, actions, className }) {
  return (
    <header className={cx('ui-page-header', className)}>
      {onBack && (
        <IconButton className="ui-page-header-back" label="Back" onClick={onBack}>
          <IconBack size={18} />
        </IconButton>
      )}
      <div className="ui-page-header-copy">
        {eyebrow && <div className="ui-eyebrow">{eyebrow}</div>}
        <h1 className="ui-page-title">
          {title}
          {titleAr && <span className="ui-page-title-ar" lang="ar">{titleAr}</span>}
        </h1>
        {subtitle && <p className="ui-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ui-page-actions">{actions}</div>}
    </header>
  );
}

/** Section with an optional title row and action link. */
export function Section({ title, subtitle, action, onAction, className, children, id }) {
  return (
    <section className={cx('ui-section', className)} id={id}>
      {(title || action) && (
        <div className="ui-section-head">
          <div>
            {title && <h2 className="ui-section-title">{title}</h2>}
            {subtitle && <div className="ui-section-sub">{subtitle}</div>}
          </div>
          {action && (
            <button type="button" className="ui-section-action" onClick={onAction}>{action}</button>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Card surface. tone: 'default' | 'soft' | 'accent' | 'gold'.
 * Pass onClick to make the whole card a button.
 */
export function Card({ tone = 'default', padding = 'md', flush = false, onClick, className, children, as, ...rest }) {
  const Tag = as || (onClick ? 'button' : 'div');
  return (
    <Tag
      type={Tag === 'button' ? 'button' : undefined}
      onClick={onClick}
      className={cx(
        'ui-card',
        tone !== 'default' && `tone-${tone}`,
        padding === 'lg' && 'pad-lg',
        flush && 'flush',
        onClick && 'interactive',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Rich emerald surface. Use at most once per screen. */
export function Hero({ className, children, ...rest }) {
  return <div className={cx('ui-hero', className)} {...rest}>{children}</div>;
}

/** Grouped list container; children are ListRow. */
export function List({ className, children, ...rest }) {
  return <div className={cx('ui-list', className)} {...rest}>{children}</div>;
}

/** List row. Renders a button when onClick is given, otherwise a div. */
export function ListRow({ icon, tone = 'accent', title, subtitle, trailing, onClick, disabled, extra, className, ...rest }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={cx('ui-row', extra && 'ui-row-block', className)}
      {...rest}
    >
      {icon && <IconBadge tone={tone}>{icon}</IconBadge>}
      <span className="ui-row-body">
        <span className="ui-row-title" style={{ display: 'block' }}>{title}</span>
        {subtitle && <span className="ui-row-sub" style={{ display: 'block' }}>{subtitle}</span>}
      </span>
      {trailing !== undefined && trailing !== null && <span className="ui-row-trail">{trailing}</span>}
      {extra && <div className="ui-row-extra">{extra}</div>}
    </Tag>
  );
}

/** Rounded square holding an icon. tone: accent | gold | rose | sky | neutral | solid. */
export function IconBadge({ tone = 'accent', size, className, children }) {
  return (
    <span className={cx('ui-badge-icon', tone !== 'accent' && tone, size, className)} aria-hidden="true">
      {children}
    </span>
  );
}

/** Icon-only button. label is required for screen readers. */
export function IconButton({ label, variant, size, active, className, children, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('ui-icon-btn', variant, size, active && 'active', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Button. variant: primary | secondary | ghost | gold | danger. */
export function Button({ variant = 'secondary', size, block, className, children, ...rest }) {
  return (
    <button type="button" className={cx('ui-btn', variant, size, block && 'block', className)} {...rest}>
      {children}
    </button>
  );
}

/** Segmented control (single choice). options: [{ value, label }]. */
export function Segmented({ options, value, onChange, label, size, block, className }) {
  return (
    <div className={cx('ui-segmented', size, block && 'block', className)} role="radiogroup" aria-label={label}>
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          role="radio"
          aria-checked={opt.value === value}
          className={opt.value === value ? 'active' : undefined}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/** Toggleable chip. */
export function Chip({ active, size, onClick, className, children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={onClick ? !!active : undefined}
      className={cx('ui-chip', active && 'active', size, !onClick && 'static', className)}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Small non-interactive label. tone: neutral | accent | gold | rose. */
export function Pill({ tone, className, children }) {
  return <span className={cx('ui-pill', tone, className)}>{children}</span>;
}

/** On/off switch. */
export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      className="ui-toggle"
      onClick={() => onChange(!checked)}
    />
  );
}

/** Search input with icon and clear button. */
export function SearchField({ value, onChange, placeholder = 'Search', label, className, ...rest }) {
  return (
    <div className={cx('ui-search', className)}>
      <IconSearch size={18} />
      <input
        type="search"
        className="ui-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
        {...rest}
      />
      {value && (
        <button
          type="button"
          className="ui-icon-btn ghost sm"
          style={{ position: 'absolute', right: 6 }}
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <IconClose size={16} />
        </button>
      )}
    </div>
  );
}

/** Numeric stat. */
export function Stat({ label, value, suffix, hint, className }) {
  return (
    <div className={className}>
      <div className="ui-stat-label">{label}</div>
      <div className="ui-stat-value">{value}{suffix && <small>{suffix}</small>}</div>
      {hint && <div className="ui-stat-hint">{hint}</div>}
    </div>
  );
}

/** Thin progress bar, value 0–1. */
export function Progress({ value = 0, label, className }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      className={cx('ui-progress', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Empty state with optional icon and action. */
export function EmptyState({ icon, title, body, action, className }) {
  return (
    <div className={cx('ui-empty', className)}>
      {icon && <IconBadge tone="neutral" size="lg">{icon}</IconBadge>}
      {title && <div className="ui-empty-title">{title}</div>}
      {body && <div className="ui-empty-body">{body}</div>}
      {action}
    </div>
  );
}

/** Bottom sheet on mobile, centred dialog on desktop. Closes on Escape and backdrop click. */
export function Sheet({ open, onClose, title, children, className }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Portal to <body>: page wrappers animate with transform, which would trap position:fixed.
  return createPortal(
    <div className="ui-sheet-backdrop" onClick={onClose}>
      <div
        className={cx('ui-sheet', className)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ui-sheet-grip" />
        {title && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 className="ui-section-title">{title}</h2>
            <IconButton label="Close" variant="ghost" size="sm" onClick={onClose}><IconClose size={18} /></IconButton>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Decorative gold ornament line. */
export function Ornament({ className }) {
  return (
    <div className={cx('ui-ornament', className)} aria-hidden="true">
      <svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 0l1.5 3.5L10 5 6.5 6.5 5 10 3.5 6.5 0 5l3.5-1.5z" fill="currentColor" /></svg>
    </div>
  );
}

export { cx };
