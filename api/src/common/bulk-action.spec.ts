import { BadRequestException } from "@nestjs/common";
import { runBulkAction } from "./bulk-action";

describe("runBulkAction", () => {
  it("deduplicates IDs and records partial failures without aborting the batch", async () => {
    const result = await runBulkAction(["id-1", "id-2", "id-1", "id-3"], async (id) => {
      if (id === "id-2") {
        throw new BadRequestException("Estado inválido");
      }
      return { ok: true };
    });

    expect(result.total).toBe(3);
    expect(result.succeeded).toEqual(["id-1", "id-3"]);
    expect(result.failed).toEqual([{ id: "id-2", reason: "Estado inválido" }]);
  });
});

