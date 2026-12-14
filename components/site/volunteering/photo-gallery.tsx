"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const SWIPE_THRESHOLD_PX = 50;

interface PhotoGalleryProps {
  photos: string[];
  /** Names the gallery for screen readers and the viewer's header, e.g. the organisation. */
  title: string;
}

/** A "Photos" button that opens the entry's photos full-screen, one at a time, with
 * previous/next by button, arrow key, swipe, or the thumbnail strip. */
export function PhotoGallery({ photos, title }: PhotoGalleryProps) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const count = photos.length;
  const hasMany = count > 1;

  const go = (by: number) => setIndex((current) => (current + by + count) % count);

  if (count === 0) return null;

  return (
    <Dialog onOpenChange={(open) => open && setIndex(0)}>
      <DialogTrigger className="group/photos inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition-all duration-300 hover:bg-primary hover:text-primary-foreground hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        <Images aria-hidden className="h-4 w-4" />
        Photos
        <span className="font-mono-tight text-[11px] opacity-80">{count}</span>
      </DialogTrigger>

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
              Photo {index + 1} of {count}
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
          <Image
            key={photos[index]}
            src={photos[index]}
            alt={`${title} — photo ${index + 1} of ${count}`}
            fill
            sizes="100vw"
            priority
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
                  <Image src={url} alt="" fill sizes="56px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
