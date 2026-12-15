"use client";

import { useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { movePublicGalleryPhotos } from "./actions";

/** Shown while some gallery photos are still in the public media bucket. */
export function MovePhotosBanner({ count }: { count: number }) {
  const [moving, setMoving] = useState(false);

  async function move() {
    setMoving(true);
    const result = await movePublicGalleryPhotos();
    setMoving(false);
    if ("error" in result) {
      toast.error(result.error);
      return;
    }
    if (result.failed > 0) {
      toast.error(`Moved ${result.moved}; ${result.failed} could not be moved. Try again.`);
    } else {
      toast.success(`Moved ${result.moved} photo${result.moved === 1 ? "" : "s"} to private storage`);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4">
      <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
      <p className="min-w-0 flex-1 text-sm">
        <span className="font-medium">
          {count} gallery photo{count === 1 ? " is" : "s are"} still in public storage.
        </span>{" "}
        They were uploaded before private storage existed, so anyone with their address can open them —
        even in a locked gallery. Move them once; new photos are private already.
      </p>
      <Button type="button" size="sm" onClick={move} disabled={moving} className="gap-1.5">
        {moving && <Loader2 className="h-4 w-4 animate-spin" />}
        {moving ? "Moving…" : "Move to private storage"}
      </Button>
    </div>
  );
}
