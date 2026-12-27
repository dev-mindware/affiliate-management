import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { BulkIdsDto } from "../../common/dto/bulk-ids.dto";

export class RejectWithdrawalDto {
  @ApiPropertyOptional({ example: "Dados bancarios inconsistentes" })
  @IsOptional()
  @IsString()
  notas_admin?: string;
}

export class BulkRejectWithdrawalDto extends BulkIdsDto {
  @ApiPropertyOptional({ example: "Dados bancarios inconsistentes" })
  @IsOptional()
  @IsString()
  notas_admin?: string;
}
