"use client";

import React from "react";
import {
  Input,
  Field,
  FieldLabel,
  FieldContent,
  Badge,
  Progress,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Icon,
} from "@workspace/ui";
import { formatCurrency } from "@workspace/utils";
import { FIRST_PAYMENT_PERCENT } from "@/constants/partner-levels";
import { useCommissionSimulator } from "@/hooks/affiliate";

interface CommissionSimulatorContentProps {
  /** Renders in compact mode (inside a modal) */
  compact?: boolean;
}

export function CommissionSimulatorContent({
  compact = false,
}: CommissionSimulatorContentProps) {
  const {
    plans,
    clientsInput,
    setClientsInput,
    selectedPrice,
    setSelectedPrice,
    arpu,
    currentLvl,
    baseRate,
    levelBonus,
    effectiveRate,
    monthlyCommission,
    annualCommission,
    nextLvl,
    missingClients,
    nextLvlMonthlyCommission,
    additionalGain,
    progressPercent,
  } = useCommissionSimulator();

  return (
    <div
      className={`grid grid-cols-1 ${
        compact ? "md:grid-cols-2 gap-6" : "sm:grid-cols-2 gap-6 lg:gap-10"
      }`}
    >
      {/* Painel de Inputs */}
      <div
        className={`space-y-4 ${
          compact
            ? "pr-0 md:pr-4 md:border-r border-border"
            : "pr-0 sm:pr-6 sm:border-r border-border"
        }`}
      >
        <p className="text-sm font-semibold text-foreground">
          Parâmetros da Carteira
        </p>

        <Field data-tour="sim-slider">
          <FieldLabel htmlFor="sim-clients">N.º de Clientes Ativos</FieldLabel>
          <FieldContent>
            <Input
              id="sim-clients"
              type="number"
              min="0"
              value={clientsInput}
              onChange={(e) => setClientsInput(e.target.value)}
              placeholder="Ex: 20"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              Apenas subscrições ativas e pagas.
            </p>
          </FieldContent>
        </Field>

        <Field data-tour="sim-plans">
          <FieldLabel htmlFor="sim-arpu">Plano Selecionado</FieldLabel>
          <FieldContent>
            <Select
              value={selectedPrice}
              onValueChange={(val) => setSelectedPrice(val)}
            >
              <SelectTrigger id="sim-arpu">
                <SelectValue placeholder="Selecione um plano" />
              </SelectTrigger>
              <SelectContent>
                {plans?.map((p, idx) => (
                  <SelectItem key={`plan-${idx}`} value={p.price.toString()}>
                    {p.name} - {formatCurrency(Number(p.price))}
                  </SelectItem>
                )) || (
                  <>
                    <SelectItem value="5445.22">BASE - 5.445,22 Kz</SelectItem>
                    <SelectItem value="11998.22">SMART - 11.998,22 Kz</SelectItem>
                    <SelectItem value="19998.22">PRO - 19.998,22 Kz</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground mt-1">
              Preço associado que define a receita base por cliente:{" "}
              {formatCurrency(arpu)}
            </p>
          </FieldContent>
        </Field>
      </div>

      {/* Painel de Resultados */}
      <div className="space-y-5">
        <p className="text-sm font-semibold text-foreground">
          Resultados Estimados
        </p>

        {/* Nível Atual Card */}
        <div
          data-tour="sim-immediate"
          className="rounded-xl border p-4 bg-muted/40 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground uppercase">
              Nível Alcançado
            </span>
            <Badge className={currentLvl.color}>{currentLvl.name}</Badge>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-muted-foreground">Comissão recorrente:</span>
            <span className="text-lg font-semibold text-primary">
              {effectiveRate}%
            </span>
          </div>
          <div className="text-[10px] text-muted-foreground space-y-1 pt-1 border-t border-border/60">
            <div className="flex justify-between">
              <span>Comissão base:</span>
              <span>{baseRate}%</span>
            </div>
            <div className="flex justify-between">
              <span>Bónus do nível:</span>
              <span>+{levelBonus}%</span>
            </div>
          </div>
        </div>

        {/* Ganhos Estimados */}
        <div data-tour="sim-recurring" className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border p-3 bg-card">
            <p className="text-[10px] text-muted-foreground uppercase">
              Comissão Mensal
            </p>
            <p className="text-base font-semibold text-foreground mt-1">
              {formatCurrency(monthlyCommission)}
            </p>
          </div>
          <div className="rounded-xl border p-3 bg-card">
            <p className="text-[10px] text-muted-foreground uppercase">
              Projeção Anual
            </p>
            <p className="text-base font-semibold text-foreground mt-1">
              {formatCurrency(annualCommission)}
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Estimativa das renovações. No primeiro pagamento de cada cliente recebe{" "}
          {FIRST_PAYMENT_PERCENT}%, em qualquer nível.
        </p>

        {/* Próximo Nível Progress */}
        {nextLvl ? (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Faltam {missingClients} clientes para o nível {nextLvl.name}
              </span>
              <span>{Math.round(progressPercent)}%</span>
            </div>
            <Progress value={progressPercent} className="h-1.5" />
            <div className="bg-primary/5 dark:bg-primary/10 rounded-xl p-3 border border-primary/20 mt-2 flex items-start gap-2.5">
              <Icon
                name="TrendingUp"
                className="size-4 text-primary shrink-0 mt-0.5"
              />
              <p className="text-[11px] text-primary font-medium leading-relaxed">
                Ao atingir o nível {nextLvl.name} ({nextLvl.minClients} clientes),
                o seu rendimento mensal estimado subirá para{" "}
                <strong>{formatCurrency(nextLvlMonthlyCommission)}</strong> (um
                ganho adicional de +{formatCurrency(additionalGain)}/mês).
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-primary/10 rounded-xl p-3 border border-primary/20 flex items-center justify-center gap-2">
            <Icon name="Crown" className="size-4 text-primary shrink-0" />
            <p className="text-[11px] text-primary font-semibold text-center">
              Nível Máximo Alcançado! Parabéns, é um parceiro de Elite.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
