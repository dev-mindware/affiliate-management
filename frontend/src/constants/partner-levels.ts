/** Nome de cada nível, igual em todo o portal. A API devolve os códigos em inglês. */
export const PARTNER_LEVEL_LABELS: Record<string, string> = {
  none: "Base",
  silver: "Prata",
  gold: "Ouro",
  platinum: "Platina",
  elite: "Elite",
};

/** Percentagem recorrente dos planos antes do bónus de nível. */
export const BASE_RECURRING_PERCENT = 15;

/** Percentagem do primeiro pagamento de cada cliente, igual em todos os níveis. */
export const FIRST_PAYMENT_PERCENT = 20;
