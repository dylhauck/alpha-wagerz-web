"use client";

import dynamic from "next/dynamic";
import FutureWNBAData from "@/components/wnba/FutureWNBAData";

const OriginalWNBAPlayersPage = dynamic(
  () => import("@/app/wnba/players/page"),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function WNBAFuturePlayersPage() {
  return (
    <FutureWNBAData>
      <OriginalWNBAPlayersPage />
    </FutureWNBAData>
  );
}