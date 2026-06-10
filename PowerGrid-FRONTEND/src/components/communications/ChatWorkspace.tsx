import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import {
  getChatInboxApi,
  getChatThreadApi,
  getMessagingContactsApi,
  markChatThreadReadApi,
  sendChatMessageApi,
  type ChatInboxItem,
  type ChatMessageItem,
} from "../../lib/operationsApi";

import { normalizeRole, roleLabel } from "../../lib/roles";

type ChatWorkspaceProps = {
  variant?: "panel" | "popup";
  incidentReference?: string;
  initialRecipientEmail?: string;
  onInboxChange?: () => void;
};

function contactRoleLabel(role: string) {
  if (!role) return "";
  return roleLabel(normalizeRole(role));
}

export function ChatWorkspace({
  variant = "panel",
  incidentReference,
  initialRecipientEmail,
  onInboxChange,
}: ChatWorkspaceProps) {
  const isPopup = variant === "popup";
  const { user } = useAuth();
  const [inbox, setInbox] = useState<ChatInboxItem[]>([]);
  const [contacts, setContacts] = useState<{ email: string; name: string; role: string }[]>([]);
  const [selectedEmail, setSelectedEmail] = useState(initialRecipientEmail ?? "");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const threadEndRef = useRef<HTMLDivElement>(null);

  const refreshInbox = useCallback(async () => {
    try {
      const [inboxPayload, contactRows] = await Promise.all([getChatInboxApi(), getMessagingContactsApi()]);
      setInbox(inboxPayload.inbox);
      setContacts(
        contactRows.map((row) => ({
          email: row.email.toLowerCase(),
          name: row.name,
          role: row.role,
        })),
      );
      setError("");
      onInboxChange?.();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load messages.");
    } finally {
      setLoadingInbox(false);
    }
  }, [onInboxChange]);

  const loadThread = useCallback(
    async (email: string) => {
      if (!email) {
        setMessages([]);
        return;
      }
      setLoadingThread(true);
      try {
        const payload = await getChatThreadApi(email);
        setMessages(payload.messages);
        await markChatThreadReadApi(email);
        setError("");
        await refreshInbox();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load conversation.");
      } finally {
        setLoadingThread(false);
      }
    },
    [refreshInbox],
  );

  useEffect(() => {
    void refreshInbox();
    const timer = window.setInterval(() => void refreshInbox(), 20_000);
    return () => window.clearInterval(timer);
  }, [refreshInbox]);

  useEffect(() => {
    if (initialRecipientEmail) setSelectedEmail(initialRecipientEmail.toLowerCase());
  }, [initialRecipientEmail]);

  useEffect(() => {
    if (!selectedEmail) return;
    void loadThread(selectedEmail);
    const timer = window.setInterval(() => void loadThread(selectedEmail), 12_000);
    return () => window.clearInterval(timer);
  }, [loadThread, selectedEmail]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectedContact =
    contacts.find((c) => c.email === selectedEmail) ??
    inbox.find((row) => row.contactEmail === selectedEmail) ??
    (selectedEmail ? { email: selectedEmail, name: selectedEmail, role: "" } : null);

  const inboxByEmail = new Map(inbox.map((row) => [row.contactEmail, row]));

  const userList = [...contacts]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((contact) => ({
      ...contact,
      unread: inboxByEmail.get(contact.email)?.unreadCount ?? 0,
      preview: inboxByEmail.get(contact.email)?.lastMessagePreview ?? "",
      lastAt: inboxByEmail.get(contact.email)?.lastMessageAt ?? "",
    }));

  async function handleSend() {
    if (!draft.trim() || !selectedEmail) return;
    setSending(true);
    try {
      const sent = await sendChatMessageApi({
        recipientEmail: selectedEmail,
        content: draft.trim(),
        incidentReference,
      });
      setMessages((current) => [...current, sent]);
      setDraft("");
      setError("");
      await refreshInbox();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Unable to send message.");
    } finally {
      setSending(false);
    }
  }

  const selfEmail = user?.email.toLowerCase() ?? "";
  const showList = isPopup ? !selectedEmail : false;

  function renderUserList() {
    return (
      <div className={isPopup ? "max-h-[16rem] overflow-y-auto" : "max-h-64 flex-1 overflow-y-auto lg:max-h-none"}>
        {loadingInbox ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#005BAA]" />
            Loading contacts...
          </div>
        ) : userList.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-gray-500">No contacts available.</p>
        ) : (
          <ul className="divide-y divide-[#EAF3FC]">
            {userList.map((person) => (
              <li key={person.email}>
                <button
                  type="button"
                  onClick={() => setSelectedEmail(person.email)}
                  className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-[#FFFFFF]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-gray-900">{person.name}</p>
                    <p className="text-[10px] text-gray-500">{contactRoleLabel(person.role) || person.role}</p>
                    {person.preview ? <p className="mt-0.5 truncate text-[11px] text-gray-600">{person.preview}</p> : null}
                  </div>
                  {person.unread > 0 ? (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {person.unread > 9 ? "9+" : person.unread}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  function renderThread() {
    return (
      <>
        <div className={`flex-1 space-y-2 overflow-y-auto p-3 ${isPopup ? "max-h-[14rem]" : ""}`}>
          {loadingThread && messages.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#005BAA]" />
              Loading...
            </div>
          ) : messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-500">No messages yet. Say hello below.</p>
          ) : (
            messages.map((message) => {
              const mine = message.senderEmail === selfEmail;
              return (
                <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-2.5 py-2 text-xs ${
                      mine
                        ? "rounded-br-md bg-[#005BAA] text-white"
                        : "rounded-bl-md border border-gray-100 bg-[#FFFFFF] text-gray-800"
                    }`}
                  >
                    {!mine ? <p className="mb-0.5 text-[10px] font-semibold text-[#005BAA]">{message.senderName}</p> : null}
                    <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    <p className={`mt-0.5 text-[10px] ${mine ? "text-blue-100" : "text-gray-500"}`}>
                      {message.createdAt}
                      {message.incidentReference ? ` | ${message.incidentReference}` : ""}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={threadEndRef} />
        </div>

        {error ? <p className="px-3 text-[11px] font-medium text-red-600">{error}</p> : null}

        <div className="border-t border-gray-100 p-2">
          <div className="flex gap-1.5">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void handleSend();
                }
              }}
              disabled={!selectedEmail || sending}
              placeholder="Type a message..."
              className="min-h-[2.25rem] flex-1 resize-none rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-800 disabled:bg-gray-50"
              rows={2}
            />
            <button
              type="button"
              disabled={!selectedEmail || sending || !draft.trim()}
              onClick={() => void handleSend()}
              className="inline-flex h-[2.25rem] w-9 shrink-0 items-center justify-center rounded-lg bg-[#005BAA] text-white disabled:opacity-60"
              aria-label="Send message"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (isPopup) {
    return (
      <div className="flex flex-col">
        {showList ? (
          <>
            <p className="border-b border-[#EAF3FC] px-3 py-2 text-[10px] text-gray-500">Pick someone to message</p>
            {renderUserList()}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 border-b border-gray-100 bg-[#FFFFFF] px-2 py-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedEmail("");
                  setMessages([]);
                }}
                className="rounded-md p-1 text-[#005BAA] hover:bg-white"
                aria-label="Back to contacts"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-gray-900">{selectedContact?.name}</p>
                <p className="truncate text-[10px] text-gray-500">{contactRoleLabel(selectedContact?.role ?? "")}</p>
              </div>
            </div>
            {renderThread()}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid min-h-[22rem] overflow-hidden rounded-xl border border-gray-100 bg-white lg:grid-cols-[minmax(12rem,16rem)_1fr]">
      <aside className="flex flex-col border-b border-gray-100 lg:border-b-0 lg:border-r">
        <div className="border-b border-gray-100 bg-[#FFFFFF] px-3 py-2.5">
          <p className="text-xs font-semibold text-gray-900">Contacts</p>
          <p className="text-[10px] text-gray-500">Select a person to chat</p>
        </div>
        {renderUserList()}
      </aside>

      <section className="flex min-h-[18rem] flex-col">
        <div className="flex items-center gap-2 border-b border-gray-100 bg-[#FFFFFF] px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-gray-900">
              {selectedContact ? selectedContact.name : "Select a contact"}
            </p>
            <p className="truncate text-[10px] text-gray-500">
              {selectedContact
                ? `${contactRoleLabel(selectedContact.role) || selectedContact.role}`
                : "Choose from the list"}
            </p>
          </div>
        </div>
        {!selectedEmail ? (
          <p className="flex flex-1 items-center justify-center text-sm text-gray-500">Select a person to open their chat.</p>
        ) : (
          renderThread()
        )}
      </section>
    </div>
  );
}
