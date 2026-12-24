import { PageWrapper, ServicesPageContent } from "@/components";
import { Suspense } from "react";

export default function ServicesPage() {
  return (
    <PageWrapper subRoute="Planos">
      <Suspense fallback={<div>A carregar planos...</div>}>
        <ServicesPageContent />
      </Suspense> 
    </PageWrapper>
  );
}
