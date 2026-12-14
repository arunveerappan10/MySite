import { notFound } from "next/navigation";
import { getPersonalProjectByIdForAdmin } from "@/lib/queries/personal-projects";
import { PersonalProjectForm } from "../../personal-project-form";

export default async function EditPersonalProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getPersonalProjectByIdForAdmin(id);
  if (!project) notFound();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">Edit personal project</h1>
      <PersonalProjectForm project={project} />
    </div>
  );
}
