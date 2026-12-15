"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PHOTO_CODE_DURATIONS } from "@/lib/constants";

/** How long a new code works. */
export function DurationSelect({
  value,
  onChange,
  id,
  className,
}: {
  value: number;
  onChange: (days: number) => void;
  id?: string;
  className?: string;
}) {
  return (
    <Select value={String(value)} onValueChange={(days) => onChange(Number(days))}>
      <SelectTrigger id={id} size="sm" className={className} aria-label="Code works for">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PHOTO_CODE_DURATIONS.map((option) => (
          <SelectItem key={option.days} value={String(option.days)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
