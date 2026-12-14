import { notFound } from "next/navigation";
import { getVolunteeringEntryByIdForAdmin } from "@/lib/queries/volunteering";
import { VolunteeringForm } from "../../volunteering-form";

export default async function EditVolunteeringEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const entry = await getVolunteeringEntryByIdForAdmin(id);
  if (!entry) notFound();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">Edit volunteering entry</h1>
      <VolunteeringForm entry={entry} />
    </div>
  );
}
