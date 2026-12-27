import { Injectable } from "@nestjs/common";
import {
  AffiliateStatus,
  CommissionStatus,
  PartnerSubscriptionStatus,
  WithdrawalStatus,
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AdminDashboardPeriod, AdminDashboardQueryDto } from "./dto/admin-dashboard-query.dto";

export interface ResolvedDateRange {
  period: AdminDashboardPeriod;
  from: Date;
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  granularity: "day" | "month";
}

const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function formatIsoDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatDayLabel(date: Date): string {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseDateParam(value?: string): Date | null {
  if (!value) return null;
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  resolveDateRange(query?: AdminDashboardQueryDto, nowRef = new Date()): ResolvedDateRange {
    const period: AdminDashboardPeriod = query?.period || (query?.from || query?.to ? "custom" : "30d");
    const todayStart = startOfDay(nowRef);
    const todayEnd = endOfDay(nowRef);

    let from: Date;
    let to: Date = todayEnd;

    if (period === "custom" && (query?.from || query?.to)) {
      const parsedFrom = parseDateParam(query?.from);
      const parsedTo = parseDateParam(query?.to);
      from = startOfDay(parsedFrom ?? new Date(todayStart.getTime() - 29 * 86_400_000));
      to = endOfDay(parsedTo ?? todayEnd);
      if (from > to) {
        const swapped = startOfDay(to);
        to = endOfDay(from);
        from = swapped;
      }
    } else if (period === "today") {
      from = todayStart;
      to = todayEnd;
    } else if (period === "7d") {
      from = new Date(todayStart);
      from.setDate(from.getDate() - 6);
    } else if (period === "90d") {
      from = new Date(todayStart);
      from.setDate(from.getDate() - 89);
    } else if (period === "this_month") {
      from = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
    } else if (period === "this_year") {
      from = new Date(todayStart.getFullYear(), 0, 1);
    } else {
      // 30d default
      from = new Date(todayStart);
      from.setDate(from.getDate() - 29);
    }

    const durationMs = Math.max(86_400_000, to.getTime() - from.getTime() + 1);
    const prevTo = new Date(from.getTime() - 1);
    const prevFrom = startOfDay(new Date(prevTo.getTime() - durationMs + 1));

    const spanDays = Math.ceil(durationMs / 86_400_000);
    const granularity: "day" | "month" = spanDays > 95 ? "month" : "day";

    return { period, from, to, prevFrom, prevTo, granularity };
  }

  private buildBuckets(range: ResolvedDateRange): Array<{ key: string; date: string; label: string }> {
    const buckets: Array<{ key: string; date: string; label: string }> = [];
    if (range.granularity === "month") {
      const cursor = new Date(range.from.getFullYear(), range.from.getMonth(), 1);
      const limit = new Date(range.to.getFullYear(), range.to.getMonth(), 1);
      while (cursor <= limit) {
        const key = formatMonthKey(cursor);
        buckets.push({
          key,
          date: `${key}-01`,
          label: `${MONTH_LABELS[cursor.getMonth()]}/${String(cursor.getFullYear()).slice(-2)}`,
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }
    } else {
      const cursor = startOfDay(range.from);
      const limit = startOfDay(range.to);
      while (cursor <= limit) {
        const key = formatIsoDate(cursor);
        buckets.push({
          key,
          date: key,
          label: formatDayLabel(cursor),
        });
        cursor.setDate(cursor.getDate() + 1);
      }
    }
    return buckets;
  }

  private bucketKey(date: Date, granularity: "day" | "month"): string {
    return granularity === "month" ? formatMonthKey(date) : formatIsoDate(date);
  }

  async getKpis(query?: AdminDashboardQueryDto) {
    const range = this.resolveDateRange(query);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [
      totalAffiliates,
      activeAffiliates,
      pendingApprovals,
      pendingCommissions,
      pendingWithdrawals,
      paidWithdrawalsMonth,
      newAffiliatesPeriod,
      newAffiliatesPrevPeriod,
      approvedAffiliatesPeriod,
      leadsPeriod,
      commissionsPeriod,
      paidWithdrawalsPeriod,
    ] = await Promise.all([
      this.prisma.affiliate.count(),
      this.prisma.affiliate.count({ where: { status: AffiliateStatus.ACTIVE } }),
      this.prisma.affiliate.count({ where: { status: AffiliateStatus.PENDING_APPROVAL } }),
      this.prisma.commission.findMany({
        where: { status: CommissionStatus.PENDING },
        select: { valorComissao: true },
      }),
      this.prisma.withdrawalRequest.findMany({
        where: { status: WithdrawalStatus.PENDING },
        select: { valor: true },
      }),
      this.prisma.withdrawalRequest.findMany({
        where: { status: WithdrawalStatus.APPROVED, processedAt: { gte: startOfMonth } },
        select: { valor: true },
      }),
      this.prisma.affiliate.count({
        where: { createdAt: { gte: range.from, lte: range.to } },
      }),
      this.prisma.affiliate.count({
        where: { createdAt: { gte: range.prevFrom, lte: range.prevTo } },
      }),
      this.prisma.affiliate.count({
        where: { approvedAt: { gte: range.from, lte: range.to } },
      }),
      this.prisma.leadNotification.count({
        where: { createdAt: { gte: range.from, lte: range.to } },
      }),
      this.prisma.commission.findMany({
        where: { createdAt: { gte: range.from, lte: range.to } },
        select: { valorComissao: true, status: true },
      }),
      this.prisma.withdrawalRequest.findMany({
        where: {
          status: WithdrawalStatus.APPROVED,
          processedAt: { gte: range.from, lte: range.to },
        },
        select: { valor: true },
      }),
    ]);

    const newAffiliatesDeltaPercent =
      newAffiliatesPrevPeriod === 0
        ? newAffiliatesPeriod > 0
          ? 100
          : 0
        : Math.round(((newAffiliatesPeriod - newAffiliatesPrevPeriod) / newAffiliatesPrevPeriod) * 100);

    const approvalRatePercent =
      newAffiliatesPeriod > 0
        ? Math.min(100, Math.round((approvedAffiliatesPeriod / newAffiliatesPeriod) * 100))
        : 0;

    return {
      // Global snapshot (backwards-compatible)
      total_affiliates: totalAffiliates,
      active_affiliates: activeAffiliates,
      pending_approvals: pendingApprovals,
      pending_commissions_kz: pendingCommissions.reduce(
        (sum, item) => sum + Number(item.valorComissao || 0),
        0,
      ),
      pending_withdrawals_kz: pendingWithdrawals.reduce(
        (sum, item) => sum + Number(item.valor || 0),
        0,
      ),
      pending_withdrawals_count: pendingWithdrawals.length,
      total_paid_month_kz: paidWithdrawalsMonth.reduce(
        (sum, item) => sum + Number(item.valor || 0),
        0,
      ),

      // Period-scoped metrics
      period: {
        key: range.period,
        from: formatIsoDate(range.from),
        to: formatIsoDate(range.to),
        granularity: range.granularity,
      },
      new_affiliates_period: newAffiliatesPeriod,
      new_affiliates_prev_period: newAffiliatesPrevPeriod,
      new_affiliates_delta_percent: newAffiliatesDeltaPercent,
      approved_affiliates_period: approvedAffiliatesPeriod,
      approval_rate_percent: approvalRatePercent,
      leads_period: leadsPeriod,
      commissions_generated_period_kz: commissionsPeriod.reduce(
        (sum, item) => sum + Number(item.valorComissao || 0),
        0,
      ),
      commissions_approved_period_kz: commissionsPeriod
        .filter((item) => item.status === CommissionStatus.APPROVED || item.status === CommissionStatus.PAID)
        .reduce((sum, item) => sum + Number(item.valorComissao || 0), 0),
      withdrawals_paid_period_kz: paidWithdrawalsPeriod.reduce(
        (sum, item) => sum + Number(item.valor || 0),
        0,
      ),
    };
  }

  async getAnalytics(query?: AdminDashboardQueryDto) {
    const range = this.resolveDateRange(query);
    const buckets = this.buildBuckets(range);

    const [
      affiliatesCreated,
      affiliatesApproved,
      commissionsInPeriod,
      withdrawalsPaidInPeriod,
      leadsInPeriod,
      statusGroups,
      levelGroups,
      activeSubscriptions,
    ] = await Promise.all([
      this.prisma.affiliate.findMany({
        where: { createdAt: { gte: range.from, lte: range.to } },
        select: { createdAt: true },
      }),
      this.prisma.affiliate.findMany({
        where: { approvedAt: { gte: range.from, lte: range.to } },
        select: { approvedAt: true },
      }),
      this.prisma.commission.findMany({
        where: { createdAt: { gte: range.from, lte: range.to } },
        select: {
          affiliateId: true,
          createdAt: true,
          valorComissao: true,
          affiliate: {
            select: {
              id: true,
              nomeCompleto: true,
              codigoAfiliado: true,
              partnerLevel: true,
            },
          },
        },
      }),
      this.prisma.withdrawalRequest.findMany({
        where: {
          status: WithdrawalStatus.APPROVED,
          processedAt: { gte: range.from, lte: range.to },
        },
        select: { processedAt: true, valor: true },
      }),
      this.prisma.leadNotification.findMany({
        where: { createdAt: { gte: range.from, lte: range.to } },
        select: { createdAt: true },
      }),
      this.prisma.affiliate.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      this.prisma.affiliate.groupBy({
        by: ["partnerLevel"],
        _count: { _all: true },
      }),
      this.prisma.partnerSubscription.groupBy({
        by: ["affiliateId"],
        where: { status: PartnerSubscriptionStatus.ACTIVE },
        _count: { _all: true },
      }),
    ]);

    const regMap = new Map<string, { registrations: number; approvals: number }>();
    const finMap = new Map<string, { commissions_kz: number; withdrawals_kz: number }>();
    const leadMap = new Map<string, number>();

    for (const b of buckets) {
      regMap.set(b.key, { registrations: 0, approvals: 0 });
      finMap.set(b.key, { commissions_kz: 0, withdrawals_kz: 0 });
      leadMap.set(b.key, 0);
    }

    for (const aff of affiliatesCreated) {
      const k = this.bucketKey(aff.createdAt, range.granularity);
      const entry = regMap.get(k);
      if (entry) entry.registrations += 1;
    }

    for (const aff of affiliatesApproved) {
      if (!aff.approvedAt) continue;
      const k = this.bucketKey(aff.approvedAt, range.granularity);
      const entry = regMap.get(k);
      if (entry) entry.approvals += 1;
    }

    const activeClientsByAffiliate = new Map<string, number>();
    for (const row of activeSubscriptions) {
      activeClientsByAffiliate.set(row.affiliateId, row._count._all);
    }

    const topMap = new Map<
      string,
      {
        id: string;
        nome_completo: string;
        codigo_afiliado: string;
        partner_level: string;
        commissions_period_kz: number;
        conversions_period: number;
        active_clients: number;
      }
    >();

    for (const c of commissionsInPeriod) {
      const k = this.bucketKey(c.createdAt, range.granularity);
      const fin = finMap.get(k);
      const amount = Number(c.valorComissao || 0);
      if (fin) fin.commissions_kz += amount;

      if (c.affiliate) {
        const existing = topMap.get(c.affiliate.id);
        if (existing) {
          existing.commissions_period_kz += amount;
          existing.conversions_period += 1;
        } else {
          topMap.set(c.affiliate.id, {
            id: c.affiliate.id,
            nome_completo: c.affiliate.nomeCompleto,
            codigo_afiliado: c.affiliate.codigoAfiliado,
            partner_level: String(c.affiliate.partnerLevel).toLowerCase(),
            commissions_period_kz: amount,
            conversions_period: 1,
            active_clients: activeClientsByAffiliate.get(c.affiliate.id) || 0,
          });
        }
      }
    }

    for (const w of withdrawalsPaidInPeriod) {
      if (!w.processedAt) continue;
      const k = this.bucketKey(w.processedAt, range.granularity);
      const fin = finMap.get(k);
      if (fin) fin.withdrawals_kz += Number(w.valor || 0);
    }

    for (const l of leadsInPeriod) {
      const k = this.bucketKey(l.createdAt, range.granularity);
      if (leadMap.has(k)) {
        leadMap.set(k, (leadMap.get(k) || 0) + 1);
      }
    }

    const registrations_series = buckets.map((b) => ({
      date: b.date,
      label: b.label,
      ...(regMap.get(b.key) || { registrations: 0, approvals: 0 }),
    }));

    const financial_series = buckets.map((b) => ({
      date: b.date,
      label: b.label,
      ...(finMap.get(b.key) || { commissions_kz: 0, withdrawals_kz: 0 }),
    }));

    const leads_series = buckets.map((b) => ({
      date: b.date,
      label: b.label,
      total: leadMap.get(b.key) || 0,
    }));

    const affiliates_by_status = statusGroups.map((g) => ({
      status: String(g.status).toLowerCase(),
      count: g._count._all,
    }));

    const affiliates_by_level = levelGroups.map((g) => ({
      level: String(g.partnerLevel).toLowerCase(),
      count: g._count._all,
    }));

    const top_affiliates = Array.from(topMap.values())
      .sort((a, b) => b.commissions_period_kz - a.commissions_period_kz)
      .slice(0, 5);

    return {
      period: {
        key: range.period,
        from: formatIsoDate(range.from),
        to: formatIsoDate(range.to),
        granularity: range.granularity,
      },
      registrations_series,
      financial_series,
      leads_series,
      affiliates_by_status,
      affiliates_by_level,
      top_affiliates,
    };
  }
}
