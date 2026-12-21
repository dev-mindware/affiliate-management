import { Body, Controller, Headers, Post, Ip, Get, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from "@nestjs/swagger";
import { Public } from "../auth/decorators/public.decorator";
import { RateLimitGuard } from "../common/guards/rate-limit.guard";
import { WebhookConversionDto } from "../commissions/dto/commission-body.dto";
import { SubscriptionPaymentDto } from "../partner-program/dto/partner-body.dto";
import { WebhooksService } from "./webhooks.service";

@ApiTags("webhooks")
@Public()
@UseGuards(RateLimitGuard)
@Controller("webhook")
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post("conversion")
  @ApiOperation({
    summary: "Post a conversion webhook",
    description:
      "Registers a manual or automated conversion event that allocates a commission to an active affiliate.",
  })
  @ApiHeader({ name: "x-webhook-secret", description: "The webhook auth secret token.", required: true })
  @ApiHeader({ name: "x-webhook-timestamp", description: "The webhook timestamp header for replay protection.", required: true })
  @ApiResponse({ status: 201, description: "Conversion registered successfully and commission created." })
  @ApiResponse({ status: 400, description: "Affiliate code not found, inactive or replay/validation error." })
  @ApiResponse({ status: 401, description: "Invalid webhook secret." })
  conversion(
    @Body() body: WebhookConversionDto,
    @Ip() ip: string,
    @Headers("x-webhook-secret") secret?: string,
    @Headers("x-webhook-timestamp") timestamp?: string,
  ) {
    return this.webhooks.handleConversion(body, ip, secret, timestamp);
  }

  @Post("subscription-payment")
  @ApiOperation({
    summary: "Post a subscription payment webhook",
    description:
      "Records a subscription payment event from an external billing platform, updating/extending the affiliate partner subscription status and generating respective commissions.",
  })
  @ApiHeader({ name: "x-webhook-secret", description: "The webhook auth secret token.", required: true })
  @ApiHeader({ name: "x-webhook-timestamp", description: "The webhook timestamp header for replay protection.", required: true })
  @ApiResponse({ status: 201, description: "Subscription payment registered successfully, commission generated/updated." })
  @ApiResponse({ status: 401, description: "Invalid webhook secret." })
  subscriptionPayment(
    @Body() body: SubscriptionPaymentDto,
    @Ip() ip: string,
    @Headers("x-webhook-secret") secret?: string,
    @Headers("x-webhook-timestamp") timestamp?: string,
  ) {
    return this.webhooks.handleSubscriptionPayment(body, ip, secret, timestamp);
  }

  @Get("affiliate/:code/validate")
  @ApiOperation({ summary: "Validate an affiliate code" })
  @ApiHeader({ name: "x-webhook-secret", description: "The webhook auth secret token.", required: true })
  validateAffiliateCode(
    @Param("code") code: string,
    @Ip() ip: string,
    @Headers("x-webhook-secret") secret?: string,
  ) {
    return this.webhooks.validateAffiliateCode(code, ip, secret);
  }
}
