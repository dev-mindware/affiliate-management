import { MaterialsContent, PageWrapper, TitleList } from "@/components";
import { getMindgestAppUrl } from "@/lib/referral";

// O link depende de uma variável de ambiente lida em cada pedido.
export const dynamic = "force-dynamic";

export default function MateriaisPage() {
  return (
    <PageWrapper subRoute="Materiais de Apoio" tourId="materiais">
      <div className="space-y-6">
        <TitleList
          title="Materiais de Apoio & Divulgação"
          suTitle="Banners oficiais, artes promocionais e textos comerciais para impulsionar as suas indicações do Mindgest."
        />
        <MaterialsContent mindgestAppUrl={getMindgestAppUrl()} />
      </div>
    </PageWrapper>
  );
}
