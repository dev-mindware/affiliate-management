import { Module } from "@nestjs/common";
import { CommissionsModule } from "../commissions/commissions.module";
import { PartnerProgramModule } from "../partner-program/partner-program.module";
import { WebhooksController } from "./webhooks.controller";
import { WebhooksService } from "./webhooks.service";

@Module({
  imports: [CommissionsModule, PartnerProgramModule],
  controllers: [WebhooksController],
  providers: [WebhooksService],
})
export class WebhooksModule {}
