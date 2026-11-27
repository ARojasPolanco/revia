'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Bell, Loader2 } from 'lucide-react';
import { EASE_OUT } from './Motion';
import { ApiError, apiFetch } from '@/lib/api';
import {
  broadcastNotificationsChanged,
  NOTIFICATIONS_CHANGED_EVENT,
  notificationHref,
  type NotificationItem,
} from '@/lib/notifications';

const PREVIEW_LIMIT = 6;
const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

interface NotificationsResponse {
  notifications: NotificationItem[];
  unreadCount: number;
}

export function NotificationMenu() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const refreshUnread = useCallback(async () => {
    try {
      const data = await apiFetch<NotificationsResponse>('/notifications?limit=1');
      setUnreadCount(data.unreadCount);
    } catch {
      // El contador se actualiza la próxima vez que se abra el panel.
    }
  }, []);

  const loadPreview = useCallback(
    async ({ markRead = false }: { markRead?: boolean } = {}) => {
      setLoading(true);
      setError(null);

      try {
        const data = await apiFetch<NotificationsResponse>(`/notifications?limit=${PREVIEW_LIMIT}`);
        const shouldMarkRead = markRead && data.unreadCount > 0;
        const now = new Date().toISOString();

        setNotifications(
          shouldMarkRead
            ? data.notifications.map((item) => (item.readAt ? item : { ...item, readAt: now }))
            : data.notifications
        );
        setUnreadCount(shouldMarkRead ? 0 : data.unreadCount);

        if (shouldMarkRead) {
          void apiFetch('/notifications/read-all', { method: 'POST' })
            .then(() => broadcastNotificationsChanged())
            .catch(() => {
              void refreshUnread();
            });
        }
      } catch (caught) {
        setError(
          caught instanceof ApiError ? caught.message : 'No se pudieron cargar las notificaciones'
        );
      } finally {
        setLoading(false);
      }
    },
    [refreshUnread]
  );

  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    function onChange() {
      void loadPreview();
    }

    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);

    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
  }, [loadPreview]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onPointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      const now = new Date().toISOString();

      setNotifications((current) =>
        current.map((item) => (item.readAt ? item : { ...item, readAt: now }))
      );
      setUnreadCount(0);
      void loadPreview({ markRead: true });
    }

    setOpen((value) => !value);
  }

  function handleNotificationClick(notification: NotificationItem) {
    setOpen(false);

    if (notification.readAt) {
      return;
    }

    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item
      )
    );
    setUnreadCount((count) => Math.max(0, count - 1));
    void apiFetch(`/notifications/${notification.id}/read`, { method: 'POST' }).catch(() => {
      void refreshUnread();
    });
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-controls="notification-panel"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unreadCount > 0 ? `Notificaciones, ${unreadCount} sin leer` : 'Notificaciones'}
        className="relative rounded-xl border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 sm:p-2"
        title="Notificaciones"
        type="button"
        onClick={toggle}
      >
        <Bell className="h-5 w-5" strokeWidth={1.75} />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C9933B] px-1 text-[10px] font-bold leading-none text-[#2C2110]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="absolute -right-11 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] origin-top-right overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            id="notification-panel"
            initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            role="region"
            aria-label="Últimas notificaciones"
            transition={{ duration: reduceMotion ? 0 : 0.16, ease: EASE_OUT }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
              <p className="text-sm font-bold text-neutral-900">Notificaciones</p>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                  {unreadCount} sin leer
                </span>
              ) : null}
            </div>

            <div className="max-h-[min(24rem,60vh)] overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <div aria-label="Cargando notificaciones" className="flex flex-col gap-3 p-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div className="h-12 animate-pulse rounded-lg bg-neutral-100" key={index} />
                  ))}
                </div>
              ) : null}

              {error ? (
                <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                  <p className="text-xs text-red-700">{error}</p>
                  <button
                    className="text-xs font-semibold text-teal-700 underline"
                    type="button"
                    onClick={() => void loadPreview()}
                  >
                    Reintentar
                  </button>
                </div>
              ) : null}

              {!loading && !error && notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-neutral-500">
                  No tenés notificaciones.
                </p>
              ) : null}

              {notifications.length > 0 ? (
                <ul className="divide-y divide-neutral-100">
                  {notifications.map((notification) => (
                    <li key={notification.id}>
                      <Link
                        className={`flex gap-2 px-4 py-3 transition-colors hover:bg-neutral-50 ${
                          notification.readAt ? '' : 'bg-teal-50/40'
                        }`}
                        href={notificationHref(notification)}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            notification.readAt ? 'bg-neutral-200' : 'bg-teal-600'
                          }`}
                        />
                        <span className="min-w-0">
                          <span
                            className={`block truncate text-xs font-bold ${
                              notification.readAt ? 'text-neutral-800' : 'text-neutral-950'
                            }`}
                          >
                            {notification.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-neutral-600">
                            {notification.body}
                          </span>
                          <span className="mt-1 block text-[10px] font-medium text-neutral-400">
                            {dateFormatter.format(new Date(notification.createdAt))}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}

              {loading && notifications.length > 0 ? (
                <p className="flex items-center justify-center gap-1.5 py-2 text-[11px] text-neutral-400">
                  <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                  Actualizando.
                </p>
              ) : null}
            </div>

            <div className="border-t border-neutral-100 p-2">
              <Link
                className="flex min-h-10 items-center justify-center gap-1 rounded-xl text-xs font-bold text-teal-800 hover:bg-teal-50"
                href="/notificaciones"
                onClick={() => setOpen(false)}
              >
                Ver todas
                <ArrowRight aria-hidden="true" size={14} />
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
