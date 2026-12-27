import React from "react";
import { cn } from "@/lib/utils";
import { STATUS_META } from "@/types/database";

type Tone = "green" | "amber" | "red" | "blue" | "slate" | "navy";

const TONE_CLASSES: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  blue: "bg-[#F1F6FB] text-[#2864A8] border-[#DCEAF7]",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  navy: "bg-[#102A43] text-white border-[#102A43]",
};

export function Badge({
  children,
  tone = "blue",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status] || { label: status.replace(/_/g, " "), tone: "slate" as const };
  return (
    <Badge tone={meta.tone} className={cn("capitalize", className)}>
      {meta.label}
    </Badge>
  );
}
