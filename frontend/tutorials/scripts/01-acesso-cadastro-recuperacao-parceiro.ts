import { PARTNER_ACCOUNTS } from "../engine/recorder";
import { DEMO_CODE, mustFillField } from "../engine/form-helpers";
import type { TutorialEpisode } from "../engine/types";

export const episode: TutorialEpisode = {
  number: "01",
  slug: "01-acesso-cadastro-recuperacao-parceiro",
  title: "Acesso, Cadastro de Parceiro e Recuperação de Palavra-Passe",
  subtitle: "Registo completo de novo parceiro com banco e IBAN angolano, recuperação de palavra-passe e entrada segura no portal.",
  roles: ["Parceiro Afiliado", "Onboarding"],
  privacyShield: true,

  scenes: [
    {
      id: "01-cadastro-parceiro-campos",
      title: "Registo de novo parceiro com validação de IBAN e banco",
      narration:
        "Bem-vindo à formação oficial do Portal do Parceiro Mindware Affiliate. Para aderir ao programa, abrimos Criar conta e preenchemos o Nome Completo, o Correio Electrónico e a Palavra-Passe de acesso. Ao seleccionar o Banco, o sistema pré-preenche automaticamente o prefixo do IBAN angolano para evitar erros de pagamento.",
      async prepare({ goto }) {
        await goto("/auth/register", 450);
      },
      async action({ page, click, highlight, pace }) {
        const form = page.locator("form").first();
        await pace(0.16);
        await mustFillField(page, form, /Nome Completo/i, `Helena Lopes ${DEMO_CODE}`, { fastFill: true });
        await pace(0.32);
        await mustFillField(page, form, /Correio Electr/i, `parceiro.registo.${DEMO_CODE}@example.com`, { fastFill: true });
        await mustFillField(page, form, /Palavra/i, "Parceiro2026!", { fastFill: true });
        await pace(0.50);
        await mustFillField(page, form, /Telefone/i, "923008800", { fastFill: true });
        await pace(0.64);
        const bankSel = form.locator('select, [role="combobox"]').first();
        if (await bankSel.isVisible().catch(() => false)) {
          await highlight(bankSel, { durationMs: 450 });
          await click(bankSel);
          const opt = page.getByRole("option", { name: /BAI/i }).first();
          if (await opt.isVisible({ timeout: 2_000 }).catch(() => false)) {
            await click(opt);
          } else {
            await bankSel.selectOption({ index: 1 }).catch(() => {});
          }
        }
        await pace(0.82);
        await mustFillField(page, form, /IBAN/i, "AO06.0040.0000.5660.0824.1017.4", { fastFill: true });
      },
    },
    {
      id: "01-cadastro-submissao",
      title: "Submissão do pedido de parceria para aprovação",
      narration:
        "Com todos os dados conferidos, clicamos em Cadastrar. A conta é criada imediatamente no estado pendente de aprovação, garantindo que apenas parceiros verificados activam o código de indicação oficial.",
      async action({ page, click, highlight, pace, wait }) {
        await pace(0.24);
        const submitBtn = page.getByRole("button", { name: /^Cadastrar$/i }).first();
        await highlight(submitBtn, { durationMs: 650 });
        await click(submitBtn);
        await pace(0.70);
        await wait(900);
      },
    },
    {
      id: "01-recuperacao-palavra-passe",
      title: "Recuperação de palavra-passe e protecção do link de redefinição",
      narration:
        "Caso esqueça a palavra-passe, em Recuperar Senha basta indicar o Email registado e clicar em Enviar Link de Recuperação. A página de redefinição valida igualmente a integridade do token antes de aceitar uma nova senha.",
      async prepare({ goto }) {
        await goto("/auth/forgot-password", 450);
      },
      async action({ page, click, highlight, goto, pace, wait }) {
        await pace(0.18);
        const emailInp = page.locator("#email").first();
        await highlight(emailInp, { durationMs: 500 });
        await emailInp.fill(PARTNER_ACCOUNTS.demo);
        await pace(0.45);
        const sendBtn = page.getByRole("button", { name: /Enviar Link de Recuperação/i }).first();
        await highlight(sendBtn, { durationMs: 550 });
        await click(sendBtn);
        await wait(800);
        await pace(0.76);
        await goto("/auth/reset-password", 450);
      },
    },
    {
      id: "01-login-portal-parceiro",
      title: "Início de sessão real no Portal do Parceiro",
      narration:
        "Por fim, no ecrã de Login introduzimos o Email e a Senha da nossa conta aprovada e clicamos em Entrar. O Mindware Affiliate autentica a sessão e abre directamente o Painel Principal do Parceiro. No próximo episódio exploramos o código de indicação, níveis e gráficos.",
      async prepare({ goto }) {
        await goto("/auth/login", 450);
      },
      async action({ page, pace, loginAs }) {
        await pace(0.14);
        await loginAs(PARTNER_ACCOUNTS.demo, true);
        await pace(0.84);
        const h = page.locator("h1, h2").first();
        if (await h.isVisible().catch(() => false)) {
          await page.waitForTimeout(300);
        }
      },
    },
  ],
};

export default episode;
