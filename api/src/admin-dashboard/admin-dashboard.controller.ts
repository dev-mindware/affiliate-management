import { Controller, Get, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { AdminDashboardService } from "./admin-dashboard.service";
import { AdminDashboardQueryDto } from "./dto/admin-dashboard-query.dto";

@ApiTags("admin-dashboard")
@ApiBearerAuth()
@Controller("admin/dashboard")
@Roles(UserRole.ADMIN)
export class AdminDashboardController {
  constructor(private readonly dashboard: AdminDashboardService) {}

  @Get("kpis")
  @ApiOperation({
    summary: "Get administration analytics KPIs",
    description:
      "Retrieve global snapshot metrics and period-scoped KPIs (new affiliates registered, approvals, leads, commissions generated, withdrawals paid, and period-over-period delta).",
  })
  @ApiResponse({ status: 200, description: "Successfully retrieved dashboard KPI analytical metrics." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  kpis(@Query() query: AdminDashboardQueryDto) {
    return this.dashboard.getKpis(query);
  }

  @Get("analytics")
  @ApiOperation({
    summary: "Get administration time-series analytics and breakdowns",
    description:
      "Retrieve affiliate registrations vs approvals series, financial commissions vs withdrawals series, leads series, status/level distributions, and top 5 affiliates for the selected period.",
  })
  @ApiResponse({ status: 200, description: "Successfully retrieved dashboard analytics." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  analytics(@Query() query: AdminDashboardQueryDto) {
    return this.dashboard.getAnalytics(query);
  }
}
