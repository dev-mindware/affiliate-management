import { ApiProperty } from "@nestjs/swagger";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from "class-validator";

export class BulkIdsDto {
  @ApiProperty({
    type: [String],
    example: ["2f6c8614-71a4-47ec-934d-a1e4f3efb931"],
    description: "List of UUIDs to process in bulk (max 100).",
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID("4", { each: true })
  ids!: string[];
}

