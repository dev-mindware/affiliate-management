import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, IsString, Matches, Min } from "class-validator";

// IBAN angolano (AO + 23 digitos) ou so os 21 digitos do NIB, com ou sem pontos e espacos.
const ANGOLA_IBAN = /^\s*(?:A[.\s]*O(?:[.\s]*\d){2})?(?:[.\s]*\d){21}[.\s]*$/i;

export class WithdrawalBodyDto {
  @ApiProperty({ example: 5000, minimum: 5000 })
  @IsNumber()
  @Min(5000)
  valor!: number;

  @ApiProperty({ example: "AO06000600000000000000000" })
  @IsString()
  @Matches(ANGOLA_IBAN, { message: "IBAN inválido. Use o formato AO06.0040.0000.5660.0824.1017.4" })
  conta_bancaria!: string;

  @ApiProperty({ example: "BAI" })
  @IsString()
  @IsNotEmpty({ message: "Indique o banco" })
  banco!: string;
}
