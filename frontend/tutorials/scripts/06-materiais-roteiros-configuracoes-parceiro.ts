import { PARTNER_ACCOUNTS } from "../engine/recorder";
import type { TutorialEpisode } from "../engine/types";

export const episode: TutorialEpisode = {
  number: "06",
  slug: "06-materiais-roteiros-configuracoes-parceiro",
  title: "Materiais de Apoio, Roteiros Comerciais e Configurações",
  subtitle: "Galeria promocional, cópia de roteiros WhatsApp com link automático, edição real de perfil/IBAN, senha, tema e guias.",
  roles: ["Parceiro Afiliado", "Configurações"],
  privacyShield: true,

  async setup({ loginAs }) {
    await loginAs(PARTNER_ACCOUNTS.demo, false);
  },

  scenes: [
    {
      id: "06-materiais-galeria-lightbox",
      title: "Materiais de Apoio: filtros, pré-visualização e pacote ZIP",
      narration:
        "Neste último episódio exploramos os Materiais de Apoio prontos a divulgar. Pode filtrar as artes promocionais por categoria, ampliar qualquer imagem em alta resolução para descarregar ou baixar o Pacote Completo em ZIP com todas as peças da campanha.",
      async prepare({ goto }) {
        await goto("/materiais", 450);
      },
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.22);
        const zipBtn = page.getByRole("link", { name: /ZIP/i }).or(page.getByRole("button", { name: /ZIP/i })).first();
        if (await zipBtn.isVisible().catch(() => false)) await highlight(zipBtn, { durationMs: 850 });
        await pace(0.55);
        const zoomBtn = page.getByRole("button", { name: /Ampliar/i }).first();
        if (await zoomBtn.isVisible().catch(() => false)) {
          await highlight(zoomBtn, { durationMs: 550 });
          await click(zoomBtn);
          await wait(950);
          await pace(0.86);
          await page.keyboard.press("Escape").catch(() => {});
        }
      },
    },
    {
      id: "06-materiais-roteiros-whatsapp",
      title: "Roteiros Comerciais prontos com link de afiliado injectado",
      narration:
        "Mais abaixo na página encontra Roteiros Comerciais optimizados para abordagem no WhatsApp e redes sociais — já com o seu link oficial de afiliado inserido automaticamente, bastando clicar para copiar e enviar aos clientes.",
      async action({ page, click, highlight, scrollBy, pace, wait }) {
        await pace(0.18);
        await scrollBy(540);
        const copyScript = page.getByRole("button", { name: /Copiar/i }).last();
        await pace(0.56);
        if (await copyScript.isVisible().catch(() => false)) {
          await highlight(copyScript, { durationMs: 650 });
          await click(copyScript);
          await wait(450);
        }
        await pace(0.86);
        await scrollBy(-540);
      },
    },
    {
      id: "06-definicoes-perfil-iban-senha",
      title: "Configurações: editar perfil, Banco/IBAN e alterar senha",
      narration:
        "Em Configurações, no separador Perfil, actualizamos o Telefone de contacto, conferimos o Banco e o IBAN para recebimento de comissões e clicamos em Salvar Alterações. Logo abaixo, em Segurança, definimos uma Nova Senha e confirmamos em Alterar Senha.",
      async prepare({ goto }) {
        await goto("/definitions", 450);
      },
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.14);
        const ibanInp = page.locator("#settings-iban").first();
        if (await ibanInp.isVisible().catch(() => false)) {
          await highlight(ibanInp, { durationMs: 450 });
          await ibanInp.fill("AO06.0040.0000.5660.0824.1017.4");
        }
        await pace(0.36);
        const saveBtn = page.getByRole("button", { name: /Salvar Altera[çc][õo]es/i }).first();
        await highlight(saveBtn, { durationMs: 500 });
        await click(saveBtn);
        await wait(550);
        await pace(0.58);
        const p1 = page.locator("#settings-new-password").first();
        const p2 = page.locator("#settings-confirm-password").first();
        await highlight(p1, { durationMs: 350 });
        await p1.fill("ParceiroDemo2026!");
        await p2.fill("ParceiroDemo2026!");
        await pace(0.78);
        const chBtn = page.getByRole("button", { name: /Alterar Senha/i }).first();
        await highlight(chBtn, { durationMs: 500 });
        await click(chBtn);
        await wait(600);
      },
    },
    {
      id: "06-definicoes-aparencia-guias",
      title: "Separadores Aparência e Guias & Ajuda",
      narration:
        "Para concluir a série, percorremos o separador Aparência — para alternar entre tema Claro, Escuro ou do Sistema — e o separador Guias e Ajuda, onde controla a inicialização automática dos tours interactivos e o botão Ver guia nos cabeçalhos. Obrigado por fazer parte do Mindgest Partners Program.",
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.16);
        const appTab = page.getByRole("button", { name: /Apar[êe]ncia/i }).first();
        await highlight(appTab, { durationMs: 500 });
        await click(appTab);
        await wait(700);
        await pace(0.48);
        const toursTab = page.getByRole("button", { name: /Guias/i }).first();
        await highlight(toursTab, { durationMs: 500 });
        await click(toursTab);
        await wait(700);
        await pace(0.76);
        const sw = page.locator("#toggle-tourbutton").first();
        if (await sw.isVisible().catch(() => false)) await highlight(sw, { durationMs: 850 });
      },
    },
  ],
};

export default episode;
