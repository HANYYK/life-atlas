import React from "react";
import { WISH_STATUS_MAP } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { WishStatus } from "@/types/atlas";

interface WishStatusBadgeProps {
  status: WishStatus;
  className?: string;
}

/**
 * 克制的书签式愿望状态标识
 */
export function WishStatusBadge({ status, className }: WishStatusBadgeProps) {
  const meta = WISH_STATUS_MAP[status] || WISH_STATUS_MAP.saved;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs border rounded-[4px] font-normal tracking-wide",
        meta.badgeClass,
        className
      )}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.label}</span>
    </span>
  );
}
