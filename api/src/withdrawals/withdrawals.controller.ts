import { Body, Controller, Get, Param, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { IdempotencyInterceptor } from "../common/interceptors/idempotency.interceptor";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiConsumes } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { BulkIdsDto } from "../common/dto/bulk-ids.dto";
import { BulkRejectWithdrawalDto, RejectWithdrawalDto } from "./dto/withdrawal-body.dto";
import { WithdrawalFilterDto } from "./dto/withdrawal-filter.dto";
import { UploadedProof, WithdrawalsService } from "./withdrawals.service";

@ApiTags("withdrawals")
@ApiBearerAuth()
@Controller()
export class WithdrawalsController {
  constructor(private withdrawals: WithdrawalsService) {}

  @Roles(UserRole.ADMIN)
  @Get("admin/withdrawals")
  @ApiOperation({ summary: "List all withdrawal requests (Admin)", description: "Retrieve paginated and filtered list of all affiliate withdrawal requests. Access restricted to Administrator role." })
  @ApiResponse({ status: 200, description: "Successfully retrieved list of withdrawals." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  adminList(@Query() filter: WithdrawalFilterDto) {
    return this.withdrawals.list(filter);
  }

  @Roles(UserRole.AFFILIATE, UserRole.ADMIN)
  @Get("affiliate/withdrawals")
  @ApiOperation({ summary: "List current affiliate's withdrawals", description: "Retrieve paginated list of withdrawal requests submitted by the logged-in affiliate." })
  @ApiResponse({ status: 200, description: "Successfully retrieved affiliate's withdrawals." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  async mine(@CurrentUser() user: any, @Query() filter: WithdrawalFilterDto) {
    return this.withdrawals.list({ ...filter, affiliateId: user.affiliate.id });
  }

  @Roles(UserRole.ADMIN)
  @Post("admin/withdrawals/bulk-approve")
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: "Aprovar levantamentos em massa", description: "Aprova múltiplos pedidos de levantamento pendentes em lote." })
  bulkApprove(@Body() body: BulkIdsDto) {
    return this.withdrawals.bulkApprove(body.ids);
  }

  @Roles(UserRole.ADMIN)
  @Post("admin/withdrawals/bulk-reject")
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: "Rejeitar levantamentos em massa", description: "Rejeita múltiplos pedidos de levantamento pendentes em lote." })
  bulkReject(@Body() body: BulkRejectWithdrawalDto) {
    return this.withdrawals.bulkReject(body.ids, body.notas_admin);
  }

  @Roles(UserRole.ADMIN)
  @Post("admin/withdrawals/:id/approve")
  @UseInterceptors(IdempotencyInterceptor, FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Approve a withdrawal request (Admin)", description: "Approve an affiliate's pending withdrawal request, confirming the financial transaction. Optionally attach a payment proof (comprovativo). Access restricted to Administrator role." })
  @ApiParam({ name: "id", description: "The unique identifier of the withdrawal request." })
  @ApiResponse({ status: 200, description: "Withdrawal request approved successfully." })
  @ApiResponse({ status: 404, description: "Withdrawal request not found." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  approve(@Param("id") id: string, @UploadedFile() file?: UploadedProof) {
    return this.withdrawals.approve(id, file);
  }

  @Roles(UserRole.ADMIN)
  @Post("admin/withdrawals/:id/reject")
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: "Reject a withdrawal request (Admin)", description: "Reject an affiliate's pending withdrawal request, providing reasons/notes. Reserved funds will be returned to the affiliate's available balance. Access restricted to Administrator role." })
  @ApiParam({ name: "id", description: "The unique identifier of the withdrawal request." })
  @ApiResponse({ status: 200, description: "Withdrawal request rejected successfully." })
  @ApiResponse({ status: 404, description: "Withdrawal request not found." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  reject(@Param("id") id: string, @Body() body: RejectWithdrawalDto) {
    return this.withdrawals.reject(id, body.notas_admin);
  }
}
