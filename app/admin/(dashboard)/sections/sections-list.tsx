"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { zodResolver } from "@hookform/resolvers/zod";
import { GripVertical, Pencil } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PublishToggle } from "@/components/admin/publish-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SECTION_PAGES } from "@/lib/constants";
import type { SectionItemCounts } from "@/lib/queries/sections";
import type { SectionRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { sectionEditSchema, type SectionEditInput } from "@/lib/validations/sections";
import { reorderSections, toggleSectionPublish, updateSectionCopy } from "./actions";

export function SectionsList({
  sections,
  itemCounts,
}: {
  sections: SectionRow[];
  itemCounts: SectionItemCounts;
}) {
  const [items, setItems] = useState(sections);
  const [editing, setEditing] = useState<SectionRow | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((s) => s.id === active.id);
    const newIndex = items.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(items, oldIndex, newIndex);
    const previous = items;
    setItems(reordered);

    const order = reordered.map((s, index) => ({ id: s.id, position: (index + 1) * 10 }));
    const result = await reorderSections(order);
    if (result.error) {
      toast.error(result.error);
      setItems(previous);
    } else {
      setItems(reordered.map((s, index) => ({ ...s, position: order[index].position })));
      toast.success("Order saved");
    }
  }

  async function handleTogglePublish(id: string, isPublished: boolean) {
    const previous = items;
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, is_published: isPublished } : s)));

    const result = await toggleSectionPublish(id, isPublished);
    if (result.error) {
      toast.error(result.error);
      setItems(previous);
    } else {
      toast.success(isPublished ? "Section shown" : "Section hidden");
    }
  }

  function handleSaved(updated: SectionEditInput) {
    setItems((prev) =>
      prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)),
    );
    setEditing(null);
  }

  return (
    <>
      <DndContext
        id="sections-reorder"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {items.map((section) => (
              <SortableRow
                key={section.id}
                section={section}
                onEdit={() => setEditing(section)}
                onTogglePublish={(checked) => handleTogglePublish(section.id, checked)}
                itemCount={itemCounts[section.key]}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <EditSectionDialog
        section={editing}
        onOpenChange={(open) => !open && setEditing(null)}
        onSaved={handleSaved}
      />
    </>
  );
}

function SortableRow({
  section,
  onEdit,
  onTogglePublish,
  itemCount,
}: {
  section: SectionRow;
  onEdit: () => void;
  onTogglePublish: (checked: boolean) => void;
  /** Undefined for about/contact, which render from singletons and are never empty. */
  itemCount?: number;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 bg-card/40 px-4 py-3 transition-opacity",
        !section.is_published && "opacity-55",
      )}
    >
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
        aria-label={`Reorder ${section.key} section`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
            {section.key}
          </span>
          {section.nav_label && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
              nav: {section.nav_label}
            </span>
          )}
          {SECTION_PAGES[section.key] && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
              own page: {SECTION_PAGES[section.key]}
            </span>
          )}
          {section.is_published && itemCount === 0 && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
              Empty — nothing to show yet
            </span>
          )}
        </div>
        <p className="truncate text-sm font-medium">{section.heading || "(no heading set)"}</p>
        {section.is_published && itemCount === 0 && (
          <p className="truncate text-xs text-amber-600 dark:text-amber-400">
            This section stays off the page until you add an item under {section.key} in the
            sidebar.
          </p>
        )}
        {section.eyebrow && (
          <p className="truncate text-xs text-muted-foreground">{section.eyebrow}</p>
        )}
      </div>
      <PublishToggle
        id={section.id}
        checked={section.is_published}
        onCheckedChange={onTogglePublish}
        labels={{ on: "Shown", off: "Hidden" }}
      />
      <Button type="button" variant="ghost" size="sm" onClick={onEdit} className="gap-1.5 shrink-0">
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </Button>
    </li>
  );
}

function EditSectionDialog({
  section,
  onOpenChange,
  onSaved,
}: {
  section: SectionRow | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (updated: SectionEditInput) => void;
}) {
  return (
    <Dialog open={!!section} onOpenChange={onOpenChange}>
      <DialogContent>
        {section && (
          <EditSectionForm section={section} onSaved={onSaved} onCancel={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditSectionForm({
  section,
  onSaved,
  onCancel,
}: {
  section: SectionRow;
  onSaved: (updated: SectionEditInput) => void;
  onCancel: () => void;
}) {
  const form = useForm<SectionEditInput>({
    resolver: zodResolver(sectionEditSchema),
    defaultValues: {
      id: section.id,
      eyebrow: section.eyebrow,
      heading: section.heading,
      nav_label: section.nav_label,
    },
  });

  async function onSubmit(data: SectionEditInput) {
    const result = await updateSectionCopy(data);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Section updated");
      onSaved(data);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <DialogHeader>
          <DialogTitle className="font-mono text-sm uppercase tracking-wide">
            {section.key}
          </DialogTitle>
        </DialogHeader>
        <FormField
          control={form.control}
          name="eyebrow"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Eyebrow</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="heading"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Heading (use {"{{word}}"} to italicize/accent a word)</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="nav_label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nav label (blank = not shown in nav)</FormLabel>
              <FormControl>
                <Input {...field} value={field.value ?? ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
