import { use } from "react";
import { PageWrapper } from "@/components";
import { LeadDetailContent } from "@/components/affiliate";

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <PageWrapper subRoute="Detalhes do Lead">
      <LeadDetailContent id={id} />
    </PageWrapper>
  );
}
