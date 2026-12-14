import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// Reuse bcryptjs from ../api/node_modules so password hashes match NestJS AuthService identically
const bcrypt = require("../../api/node_modules/bcryptjs") as {
  hashSync: (s: string, rounds: number) => string;
};

export const DEMO_PARTNER_EMAIL = "parceiro.demo@example.com";
export const DEMO_PARTNER_PASSWORD = "ParceiroDemo2026!";
export const DEMO_PARTNER_CODE = "MWD-AO-9001";

function main() {
  const pwHash = bcrypt.hashSync(DEMO_PARTNER_PASSWORD, 10);

  const sql = `
DO $$
DECLARE
  v_user_id uuid := '11111111-2222-4333-8444-000000000001';
  v_aff_id  uuid := '11111111-2222-4333-8444-000000000002';
  v_peer1_u uuid := '11111111-2222-4333-8444-000000000011';
  v_peer1_a uuid := '11111111-2222-4333-8444-000000000012';
  v_peer2_u uuid := '11111111-2222-4333-8444-000000000021';
  v_peer2_a uuid := '11111111-2222-4333-8444-000000000022';
  v_svc1    int;
  v_svc2    int;
  v_plan_base  int;
  v_plan_smart int;
  v_plan_pro   int;
  v_lead1   uuid := '22222222-1111-4333-8444-000000000001';
  v_lead2   uuid := '22222222-1111-4333-8444-000000000002';
  v_lead3   uuid := '22222222-1111-4333-8444-000000000003';
  v_sub1    uuid := '33333333-1111-4333-8444-000000000001';
  v_sub2    uuid := '33333333-1111-4333-8444-000000000002';
  v_sub3    uuid := '33333333-1111-4333-8444-000000000003';
  v_sub4    uuid := '33333333-1111-4333-8444-000000000004';
BEGIN
  -- 1. Main Demo Partner (Gold Partner, certified)
  INSERT INTO users (id, email, password_hash, role, is_active)
  VALUES (v_user_id, '${DEMO_PARTNER_EMAIL}', '${pwHash}', 'affiliate', true)
  ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = true, role = 'affiliate';
  SELECT id INTO v_user_id FROM users WHERE email = '${DEMO_PARTNER_EMAIL}';

  INSERT INTO affiliates (
    id, user_id, nome_completo, email, telefone, conta_bancaria, banco,
    codigo_afiliado, status, partner_type, partner_level, certification_status,
    total_earned, total_paid, approved_at
  ) VALUES (
    v_aff_id, v_user_id, 'Mateus Lopes Tavares', '${DEMO_PARTNER_EMAIL}', '923001100',
    'AO06.0040.0000.5660.0824.1017.4', 'BAI',
    '${DEMO_PARTNER_CODE}', 'active', 'certified_commercial', 'gold', 'approved',
    145000.00, 85000.00, now() - interval '90 days'
  )
  ON CONFLICT (codigo_afiliado) DO UPDATE SET
    user_id = EXCLUDED.user_id,
    nome_completo = EXCLUDED.nome_completo,
    email = EXCLUDED.email,
    telefone = EXCLUDED.telefone,
    conta_bancaria = EXCLUDED.conta_bancaria,
    banco = EXCLUDED.banco,
    status = 'active',
    partner_type = 'certified_commercial',
    partner_level = 'gold',
    certification_status = 'approved',
    total_earned = 145000.00,
    total_paid = 85000.00;
  SELECT id INTO v_aff_id FROM affiliates WHERE codigo_afiliado = '${DEMO_PARTNER_CODE}';

  INSERT INTO wallets (id, affiliate_id, saldo_disponivel, saldo_pendente, total_ganho, total_levantado, updated_at)
  VALUES (gen_random_uuid(), v_aff_id, 48000.00, 12000.00, 145000.00, 85000.00, now())
  ON CONFLICT (affiliate_id) DO UPDATE SET
    saldo_disponivel = 48000.00,
    saldo_pendente = 12000.00,
    total_ganho = 145000.00,
    total_levantado = 85000.00,
    updated_at = now();

  -- 2. Peer Affiliates for Ranking Podium (1st & 3rd)
  INSERT INTO users (id, email, password_hash, role, is_active)
  VALUES
    (v_peer1_u, 'ranking.peer1@example.com', '${pwHash}', 'affiliate', true),
    (v_peer2_u, 'ranking.peer2@example.com', '${pwHash}', 'affiliate', true)
  ON CONFLICT (email) DO NOTHING;

  INSERT INTO affiliates (id, user_id, nome_completo, email, telefone, codigo_afiliado, status, partner_type, partner_level, certification_status, total_earned, total_paid, approved_at)
  VALUES
    (v_peer1_a, (SELECT id FROM users WHERE email='ranking.peer1@example.com'), 'Carla Mendes Brito', 'ranking.peer1@example.com', '923002200', 'MWD-AO-9002', 'active', 'certified_commercial', 'platinum', 'approved', 320000.00, 290000.00, now() - interval '150 days'),
    (v_peer2_a, (SELECT id FROM users WHERE email='ranking.peer2@example.com'), 'Diogo Nunes Faria', 'ranking.peer2@example.com', '923003300', 'MWD-AO-9003', 'active', 'affiliate', 'silver', 'not_eligible', 78000.00, 60000.00, now() - interval '60 days')
  ON CONFLICT (codigo_afiliado) DO NOTHING;

  -- 3. Lookup services & partner plans
  SELECT id INTO v_svc1 FROM services WHERE ativo = true ORDER BY id ASC LIMIT 1;
  SELECT id INTO v_svc2 FROM services WHERE ativo = true ORDER BY id DESC LIMIT 1;
  SELECT id INTO v_plan_base  FROM partner_program_plans WHERE code = 'BASE' LIMIT 1;
  SELECT id INTO v_plan_smart FROM partner_program_plans WHERE code = 'SMART' LIMIT 1;
  SELECT id INTO v_plan_pro   FROM partner_program_plans WHERE code = 'PRO' LIMIT 1;

  -- Clean previous demo transactional data for idempotency
  DELETE FROM commissions WHERE affiliate_id = v_aff_id;
  DELETE FROM lead_notifications WHERE affiliate_id = v_aff_id;
  DELETE FROM withdrawal_requests WHERE affiliate_id = v_aff_id;
  DELETE FROM partner_subscriptions WHERE affiliate_id = v_aff_id;
  DELETE FROM notifications WHERE user_id = v_user_id;

  -- 4. Leads
  IF v_svc1 IS NOT NULL THEN
    INSERT INTO lead_notifications (id, affiliate_id, service_id, client_nome, client_telefone, notas, status, created_at, updated_at) VALUES
      (v_lead1, v_aff_id, v_svc1, 'Comercial Horizonte Lda', '923004101', 'Interessado no plano Smart com POS.', 'converted', now() - interval '25 days', now() - interval '20 days'),
      (v_lead2, v_aff_id, COALESCE(v_svc2, v_svc1), 'Farmácia Central Demo', '923004102', 'Agendada demonstração para esta semana.', 'contacted', now() - interval '8 days', now() - interval '5 days'),
      (v_lead3, v_aff_id, v_svc1, 'Padaria Atlântico Demo', '923004103', 'Contacto inicial via WhatsApp.', 'new', now() - interval '2 days', now() - interval '2 days');
  END IF;

  -- 5. Partner Subscriptions (for active client count & commissions)
  IF v_plan_smart IS NOT NULL THEN
    INSERT INTO partner_subscriptions (id, affiliate_id, plan_id, external_payment_id, client_name, client_identifier, amount_paid, paid_at, billing_period, status, source, updated_at) VALUES
      (v_sub1, v_aff_id, COALESCE(v_plan_pro, v_plan_smart), 'demo-pay-001', 'Grupo Comercial Horizonte', '5400001001', 120000.00, now() - interval '110 days', 'monthly_first', 'active', 'webhook', now()),
      (v_sub2, v_aff_id, v_plan_smart, 'demo-pay-002', 'Supermercado Sol Nascente', '5400001002', 75000.00, now() - interval '75 days', 'monthly_recurring', 'active', 'webhook', now()),
      (v_sub3, v_aff_id, COALESCE(v_plan_base, v_plan_smart), 'demo-pay-003', 'Oficina Auto Luanda Demo', '5400001003', 45000.00, now() - interval '35 days', 'monthly_first', 'active', 'webhook', now()),
      (v_sub4, v_aff_id, v_plan_smart, 'demo-pay-004', 'Clínica Bem-Estar Demo', '5400001004', 75000.00, now() - interval '4 days', 'monthly_first', 'active', 'webhook', now());
  END IF;

  -- 6. Commissions across statuses and months (populates charts + table)
  INSERT INTO commissions (id, affiliate_id, service_id, lead_notification_id, client_nome, client_telefone, valor_servico, valor_comissao, status, source, created_at, approved_at, paid_at) VALUES
    (gen_random_uuid(), v_aff_id, v_svc1, v_lead1, 'Grupo Comercial Horizonte', '923004101', 120000.00, 45000.00, 'paid', 'partner_program', now() - interval '105 days', now() - interval '98 days', now() - interval '90 days'),
    (gen_random_uuid(), v_aff_id, v_svc1, NULL, 'Supermercado Sol Nascente', '923004102', 75000.00, 40000.00, 'paid', 'partner_program', now() - interval '70 days', now() - interval '62 days', now() - interval '58 days'),
    (gen_random_uuid(), v_aff_id, v_svc1, NULL, 'Oficina Auto Luanda Demo', '923004103', 45000.00, 48000.00, 'approved', 'partner_program', now() - interval '30 days', now() - interval '22 days', NULL),
    (gen_random_uuid(), v_aff_id, v_svc1, v_lead2, 'Clínica Bem-Estar Demo', '923004104', 75000.00, 12000.00, 'pending', 'partner_program', now() - interval '4 days', NULL, NULL);

  -- 7. Historical Withdrawals
  INSERT INTO withdrawal_requests (id, affiliate_id, valor, conta_bancaria, banco, status, created_at, processed_at) VALUES
    (gen_random_uuid(), v_aff_id, 45000.00, 'AO06.0040.0000.5660.0824.1017.4', 'BAI', 'approved', now() - interval '85 days', now() - interval '83 days'),
    (gen_random_uuid(), v_aff_id, 40000.00, 'AO06.0040.0000.5660.0824.1017.4', 'BAI', 'approved', now() - interval '52 days', now() - interval '50 days');

  -- 8. Notifications
  INSERT INTO notifications (id, user_id, title, message, type, entity, read_at, created_at) VALUES
    (gen_random_uuid(), v_user_id, 'Comissão Aprovada', 'A sua comissão de 48.000 Kz referente à Oficina Auto Luanda Demo foi aprovada e está disponível para saque.', 'commission', 'Commission', NULL, now() - interval '2 days'),
    (gen_random_uuid(), v_user_id, 'Nível Gold Alcançado', 'Parabéns! Atingiu o escalão Gold Partner com +10% de bónus recorrente.', 'system', 'Affiliate', NULL, now() - interval '10 days'),
    (gen_random_uuid(), v_user_id, 'Saque Processado', 'O levantamento de 40.000 Kz para a sua conta BAI foi liquidado com sucesso.', 'withdrawal', 'WithdrawalRequest', now() - interval '49 days', now() - interval '50 days');

  -- 9. Disable auto-start tours for clean recording by default (can still be triggered via "Ver guia")
  INSERT INTO onboarding_preferences (id, user_id, auto_start_enabled, tour_button_enabled, updated_at)
  VALUES (gen_random_uuid(), v_user_id, false, true, now())
  ON CONFLICT (user_id) DO UPDATE SET auto_start_enabled = false, tour_button_enabled = true, updated_at = now();
END $$;
`;

  execFileSync("docker", ["exec", "-i", "mindware_db", "psql", "-U", "postgres", "-d", "mindware_affiliates"], {
    input: sql,
    stdio: ["pipe", "inherit", "inherit"],
  });
  console.log(`✅ Demo partner seeded cleanly: ${DEMO_PARTNER_EMAIL} (${DEMO_PARTNER_CODE})`);
}

main();
