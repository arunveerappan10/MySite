"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { KeyValueArrayEditor } from "@/components/admin/array-field-editor";
import { ImageUploadField } from "@/components/admin/image-upload-field";
import { PhotoGalleryField } from "@/components/admin/photo-gallery-field";
import { ProofUploadField } from "@/components/admin/proof-upload-field";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { VolunteeringEntryRow } from "@/lib/types";
import {
  MAX_VOLUNTEERING_PHOTOS,
  volunteeringEntrySchema,
  type VolunteeringEntryInput,
} from "@/lib/validations/volunteering";
import { createVolunteeringEntry, updateVolunteeringEntry } from "./actions";

export function VolunteeringForm({ entry }: { entry?: VolunteeringEntryRow }) {
  const router = useRouter();
  const isEditing = !!entry;
  const [recordId] = useState(() => entry?.id ?? crypto.randomUUID());

  const form = useForm<VolunteeringEntryInput>({
    resolver: zodResolver(volunteeringEntrySchema),
    defaultValues: {
      organization: entry?.organization ?? "",
      role: entry?.role ?? "",
      cause: entry?.cause ?? "",
      period_label: entry?.period_label ?? "",
      description: entry?.description ?? "",
      location: entry?.location ?? null,
      highlights: entry?.highlights ?? [],
      image_url: entry?.image_url ?? null,
      photos: entry?.photos ?? [],
      photos_locked: entry?.photos_locked ?? false,
      proof_url: entry?.proof_url ?? null,
      link_url: entry?.link_url ?? null,
    },
  });

  async function onSubmit(data: VolunteeringEntryInput) {
    const result = isEditing
      ? await updateVolunteeringEntry(
          recordId,
          data,
          entry.image_url,
          entry.proof_url,
          entry.photos,
        )
      : await createVolunteeringEntry(recordId, data);

    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(isEditing ? "Volunteering entry updated" : "Volunteering entry created");
    router.push("/admin/volunteering");
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-2xl space-y-6">
        <FormField
          control={form.control}
          name="image_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cover image or logo (optional)</FormLabel>
              <FormControl>
                <ImageUploadField
                  value={field.value}
                  onChange={field.onChange}
                  collection="volunteering"
                  recordId={recordId}
                />
              </FormControl>
              <FormDescription>
                One image shown beside the entry. Event photos go in Photos, below.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="organization"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Organisation</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Cognizant Outreach" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Volunteer" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="cause"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cause</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Education" />
              </FormControl>
              <FormDescription>
                One or two words, shown as a tag &mdash; Education, Environment, Health.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="period_label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Period (free text, e.g. &ldquo;Jan 2025 — Present&rdquo;)</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Location (optional)</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value || null)}
                  placeholder="Chennai, or Remote"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={4} {...field} />
              </FormControl>
              <FormDescription>What you did and why it mattered, in two or three lines.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div>
          <FormLabel>Impact figures (optional, up to 4)</FormLabel>
          <p className="mt-1 text-sm text-muted-foreground">
            A short label and value each &mdash; &ldquo;Hours&rdquo; / &ldquo;40+&rdquo;,
            &ldquo;Students mentored&rdquo; / &ldquo;25&rdquo;.
          </p>
          <div className="mt-2">
            <KeyValueArrayEditor name="highlights" maxItems={4} />
          </div>
          {form.formState.errors.highlights?.message && (
            <p className="mt-2 text-sm text-destructive">{form.formState.errors.highlights.message}</p>
          )}
        </div>
        <FormField
          control={form.control}
          name="photos"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Photos (optional)</FormLabel>
              <FormControl>
                <PhotoGalleryField
                  value={field.value}
                  onChange={field.onChange}
                  collection="volunteering"
                  recordId={recordId}
                  maxPhotos={MAX_VOLUNTEERING_PHOTOS}
                />
              </FormControl>
              <FormDescription>
                Adds a &ldquo;Photos&rdquo; button to the entry, opening them full-screen in this
                order. Pick several at once; up to 5MB each.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="photos_locked"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start justify-between gap-4 rounded-lg border border-border p-4">
              <div className="space-y-1">
                <FormLabel>Lock photos</FormLabel>
                <FormDescription>
                  Visitors then need an access code from you to open the photos; the rest of
                  the entry stays public. Approve requests and issue codes under{" "}
                  <Link href="/admin/photo-access" className="underline underline-offset-2">
                    Photo access
                  </Link>
                  .
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="link_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Website (optional)</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value || null)}
                  placeholder="example.org"
                  inputMode="url"
                />
              </FormControl>
              <FormDescription>
                The organisation&rsquo;s or event&rsquo;s page, shown as a &ldquo;Website&rdquo;
                link on the card. https:// is added for you.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="proof_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Proof (optional)</FormLabel>
              <FormControl>
                <ProofUploadField
                  value={field.value}
                  onChange={field.onChange}
                  collection="volunteering"
                  recordId={recordId}
                />
              </FormControl>
              <FormDescription>
                Adds a &ldquo;Certificate&rdquo; link on the card. Upload a PDF or image, or paste a
                link. Leave blank to hide it.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-3">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving…" : isEditing ? "Save changes" : "Create entry"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/volunteering")}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
