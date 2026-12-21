import { use } from "react";
import { PageWrapper } from "@/components";
import { ClientDetailContent } from "@/components/affiliate";

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <PageWrapper subRoute="Detalhes do Cliente">
      <ClientDetailContent id={id} />
    </PageWrapper>
  );
}
