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
}

