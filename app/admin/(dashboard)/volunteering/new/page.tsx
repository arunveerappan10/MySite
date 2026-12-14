import { VolunteeringForm } from "../volunteering-form";

export default function NewVolunteeringEntryPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">New volunteering entry</h1>
      <VolunteeringForm />
    </div>
  );
}
