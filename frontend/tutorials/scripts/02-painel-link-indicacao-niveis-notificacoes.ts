import { PARTNER_ACCOUNTS } from "../engine/recorder";
import type { TutorialEpisode } from "../engine/types";

export const episode: TutorialEpisode = {
  number: "02",
  slug: "02-painel-link-indicacao-niveis-notificacoes",
  title: "Painel Principal, Link de Indicação, Níveis e Notificações",
  subtitle: "Código de afiliado, partilha oficial, progressão no Mindgest Partners Program, gráficos de comissões, alertas e guias.",
  roles: ["Parceiro Afiliado", "Gold Partner"],
  privacyShield: true,

  async setup({ loginAs }) {
    await loginAs(PARTNER_ACCOUNTS.demo, false);
  },

  scenes: [
    {
      id: "02-link-codigo-partilha",
      title: "Código de Afiliado, Link Oficial e partilha WhatsApp",
      narration:
        "Neste segundo episódio exploramos o Painel Principal do Parceiro. No topo encontra o seu Código de Afiliado e o Link Oficial de Indicação com o parâmetro de rastreio automático, prontos para copiar com um clique ou partilhar directamente no WhatsApp.",
      async prepare({ goto }) {
        await goto("/dashboard", 500);
      },
      async action({ page, click, highlight, pace, wait }) {
        const copyCode = page.getByRole("button", { name: /^Copiar$/i }).first();
        await pace(0.24);
        if (await copyCode.isVisible().catch(() => false)) {
          await highlight(copyCode, { durationMs: 650 });
          await click(copyCode);
          await wait(450);
        }
        await pace(0.58);
        const copyLink = page.getByRole("button", { name: /Copiar Link/i }).first();
        if (await copyLink.isVisible().catch(() => false)) {
          await highlight(copyLink, { durationMs: 650 });
          await click(copyLink);
          await wait(450);
        }
        await pace(0.84);
        const waBtn = page.getByRole("link", { name: /WhatsApp/i }).or(page.getByRole("button", { name: /WhatsApp/i })).first();
        if (await waBtn.isVisible().catch(() => false)) await highlight(waBtn, { durationMs: 850 });
      },
    },
    {
      id: "02-niveis-parceiro-kpis",
      title: "Escalões do Mindgest Partners Program e indicadores KPI",
      narration:
        "Logo abaixo acompanha a sua progressão no Mindgest Partners Program — desde Silver até Elite Partner — com o bónus recorrente activo e a barra de evolução. Os cinco cartões seguintes resumem em tempo real o Saldo Disponível, Saldo Pendente, Total Ganho, Clientes Activos e a Sua Posição no ranking.",
      async action({ page, highlight, pace }) {
        const tierCard = page.locator('[data-tour="partner-tier"], [data-slot="card"]').first();
        await pace(0.20);
        if (await tierCard.isVisible().catch(() => false)) await highlight(tierCard, { durationMs: 1000 });
        await pace(0.56);
        const kpis = page.locator('[data-tour="dashboard-kpis"], .grid').first();
        if (await kpis.isVisible().catch(() => false)) await highlight(kpis, { durationMs: 1100 });
      },
    },
    {
      id: "02-grafico-mensal-anual-saques",
      title: "Evolução das Comissões e Levantamentos Recentes",
      narration:
        "No gráfico Evolução das Comissões pode alternar instantaneamente entre a visão Mensal e Anual para acompanhar a curva de ganhos. Mais abaixo, a tabela de Levantamentos Recentes e o atalho para o pacote de materiais em ZIP mantêm o controlo diário acessível.",
      async action({ page, click, highlight, scrollBy, pace, wait }) {
        await pace(0.18);
        await scrollBy(380);
        const anualBtn = page.getByRole("button", { name: /^Anual$/i }).first();
        await pace(0.42);
        if (await anualBtn.isVisible().catch(() => false)) {
          await highlight(anualBtn, { durationMs: 600 });
          await click(anualBtn);
          await wait(550);
        }
        await pace(0.68);
        const mensalBtn = page.getByRole("button", { name: /^Mensal$/i }).first();
        if (await mensalBtn.isVisible().catch(() => false)) await click(mensalBtn);
        await pace(0.86);
        await scrollBy(-380);
      },
    },
    {
      id: "02-notificacoes-guia-interativo",
      title: "Centro de notificações em tempo real e guia interactivo",
      narration:
        "No cabeçalho superior, o sino de notificações recebe alertas em directo sempre que uma comissão é aprovada ou um saque é liquidado; pode abrir o detalhe de cada aviso ou marcar todos como lidos. Ao lado, o botão Ver guia abre a visita guiada interactiva a qualquer momento. No próximo episódio gerimos Leads e Clientes Activos.",
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.18);
        const bell = page.locator("header button").filter({ has: page.locator("svg") }).first();
        if (await bell.isVisible().catch(() => false)) {
          await highlight(bell, { durationMs: 550 });
          await click(bell);
          await wait(650);
          await pace(0.48);
          const markAll = page.getByRole("button", { name: /Marcar todas como lidas/i }).first();
          if (await markAll.isVisible().catch(() => false)) {
            await highlight(markAll, { durationMs: 500 });
            await click(markAll);
            await wait(450);
          }
          await page.keyboard.press("Escape").catch(() => {});
          await wait(350);
        }
        await pace(0.74);
        const guideBtn = page.getByRole("button", { name: /Ver guia/i }).first();
        if (await guideBtn.isVisible().catch(() => false)) {
          await highlight(guideBtn, { durationMs: 550 });
          await click(guideBtn);
          await wait(800);
          await page.keyboard.press("Escape").catch(() => {});
        }
      },
    },
  ],
};

export default episode;
