import { Injectable } from "@nestjs/common";
import { AffiliateStatus, CommissionStatus, Prisma, WithdrawalStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AttributionFilterDto } from "./dto/attribution-filter.dto";

const NONE = "(sem utm)";

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getKpis() {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [totalAffiliates, activeAffiliates, pendingApprovals, pendingCommissions, paidWithdrawals] =
      await Promise.all([
        this.prisma.affiliate.count(),
        this.prisma.affiliate.count({ where: { status: AffiliateStatus.ACTIVE } }),
        this.prisma.affiliate.count({ where: { status: AffiliateStatus.PENDING_APPROVAL } }),
        this.prisma.commission.findMany({ where: { status: CommissionStatus.PENDING } }),
        this.prisma.withdrawalRequest.findMany({
          where: { status: WithdrawalStatus.APPROVED, processedAt: { gte: startOfMonth } },
        }),
      ]);

    return {
      total_affiliates: totalAffiliates,
      active_affiliates: activeAffiliates,
      pending_approvals: pendingApprovals,
      pending_commissions_kz: pendingCommissions.reduce(
        (sum, item) => sum + Number(item.valorComissao || 0),
        0,
      ),
      total_paid_month_kz: paidWithdrawals.reduce(
        (sum, item) => sum + Number(item.valor || 0),
        0,
      ),
    };
  }

  /**
   * Registos de afiliados agrupados pelas UTMs do primeiro clique.
   * date_to é inclusivo (até ao fim desse dia, UTC).
   */
  async getAttribution(filter: AttributionFilterDto) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (filter.date_from) createdAt.gte = new Date(`${filter.date_from}T00:00:00.000Z`);
    if (filter.date_to) createdAt.lte = new Date(`${filter.date_to}T23:59:59.999Z`);

    const where: Prisma.AffiliateWhereInput = {
      ...(filter.date_from || filter.date_to ? { createdAt } : {}),
      ...(filter.utm_campaign ? { utmCampaign: filter.utm_campaign.trim().toLowerCase() } : {}),
    };

    const [groups, activeGroups] = await Promise.all([
      this.prisma.affiliate.groupBy({
        by: ["utmSource", "utmMedium", "utmCampaign", "utmContent", "utmTerm"],
        where,
        _count: { _all: true },
      }),
      this.prisma.affiliate.groupBy({
        by: ["utmSource", "utmMedium", "utmCampaign", "utmContent", "utmTerm"],
        where: { ...where, status: AffiliateStatus.ACTIVE },
        _count: { _all: true },
      }),
    ]);

    const key = (g: any) => [g.utmSource, g.utmMedium, g.utmCampaign, g.utmContent, g.utmTerm].join("|");
    const activeByKey = new Map(activeGroups.map((g) => [key(g), g._count._all]));

    const rows = groups
      .map((g) => ({
        utm_source: g.utmSource ?? NONE,
        utm_medium: g.utmMedium ?? NONE,
        utm_campaign: g.utmCampaign ?? NONE,
        utm_content: g.utmContent ?? NONE,
        utm_term: g.utmTerm ?? NONE,
        signups: g._count._all,
        active: activeByKey.get(key(g)) ?? 0,
      }))
      .sort((a, b) => b.signups - a.signups);

    const sumBy = (field: "utm_source" | "utm_medium" | "utm_content" | "utm_term") => {
      const totals = new Map<string, { value: string; signups: number; active: number }>();
      for (const row of rows) {
        const value = row[field];
        const t = totals.get(value) ?? { value, signups: 0, active: 0 };
        t.signups += row.signups;
        t.active += row.active;
        totals.set(value, t);
      }
      return [...totals.values()].sort((a, b) => b.signups - a.signups);
    };

    return {
      filters: {
        date_from: filter.date_from ?? null,
        date_to: filter.date_to ?? null,
        utm_campaign: filter.utm_campaign ?? null,
      },
      total_signups: rows.reduce((s, r) => s + r.signups, 0),
      total_active: rows.reduce((s, r) => s + r.active, 0),
      by_source: sumBy("utm_source"),
      by_medium: sumBy("utm_medium"),
      by_content: sumBy("utm_content"),
      by_term: sumBy("utm_term"),
      rows,
    };
  }
}
