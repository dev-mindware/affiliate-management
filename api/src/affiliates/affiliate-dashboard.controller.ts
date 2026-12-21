import { Controller, Get, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { AffiliateDashboardService } from "./affiliate-dashboard.service";

@ApiTags("affiliate-dashboard")
@ApiBearerAuth()
@Controller("affiliate/dashboard")
@Roles(UserRole.AFFILIATE, UserRole.ADMIN)
export class AffiliateDashboardController {
  constructor(private readonly dashboard: AffiliateDashboardService) {}

  @Get("kpis")
  @ApiOperation({
    summary: "Get affiliate dashboard analytical KPIs",
    description:
      "Retrieve operational metrics including balances, total earnings, active leads, ranking, and program subscription details. Gracefully handles roles lacking affiliate profiles.",
  })
  @ApiResponse({ status: 200, description: "Successfully retrieved dashboard KPIs." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  kpis(@CurrentUser() user: any) {
    return this.dashboard.getKpis(user);
  }

  @Get("chart")
  @ApiOperation({
    summary: "Get affiliate commissions evolution chart data",
    description:
      "Retrieve commission totals aggregated by day of the current month or by month of the current year via the ?period=monthly|annual query param.",
  })
  @ApiResponse({ status: 200, description: "Successfully retrieved chart details." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  chart(@CurrentUser() user: any, @Query("period") period?: string) {
    return this.dashboard.getChart(user, period);
  }
}
