export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@mindware-y25";
export const YOUTUBE_PLAYLIST_ID = "PLToMsIX6-Qyc";
export const YOUTUBE_PLAYLIST_URL =
  "https://www.youtube.com/playlist?list=PLToMsIX6-Qyc";

export type TutorialCategory =
  | "todos"
  | "inicio"
  | "comercial"
  | "financeiro"
  | "recursos";

export interface TutorialVideo {
  id: string;
  title: string;
  description: string;
  youtubeId: string;
  category: Exclude<TutorialCategory, "todos">;
}

export const TUTORIAL_CATEGORIES: { id: TutorialCategory; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "inicio", label: "Primeiros Passos" },
  { id: "comercial", label: "Leads & Clientes" },
  { id: "financeiro", label: "Comissões & Levantamentos" },
  { id: "recursos", label: "Planos & Materiais" },
];

export const TUTORIAL_VIDEOS: TutorialVideo[] = [
  {
    id: "ep-01",
    title: "01 — Acesso, Registo de Parceiro e Recuperação de Palavra-Passe",
    description:
      "Como aceder ao portal, preencher o registo de parceiro passo a passo, definir a palavra-passe e recuperar a conta por e-mail.",
    youtubeId: "PBsDI4pVXHA",
    category: "inicio",
  },
  {
    id: "ep-02",
    title: "02 — Painel Principal, Link de Indicação, Níveis e Notificações",
    description:
      "Visão geral do dashboard do parceiro, cópia rápida do link de indicação, progresso entre níveis e acompanhamento de notificações.",
    youtubeId: "ZWAAu8GiMfY",
    category: "inicio",
  },
  {
    id: "ep-03",
    title: "03 — Gestão de Leads, Clientes Activos e Prevenção Anti-Churn",
    description:
      "Como registar novos leads, acompanhar estados no funil comercial, gerir clientes activos e actuar preventivamente contra o churn.",
    youtubeId: "VoFVXoj_WHo",
    category: "comercial",
  },
  {
    id: "ep-04",
    title: "04 — Comissões, Carteira Financeira e Pedido de Levantamento",
    description:
      "Análise de comissões geradas, consulta de saldo disponível e pendente na carteira e pedido de levantamento por IBAN.",
    youtubeId: "x5BFyBHaau8",
    category: "financeiro",
  },
  {
    id: "ep-05",
    title: "05 — Planos, Simulador de Comissões, Ranking e Programa",
    description:
      "Exploração do catálogo de soluções Mindware, simulação de ganhos por volume e consulta do ranking de parceiros e regras do programa.",
    youtubeId: "R_H1iLWVfws",
    category: "recursos",
  },
  {
    id: "ep-06",
    title: "06 — Materiais de Apoio, Roteiros Comerciais e Configurações",
    description:
      "Descarregamento de materiais oficiais, uso dos roteiros comerciais e actualização de perfil, dados bancários (IBAN) e palavra-passe.",
    youtubeId: "yHSbRSWTOQ8",
    category: "recursos",
  },
];
