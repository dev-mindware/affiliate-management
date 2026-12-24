import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import {
  AffiliateStatus,
  BillingPeriod,
  CertificationStatus,
  CommissionSource,
  CommissionStatus,
  PartnerLevel,
  PartnerPaymentSource,
  PartnerPlanCode,
  PartnerSubscriptionStatus,
  PartnerType,
  Prisma,
} from "@prisma/client";
import { toBillingPeriod, toPaymentSource, toSubscriptionStatus } from "../common/enum-mappers";
import { dateRange, normalizePagination, orderBy, paginated } from "../common/filters/pagination";
import { affiliateDto, commissionDto, planDto, subscriptionDto } from "../common/serializers";
import { PrismaService } from "../prisma/prisma.service";
import { WalletService, WITHDRAWAL_MINIMUM } from "../wallet/wallet.service";
import { SubscriptionFilterDto } from "./dto/subscription-filter.dto";
import { RankingFilterDto } from "./dto/ranking-filter.dto";
import { NotificationsService } from "../notifications/notifications.service";
import { MailService } from "../mail/mail.service";

const CUSTOM_MINIMUM = 14899.22;
const PRO_PRICE = 19998.22;

@Injectable()
export class PartnerProgramService {
  constructor(
    private prisma: PrismaService,
    private wallet: WalletService,
    private notifications: NotificationsService,
    private mail: MailService,
  ) {}

  async ensureDefaultPlans() {
    const defaults = [
      { code: PartnerPlanCode.BASE, name: "BASE", description: "Plano BASE do Mindgest Partners Program", price: 5445.22, firstMonthlyPercent: 20, recurringMonthlyPercent: 15, annualFirstPercent: 20, annualRecurringPercent: 15, certifiedOnly: false },
      { code: PartnerPlanCode.SMART, name: "SMART", description: "Plano SMART do Mindgest Partners Program", price: 11998.22, firstMonthlyPercent: 20, recurringMonthlyPercent: 15, annualFirstPercent: 20, annualRecurringPercent: 15, certifiedOnly: false },
      { code: PartnerPlanCode.PRO, name: "PRO", description: "Plano PRO do Mindgest Partners Program", price: PRO_PRICE, firstMonthlyPercent: 20, recurringMonthlyPercent: 15, annualFirstPercent: 20, annualRecurringPercent: 15, minimumCustomPrice: CUSTOM_MINIMUM, mindwareMinimumNet: CUSTOM_MINIMUM, certifiedOnly: true },
    ];
    for (const item of defaults) {
      await this.prisma.partnerProgramPlan.upsert({
        where: { code: item.code },
        update: item,
        create: item,
      });
    }
  }

  async plans(activeOnly = false) {
    await this.ensureDefaultPlans();
    return (await this.prisma.partnerProgramPlan.findMany({
      where: activeOnly ? { active: true } : {},
      orderBy: { id: "asc" },
    })).map(planDto);
  }

  async createPlan(body: any) {
    return planDto(await this.prisma.partnerProgramPlan.create({
      data: {
        code: body.code,
        name: body.name,
        description: body.description,
        price: Number(body.price || 0),
        firstMonthlyPercent: Number(body.first_monthly_percent || 0),
        recurringMonthlyPercent: Number(body.recurring_monthly_percent || 0),
        annualFirstPercent: Number(body.annual_first_percent || 0),
        annualRecurringPercent: Number(body.annual_recurring_percent || 0),
        minimumCustomPrice: body.minimum_custom_price,
        mindwareMinimumNet: body.mindware_minimum_net,
        certifiedOnly: body.certified_only ?? false,
        active: body.active ?? true,
      },
    }));
  }

  async activeClients(affiliateId: string) {
    const rows = await this.prisma.partnerSubscription.groupBy({
      by: ["clientIdentifier"],
      where: { affiliateId, status: PartnerSubscriptionStatus.ACTIVE },
    });
    return rows.length;
  }

  resolveLevel(activeClients: number) {
    if (activeClients >= 250) return { level: PartnerLevel.ELITE, next: null, missing: 0, bonus: 23 };
    if (activeClients >= 100) return { level: PartnerLevel.PLATINUM, next: PartnerLevel.ELITE, missing: 250 - activeClients, bonus: 18 };
    if (activeClients >= 40) return { level: PartnerLevel.GOLD, next: PartnerLevel.PLATINUM, missing: 100 - activeClients, bonus: 12 };
    if (activeClients >= 15) return { level: PartnerLevel.SILVER, next: PartnerLevel.GOLD, missing: 40 - activeClients, bonus: 5 };
    return { level: PartnerLevel.NONE, next: PartnerLevel.SILVER, missing: 15 - activeClients, bonus: 0 };
  }

  async refreshAffiliate(affiliate: any) {
    const fullAffiliate = affiliate?.email && affiliate?.partnerLevel !== undefined
      ? affiliate
      : await this.prisma.affiliate.findUnique({ where: { id: affiliate.id } });

    const activeClients = await this.activeClients(affiliate.id);
    const { level, next, missing, bonus } = this.resolveLevel(activeClients);
    const certificationStatus = activeClients >= 15 && fullAffiliate?.certificationStatus === CertificationStatus.NOT_ELIGIBLE
      ? CertificationStatus.ELIGIBLE
      : fullAffiliate?.certificationStatus;

    if (fullAffiliate?.email) {
      const levelRank: Record<PartnerLevel, number> = {
        [PartnerLevel.NONE]: 0,
        [PartnerLevel.SILVER]: 1,
        [PartnerLevel.GOLD]: 2,
        [PartnerLevel.PLATINUM]: 3,
        [PartnerLevel.ELITE]: 4,
      };
      const oldRank = levelRank[fullAffiliate.partnerLevel as PartnerLevel] ?? 0;
      const newRank = levelRank[level] ?? 0;

      if (newRank > oldRank) {
        this.mail.sendPartnerLevelUp(
          { nomeCompleto: fullAffiliate.nomeCompleto, email: fullAffiliate.email },
          { novoNivel: level, novoPercentual: bonus },
        ).catch(() => {});
      } else if (missing === 1 && next) {
        const nextBonus = this.resolveLevel(activeClients + 1).bonus;
        this.mail.sendProximityAlert(
          { nomeCompleto: fullAffiliate.nomeCompleto, email: fullAffiliate.email },
          {
            proximoNivel: next,
            percentualAlvo: nextBonus,
            clientesAtuais: activeClients,
          },
        ).catch(() => {});
      }
    }

    return this.prisma.affiliate.update({
      where: { id: affiliate.id },
      data: { partnerLevel: level, certificationStatus },
    });
  }

  isCertified(affiliate: any) {
    return affiliate.partnerType === PartnerType.CERTIFIED_COMMERCIAL && affiliate.certificationStatus === CertificationStatus.APPROVED;
  }

  calculate(plan: any, affiliate: any, amount: number, period: BillingPeriod) {
    if (plan.code === PartnerPlanCode.PRO) {
      if (!this.isCertified(affiliate)) throw new BadRequestException("Plano PRO permitido apenas para parceiros certificados");
    }
    const levelBonus = this.resolveLevel(Number(affiliate.activeClients || 0)).bonus;
    let percent = 0;
    if (period === BillingPeriod.MONTHLY_FIRST) percent = Number(plan.firstMonthlyPercent);
    if (period === BillingPeriod.MONTHLY_RECURRING) percent = Number(plan.recurringMonthlyPercent) + levelBonus;
    if (period === BillingPeriod.ANNUAL_FIRST) percent = Number(plan.annualFirstPercent);
    if (period === BillingPeriod.ANNUAL_RECURRING) percent = Number(plan.annualRecurringPercent) + levelBonus;
    return Number(((amount * percent) / 100).toFixed(2));
  }

  async registerPayment(data: any, source: PartnerPaymentSource) {
    await this.ensureDefaultPlans();
    const duplicate = await this.prisma.partnerSubscription.findUnique({ where: { externalPaymentId: data.external_payment_id } });
    if (duplicate) {
      const commission = await this.prisma.commission.findFirst({ where: { partnerSubscriptionId: duplicate.id } });
      return { subscription: duplicate, commission, duplicated: true };
    }
    const affiliateRecord = await this.prisma.affiliate.findUnique({ where: { codigoAfiliado: data.affiliate_code } });
    if (!affiliateRecord) throw new NotFoundException("Afiliado não encontrado");
    const activeClients = await this.activeClients(affiliateRecord.id);
    const affiliate: any = { ...affiliateRecord, activeClients };
    const plan = await this.prisma.partnerProgramPlan.findFirst({ where: { code: data.plan_code, active: true } });
    if (!plan) throw new NotFoundException("Plano Mindgest nao encontrado");
    let period = toBillingPeriod(data.billing_period);
    if (!period) throw new BadRequestException("Periodicidade invalida");

    const existingClientSubsCount = await this.prisma.partnerSubscription.count({
      where: { clientIdentifier: data.client_identifier },
    });
    if (existingClientSubsCount === 0) {
      if (period === BillingPeriod.MONTHLY_RECURRING) period = BillingPeriod.MONTHLY_FIRST;
      if (period === BillingPeriod.ANNUAL_RECURRING) period = BillingPeriod.ANNUAL_FIRST;
    }

    const amount = Number(data.amount_paid);
    const paidAt = new Date(data.paid_at);
    if (plan.code === PartnerPlanCode.PRO && !this.isCertified(affiliateRecord)) {
      await this.notifyUncertifiedProSale(affiliateRecord, data);
    }
    const commissionAmount = this.calculate(plan, affiliate, amount, period);
    const now = new Date();
    // A comissao fica imediatamente disponivel para levantamento assim que a
    // subscricao e aprovada (sem periodo de validacao pendente).
    let subscription: any;
    let commission: any;
    try {
      const res = await this.prisma.$transaction(async (tx) => {
      const subscription = await tx.partnerSubscription.create({
        data: {
          affiliateId: affiliate.id,
          planId: plan.id,
          externalPaymentId: data.external_payment_id,
          clientName: data.client_name,
          clientIdentifier: data.client_identifier,
          amountPaid: amount,
          paidAt,
          billingPeriod: period,
          source,
          status: PartnerSubscriptionStatus.ACTIVE,
          notes: data.notes,
        },
      });
      const commission = await tx.commission.create({
        data: {
          affiliateId: affiliate.id,
          partnerSubscriptionId: subscription.id,
          clientNome: data.client_name,
          clientTelefone: data.client_identifier,
          valorServico: amount,
          valorComissao: commissionAmount,
          status: CommissionStatus.APPROVED,
          notas: data.notes,
          source: CommissionSource.PARTNER_PROGRAM,
          availableAt: now,
          approvedAt: now,
          validationDays: 0,
        },
      });
      await this.wallet.addAvailable(affiliate.id, commissionAmount, tx);
      return { subscription, commission };
      });
      subscription = res.subscription;
      commission = res.commission;
    } catch (err) {
      // Corrida entre webhooks concorrentes com o mesmo external_payment_id:
      // a constraint unica garante idempotencia, devolvemos o registo existente.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const existing = await this.prisma.partnerSubscription.findUnique({ where: { externalPaymentId: data.external_payment_id } });
        if (existing) {
          const existingCommission = await this.prisma.commission.findFirst({ where: { partnerSubscriptionId: existing.id } });
          return { subscription: existing, commission: existingCommission, duplicated: true };
        }
      }
      throw err;
    }
    await this.refreshAffiliate(affiliate);

    if (affiliateRecord?.userId) {
      const getPeriodTranslation = (period?: string): string => {
        if (!period) return "";
        const p = period.toUpperCase();
        if (p === "ANNUAL_FIRST") return "Anual";
        if (p === "MONTHLY_FIRST") return "Mensal (Primeira)";
        if (p === "MONTHLY_RECURRING") return "Mensal (Recorrente)";
        return period;
      };

      await this.notifications.create({
        userId: affiliateRecord.userId,
        title: "Nova subscrição!",
        message: `O seu cliente ${data.client_name} subscreveu o plano ${data.plan_code} (${getPeriodTranslation(data.billing_period)})! Comissão de Kz ${commissionAmount} já disponível para levantamento.`,
        type: "system",
        entity: "PartnerSubscription",
        entityId: subscription.id,
      });
    }

    if (affiliateRecord?.email) {
      await this.mail.sendCommissionEarned(
        { nomeCompleto: affiliateRecord.nomeCompleto, email: affiliateRecord.email },
        {
          valorComissao: commissionAmount,
          clientNome: data.client_name,
          tipo: `Assinatura Mindgest (${data.plan_code})`,
          statusAprovada: true,
        },
      );
    }

    return { subscription, commission, duplicated: false };
  }

  // Sem isto o parceiro nunca sabe porque e que a venda PRO nao gerou comissao.
  private async notifyUncertifiedProSale(affiliate: any, data: any) {
    if (!affiliate.userId) return;
    // entityId so aceita UUID, por isso o id do pagamento vai no proprio entity.
    const entity = `PartnerProSaleRejected:${data.external_payment_id}`;
    try {
      // O webhook pode repetir o mesmo pagamento: avisa so uma vez.
      const alreadyNotified = await this.prisma.notification.findFirst({
        where: { userId: affiliate.userId, entity },
        select: { id: true },
      });
      if (alreadyNotified) return;
      await this.notifications.create({
        userId: affiliate.userId,
        title: "Venda PRO sem comissão",
        message: `O cliente ${data.client_name} pagou o plano PRO, mas a sua conta ainda não tem a certificação comercial. Por isso, a venda não gerou comissão. Veja em Planos como pedir a certificação.`,
        type: "system",
        entity,
      });
    } catch {
      // O aviso nunca deve mudar a resposta ao webhook.
    }
  }

  async listSubscriptions(filter: SubscriptionFilterDto) {
    const p = normalizePagination(filter);
    const where: any = { ...dateRange(filter) };
    if (filter.status) where.status = toSubscriptionStatus(filter.status);
    if (filter.affiliateId) where.affiliateId = filter.affiliateId;
    if (filter.planCode) where.plan = { code: filter.planCode };
    if (filter.billingPeriod) where.billingPeriod = toBillingPeriod(filter.billingPeriod);
    if (filter.source) where.source = toPaymentSource(filter.source);
    if (filter.search) {
      where.OR = [
        { clientName: { contains: filter.search, mode: "insensitive" } },
        { clientIdentifier: { contains: filter.search, mode: "insensitive" } },
        { externalPaymentId: { contains: filter.search, mode: "insensitive" } },
      ];
    }
    const [items, total] = await Promise.all([
      this.prisma.partnerSubscription.findMany({
        where,
        include: { plan: true, affiliate: true },
        skip: p.skip,
        take: p.limit,
        orderBy: orderBy(filter, { created_at: "createdAt", createdAt: "createdAt", paid_at: "paidAt", amount_paid: "amountPaid" }, "created_at"),
      }),
      this.prisma.partnerSubscription.count({ where }),
    ]);
    return paginated(items.map(subscriptionDto), total, p.page, p.limit);
  }

  async updateSubscriptionStatus(id: string, statusValue: string, notes?: string) {
    const status = toSubscriptionStatus(statusValue);
    if (!status) throw new BadRequestException("Estado inválido");
    const subscription = await this.prisma.partnerSubscription.update({ where: { id }, data: { status, notes } });
    const blockingStatuses: PartnerSubscriptionStatus[] = [PartnerSubscriptionStatus.CANCELLED, PartnerSubscriptionStatus.PAYMENT_FAILED, PartnerSubscriptionStatus.SUSPENDED, PartnerSubscriptionStatus.REFUNDED, PartnerSubscriptionStatus.CHARGEBACK];
    if (blockingStatuses.includes(status)) {
      if (status === PartnerSubscriptionStatus.PAYMENT_FAILED) {
        const subWithDetails = await this.prisma.partnerSubscription.findUnique({
          where: { id },
          include: { affiliate: true, plan: true },
        });
        if (subWithDetails?.affiliate?.email) {
          this.mail.sendClientPaymentFailedAlert(
            { nomeCompleto: subWithDetails.affiliate.nomeCompleto, email: subWithDetails.affiliate.email },
            {
              clientName: subWithDetails.clientName,
              planCode: subWithDetails.plan?.name || "Mindgest",
              amount: Number(subWithDetails.amountPaid || 0),
            },
          ).catch(() => {});
        }
      }

      // Estorna comissoes ainda pendentes E as ja aprovadas/disponiveis, porque
      // agora a comissao fica disponivel imediatamente ao aprovar a subscricao.
      const commissions = await this.prisma.commission.findMany({
        where: {
          partnerSubscriptionId: id,
          status: { in: [CommissionStatus.PENDING, CommissionStatus.APPROVED] },
        },
      });
      for (const commission of commissions) {
        const valor = Number(commission.valorComissao || 0);
        await this.prisma.$transaction(async (tx) => {
          // O estado pode ter mudado desde a leitura: cada tentativa só conta se a comissão ainda o tiver.
          const data = { status: CommissionStatus.REJECTED, notas: notes || "Comissao invalidada pela subscricao" };
          const pending = await tx.commission.updateMany({ where: { id: commission.id, status: CommissionStatus.PENDING }, data });
          if (pending.count) {
            await this.wallet.rejectPending(commission.affiliateId, valor, tx);
            return;
          }
          const approved = await tx.commission.updateMany({ where: { id: commission.id, status: CommissionStatus.APPROVED }, data });
          if (approved.count) await this.wallet.reverseAvailable(commission.affiliateId, valor, tx);
        });
      }
    }
    const affiliate = await this.prisma.affiliate.findUnique({ where: { id: subscription.affiliateId } });
    if (affiliate) await this.refreshAffiliate(affiliate);
    return subscriptionDto(subscription);
  }

  async releaseValidated() {
    const commissions = await this.prisma.commission.findMany({
      where: { source: CommissionSource.PARTNER_PROGRAM, status: CommissionStatus.PENDING, availableAt: { lte: new Date() } },
    });
    let released = 0;
    for (const commission of commissions) {
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.commission.updateMany({
          where: { id: commission.id, status: CommissionStatus.PENDING },
          data: { status: CommissionStatus.APPROVED, approvedAt: new Date() },
        });
        if (claimed.count === 0) return;
        await this.wallet.movePendingToAvailable(commission.affiliateId, Number(commission.valorComissao || 0), tx);
        released += 1;
      });
    }
    return released;
  }

  async summary(affiliate: any) {
    const refreshed = await this.refreshAffiliate(affiliate);
    const activeClients = await this.activeClients(refreshed.id);
    const level = this.resolveLevel(activeClients);
    return {
      active_clients: activeClients,
      partner_type: String(refreshed.partnerType).toLowerCase(),
      certification_status: String(refreshed.certificationStatus).toLowerCase(),
      partner_level: String(level.level).toLowerCase(),
      next_level: level.next ? String(level.next).toLowerCase() : null,
      clients_to_next_level: level.missing,
      recurring_bonus_percent: level.bonus,
      benefits: level.level === PartnerLevel.NONE ? [] : [`Badge ${String(level.level).toLowerCase()}`, "Materiais promocionais", "Prioridade de suporte"],
      certified_benefits: this.isCertified(refreshed) ? ["Plano personalizavel", "Certificacao oficial Mindgest", "Materiais comerciais premium"] : [],
      withdrawal_minimum: WITHDRAWAL_MINIMUM,
    };
  }

  async approveCertification(affiliateId: string, adminId: string, notes?: string, force?: boolean) {
    const affiliate = await this.prisma.affiliate.findUnique({ where: { id: affiliateId } });
    if (!affiliate) throw new NotFoundException("Afiliado não encontrado");
    const refreshed = await this.refreshAffiliate(affiliate);
    if (
      !force &&
      refreshed.certificationStatus !== CertificationStatus.ELIGIBLE &&
      refreshed.certificationStatus !== CertificationStatus.APPROVED
    ) {
      throw new BadRequestException("Afiliado ainda não elegível para certificação");
    }
    const approved = await this.prisma.affiliate.update({
      where: { id: affiliateId },
      data: { certificationStatus: CertificationStatus.APPROVED, partnerType: PartnerType.CERTIFIED_COMMERCIAL },
    });
    await this.prisma.partnerCertification.upsert({
      where: { affiliateId },
      update: { approvedAt: new Date(), approvedBy: adminId, notes },
      create: { affiliateId, approvedAt: new Date(), approvedBy: adminId, notes },
    });

    if (refreshed.userId) {
      await this.notifications.create({
        userId: refreshed.userId,
        title: "Certificação Aprovada!",
        message: "Parabéns! A sua certificação comercial foi aprovada. Já é Parceiro Comercial Certificado Mindgest e pode receber benefícios premium!",
        type: "system",
        entity: "PartnerCertification",
        entityId: approved.id,
      });
    }

    if (approved.email) {
      this.mail.sendCertificationApproved({
        nomeCompleto: approved.nomeCompleto,
        email: approved.email,
        codigoAfiliado: approved.codigoAfiliado,
      }).catch(() => {});
    }

    return affiliateDto(approved);
  }

  async rejectCertification(affiliateId: string, notes?: string) {
    const rejected = await this.prisma.affiliate.update({
      where: { id: affiliateId },
      data: { certificationStatus: CertificationStatus.REJECTED, partnerType: PartnerType.AFFILIATE },
    });
    await this.prisma.partnerCertification.upsert({
      where: { affiliateId },
      update: { rejectedAt: new Date(), notes },
      create: { affiliateId, rejectedAt: new Date(), notes },
    });

    const affiliate = await this.prisma.affiliate.findUnique({ where: { id: affiliateId } });
    if (affiliate?.userId) {
      await this.notifications.create({
        userId: affiliate.userId,
        title: "Certificação Recusada",
        message: `O seu pedido de certificação comercial foi recusado pelo administrador. Observações: ${notes || "Nenhuma observação."}`,
        type: "system",
        entity: "PartnerCertification",
        entityId: rejected.id,
      });
    }

    return affiliateDto(rejected);
  }

  private async rankedAffiliates() {
    const affiliates = await this.prisma.affiliate.findMany({
      where: { status: AffiliateStatus.ACTIVE },
      include: { subscriptions: { where: { status: PartnerSubscriptionStatus.ACTIVE } } },
    });
    return affiliates
      .map((affiliate) => {
        const activeClients = new Set(affiliate.subscriptions.map((sub) => sub.clientIdentifier)).size;
        return {
          id: affiliate.id,
          name: affiliate.nomeCompleto,
          total_earned: Number(affiliate.totalEarned || 0),
          conversions: activeClients,
          active_clients: activeClients,
          partner_level: String(affiliate.partnerLevel).toLowerCase(),
        };
      })
      .sort((a, b) => b.active_clients - a.active_clients || b.total_earned - a.total_earned);
  }

  async ranking(filter: RankingFilterDto) {
    const limit = Math.min(100, Math.max(1, Number(filter.limit || 10)));
    // O id e interno: esta lista tambem e servida num endpoint publico.
    return (await this.rankedAffiliates()).slice(0, limit).map(({ id: _id, ...item }) => item);
  }

  async rankInfo(affiliateId: string) {
    const ranking = await this.rankedAffiliates();
    const affiliate = await this.prisma.affiliate.findUnique({ where: { id: affiliateId } });
    const index = ranking.findIndex((item) => item.id === affiliateId);
    // Sem clientes ativos ainda nao ha posicao para mostrar.
    const hasPosition = index >= 0 && ranking[index].active_clients > 0;
    return { rank: hasPosition ? index + 1 : null, total_earned: Number(affiliate?.totalEarned || 0), active_clients: index >= 0 ? ranking[index].active_clients : 0, distance_to_next: index > 0 ? Math.max(0, ranking[index - 1].active_clients - ranking[index].active_clients) : 0 };
  }

  async reconcileCommissions() {
    await this.ensureDefaultPlans();
    const allSubs = await this.prisma.partnerSubscription.findMany({
      orderBy: { createdAt: "asc" },
      include: { affiliate: true, plan: true },
    });

    const clientFirstSeen = new Set<string>();
    let updatedCount = 0;
    let totalDifference = 0;
    const updatedDetails: any[] = [];

    for (const sub of allSubs) {
      const isFirst = !clientFirstSeen.has(sub.clientIdentifier);
      clientFirstSeen.add(sub.clientIdentifier);

      if (isFirst) {
        let targetPeriod = sub.billingPeriod;
        if (sub.billingPeriod === BillingPeriod.MONTHLY_RECURRING) {
          targetPeriod = BillingPeriod.MONTHLY_FIRST;
        } else if (sub.billingPeriod === BillingPeriod.ANNUAL_RECURRING) {
          targetPeriod = BillingPeriod.ANNUAL_FIRST;
        }

        const affiliateRecord = await this.prisma.affiliate.findUnique({ where: { id: sub.affiliateId } });
        if (!affiliateRecord) continue;
        const activeClients = await this.activeClients(affiliateRecord.id);
        const affiliate: any = { ...affiliateRecord, activeClients };

        const expectedCommissionAmount = this.calculate(sub.plan, affiliate, Number(sub.amountPaid), targetPeriod);

        const commission = await this.prisma.commission.findFirst({
          where: { partnerSubscriptionId: sub.id },
        });

        if (commission) {
          const currentAmount = Number(commission.valorComissao);
          const diff = Number((expectedCommissionAmount - currentAmount).toFixed(2));

          if (diff !== 0 || sub.billingPeriod !== targetPeriod) {
            await this.prisma.$transaction(async (tx) => {
              await tx.partnerSubscription.update({
                where: { id: sub.id },
                data: { billingPeriod: targetPeriod },
              });
              await tx.commission.update({
                where: { id: commission.id },
                data: { valorComissao: expectedCommissionAmount },
              });
              if (diff !== 0) {
                await this.wallet.addAvailable(sub.affiliateId, diff, tx);
              }
            });

            updatedCount++;
            totalDifference += diff;
            updatedDetails.push({
              subscription_id: sub.id,
              client_identifier: sub.clientIdentifier,
              affiliate_code: affiliateRecord.codigoAfiliado,
              old_period: sub.billingPeriod,
              new_period: targetPeriod,
              old_commission: currentAmount,
              new_commission: expectedCommissionAmount,
              adjustment: diff,
            });
          }
        }
      }
    }

    return {
      message: "Reconciliação de comissões concluída com sucesso.",
      updated_count: updatedCount,
      total_adjustment_kz: Number(totalDifference.toFixed(2)),
      details: updatedDetails,
    };
  }
}
