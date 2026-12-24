import { Injectable } from "@nestjs/common";
import { AffiliateStatus, CommissionStatus, WithdrawalStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getKpis() {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [totalAffiliates, activeAffiliates, pendingApprovals, pendingCommissions, paidWithdrawals, leadsLast7Days] =
      await Promise.all([
        this.prisma.affiliate.count(),
        this.prisma.affiliate.count({ where: { status: AffiliateStatus.ACTIVE } }),
        this.prisma.affiliate.count({ where: { status: AffiliateStatus.PENDING_APPROVAL } }),
        this.prisma.commission.findMany({ where: { status: CommissionStatus.PENDING } }),
        this.prisma.withdrawalRequest.findMany({
          where: { status: WithdrawalStatus.APPROVED, processedAt: { gte: startOfMonth } },
        }),
        this.leadsLast7Days(),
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
      leads_last_7_days: leadsLast7Days,
    };
  }

  /** Um valor por dia, do mais antigo para hoje, incluindo os dias sem leads. */
  private async leadsLast7Days() {
    const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - (6 - index));
      return day;
    });
    const leads = await this.prisma.leadNotification.findMany({
      where: { createdAt: { gte: days[0] } },
      select: { createdAt: true },
    });
    return days.map((day) => {
      const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
        .map((part) => String(part).padStart(2, "0"))
        .join("-");
      return {
        date,
        total: leads.filter((lead) => lead.createdAt.toDateString() === day.toDateString()).length,
      };
    });
  }
}

