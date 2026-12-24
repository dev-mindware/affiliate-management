export interface EmailLayoutOptions {
  /** Título do cabeçalho. A última palavra aparece em roxo. */
  title: string;
  preheader?: string;
  /** Texto pequeno por cima do título, por exemplo "Alerta de administração". */
  eyebrow?: string;
  contentHtml: string;
  ctaText?: string;
  ctaUrl?: string;
  /** Conteúdo a mostrar depois do botão. */
  afterCtaHtml?: string;
  /** Linha cinzenta do rodapé que explica porque a pessoa recebeu o email. */
  footerNote?: string;
}

type RenderedEmail = { subject: string; html: string };

/** HTML já montado e seguro, que não deve ser escapado outra vez. */
type SafeHtml = { html: string };

const FONT = "'Outfit', Arial, Helvetica, sans-serif";

/** Mesma paleta dos emails do Mindgest. */
const COLOR = {
  purple: "#9956f6",
  link: "#7c3aed",
  highlight: "#f3eeff",
  dark: "#0f0f0f",
  text: "#3a3632",
  muted: "#665f57",
  faint: "#8a837b",
  page: "#f3efe8",
  surface: "#faf8f5",
  card: "#ffffff",
  border: "#e2ded5",
};

const WHATSAPP_URL = "https://wa.me/244943100922";
const VIDEO_URL = "https://youtu.be/7vC-tyr3uS0";
const SUPPORT_EMAIL = "geral@mindware.ao";

export class MindgestEmailLayout {
  /**
   * Formats a monetary value to Kz currency string.
   */
  static formatKz(valor: any): string {
    const num = Number(valor || 0);
    try {
      return `${new Intl.NumberFormat("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num)} Kz`;
    } catch {
      return `${num} Kz`;
    }
  }

  // =========================================================================
  // Peças comuns. Os estilos vão em cada elemento porque vários clientes de
  // email ignoram as folhas de estilo.
  // =========================================================================
  private static get portalUrl(): string {
    return process.env.APP_AFFILIATE_URL || "https://parceiros.mindware.ao";
  }

  private static escape(value: unknown): string {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  private static greeting(nome?: string): string {
    return this.paragraph(`Olá, ${this.strong(nome || "Parceiro")},`);
  }

  private static paragraph(html: string): string {
    return `<p style="margin: 0 0 18px 0; font-family: ${FONT}; font-size: 15px; line-height: 1.65; color: ${COLOR.text};">${html}</p>`;
  }

  private static strong(value: unknown): string {
    return `<strong style="color: ${COLOR.dark}; font-weight: 700;">${this.escape(value)}</strong>`;
  }

  /** Estado ou valor em destaque dentro de uma frase. */
  private static tag(value: unknown): string {
    return `<span style="background-color: ${COLOR.highlight}; color: ${COLOR.link}; font-weight: 700; padding: 2px 8px; white-space: nowrap;">${this.escape(value)}</span>`;
  }

  private static link(url: string, label: string): string {
    return `<a href="${this.escape(url)}" target="_blank" style="color: ${COLOR.link}; font-weight: 600; text-decoration: underline;">${this.escape(label)}</a>`;
  }

  private static get whatsapp(): string {
    return this.link(WHATSAPP_URL, "943 100 922");
  }

  /** Cartão branco com a linha roxa no topo. */
  private static card(title: string, innerHtml: string): string {
    return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 22px 0; background-color: ${COLOR.card}; border: 1px solid ${COLOR.border}; border-top: 3px solid ${COLOR.purple};">
        <tr>
          <td class="card" style="padding: 22px 20px 18px 20px; font-family: ${FONT};">
            <div style="margin: 0 0 10px 0; font-size: 11px; line-height: 1.5; font-weight: 700; letter-spacing: 2.5px; text-transform: uppercase; color: ${COLOR.purple};">${this.escape(title)}</div>
            ${innerHtml}
          </td>
        </tr>
      </table>`;
  }

  /** Cartão com linhas "campo: valor". */
  private static details(title: string, rows: [string, unknown][]): string {
    const cell = `padding: 11px 0; border-bottom: 1px solid ${COLOR.border}; font-family: ${FONT}; font-size: 14px; line-height: 1.55; vertical-align: top;`;
    const rowsHtml = rows
      .map(([label, value]) => {
        const html =
          value && typeof value === "object" && "html" in value
            ? (value as SafeHtml).html
            : this.escape(value === undefined || value === null || value === "" ? "-" : value);
        return `
              <tr>
                <td width="42%" style="${cell} color: ${COLOR.text}; padding-right: 12px;">${this.escape(label)}</td>
                <td align="right" style="${cell} color: ${COLOR.dark}; font-weight: 700; text-align: right; word-break: break-word;">${html}</td>
              </tr>`;
      })
      .join("");
    return this.card(
      title,
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">${rowsHtml}
            </table>`,
    );
  }

  /** Cartão com uma lista. Os itens são HTML já montado. */
  private static list(title: string, items: string[], ordered = false): string {
    const cell = `padding: 9px 0; font-family: ${FONT}; font-size: 14px; line-height: 1.6; vertical-align: top;`;
    const itemsHtml = items
      .map(
        (item, index) => `
              <tr>
                <td width="24" style="${cell} color: ${COLOR.purple}; font-weight: 700;">${ordered ? `${index + 1}.` : "&bull;"}</td>
                <td style="${cell} color: ${COLOR.text};">${item}</td>
              </tr>`,
      )
      .join("");
    return this.card(
      title,
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">${itemsHtml}
            </table>`,
    );
  }

  /** Caixa bege com a barra roxa à esquerda. */
  private static note(label: string, html: string): string {
    return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 22px 0;">
        <tr>
          <td style="padding: 14px 16px; background-color: ${COLOR.page}; border-left: 3px solid ${COLOR.purple}; font-family: ${FONT}; font-size: 14px; line-height: 1.6; color: ${COLOR.text};">${this.strong(label)} ${html}</td>
        </tr>
      </table>`;
  }

  private static button(text: string, url: string): string {
    return `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 6px 0 22px 0;">
        <tr>
          <td bgcolor="${COLOR.purple}" style="background-color: ${COLOR.purple}; border-radius: 2px;">
            <a href="${this.escape(url)}" target="_blank" style="display: inline-block; padding: 15px 28px; font-family: ${FONT}; font-size: 15px; line-height: 20px; font-weight: 700; color: #ffffff; text-decoration: none;">${this.escape(text)}</a>
          </td>
        </tr>
      </table>`;
  }

  private static titleHtml(title: string): string {
    const words = title.trim().split(/\s+/);
    const last = words.pop() as string;
    const accent = `<span style="color: ${COLOR.purple};">${this.escape(last)}</span>`;
    return words.length ? `${this.escape(words.join(" "))} ${accent}` : accent;
  }

  /**
   * Wraps the email content in the official Mindgest / Mindware layout.
   */
  static render(options: EmailLayoutOptions): string {
    const portalUrl = this.portalUrl;
    const eyebrow = options.eyebrow || "Programa de parceiros";
    const footerNote = options.footerNote || "Mensagem automática do Portal de Parceiros Mindgest.";
    const footerLink = (url: string, label: string) =>
      `<a href="${this.escape(url)}" target="_blank" style="color: ${COLOR.link}; text-decoration: none;">${this.escape(label)}</a>`;
    const dot = `<span style="color: ${COLOR.faint};">&nbsp;&middot;&nbsp;</span>`;

    return `
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${this.escape(options.title)}</title>
  <!--[if !mso]><!-->
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
  <!--<![endif]-->
  <!--[if mso]><style>* { font-family: Arial, sans-serif !important; }</style><![endif]-->
  <style>
    body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; }
    @media only screen and (max-width: 520px) {
      .outer { padding: 0 !important; }
      .section { padding-left: 20px !important; padding-right: 20px !important; }
      .card { padding-left: 16px !important; padding-right: 16px !important; }
      .title { font-size: 24px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${COLOR.page};">
  ${options.preheader ? `<div style="display: none; font-size: 1px; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden;">${this.escape(options.preheader)}</div>` : ""}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.page}" style="background-color: ${COLOR.page};">
    <tr>
      <td class="outer" align="center" style="padding: 28px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.surface}" style="max-width: 600px; background-color: ${COLOR.surface}; border: 1px solid ${COLOR.border};">
          <tr>
            <td class="section" bgcolor="${COLOR.dark}" style="padding: 24px 36px 30px 30px; background-color: ${COLOR.dark}; border-left: 6px solid ${COLOR.purple};">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="padding-right: 10px;"><img src="${this.escape(portalUrl)}/email/mindware-white.png" width="28" height="28" alt="" style="display: block; border: 0;"></td>
                  <td style="font-family: ${FONT}; font-size: 18px; line-height: 28px; font-weight: 700; color: #ffffff;">Mindware</td>
                </tr>
              </table>
              <div style="margin: 26px 0 8px 0; font-family: ${FONT}; font-size: 11px; line-height: 1.5; font-weight: 700; letter-spacing: 2.5px; text-transform: uppercase; color: ${COLOR.purple};"><span style="letter-spacing: 0;">&mdash;&mdash;</span>&nbsp;&nbsp;${this.escape(eyebrow)}</div>
              <h1 class="title" style="margin: 0; font-family: ${FONT}; font-size: 28px; line-height: 1.25; font-weight: 700; color: #ffffff;">${this.titleHtml(options.title)}</h1>
            </td>
          </tr>
          <tr>
            <td class="section" style="padding: 40px 36px 14px 36px; font-family: ${FONT};">
              ${options.contentHtml}
              ${options.ctaText && options.ctaUrl ? this.button(options.ctaText, options.ctaUrl) : ""}
              ${options.afterCtaHtml || ""}
            </td>
          </tr>
          <tr>
            <td class="section" style="padding: 22px 36px 28px 36px; border-top: 1px solid ${COLOR.border}; font-family: ${FONT}; font-size: 12px; line-height: 1.7; color: ${COLOR.muted};">
              <div style="margin: 0 0 8px 0;">${this.strong("Mindgest Partners")} &middot; Programa de Parceiros da Mindware</div>
              <div>${footerLink("https://www.mindware.ao", "mindware.ao")}${dot}${footerLink(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}${dot}${footerLink(WHATSAPP_URL, "+244 943 100 922")}</div>
              <div style="margin: 0 0 10px 0;">${footerLink(portalUrl, "Portal de Parceiros")}${dot}${footerLink("https://www.mindware.ao/terms-of-service", "Termos")}${dot}${footerLink("https://www.mindware.ao/privacy-policy", "Privacidade")}</div>
              <div style="color: ${COLOR.faint};">${this.escape(footerNote)}<br>&copy; ${new Date().getFullYear()} Mindware &middot; Luanda, Angola</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();
  }

  // =========================================================================
  // MODELO 1: Boas-vindas pós-cadastro
  // =========================================================================
  static renderOnboardingWelcome(affiliate: { nomeCompleto?: string; email?: string }): RenderedEmail {
    const contentHtml = [
      this.paragraph(`Saudações cordiais, ${this.strong(affiliate.nomeCompleto || "Parceiro")}.`),
      this.paragraph(
        `Verificámos o seu registo no ${this.strong("Portal de Parceiros da Mindware")} e agradecemos o interesse em fazer parte do nosso programa. O seu registo está ${this.tag("EM ANÁLISE")}.`,
      ),
      this.list(
        "Próximos passos",
        [
          `${this.strong("Assista")} ao ${this.link(VIDEO_URL, "vídeo explicativo")} sobre o funcionamento do programa.`,
          `${this.strong("Subscreva")} o nosso canal do YouTube.`,
          `${this.strong("Envie")} para ${this.link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)} uma breve apresentação sobre a sua experiência ou capacidade de divulgação e vendas.`,
          `${this.strong("Após a aprovação")}, entre em contacto com a nossa equipa para receber os materiais de divulgação do Mindgest.`,
        ],
        true,
      ),
      this.note("Precisa de ajuda?", `Fale connosco pelo WhatsApp: ${this.whatsapp}.`),
    ].join("");

    return {
      subject: "Bem-vindo ao Portal de Parceiros Mindware — Próximos Passos",
      html: this.render({
        title: "Recebemos o seu registo.",
        eyebrow: "Boas-vindas",
        preheader: "Conheça os próximos passos para a aprovação no Programa de Parceiros da Mindware.",
        contentHtml,
        ctaText: "Assistir ao vídeo explicativo",
        ctaUrl: VIDEO_URL,
        afterCtaHtml: this.paragraph(
          `Pode acompanhar o estado do registo no ${this.link(this.portalUrl, "Portal de Parceiros")}.<br><br>Com os melhores cumprimentos,<br>${this.strong("Equipa Mindware")}`,
        ),
      }),
    };
  }

  // =========================================================================
  // MODELO 2: Aprovação do cadastro de parceiro
  // =========================================================================
  static renderAffiliateApproved(affiliate: { nomeCompleto: string; codigoAfiliado: string; email: string }): RenderedEmail {
    const contentHtml = [
      this.greeting(affiliate.nomeCompleto),
      this.paragraph(
        `A sua candidatura ao Programa de Parceiros Mindware foi ${this.tag("APROVADA")}. Já pode partilhar o seu link exclusivo, recomendar novos clientes e acumular comissões recorrentes.`,
      ),
      this.details("Detalhes da conta", [
        ["Código de parceiro", affiliate.codigoAfiliado],
        ["Email de acesso", affiliate.email],
        ["Levantamento mínimo", "5.000 Kz"],
      ]),
      this.list(
        "Como começar",
        [
          `${this.strong("Aceda ao portal")} com o seu email e a sua palavra-passe.`,
          `${this.strong("Copie o seu link de parceiro")} no painel principal e partilhe com empresas, lojas, restaurantes e prestadores de serviços.`,
          `${this.strong("Indique novos clientes")}: sempre que um cliente subscrever um plano do Mindgest com a sua referência, a comissão é creditada automaticamente.`,
          `${this.strong("Acompanhe as comissões")} na carteira e peça o levantamento quando quiser.`,
        ],
        true,
      ),
      this.note("Materiais de divulgação:", `peça flyers, posts e apresentações pelo WhatsApp ${this.whatsapp}.`),
    ].join("");

    return {
      subject: "A sua conta no Portal de Parceiros Mindware foi Aprovada! 🎉",
      html: this.render({
        title: "A sua conta foi aprovada.",
        eyebrow: "Conta activa",
        preheader: `Parabéns ${affiliate.nomeCompleto}! O seu registo foi aprovado. Comece já a partilhar o seu código.`,
        contentHtml,
        ctaText: "Aceder ao meu painel",
        ctaUrl: `${this.portalUrl}/auth/login`,
      }),
    };
  }

  // =========================================================================
  // MODELO 3: Recuperação de Palavra-passe
  // =========================================================================
  static renderPasswordReset(data: { nomeCompleto?: string; resetUrl: string }): RenderedEmail {
    const contentHtml = [
      this.greeting(data.nomeCompleto || "Utilizador"),
      this.paragraph(
        `Recebemos um pedido para redefinir a palavra-passe da sua conta no ${this.strong("Portal de Parceiros Mindware")}. Para definir uma nova, use o botão abaixo.`,
      ),
      this.note(
        "Importante:",
        `este link é válido por ${this.strong("1 hora")}. Se não fez este pedido, ignore este email ou fale connosco caso suspeite de alguma actividade indevida.`,
      ),
    ].join("");

    return {
      subject: "Recuperação de Palavra-passe — Portal de Parceiros Mindware",
      html: this.render({
        title: "Redefinir a sua palavra-passe.",
        eyebrow: "Segurança",
        preheader: "Redefina a sua palavra-passe de acesso ao Portal de Parceiros Mindware.",
        contentHtml,
        ctaText: "Redefinir palavra-passe",
        ctaUrl: data.resetUrl,
        afterCtaHtml: `<p style="margin: 0 0 22px 0; font-family: ${FONT}; font-size: 12px; line-height: 1.6; color: ${COLOR.muted}; word-break: break-all;">Se o botão não funcionar, copie este link para o navegador:<br><a href="${this.escape(data.resetUrl)}" style="color: ${COLOR.link};">${this.escape(data.resetUrl)}</a></p>`,
      }),
    };
  }

  // =========================================================================
  // MODELO 4: Nova Comissão / Comissão Aprovada
  // =========================================================================
  static renderCommissionEarned(data: {
    nomeCompleto: string;
    valorComissao: any;
    clientNome: string;
    tipo?: string;
    statusAprovada?: boolean;
  }): RenderedEmail {
    const valorFormatado = this.formatKz(data.valorComissao);
    const isAprovada = data.statusAprovada !== false;

    const rows: [string, unknown][] = [
      ["Valor da comissão", valorFormatado],
      ["Cliente", data.clientNome],
    ];
    if (data.tipo) rows.push(["Origem", data.tipo]);
    rows.push(["Estado", { html: this.tag(isAprovada ? "DISPONÍVEL" : "EM ANÁLISE") }]);

    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph(`Recebeu uma nova comissão referente ao cliente ${this.strong(data.clientNome)}.`),
      this.details("Detalhes da comissão", rows),
      this.note(
        "Carteira:",
        isAprovada
          ? "o valor já está no seu saldo disponível. Pode pedir o levantamento a qualquer momento, a partir de 5.000 Kz."
          : "a comissão está em análise e, assim que for validada, ficará disponível para levantamento.",
      ),
    ].join("");

    return {
      subject: `Nova Comissão de ${valorFormatado} no Portal de Parceiros! 💰`,
      html: this.render({
        title: isAprovada ? "Comissão disponível para levantamento." : "Nova comissão registada.",
        eyebrow: "Comissão",
        preheader: `Recebeu uma comissão de ${valorFormatado} referente ao cliente ${data.clientNome}.`,
        contentHtml,
        ctaText: "Ver a minha carteira",
        ctaUrl: `${this.portalUrl}/affiliate/wallet`,
      }),
    };
  }

  // =========================================================================
  // MODELO 5: Reforço de Marketing / Poucos Clientes Ativos
  // =========================================================================
  static renderMarketingBoostReminder(affiliate: {
    nomeCompleto: string;
    activeClients?: number;
    codigoAfiliado?: string;
  }): RenderedEmail {
    const clientes = affiliate.activeClients ?? 0;
    const plural = clientes === 1 ? "" : "s";

    const contentHtml = [
      this.greeting(affiliate.nomeCompleto),
      this.paragraph(
        `A sua conta tem ${this.strong(`${clientes} cliente${plural} activo${plural}`)} neste momento. Quanto mais clientes mantiver activos, maior é a sua percentagem de comissão recorrente todos os meses.`,
      ),
      this.details("Níveis e comissões", [
        ["Base (menos de 15 clientes)", "15% Recorrente"],
        ["Prata (15 a 39 clientes)", "20% Recorrente"],
        ["Ouro (40 a 99 clientes)", "27% Recorrente"],
        ["Platina (100 a 249 clientes)", "33% Recorrente"],
        ["Elite (250 ou mais clientes)", "38% Recorrente"],
      ]),
      this.list("Ideias para divulgar", [
        `${this.strong("Redes sociais:")} publique vídeos que mostrem como o Mindgest emite facturas certificadas pela AGT em segundos.`,
        `${this.strong("Abordagem directa:")} fale com empresas, comércios e prestadores de serviços da sua rede que precisem de um software de facturação e gestão.`,
        `${this.strong("Link de parceiro:")} garanta que os clientes se registam através do seu link exclusivo, para que as subscrições e renovações fiquem associadas à sua conta.`,
      ]),
      this.note("Precisa de ajuda?", `Peça materiais de marketing ou tire dúvidas pelo WhatsApp ${this.whatsapp}.`),
    ].join("");

    return {
      subject: "Aumente as suas comissões: Dicas e reforço de divulgação para o seu perfil 📈",
      html: this.render({
        title: "Aumente as suas comissões.",
        eyebrow: "Crescimento",
        preheader: "Dicas práticas para reforçar a divulgação e alcançar até 38% de comissão.",
        contentHtml,
        ctaText: "Abrir o portal",
        ctaUrl: `${this.portalUrl}/affiliate/dashboard`,
      }),
    };
  }

  // =========================================================================
  // Novo lead de parceiro (Para Administradores)
  // =========================================================================
  static renderNewLeadAdmin(data: { affiliate: any; lead: any }): RenderedEmail {
    const contentHtml = [
      this.greeting("Administrador"),
      this.paragraph(
        `O parceiro ${this.strong(data.affiliate?.nomeCompleto || "-")} registou um novo lead que está ${this.tag("A AGUARDAR CONTACTO")}.`,
      ),
      this.details("Detalhes do lead", [
        ["Cliente", data.lead?.clientNome],
        ["Telefone", data.lead?.clientTelefone],
        ["Notas", data.lead?.notas],
        ["Parceiro", data.affiliate?.nomeCompleto],
        ["Email do parceiro", data.affiliate?.email],
      ]),
      this.note("Como tratar:", "contacte o cliente e actualize o estado do lead no menu Leads do painel."),
    ].join("");

    return {
      subject: `[Admin] Novo lead: ${String(data.lead?.clientNome || "Cliente").replace(/[\r\n]+/g, " ")}`,
      html: this.render({
        title: "Novo lead a aguardar contacto.",
        eyebrow: "Alerta de administração",
        preheader: `Novo lead de ${data.affiliate?.nomeCompleto || "um parceiro"}.`,
        contentHtml,
        footerNote: "Notificação interna para administradores do Portal de Parceiros.",
      }),
    };
  }

  // =========================================================================
  // MODELO 6: Novo Pedido de Levantamento (Para Administradores)
  // =========================================================================
  static renderWithdrawalRequestedAdmin(data: { affiliate: any; withdrawal: any }): RenderedEmail {
    const valorFormatado = this.formatKz(data.withdrawal?.valor);
    const dataPedido = new Date().toLocaleString("pt-AO", {
      timeZone: "Africa/Luanda",
      dateStyle: "short",
      timeStyle: "short",
    });

    const contentHtml = [
      this.greeting("Administrador"),
      this.paragraph(
        `O parceiro ${this.strong(data.affiliate?.nomeCompleto || "-")} submeteu um pedido de levantamento que está ${this.tag("PENDENTE")}.`,
      ),
      this.details("Detalhes do levantamento", [
        ["Parceiro", data.affiliate?.nomeCompleto],
        ["Email", data.affiliate?.email],
        ["Valor", valorFormatado],
        ["Banco", data.withdrawal?.banco],
        ["Conta / IBAN", data.withdrawal?.contaBancaria],
        ["Data do pedido", dataPedido],
      ]),
      this.note("Como validar:", "no módulo de levantamentos do painel, confirme os dados bancários e aprove ou rejeite o pedido."),
    ].join("");

    return {
      subject: `[Admin] Novo Pedido de Levantamento: ${valorFormatado} - ${data.affiliate?.nomeCompleto || "Afiliado"}`,
      html: this.render({
        title: "Levantamento a aguardar validação.",
        eyebrow: "Alerta de administração",
        preheader: `Pedido de levantamento de ${valorFormatado} por ${data.affiliate?.nomeCompleto || "um parceiro"}.`,
        contentHtml,
        ctaText: "Gerir levantamentos",
        ctaUrl: `${this.portalUrl}/admin/withdrawals`,
        footerNote: "Notificação interna para administradores do Portal de Parceiros.",
      }),
    };
  }

  // =========================================================================
  // MODELO 7: Levantamento Aprovado (Para o Afiliado)
  // =========================================================================
  static renderWithdrawalApproved(data: { affiliate: any; withdrawal: any; hasAttachment?: boolean }): RenderedEmail {
    const valorFormatado = this.formatKz(data.withdrawal?.valor);

    const contentHtml = [
      this.greeting(data.affiliate?.nomeCompleto),
      this.paragraph(`O seu pedido de levantamento foi ${this.tag("APROVADO")} e a transferência para a sua conta foi efectuada.`),
      this.details("Detalhes do levantamento", [
        ["Valor transferido", valorFormatado],
        ["Banco", data.withdrawal?.banco || "Banco registado"],
        ...(data.hasAttachment ? ([["Comprovativo", "Em anexo"]] as [string, unknown][]) : []),
      ]),
      this.note("Obrigado pela parceria.", "Continue a divulgar o Mindgest e a aumentar as suas comissões."),
    ].join("");

    return {
      subject: `Levantamento de ${valorFormatado} Aprovado com Sucesso! ✅`,
      html: this.render({
        title: "O seu levantamento foi aprovado.",
        eyebrow: "Pagamento efectuado",
        preheader: `O seu levantamento de ${valorFormatado} foi aprovado e processado.`,
        contentHtml,
        ctaText: "Ver o meu histórico",
        ctaUrl: `${this.portalUrl}/affiliate/wallet`,
      }),
    };
  }

  // =========================================================================
  // MODELO 8: Levantamento Rejeitado (Para o Afiliado)
  // =========================================================================
  static renderWithdrawalRejected(data: { affiliate: any; withdrawal: any; notas?: string }): RenderedEmail {
    const valorFormatado = this.formatKz(data.withdrawal?.valor);

    const contentHtml = [
      this.greeting(data.affiliate?.nomeCompleto),
      this.paragraph(
        `O seu pedido de levantamento de ${this.strong(valorFormatado)} ${this.tag("NÃO FOI APROVADO")}. O valor foi devolvido na totalidade ao saldo disponível da sua carteira.`,
      ),
      this.card(
        "Motivo indicado",
        `<div style="font-size: 14px; line-height: 1.6; color: ${COLOR.text};">${this.escape(
          data.notas ||
            "Dados bancários inconsistentes ou divergência na conta indicada. Por favor, reveja o banco e o IBAN.",
        )}</div>`,
      ),
      this.note(
        "O que fazer agora:",
        `reveja os seus dados bancários e submeta um novo pedido quando quiser. Para apoio, fale connosco pelo WhatsApp ${this.whatsapp}.`,
      ),
    ].join("");

    return {
      subject: `Atualização sobre o seu Pedido de Levantamento — ${valorFormatado}`,
      html: this.render({
        title: "Pedido de levantamento recusado.",
        eyebrow: "Carteira actualizada",
        preheader: `O pedido de levantamento de ${valorFormatado} foi devolvido ao seu saldo disponível.`,
        contentHtml,
        ctaText: "Rever dados e carteira",
        ctaUrl: `${this.portalUrl}/affiliate/wallet`,
      }),
    };
  }

  // =========================================================================
  // MODELO 9: Subida de Nível de Parceiro
  // =========================================================================
  static renderPartnerLevelUp(data: {
    nomeCompleto: string;
    novoNivel: string;
    novoPercentual: number;
    proximaMeta?: string;
  }): RenderedEmail {
    const rows: [string, unknown][] = [
      ["Novo nível", data.novoNivel],
      ["Comissão recorrente", `${data.novoPercentual}%`],
    ];
    if (data.proximaMeta) rows.push(["Próximo desafio", data.proximaMeta]);

    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph(
        `Parabéns! O seu trabalho na divulgação do ${this.strong("Mindgest")} foi recompensado e acabou de subir para o nível ${this.tag(data.novoNivel)}.`,
      ),
      this.details("O seu novo nível", rows),
      this.note(
        "O que muda:",
        `as renovações pagas pelos seus clientes passam a render ${this.strong(`${data.novoPercentual}%`)} para a sua carteira. Conte connosco pelo WhatsApp ${this.whatsapp}.`,
      ),
    ].join("");

    return {
      subject: `Parabéns! Subiu para o Nível ${data.novoNivel} no Mindgest Partners! 🏆`,
      html: this.render({
        title: `Subiu para o nível ${data.novoNivel}.`,
        eyebrow: "Subida de nível",
        preheader: `Atingiu o nível ${data.novoNivel} e agora ganha ${data.novoPercentual}% de comissão recorrente.`,
        contentHtml,
        ctaText: "Ver o meu painel",
        ctaUrl: `${this.portalUrl}/affiliate/dashboard`,
      }),
    };
  }

  // =========================================================================
  // MODELO 10: Alerta de Proximidade de Meta ("Falta Apenas 1 Cliente")
  // =========================================================================
  static renderProximityAlert(data: {
    nomeCompleto: string;
    proximoNivel: string;
    percentualAlvo: number;
    clientesAtuais: number;
  }): RenderedEmail {
    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph(`Está a apenas ${this.tag("1 CLIENTE")} de subir de nível no Programa de Parceiros.`),
      this.details("A sua próxima meta", [
        ["Clientes activos", data.clientesAtuais],
        ["Próximo nível", data.proximoNivel],
        ["Comissão recorrente", `${data.percentualAlvo}%`],
      ]),
      this.list("Como garantir este cliente", [
        "Fale com um comerciante ou empresa que ainda emita facturas à mão ou num software antigo.",
        "Mostre como o Mindgest, certificado pela AGT, emite facturas em segundos no telemóvel ou no computador.",
        "Partilhe o seu link exclusivo, para que a subscrição fique associada à sua conta.",
      ]),
    ].join("");

    return {
      subject: `Falta apenas 1 cliente para subir para o Nível ${data.proximoNivel}! 🔥`,
      html: this.render({
        title: "Falta apenas 1 cliente.",
        eyebrow: "Meta próxima",
        preheader: `Falta apenas 1 cliente para alcançar o nível ${data.proximoNivel} e aumentar a sua comissão para ${data.percentualAlvo}%.`,
        contentHtml,
        ctaText: "Ver o meu link",
        ctaUrl: `${this.portalUrl}/affiliate/dashboard`,
      }),
    };
  }

  // =========================================================================
  // MODELO 11: Falha de Pagamento do Cliente (Prevenção Anti-Churn)
  // =========================================================================
  static renderClientPaymentFailedAlert(data: {
    nomeCompleto: string;
    clientName: string;
    planCode: string;
    amount: number;
  }): RenderedEmail {
    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph(
        `A renovação da subscrição do seu cliente ${this.strong(data.clientName)} no Mindgest está ${this.tag("PENDENTE")}.`,
      ),
      this.details("Detalhes da subscrição", [
        ["Cliente", data.clientName],
        ["Plano", `Mindgest ${data.planCode}`],
        ["Valor da factura", this.formatKz(data.amount)],
      ]),
      this.note(
        "Como proteger a sua comissão:",
        "contacte o cliente para o lembrar da renovação ou para o ajudar com dúvidas sobre o pagamento.",
      ),
    ].join("");

    return {
      subject: `Atenção: A subscrição do seu cliente ${data.clientName} está com pagamento pendente ⚠️`,
      html: this.render({
        title: "Subscrição com pagamento pendente.",
        eyebrow: "Aviso de renovação",
        preheader: `A renovação do cliente ${data.clientName} está pendente. Contacte o cliente para assegurar a sua comissão.`,
        contentHtml,
        ctaText: "Ver os meus clientes",
        ctaUrl: `${this.portalUrl}/affiliate/my-clients`,
      }),
    };
  }

  // =========================================================================
  // MODELO 12: Limiar Mínimo de Levantamento Atingido (5.000 Kz)
  // =========================================================================
  static renderWithdrawalThresholdReached(data: { nomeCompleto: string; saldoDisponivel: any }): RenderedEmail {
    const saldoFormatado = this.formatKz(data.saldoDisponivel);

    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph("O saldo da sua carteira atingiu o valor mínimo de levantamento. Já pode pedir a transferência para a sua conta bancária."),
      this.details("A sua carteira", [
        ["Saldo disponível", saldoFormatado],
        ["Levantamento mínimo", "5.000 Kz"],
      ]),
      this.list(
        "Como pedir o levantamento",
        [
          `Abra o menu ${this.strong("Carteira")} no portal.`,
          `Clique em ${this.strong("Solicitar Levantamento")}.`,
          "Confirme o banco e o IBAN e submeta o pedido.",
        ],
        true,
      ),
    ].join("");

    return {
      subject: `Atingiu o valor mínimo de levantamento (${saldoFormatado})! Já pode pedir o levantamento 💳`,
      html: this.render({
        title: "Já pode pedir o levantamento.",
        eyebrow: "Carteira",
        preheader: `O seu saldo disponível atingiu ${saldoFormatado}. Peça o levantamento quando quiser.`,
        contentHtml,
        ctaText: "Solicitar levantamento",
        ctaUrl: `${this.portalUrl}/affiliate/wallet`,
      }),
    };
  }

  // =========================================================================
  // MODELO 13: Certificação Comercial Aprovada (Desbloqueio Plano PRO)
  // =========================================================================
  static renderCertificationApproved(data: { nomeCompleto: string; codigoAfiliado: string }): RenderedEmail {
    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph(
        `Parabéns! A sua avaliação comercial foi ${this.tag("APROVADA")} e é agora oficialmente um ${this.strong("Parceiro Comercial Certificado Mindgest")}.`,
      ),
      this.details("A sua certificação", [
        ["Código de parceiro", data.codigoAfiliado],
        ["Plano desbloqueado", "Mindgest PRO"],
      ]),
      this.list("O que passa a poder fazer", [
        `${this.strong("Vender o plano PRO:")} o plano mais avançado do Mindgest, para grandes empresas.`,
        `${this.strong("Propor preços à medida:")} cotações personalizadas para vendas corporativas.`,
        `${this.strong("Usar o selo de Parceiro Certificado")} nas suas abordagens comerciais.`,
      ]),
    ].join("");

    return {
      subject: "Parabéns! É agora um Parceiro Comercial Certificado Mindgest 🏅",
      html: this.render({
        title: "É agora parceiro certificado.",
        eyebrow: "Certificação PRO",
        preheader: `Parabéns ${data.nomeCompleto}! O seu estatuto de Parceiro Comercial Certificado foi aprovado.`,
        contentHtml,
        ctaText: "Abrir o portal",
        ctaUrl: `${this.portalUrl}/affiliate/dashboard`,
      }),
    };
  }

  // =========================================================================
  // MODELO 14: Extrato Mensal de Rendimentos (Resumo Periódico)
  // =========================================================================
  static renderMonthlyStatement(data: {
    nomeCompleto: string;
    mesAno: string;
    clientesAtivos: number;
    totalGanhoMes: any;
    saldoDisponivel: any;
  }): RenderedEmail {
    const ganhoFormatado = this.formatKz(data.totalGanhoMes);

    const contentHtml = [
      this.greeting(data.nomeCompleto),
      this.paragraph(`Este é o resumo dos seus rendimentos como parceiro do Mindgest em ${this.strong(data.mesAno)}.`),
      this.details("Resumo do mês", [
        ["Clientes activos", data.clientesAtivos],
        ["Comissões ganhas no mês", ganhoFormatado],
        ["Saldo disponível", this.formatKz(data.saldoDisponivel)],
      ]),
      this.note(
        "Meta para o novo mês:",
        "recomende o Mindgest a mais 2 empresas para aumentar as suas comissões recorrentes.",
      ),
    ].join("");

    return {
      subject: `O seu Extrato de Rendimentos Mindgest Partners — ${data.mesAno} 📊`,
      html: this.render({
        title: "O seu extracto mensal.",
        eyebrow: data.mesAno,
        preheader: `Resumo de ${data.mesAno}: ${ganhoFormatado} em comissões.`,
        contentHtml,
        ctaText: "Ver a minha carteira",
        ctaUrl: `${this.portalUrl}/affiliate/wallet`,
      }),
    };
  }
}
