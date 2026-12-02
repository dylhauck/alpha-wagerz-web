"use client";

import dynamic from "next/dynamic";
import FutureWNBAData from "@/components/wnba/FutureWNBAData";

const OriginalWNBATeamsPage = dynamic(
  () => import("@/app/wnba/teams/page"),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function WNBAFutureTeamsPage() {
  return (
    <FutureWNBAData>
      <OriginalWNBATeamsPage />
    </FutureWNBAData>
  );
}