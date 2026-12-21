"use client";

import { useState } from "react";
import Link from "next/link";
import { useDashboardChart, useDashboardKPIs, useProfile, useWithdrawalRequests } from "@/hooks/affiliate";
import { useModalStore } from "@workspace/hooks";
import { toast } from "sonner";
import {
  Badge,
  Button,
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  Column,
  GenericTable,
  Icon,
  ItemStatusBadge,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  TitleList,
} from "@workspace/ui";
import { formatCurrency, formatDate } from "@workspace/utils";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  KpiMetricCard,
  OverviewSectionCard,
  PartnerQuickActions,
} from "./widgets";

const levelLabels: Record<string, string> = {
  none: "Sem nível",
  silver: "Silver Partner",
  gold: "Gold Partner",
  platinum: "Platinum Partner",
  elite: "Elite Partner",
};

const certificationLabels: Record<string, string> = {
  not_eligible: "Ainda não elegível",
  eligible: "Elegível para certificação",
  approved: "Parceiro certificado",
  rejected: "Certificação rejeitada",
};

const chartConfig = {
  comissao: { label: "Comissões", color: "var(--primary)" },
} satisfies ChartConfig;

const compactCurrency = (value: number) =>
  new Intl.NumberFormat("pt-AO", { notation: "compact", maximumFractionDigits: 1 }).format(value);

type DashboardContentProps = {
  /** URL público do app MindGest (link de indicação). Passado pelo server component. */
  mindgestAppUrl: string;
};

const withdrawalColumns: Column<any>[] = [
  {
    key: "created_at",
    header: "Data",
    render: (_, item) => <div className="text-sm">{formatDate(item.created_at)}</div>,
  },
  {
    key: "valor",
    header: "Valor",
    render: (_, item) => <div className="text-sm font-medium">{formatCurrency(item.valor)}</div>,
  },
  {
    key: "status",
    header: "Estado",
    render: (_, item) => <ItemStatusBadge status={item.status} />,
  },
  {
    key: "conta",
    header: "Conta Bancária",
    render: (_, item) => (
      <div className="text-sm text-muted-foreground">
        {[item.banco, item.conta_bancaria].filter(Boolean).join(" - ") || "—"}
      </div>
    ),
  },
  {
    key: "comprovativo",
    header: "Comprovativo",
    render: (_, item) =>
      item.comprovativo_url ? (
        <a
          href={item.comprovativo_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-primary hover:underline"
        >
          Ver
        </a>
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      ),
  },
];

export function DashboardContent({ mindgestAppUrl }: DashboardContentProps) {
  const [chartPeriod, setChartPeriod] = useState<"monthly" | "annual">("monthly");
  const { data: kpis, isLoading: isKPIsLoading } = useDashboardKPIs();
  const { data: chartDataRaw, isLoading: isChartLoading } = useDashboardChart(chartPeriod);
  const { data: withdrawals, isLoading: isWithdrawalsLoading } = useWithdrawalRequests(undefined, 5);
  const { data: profile } = useProfile();
  const { openModal } = useModalStore();

  const chartData = (chartDataRaw || []).map((item: any) => ({
    date: item.date,
    label: item.label ?? item.date,
    comissao: Number(item.comissao || 0),
  }));

  if (isKPIsLoading) {
    return (
      <div className="flex flex-col gap-5 md:gap-6">
        <Skeleton className="h-14 w-full rounded-lg" />
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
          <Skeleton className="h-[320px] lg:col-span-2 w-full rounded-lg" />
          <Skeleton className="h-[320px] w-full rounded-lg" />
        </div>
      </div>
    );
  }

  const program = kpis?.partner_program;
  const progressValue = program?.next_level
    ? Math.min(100, (program.active_clients / (program.active_clients + program.clients_to_next_level)) * 100)
    : 100;

  const mindgestBase = mindgestAppUrl.replace(/\/+$/, "");
  const referralLink = profile?.codigo_afiliado
    ? `${mindgestBase}/auth/register?ref=${profile.codigo_afiliado}`
    : "";

  const currentLevelLabel =
    levelLabels[program?.partner_level ?? "none"] ?? "Parceiro Mindware";

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* ── Row 1: Header & Toolbar (Nora AdaptiveRoleDashboardShell pattern) ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TitleList
          title={profile?.nome_completo ? `Olá, ${profile.nome_completo}` : "Painel do Parceiro"}
          suTitle="Resumo financeiro, evolução de comissões e desempenho da sua rede de indicações."
        />
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Select
            value={chartPeriod}
            onValueChange={(val) => setChartPeriod(val as "monthly" | "annual")}
          >
            <SelectTrigger className="w-[140px] h-9 text-xs">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="monthly" className="text-xs">Este mês</SelectItem>
              <SelectItem value="annual" className="text-xs">Este ano</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            size="sm"
            onClick={() => openModal("create-lead")}
            className="gap-1.5"
          >
            <Icon name="UserPlus" className="size-3.5" />
            <span>Novo Lead</span>
          </Button>
        </div>
      </div>

      {/* ── Row 2: KPI Grid (4 balanced cards — Nora MindgestKpiGrid pattern) ── */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 md:gap-4 lg:grid-cols-4">
        <KpiMetricCard
          dataTour="kpi-available"
          label="Saldo Disponível"
          value={kpis?.available_balance || 0}
          format="currency"
          icon="Wallet"
          variant="primary"
          badgeText="Pronto a retirar"
        />
        <KpiMetricCard
          dataTour="kpi-pending"
          label="Saldo Pendente"
          value={kpis?.pending_balance || 0}
          format="currency"
          icon="Clock"
          variant="amber"
          badgeText="Em validação"
        />
        <KpiMetricCard
          dataTour="kpi-total"
          label="Total Ganho"
          value={kpis?.total_earned || 0}
          format="currency"
          icon="BadgeDollarSign"
          variant="emerald"
          badgeText="Histórico total"
        />
        <KpiMetricCard
          dataTour="kpi-clients"
          label="Clientes Ativos"
          value={program?.active_clients ?? 0}
          icon="Users"
          variant="primary"
          badgeText={
            kpis?.rank_info
              ? `${kpis.rank_info.rank}º lugar no ranking`
              : "Subscrições ativas"
          }
        />
      </section>

      {/* ── Row 3: Charts Row (2/3 AreaChart + 1/3 Carreira & Ranking — 1 card per cell) ── */}
      <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OverviewSectionCard
            dataTour="commission-chart"
            title="Evolução das Comissões"
            icon="TrendingUp"
          >
            <p className="text-xs text-muted-foreground mb-3">
              {chartPeriod === "monthly"
                ? "Total de comissões por dia no mês atual"
                : "Total de comissões por mês no ano atual"}
            </p>
            {isChartLoading ? (
              <Skeleton className="h-[260px] w-full rounded-md" />
            ) : (
              <ChartContainer config={chartConfig} className="h-[260px] w-full">
                <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillComissao" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={20}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    tickFormatter={(v) => compactCurrency(Number(v))}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value, name) => (
                          <div className="flex w-full items-center justify-between gap-4 text-xs">
                            <span className="text-muted-foreground">
                              {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
                            </span>
                            <span className="font-semibold tabular-nums text-foreground">
                              {formatCurrency(Number(value))}
                            </span>
                          </div>
                        )}
                      />
                    }
                  />
                  <Area
                    dataKey="comissao"
                    type="monotone"
                    stroke="var(--primary)"
                    fill="url(#fillComissao)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            )}
          </OverviewSectionCard>
        </div>

        <div>
          <OverviewSectionCard
            dataTour="partner-program"
            title="Carreira & Ranking"
            icon="Award"
            href="/ranking"
            actionLabel="Ver ranking"
          >
            <div className="flex flex-col justify-between h-full gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{currentLevelLabel}</Badge>
                  {program && (
                    <Badge variant={program.certification_status === "approved" ? "default" : "outline"}>
                      {certificationLabels[program.certification_status] ?? program.certification_status}
                    </Badge>
                  )}
                </div>

                {kpis?.rank_info && (
                  <div
                    data-tour="kpi-rank"
                    className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <Icon name="Trophy" className="size-4 text-primary" />
                      <span className="text-xs font-medium text-muted-foreground">Sua Posição</span>
                    </div>
                    <span className="text-sm font-bold text-foreground">
                      {kpis.rank_info.rank}º Lugar
                    </span>
                  </div>
                )}

                {program && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <strong className="text-foreground">{program.active_clients}</strong> clientes ativos
                    {program.next_level
                      ? ` · faltam ${program.clients_to_next_level} para ${levelLabels[program.next_level]}`
                      : " · nível máximo alcançado"}
                  </p>
                )}
              </div>

              {program && (
                <div data-tour="level-progress" className="space-y-2 pt-2 border-t">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Bónus recorrente</span>
                    <span className="font-semibold text-primary">{program.recurring_bonus_percent}%</span>
                  </div>
                  <Progress value={progressValue} />
                </div>
              )}
            </div>
          </OverviewSectionCard>
        </div>
      </div>

      {/* ── Row 4: Bottom Row (2/3 Link de Indicação + 1/3 Ações Rápidas — 1 card per cell) ── */}
      <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <OverviewSectionCard
            title="Link de Afiliado & Código Exclusivo"
            icon="Link"
            headerAction={
              profile?.codigo_afiliado ? (
                <Button variant="outline" size="sm" asChild className="gap-1.5 h-8 text-xs">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Olá! Registe a sua empresa no software de faturação certificado Mindgest através deste link: ${referralLink}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="Share2" className="size-3.5 text-muted-foreground" />
                    <span>WhatsApp</span>
                  </a>
                </Button>
              ) : undefined
            }
          >
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Partilhe o seu código ou link oficial para vincular novos clientes do Mindgest à sua conta.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  data-tour="referral-code"
                  className="rounded-md border bg-muted/20 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Código
                    </span>
                    <p className="text-sm font-mono font-bold text-primary truncate select-all">
                      {profile?.codigo_afiliado || "..."}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!profile?.codigo_afiliado}
                    onClick={() => {
                      if (profile?.codigo_afiliado) {
                        navigator.clipboard.writeText(profile.codigo_afiliado);
                        toast.success("Código de afiliado copiado!");
                      }
                    }}
                    className="h-8 px-2.5 shrink-0"
                  >
                    <Icon name="Copy" className="size-3.5" />
                  </Button>
                </div>

                <div
                  data-tour="referral-link"
                  className="sm:col-span-2 rounded-md border bg-muted/20 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Link Oficial de Indicação
                    </span>
                    <p className="text-xs font-mono text-foreground/80 truncate select-all">
                      {referralLink || `${mindgestBase}/auth/register?ref=...`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      disabled={!referralLink}
                      onClick={() => {
                        if (referralLink) {
                          navigator.clipboard.writeText(referralLink);
                          toast.success("Link de convite copiado!");
                        }
                      }}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Icon name="Copy" className="size-3.5" />
                      <span>Copiar</span>
                    </Button>
                    {referralLink && (
                      <Button variant="outline" size="icon" asChild className="size-8" title="Testar link">
                        <a href={referralLink} target="_blank" rel="noopener noreferrer">
                          <Icon name="ExternalLink" className="size-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div
                data-tour="materials-banner"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t text-xs"
              >
                <span className="text-muted-foreground">
                  Precisa de banners e roteiros de vendas para divulgar o Mindgest?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" asChild className="h-7 text-xs gap-1">
                    <a href="/mindgest-materiais-parceiros.zip" download>
                      <Icon name="Download" className="size-3" />
                      <span>ZIP</span>
                    </a>
                  </Button>
                  <Button variant="ghost" size="sm" asChild className="h-7 text-xs text-primary gap-1">
                    <Link href="/materiais">
                      <span>Ver Materiais</span>
                      <Icon name="ArrowRight" className="size-3" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </OverviewSectionCard>
        </div>

        <div>
          <PartnerQuickActions
            actions={[
              {
                label: "Registar Novo Lead",
                icon: "UserPlus",
                variant: "default",
                onClick: () => openModal("create-lead"),
              },
              {
                label: "Solicitar Saque",
                icon: "Wallet",
                href: "/wallet",
              },
              {
                label: "Simular Comissões",
                icon: "Calculator",
                href: "/simulador",
              },
              {
                label: "Tabela de Planos & Comissões",
                icon: "Layers",
                href: "/services",
              },
            ]}
          />
        </div>
      </div>

      {/* ── Row 5: Levantamentos Recentes ── */}
      <OverviewSectionCard
        dataTour="recent-withdrawals"
        title="Levantamentos Recentes"
        icon="History"
        href="/wallet"
        actionLabel="Ver todos"
      >
        <div className="block sm:hidden space-y-2.5 w-full">
          {isWithdrawalsLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-md" />
            ))
          ) : !withdrawals || withdrawals.length === 0 ? (
            <div className="text-center py-8 px-4 rounded-md border bg-muted/20 text-muted-foreground text-xs">
              <Icon name="History" className="size-8 mx-auto mb-2 opacity-50" />
              Ainda não solicitou nenhum levantamento.
            </div>
          ) : (
            withdrawals.slice(0, 5).map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-md border bg-background hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Icon name="ArrowUpRight" className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{formatCurrency(item.valor)}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDate(item.created_at)}</p>
                    {(item.banco || item.conta_bancaria) && (
                      <p className="text-[10px] text-muted-foreground/80 truncate">
                        {[item.banco, item.conta_bancaria].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                  <ItemStatusBadge status={item.status} />
                  {item.comprovativo_url && (
                    <a
                      href={item.comprovativo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-primary hover:underline font-semibold"
                    >
                      Comprovativo
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden sm:block w-full">
          <GenericTable
            data={(withdrawals || []).slice(0, 5)}
            columns={withdrawalColumns}
            isLoading={isWithdrawalsLoading}
            emptyTitle="Sem levantamentos"
            emptyDescription="Ainda não solicitou nenhum levantamento."
            emptyIcon="History"
          />
        </div>
      </OverviewSectionCard>
    </div>
  );
}
