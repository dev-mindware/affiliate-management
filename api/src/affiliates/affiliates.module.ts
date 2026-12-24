import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { WalletModule } from "../wallet/wallet.module";
import { PartnerProgramModule } from "../partner-program/partner-program.module";
import { AffiliateDashboardController } from "./affiliate-dashboard.controller";
import { AffiliateDashboardService } from "./affiliate-dashboard.service";
import { AffiliatesController } from "./affiliates.controller";
import { AffiliatesService } from "./affiliates.service";

@Module({
  imports: [AuthModule, WalletModule, PartnerProgramModule],
  controllers: [AffiliatesController, AffiliateDashboardController],
  providers: [AffiliatesService, AffiliateDashboardService],
  exports: [AffiliatesService],
})
export class AffiliatesModule {}
