import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./useAuth";
import {
  fetchAppNotifications,
  loadReadNotificationIds,
  saveReadNotificationIds,
  type AppNotification,
} from "../lib/appNotifications";

const POLL_MS = 30_000;

export function useNotifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState<Set<string>>(() => (user ? loadReadNotificationIds(user.email) : new Set()));

  useEffect(() => {
    if (user) setReadIds(loadReadNotificationIds(user.email));
  }, [user?.email]);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      setItems(await fetchAppNotifications(user));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const unreadCount = useMemo(() => items.filter((item) => !readIds.has(item.id)).length, [items, readIds]);

  const markRead = useCallback(
    (id: string) => {
      if (!user) return;
      setReadIds((current) => {
        const next = new Set(current);
        next.add(id);
        saveReadNotificationIds(user.email, next);
        return next;
      });
    },
    [user],
  );

  const markAllRead = useCallback(() => {
    if (!user) return;
    const next = new Set(items.map((item) => item.id));
    setReadIds(next);
    saveReadNotificationIds(user.email, next);
  }, [items, user]);

  return {
    items,
    unreadCount,
    loading,
    readIds,
    markRead,
    markAllRead,
    refresh,
  };
}
