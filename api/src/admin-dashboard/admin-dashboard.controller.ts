import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { AdminDashboardService } from "./admin-dashboard.service";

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
      "Retrieve high-level key performance indicators including total and active affiliates, pending approvals, total pending commission value, and monthly paid-out totals. Access restricted to Administrator role.",
  })
  @ApiResponse({ status: 200, description: "Successfully retrieved dashboard KPI analytical metrics." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  kpis() {
    return this.dashboard.getKpis();
  }
}
