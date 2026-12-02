import { AppShell } from "@/components/AppShell";
import ComingSoonPage from "@/components/ComingSoonPage";

export default function NCAABasketballPage() {
  return (
    <AppShell>
      <ComingSoonPage
        title="NCAA Basketball"
        subtitle="NCAA basketball analytics, projections, and matchup data are not yet available."
      />
    </AppShell>
  );
}
