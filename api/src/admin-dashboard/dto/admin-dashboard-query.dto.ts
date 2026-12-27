import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsOptional, Matches } from "class-validator";

export const ADMIN_DASHBOARD_PERIODS = [
  "today",
  "7d",
  "30d",
  "90d",
  "this_month",
  "this_year",
  "custom",
] as const;

export type AdminDashboardPeriod = (typeof ADMIN_DASHBOARD_PERIODS)[number];

export class AdminDashboardQueryDto {
  @ApiPropertyOptional({
    enum: ADMIN_DASHBOARD_PERIODS,
    default: "30d",
    description: "Preset period for analytics filtering.",
  })
  @IsOptional()
  @IsIn(ADMIN_DASHBOARD_PERIODS)
  period?: AdminDashboardPeriod;

  @ApiPropertyOptional({
    example: "2026-01-01",
    description: "Start date (YYYY-MM-DD) for custom period.",
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "from must be YYYY-MM-DD" })
  from?: string;

  @ApiPropertyOptional({
    example: "2026-01-31",
    description: "End date (YYYY-MM-DD) for custom period.",
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "to must be YYYY-MM-DD" })
  to?: string;
}

