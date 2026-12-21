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
  Skeleton,
} from "@workspace/ui";
import { formatCurrency, formatDate } from "@workspace/utils";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  KpiMetricCard,
  OverviewSectionCard,
  PartnerHeaderBanner,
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
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-28 sm:h-32 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-[350px] w-full rounded-2xl" />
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
    <div className="space-y-6">
      {/* ── Banner de Boas-Vindas & Ações Rápidas (Estilo Nora) ── */}
      <PartnerHeaderBanner
        userName={profile?.nome_completo}
        levelLabel={currentLevelLabel}
        actions={[
          {
            label: "Novo Lead",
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
            label: "Materiais",
            icon: "FolderDown",
            href: "/materiais",
          },
        ]}
      />

      {/* ── Grelha de KPIs Padronizada ── */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
          badgeText="Subscrições"
        />
        {kpis?.rank_info && (
          <KpiMetricCard
            dataTour="kpi-rank"
            label="Sua Posição"
            value={`${kpis.rank_info.rank}º Lugar`}
            icon="Trophy"
            variant="primary"
            badgeText={
              kpis.rank_info.distance_to_next > 0
                ? `Faltam ${kpis.rank_info.distance_to_next} clientes`
                : "No topo do ranking"
            }
            className="col-span-2 sm:col-span-1"
          />
        )}
      </section>

      {/* ── Layout Assimétrico 2/3 + 1/3: Gráfico + Ações Rápidas / Carreira ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <OverviewSectionCard
            dataTour="commission-chart"
            title="Evolução das Comissões"
            icon="TrendingUp"
            headerAction={
              <div className="inline-flex rounded-xl border bg-muted/50 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setChartPeriod("monthly")}
                  className={`rounded-lg px-3 py-1 font-medium transition-all ${
                    chartPeriod === "monthly"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setChartPeriod("annual")}
                  className={`rounded-lg px-3 py-1 font-medium transition-all ${
                    chartPeriod === "annual"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Anual
                </button>
              </div>
            }
          >
            <p className="text-xs text-muted-foreground mb-4">
              {chartPeriod === "monthly"
                ? "Total de comissões por dia (mês atual)"
                : "Total de comissões por mês (ano atual)"}
            </p>
            {isChartLoading ? (
              <Skeleton className="h-[240px] sm:h-[300px] w-full rounded-xl" />
            ) : (
              <ChartContainer config={chartConfig} className="h-[240px] sm:h-[300px] w-full">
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
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ChartContainer>
            )}
          </OverviewSectionCard>
        </div>

        <div className="space-y-6">
          <PartnerQuickActions
            actions={[
              {
                label: "Registar Novo Lead",
                icon: "UserPlus",
                variant: "default",
                onClick: () => openModal("create-lead"),
              },
              {
                label: "Simular Comissões",
                icon: "Calculator",
                href: "/simulador",
              },
              {
                label: "Ver Meus Clientes",
                icon: "Building2",
                href: "/clientes",
              },
              {
                label: "Tabela de Planos & Comissões",
                icon: "Layers",
                href: "/services",
              },
            ]}
          />

          {program && (
            <OverviewSectionCard
              dataTour="partner-program"
              title="Progresso de Nível"
              icon="Award"
              href="/sobre"
              actionLabel="Regras"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{currentLevelLabel}</Badge>
                  <Badge variant={program.certification_status === "approved" ? "default" : "outline"}>
                    {certificationLabels[program.certification_status] ?? program.certification_status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">{program.active_clients}</strong> clientes ativos
                  {program.next_level
                    ? ` · faltam ${program.clients_to_next_level} para ${levelLabels[program.next_level]}`
                    : " · nível máximo alcançado"}
                </p>
                <div data-tour="level-progress" className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Bónus recorrente</span>
                    <span className="font-semibold text-primary">{program.recurring_bonus_percent}%</span>
                  </div>
                  <Progress value={progressValue} />
                </div>
              </div>
            </OverviewSectionCard>
          )}
        </div>
      </div>

      {/* ── Link de Afiliado & Código Exclusivo ── */}
      <OverviewSectionCard
        title="Seu Link de Afiliado & Código Exclusivo"
        icon="Link"
        headerAction={
          profile?.codigo_afiliado ? (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Olá! Registe a sua empresa no software de faturação certificado Mindgest através deste link: ${referralLink}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="Share2" className="size-3.5 text-muted-foreground" />
                <span>Partilhar no WhatsApp</span>
              </a>
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Partilhe este link com novos clientes do Mindgest para vincular comissões perpétuas.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div
              data-tour="referral-code"
              className="rounded-xl border bg-background/80 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Código de Afiliado
                </span>
                <p className="text-base font-mono font-bold text-primary truncate select-all">
                  {profile?.codigo_afiliado || "A carregar..."}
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
                className="gap-1.5 shrink-0"
              >
                <Icon name="Copy" className="size-3.5" />
                <span>Copiar</span>
              </Button>
            </div>

            <div
              data-tour="referral-link"
              className="md:col-span-2 rounded-xl border bg-background/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5 flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Link Oficial de Indicação
                </span>
                <p className="text-xs font-mono text-foreground/80 truncate select-all">
                  {referralLink || `${mindgestBase}/auth/register?ref=...`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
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
                  className="gap-1.5"
                >
                  <Icon name="Copy" className="size-3.5" />
                  <span>Copiar Link</span>
                </Button>
                {referralLink && (
                  <Button variant="outline" size="icon" asChild title="Testar link no navegador">
                    <a href={referralLink} target="_blank" rel="noopener noreferrer">
                      <Icon name="ExternalLink" className="size-3.5" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </OverviewSectionCard>

      {/* ── Materiais de Apoio Callout ── */}
      <OverviewSectionCard
        dataTour="materials-banner"
        title="Materiais de Apoio & Divulgação"
        icon="FolderDown"
        href="/materiais"
        actionLabel="Ver Materiais"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            Banners oficiais do Mindgest e roteiros de vendas para divulgar e aumentar as suas comissões.
          </p>
          <Button variant="outline" size="sm" asChild className="gap-1.5 self-start sm:self-auto shrink-0">
            <a href="/mindgest-materiais-parceiros.zip" download>
              <Icon name="Download" className="size-3.5" />
              <span>Baixar ZIP (2.8 MB)</span>
            </a>
          </Button>
        </div>
      </OverviewSectionCard>

      {/* ── Levantamentos Recentes ── */}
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
              <Skeleton key={index} className="h-16 w-full rounded-xl" />
            ))
          ) : !withdrawals || withdrawals.length === 0 ? (
            <div className="text-center py-8 px-4 rounded-xl border bg-muted/20 text-muted-foreground text-xs">
              <Icon name="History" className="size-8 mx-auto mb-2 opacity-50" />
              Ainda não solicitou nenhum levantamento.
            </div>
          ) : (
            withdrawals.slice(0, 5).map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-xl border bg-background hover:bg-muted/40 transition-colors"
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
