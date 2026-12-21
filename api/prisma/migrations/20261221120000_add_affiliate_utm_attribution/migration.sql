-- Atribuição de marketing (UTMs do primeiro clique) no registo do afiliado
ALTER TABLE "affiliates" ADD COLUMN IF NOT EXISTS "utm_source" TEXT;
ALTER TABLE "affiliates" ADD COLUMN IF NOT EXISTS "utm_medium" TEXT;
ALTER TABLE "affiliates" ADD COLUMN IF NOT EXISTS "utm_campaign" TEXT;
ALTER TABLE "affiliates" ADD COLUMN IF NOT EXISTS "utm_content" TEXT;
ALTER TABLE "affiliates" ADD COLUMN IF NOT EXISTS "utm_term" TEXT;

CREATE INDEX IF NOT EXISTS "affiliates_utm_campaign_created_at_idx" ON "affiliates"("utm_campaign", "created_at");
