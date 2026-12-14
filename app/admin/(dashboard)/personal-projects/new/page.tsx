import { PersonalProjectForm } from "../personal-project-form";

export default function NewPersonalProjectPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">New personal project</h1>
      <PersonalProjectForm />
    </div>
  );
}
