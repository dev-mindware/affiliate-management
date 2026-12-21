"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { TitleList } from "@/components";
import {
  Button,
  Column,
  GenericTable,
  Icon,
  Input,
  ListSkeleton,
  RequestError,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui";
import { useMyClients } from "@/hooks/affiliate";
import { ReferredClient } from "@/services/client-service";
import { MobileCard } from "@/components/shared/mobile-card";
import { ArrowLeft, ArrowRight, SlidersHorizontal } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "NEW", label: "Novos Clientes" },
  { value: "RENEWED", label: "Renovações" },
  { value: "TRIALING", label: "Período de Teste (Trial)" },
  { value: "PENDING", label: "Pendentes" },
  { value: "EXPIRED", label: "Expirados" },
  { value: "CANCELLED", label: "Cancelados" },
];

const PLAN_OPTIONS = [
  { value: "BASE", label: "Base" },
  { value: "SMART", label: "Smart" },
  { value: "PRO", label: "Pro" },
];

export function ClientsPageContent() {
  const [search, setSearch] = useQueryState(
    "search",
    parseAsString.withDefault("").withOptions({ shallow: true }),
  );
  const [status, setStatus] = useQueryState(
    "status",
    parseAsString.withDefault("").withOptions({ shallow: true }),
  );
  const [plan, setPlan] = useQueryState(
    "plan",
    parseAsString.withDefault("").withOptions({ shallow: true }),
  );
  const [page, setPage] = useQueryState(
    "page",
    parseAsInteger.withDefault(1).withOptions({ shallow: true }),
  );

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState(status);
  const [draftPlan, setDraftPlan] = useState(plan);

  const router = useRouter();
  const limit = 10;

  const { data, isLoading, isError, refetch } = useMyClients({
    search: search || undefined,
    status: status || undefined,
    plan: plan || undefined,
    page,
    limit,
  });

  const activeFilterCount = (status ? 1 : 0) + (plan ? 1 : 0);

  const handleSearchChange = (value: string) => {
    setSearch(value || null);
    setPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatus(value === "ALL" ? null : value);
    setPage(1);
  };

  const handlePlanChange = (value: string) => {
    setPlan(value === "ALL" ? null : value);
    setPage(1);
  };

  const openMobileFilters = (open: boolean) => {
    if (open) {
      setDraftStatus(status);
      setDraftPlan(plan);
    }
    setMobileFiltersOpen(open);
  };

  const applyMobileFilters = () => {
    setStatus(draftStatus || null);
    setPlan(draftPlan || null);
    setPage(1);
    setMobileFiltersOpen(false);
  };

  const clearMobileFilters = () => {
    setDraftStatus("");
    setDraftPlan("");
    setStatus(null);
    setPlan(null);
    setPage(1);
    setMobileFiltersOpen(false);
  };

  const columns: Column<ReferredClient>[] = [
    {
      key: "company_name",
      header: "Empresa / Cliente",
      render: (_, item) => (
        <div className="flex flex-col">
          <span className="font-semibold text-foreground">{item.company_name}</span>
          <span className="text-xs text-muted-foreground">{item.company_email}</span>
        </div>
      ),
    },
    {
      key: "tax_number",
      header: "NIF",
      render: (_, item) => (
        <span className="font-mono text-sm text-foreground">
          {item.company_tax_number || "Não Informado"}
        </span>
      ),
    },
    {
      key: "name",
      header: "Proprietário",
      render: (_, item) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{item.name}</span>
          <span className="text-xs text-muted-foreground">{item.phone}</span>
        </div>
      ),
    },
    {
      key: "current_plan",
      header: "Plano",
      render: (_, item) => {
        const currentPlan = item.current_plan;
        const color =
          currentPlan === "PRO"
            ? "bg-primary/10 text-primary border-primary/20"
            : currentPlan === "SMART"
            ? "bg-muted text-foreground border-border"
            : "bg-muted text-muted-foreground border-border";
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${color}`}>
            {currentPlan}
          </span>
        );
      },
    },
    {
      key: "subscription_status",
      header: "Estado",
      render: (_, item) => {
        const subStatus = item.subscription_status;
        let color = "bg-muted text-muted-foreground border-border";
        let label = subStatus;

        if (subStatus === "NEW") {
          color = "bg-primary/10 text-primary border border-primary/20";
          label = "Nova Subscrição";
        } else if (subStatus === "RENEWED") {
          color = "bg-muted text-foreground border border-border";
          label = "Renovada";
        } else if (subStatus === "EXPIRED") {
          color = "bg-muted text-muted-foreground border border-border";
          label = "Expirada";
        } else if (subStatus === "CANCELLED") {
          color = "bg-destructive/10 text-destructive border border-destructive/20";
          label = "Cancelada";
        } else if (subStatus === "TRIALING") {
          color = "bg-muted text-muted-foreground border border-border";
          label = "Período de Teste";
        } else if (subStatus === "PENDING") {
          color = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
          label = "Pendente";
        }

        return (
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${color}`}>
            {label}
          </span>
        );
      },
    },
  ];

  if (isError) {
    return <RequestError refetch={refetch} message="Erro ao carregar clientes do MindGest" />;
  }

  return (
    <div className="space-y-6">
      <div data-tour="clients-header">
        <TitleList
          title="Meus Clientes Indicados"
          suTitle="Visualize as empresas registadas na plataforma principal que usaram o seu código de afiliado."
        />
      </div>

      {/* Desktop & Mobile Search + Filters */}
      <div
        data-tour="clients-search"
        className="flex flex-col md:grid md:grid-cols-3 gap-3 bg-card p-4 rounded-2xl border shadow-soft-sm"
      >
        <div className="flex items-center gap-2 md:contents">
          <div className="flex-1">
            <Input
              type="search"
              startIcon="Search"
              placeholder="Pesquisar por nome ou e-mail..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          <div className="md:hidden">
            <Sheet open={mobileFiltersOpen} onOpenChange={openMobileFilters}>
              <SheetTrigger asChild>
                <Button type="button" variant="outline" className="min-h-11 px-3 gap-2">
                  <SlidersHorizontal className="size-4" />
                  <span>Filtros</span>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex items-center justify-center size-5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl p-6 max-h-[85dvh] flex flex-col gap-5">
                <SheetHeader>
                  <SheetTitle>Filtrar Clientes</SheetTitle>
                </SheetHeader>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">Estado</label>
                    <Select
                      value={draftStatus || "ALL"}
                      onValueChange={(val) => setDraftStatus(val === "ALL" ? "" : val)}
                    >
                      <SelectTrigger className="w-full min-h-11">
                        <SelectValue placeholder="Todos os Estados" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Todos os Estados</SelectItem>
                        {STATUS_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">Plano</label>
                    <Select
                      value={draftPlan || "ALL"}
                      onValueChange={(val) => setDraftPlan(val === "ALL" ? "" : val)}
                    >
                      <SelectTrigger className="w-full min-h-11">
                        <SelectValue placeholder="Todos os Planos" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Todos os Planos</SelectItem>
                        {PLAN_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <SheetFooter className="flex-row gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1 min-h-11" onClick={clearMobileFilters}>
                    Limpar
                  </Button>
                  <Button type="button" className="flex-1 min-h-11" onClick={applyMobileFilters}>
                    Aplicar Filtros
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="hidden md:block">
          <Select value={status || "ALL"} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Todos os Estados" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os Estados</SelectItem>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="hidden md:block">
          <Select value={plan || "ALL"} onValueChange={handlePlanChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Todos os Planos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os Planos</SelectItem>
              {PLAN_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div data-tour="anti-churn-badge" className="rounded-2xl border bg-card p-3.5 flex items-center justify-between gap-3 text-xs shadow-soft-sm">
        <div className="flex items-center gap-2">
          <Icon name="ShieldAlert" className="size-4 text-primary shrink-0" />
          <span className="text-muted-foreground">
            <strong className="text-foreground">Prevenção Anti-Churn:</strong> Dispõe de 7 dias de carência para auxiliar clientes com pagamento pendente a renovar a licença e manter a sua comissão recorrente.
          </span>
        </div>
      </div>

      {isLoading ? (
        <ListSkeleton />
      ) : (
        <div className="space-y-4">
          <div className="block sm:hidden space-y-3">
            {!data?.data || data.data.length === 0 ? (
              <div className="text-center py-8 px-4 border rounded-2xl bg-card text-muted-foreground text-xs">
                Os clientes que usarem o seu código de afiliado aparecerão aqui assim que se registarem.
              </div>
            ) : (
              data.data.map((item) => {
                const currentPlan = item.current_plan;
                const planColor =
                  currentPlan === "PRO"
                    ? "bg-primary/10 text-primary border-primary/20"
                    : "bg-muted text-foreground border-border";

                return (
                  <MobileCard
                    key={item.id}
                    title={item.company_name}
                    subtitle={item.company_email}
                    icon="Building"
                    badge={
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${planColor}`}>
                        {currentPlan}
                      </span>
                    }
                    fields={[
                      { label: "Proprietário", value: item.name },
                      { label: "Contacto", value: item.phone || "—" },
                    ]}
                    footerAction={
                      <Link
                        href={`/clientes/${item.id}`}
                        className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Ver Detalhes <Icon name="ChevronRight" className="size-3.5" />
                      </Link>
                    }
                    onClick={() => router.push(`/clientes/${item.id}`)}
                  />
                );
              })
            )}
          </div>

          <div data-tour="clients-table" className="hidden sm:block">
            <GenericTable<ReferredClient>
              data={data?.data || []}
              columns={columns}
              emptyTitle="Nenhum cliente indicado encontrado"
              emptyDescription="Os clientes que usarem o seu código de afiliado aparecerão aqui assim que se registarem."
              emptyIcon="Users"
            />
          </div>

          {data && data.totalPages > 1 && (
            <div data-tour="clients-support-note" className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t text-xs sm:text-sm">
              <span className="text-muted-foreground">
                Página {data.page} de {data.totalPages} ({data.total} clientes no total)
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!data.hasPrevious}
                  onClick={() => setPage(Math.max(1, page - 1))}
                  className="flex-1 sm:flex-none min-h-11 sm:min-h-9 gap-1.5"
                >
                  <ArrowLeft className="size-4" /> Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!data.hasNext}
                  onClick={() => setPage(Math.min(data.totalPages, page + 1))}
                  className="flex-1 sm:flex-none min-h-11 sm:min-h-9 gap-1.5"
                >
                  Próximo <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
