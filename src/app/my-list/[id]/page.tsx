"use client";

import React from "react";
import { useParams } from "next/navigation";
import { WishDetailView } from "@/components/wishes/WishDetailView";

export default function WishDetailDynamicPage() {
  const params = useParams<{ id: string }>();
  return <WishDetailView wishId={params.id} />;
}
