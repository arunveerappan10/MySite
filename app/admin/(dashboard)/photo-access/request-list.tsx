"use client";

import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEFAULT_PHOTO_CODE_DAYS } from "@/lib/constants";
import type { PhotoAccessRequestRow } from "@/lib/types";
import { approvePhotoRequest, declinePhotoRequest, deletePhotoRequest, type IssuedCode } from "./actions";
import { CodeRevealDialog } from "./code-reveal-dialog";
import { DurationSelect } from "./duration-select";

const STATUS_VARIANT = {
  pending: "default",
  approved: "secondary",
  declined: "outline",
} as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function RequestList({ requests, siteUrl }: { requests: PhotoAccessRequestRow[]; siteUrl: string }) {
  const [issued, setIssued] = useState<(IssuedCode & { label: string }) | null>(null);

  if (requests.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
        No requests yet. When a visitor asks to see locked photos, it appears here and you get an email.
      </p>
    );
  }

  return (
    <>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {requests.map((request) => (
          <RequestRow key={request.id} request={request} onIssued={setIssued} />
        ))}
      </ul>
      <CodeRevealDialog issued={issued} onClose={() => setIssued(null)} siteUrl={siteUrl} />
    </>
  );
}

function RequestRow({
  request,
  onIssued,
}: {
  request: PhotoAccessRequestRow;
  onIssued: (issued: IssuedCode & { label: string }) => void;
}) {
  const [days, setDays] = useState<number>(DEFAULT_PHOTO_CODE_DAYS);
  const [busy, setBusy] = useState<"approve" | "decline" | null>(null);

  async function approve() {
    setBusy("approve");
    const result = await approvePhotoRequest(request.id, days);
    setBusy(null);
    if ("error" in result) {
      toast.error(result.error);
      return;
    }
    onIssued({ ...result, label: request.name });
  }

  async function decline() {
    setBusy("decline");
    const result = await declinePhotoRequest(request.id);
    setBusy(null);
    if (result.error) toast.error(result.error);
    else toast.success("Declined");
  }

  async function remove() {
    const result = await deletePhotoRequest(request.id);
    if (result.error) toast.error(result.error);
    else toast.success("Deleted");
  }

  return (
    <li className="space-y-3 bg-card/40 px-4 py-4">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <Badge variant={STATUS_VARIANT[request.status]} className="shrink-0 capitalize">
          {request.status}
        </Badge>
        <p className="min-w-0 flex-1 text-sm font-medium">
          {request.name}{" "}
          <a href={`mailto:${request.email}`} className="font-normal text-muted-foreground hover:underline">
            {request.email}
          </a>
        </p>
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatDate(request.created_at)}
          {request.page_path && ` · from ${request.page_path}`}
        </span>
      </div>
      <p className="whitespace-pre-line text-sm text-muted-foreground">{request.reason}</p>

      <div className="flex flex-wrap items-center gap-2">
        {request.status === "pending" ? (
          <>
            <span className="text-xs text-muted-foreground">Code works for</span>
            <DurationSelect value={days} onChange={setDays} className="w-28" />
            <Button type="button" size="sm" onClick={approve} disabled={busy !== null} className="gap-1.5">
              {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Approve
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={decline} disabled={busy !== null} className="gap-1.5">
              {busy === "decline" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
              Decline
            </Button>
          </>
        ) : (
          request.decided_at && (
            <span className="text-xs text-muted-foreground">
              {request.status === "approved" ? "Approved" : "Declined"} {formatDate(request.decided_at)}
            </span>
          )
        )}
        <div className="ml-auto">
          <DeleteConfirmDialog itemLabel={`request from ${request.name}`} onConfirm={remove} />
        </div>
      </div>
    </li>
  );
}
