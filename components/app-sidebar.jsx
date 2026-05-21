'use client';

import Link from 'next/link';

function cx(variant, name) {
  return variant === 'ocm' ? `ocm-sb-${name}` : `sb-${name}`;
}

function Icon({ name }) {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'tutorials': return <svg {...common}><rect x="3" y="4" width="18" height="14" rx="2" /><path d="M10 8l6 3-6 3z" /></svg>;
    case 'dashboard': return <svg {...common}><path d="M3 13h8V3H3zM13 21h8V11h-8zM13 3h8v4h-8zM3 21h8v-4H3z" /></svg>;
    case 'front_desk': return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M8 4v16" /></svg>;
    case 'admin': return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1z" /></svg>;
    case 'doctor': return <svg {...common}><path d="M12 3v18M3 12h18" /><circle cx="12" cy="12" r="9" strokeWidth="1.5" /></svg>;
    case 'nurse': return <svg {...common}><path d="M12 21s-7-4.3-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.7-7 10-7 10z" /></svg>;
    case 'billing': return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h3" /></svg>;
    case 'lab': return <svg {...common}><path d="M10 2v6l-5 9a3 3 0 0 0 2.6 5h8.8A3 3 0 0 0 19 17l-5-9V2" /><path d="M8 12h8" /></svg>;
    case 'pharmacy': return <svg {...common}><path d="M8 3h8l2 4-6 11-6-11z" /><path d="M9 7h6" /></svg>;
    case 'operations': return <svg {...common}><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>;
    default: return null;
  }
}

function SidebarItem({ variant, item }) {
  const className = `${cx(variant, 'item')}${item.active ? ' active' : ''}`;
  const iconName = typeof item.icon === 'string' ? item.icon : '';
  const content = (
    <>
      <span className={cx(variant, 'icon')}>
        <Icon name={iconName} />
      </span>
      <span className={cx(variant, 'label')}>{item.label}</span>
      {item.badge ? <span className={`${cx(variant, 'badge')}${item.badgeGray ? ` ${cx(variant, 'badge')}-gray` : ''}`}>{item.badge}</span> : null}
    </>
  );

  if (item.href) {
    return (
      <Link href={item.href} className={className} onClick={item.onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className} onClick={item.onClick}>
      {content}
    </button>
  );
}

export default function AppSidebar({
  variant = 'sb',
  brandName,
  brandSub,
  brandLogoSrc,
  collapsed = false,
  onToggleCollapse,
  sections,
  footer,
}) {
  return (
    <aside className={`ocm-sidebar${collapsed ? ' is-collapsed' : ''}`}>
      <div className={cx(variant, 'brand')}>
        <div>
          <div className={cx(variant, 'name')}>
            {brandLogoSrc ? (
              <img src={brandLogoSrc} alt={brandName || 'Brand logo'} className={cx(variant, 'brand-logo-img')} />
            ) : (
              brandName
            )}
          </div>
          <div className={cx(variant, 'sub')}>{brandSub}</div>
        </div>
        <button
          type="button"
          className={cx(variant, 'collapse-btn')}
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            {collapsed ? (
              <path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
        </button>
      </div>

      {sections.map((section) => (
        <div className={cx(variant, 'section')} key={section.label}>
          <div className={cx(variant, 'section-label')}>{section.label}</div>
          {section.items.map((item) => <SidebarItem key={item.key} variant={variant} item={item} />)}
        </div>
      ))}

      {footer && (
        <div className={cx(variant, 'footer')}>
          <div className={cx(variant, 'footer-body')}>

            <div>
              {footer.actionHref ? (
              <Link href={footer.actionHref} className={cx(variant, 'logout')}>
                {footer.actionLabel}
              </Link>
            ) : (
              <button type="button" className={cx(variant, 'logout')} onClick={footer.onAction}>
                {footer.actionLabel}
              </button>
            )}

            </div>

          </div>
        </div>
      )}
    </aside>
  );
}
