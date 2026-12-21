import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, Matches, MaxLength } from "class-validator";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export class AttributionFilterDto {
  @ApiPropertyOptional({ example: "2027-01-05", description: "Data inicial (YYYY-MM-DD), inclusiva" })
  @IsOptional()
  @Matches(ISO_DATE, { message: "date_from deve estar no formato YYYY-MM-DD" })
  date_from?: string;

  @ApiPropertyOptional({ example: "2027-01-28", description: "Data final (YYYY-MM-DD), inclusiva" })
  @IsOptional()
  @Matches(ISO_DATE, { message: "date_to deve estar no formato YYYY-MM-DD" })
  date_to?: string;

  @ApiPropertyOptional({ example: "afiliados_jan27" })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  utm_campaign?: string;
}
