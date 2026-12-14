import { PARTNER_ACCOUNTS } from "../engine/recorder";
import type { TutorialEpisode } from "../engine/types";

export const episode: TutorialEpisode = {
  number: "05",
  slug: "05-planos-simulador-ranking-sobre",
  title: "Planos, Simulador de Comissões, Ranking e Programa de Parceiros",
  subtitle: "Comparação dos planos Mindgest, simulação ao vivo de ganhos recorrentes, pódio de parceiros e regras oficiais.",
  roles: ["Parceiro Afiliado", "Estratégia"],

  async setup({ loginAs }) {
    await loginAs(PARTNER_ACCOUNTS.demo, false);
  },

  scenes: [
    {
      id: "05-planos-comerciais",
      title: "Tabela de Planos Mindgest e percentagens de comissão",
      narration:
        "Neste quinto episódio analisamos o potencial de ganhos no Mindgest Partners Program. Na secção Planos consulta todos os pacotes comerciais — Base, Smart e Pro — com o valor base, a comissão do primeiro pagamento, a taxa recorrente mensal e o selo Certificado nos planos exclusivos.",
      async prepare({ goto }) {
        await goto("/services", 450);
      },
      async action({ page, highlight, pace }) {
        const table = page.locator("table, main .grid").first();
        await pace(0.24);
        if (await table.isVisible().catch(() => false)) await highlight(table, { durationMs: 1200 });
        await pace(0.76);
      },
    },
    {
      id: "05-simulador-calculo-vivo",
      title: "Simulador de Comissões: projecção em tempo real",
      narration:
        "Abrimos o Simulador de Comissões para projectar ganhos reais. Ao ajustar o Número de Clientes Activos para sessenta, escolher o Plano Pro e definir uma taxa de Churn reduzida, o simulador recalcula na hora o Nível Alcançado, a Taxa Efectiva, a Comissão Mensal e a Projecção Anual.",
      async prepare({ goto }) {
        await goto("/simulador", 450);
      },
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.18);
        const clientsInp = page.locator("#sim-clients").first();
        if (await clientsInp.isVisible().catch(() => false)) {
          await highlight(clientsInp, { durationMs: 450 });
          await clientsInp.fill("60");
        }
        await pace(0.42);
        const planSel = page.locator("#sim-arpu").first();
        if (await planSel.isVisible().catch(() => false)) {
          await highlight(planSel, { durationMs: 450 });
          await click(planSel);
          const proOpt = page.getByRole("option", { name: /Pro/i }).first();
          if (await proOpt.isVisible({ timeout: 2_000 }).catch(() => false)) {
            await click(proOpt);
          } else {
            await page.keyboard.press("Escape").catch(() => {});
          }
        }
        await pace(0.68);
        const churnInp = page.locator("#sim-churn").first();
        if (await churnInp.isVisible().catch(() => false)) {
          await highlight(churnInp, { durationMs: 450 });
          await churnInp.fill("5");
          await wait(450);
        }
        await pace(0.86);
        const antInp = page.locator("#sim-antiquity").first();
        if (await antInp.isVisible().catch(() => false)) {
          await antInp.fill("12");
        }
      },
    },
    {
      id: "05-ranking-podio-escaloes",
      title: "Ranking de Parceiros: Pódio Top 3 e Escalões de Carreira",
      narration:
        "Em Ranking visualiza o Pódio Top três nacional, os quatro Escalões de Carreira — Silver, Gold, Platinum e Elite Partner — com os respectivos bónus recorrentes, a classificação geral de parceiros e os requisitos da Certificação Mindgest PRO.",
      async prepare({ goto }) {
        await goto("/ranking", 450);
      },
      async action({ page, highlight, scrollBy, pace }) {
        const podium = page.locator("main .grid").first();
        await pace(0.22);
        if (await podium.isVisible().catch(() => false)) await highlight(podium, { durationMs: 950 });
        await pace(0.55);
        await scrollBy(380);
        const table = page.locator("table").first();
        if (await table.isVisible().catch(() => false)) await highlight(table, { durationMs: 950 });
        await pace(0.86);
        await scrollBy(-380);
      },
    },
    {
      id: "05-sobre-programa-faq",
      title: "Página Sobre: regras oficiais do programa e FAQ",
      narration:
        "Por fim, a página Sobre resume o seu nível actual, explica o ciclo completo de comissões e carteira e responde às perguntas frequentes dos parceiros. No último episódio exploramos os Materiais de Apoio e as Configurações da conta.",
      async prepare({ goto }) {
        await goto("/sobre", 450);
      },
      async action({ page, highlight, scrollBy, pace }) {
        const h = page.locator("main [data-slot='card'], main .rounded-2xl").first();
        await pace(0.24);
        if (await h.isVisible().catch(() => false)) await highlight(h, { durationMs: 950 });
        await pace(0.58);
        await scrollBy(420);
        await pace(0.86);
        await scrollBy(-420);
      },
    },
  ],
};

export default episode;
