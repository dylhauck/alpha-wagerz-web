import {readSportsArray} from "@/lib/data/readSportsData";
import Image from "next/image";

import { AppShell } from "@/components/AppShell";
import { ProjectionsDashboard } from "@/components/trends/ProjectionsDashboard";

export const dynamic = "force-dynamic";

type Projection = Record<string, any>;

async function getTomorrowProjections(): Promise<Projection[]> {
  return readSportsArray<Projection>("tomorrow/game_projections.json");
}

function getTomorrowLabel() {
  const tomorrow = new Date();

  tomorrow.setDate(tomorrow.getDate() + 1);

  return tomorrow.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default async function TomorrowProjectionsPage() {
  const projections = await getTomorrowProjections();
  const tomorrow = getTomorrowLabel();

  return (
    <AppShell>
      <div className="mb-5 flex flex-col items-center pt-8">
        <div className="flex h-[92px] w-full items-center justify-center overflow-hidden">
          <Image
            src="/follow-alpha.png"
            alt="Follow The Alpha"
            width={640}
            height={180}
            priority
            className="h-auto w-[560px] max-w-full object-contain"
          />
        </div>

        <div className="-mt-2 text-center text-xs font-bold uppercase tracking-[0.3em] text-slate-400">
          {tomorrow}
        </div>
      </div>

      <ProjectionsDashboard
  projections={projections}
  slateLabel="Tomorrow's Slate"
/>
    </AppShell>
  );
}