import { PartnerPaymentSource } from "@prisma/client";
import { PartnerProgramService } from "./partner-program.service";

function affiliate(id: string, name: string, clients: string[]) {
  return {
    id,
    nomeCompleto: name,
    totalEarned: 0,
    partnerLevel: "NONE",
    subscriptions: clients.map((clientIdentifier) => ({ clientIdentifier })),
  };
}

describe("PartnerProgramService", () => {
  let prisma: any;
  let notifications: any;
  let service: PartnerProgramService;

  beforeEach(() => {
    prisma = {
      affiliate: { findMany: jest.fn(), findUnique: jest.fn() },
      partnerProgramPlan: { upsert: jest.fn(), findFirst: jest.fn() },
      partnerSubscription: {
        findUnique: jest.fn().mockResolvedValue(null),
        groupBy: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      notification: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    notifications = { create: jest.fn() };
    service = new PartnerProgramService(prisma, {} as any, notifications, {} as any);
  });

  describe("rankInfo", () => {
    it("finds the partner by id when two partners share a name", async () => {
      prisma.affiliate.findMany.mockResolvedValue([
        affiliate("a", "Maria", ["1", "2"]),
        affiliate("b", "Maria", ["3"]),
      ]);
      prisma.affiliate.findUnique.mockResolvedValue({ totalEarned: 0 });
      expect((await service.rankInfo("b")).rank).toBe(2);
    });

    it("gives a position to partners outside the top 100", async () => {
      const others = Array.from({ length: 105 }, (_, i) => affiliate(`p${i}`, `P${i}`, [`${i}-1`, `${i}-2`]));
      prisma.affiliate.findMany.mockResolvedValue([...others, affiliate("me", "Eu", ["x"])]);
      prisma.affiliate.findUnique.mockResolvedValue({ totalEarned: 0 });
      expect((await service.rankInfo("me")).rank).toBe(106);
    });

    it("has no position without active clients", async () => {
      prisma.affiliate.findMany.mockResolvedValue([affiliate("me", "Eu", [])]);
      prisma.affiliate.findUnique.mockResolvedValue({ totalEarned: 0 });
      expect((await service.rankInfo("me")).rank).toBeNull();
    });
  });

  it("does not expose partner ids in the public ranking", async () => {
    prisma.affiliate.findMany.mockResolvedValue([affiliate("secret", "Maria", ["1"])]);
    expect((await service.ranking({ limit: 10 } as any))[0]).not.toHaveProperty("id");
  });

  describe("PRO sale by an uncertified partner", () => {
    const payment = {
      external_payment_id: "pay_1",
      affiliate_code: "MWD-AO-0001",
      plan_code: "PRO",
      billing_period: "monthly_first",
      client_identifier: "NIF-1",
      client_name: "Loja",
      amount_paid: 19998.22,
      paid_at: "2026-12-24",
    };

    beforeEach(() => {
      prisma.affiliate.findUnique.mockResolvedValue({ id: "a", userId: "u", partnerType: "AFFILIATE" });
      prisma.partnerProgramPlan.findFirst.mockResolvedValue({ code: "PRO" });
    });

    it("is still refused, and tells the partner why", async () => {
      await expect(service.registerPayment(payment, PartnerPaymentSource.WEBHOOK)).rejects.toThrow("certificados");
      expect(notifications.create).toHaveBeenCalledTimes(1);
    });

    it("tells the partner only once when the webhook retries", async () => {
      prisma.notification.findFirst.mockResolvedValue({ id: "n" });
      await expect(service.registerPayment(payment, PartnerPaymentSource.WEBHOOK)).rejects.toThrow("certificados");
      expect(notifications.create).not.toHaveBeenCalled();
    });
  });
});
