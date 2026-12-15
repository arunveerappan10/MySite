"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { StringArrayEditor } from "@/components/admin/array-field-editor";
import { ImageUploadField } from "@/components/admin/image-upload-field";
import { PhotoGalleryField } from "@/components/admin/photo-gallery-field";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PROJECT_TYPE_LABELS, PROJECT_TYPES } from "@/lib/constants";
import type { PersonalProjectRow } from "@/lib/types";
import {
  MAX_PROJECT_PHOTOS,
  personalProjectSchema,
  slugify,
  type PersonalProjectInput,
} from "@/lib/validations/personal-projects";
import { createPersonalProject, updatePersonalProject } from "./actions";

type OptionalTextField = "event_name" | "result" | "team_role";
type OptionalUrlField = "github_url" | "demo_url" | "video_url" | "submission_url";

export function PersonalProjectForm({ project }: { project?: PersonalProjectRow }) {
  const router = useRouter();
  const isEditing = !!project;
  const [recordId] = useState(() => project?.id ?? crypto.randomUUID());
  // A new project's URL name follows its title until edited by hand. An existing one never
  // changes on its own: its address may already be shared.
  const [slugTouched, setSlugTouched] = useState(isEditing);

  const form = useForm<PersonalProjectInput>({
    resolver: zodResolver(personalProjectSchema),
    defaultValues: {
      title: project?.title ?? "",
      slug: project?.slug ?? "",
      project_type: project?.project_type ?? "hackathon",
      date_label: project?.date_label ?? "",
      summary: project?.summary ?? "",
      description: project?.description ?? "",
      tech_stack: project?.tech_stack ?? [],
      event_name: project?.event_name ?? null,
      result: project?.result ?? null,
      team_role: project?.team_role ?? null,
      features: project?.features ?? [],
      image_url: project?.image_url ?? null,
      photos: project?.photos ?? [],
      photos_locked: project?.photos_locked ?? false,
      github_url: project?.github_url ?? null,
      demo_url: project?.demo_url ?? null,
      video_url: project?.video_url ?? null,
      submission_url: project?.submission_url ?? null,
    },
  });

  async function onSubmit(data: PersonalProjectInput) {
    const result = isEditing
      ? await updatePersonalProject(recordId, data, project.image_url, project.photos)
      : await createPersonalProject(recordId, data);

    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(isEditing ? "Project updated" : "Project created");
    router.push("/admin/personal-projects");
  }

  function optionalTextField(name: OptionalTextField, label: string, placeholder: string, hint?: string) {
    return (
      <FormField
        control={form.control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                onChange={(event) => field.onChange(event.target.value || null)}
                placeholder={placeholder}
              />
            </FormControl>
            {hint && <FormDescription>{hint}</FormDescription>}
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  function optionalUrlField(name: OptionalUrlField, label: string, placeholder: string) {
    return (
      <FormField
        control={form.control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                onChange={(event) => field.onChange(event.target.value || null)}
                placeholder={placeholder}
                inputMode="url"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  }

  const arrayError = (name: "tech_stack" | "features") => {
    const error = form.formState.errors[name];
    const message = error?.message ?? error?.root?.message ?? (Array.isArray(error) ? error.find(Boolean)?.message : undefined);
    return message ? <p className="mt-2 text-sm text-destructive">{message}</p> : null;
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-2xl space-y-6">
        <h2 className="font-display text-xl">The basics</h2>
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  onChange={(event) => {
                    field.onChange(event);
                    if (!slugTouched) {
                      form.setValue("slug", slugify(event.target.value), { shouldValidate: form.formState.isSubmitted });
                    }
                  }}
                  placeholder="MediTrack: AI triage assistant"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Page address</FormLabel>
              <FormControl>
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-sm text-muted-foreground">/projects/</span>
                  <Input
                    {...field}
                    onChange={(event) => {
                      setSlugTouched(true);
                      field.onChange(event.target.value.toLowerCase());
                    }}
                    placeholder="meditrack-ai"
                  />
                </div>
              </FormControl>
              <FormDescription>
                Filled in from the title. Lowercase letters, numbers and hyphens. Changing it later
                breaks links you have already shared.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="project_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {PROJECT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {PROJECT_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date_label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date (free text, e.g. &ldquo;Mar 2026&rdquo;)</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="summary"
          render={({ field }) => (
            <FormItem>
              <FormLabel>One-line summary</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Triages ER patients from symptoms in under a minute" />
              </FormControl>
              <FormDescription>Shown on the homepage. Up to 200 characters.</FormDescription>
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
                <Textarea rows={8} {...field} />
              </FormControl>
              <FormDescription>
                The problem and what you built, shown on the project&rsquo;s page. Blank lines start
                a new paragraph.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div>
          <FormLabel>Tech stack</FormLabel>
          <div className="mt-2">
            <StringArrayEditor name="tech_stack" placeholder="e.g. Python" />
          </div>
          {arrayError("tech_stack")}
        </div>

        <h2 className="pt-4 font-display text-xl">Hackathon details (optional)</h2>
        {optionalTextField("event_name", "Event name", "Smart India Hackathon 2026")}
        {optionalTextField("result", "Result", "Winner", "Shown as a badge on the homepage and project page, e.g. “Winner” or “Top 10 of 300 teams”.")}
        {optionalTextField("team_role", "Team and your role", "Team of 4 · Backend lead")}

        <h2 className="pt-4 font-display text-xl">More (optional)</h2>
        <div>
          <FormLabel>Key features</FormLabel>
          <p className="mt-1 text-sm text-muted-foreground">Short bullet points on the project&rsquo;s page.</p>
          <div className="mt-2">
            <StringArrayEditor name="features" placeholder="Feature" />
          </div>
          {arrayError("features")}
        </div>
        <FormField
          control={form.control}
          name="image_url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cover image</FormLabel>
              <FormControl>
                <ImageUploadField
                  value={field.value}
                  onChange={field.onChange}
                  collection="personal-projects"
                  recordId={recordId}
                  label="Cover image"
                />
              </FormControl>
              <FormDescription>A screenshot or logo, shown on the project&rsquo;s own page at a medium size and its own shape. Not shown on the homepage cards.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="photos"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Photos</FormLabel>
              <FormControl>
                <PhotoGalleryField
                  value={field.value}
                  onChange={field.onChange}
                  collection="personal-projects"
                  recordId={recordId}
                  maxPhotos={MAX_PROJECT_PHOTOS}
                />
              </FormControl>
              <FormDescription>
                Adds a &ldquo;View Photos&rdquo; link on the project&rsquo;s page, opening them
                full-screen in this order.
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
                  the project stays public. Approve requests and issue codes under{" "}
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

        <h2 className="pt-4 font-display text-xl">Links (optional)</h2>
        <p className="-mt-3 text-sm text-muted-foreground">https:// is added for you.</p>
        {optionalUrlField("github_url", "GitHub repository", "github.com/you/project")}
        {optionalUrlField("demo_url", "Live demo", "project.vercel.app")}
        {optionalUrlField("video_url", "Demo video", "youtube.com/watch?v=…")}
        {optionalUrlField("submission_url", "Submission page", "devpost.com/software/…")}

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving…" : isEditing ? "Save changes" : "Create project"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/admin/personal-projects")}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
