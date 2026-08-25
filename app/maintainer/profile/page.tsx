import { requireUser } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { ProfileForms } from "@/components/maintainer/profile-forms";

export default async function MaintainerProfilePage() {
  const sessionUser = await requireUser();
  const user = await db.user.findUniqueOrThrow({
    where: { id: sessionUser.id },
    select: {
      displayName: true,
      bio: true,
      website: true,
      github: true,
      telegram: true,
      discord: true,
      badge: true,
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-lg border bg-secondary/50 p-4 text-sm">
        Badge: <strong>{user.badge.replace(/_/g, " ").toLowerCase()}</strong> — badges are
        assigned by moderators after review.
      </div>
      <ProfileForms defaults={user} />
    </div>
  );
}
