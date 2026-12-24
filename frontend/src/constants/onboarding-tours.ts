import type { Alignment, Side } from "driver.js";

export type OnboardingTourId =
  | "dashboard"
  | "wallet"
  | "materiais"
  | "clientes"
  | "ranking"
  | "simulador";

export type TourStepDefinition = {
  selector: string;
  title: string;
  description: string;
  side?: Side;
  align?: Alignment;
};

export type TourDefinition = {
  id: OnboardingTourId;
  version: number;
  title: string;
  steps: TourStepDefinition[];
};

export const ONBOARDING_TOURS: Record<OnboardingTourId, TourDefinition> = {
  dashboard: {
    id: "dashboard",
    version: 3,
    title: "Guia do Painel do Parceiro",
    steps: [
      {
        selector: '[data-tour="referral-link"]',
        title: "Partilhe o seu link",
        description:
          "Cada cliente que se registar por este link fica ligado à sua conta. Recebe 20% do primeiro pagamento e uma comissão em todas as renovações.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="materials-banner"]',
        title: "Use os materiais prontos",
        description:
          "Tem artes e mensagens de WhatsApp prontas a enviar, já com o seu link de parceiro.",
        side: "bottom",
        align: "center",
      },
      {
        selector: '[data-tour="kpi-available"]',
        title: "Acompanhe o seu saldo",
        description:
          "As comissões do Mindgest ficam disponíveis assim que o pagamento do cliente é confirmado. Pode levantar a partir de 5.000 Kz.",
        side: "bottom",
        align: "center",
      },
      {
        selector: '[data-tour="level-progress"]',
        title: "Suba de nível",
        description:
          "Com 15 clientes ativos chega ao nível Prata e ganha mais 5% nas renovações. Os níveis seguintes são Ouro (40), Platina (100) e Elite (250).",
        side: "bottom",
        align: "end",
      },
    ],
  },

  wallet: {
    id: "wallet",
    version: 2,
    title: "Guia da Carteira & Levantamentos",
    steps: [
      {
        selector: '[data-tour="wallet-available"]',
        title: "Saldo Disponível para Levantamento",
        description:
          "O montante monetário líquido acumulado na sua conta, pronto a ser transferido para a sua conta bancária em Angola.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="wallet-pending"]',
        title: "Saldo Retido ou em Processamento",
        description:
          "Comissões de serviços que ainda aguardam aprovação da equipa Mindware.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="btn-request-withdrawal"]',
        title: "Botão 'Solicitar Levantamento'",
        description:
          "Fica habilitado assim que atingir 5.000 Kz. Ao clicar, indica o valor a retirar e o pedido é encaminhado para processamento pela equipa financeira da Mindware.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="wallet-min-threshold"]',
        title: "Regra Obrigatória: Limiar Mínimo de 5.000 Kz",
        description:
          "Por regra operacional, os pedidos de levantamento exigem um saldo disponível mínimo de 5.000,00 Kz. Pedidos abaixo deste montante permanecem acumulados na carteira sem expirar.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="bank-details-card"]',
        title: "Coordenadas Bancárias & IBAN de Recebimento",
        description:
          "Mostra o Banco e o IBAN registados no seu perfil. Mantenha-os atualizados nas Configurações. Em cada pedido também pode indicar outra conta.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="withdrawals-table"]',
        title: "Relação de Pedidos e Estados",
        description:
          "Tabela cronológica de todos os seus levantamentos com data de solicitação, valor em Kwanzas, conta de destino e estado (Pendente, Aprovado ou Rejeitado).",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="receipt-info"]',
        title: "Comprovativo Bancário Oficial",
        description:
          "Assim que a transferência bancária for realizada (prazo de 24h a 48h úteis), a administração anexa o comprovativo oficial nesta tabela para sua conferência e arquivo.",
        side: "top",
        align: "end",
      },
      {
        selector: '[data-tour="wallet-terms"]',
        title: "Sem Taxas Administrativas",
        description:
          "A Mindware não deduz qualquer taxa sobre os levantamentos dos parceiros. O valor líquido solicitado é creditado a 100% na sua conta bancária.",
        side: "top",
        align: "start",
      },
    ],
  },

  materiais: {
    id: "materiais",
    version: 2,
    title: "Guia de Materiais de Apoio & Divulgação",
    steps: [
      {
        selector: '[data-tour="zip-download-cta"]',
        title: "Pacote Completo em 1 Clique (ZIP 2.8 MB)",
        description:
          "Descarregue de uma só vez todas as 11 imagens promocionais oficiais do Mindgest em alta resolução, compactadas num arquivo ZIP pronto para usar no telemóvel ou computador.",
        side: "bottom",
        align: "end",
      },
      {
        selector: '[data-tour="category-filters"]',
        title: "Filtros Rápidos por Segmento",
        description:
          "Filtre as artes por objetivo comercial: 'Institucional' (certificação AGT e confiança), 'Lojas & POS' (retalho e caixas), 'Recursos' (acesso no telemóvel e stock) ou 'Planos' (preços acessíveis).",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="art-cards-grid"]',
        title: "Galeria de Artes Promocionais",
        description:
          "Cada arte foi concebida nas proporções ideais de feed (1080x1080) com mensagens visuais claras sobre o software de faturação Mindgest.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="art-zoom-preview"]',
        title: "Inspeção Visual (Modo Lightbox)",
        description:
          "Clique sobre qualquer arte para abri-la em modo de ecrã inteiro antes de descarregar, facilitando a escolha da imagem ideal para o cliente que vai contactar.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="art-single-download"]',
        title: "Download Individual Organizado",
        description:
          "Prefere enviar apenas uma arte específica? O botão 'Descarregar' transfere a imagem isolada com nomenclatura comercial limpa e padronizada.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="sales-copies-section"]',
        title: "Roteiros Comerciais e Scripts de Venda",
        description:
          "Não precisa de criar textos do zero! Disponibilizamos mensagens persuasivas testadas para envio via WhatsApp, adaptadas a minimercados, restaurantes e prestadores de serviços.",
        side: "top",
        align: "start",
      },
      {
        selector: '[data-tour="copy-share-button"]',
        title: "Cópia Instantânea com Seu Link Injetado",
        description:
          "O sistema substitui automaticamente o marcador pelo seu Link Real de Afiliado. Ao clicar em 'Copiar', o texto fica imediatamente pronto a colar no WhatsApp do seu potencial cliente!",
        side: "top",
        align: "end",
      },
      {
        selector: '[data-tour="strategy-tips"]',
        title: "Recomendações para Vencer Objeções",
        description:
          "Dicas de ouro da Mindware: foque na obrigatoriedade fiscal da AGT para evitar multas ao comerciante e utilize o WhatsApp comercial oficial (943 100 922) se precisar de apoio em reuniões grandes.",
        side: "top",
        align: "center",
      },
    ],
  },

  clientes: {
    id: "clientes",
    version: 2,
    title: "Guia de Acompanhamento de Clientes",
    steps: [
      {
        selector: '[data-tour="clients-header"]',
        title: "Gestão da Carteira de Clientes Indicados",
        description:
          "Visão consolidada de todas as empresas registadas através do seu link ou código de parceiro no software Mindgest.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="clients-search"]',
        title: "Filtros Rápidos & Pesquisa",
        description:
          "Pesquise clientes por denominação social, email ou filtre pelo estado da subscrição e plano contratado (Base, Smart ou Pro).",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="anti-churn-badge"]',
        title: "Pagamentos em atraso (7 dias)",
        description:
          "Se uma empresa indicar pagamento falhado, dispõe de 7 dias de carência legal antes do cancelamento da licença. Contacte o cliente para ajudá-lo a renovar e preserve a sua comissão recorrente!",
        side: "bottom",
        align: "center",
      },
      {
        selector: '[data-tour="clients-table"]',
        title: "Tabela Consolidada de Empresas",
        description:
          "Consulte o nome da empresa, plano contratado, estado da licença e detalhes de faturação para gerir o ciclo de vida dos seus clientes.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="clients-support-note"]',
        title: "Retenção de Clientes = Renda Perpétua",
        description:
          "Clientes satisfeitos com o Mindgest renovam por anos consecutivos. Manter contacto regular com os seus indicados é o segredo para construir uma renda passiva sólida em Angola.",
        side: "top",
        align: "center",
      },
    ],
  },

  ranking: {
    id: "ranking",
    version: 2,
    title: "Guia do Ranking Nacional & Gamificação",
    steps: [
      {
        selector: '[data-tour="ranking-header"]',
        title: "Tabela Nacional de Líderes Mindware",
        description:
          "O ranking classifica os parceiros de maior sucesso em Angola pelo volume de clientes ativos no software Mindgest.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="ranking-podium"]',
        title: "O Pódio de Líderes",
        description:
          "Os três parceiros com maior número de indicações ativas. Parceiros no topo têm destaque em eventos da Mindware e bonificações especiais em campanhas trimestrais.",
        side: "bottom",
        align: "center",
      },
      {
        selector: '[data-tour="ranking-tiers-table"]',
        title: "Escalação de Escalões e Bónus Recorrente",
        description:
          "Os 4 patamares de carreira: Prata (15 clientes = +5% bónus), Ouro (40 clientes = +12% bónus), Platina (100 clientes = +18% bónus) e Elite (250 clientes = +23% bónus cumulativo com a taxa base).",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="ranking-my-position"]',
        title: "Progressão Automática",
        description:
          "A sua posição sobe automaticamente em tempo real sempre que novas empresas pagam e ativam licenças do Mindgest através do seu código.",
        side: "bottom",
        align: "end",
      },
      {
        selector: '[data-tour="ranking-certification-badge"]',
        title: "Certificação Mindgest PRO",
        description:
          "Parceiros elegíveis podem solicitar a Certificação Oficial, recebendo licença Mindgest PRO gratuita e encaminhamento direto de potenciais clientes corporativos da Mindware.",
        side: "top",
        align: "start",
      },
      {
        selector: '[data-tour="ranking-tips"]',
        title: "Estratégia de Crescimento Rápido",
        description:
          "Apresente o Mindgest a minimercados de bairro, lojas de informática, restaurantes e prestadores de serviços da sua rede de contactos para atingir o nível Prata rapidamente.",
        side: "top",
        align: "start",
      },
    ],
  },

  simulador: {
    id: "simulador",
    version: 2,
    title: "Guia do Simulador de Ganhos",
    steps: [
      {
        selector: '[data-tour="sim-header"]',
        title: "Simulador de Ganhos e Projeção Financeira",
        description:
          "Ferramenta interativa para calcular o seu potencial de comissões imediatas e renda passiva recorrente a médio e longo prazo.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="sim-plans"]',
        title: "Selecione o Plano Mindgest",
        description:
          "Escolha o plano que mais indica: Plano Base (comércio inicial), Smart (PMEs) ou Pro (comércio avançado e restauração).",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="sim-slider"]',
        title: "Volume Estimado de Clientes Ativos",
        description:
          "Ajuste a quantidade de empresas que prevê manter ativas na sua carteira (ex.: 10, 20, 50 clientes).",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="sim-immediate"]',
        title: "Comissão de Entrada e Nível de Carreira",
        description:
          "Exibe a taxa efetiva total, que soma a comissão base de 15% ao bónus do seu nível.",
        side: "top",
        align: "center",
      },
      {
        selector: '[data-tour="sim-recurring"]',
        title: "Renda Mensal Recorrente Acumulada",
        description:
          "A projeção de rendimento mensal e a faturação anual estimada com base na sua carteira ativa de clientes.",
        side: "top",
        align: "center",
      },
    ],
  },
};
