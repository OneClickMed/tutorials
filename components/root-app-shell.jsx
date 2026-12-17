'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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

function sidebarSections(pathname, signedIn, role) {
  const isTutorials = pathname === '/tutorials' || pathname.startsWith('/tutorials/');
  const activeRole = isTutorials ? ROLES.find((item) => item.val === role)?.val : null;

  return [
    {
      label: 'Content',
      items: [
        { key: 'tutorials', label: 'Tutorials', icon: 'tutorials', href: '/tutorials', active: isTutorials && !activeRole },
        ...(signedIn ? [
          { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '/dashboard', active: pathname === '/dashboard' },
        ] : []),
      ],
    },
    {
      label: 'Browse by',
      items: ROLES.map(({ label, icon, val }) => ({
        key: val,
        label,
        icon,
        href: '/tutorials?role=' + val,
        active: activeRole === val,
      })),
    },
  ];
}

function TutorialSidebar({ pathname, signedIn, ...props }) {
  const role = useSearchParams().get('role');
  return <AppSidebar {...props} sections={sidebarSections(pathname, signedIn, role)} />;
}

export default function RootAppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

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

  if (isLogin) return children;

  const sidebarProps = {
    expanded: sidebarExpanded,
    onExpandedChange: setSidebarExpanded,
    onLogout: session ? async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } : undefined,
  };

  return (
    <div className={'ocm-shell' + (sidebarExpanded ? '' : ' is-collapsed')}>
      <Suspense fallback={<AppSidebar {...sidebarProps} sections={sidebarSections(pathname, !!session)} />}>
        <TutorialSidebar {...sidebarProps} pathname={pathname} signedIn={!!session} />
      </Suspense>
      {children}
    </div>
  );
}
