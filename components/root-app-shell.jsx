'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import AppSidebar from './app-sidebar.jsx';

const ROLES = [
  { label: 'Front desk', icon: 'front_desk', val: 'front_desk' },
  { label: 'Admin', icon: 'admin', val: 'admin' },
  { label: 'Doctor', icon: 'doctor', val: 'doctor' },
  { label: 'Nurse', icon: 'nurse', val: 'nurse' },
  { label: 'Billing', icon: 'billing', val: 'billing' },
  { label: 'Lab', icon: 'lab', val: 'lab' },
  { label: 'Pharmacy', icon: 'pharmacy', val: 'pharmacy' },
  { label: 'Operations', icon: 'operations', val: 'operations' },
];

export default function RootAppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isLogin = pathname === '/login';

  useEffect(() => {
    async function loadSession() {
      if (isLogin) {
        setSession(null);
        return;
      }
      const res = await fetch('/api/auth/session');
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload?.authenticated) setSession(payload.session || null);
      else setSession(null);
    }
    loadSession();
  }, [isLogin, pathname]);

  const staffName = session?.staffName || session?.uid || '';
  const initials = staffName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sections = useMemo(
    () => [
      {
        label: 'Content',
        items: [
          { key: 'tutorials', label: 'Tutorials', icon: 'tutorials', href: '/tutorials', active: pathname.startsWith('/tutorials') },
          ...(session ? [{ key: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '/dashboard', active: pathname.startsWith('/dashboard') }] : []),
        ],
      },
      {
        label: 'Browse by',
        items: ROLES.map(({ label, icon, val }) => ({
          key: val,
          label,
          icon,
          href: `/tutorials?role=${val}`,
          active: false,
        })),
      },
    ],
    [pathname, session],
  );

  if (isLogin) return children;

  return (
    <div className={`ocm-shell${sidebarCollapsed ? ' is-collapsed' : ''}`}>
      <AppSidebar
        variant="ocm"
        brandName="OneClickMed"
        brandSub="Tutorials"
        brandLogoSrc="/oneclickmed-logo.png"
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        sections={sections}
        footer={session ? {
          initials,
          name: staffName,
          subLabel: 'Staff',
          actionLabel: 'Logout',
          onAction: async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            router.push('/login');
          },
        } : null}
      />
      {children}
    </div>
  );
}
