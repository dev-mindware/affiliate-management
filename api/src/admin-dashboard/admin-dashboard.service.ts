import { Injectable } from "@nestjs/common";
import {
  AffiliateStatus,
  CommissionStatus,
  PartnerSubscriptionStatus,
  Prisma,
  UserRole,
  WithdrawalStatus,
} from "@prisma/client";
import {
  DAY_MS,
  luandaDate,
  luandaDayEnd,
  luandaDayKey,
  luandaDayStart,
  luandaMonthKey,
  parseLuandaDay,
} from "../common/luanda-time";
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

// A lista de afiliados também não mostra administradores; os números têm de coincidir.
const PARTNERS_ONLY = { NOT: { user: { role: UserRole.ADMIN } } } satisfies Prisma.AffiliateWhereInput;

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  resolveDateRange(query?: AdminDashboardQueryDto, nowRef = new Date()): ResolvedDateRange {
    const period: AdminDashboardPeriod = query?.period || (query?.from || query?.to ? "custom" : "30d");
    const { year, month, day } = luandaDate(nowRef);
    const daysAgo = (days: number) => luandaDayStart(year, month, day - days);

    let from: Date;
    let to: Date = luandaDayEnd(nowRef);

    if (period === "custom" && (query?.from || query?.to)) {
      const lastDay = parseLuandaDay(query?.to) ?? daysAgo(0);
      from = parseLuandaDay(query?.from) ?? new Date(lastDay.getTime() - 29 * DAY_MS);
      to = luandaDayEnd(lastDay);
      if (from > to) {
        to = luandaDayEnd(from);
        from = lastDay;
      }
    } else if (period === "today") {
      from = daysAgo(0);
    } else if (period === "7d") {
      from = daysAgo(6);
    } else if (period === "90d") {
      from = daysAgo(89);
    } else if (period === "this_month") {
      from = luandaDayStart(year, month, 1);
    } else if (period === "this_year") {
      from = luandaDayStart(year, 0, 1);
    } else {
      // 30d default
      from = daysAgo(29);
    }

    const durationMs = to.getTime() - from.getTime() + 1;
    const prevTo = new Date(from.getTime() - 1);
    const prevFrom = new Date(from.getTime() - durationMs);
    const granularity: "day" | "month" = durationMs / DAY_MS > 95 ? "month" : "day";

    return { period, from, to, prevFrom, prevTo, granularity };
  }

  private buildBuckets(range: ResolvedDateRange): Array<{ key: string; date: string; label: string }> {
    const buckets: Array<{ key: string; date: string; label: string }> = [];
    const start = luandaDate(range.from);
    if (range.granularity === "month") {
      for (let i = 0; ; i++) {
        const cursor = luandaDayStart(start.year, start.month + i, 1);
        if (cursor > range.to) break;
        const { year, month } = luandaDate(cursor);
        const key = luandaMonthKey(cursor);
        buckets.push({ key, date: `${key}-01`, label: `${MONTH_LABELS[month]}/${String(year).slice(-2)}` });
      }
    } else {
      for (let i = 0; ; i++) {
        const cursor = luandaDayStart(start.year, start.month, start.day + i);
        if (cursor > range.to) break;
        const key = luandaDayKey(cursor);
        const [, month, day] = key.split("-");
        buckets.push({ key, date: key, label: `${day}/${month}` });
      }
    }
    return buckets;
  }

  private bucketKey(date: Date, granularity: "day" | "month"): string {
    return granularity === "month" ? luandaMonthKey(date) : luandaDayKey(date);
  }

  async getKpis(query?: AdminDashboardQueryDto) {
    const range = this.resolveDateRange(query);
    const today = luandaDate(new Date());
    const startOfMonth = luandaDayStart(today.year, today.month, 1);
    const inPeriod = { gte: range.from, lte: range.to };

    const [
      affiliatesByStatus,
      pendingCommissions,
      pendingWithdrawals,
      paidWithdrawalsMonth,
      newAffiliatesPeriod,
      newAffiliatesPrevPeriod,
      approvedAffiliatesPeriod,
      leadsPeriod,
      commissionsByStatus,
      paidWithdrawalsPeriod,
    ] = await Promise.all([
      this.prisma.affiliate.groupBy({ by: ["status"], where: PARTNERS_ONLY, _count: { _all: true } }),
      this.prisma.commission.aggregate({
        where: { status: CommissionStatus.PENDING },
        _sum: { valorComissao: true },
      }),
      this.prisma.withdrawalRequest.aggregate({
        where: { status: WithdrawalStatus.PENDING },
        _sum: { valor: true },
        _count: { _all: true },
      }),
      this.prisma.withdrawalRequest.aggregate({
        where: { status: WithdrawalStatus.APPROVED, processedAt: { gte: startOfMonth } },
        _sum: { valor: true },
      }),
      this.prisma.affiliate.count({ where: { ...PARTNERS_ONLY, createdAt: inPeriod } }),
      this.prisma.affiliate.count({
        where: { ...PARTNERS_ONLY, createdAt: { gte: range.prevFrom, lte: range.prevTo } },
      }),
      this.prisma.affiliate.count({ where: { ...PARTNERS_ONLY, approvedAt: inPeriod } }),
      this.prisma.leadNotification.count({ where: { createdAt: inPeriod } }),
      this.prisma.commission.groupBy({
        by: ["status"],
        where: { createdAt: inPeriod },
        _sum: { valorComissao: true },
      }),
      this.prisma.withdrawalRequest.aggregate({
        where: { status: WithdrawalStatus.APPROVED, processedAt: inPeriod },
        _sum: { valor: true },
      }),
    ]);

    const countByStatus = (status: AffiliateStatus) =>
      affiliatesByStatus.find((row) => row.status === status)?._count._all ?? 0;
    const sumCommissions = (rows: typeof commissionsByStatus) =>
      rows.reduce((sum, row) => sum + Number(row._sum.valorComissao || 0), 0);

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
      total_affiliates: affiliatesByStatus.reduce((sum, row) => sum + row._count._all, 0),
      active_affiliates: countByStatus(AffiliateStatus.ACTIVE),
      pending_approvals: countByStatus(AffiliateStatus.PENDING_APPROVAL),
      pending_commissions_kz: Number(pendingCommissions._sum.valorComissao || 0),
      pending_withdrawals_kz: Number(pendingWithdrawals._sum.valor || 0),
      pending_withdrawals_count: pendingWithdrawals._count._all,
      total_paid_month_kz: Number(paidWithdrawalsMonth._sum.valor || 0),

      // Period-scoped metrics
      period: {
        key: range.period,
        from: luandaDayKey(range.from),
        to: luandaDayKey(range.to),
        granularity: range.granularity,
      },
      new_affiliates_period: newAffiliatesPeriod,
      new_affiliates_prev_period: newAffiliatesPrevPeriod,
      new_affiliates_delta_percent: newAffiliatesDeltaPercent,
      approved_affiliates_period: approvedAffiliatesPeriod,
      approval_rate_percent: approvalRatePercent,
      leads_period: leadsPeriod,
      commissions_generated_period_kz: sumCommissions(commissionsByStatus),
      commissions_approved_period_kz: sumCommissions(
        commissionsByStatus.filter(
          (row) => row.status === CommissionStatus.APPROVED || row.status === CommissionStatus.PAID,
        ),
      ),
      withdrawals_paid_period_kz: Number(paidWithdrawalsPeriod._sum.valor || 0),
    };
  }

  async getAnalytics(query?: AdminDashboardQueryDto) {
    const range = this.resolveDateRange(query);
    const buckets = this.buildBuckets(range);
    const inPeriod = { gte: range.from, lte: range.to };

    const [
      affiliatesCreated,
      affiliatesApproved,
      commissionsInPeriod,
      withdrawalsPaidInPeriod,
      leadsInPeriod,
      statusGroups,
      levelGroups,
      topGroups,
    ] = await Promise.all([
      this.prisma.affiliate.findMany({
        where: { ...PARTNERS_ONLY, createdAt: inPeriod },
        select: { createdAt: true },
      }),
      this.prisma.affiliate.findMany({
        where: { ...PARTNERS_ONLY, approvedAt: inPeriod },
        select: { approvedAt: true },
      }),
      this.prisma.commission.findMany({
        where: { createdAt: inPeriod },
        select: { createdAt: true, valorComissao: true },
      }),
      this.prisma.withdrawalRequest.findMany({
        where: { status: WithdrawalStatus.APPROVED, processedAt: inPeriod },
        select: { processedAt: true, valor: true },
      }),
      this.prisma.leadNotification.findMany({
        where: { createdAt: inPeriod },
        select: { createdAt: true },
      }),
      this.prisma.affiliate.groupBy({ by: ["status"], where: PARTNERS_ONLY, _count: { _all: true } }),
      this.prisma.affiliate.groupBy({ by: ["partnerLevel"], where: PARTNERS_ONLY, _count: { _all: true } }),
      this.prisma.commission.groupBy({
        by: ["affiliateId"],
        where: { createdAt: inPeriod },
        _sum: { valorComissao: true },
        _count: { _all: true },
        orderBy: { _sum: { valorComissao: "desc" } },
        take: 5,
      }),
    ]);

    const topIds = topGroups.map((row) => row.affiliateId);
    const [topProfiles, topSubscriptions] = topIds.length
      ? await Promise.all([
          this.prisma.affiliate.findMany({
            where: { id: { in: topIds } },
            select: { id: true, nomeCompleto: true, codigoAfiliado: true, partnerLevel: true },
          }),
          this.prisma.partnerSubscription.groupBy({
            by: ["affiliateId"],
            where: { affiliateId: { in: topIds }, status: PartnerSubscriptionStatus.ACTIVE },
            _count: { _all: true },
          }),
        ])
      : [[], []];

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

    for (const c of commissionsInPeriod) {
      const fin = finMap.get(this.bucketKey(c.createdAt, range.granularity));
      if (fin) fin.commissions_kz += Number(c.valorComissao || 0);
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

    const top_affiliates = topGroups.flatMap((row) => {
      const profile = topProfiles.find((item) => item.id === row.affiliateId);
      if (!profile) return [];
      return {
        id: profile.id,
        nome_completo: profile.nomeCompleto,
        codigo_afiliado: profile.codigoAfiliado,
        partner_level: String(profile.partnerLevel).toLowerCase(),
        commissions_period_kz: Number(row._sum.valorComissao || 0),
        conversions_period: row._count._all,
        active_clients: topSubscriptions.find((item) => item.affiliateId === row.affiliateId)?._count._all ?? 0,
      };
    });

    return {
      period: {
        key: range.period,
        from: luandaDayKey(range.from),
        to: luandaDayKey(range.to),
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
