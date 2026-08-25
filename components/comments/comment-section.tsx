import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-guards";
import { CommentForm, DeleteCommentButton } from "./comment-form";
import { formatDate } from "@/lib/utils";

type CommentRow = {
  id: string;
  body: string;
  createdAt: Date;
  userId: string;
  user: { username: string; displayName: string; role: string };
};

export async function CommentSection({ romId }: { romId: string }) {
  const [topLevel, replies, user] = await Promise.all([
    db.comment.findMany({
      where: { romId, isHidden: false, parentId: null },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { username: true, displayName: true, role: true } } },
      take: 50,
    }),
    db.comment.findMany({
      where: { romId, isHidden: false, parentId: { not: null } },
      orderBy: { createdAt: "asc" },
      include: { user: { select: { username: true, displayName: true, role: true } } },
    }),
    getCurrentUser(),
  ]);

  const repliesByParent = new Map<string, CommentRow[]>();
  for (const r of replies) {
    const pid = r.parentId!;
    if (!repliesByParent.has(pid)) repliesByParent.set(pid, []);
    repliesByParent.get(pid)!.push(r as CommentRow);
  }

  return (
    <div className="space-y-6">
      {user && user.role !== "USER" ? (
        <CommentForm romId={romId} />
      ) : (
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          <Link href="/login" className="text-primary hover:underline">
            Log in
          </Link>{" "}
          to join the discussion. Be respectful — spam and abuse are moderated.
        </p>
      )}

      {topLevel.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <MessageSquare className="size-4" /> No comments yet. Start the discussion!
        </p>
      ) : (
        <div className="space-y-5">
          {topLevel.map((c) => (
            <CommentItem
              key={c.id}
              comment={c as CommentRow}
              replies={repliesByParent.get(c.id) ?? []}
              userId={user?.id}
              isAdmin={user?.role === "ADMIN"}
              romId={romId}
              canReply={!!user && user.role !== "USER"}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  replies,
  userId,
  isAdmin,
  romId,
  canReply,
}: {
  comment: CommentRow;
  replies: CommentRow[];
  userId?: string;
  isAdmin?: boolean;
  romId: string;
  canReply: boolean;
}) {
  const own = userId === comment.userId;

  return (
    <article>
      <div className="rounded-lg border bg-card p-4">
        <header className="flex flex-wrap items-center gap-2 text-sm">
          <Link href={`/maintainers/${comment.user.username}`} className="font-medium hover:text-primary">
            {comment.user.displayName}
          </Link>
          <span className="text-muted-foreground">@{comment.user.username}</span>
          {comment.user.role === "ADMIN" && (
            <span className="rounded-full bg-primary/15 px-1.5 text-xs text-primary">admin</span>
          )}
          <time className="text-xs text-muted-foreground" dateTime={comment.createdAt.toISOString()}>
            {formatDate(comment.createdAt)}
          </time>
          {(isAdmin || own) && <DeleteCommentButton commentId={comment.id} />}
        </header>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
          {comment.body}
        </p>

        {canReply && (
          <details className="mt-3">
            <summary className="cursor-pointer select-none text-xs text-muted-foreground hover:text-foreground">
              Reply
            </summary>
            <div className="mt-3">
              <CommentForm romId={romId} parentId={comment.id} compact />
            </div>
          </details>
        )}
      </div>

      {replies.length > 0 && (
        <div className="ml-6 mt-3 space-y-3 border-l pl-4">
          {replies.map((r) => (
            <div key={r.id} className="rounded-lg border bg-card p-4">
              <header className="flex flex-wrap items-center gap-2 text-sm">
                <Link href={`/maintainers/${r.user.username}`} className="font-medium hover:text-primary">
                  {r.user.displayName}
                </Link>
                <time className="text-xs text-muted-foreground" dateTime={r.createdAt.toISOString()}>
                  {formatDate(r.createdAt)}
                </time>
                {(isAdmin || userId === r.userId) && (
                  <DeleteCommentButton commentId={r.id} />
                )}
              </header>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">
                {r.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
