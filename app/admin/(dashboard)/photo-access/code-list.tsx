"use client";

import { useState } from "react";
import { Ban, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_PHOTO_CODE_DAYS } from "@/lib/constants";
import type { PhotoAccessCodeRow } from "@/lib/types";
import { createPhotoAccessCode, deletePhotoAccessCode, revokePhotoAccessCode, type IssuedCode } from "./actions";
import { CodeRevealDialog } from "./code-reveal-dialog";
import { DurationSelect } from "./duration-select";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function codeState(code: PhotoAccessCodeRow, now: number) {
  if (code.revoked_at) return { label: "Revoked", variant: "outline" as const, active: false };
  if (new Date(code.expires_at).getTime() <= now) return { label: "Expired", variant: "outline" as const, active: false };
  return { label: "Active", variant: "default" as const, active: true };
}

export function CodeList({ codes, siteUrl, now }: { codes: PhotoAccessCodeRow[]; siteUrl: string; now: number }) {
  const [issued, setIssued] = useState<(IssuedCode & { label: string }) | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <CreateCodeDialog onIssued={setIssued} />
      </div>

      {codes.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No codes yet. Approve a request, or create one yourself to send with a job application.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {codes.map((code) => {
            const state = codeState(code, now);
            return (
              <li key={code.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-card/40 px-4 py-3">
                <Badge variant={state.variant} className="shrink-0">
                  {state.label}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {code.label}
                    {code.email && <span className="font-normal text-muted-foreground"> — {code.email}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {code.revoked_at
                      ? `Revoked ${formatDate(code.revoked_at)}`
                      : `${state.active ? "Works until" : "Expired"} ${formatDate(code.expires_at)}`}
                    {" · "}
                    {code.last_used_at ? `last used ${formatDate(code.last_used_at)}` : "never used"}
                  </p>
                </div>
                {state.active && <RevokeButton code={code} />}
                <DeleteConfirmDialog
                  itemLabel={`code for ${code.label}`}
                  onConfirm={async () => {
                    const result = await deletePhotoAccessCode(code.id);
                    if (result.error) toast.error(result.error);
                    else toast.success("Deleted");
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}

      <CodeRevealDialog issued={issued} onClose={() => setIssued(null)} siteUrl={siteUrl} />
    </div>
  );
}

function RevokeButton({ code }: { code: PhotoAccessCodeRow }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-1.5">
          <Ban className="h-4 w-4" />
          Revoke
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke {code.label}&rsquo;s code?</AlertDialogTitle>
          <AlertDialogDescription>
            It stops working straight away: the next time they open locked photos, they are asked for a
            code again.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={async () => {
              const result = await revokePhotoAccessCode(code.id);
              if (result.error) toast.error(result.error);
              else toast.success("Revoked");
            }}
          >
            Revoke
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CreateCodeDialog({ onIssued }: { onIssued: (issued: IssuedCode & { label: string }) => void }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [email, setEmail] = useState("");
  const [days, setDays] = useState<number>(DEFAULT_PHOTO_CODE_DAYS);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setLabel("");
    setEmail("");
    setDays(DEFAULT_PHOTO_CODE_DAYS);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await createPhotoAccessCode({ label, email, days });
    setSubmitting(false);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    const issuedLabel = label.trim();
    setOpen(false);
    reset();
    onIssued({ ...result, label: issuedLabel });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Create code
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Create an access code</DialogTitle>
            <DialogDescription>
              For someone who hasn&rsquo;t asked through the site — for example, to include in a job
              application.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="code-label">Who it&rsquo;s for</Label>
            <Input
              id="code-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="e.g. Priya, recruiter at Acme"
              maxLength={120}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code-email">Email (optional)</Label>
            <Input
              id="code-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Leave empty to send it yourself"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code-days">Works for</Label>
            <DurationSelect id="code-days" value={days} onChange={setDays} className="w-32" />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={submitting} className="gap-1.5">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create code
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
