import { AppShell } from "@/components/AppShell";
import ComingSoonPage from "@/components/ComingSoonPage";

export default function NCAAFootballPage() {
  return (
    <AppShell>
      <ComingSoonPage
        title="NCAA Football"
        subtitle="NCAA football analytics, projections, and matchup data are not yet available."
      />
    </AppShell>
  );
}
