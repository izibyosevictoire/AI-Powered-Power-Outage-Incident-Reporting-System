import { useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { ChatWorkspace } from "../communications/ChatWorkspace";
import { useChat } from "../../hooks/useChat";

export function ChatLauncher() {
  const { unreadTotal, refreshUnread } = useChat();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={unreadTotal > 0 ? `Chat, ${unreadTotal} unread messages` : "Chat"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`group relative flex h-9 items-center overflow-visible rounded-md border border-blue-200 bg-white pl-2 text-[#005BAA] transition-[max-width,padding] duration-200 ease-out ${
          open ? "max-w-[5.5rem] pr-3" : "max-w-[2.25rem] pr-2 hover:max-w-[5.5rem] hover:pr-3"
        }`}
      >
        <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
        <span
          className={`ml-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-200 ${
            open
              ? "ml-1.5 max-w-[2.5rem] opacity-100"
              : "max-w-0 opacity-0 group-hover:ml-1.5 group-hover:max-w-[2.5rem] group-hover:opacity-100"
          }`}
        >
          Chat
        </span>
        {unreadTotal > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadTotal > 9 ? "9+" : unreadTotal}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[min(100vw-1.5rem,22rem)] overflow-hidden rounded-xl border border-blue-100 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-blue-100 bg-[#F8FBFF] px-3 py-2">
            <p className="text-xs font-semibold text-[#003F7D]">Messages</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-gray-500 hover:bg-white hover:text-[#005BAA]"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ChatWorkspace variant="popup" onInboxChange={() => void refreshUnread()} />
        </div>
      ) : null}
    </div>
  );
}
