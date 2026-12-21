import { use } from "react";
import { PageWrapper } from "@/components";
import { CommissionDetailContent } from "@/components/affiliate";

export default function CommissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <PageWrapper subRoute="Detalhes da Comissão">
      <CommissionDetailContent id={id} />
    </PageWrapper>
  );
}
