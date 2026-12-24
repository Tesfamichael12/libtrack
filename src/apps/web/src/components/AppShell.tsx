'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Repeat2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { initials } from '@/lib/format';
import type { UserRole } from '@/lib/types';

const navItems: Array<{
  href: string;
  label: string;
  patronLabel?: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  service: string;
}> = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'libtrack-web',
  },
  {
    href: '/catalog',
    label: 'Catalog',
    icon: BookOpen,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'catalog-service',
  },
  {
    href: '/patrons',
    label: 'Patrons',
    patronLabel: 'My Membership',
    icon: Users,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'patron-service',
  },
  {
    href: '/circulation',
    label: 'Circulation',
    icon: Repeat2,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'circulation-service',
  },
  {
    href: '/fines',
    label: 'Fines & Payments',
    icon: CircleDollarSign,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'fine-service',
  },
  {
    href: '/notifications',
    label: 'Notifications',
    icon: Bell,
    roles: ['PATRON', 'LIBRARIAN', 'ADMIN'],
    service: 'notification-service',
  },
  {
    href: '/reports',
    label: 'Reports',
    icon: BarChart3,
    roles: ['LIBRARIAN', 'ADMIN'],
    service: 'report-service',
  },
  {
    href: '/users',
    label: 'Users & Roles',
    icon: ShieldCheck,
    roles: ['ADMIN'],
    service: 'auth-service',
  },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { token, user, loading, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!token || !user) return;
    let cancelled = false;
    apiRequest<{ unread: number }>('/notifications/unread-count', { token })
      .then((data) => {
        if (!cancelled) setUnread(data.unread);
      })
      .catch(() => {
        // A badge is optional; leave the last known count if the service is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, [token, user, pathname]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-reading-paper">
        <div className="flex items-center gap-3 text-quiet-ink">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-burnt-sienna text-warm-surface">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="font-label-mono text-label-mono">Loading LibTrack…</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const isPatron = user.role === 'PATRON';
  const visibleNav = navItems.filter((item) => item.roles.includes(user.role));
  const activeItem = visibleNav.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const activeService = activeItem?.service ?? 'auth-service';
  const displayName = user.fullName || user.name || 'Member';
  const badges = initials(displayName);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-dvh w-full bg-reading-paper text-library-ink">
      {/* Left Pine Night Sidebar — fixed to the viewport while content scrolls */}
      <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 self-start flex-col justify-between overflow-y-auto border-r border-pine-soft bg-pine-night text-warm-surface lg:flex">
        <div>
          <div className="flex items-center gap-3 border-b border-pine-soft px-6 py-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-burnt-sienna">
              <BookOpen className="h-[18px] w-[18px] text-warm-surface" strokeWidth={1.8} />
            </div>
            <div className="flex flex-col">
              <span className="font-section-title text-section-title leading-none tracking-tight text-warm-surface">
                LibTrack
              </span>
              <span className="mt-1 font-label-mono text-label-mono text-mist-muted">
                CAMPUS LIBRARY
              </span>
            </div>
          </div>

          <nav aria-label="Primary Navigation" className="space-y-1 px-3 py-5">
            {visibleNav.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              const label = isPatron && item.patronLabel ? item.patronLabel : item.label;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-body text-body transition-colors duration-150 ${
                    active
                      ? 'border-l-2 border-burnt-sienna bg-pine-soft font-medium text-warm-surface'
                      : 'text-mist-muted hover:bg-pine-soft/50 hover:text-warm-surface'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-burnt-sienna' : ''}`}
                    strokeWidth={1.8}
                  />
                  <span className="flex-1">{label}</span>
                  {item.href === '/notifications' && unread > 0 ? (
                    <span className="rounded-full bg-burnt-sienna px-1.5 py-0.5 font-label-mono text-[10px] leading-none tracking-normal text-warm-surface">
                      {unread}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-pine-soft">
          <div className="border-b border-pine-soft px-5 py-3.5">
            <div className="font-label-mono text-label-mono text-mist-muted">
              COMPONENT ARCHITECTURE
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-sage-wash" />
              <span className="font-label-mono text-label-mono lowercase tracking-normal text-warm-surface">
                {activeService}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-pine-soft bg-pine-soft font-label-mono text-label-mono text-warm-surface">
                {badges}
              </div>
              <div className="min-w-0">
                <p className="truncate font-body text-[0.8125rem] font-medium leading-tight text-warm-surface">
                  {displayName}
                </p>
                <p className="mt-0.5 font-label-mono text-[10px] leading-none text-mist-muted">
                  {user.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-mist-muted transition-colors duration-150 hover:bg-pine-soft hover:text-warm-surface"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-reading-paper">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-quiet-border bg-warm-surface px-4 py-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="LibTrack dashboard"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pine-night text-warm-surface lg:hidden"
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.8} />
            </Link>
            <h1 className="truncate font-section-title text-section-title text-library-ink">{title}</h1>
            <span className="hidden h-4 w-px bg-quiet-border sm:block" />
            <span className="hidden font-label-mono text-label-mono text-quiet-ink sm:block">
              SIGNED IN AS {user.role}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            {actions ? <div className="hidden items-center gap-2 sm:flex">{actions}</div> : null}
            <span className="rounded-full border border-quiet-border bg-surface-container px-2.5 py-1 font-label-mono text-label-mono text-library-ink">
              {user.role}
            </span>
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative rounded-xl p-1.5 text-quiet-ink transition-colors duration-150 hover:bg-surface-container hover:text-library-ink active:translate-y-px"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
              {unread > 0 ? (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-burnt-sienna ring-2 ring-warm-surface" />
              ) : null}
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-pine-night font-label-mono text-label-mono text-warm-surface">
              {badges}
            </div>
          </div>
        </header>

        <nav
          aria-label="Mobile Navigation"
          className="flex gap-1 overflow-x-auto border-b border-quiet-border bg-warm-surface px-3 py-2 lg:hidden"
        >
          {visibleNav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const label = isPatron && item.patronLabel ? item.patronLabel : item.label;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-body text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-pine-soft text-warm-surface'
                    : 'text-quiet-ink hover:bg-surface-container hover:text-library-ink'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-7 px-4 py-8 sm:px-6 lg:px-8">
          {actions ? <div className="flex justify-end gap-2 sm:hidden">{actions}</div> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
