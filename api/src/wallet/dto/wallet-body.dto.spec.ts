import "reflect-metadata";
import { validateSync } from "class-validator";
import { WithdrawalBodyDto } from "./wallet-body.dto";

function errorsFor(conta_bancaria: string, banco = "BAI") {
  return validateSync(Object.assign(new WithdrawalBodyDto(), { valor: 5000, conta_bancaria, banco }));
}

describe("WithdrawalBodyDto", () => {
  it.each([
    "AO06004000005660082410174",
    "AO06.0040.0000.5660.0824.1017.4",
    "AO06 0040 0000 5660 0824 1017 4",
    "004000005660082410174",
  ])("accepts %s", (iban) => {
    expect(errorsFor(iban)).toHaveLength(0);
  });

  it.each(["123", "", "AO06.0040", "AO060040000056600824101745", "PT06004000005660082410174"])(
    "refuses '%s'",
    (iban) => {
      expect(errorsFor(iban)).toHaveLength(1);
    },
  );

  it("requires the bank", () => {
    expect(errorsFor("AO06004000005660082410174", "")).toHaveLength(1);
  });
});
