"use client";

import dynamic from "next/dynamic";
import FutureWNBAData from "@/components/wnba/FutureWNBAData";

const OriginalWNBAProjectionsPage = dynamic(
  () => import("@/app/wnba/projections/page"),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function WNBAFutureProjectionsPage() {
  return (
    <FutureWNBAData>
      <OriginalWNBAProjectionsPage />
    </FutureWNBAData>
  );
}