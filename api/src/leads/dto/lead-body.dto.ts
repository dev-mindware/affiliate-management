import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class LeadStatusBodyDto {
  @ApiProperty({ example: "converted", enum: ["new", "contacted", "converted", "lost"] })
  @IsString()
  status!: string;
}
