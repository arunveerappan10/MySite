"use client";

import Link from "next/link";
import { HeartHandshake, Pencil } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { PublishToggle } from "@/components/admin/publish-toggle";
import { SortableList } from "@/components/admin/sortable-list";
import { Button } from "@/components/ui/button";
import { useAdminCollection } from "@/lib/hooks/use-admin-collection";
import type { VolunteeringEntryRow } from "@/lib/types";
import {
  deleteVolunteeringEntry,
  reorderVolunteeringEntries,
  toggleVolunteeringEntryPublish,
} from "./actions";

export function VolunteeringList({ entries }: { entries: VolunteeringEntryRow[] }) {
  const { items, reorder, togglePublish, remove } = useAdminCollection({
    initialItems: entries,
    reorderAction: reorderVolunteeringEntries,
    toggleAction: toggleVolunteeringEntryPublish,
    deleteAction: deleteVolunteeringEntry,
  });

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No volunteering entries yet.</p>;
  }

  return (
    <SortableList
      id="volunteering-reorder"
      items={items}
      getId={(item) => item.id}
      itemLabel={(item) => `${item.role} at ${item.organization}`}
      onReorder={reorder}
      renderItem={(item) => (
        <div className="flex items-center gap-4">
          <HeartHandshake className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {item.role} · {item.organization}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {item.cause} · {item.period_label}
            </p>
          </div>
          <PublishToggle
            id={item.id}
            checked={item.is_published}
            onCheckedChange={(checked) => togglePublish(item.id, checked)}
          />
          <Button
            asChild
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${item.role} at ${item.organization}`}
          >
            <Link href={`/admin/volunteering/${item.id}/edit`}>
              <Pencil className="h-4 w-4" />
            </Link>
          </Button>
          <DeleteConfirmDialog
            itemLabel={`${item.role} at ${item.organization}`}
            onConfirm={() => remove(item.id)}
          />
        </div>
      )}
    />
  );
}
