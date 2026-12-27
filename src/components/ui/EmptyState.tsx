import React from "react";
import Link from "next/link";
import { PackageOpen } from "lucide-react";
import { Button } from "./Button";

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-white px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F6FB] text-[#2864A8]">
        {icon || <PackageOpen className="h-6 w-6" />}
      </div>
      <h3 className="text-lg font-semibold text-[#102A43]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#728096]">{description}</p>
      {actionLabel && actionHref && (
        <Link href={actionHref} className="mt-6">
          <Button variant="primary" size="md">
            {actionLabel}
          </Button>
        </Link>
      )}
    </div>
  );
}
