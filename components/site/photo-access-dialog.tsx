"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { KeyRound, Loader2, Lock, Send } from "lucide-react";
import { TurnstileWidget } from "@/components/site/sections/turnstile-widget";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { photoAccessRequestSchema, type PhotoAccessRequestInput } from "@/lib/validations/photo-access";
import { requestPhotoAccess, unlockPhotos } from "./photo-gallery-actions";

type Mode = "code" | "request";

interface PhotoAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The visitor's code expired or was revoked since they last used it. */
  codeEnded: boolean;
  /** Called once a code is accepted, so the gallery can load. */
  onUnlocked: () => void;
}

const FIELD_LABEL = "font-mono-tight text-[11px] uppercase tracking-[0.2em] text-muted-foreground";
const FIELD_INPUT =
  "mt-2 w-full rounded-sm border-b border-border bg-transparent py-2 text-foreground transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60";
const PRIMARY_BUTTON =
  "inline-flex items-center gap-2 rounded-full border border-foreground px-5 py-2.5 text-sm transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-60";

/** Shown instead of a locked gallery: enter a code from the admin, or ask for one. */
export function PhotoAccessDialog({ open, onOpenChange, codeEnded, onUnlocked }: PhotoAccessDialogProps) {
  const [mode, setMode] = useState<Mode>("code");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setMode("code");
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-card sm:max-w-md">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/40 bg-primary/5 text-primary">
            <Lock aria-hidden className="h-4 w-4" />
          </span>
          <DialogTitle className="font-display text-2xl font-normal leading-tight">
            These photos are private
          </DialogTitle>
        </div>
        <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
          {codeEnded
            ? "Your access code has expired or was withdrawn. Ask for a new one below."
            : "They include other people, so I share them on request. Enter your access code, or ask me for one."}
        </DialogDescription>

        <div role="tablist" aria-label="How to get in" className="mt-1 grid grid-cols-2 rounded-full border border-[color:var(--hairline)] p-1">
          {(
            [
              { value: "code", label: "I have a code" },
              { value: "request", label: "Request access" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={mode === tab.value}
              onClick={() => setMode(tab.value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                mode === tab.value ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mode === "code" ? <CodeForm onUnlocked={onUnlocked} /> : <RequestForm />}
      </DialogContent>
    </Dialog>
  );
}

function CodeForm({ onUnlocked }: { onUnlocked: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await unlockPhotos(code);
    setSubmitting(false);
    if (!result.success) {
      setError(result.error ?? "Something went wrong. Please try again.");
      return;
    }
    onUnlocked();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <label htmlFor="photo-access-code" className="block">
        <span className={FIELD_LABEL}>Access code</span>
        <input
          id="photo-access-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="ABCD-EFGH-JKMN"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "photo-access-code-error" : undefined}
          className={cn(FIELD_INPUT, "font-mono-tight uppercase tracking-[0.18em]")}
        />
        {error && (
          <span id="photo-access-code-error" role="alert" className="mt-1 block text-xs text-destructive">
            {error}
          </span>
        )}
      </label>
      <button type="submit" disabled={submitting || code.trim() === ""} className={PRIMARY_BUTTON}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        {submitting ? "Checking…" : "Unlock photos"}
      </button>
    </form>
  );
}

function RequestForm() {
  const pathname = usePathname();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PhotoAccessRequestInput>({
    resolver: zodResolver(photoAccessRequestSchema),
    defaultValues: { name: "", email: "", reason: "", page_path: pathname, turnstileToken: "" },
  });

  async function onSubmit(data: PhotoAccessRequestInput) {
    setServerError(null);
    const result = await requestPhotoAccess(data);
    if (!result.success) {
      setServerError(result.error ?? "Something went wrong. Please try again.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm leading-relaxed text-foreground">
        Thanks — your request is in. Once I&rsquo;ve approved it, I&rsquo;ll send your code to the email you
        gave.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <label htmlFor="photo-request-name" className="block">
        <span className={FIELD_LABEL}>Full name</span>
        <input id="photo-request-name" autoComplete="name" aria-invalid={Boolean(errors.name)} className={FIELD_INPUT} {...register("name")} />
        {errors.name && <span role="alert" className="mt-1 block text-xs text-destructive">{errors.name.message}</span>}
      </label>
      <label htmlFor="photo-request-email" className="block">
        <span className={FIELD_LABEL}>Email</span>
        <input
          id="photo-request-email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          className={FIELD_INPUT}
          {...register("email")}
        />
        {errors.email && <span role="alert" className="mt-1 block text-xs text-destructive">{errors.email.message}</span>}
      </label>
      <label htmlFor="photo-request-reason" className="block">
        <span className={FIELD_LABEL}>Who you are, and why</span>
        <textarea
          id="photo-request-reason"
          rows={3}
          placeholder="e.g. Recruiter at Acme, reviewing your application"
          aria-invalid={Boolean(errors.reason)}
          className={cn(FIELD_INPUT, "resize-none")}
          {...register("reason")}
        />
        {errors.reason && <span role="alert" className="mt-1 block text-xs text-destructive">{errors.reason.message}</span>}
      </label>
      <TurnstileWidget onVerify={(token) => setValue("turnstileToken", token ?? "")} />
      {errors.turnstileToken && (
        <p role="alert" className="text-xs text-destructive">
          {errors.turnstileToken.message}
        </p>
      )}
      {serverError && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}
      <button type="submit" disabled={isSubmitting} className={PRIMARY_BUTTON}>
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {isSubmitting ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
