import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAllVolunteeringEntriesForAdmin } from "@/lib/queries/volunteering";
import { VolunteeringList } from "./volunteering-list";

export default async function VolunteeringAdminPage() {
  const entries = await getAllVolunteeringEntriesForAdmin();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Volunteering</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Volunteering &amp; community work cards. The section itself is shown or hidden from
            Sections.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/admin/volunteering/new">
            <Plus className="h-4 w-4" />
            New entry
          </Link>
        </Button>
      </div>
      <VolunteeringList entries={entries} />
    </div>
  );
}
