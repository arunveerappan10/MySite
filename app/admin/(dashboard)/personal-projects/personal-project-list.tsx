"use client";

import Link from "next/link";
import { Pencil, Rocket } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { PublishToggle } from "@/components/admin/publish-toggle";
import { SortableList } from "@/components/admin/sortable-list";
import { Button } from "@/components/ui/button";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { useAdminCollection } from "@/lib/hooks/use-admin-collection";
import type { PersonalProjectRow } from "@/lib/types";
import {
  deletePersonalProject,
  reorderPersonalProjects,
  togglePersonalProjectPublish,
} from "./actions";

export function PersonalProjectList({ projects }: { projects: PersonalProjectRow[] }) {
  const { items, reorder, togglePublish, remove } = useAdminCollection({
    initialItems: projects,
    reorderAction: reorderPersonalProjects,
    toggleAction: togglePersonalProjectPublish,
    deleteAction: deletePersonalProject,
  });

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No personal projects yet.</p>;
  }

  return (
    <SortableList
      id="personal-projects-reorder"
      items={items}
      getId={(item) => item.id}
      itemLabel={(item) => item.title}
      onReorder={reorder}
      renderItem={(item) => (
        <div className="flex items-center gap-4">
          <Rocket className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {PROJECT_TYPE_LABELS[item.project_type]} · {item.date_label} · /projects/{item.slug}
            </p>
          </div>
          <PublishToggle
            id={item.id}
            checked={item.is_published}
            onCheckedChange={(checked) => togglePublish(item.id, checked)}
          />
          <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit ${item.title}`}>
            <Link href={`/admin/personal-projects/${item.id}/edit`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
          <DeleteConfirmDialog itemLabel={item.title} onConfirm={() => remove(item.id)} />
        </div>
      )}
    />
  );
}
