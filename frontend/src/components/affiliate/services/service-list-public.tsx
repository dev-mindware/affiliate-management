"use client";

import { useDashboardKPIs, usePartnerProgramPlans, useProfile } from "@/hooks/affiliate";
import {
  Badge,
  Button,
  Column,
  GenericTable,
  Icon,
  ItemStatusBadge,
  ListSkeleton,
  RequestError,
} from "@workspace/ui";
import { PartnerProgramPlan } from "@workspace/types/affiliate";
import { formatCurrency } from "@workspace/utils";
import { supportWhatsappUrl } from "@/constants/support";
import { MobileCard } from "@/components/shared/mobile-card";

// Igual à regra da API: a certificação fica disponível a partir de 15 clientes ativos.
const CERTIFICATION_MIN_CLIENTS = 15;

export function ServiceListPublic() {
  const {
    data: plans,
    isLoading: isPlansLoading,
    isError: isPlansError,
    refetch: refetchPlans,
  } = usePartnerProgramPlans();

  const { data: kpis } = useDashboardKPIs();
  const { data: profile } = useProfile();
  const certificationStatus = kpis?.partner_program?.certification_status;
  const isCertified = certificationStatus === "approved";

  const planStatus = (plan: PartnerProgramPlan) =>
    !plan.certified_only || isCertified ? (
      <ItemStatusBadge status="active" />
    ) : (
      <Badge variant="outline">Requer certificação</Badge>
    );

  const missingClients = Math.max(
    0,
    CERTIFICATION_MIN_CLIENTS - (kpis?.partner_program?.active_clients ?? 0),
  );
  const canRequestCertification =
    certificationStatus === "eligible" || certificationStatus === "rejected";

  const planColumns: Column<PartnerProgramPlan>[] = [
    {
      key: "name",
      header: "Plano",
      render: (_, item) => (
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">{item.name}</span>
            {item.certified_only && (
              <Badge variant={isCertified ? "default" : "outline"}>Certificado</Badge>
            )}
          </div>
          {item.description && <span className="line-clamp-1 text-xs text-muted-foreground">{item.description}</span>}
        </div>
      ),
    },
    {
      key: "price",
      header: "Valor base",
      render: (_, item) => (
        <div className="text-sm text-foreground">
          {formatCurrency(item.price)}
        </div>
      ),
    },
    {
      key: "first_monthly_percent",
      header: "Primeiro pagamento",
      render: (_, item) => (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="border-primary/20 bg-primary/10 text-primary">
            {`${item.first_monthly_percent}%`}
          </Badge>
          <span className="text-sm font-semibold text-primary">
            {formatCurrency((item.price * item.first_monthly_percent) / 100)}
          </span>
        </div>
      ),
    },
    {
      key: "recurring_monthly_percent",
      header: "Recorrente",
      render: (_, item) => (
        <div className="text-sm text-foreground">
          {`${item.recurring_monthly_percent}% + bónus de nível`}
        </div>
      ),
    },
    {
      key: "active",
      header: "Estado",
      render: (_, item) => planStatus(item),
    },
  ];

  return (
    <div className="space-y-4">
      {kpis?.partner_program && !isCertified && (
        <div className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">O plano PRO exige certificação</h2>
            <p className="text-sm text-muted-foreground">
              Sem certificação, as vendas PRO não geram comissão.{" "}
              {canRequestCertification
                ? "Já pode pedir a sua."
                : `Pode pedi-la a partir de ${CERTIFICATION_MIN_CLIENTS} clientes ativos. Faltam ${missingClients}.`}
            </p>
          </div>
          {canRequestCertification && (
            <Button asChild size="sm" className="shrink-0">
              <a
                href={supportWhatsappUrl(
                  `Olá! Sou o parceiro ${profile?.codigo_afiliado ?? ""} e quero pedir a certificação para vender o plano PRO.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="BadgeCheck" className="size-4" />
                Pedir certificação
              </a>
            </Button>
          )}
        </div>
      )}

      {isPlansLoading ? (
        <ListSkeleton />
      ) : isPlansError ? (
        <RequestError refetch={refetchPlans} message="Erro ao carregar planos Mindgest." />
      ) : (
        <>
          <div className="block sm:hidden space-y-3">
            {!plans || plans.length === 0 ? (
              <div className="text-center py-8 px-4 border rounded-2xl bg-card text-muted-foreground text-xs">
                De momento não existem planos Mindgest ativos para promoção.
              </div>
            ) : (
              plans.map((item) => (
                <MobileCard
                  key={item.id}
                  title={item.name}
                  subtitle={item.description || "Plano Mindgest"}
                  icon="Layers"
                  badge={planStatus(item)}
                  fields={[
                    { label: "Valor Base", value: formatCurrency(item.price) },
                    {
                      label: "1.º Pagamento",
                      value: `${item.first_monthly_percent}% (${formatCurrency((item.price * item.first_monthly_percent) / 100)})`,
                    },
                    { label: "Recorrente", value: `${item.recurring_monthly_percent}% + bónus` },
                  ]}
                />
              ))
            )}
          </div>

          <div className="hidden sm:block">
            <GenericTable<PartnerProgramPlan>
              data={plans || []}
              columns={planColumns}
              emptyTitle="Nenhum plano disponível"
              emptyDescription="De momento não existem planos Mindgest ativos para promoção."
              emptyIcon="FileText"
            />
          </div>
        </>
      )}
    </div>
  );
}
