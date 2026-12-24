import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { LeadStatusBodyDto } from "./dto/lead-body.dto";
import { LeadFilterDto } from "./dto/lead-filter.dto";
import { LeadsService } from "./leads.service";

@ApiTags("leads")
@ApiBearerAuth()
@Controller()
export class LeadsController {
  constructor(private leads: LeadsService) {}

  @Roles(UserRole.ADMIN)
  @Get("admin/leads")
  @ApiOperation({ summary: "List all leads (Admin)", description: "Retrieve a paginated and filtered list of all submitted leads across all affiliates. Access restricted to Administrator role." })
  @ApiResponse({ status: 200, description: "Successfully retrieved list of leads." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  list(@Query() filter: LeadFilterDto) {
    return this.leads.list(filter);
  }

  @Roles(UserRole.ADMIN)
  @Patch("admin/leads/:id/status")
  @ApiOperation({ summary: "Update lead status (Admin)", description: "Transition a lead through different sales statuses (new, contacted, converted, lost). Access restricted to Administrator role." })
  @ApiParam({ name: "id", description: "The unique identifier of the lead." })
  @ApiResponse({ status: 200, description: "Lead status updated successfully." })
  @ApiResponse({ status: 404, description: "Lead not found." })
  @ApiResponse({ status: 401, description: "Unauthorized." })
  @ApiResponse({ status: 403, description: "Forbidden." })
  update(@Param("id") id: string, @Body() body: LeadStatusBodyDto) {
    return this.leads.updateStatus(id, body.status);
  }
}
