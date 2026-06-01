import { useCallback, useEffect, useState } from "react";
import { getChatInboxApi } from "../lib/operationsApi";

const POLL_MS = 20_000;

export function useChat(enabled = true) {
  const [unreadTotal, setUnreadTotal] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!enabled) {
      setUnreadTotal(0);
      return;
    }
    try {
      const payload = await getChatInboxApi();
      setUnreadTotal(payload.unreadTotal ?? 0);
    } catch {
      setUnreadTotal(0);
    }
  }, [enabled]);

  useEffect(() => {
    void refreshUnread();
    if (!enabled) return;
    const timer = window.setInterval(() => void refreshUnread(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [enabled, refreshUnread]);

  return { unreadTotal, refreshUnread };
}
