"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/components/admin/image-upload-field";
import { Button } from "@/components/ui/button";
import { STORAGE_BUCKETS } from "@/lib/constants";
import { parseStorageUrl } from "@/lib/storage-utils";
import { createClient } from "@/lib/supabase/client";

const BUCKET = STORAGE_BUCKETS.privatePhotos;
/** Thumbnails here only need to outlive an editing session. */
const THUMBNAIL_URL_SECONDS = 60 * 60;

function privatePath(url: string): string | null {
  const parsed = parseStorageUrl(url);
  return parsed?.bucket === BUCKET ? parsed.path : null;
}

interface PhotoGalleryFieldProps {
  value: string[];
  onChange: (urls: string[]) => void;
  /** Collection folder name — path becomes private-photos/{collection}/{recordId}/{uuid}.ext */
  collection: string;
  recordId: string;
  maxPhotos: number;
}

/** Ordered multi-photo upload. Photos land in the private-photos bucket as soon as they
 * are picked; removing one here only drops it from the list, and the server action
 * deletes the object once the form is saved — the same contract as ImageUploadField.
 *
 * The list holds each photo's /object/public/ address as its identifier, which serves
 * nothing for a private bucket, so thumbnails are shown through signed URLs made with
 * the admin's own session. Photos uploaded before the bucket existed are still in media
 * and display as they are. */
export function PhotoGalleryField({
  value,
  onChange,
  collection,
  recordId,
  maxPhotos,
}: PhotoGalleryFieldProps) {
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [signed, setSigned] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const remaining = maxPhotos - value.length;

  useEffect(() => {
    const missing = value.filter((url) => privatePath(url) !== null && !(url in signed));
    if (missing.length === 0) return;

    let cancelled = false;
    const paths = missing.map((url) => privatePath(url)!);
    createClient()
      .storage.from(BUCKET)
      .createSignedUrls(paths, THUMBNAIL_URL_SECONDS)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          toast.error(`Couldn't load photo previews: ${error.message}`);
          return;
        }
        const byPath = new Map(data.map((item) => [item.path, item.signedUrl]));
        setSigned((current) => {
          const next = { ...current };
          for (const url of missing) {
            const signedUrl = byPath.get(privatePath(url)!);
            if (signedUrl) next[url] = signedUrl;
          }
          return next;
        });
      });
    return () => {
      cancelled = true;
    };
  }, [value, signed]);

  async function handleFilesChange(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (picked.length === 0) return;

    const valid = picked.filter((file) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`${file.name}: unsupported type. Use PNG, JPEG, WebP, GIF, or SVG.`);
        return false;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: too large. Max 5MB per photo.`);
        return false;
      }
      return true;
    });

    const files = valid.slice(0, remaining);
    if (valid.length > files.length) {
      toast.error(`Only ${maxPhotos} photos per entry — ${valid.length - files.length} skipped.`);
    }
    if (files.length === 0) return;

    const supabase = createClient();
    const uploaded: string[] = [];
    setUploading({ done: 0, total: files.length });
    for (const [i, file] of files.entries()) {
      const ext = file.name.split(".").pop() || "bin";
      const path = `${collection}/${recordId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (error) {
        toast.error(`${file.name}: ${error.message}`);
      } else {
        uploaded.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
      }
      setUploading({ done: i + 1, total: files.length });
    }
    setUploading(null);

    if (uploaded.length > 0) onChange([...value, ...uploaded]);
  }

  function move(index: number, by: -1 | 1) {
    const next = [...value];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {value.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {value.map((url, index) => {
            const src = privatePath(url) === null ? url : signed[url];
            return (
              <li
                key={url}
                className="group relative aspect-square overflow-hidden rounded-md border border-border bg-muted"
              >
                {src ? (
                  // unoptimized: signed URLs are not in next.config's remotePatterns.
                  <Image src={src} alt={`Photo ${index + 1}`} fill sizes="160px" unoptimized className="object-cover" />
                ) : (
                  <Loader2 className="absolute inset-0 m-auto h-5 w-5 animate-spin text-muted-foreground" />
                )}
                <Button
                  type="button"
                  variant="destructive"
                  size="icon-sm"
                  className="absolute top-1 right-1"
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                  aria-label={`Remove photo ${index + 1}`}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
                <div className="absolute inset-x-1 bottom-1 flex justify-between">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-sm"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`Move photo ${index + 1} earlier`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-sm"
                    disabled={index === value.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Move photo ${index + 1} later`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex h-24 items-center justify-center gap-2 rounded-md border border-dashed border-border text-sm text-muted-foreground">
          <ImagePlus className="h-5 w-5" />
          No photos yet
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={handleFilesChange}
      />
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading !== null || remaining <= 0}
          onClick={() => inputRef.current?.click()}
          className="gap-2"
        >
          {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
          {uploading ? `Uploading ${Math.min(uploading.done + 1, uploading.total)} of ${uploading.total}…` : "Add photos"}
        </Button>
        <span className="text-xs text-muted-foreground">
          {value.length} / {maxPhotos}
        </span>
      </div>
    </div>
  );
}
