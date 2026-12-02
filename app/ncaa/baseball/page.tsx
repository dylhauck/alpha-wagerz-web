import { AppShell } from "@/components/AppShell";
import ComingSoonPage from "@/components/ComingSoonPage";

export default function NCAABaseballPage() {
  return (
    <AppShell>
      <ComingSoonPage
        title="NCAA Baseball"
        subtitle="NCAA baseball analytics, projections, and matchup data are not yet available."
      />
    </AppShell>
  );
}
