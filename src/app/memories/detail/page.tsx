"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MemoryDetailView } from "@/components/memories/MemoryDetailView";

function MemoryDetailInner() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  return <MemoryDetailView memoryId={id} />;
}

export default function MemoryDetailQueryPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-ink-secondary">
          正在展开这段人生记忆……
        </div>
      }
    >
      <MemoryDetailInner />
    </Suspense>
  );
}
