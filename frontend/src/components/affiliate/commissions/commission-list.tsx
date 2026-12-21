"use client";

import { useMemo } from "react";
import { useQueryState, parseAsString } from "nuqs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommissions } from "@/hooks/affiliate";
import {
  GenericTable,
  Column,
  ListSkeleton,
  RequestError,
  ItemStatusBadge,
  ButtonOnlyAction,
  Icon,
} from "@workspace/ui";
import { Commission, CommissionStatus } from "@workspace/types/affiliate";
import { formatCurrency, formatDate } from "@workspace/utils";
import { useModalStore } from "@workspace/hooks";
import { MobileCard } from "@/components/shared/mobile-card";
import { PartnerFilterBar } from "@/components/shared/partner-filter-bar";

export function CommissionList() {
  const [searchParam, setSearchParam] = useQueryState(
    "search",
    parseAsString.withDefault("").withOptions({ shallow: true }),
  );
  const [statusParam, setStatusParam] = useQueryState(
    "status",
    parseAsString.withDefault("").withOptions({ shallow: true }),
  );
  const status = (statusParam || undefined) as CommissionStatus | undefined;
  const router = useRouter();

  const { data, isLoading, isError, refetch } = useCommissions({ status });
  const { openModal } = useModalStore();

  const filteredData = useMemo(() => {
    const items = data || [];
    const term = searchParam.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => item.client_nome?.toLowerCase().includes(term));
  }, [data, searchParam]);

  const columns: Column<Commission>[] = [
    {
      key: "client_nome",
      header: "Cliente",
      render: (_, item) => <div className="font-medium text-foreground">{item.client_nome}</div>,
    },
    {
      key: "valor_servico",
      header: "Valor Venda",
      render: (_, item) => <div className="text-sm text-foreground">{formatCurrency(item.valor_servico)}</div>,
    },
    {
      key: "valor_comissao",
      header: "Comissão",
      render: (_, item) => (
        <div className="text-sm font-semibold text-primary">{formatCurrency(item.valor_comissao)}</div>
      ),
    },
    {
      key: "data",
      header: "Data",
      render: (_, item) => <div className="text-sm text-muted-foreground">{formatDate(item.created_at)}</div>,
    },
    {
      key: "status",
      header: "Estado",
      render: (_, item) => <ItemStatusBadge status={item.status} />,
    },
    {
      key: "action",
      header: "Ações",
      render: (_, item) => (
        <ButtonOnlyAction
          data={item}
          actions={[
            {
              label: "Ver Detalhes",
              icon: "Info",
              onClick: (row) => openModal("view-commission-details", row),
            },
          ]}
        />
      ),
    },
  ];

  if (isLoading) return <ListSkeleton />;

  if (isError) {
    return <RequestError refetch={refetch} message="Erro ao carregar comissões" />;
  }

  return (
    <div className="space-y-4">
      <PartnerFilterBar
        search={searchParam}
        onSearchChange={(val) => setSearchParam(val || null)}
        searchPlaceholder="Pesquisar por cliente..."
        status={statusParam}
        onStatusChange={(val) => setStatusParam(val || null)}
        statusOptions={[
          { label: "Pendente", value: CommissionStatus.PENDING },
          { label: "Aprovado", value: CommissionStatus.APPROVED },
          { label: "Pago", value: CommissionStatus.PAID },
          { label: "Rejeitado", value: CommissionStatus.REJECTED },
        ]}
      />

      {/* Mobile View */}
      <div className="block sm:hidden space-y-3">
        {filteredData.length === 0 ? (
          <div className="text-center py-8 px-4 border rounded-2xl bg-card text-muted-foreground text-xs">
            Não existem comissões registadas com estes filtros.
          </div>
        ) : (
          filteredData.map((item) => (
            <MobileCard
              key={item.id}
              title={item.client_nome}
              subtitle={`Comissão: ${formatCurrency(item.valor_comissao)}`}
              icon="BadgeDollarSign"
              badge={<ItemStatusBadge status={item.status} />}
              fields={[
                { label: "Valor Venda", value: formatCurrency(item.valor_servico) },
                { label: "Data", value: formatDate(item.created_at) },
              ]}
              footerAction={
                <Link
                  href={`/commissions/${item.id}`}
                  className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  Ver Detalhes <Icon name="ChevronRight" className="size-3.5" />
                </Link>
              }
              onClick={() => router.push(`/commissions/${item.id}`)}
            />
          ))
        )}
      </div>

      {/* Desktop View */}
      <div className="hidden sm:block">
        <GenericTable<Commission>
          data={filteredData}
          columns={columns}
          emptyTitle="Nenhuma comissão encontrada"
          emptyDescription="Não existem comissões registadas com estes filtros."
          emptyIcon="Coins"
        />
      </div>
    </div>
  );
}
