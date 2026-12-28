import { AdminDashboardService } from "./admin-dashboard.service";

describe("AdminDashboardService", () => {
  const createPrismaMock = () => ({
    affiliate: { count: jest.fn(), findMany: jest.fn(), groupBy: jest.fn() },
    commission: { aggregate: jest.fn(), findMany: jest.fn(), groupBy: jest.fn() },
    withdrawalRequest: { aggregate: jest.fn(), findMany: jest.fn() },
    leadNotification: { count: jest.fn(), findMany: jest.fn() },
    partnerSubscription: { groupBy: jest.fn() },
  });

  it("resolves preset and custom ranges with proper granularity", () => {
    const service = new AdminDashboardService(createPrismaMock() as any);
    const ref = new Date("2026-06-15T13:00:00.000Z");

    const sevenDays = service.resolveDateRange({ period: "7d" }, ref);
    expect(sevenDays.granularity).toBe("day");
    expect(sevenDays.from.toISOString()).toBe("2026-06-08T23:00:00.000Z");
    expect(sevenDays.to.toISOString()).toBe("2026-06-15T22:59:59.999Z");
    expect(sevenDays.prevFrom.toISOString()).toBe("2026-06-01T23:00:00.000Z");
    expect(sevenDays.prevTo.toISOString()).toBe("2026-06-08T22:59:59.999Z");

    const customLong = service.resolveDateRange({ period: "custom", from: "2026-01-01", to: "2026-06-15" }, ref);
    expect(customLong.granularity).toBe("month");
    expect(customLong.from.toISOString()).toBe("2025-12-31T23:00:00.000Z");
    expect(customLong.to.toISOString()).toBe("2026-06-15T22:59:59.999Z");
  });

  it("starts the day at midnight in Luanda, not in UTC", () => {
    const service = new AdminDashboardService(createPrismaMock() as any);
    // 23:30 UTC de dia 15 já é 00:30 de dia 16 em Luanda.
    const today = service.resolveDateRange({ period: "today" }, new Date("2026-06-15T23:30:00.000Z"));
    expect(today.from.toISOString()).toBe("2026-06-15T23:00:00.000Z");
    expect(today.to.toISOString()).toBe("2026-06-16T22:59:59.999Z");
  });

  it("swaps an inverted custom range and covers both days in full", () => {
    const service = new AdminDashboardService(createPrismaMock() as any);
    const range = service.resolveDateRange({ period: "custom", from: "2026-06-11", to: "2026-06-09" });
    expect(range.from.toISOString()).toBe("2026-06-08T23:00:00.000Z");
    expect(range.to.toISOString()).toBe("2026-06-11T22:59:59.999Z");
  });

  it("computes period-scoped affiliate registrations and delta percentage", async () => {
    const prisma = createPrismaMock();
    prisma.affiliate.groupBy.mockResolvedValueOnce([
      { status: "ACTIVE", _count: { _all: 35 } },
      { status: "PENDING_APPROVAL", _count: { _all: 5 } },
      { status: "REJECTED", _count: { _all: 10 } },
    ]);
    prisma.affiliate.count
      .mockResolvedValueOnce(12) // new_affiliates_period
      .mockResolvedValueOnce(8) // new_affiliates_prev_period
      .mockResolvedValueOnce(9); // approved_affiliates_period
    prisma.commission.aggregate.mockResolvedValueOnce({ _sum: { valorComissao: 10000 } });
    prisma.commission.groupBy.mockResolvedValueOnce([
      { status: "APPROVED", _sum: { valorComissao: 25000 } },
      { status: "PENDING", _sum: { valorComissao: 5000 } },
    ]);
    prisma.withdrawalRequest.aggregate
      .mockResolvedValueOnce({ _sum: { valor: 15000 }, _count: { _all: 1 } }) // pending
      .mockResolvedValueOnce({ _sum: { valor: 40000 } }) // paid month
      .mockResolvedValueOnce({ _sum: { valor: null } }); // paid period
    prisma.leadNotification.count.mockResolvedValueOnce(18);

    const service = new AdminDashboardService(prisma as any);
    const result = await service.getKpis({ period: "30d" });

    expect(result).toMatchObject({
      total_affiliates: 50,
      active_affiliates: 35,
      pending_approvals: 5,
      new_affiliates_period: 12,
      new_affiliates_prev_period: 8,
      new_affiliates_delta_percent: 50,
      approval_rate_percent: 75,
      pending_commissions_kz: 10000,
      commissions_generated_period_kz: 30000,
      commissions_approved_period_kz: 25000,
      pending_withdrawals_kz: 15000,
      pending_withdrawals_count: 1,
      total_paid_month_kz: 40000,
      withdrawals_paid_period_kz: 0,
    });
  });

  it("fills empty days with zeros and computes top affiliates in getAnalytics", async () => {
    const prisma = createPrismaMock();
    prisma.affiliate.findMany
      .mockResolvedValueOnce([{ createdAt: new Date("2026-06-09T23:30:00.000Z") }])
      .mockResolvedValueOnce([{ approvedAt: new Date("2026-06-10T12:00:00.000Z") }])
      .mockResolvedValueOnce([
        { id: "aff-1", nomeCompleto: "Ana Silva", codigoAfiliado: "MWD-ANA", partnerLevel: "GOLD" },
      ]);
    prisma.commission.findMany.mockResolvedValueOnce([
      { createdAt: new Date("2026-06-10T15:00:00.000Z"), valorComissao: 15000 },
    ]);
    prisma.commission.groupBy.mockResolvedValueOnce([
      { affiliateId: "aff-1", _sum: { valorComissao: 15000 }, _count: { _all: 1 } },
    ]);
    prisma.withdrawalRequest.findMany.mockResolvedValueOnce([]);
    prisma.leadNotification.findMany.mockResolvedValueOnce([]);
    prisma.affiliate.groupBy
      .mockResolvedValueOnce([{ status: "ACTIVE", _count: { _all: 10 } }])
      .mockResolvedValueOnce([{ partnerLevel: "GOLD", _count: { _all: 3 } }]);
    prisma.partnerSubscription.groupBy.mockResolvedValueOnce([{ affiliateId: "aff-1", _count: { _all: 12 } }]);

    const service = new AdminDashboardService(prisma as any);
    const analytics = await service.getAnalytics({ period: "custom", from: "2026-06-09", to: "2026-06-11" });

    expect(analytics.registrations_series.map((row) => [row.label, row.registrations, row.approvals])).toEqual([
      ["09/06", 0, 0],
      ["10/06", 1, 1],
      ["11/06", 0, 0],
    ]);
    expect(analytics.financial_series[1].commissions_kz).toBe(15000);
    expect(analytics.top_affiliates).toEqual([
      {
        id: "aff-1",
        nome_completo: "Ana Silva",
        codigo_afiliado: "MWD-ANA",
        partner_level: "gold",
        commissions_period_kz: 15000,
        conversions_period: 1,
        active_clients: 12,
      },
    ]);
  });
});
