"use client";

import dynamic from "next/dynamic";
import FutureWNBAData from "@/components/wnba/FutureWNBAData";

const OriginalWNBAPage = dynamic(
  () => import("@/app/wnba/page"),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function WNBAFuturePage() {
  return (
    <FutureWNBAData>
      <OriginalWNBAPage />
    </FutureWNBAData>
  );
}