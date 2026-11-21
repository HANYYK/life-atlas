"use client";

import React from "react";
import { useParams } from "next/navigation";
import { MemoryDetailView } from "@/components/memories/MemoryDetailView";

export default function MemoryDetailDynamicPage() {
  const params = useParams<{ id: string }>();
  return <MemoryDetailView memoryId={params.id} />;
}
