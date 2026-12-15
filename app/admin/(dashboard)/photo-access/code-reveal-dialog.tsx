"use client";

import { Check, Copy, MailCheck, MailWarning } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatAccessCode } from "@/lib/validations/photo-access";
import type { IssuedCode } from "./actions";

interface CodeRevealDialogProps {
  issued: (IssuedCode & { label: string }) | null;
  onClose: () => void;
  siteUrl: string;
}

/** The one time a code is visible: only its hash is stored, so it can't be shown again. */
export function CodeRevealDialog({ issued, onClose, siteUrl }: CodeRevealDialogProps) {
  const [copied, setCopied] = useState<"code" | "message" | null>(null);

  if (!issued) return null;
  const code = formatAccessCode(issued.code);
  const message = `Hi ${issued.label}, here is your code to view the photos on my portfolio: ${code}\nOpen any "View Photos" link at ${siteUrl} and enter it when asked.`;

  async function copy(what: "code" | "message", text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Code for {issued.label}</DialogTitle>
          <DialogDescription>
            Copy it now: it is stored scrambled, so it can&rsquo;t be shown again. If it gets lost,
            revoke it and issue a new one.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border border-border bg-muted/50 px-4 py-5 text-center font-mono text-2xl tracking-[0.15em] select-all">
          {code}
        </div>

        {issued.email &&
          (issued.emailed ? (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              Emailed to {issued.email}.
            </p>
          ) : (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Couldn&rsquo;t email {issued.email} — send it yourself with the message below. (Emails to
                visitors need a verified sending domain in Resend.)
              </span>
            </p>
          ))}

        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="outline" onClick={() => copy("message", message)} className="gap-2">
            {copied === "message" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            Copy message
          </Button>
          <Button type="button" onClick={() => copy("code", code)} className="gap-2">
            {copied === "code" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            Copy code
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
