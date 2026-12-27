import { AdminDashboardService } from "./admin-dashboard.service";

describe("AdminDashboardService", () => {
  const createPrismaMock = () => ({
    affiliate: {
      count: jest.fn(),
      findMany: jest.fn(),
      groupBy: jest.fn(),
    },
    commission: {
      findMany: jest.fn(),
    },
    withdrawalRequest: {
      findMany: jest.fn(),
    },
    leadNotification: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    partnerSubscription: {
      groupBy: jest.fn(),
    },
  });

  it("resolves 7d, 30d, and custom date ranges with proper granularity", () => {
    const service = new AdminDashboardService(createPrismaMock() as any);
    const ref = new Date(2026, 5, 15, 14, 0, 0);

    const sevenDays = service.resolveDateRange({ period: "7d" }, ref);
    expect(sevenDays.granularity).toBe("day");
    expect(sevenDays.from.getDate()).toBe(9);
    expect(sevenDays.to.getDate()).toBe(15);

    const customLong = service.resolveDateRange(
      { period: "custom", from: "2026-01-01", to: "2026-06-15" },
      ref,
    );
    expect(customLong.granularity).toBe("month");
    expect(customLong.from.getMonth()).toBe(0);
    expect(customLong.to.getMonth()).toBe(5);
  });

  it("computes period-scoped affiliate registrations and delta percentage", async () => {
    const prisma = createPrismaMock();
    prisma.affiliate.count
      .mockResolvedValueOnce(50) // total_affiliates
      .mockResolvedValueOnce(35) // active_affiliates
      .mockResolvedValueOnce(5) // pending_approvals
      .mockResolvedValueOnce(12) // new_affiliates_period
      .mockResolvedValueOnce(8) // new_affiliates_prev_period
      .mockResolvedValueOnce(9); // approved_affiliates_period
    prisma.commission.findMany
      .mockResolvedValueOnce([{ valorComissao: 10000 }]) // pending
      .mockResolvedValueOnce([
        { valorComissao: 25000, status: "APPROVED" },
        { valorComissao: 5000, status: "PENDING" },
      ]); // period
    prisma.withdrawalRequest.findMany
      .mockResolvedValueOnce([{ valor: 15000 }]) // pending
      .mockResolvedValueOnce([{ valor: 40000 }]) // paid month
      .mockResolvedValueOnce([{ valor: 20000 }]); // paid period
    prisma.leadNotification.count.mockResolvedValueOnce(18);

    const service = new AdminDashboardService(prisma as any);
    const result = await service.getKpis({ period: "30d" });

    expect(result.new_affiliates_period).toBe(12);
    expect(result.new_affiliates_prev_period).toBe(8);
    expect(result.new_affiliates_delta_percent).toBe(50);
    expect(result.approval_rate_percent).toBe(75);
    expect(result.commissions_generated_period_kz).toBe(30000);
    expect(result.withdrawals_paid_period_kz).toBe(20000);
    expect(result.pending_withdrawals_count).toBe(1);
  });

  it("fills empty days with zeros and computes top affiliates in getAnalytics", async () => {
    const prisma = createPrismaMock();
    prisma.affiliate.findMany
      .mockResolvedValueOnce([{ createdAt: new Date(2026, 5, 10, 10, 0, 0) }])
      .mockResolvedValueOnce([{ approvedAt: new Date(2026, 5, 10, 12, 0, 0) }]);
    prisma.commission.findMany.mockResolvedValueOnce([
      {
        affiliateId: "aff-1",
        createdAt: new Date(2026, 5, 10, 15, 0, 0),
        valorComissao: 15000,
        affiliate: {
          id: "aff-1",
          nomeCompleto: "Ana Silva",
          codigoAfiliado: "MWD-ANA",
          partnerLevel: "GOLD",
        },
      },
    ]);
    prisma.withdrawalRequest.findMany.mockResolvedValueOnce([]);
    prisma.leadNotification.findMany.mockResolvedValueOnce([]);
    prisma.affiliate.groupBy
      .mockResolvedValueOnce([{ status: "ACTIVE", _count: { _all: 10 } }])
      .mockResolvedValueOnce([{ partnerLevel: "GOLD", _count: { _all: 3 } }]);
    prisma.partnerSubscription.groupBy.mockResolvedValueOnce([
      { affiliateId: "aff-1", _count: { _all: 12 } },
    ]);

    const service = new AdminDashboardService(prisma as any);
    const analytics = await service.getAnalytics({
      period: "custom",
      from: "2026-06-09",
      to: "2026-06-11",
    });

    expect(analytics.registrations_series).toHaveLength(3);
    expect(analytics.registrations_series[0].registrations).toBe(0);
    expect(analytics.registrations_series[1].registrations).toBe(1);
    expect(analytics.registrations_series[1].approvals).toBe(1);
    expect(analytics.top_affiliates[0]).toMatchObject({
      id: "aff-1",
      nome_completo: "Ana Silva",
      commissions_period_kz: 15000,
      active_clients: 12,
    });
  });
});

