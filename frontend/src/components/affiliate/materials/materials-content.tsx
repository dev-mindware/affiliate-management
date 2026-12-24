"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  MARKETING_ASSETS,
  REFERRAL_LINK_PLACEHOLDER,
  MarketingAsset,
} from "@/constants/marketing-materials";
import { buildReferralLink } from "@/lib/referral";
import { useProfile } from "@/hooks/affiliate";
import { MaterialsHeaderBanner } from "./materials-header-banner";
import { AssetCard } from "./asset-card";
import { AssetLightboxModal } from "./asset-lightbox-modal";
import { SalesCopiesSection } from "./sales-copies-section";
import { MarketingTipsCard } from "./marketing-tips-card";

export function MaterialsContent({ mindgestAppUrl }: { mindgestAppUrl: string }) {
  const { data: profile } = useProfile();
  const referralLink = buildReferralLink(mindgestAppUrl, profile?.codigo_afiliado);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activePreview, setActivePreview] = useState<MarketingAsset | null>(null);

  const filteredAssets =
    selectedCategory === "all"
      ? MARKETING_ASSETS
      : MARKETING_ASSETS.filter((item) => item.category === selectedCategory);

  function copyToClipboard(text: string, title: string) {
    if (text.includes(REFERRAL_LINK_PLACEHOLDER)) {
      toast.error("O seu link de parceiro ainda não carregou. Tente novamente.");
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success(`Texto "${title}" copiado com sucesso!`))
      .catch(() => toast.error("Não foi possível copiar o texto."));
  }

  return (
    <div className="flex flex-col gap-8">
      <MaterialsHeaderBanner
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* GRID DE ARTES */}
      <div
        data-tour="art-cards-grid"
        className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5"
      >
        {filteredAssets.map((asset) => (
          <AssetCard
            key={asset.id}
            asset={asset}
            onPreview={setActivePreview}
          />
        ))}
      </div>

      <SalesCopiesSection referralLink={referralLink} onCopy={copyToClipboard} />

      <MarketingTipsCard />

      <AssetLightboxModal
        asset={activePreview}
        onClose={() => setActivePreview(null)}
      />
    </div>
  );
}
