import { DashboardPageContent, PageWrapper } from "@/components";
import { getMindgestAppUrl } from "@/lib/referral";
import { Suspense } from "react";

export default function DashboardPage() {
  const mindgestAppUrl = getMindgestAppUrl();

  return (
    <PageWrapper subRoute="Painel" tourId="dashboard">
      <Suspense fallback={<div>A carregar o painel...</div>}>
        <DashboardPageContent mindgestAppUrl={mindgestAppUrl} />
      </Suspense>
    </PageWrapper>
  );
}
