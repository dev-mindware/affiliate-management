export interface BulkActionFailure {
  id: string;
  reason: string;
}

export interface BulkActionResult {
  total: number;
  succeeded: string[];
  failed: BulkActionFailure[];
}

/**
 * Executes an async handler sequentially over a deduplicated list of IDs,
 * capturing per-item errors so one invalid record never aborts the batch.
 */
export async function runBulkAction(
  ids: string[],
  handler: (id: string) => Promise<unknown>,
): Promise<BulkActionResult> {
  const uniqueIds = Array.from(new Set(ids));
  const succeeded: string[] = [];
  const failed: BulkActionFailure[] = [];

  for (const id of uniqueIds) {
    try {
      await handler(id);
      succeeded.push(id);
    } catch (error: any) {
      const responseMessage = error?.response?.message;
      const reason = Array.isArray(responseMessage)
        ? responseMessage.join("; ")
        : typeof responseMessage === "string"
          ? responseMessage
          : error?.message || "Erro ao processar item";
      failed.push({ id, reason });
    }
  }

  return {
    total: uniqueIds.length,
    succeeded,
    failed,
  };
}

