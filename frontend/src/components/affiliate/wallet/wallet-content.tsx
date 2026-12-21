"use client";

import { useState } from "react";
import Link from "next/link";
import { useWallet, useWithdrawalRequests, useWalletChart, useProfile } from "@/hooks/affiliate";
import {
  Button,
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  Column,
  GenericTable,
  Icon,
  ItemStatusBadge,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@workspace/ui";
import { cn, formatCurrency, formatDate } from "@workspace/utils";
import { useModalStore } from "@workspace/hooks";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { KpiMetricCard, OverviewSectionCard } from "../dashboard/widgets";

const WITHDRAWAL_MINIMUM = 5000;

const chartConfig = {
  earned: { label: "Ganhos", color: "var(--primary)" },
  withdrawn: { label: "Levantado", color: "var(--muted-foreground)" },
} satisfies ChartConfig;

const compactCurrency = (value: number) =>
  new Intl.NumberFormat("pt-AO", { notation: "compact", maximumFractionDigits: 1 }).format(value);

type ChartTab = "earned" | "withdrawn";

const STATUS_CONFIG: Record<string, { icon: string; color: string; bgColor: string }> = {
  pending: { icon: "Clock", color: "text-amber-600 dark:text-amber-400", bgColor: "bg-amber-500/10" },
  approved: { icon: "CircleCheck", color: "text-emerald-600 dark:text-emerald-400", bgColor: "bg-emerald-500/10" },
  rejected: { icon: "XCircle", color: "text-destructive", bgColor: "bg-destructive/10" },
};

function WithdrawalActivityItem({ item }: { item: any }) {
  const status = (item.status ?? "").toLowerCase();
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;

  return (
    <div className="flex items-center gap-3 py-3 border-b last:border-b-0">
      <div className={cn("flex items-center justify-center h-10 w-10 rounded-2xl shrink-0", cfg.bgColor)}>
        <Icon name={cfg.icon as any} className={cn("size-4", cfg.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">Saque Solicitado</p>
        <p className="text-xs text-muted-foreground">{formatDate(item.created_at)}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-foreground">{formatCurrency(item.valor)}</p>
        <ItemStatusBadge status={item.status} />
      </div>
    </div>
  );
}

export function WalletContent() {
  const { data: wallet, isLoading: isLoadingWallet } = useWallet();
  const { data: profile } = useProfile();
  const { data: withdrawals, isLoading: isLoadingWithdrawals } = useWithdrawalRequests();
  const { data: chartData, isLoading: isLoadingChart } = useWalletChart();
  const { openModal } = useModalStore();
  const [chartTab, setChartTab] = useState<ChartTab>("earned");

  const canWithdraw = !!(wallet && wallet.saldo_disponivel >= WITHDRAWAL_MINIMUM);

  if (isLoadingWallet) {
    return (
      <div className="space-y-4 animate-in fade-in duration-500">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl hidden sm:block" />
        </div>
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  const columns: Column<any>[] = [
    { key: "data_solicitacao", header: "Data", render: (_, item) => <div className="text-sm">{formatDate(item.created_at)}</div> },
    { key: "valor", header: "Valor", render: (_, item) => <div className="text-sm font-medium">{formatCurrency(item.valor)}</div> },
    { key: "status", header: "Status", render: (_, item) => <ItemStatusBadge status={item.status} /> },
    { key: "conta", header: "Conta Bancária", render: (_, item) => <div className="text-sm text-muted-foreground">{[item.banco, item.conta_bancaria].filter(Boolean).join(" - ") || "—"}</div> },
    {
      key: "comprovativo",
      header: "Comprovativo",
      render: (_, item) =>
        item.comprovativo_url ? (
          <a href={item.comprovativo_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
            Ver
          </a>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── KPIs da Carteira ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div data-tour="wallet-available" className="rounded-2xl border bg-card p-5 shadow-soft-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Saldo Disponível
            </span>
            <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <Icon name="Wallet" className="size-4 text-primary" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-foreground">{formatCurrency(wallet?.saldo_disponivel ?? 0)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Limiar Mínimo: {formatCurrency(WITHDRAWAL_MINIMUM)}
            </p>
          </div>
          <Button
            data-tour="btn-request-withdrawal"
            className="w-full min-h-10"
            size="sm"
            onClick={() => openModal("request-withdrawal")}
            disabled={!canWithdraw}
          >
            <Icon name="ArrowUpRight" className="size-4 mr-1.5" />
            {canWithdraw ? "Solicitar Saque" : `Mínimo: ${formatCurrency(WITHDRAWAL_MINIMUM)}`}
          </Button>
        </div>

        <KpiMetricCard
          dataTour="wallet-pending"
          label="Saldo Pendente"
          value={wallet?.saldo_pendente ?? 0}
          format="currency"
          icon="Clock"
          variant="amber"
          badgeText="Em validação"
        />

        <KpiMetricCard
          label="Total Recebido"
          value={wallet?.total_levantado ?? 0}
          format="currency"
          icon="CircleCheck"
          variant="emerald"
          badgeText="Transferências pagas"
        />
      </div>

      {/* ── Coordenadas Bancárias & Condições ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <OverviewSectionCard
          dataTour="bank-details-card"
          title="Coordenadas Bancárias"
          icon="Landmark"
          href="/definitions"
          actionLabel="Alterar IBAN"
        >
          <p className="text-xs text-muted-foreground font-mono break-all">
            {[profile?.banco || "Banco não definido", profile?.conta_bancaria || "IBAN não cadastrado"].join(" • ")}
          </p>
        </OverviewSectionCard>

        <OverviewSectionCard dataTour="wallet-terms" title="Condições de Liquidação" icon="ShieldCheck">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Sem Taxas Administrativas:</strong> Receba 100% das suas comissões em 24h a 48h úteis diretamente na sua conta bancária.
          </p>
        </OverviewSectionCard>
      </div>

      {/* ── Gráfico de Evolução ── */}
      <OverviewSectionCard
        title="Evolução de Comissões (6 meses)"
        icon="TrendingUp"
        headerAction={
          <Tabs value={chartTab} onValueChange={(v) => setChartTab(v as ChartTab)}>
            <TabsList>
              <TabsTrigger value="earned" className="text-xs">Ganhos</TabsTrigger>
              <TabsTrigger value="withdrawn" className="text-xs">Saques</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      >
        {isLoadingChart ? (
          <Skeleton className="h-56 w-full rounded-xl" />
        ) : (
          <ChartContainer config={chartConfig} className="h-56 w-full">
            <AreaChart data={chartData ?? []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="wallet-chart-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={chartTab === "earned" ? "var(--primary)" : "var(--muted-foreground)"}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={chartTab === "earned" ? "var(--primary)" : "var(--muted-foreground)"}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={compactCurrency}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey={chartTab}
                stroke={chartTab === "earned" ? "var(--primary)" : "var(--muted-foreground)"}
                strokeWidth={2.5}
                fill="url(#wallet-chart-fill)"
                dot={{
                  r: 3.5,
                  fill: chartTab === "earned" ? "var(--primary)" : "var(--muted-foreground)",
                  strokeWidth: 0,
                }}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </OverviewSectionCard>

      {/* ── Histórico de Saques ── */}
      <OverviewSectionCard dataTour="withdrawals-table" title="Histórico de Saques" icon="History">
        <div className="block sm:hidden">
          {isLoadingWithdrawals ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : !withdrawals || withdrawals.length === 0 ? (
            <div className="flex flex-col items-center py-8 gap-3 text-muted-foreground">
              <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center">
                <Icon name="History" className="h-6 w-6" />
              </div>
              <p className="text-xs text-center">
                Nenhuma solicitação de saque ainda.
                <br />O seu histórico aparecerá aqui.
              </p>
            </div>
          ) : (
            withdrawals.map((item: any) => <WithdrawalActivityItem key={item.id} item={item} />)
          )}
        </div>

        <div className="hidden sm:block">
          <GenericTable
            data={withdrawals || []}
            columns={columns}
            isLoading={isLoadingWithdrawals}
            emptyTitle="Nenhum saque encontrado"
            emptyDescription="Você ainda não realizou nenhuma solicitação de saque."
            emptyIcon="History"
          />
        </div>
      </OverviewSectionCard>
    </div>
  );
}
