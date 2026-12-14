import { PARTNER_ACCOUNTS } from "../engine/recorder";
import type { TutorialEpisode } from "../engine/types";

export const episode: TutorialEpisode = {
  number: "04",
  slug: "04-comissoes-carteira-solicitacao-saque",
  title: "Comissões, Carteira Financeira e Solicitação de Saque",
  subtitle: "Conferência de comissões por estado, regras da carteira, gráfico semestral e pedido real de levantamento bancário.",
  roles: ["Parceiro Afiliado", "Financeiro"],
  privacyShield: true,

  async setup({ loginAs }) {
    await loginAs(PARTNER_ACCOUNTS.demo, false);
  },

  scenes: [
    {
      id: "04-comissoes-filtros-detalhe",
      title: "Minhas Comissões: filtros de estado e detalhe de pagamento",
      narration:
        "Neste quarto episódio tratamos das suas receitas. Em Minhas Comissões visualiza cada comissão gerada com o nome do cliente, valor da venda, comissão apurada e estado — Pendente, Aprovado, Pago ou Rejeitado. Ao clicar em Ver Detalhes acede às datas de aprovação e ao comprovativo de liquidação.",
      async prepare({ goto }) {
        await goto("/commissions", 450);
      },
      async action({ page, click, highlight, pace, wait }) {
        const filter = page.locator('[data-tour="commissions-filter"], select, [role="combobox"]').locator("visible=true").first();
        await pace(0.18);
        if (await filter.isVisible().catch(() => false)) await highlight(filter, { durationMs: 750 });
        const row = page.locator("tbody tr").first();
        await pace(0.42);
        if (await row.isVisible().catch(() => false)) {
          await highlight(row, { durationMs: 850 });
          await pace(0.68);
          const viewBtn = row.getByRole("button", { name: /Ver Detalhes/i }).or(row.getByRole("link", { name: /Ver Detalhes/i })).first();
          if (await viewBtn.isVisible().catch(() => false)) {
            await highlight(viewBtn, { durationMs: 550 });
            await click(viewBtn);
            await wait(700);
          }
        }
        await pace(0.88);
        await page.keyboard.press("Escape").catch(() => {});
      },
    },
    {
      id: "04-carteira-kpis-coordenadas",
      title: "Carteira Financeira: saldos, mínimo de saque e coordenadas bancárias",
      narration:
        "Passamos agora à Carteira. Os cartões mostram o Saldo Disponível — libertado para saque a partir de cinco mil kwanzas —, o Saldo Pendente durante a janela de garantia e o Total Recebido. Ao lado confirma as suas coordenadas bancárias sem taxas administrativas e o atalho directo para Alterar IBAN.",
      async prepare({ goto }) {
        await goto("/wallet", 450);
      },
      async action({ page, highlight, pace }) {
        const cards = page
          .locator('main [data-slot="card"], main .rounded-xl.border, main .rounded-2xl.border')
          .locator("visible=true");
        const cnt = await cards.count();
        const fracs = [0.18, 0.44, 0.70];
        for (let i = 0; i < Math.min(3, cnt); i++) {
          await pace(fracs[i]!);
          await highlight(cards.nth(i), { durationMs: 850 });
        }
      },
    },
    {
      id: "04-carteira-grafico-historico",
      title: "Gráfico semestral de Ganhos e Saques e histórico",
      narration:
        "Mais abaixo, o gráfico Evolução de Comissões compara Ganhos e Saques dos últimos seis meses, seguido do Histórico de Saques com o estado de cada transferência e acesso ao respectivo comprovativo.",
      async action({ page, highlight, scrollBy, pace }) {
        await pace(0.18);
        await scrollBy(360);
        const hist = page.locator("table").first();
        await pace(0.54);
        if (await hist.isVisible().catch(() => false)) await highlight(hist, { durationMs: 1100 });
        await pace(0.84);
        await scrollBy(-360);
      },
    },
    {
      id: "04-solicitar-saque-real",
      title: "Solicitar Saque real na Carteira",
      narration:
        "Vamos executar um pedido real de levantamento: clicamos em Solicitar Saque, introduzimos o valor em Kwanzas — neste exemplo quinze mil kwanzas —, conferimos a conta bancária de destino e clicamos em Enviar Solicitação. O pedido entra imediatamente no Histórico de Saques. No próximo episódio exploramos Planos, Simulador e Ranking.",
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.10);
        const reqBtn = page.getByRole("button", { name: /Solicitar Saque/i }).first();
        await reqBtn.waitFor({ state: "visible", timeout: 8_000 });
        await highlight(reqBtn, { durationMs: 450 });
        await click(reqBtn);
        const dlg = page.getByRole("dialog").last();
        await dlg.waitFor({ state: "visible", timeout: 8_000 });
        await pace(0.32);
        const amountInp = dlg.locator("#amount, input[type='number']").first();
        await highlight(amountInp, { durationMs: 400 });
        await amountInp.fill("15000");
        const bankInp = dlg.locator("#bank");
        if (await bankInp.isVisible().catch(() => false)) {
          await bankInp.fill("BAI");
          await dlg.locator("#account").fill("AO06.0040.0000.5660.0824.1017.4");
        }
        await pace(0.62);
        const submitBtn = dlg.getByRole("button", { name: /Enviar Solicita[çc][ãa]o/i }).last();
        await highlight(submitBtn, { durationMs: 450 });
        await click(submitBtn);
        await dlg.waitFor({ state: "hidden", timeout: 6_000 }).catch(() => {});
        await wait(500);
      },
    },
  ],
};

export default episode;
