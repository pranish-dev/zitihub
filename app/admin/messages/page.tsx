import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  resolveContactMessageAction,
  deleteContactMessageAction,
} from "@/server/actions/admin";
import { formatDate } from "@/lib/utils";

export default async function AdminMessagesPage() {
  const messages = await db.contactMessage.findMany({
    orderBy: [{ isResolved: "asc" }, { createdAt: "desc" }],
    take: 200,
  });

  const unresolved = messages.filter((m) => !m.isResolved).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Contact inbox</h1>
        <Badge tone={unresolved > 0 ? "warning" : "outline"}>
          {unresolved} unread
        </Badge>
      </div>

      {messages.length === 0 && (
        <Card className="p-10 text-center text-muted-foreground">
          No messages yet.
        </Card>
      )}

      {messages.map((m) => (
        <Card key={m.id} className={`p-5 ${m.isResolved ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{m.subject}</span>
                {!m.isResolved && <Badge tone="info">New</Badge>}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {m.name} &lt;{m.email}&gt; · {formatDate(m.createdAt)}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
                {m.message}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <form action={resolveContactMessageAction}>
                <input type="hidden" name="id" value={m.id} />
                <button
                  type="submit"
                  className="cursor-pointer rounded-md border px-2.5 py-1 text-xs hover:bg-secondary"
                >
                  {m.isResolved ? "Mark unread" : "Mark resolved"}
                </button>
              </form>
              <form action={deleteContactMessageAction}>
                <input type="hidden" name="id" value={m.id} />
                <button
                  type="submit"
                  className="cursor-pointer rounded-md border border-destructive/40 px-2.5 py-1 text-xs text-destructive hover:bg-secondary"
                >
                  Delete
                </button>
              </form>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
