-- Índices para os filtros por data e estado do painel de administração
CREATE INDEX IF NOT EXISTS "affiliates_created_at_idx" ON "affiliates"("created_at");
CREATE INDEX IF NOT EXISTS "affiliates_approved_at_idx" ON "affiliates"("approved_at");
CREATE INDEX IF NOT EXISTS "lead_notifications_created_at_idx" ON "lead_notifications"("created_at");
CREATE INDEX IF NOT EXISTS "commissions_created_at_idx" ON "commissions"("created_at");
CREATE INDEX IF NOT EXISTS "commissions_status_idx" ON "commissions"("status");
CREATE INDEX IF NOT EXISTS "withdrawal_requests_status_processed_at_idx" ON "withdrawal_requests"("status", "processed_at");
CREATE INDEX IF NOT EXISTS "partner_subscriptions_affiliate_id_status_idx" ON "partner_subscriptions"("affiliate_id", "status");
