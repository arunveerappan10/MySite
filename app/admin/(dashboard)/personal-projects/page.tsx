import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAllPersonalProjectsForAdmin } from "@/lib/queries/personal-projects";
import { PersonalProjectList } from "./personal-project-list";

export default async function PersonalProjectsAdminPage() {
  const projects = await getAllPersonalProjectsForAdmin();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Personal projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Hackathon and personal builds for the Projects &amp; Hackathons section. Client case
            studies belong in Projects. The section itself is shown or hidden from Sections.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/admin/personal-projects/new">
            <Plus className="h-4 w-4" />
            New project
          </Link>
        </Button>
      </div>
      <PersonalProjectList projects={projects} />
    </div>
  );
}
