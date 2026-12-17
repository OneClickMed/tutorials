'use client';

import Link from 'next/link';

function Icon({ name }) {
  const common = { width: 20, height: 20, 'aria-hidden': true, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'logout': return <svg {...common}><path d="M10 17l5-5-5-5m5 5H3m12-8h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /></svg>;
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

function SidebarItem({ item, onNavigate }) {
  return (
    <Link
      href={item.href}
      className={'ocm-sb-item' + (item.active ? ' active' : '')}
      aria-current={item.active ? 'page' : undefined}
      aria-label={item.label}
      onClick={onNavigate}
    >
      <Icon name={item.icon} />
      <span className="ocm-sb-label">{item.label}</span>
    </Link>
  );
}

export default function AppSidebar({
  expanded,
  onExpandedChange,
  sections,
  onLogout,
}) {
  function handleNavigation() {
    if (window.matchMedia('(max-width: 600px)').matches) {
      onExpandedChange(false);
    }
  }

  return (
    <aside
      className="ocm-sidebar"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onExpandedChange(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') onExpandedChange(false);
      }}
      onFocus={(event) => {
        if (event.target.matches('.ocm-sb-item:focus-visible')) onExpandedChange(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) {
          onExpandedChange(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onExpandedChange(false);
      }}
    >
      <button
        type="button"
        className="ocm-sb-brand"
        onClick={() => onExpandedChange(!expanded)}
        aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        aria-expanded={expanded}
        aria-controls="tutorial-navigation"
      >
        {expanded ? (
          <>
            <img src="/oneclickmed-logo.png" alt="" className="ocm-sb-brand-logo" />
          </>
        ) : (
          <img src="/oneclickmed-icon.png" alt="" className="ocm-sb-brand-icon" />
        )}
      </button>

      <div className="ocm-sb-body">
        <nav id="tutorial-navigation" className="ocm-sb-nav" aria-label="Tutorial navigation">
          {sections.map((section) => (
            <div className="ocm-sb-section" key={section.label}>
              <div className="ocm-sb-section-label">{section.label}</div>
              {section.items.map((item) => (
                <SidebarItem key={item.key} item={item} onNavigate={handleNavigation} />
              ))}
            </div>
          ))}
        </nav>

        {onLogout && (
          <div className="ocm-sb-footer">
            <button type="button" className="ocm-sb-item" aria-label="Log out" onClick={onLogout}>
              <Icon name="logout" />
              <span className="ocm-sb-label">Log out</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
