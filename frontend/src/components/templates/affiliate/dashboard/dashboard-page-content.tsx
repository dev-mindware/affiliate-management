import { DashboardContent } from "@/components/affiliate/dashboard/dashboard-content";

type DashboardPageContentProps = {
  mindgestAppUrl: string;
};

export function DashboardPageContent({ mindgestAppUrl }: DashboardPageContentProps) {
  return <DashboardContent mindgestAppUrl={mindgestAppUrl} />;
}
