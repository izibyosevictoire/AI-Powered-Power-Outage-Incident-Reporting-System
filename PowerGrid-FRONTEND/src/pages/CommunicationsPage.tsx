import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { ChatWorkspace } from "../components/communications/ChatWorkspace";
import { useAuth } from "../hooks/useAuth";

export function CommunicationsPage() {
  const { user } = useAuth();

  const subtitle =
    user?.role === "customer"
      ? "Chat with PowerGrid support about your outages and reports."
      : "Send direct messages to customers, technicians, and supervisors.";

  return (
    <div className="space-y-6">
      <PageHeader title="Messages" subtitle={subtitle} />

      <SurfaceCard title="Chat" subtitle="Select a contact, type your message, and it appears in their inbox.">
        <ChatWorkspace />
      </SurfaceCard>
    </div>
  );
}
