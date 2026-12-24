"use client";

import { useMemo, useState } from "react";
import {
  BASE_RECURRING_PERCENT,
  PARTNER_LEVEL_LABELS,
} from "@/constants/partner-levels";
import { usePartnerProgramPlans } from "./index";

export interface SimulatorLevel {
  name: string;
  range: string;
  minClients: number;
  bonus: number;
  next: string | null;
  color: string;
}

// Mesmos limiares e bónus que a API aplica (PartnerProgramService.resolveLevel).
export const SIMULATOR_LEVELS: SimulatorLevel[] = [
  {
    name: PARTNER_LEVEL_LABELS.none,
    range: "0–14",
    minClients: 0,
    bonus: 0,
    next: PARTNER_LEVEL_LABELS.silver,
    color: "bg-muted text-muted-foreground",
  },
  {
    name: PARTNER_LEVEL_LABELS.silver,
    range: "15–39",
    minClients: 15,
    bonus: 5,
    next: PARTNER_LEVEL_LABELS.gold,
    color: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  },
  {
    name: PARTNER_LEVEL_LABELS.gold,
    range: "40–99",
    minClients: 40,
    bonus: 12,
    next: PARTNER_LEVEL_LABELS.platinum,
    color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  },
  {
    name: PARTNER_LEVEL_LABELS.platinum,
    range: "100–249",
    minClients: 100,
    bonus: 18,
    next: PARTNER_LEVEL_LABELS.elite,
    color: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300",
  },
  {
    name: PARTNER_LEVEL_LABELS.elite,
    range: "250+",
    minClients: 250,
    bonus: 23,
    next: null,
    color: "bg-primary/10 text-primary border border-primary/20",
  },
];

export function useCommissionSimulator() {
  const { data: plans } = usePartnerProgramPlans();

  const [clientsInput, setClientsInput] = useState("10");
  const [selectedPrice, setSelectedPrice] = useState("11998.22");

  const clients = Math.max(0, parseInt(clientsInput) || 0);
  const arpu = Math.max(0, parseFloat(selectedPrice) || 0);

  const simulation = useMemo(() => {
    const currentLvl =
      [...SIMULATOR_LEVELS].reverse().find((lvl) => clients >= lvl.minClients) ||
      SIMULATOR_LEVELS[0];
    const baseRate = BASE_RECURRING_PERCENT;
    const levelBonus = currentLvl.bonus;

    const effectiveRate = baseRate + levelBonus;
    const monthlyCommission = clients * arpu * (effectiveRate / 100);
    const annualCommission = monthlyCommission * 12;

    const nextLvl = SIMULATOR_LEVELS.find((lvl) => lvl.name === currentLvl.next);
    const missingClients = nextLvl ? nextLvl.minClients - clients : 0;

    let nextLvlEffectiveRate = 0;
    let additionalGain = 0;
    let nextLvlMonthlyCommission = 0;

    if (nextLvl) {
      nextLvlEffectiveRate = BASE_RECURRING_PERCENT + nextLvl.bonus;
      nextLvlMonthlyCommission =
        nextLvl.minClients * arpu * (nextLvlEffectiveRate / 100);
      additionalGain = nextLvlMonthlyCommission - monthlyCommission;
    }

    const progressPercent = nextLvl
      ? Math.min(100, (clients / nextLvl.minClients) * 100)
      : 100;

    return {
      currentLvl,
      baseRate,
      levelBonus,
      effectiveRate,
      monthlyCommission,
      annualCommission,
      nextLvl,
      missingClients,
      nextLvlEffectiveRate,
      nextLvlMonthlyCommission,
      additionalGain,
      progressPercent,
    };
  }, [clients, arpu]);

  return {
    plans,
    clientsInput,
    setClientsInput,
    selectedPrice,
    setSelectedPrice,
    arpu,
    ...simulation,
  };
}
