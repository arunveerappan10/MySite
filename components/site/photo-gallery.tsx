"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, Loader2, Lock, X } from "lucide-react";
import { CREDENTIAL_LINK_CLASS, CREDENTIAL_LINK_LABEL_CLASS } from "@/components/site/credential-link";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { GallerySource } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { PhotoAccessDialog } from "./photo-access-dialog";
import { loadGallery } from "./photo-gallery-actions";

const SWIPE_THRESHOLD_PX = 50;

interface PhotoGalleryProps {
  source: GallerySource;
  /** The volunteering entry's or project's id. */
  id: string;
  /** How many photos the gallery has. The page carries only this count, never the
   * photos' addresses: they are fetched when the gallery is opened. */
  count: number;
  /** Visitors need an access code from the admin to open it. */
  locked: boolean;
  /** Names the gallery for screen readers and the viewer's header, e.g. the organisation. */
  title: string;
}

/** A "View Photos" link, styled like the entry's Website/Certificate links, that opens
 * the photos full-screen one at a time — previous/next by button, arrow key, swipe, or
 * the thumbnail strip. Nothing advances on its own. A locked gallery shows a lock on the
 * link and, for a visitor without a code, the access dialog instead. */
export function PhotoGallery({ source, id, count, locked, title }: PhotoGalleryProps) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [codeEnded, setCodeEnded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const shown = photos.length;
  const hasMany = shown > 1;

  const go = (by: number) => setIndex((current) => (current + by + shown) % shown);

  async function openGallery() {
    setLoading(true);
    setError(null);
    let result: Awaited<ReturnType<typeof loadGallery>>;
    try {
      result = await loadGallery(source, id);
    } catch {
      result = { status: "error", message: "The photos could not be loaded. Check your connection and try again." };
    } finally {
      setLoading(false);
    }

    if (result.status === "ok") {
      if (result.photos.length === 0) {
        setError("No photos to show.");
        return;
      }
      setPhotos(result.photos);
      setIndex(0);
      setAccessOpen(false);
      setViewerOpen(true);
    } else if (result.status === "locked") {
      setCodeEnded(result.codeEnded);
      setAccessOpen(true);
    } else {
      setError(result.message);
    }
  }

  if (count === 0) return null;

  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={openGallery}
          disabled={loading}
          className={`${CREDENTIAL_LINK_CLASS} cursor-pointer disabled:cursor-wait`}
          aria-label={`View ${count} photo${count === 1 ? "" : "s"} of ${title}${locked ? " (private, access code needed)" : ""}`}
        >
          <span className={CREDENTIAL_LINK_LABEL_CLASS}>View Photos</span>
          {loading ? (
            <Loader2 aria-hidden className="h-3 w-3 animate-spin" />
          ) : locked ? (
            <Lock aria-hidden className="h-3 w-3" />
          ) : (
            <Images aria-hidden className="h-3 w-3" />
          )}
        </button>
        {error && (
          <span role="alert" className="text-[11px] text-destructive">
            {error}
          </span>
        )}
      </span>

      {locked && (
        <PhotoAccessDialog
          open={accessOpen}
          onOpenChange={setAccessOpen}
          codeEnded={codeEnded}
          onUnlocked={openGallery}
        />
      )}

      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent
          showCloseButton={false}
          onKeyDown={(event) => {
            if (!hasMany) return;
            if (event.key === "ArrowLeft") go(-1);
            if (event.key === "ArrowRight") go(1);
          }}
          className="top-0 left-0 flex h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-black/95 p-0 text-white sm:max-w-none"
        >
          <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
            <div className="min-w-0">
              <DialogTitle className="truncate text-sm font-medium text-white">{title}</DialogTitle>
              <DialogDescription className="font-mono-tight text-[11px] text-white/60">
                Photo {index + 1} of {shown}
              </DialogDescription>
            </div>
            <DialogClose
              className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Close photos"
            >
              <X className="h-5 w-5" />
            </DialogClose>
          </div>

          <div
            className="relative min-h-0 flex-1"
            onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchStartX.current;
              const end = event.changedTouches[0]?.clientX;
              touchStartX.current = null;
              if (!hasMany || start === null || end === undefined) return;
              if (Math.abs(end - start) >= SWIPE_THRESHOLD_PX) go(end < start ? 1 : -1);
            }}
          >
            {/* unoptimized: signed URLs change on every open and are not in next.config's
                remotePatterns, and sending them through the image optimizer would cache
                private photos under a shareable /_next/image address. */}
            <Image
              key={photos[index]}
              src={photos[index]}
              alt={`${title} — photo ${index + 1} of ${shown}`}
              fill
              sizes="100vw"
              priority
              unoptimized
              className="object-contain animate-in fade-in-0 duration-300"
            />
            {hasMany && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2.5 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:left-6"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2.5 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:right-6"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {hasMany && (
            <ul className="flex shrink-0 justify-start gap-2 overflow-x-auto px-4 py-3 md:justify-center md:px-6">
              {photos.map((url, i) => (
                <li key={url} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={i === index}
                    className={cn(
                      "relative block h-14 w-14 overflow-hidden rounded-md border-2 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                      i === index ? "border-white opacity-100" : "border-transparent opacity-50 hover:opacity-90",
                    )}
                  >
                    <Image src={url} alt="" fill sizes="56px" unoptimized className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
