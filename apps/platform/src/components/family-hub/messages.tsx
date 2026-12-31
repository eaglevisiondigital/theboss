import Link from "next/link";
import type { CommunicationData } from "@/lib/communications/contracts";

// The inbox belongs to the signed-in adult. Household membership by itself
// never authorizes another person's conversation.
export function FamilyMessages({ data }: { data: CommunicationData }) {
  const threads = data.threads.filter(thread =>
    thread.kind === "team_chat" || thread.kind === "group"
  ).slice(0, 5);
  if (!threads.length && !data.unavailable) return null;
  return <section className="admin-section" aria-labelledby="family-messages">
    <h2 id="family-messages">Your team and group messages</h2>
    {data.unavailable ? <p role="status">Messages are temporarily unavailable.</p> :
      <ul>{threads.map(thread => {
        const params = new URLSearchParams({ org: thread.organization_id, thread: thread.id });
        if (thread.scope_type === "team" && thread.scope_id) params.set("team", thread.scope_id);
        return <li key={thread.id}>
          <Link href={`/app/messages?${params}`}>{thread.title}</Link>
          {thread.unread_count > 0 && <span> · {thread.unread_count} unread</span>}
        </li>;
      })}</ul>}
    <Link href="/app/messages">Open messages</Link>
  </section>;
}
