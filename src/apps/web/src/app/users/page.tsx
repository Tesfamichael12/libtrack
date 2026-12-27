'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Alert, Button, EmptyState, PageHeader, StatusBadge } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { initials } from '@/lib/format';
import type { UserProfile, UserRole } from '@/lib/types';

const ROLES: UserRole[] = ['ADMIN', 'LIBRARIAN', 'PATRON'];

const rolePermissions = [
  { role: 'ADMIN', text: 'Full access — users, reports, circulation, catalog, fines' },
  { role: 'LIBRARIAN', text: 'Catalog, patrons, circulation, fines, reports' },
  { role: 'PATRON', text: 'Catalog, membership, holds, own fines' },
];

export default function UsersPage() {
  const { token, user } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadUsers() {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<UserProfile[]>('/users', { token });
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token && user?.role === 'ADMIN') void loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  async function updateUser(
    target: UserProfile,
    patch: { role?: UserRole; isActive?: boolean },
    label: string,
  ) {
    if (!token) return;
    setBusyId(target.id);
    setError('');
    setSuccess('');
    try {
      const updated = await apiRequest<UserProfile>(`/users/${target.id}/role`, {
        method: 'PATCH',
        token,
        body: patch,
      });
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSuccess(`${updated.fullName || updated.name} · ${label}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user.');
    } finally {
      setBusyId('');
    }
  }

  const staffCount = users.filter((item) => item.role === 'ADMIN' || item.role === 'LIBRARIAN').length;
  const patronCount = users.filter((item) => item.role === 'PATRON').length;
  const activeCount = users.filter((item) => item.isActive).length;

  return (
    <AppShell title="Users & Roles">
      <PageHeader
        eyebrow="USERS · AUTH-SERVICE"
        title="Users & roles"
        subtitle="Review accounts, assign roles, and control active access."
        aside={
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-label-mono text-label-mono text-quiet-ink">ADMIN ONLY</span>
            <Button variant="secondary" onClick={() => void loadUsers()}>
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
              Refresh
            </Button>
          </div>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {success ? <Alert kind="success">{success}</Alert> : null}

      <div className="border-y border-quiet-border py-3 font-label-mono text-label-mono text-quiet-ink">
        {users.length} ACCOUNTS · {staffCount} STAFF · {patronCount} PATRONS · {activeCount} ACTIVE
      </div>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-quiet-border bg-warm-surface lg:col-span-8">
          <div className="hidden grid-cols-12 gap-3 border-b border-quiet-border bg-surface-container-low px-5 py-3.5 font-label-mono text-label-mono text-quiet-ink md:grid">
            <span className="col-span-5">USER</span>
            <span className="col-span-3">ROLE</span>
            <span className="col-span-4">ACCESS</span>
          </div>

          {loading ? (
            <div className="px-5 py-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING USERS…
            </div>
          ) : users.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No users found" />
            </div>
          ) : (
            <div className="divide-y divide-quiet-border">
              {users.map((item) => {
                const self = item.id === user?.id;
                const disabled = self || busyId === item.id;
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 items-start gap-4 px-5 py-4 transition-colors duration-150 hover:bg-pure-surface md:grid-cols-12 md:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3 md:col-span-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine-mist font-label-mono text-label-mono text-pine-night">
                        {initials(item.fullName || item.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-body text-body font-semibold text-library-ink">
                          {item.fullName || item.name}
                        </p>
                        <p className="truncate font-body text-sm text-quiet-ink">{item.email}</p>
                        <p className="mt-0.5 font-label-mono text-[11px] text-quiet-ink">
                          USER ID …{item.id.slice(-4)}
                        </p>
                        {self ? (
                          <p className="mt-1 font-body text-xs text-quiet-ink">
                            Your account — role and access locked for safety
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="md:col-span-3">
                      <select
                        aria-label={`Role for ${item.fullName || item.name}`}
                        value={item.role}
                        disabled={disabled}
                        onChange={(event) =>
                          void updateUser(
                            item,
                            { role: event.target.value as UserRole },
                            `role updated to ${event.target.value}`,
                          )
                        }
                        className="w-full min-w-[120px] rounded-lg border border-strong-border bg-pure-surface px-2.5 py-1.5 font-label-mono text-[11px] text-library-ink focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20 disabled:cursor-not-allowed disabled:bg-surface-container disabled:text-quiet-ink"
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:col-span-4 md:justify-end">
                      <StatusBadge status={item.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      <select
                        aria-label={`Access for ${item.fullName || item.name}`}
                        value={item.isActive ? 'ACTIVE' : 'INACTIVE'}
                        disabled={disabled}
                        onChange={(event) =>
                          void updateUser(
                            item,
                            { isActive: event.target.value === 'ACTIVE' },
                            `access set to ${event.target.value.toLowerCase()}`,
                          )
                        }
                        className="min-w-[96px] rounded-lg border border-strong-border bg-pure-surface px-2 py-1.5 font-label-mono text-[11px] text-library-ink focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20 disabled:cursor-not-allowed disabled:bg-surface-container disabled:text-quiet-ink"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <p className="font-label-mono text-label-mono text-quiet-ink">ACCESS MATRIX</p>
            <h2 className="mt-1 font-section-title text-section-title text-library-ink">
              Role permissions
            </h2>
            <div className="mt-4 divide-y divide-quiet-border border-t border-quiet-border">
              {rolePermissions.map((item) => (
                <div key={item.role} className="py-4">
                  <span
                    className={`font-label-mono text-label-mono ${
                      item.role === 'ADMIN' ? 'text-burnt-sienna' : 'text-library-ink'
                    }`}
                  >
                    {item.role}
                  </span>
                  <span className="font-body text-body text-quiet-ink"> · {item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-wash text-success-pine">
                <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="font-section-title text-section-title text-library-ink">
                  Account safety
                </h2>
                <p className="mt-1 font-body text-body text-quiet-ink">
                  Administrators cannot deactivate or demote their own account. Every role change is
                  recorded in the audit trail.
                </p>
              </div>
            </div>
          </div>

          <p className="font-label-mono text-label-mono text-quiet-ink">
            {users.length} synthetic seed accounts · password LibTrack@2026
          </p>
        </aside>
      </section>
    </AppShell>
  );
}
