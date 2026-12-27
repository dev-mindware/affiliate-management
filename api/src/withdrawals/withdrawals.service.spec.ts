import { BadRequestException } from "@nestjs/common";
import { WithdrawalStatus } from "@prisma/client";
import { WithdrawalsService } from "./withdrawals.service";

function setup(status: WithdrawalStatus) {
  const row: any = { id: "w1", affiliateId: "a1", valor: 10000, status };
  const prisma: any = {
    withdrawalRequest: {
      findUnique: jest.fn(async () => ({ ...row })),
      findUniqueOrThrow: jest.fn(async () => ({ ...row })),
      updateMany: jest.fn(async ({ where, data }: any) => {
        if (row.status !== where.status) return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      }),
    },
    wallet: { update: jest.fn() },
    affiliate: { update: jest.fn(), findUnique: jest.fn().mockResolvedValue(null) },
    commission: { findMany: jest.fn().mockResolvedValue([]), updateMany: jest.fn() },
  };
  prisma.$transaction = (fn: any) => fn(prisma);
  const mail: any = { sendWithdrawalApproved: jest.fn(), sendWithdrawalRejected: jest.fn() };
  const service: WithdrawalsService = Object.assign(Object.create(WithdrawalsService.prototype), {
    prisma,
    mail,
    notifications: { create: jest.fn() },
    storage: { upload: jest.fn() },
  });
  return { service, prisma };
}

describe("WithdrawalsService", () => {
  it.each([WithdrawalStatus.APPROVED, WithdrawalStatus.REJECTED])("não rejeita um levantamento %s", async (status) => {
    const { service, prisma } = setup(status);
    await expect(service.reject("w1")).rejects.toThrow(BadRequestException);
    expect(prisma.wallet.update).not.toHaveBeenCalled();
  });

  it("devolve o saldo uma só vez com rejeições simultâneas", async () => {
    const { service, prisma } = setup(WithdrawalStatus.PENDING);
    const results = await Promise.allSettled([service.reject("w1"), service.reject("w1"), service.reject("w1")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(prisma.wallet.update).toHaveBeenCalledTimes(1);
  });

  it("conta o pagamento uma só vez com aprovações simultâneas", async () => {
    const { service, prisma } = setup(WithdrawalStatus.PENDING);
    const results = await Promise.allSettled([service.approve("w1"), service.approve("w1"), service.approve("w1")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(prisma.wallet.update).toHaveBeenCalledTimes(1);
  });
});
