import { PARTNER_ACCOUNTS } from "../engine/recorder";
import { DEMO_CODE, mustFillField, mustOpenDialog, mustSubmitDialog } from "../engine/form-helpers";
import type { TutorialEpisode } from "../engine/types";

const LEAD_NAME = `Distribuidora Atlântico ${DEMO_CODE}`;

const MOCK_CLIENTS = [
  {
    id: "cli-demo-001",
    company_name: "Grupo Comercial Horizonte Lda",
    company_email: "financeiro.horizonte@example.com",
    company_tax_number: "5400001001",
    name: "Álvaro Tavares",
    phone: "923004101",
    plan: "Pro",
    status: "ACTIVE",
    created_at: new Date(Date.now() - 95 * 86_400_000).toISOString(),
  },
  {
    id: "cli-demo-002",
    company_name: "Supermercado Sol Nascente",
    company_email: "gestao.solnascente@example.com",
    company_tax_number: "5400001002",
    name: "Beatriz Gomes",
    phone: "923004102",
    plan: "Smart",
    status: "ACTIVE",
    created_at: new Date(Date.now() - 62 * 86_400_000).toISOString(),
  },
  {
    id: "cli-demo-003",
    company_name: "Oficina Auto Luanda Demo",
    company_email: "oficina.demo@example.com",
    company_tax_number: "5400001003",
    name: "Carlos Brito",
    phone: "923004103",
    plan: "Base",
    status: "TRIAL",
    created_at: new Date(Date.now() - 10 * 86_400_000).toISOString(),
  },
  {
    id: "cli-demo-004",
    company_name: "Clínica Bem-Estar Demo",
    company_email: "clinica.demo@example.com",
    company_tax_number: "5400001004",
    name: "Dária Nunes",
    phone: "923004104",
    plan: "Smart",
    status: "PENDING",
    created_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
  },
];

export const episode: TutorialEpisode = {
  number: "03",
  slug: "03-leads-clientes-anti-churn",
  title: "Gestão de Leads, Clientes Activos e Prevenção Anti-Churn",
  subtitle: "Registo real de novos leads, acompanhamento de estados, pesquisa de clientes indicados e regra anti-churn de 7 dias.",
  roles: ["Parceiro Afiliado", "Prospecção"],
  privacyShield: true,

  async setup({ loginAs, page }) {
    await page.route("**/api/affiliate/my-clients**", async (route) => {
      const url = new URL(route.request().url());
      const q = (url.searchParams.get("search") || "").toLowerCase();
      const st = url.searchParams.get("status") || "";
      const pl = url.searchParams.get("plan") || "";
      const filtered = MOCK_CLIENTS.filter((c) => {
        if (q && !c.company_name.toLowerCase().includes(q) && !c.company_email.toLowerCase().includes(q)) return false;
        if (st && c.status !== st) return false;
        if (pl && c.plan.toLowerCase() !== pl.toLowerCase()) return false;
        return true;
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: filtered, page: 1, totalPages: 1, total: filtered.length }),
      });
    });
    await loginAs(PARTNER_ACCOUNTS.demo, false);
  },

  scenes: [
    {
      id: "03-leads-criar-real",
      title: "Registar Novo Lead campo a campo",
      narration:
        "Neste terceiro episódio gerimos toda a sua carteira comercial. No menu, ou acedendo directamente a Leads, clicamos em Novo Lead para registar uma empresa interessada: preenchemos o Nome do Cliente, o Telefone de contacto, seleccionamos o Serviço pretendido e adicionamos Notas opcionais antes de gravar.",
      async prepare({ goto }) {
        await goto("/leads", 450);
      },
      async action({ page, click, highlight, pace }) {
        await pace(0.14);
        const dlg = await mustOpenDialog(page, /Novo Lead/i);
        await pace(0.28);
        await mustFillField(page, dlg, /Nome do Cliente/i, LEAD_NAME, { fastFill: true });
        await pace(0.44);
        await mustFillField(page, dlg, /Telefone/i, "923009911", { fastFill: true });
        await pace(0.58);
        const svcSel = dlg.locator('select, [role="combobox"]').first();
        if (await svcSel.isVisible().catch(() => false)) {
          await highlight(svcSel, { durationMs: 400 });
          await click(svcSel);
          const opt = page.getByRole("option").first();
          if (await opt.isVisible({ timeout: 2_000 }).catch(() => false)) {
            await click(opt);
          } else {
            await svcSel.selectOption({ index: 1 }).catch(() => {});
          }
        }
        await pace(0.74);
        await mustFillField(page, dlg, /Notas/i, "Demonstração solicitada para ponto de venda.", { fastFill: true });
        await mustSubmitDialog(page, dlg, /Registrar Lead/i);
      },
    },
    {
      id: "03-leads-filtros-detalhe",
      title: "Filtrar estados de Lead e abrir ficha de detalhes",
      narration:
        "O novo lead aparece imediatamente na listagem com o estado Novo. Podemos filtrar por estado — Novo, Contactado, Convertido ou Perdido — e clicar em Ver Detalhes para consultar o histórico completo de acompanhamento.",
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.22);
        const row = page.locator("tbody tr", { hasText: LEAD_NAME }).first();
        if (await row.isVisible().catch(() => false)) {
          await highlight(row, { durationMs: 750 });
          await pace(0.52);
          const viewBtn = row.getByRole("button", { name: /Ver Detalhes/i }).first();
          if (await viewBtn.isVisible().catch(() => false)) {
            await highlight(viewBtn, { durationMs: 550 });
            await click(viewBtn);
            await wait(900);
            await pace(0.84);
            await page.keyboard.press("Escape").catch(() => {});
          }
        }
      },
    },
    {
      id: "03-clientes-pesquisa-filtros",
      title: "Meus Clientes Indicados: pesquisa, filtros e anti-churn",
      narration:
        "Em Meus Clientes acompanha todas as empresas que se registaram na plataforma Mindgest com o seu código de afiliado. É possível pesquisar por nome ou e-mail, filtrar por Estado — como Novos Clientes, Trial ou Renovações — e por Plano, tendo sempre presente a janela de carência anti-churn de sete dias.",
      async prepare({ goto }) {
        await goto("/clientes", 500);
      },
      async action({ page, highlight, type, pace }) {
        const search = page.getByPlaceholder(/Pesquisar por nome/i).first();
        await pace(0.20);
        if (await search.isVisible().catch(() => false)) {
          await highlight(search, { durationMs: 550 });
          await type(search, "Horizonte", { delayMs: 32 });
        }
        await pace(0.60);
        const row = page.locator("tbody tr").first();
        if (await row.isVisible().catch(() => false)) await highlight(row, { durationMs: 950 });
        await pace(0.86);
        const antiChurn = page.getByText(/Anti-Churn/i).first();
        if (await antiChurn.isVisible().catch(() => false)) await highlight(antiChurn, { durationMs: 900 });
      },
    },
    {
      id: "03-clientes-ficha-detalhe",
      title: "Consulta detalhada do cliente indicado",
      narration:
        "Ao abrir um cliente específico visualiza o NIF da empresa, o plano subscrito, o estado da subscrição e os dados do proprietário para prestar apoio próximo à renovação. No próximo episódio entramos em Comissões e Carteira Financeira.",
      async prepare({ goto }) {
        await goto("/clientes/cli-demo-001", 450);
      },
      async action({ page, highlight, pace }) {
        const card = page.locator("main [data-slot='card'], main .rounded-xl, main .rounded-2xl").first();
        await pace(0.28);
        if (await card.isVisible().catch(() => false)) await highlight(card, { durationMs: 1100 });
        await pace(0.76);
      },
    },
  ],
};

export default episode;
