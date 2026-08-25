import Link from "next/link";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  setUserBadgeAction,
  setUserRoleAction,
  toggleSuspendUserAction,
} from "@/server/actions/admin";
import { formatDate, BADGE_LABELS } from "@/lib/utils";

export default async function AdminUsersPage() {
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      role: true,
      badge: true,
      isSuspended: true,
      suspendReason: true,
      createdAt: true,
      _count: { select: { roms: true } },
    },
  });

  return (
    <div className="space-y-4">
      {users.map((user) => (
        <Card key={user.id} className="p-5">
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/maintainers/${user.username}`} className="font-semibold hover:text-primary">
                  {user.displayName}
                </Link>
                <span className="text-sm text-muted-foreground">@{user.username}</span>
                <Badge tone={user.role === "ADMIN" ? "default" : user.role === "MAINTAINER" ? "info" : "outline"}>
                  {user.role === "USER" ? "Pending approval" : user.role}
                </Badge>
                {user.isSuspended && <Badge tone="danger">Suspended</Badge>}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {user.email} · joined {formatDate(user.createdAt)} · {user._count.roms} ROM(s)
                {user.suspendReason ? ` · reason: ${user.suspendReason}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user.role !== "ADMIN" && (
                <form action={setUserRoleAction} className="flex items-center gap-1.5">
                  <input type="hidden" name="userId" value={user.id} />
                  <select
                    name="role"
                    defaultValue={user.role}
                    aria-label={`Role for ${user.displayName}`}
                    className="h-8 rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="USER">Pending (user)</option>
                    <option value="MAINTAINER">Maintainer</option>
                  </select>
                  <button type="submit" className="cursor-pointer rounded-md border px-2.5 py-1 text-xs hover:bg-secondary">
                    Set role
                  </button>
                </form>
              )}

              <form action={setUserBadgeAction} className="flex items-center gap-1.5">
                <input type="hidden" name="userId" value={user.id} />
                <select
                  name="badge"
                  defaultValue={user.badge}
                  aria-label={`Badge for ${user.displayName}`}
                  className="h-8 rounded-md border bg-background px-2 text-xs"
                >
                  {Object.entries(BADGE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <button type="submit" className="cursor-pointer rounded-md border px-2.5 py-1 text-xs hover:bg-secondary">
                  Set badge
                </button>
              </form>

              {user.role !== "ADMIN" && (
                <form action={toggleSuspendUserAction} className="flex items-center gap-1.5">
                  <input type="hidden" name="userId" value={user.id} />
                  {!user.isSuspended && (
                    <input
                      name="reason"
                      placeholder="reason"
                      maxLength={500}
                      aria-label="Suspension reason"
                      className="h-8 w-36 rounded-md border bg-background px-2 text-xs"
                    />
                  )}
                  <button
                    type="submit"
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs hover:bg-secondary ${
                      user.isSuspended ? "" : "border-destructive/40 text-destructive"
                    }`}
                  >
                    {user.isSuspended ? "Unsuspend" : "Suspend"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
