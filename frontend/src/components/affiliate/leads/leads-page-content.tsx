"use client";

import { Button, TitleList } from "@/components";
import { LeadList } from "./lead-list";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { useModalStore } from "@workspace/hooks";

export function LeadsPageContent() {
  const { openModal } = useModalStore();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <TitleList
          title="Leads"
          suTitle="Acompanhe e faça a gestão dos seus potenciais clientes."
        />
        <Button
          className="flex items-center gap-2"
          onClick={() => openModal("create-lead")}
        >
          <Plus className="size-4" />
          Novo Lead
        </Button>
      </div>

      <Suspense fallback={<div>A carregar leads...</div>}>
        <LeadList />
      </Suspense>
    </div>
  );
}

