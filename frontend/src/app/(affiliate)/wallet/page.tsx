import { PageWrapper, TitleList } from "@/components";
import { WalletContent } from "@/components/affiliate/wallet/wallet-content";
import { Suspense } from "react";

export default function WalletPage() {
  return (
    <PageWrapper subRoute="Carteira" tourId="wallet">
      <div className="space-y-6">
        <TitleList
          title="Carteira"
          suTitle="Acompanhe o seu saldo e peça levantamentos."
        />
        <Suspense fallback={<div>Carregando carteira...</div>}>
          <WalletContent />
        </Suspense>
      </div>
    </PageWrapper>
  );
}
