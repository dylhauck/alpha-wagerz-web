"use client";

import dynamic from "next/dynamic";
import FutureWNBAData from "@/components/wnba/FutureWNBAData";

const OriginalWNBAInjuriesPage = dynamic(
  () => import("@/app/wnba/injuries/page"),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function WNBAFutureInjuriesPage() {
  return (
    <FutureWNBAData>
      <OriginalWNBAInjuriesPage />
    </FutureWNBAData>
  );
}