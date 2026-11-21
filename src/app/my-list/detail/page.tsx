"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { WishDetailView } from "@/components/wishes/WishDetailView";

function WishDetailInner() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  return <WishDetailView wishId={id} />;
}

export default function WishDetailQueryPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-ink-secondary">
          正在展开愿望档案……
        </div>
      }
    >
      <WishDetailInner />
    </Suspense>
  );
}
