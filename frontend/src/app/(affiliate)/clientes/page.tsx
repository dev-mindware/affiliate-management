import { Suspense } from "react";
import { PageWrapper } from "@/components";
import { ClientsPageContent } from "@/components/affiliate";
import { ListSkeleton } from "@workspace/ui";

export default function ClientesPage() {
  return (
    <PageWrapper subRoute="Meus Clientes" tourId="clientes">
      <Suspense fallback={<ListSkeleton />}>
        <ClientsPageContent />
      </Suspense>
    </PageWrapper>
  );
}
