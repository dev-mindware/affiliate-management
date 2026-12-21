import { Controller, Get, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiQuery, ApiResponse } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { AdminDashboardService } from "./admin-dashboard.service";
import { AttributionFilterDto } from "./dto/attribution-filter.dto";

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

  @Get("attribution")
  @ApiOperation({
    summary: "Affiliate sign-ups by UTM",
    description:
      "Counts affiliate registrations grouped by utm_source, utm_medium, utm_content and utm_term (first-click attribution captured at sign-up), with optional date range and campaign filters. Access restricted to Administrator role.",
  })
  @ApiQuery({ name: "date_from", required: false, example: "2027-01-05" })
  @ApiQuery({ name: "date_to", required: false, example: "2027-01-28" })
  @ApiQuery({ name: "utm_campaign", required: false, example: "afiliados_jan27" })
  @ApiResponse({ status: 200, description: "Sign-up counts grouped by UTM." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  attribution(@Query() filter: AttributionFilterDto) {
    return this.dashboard.getAttribution(filter);
  }
}
