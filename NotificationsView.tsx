import { useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import {
  NotificationAudience,
  NotificationItem,
  formatTimestamp,
} from '../types/esports';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  readIds: string[];
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
}

export function NotificationsView({
  notifications,
  readIds,
  onMarkAllRead,
  onMarkRead,
}: NotificationsViewProps) {
  const [audienceFilter, setAudienceFilter] = useState<'all_feed' | NotificationAudience>(
    'all_feed'
  );

  const filtered = useMemo(() => {
    if (audienceFilter === 'all_feed') return notifications;
    return notifications.filter(
      (n) => n.audience === audienceFilter || n.audience === 'all'
    );
  }, [notifications, audienceFilter]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.notificationId)).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-green-700 shrink-0" />
            Important Updates &amp; Alerts
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Official room release alerts, result announcements, and legal policy updates from Legend&apos;s eSports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
            {(['all_feed', 'Free Fire MAX'] as const).map((aud) => (
              <button
                key={aud}
                type="button"
                onClick={() => setAudienceFilter(aud)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  audienceFilter === aud
                    ? 'bg-green-500 text-white'
                    : 'text-slate-800 hover:text-slate-900 font-extrabold'
                }`}
              >
                {aud === 'all_feed' ? 'All Alerts' : aud}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[42px] px-4 rounded-xl bg-slate-50 border border-slate-200 hover:border-green-600 text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4 text-green-700" />
              Mark All Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <Bell className="w-9 h-9 text-green-700 mx-auto" />
          <p className="text-sm font-medium text-slate-900">No announcements yet</p>
          <p className="text-xs text-slate-500">
            Super Admin room alerts, tournament drops, and policy notices will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const isUnread = !readIds.includes(n.notificationId);
            return (
              <article
                key={n.notificationId}
                onClick={() => onMarkRead(n.notificationId)}
                className={`bg-white border rounded-2xl p-5 transition-colors cursor-pointer ${
                  isUnread
                    ? 'border-green-200 hover:border-green-600'
                    : 'border-slate-200 hover:border-green-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-semibold ${
                        n.category === 'Policy & Legal'
                          ? 'text-amber-700'
                          : 'text-green-700'
                      }`}
                    >
                      {n.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{n.audience === 'all' ? 'All Players' : n.audience}</span>
                    {isUnread && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-900 font-semibold">Unread</span>
                      </>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {formatTimestamp(n.createdAt)}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">{n.title}</h3>
                <p className="text-sm text-slate-800 mt-1 leading-relaxed">{n.message}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
