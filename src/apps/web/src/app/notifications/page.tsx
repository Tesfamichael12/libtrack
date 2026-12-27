'use client';

import { useEffect, useState } from 'react';
import { Bell, BookOpen, CheckCheck, CircleDollarSign, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Alert, Button, EmptyState, PageHeader, StatusBadge } from '@/components/ui';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatDate } from '@/lib/format';
import type { Notification } from '@/lib/types';

function NotificationIcon({ type }: { type: string }) {
  if (type === 'fine.paid' || type === 'fine.assessed' || type === 'payment.succeeded') {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-quiet-border bg-sage-wash text-success-pine">
        <CircleDollarSign className="h-4 w-4" strokeWidth={1.8} />
      </span>
    );
  }
  if (type === 'welcome' || type === 'reservation.ready') {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-quiet-border bg-pine-mist text-pine-night">
        <BookOpen className="h-4 w-4" strokeWidth={1.8} />
      </span>
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-quiet-border bg-parchment-amber text-warning-ochre">
      <Bell className="h-4 w-4" strokeWidth={1.8} />
    </span>
  );
}

export default function NotificationsPage() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function loadNotifications() {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const [items, count] = await Promise.all([
        apiRequest<Notification[]>('/notifications', { token }),
        apiRequest<{ unread: number }>('/notifications/unread-count', { token }),
      ]);
      setNotifications(items);
      setUnread(count.unread);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) void loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function markRead(id: string) {
    if (!token) return;
    setBusyId(id);
    setError('');
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH', token });
      await loadNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update notification.');
    } finally {
      setBusyId('');
    }
  }

  const total = notifications.length;
  const readCount = Math.max(total - unread, 0);

  return (
    <AppShell title="Notifications">
      <PageHeader
        eyebrow="NOTIFICATIONS · NOTIFICATION-SERVICE"
        title="Notifications"
        subtitle={`${unread} unread · event-driven in-app notices and Mailpit mock emails.`}
        aside={
          <>
            <span className="hidden font-label-mono text-label-mono text-quiet-ink sm:inline">
              {formatDate(new Date().toISOString())}
            </span>
            <Button variant="secondary" onClick={() => void loadNotifications()}>
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
              Refresh
            </Button>
          </>
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {loading ? (
            <div className="rounded-xl border border-quiet-border bg-warm-surface p-6 font-label-mono text-label-mono text-quiet-ink">
              LOADING NOTIFICATIONS…
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              title="No notifications yet"
              description="Borrowing, returns, fines and reservation events will appear here."
            />
          ) : (
            notifications.map((notification) => {
              const isRead = notification.status === 'READ' || !!notification.readAt;
              return (
                <article
                  key={notification.id}
                  className={`rounded-xl border border-quiet-border bg-warm-surface p-5 shadow-[0_10px_28px_rgba(18,33,27,0.03)] ${
                    isRead ? '' : 'border-l-[3px] border-l-burnt-sienna'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <NotificationIcon type={notification.type} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-label-mono text-label-mono text-burnt-sienna">
                            {notification.type}
                          </span>
                          <span className="text-quiet-ink">—</span>
                          <h2 className="font-section-title text-section-title text-library-ink">
                            {notification.subject}
                          </h2>
                        </div>
                        <p className="mt-2 font-body text-body text-library-ink">
                          {notification.body}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2 font-label-mono text-label-mono text-quiet-ink">
                          <span>{notification.channel}</span>
                          <span>·</span>
                          <span>{notification.status}</span>
                          <span>·</span>
                          <span>{formatDate(notification.createdAt)}</span>
                          {isRead ? <StatusBadge status="READ" /> : null}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {!isRead ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={busyId === notification.id}
                          onClick={() => void markRead(notification.id)}
                          className="whitespace-nowrap"
                        >
                          <CheckCheck className="h-3.5 w-3.5" strokeWidth={2} />
                          {busyId === notification.id ? 'Saving…' : 'Mark read'}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <p className="font-label-mono text-label-mono text-quiet-ink">INBOX SUMMARY</p>
            <div className="mt-4 divide-y divide-quiet-border border-t border-quiet-border">
              <div className="flex items-center justify-between py-3">
                <span className="font-body text-body text-quiet-ink">Unread</span>
                <span className="font-label-mono text-label-mono text-burnt-sienna">
                  {unread} Unread
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="font-body text-body text-quiet-ink">Read</span>
                <span className="font-label-mono text-label-mono text-library-ink">
                  {readCount} Read
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="font-body text-body font-medium text-library-ink">Total</span>
                <span className="font-label-mono text-label-mono text-library-ink">
                  {total} Total
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <p className="font-label-mono text-label-mono text-quiet-ink">CHANNELS</p>
            <div className="mt-4 divide-y divide-quiet-border border-t border-quiet-border">
              <div className="flex items-center justify-between py-3">
                <span className="font-body text-body text-library-ink">In-app · active</span>
                <span className="h-2 w-2 rounded-full bg-success-pine" />
              </div>
              <div className="py-3">
                <p className="font-body text-body text-library-ink">Mock email · Mailpit (dev)</p>
                <p className="mt-1 font-body text-sm text-quiet-ink">
                  Mock delivery only — no real email is sent.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-quiet-border bg-warm-surface p-5">
            <p className="font-label-mono text-label-mono text-quiet-ink">EVENT SOURCES</p>
            <div className="mt-4 divide-y divide-quiet-border border-t border-quiet-border">
              {['loan.overdue', 'fine.paid', 'welcome', 'reservation.ready / fine.assessed'].map(
                (eventName) => (
                  <div key={eventName} className="py-3 font-label-mono text-label-mono text-library-ink">
                    {eventName}
                  </div>
                ),
              )}
            </div>
          </div>
        </aside>
      </section>
    </AppShell>
  );
}
