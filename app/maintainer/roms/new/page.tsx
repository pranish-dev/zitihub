import { requireUser } from "@/lib/auth-guards";
import { getActiveDevices } from "@/server/queries";
import { RomCreateForm } from "@/components/maintainer/rom-forms";

export default async function NewRomPage() {
  await requireUser();
  const devices = await getActiveDevices();

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="text-lg font-semibold">Create a new ROM listing</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Start with the basics — you can complete the rest after the draft is created.
      </p>
      <div className="mt-6 rounded-lg border bg-card p-6">
        <RomCreateForm
          devices={devices.map((d) => ({ id: d.id, name: d.name, codename: d.codename }))}
        />
      </div>
    </div>
  );
}
