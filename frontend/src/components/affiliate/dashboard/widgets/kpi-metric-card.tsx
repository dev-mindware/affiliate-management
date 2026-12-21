"use client";

import React from "react";
import { Card, Icon } from "@workspace/ui";
import { cn, formatCurrency } from "@workspace/utils";
import { icons } from "lucide-react";

export interface KpiMetricCardProps {
  label: string;
  value: string | number;
  icon: keyof typeof icons;
  format?: "currency" | "number";
  badgeText?: string;
  variant?: "primary" | "emerald" | "amber" | "muted";
  dataTour?: string;
  className?: string;
  onClick?: () => void;
}

const VARIANT_ICON_STYLES: Record<NonNullable<KpiMetricCardProps["variant"]>, string> = {
  primary: "bg-primary/10 text-primary group-hover:bg-primary/20",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500/20",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/20",
  muted: "bg-muted text-muted-foreground group-hover:bg-muted/80",
};

export function KpiMetricCard({
  label,
  value,
  icon,
  format,
  badgeText,
  variant = "primary",
  dataTour,
  className,
  onClick,
}: KpiMetricCardProps) {
  const formattedValue =
    typeof value === "string"
      ? value
      : format === "currency"
        ? formatCurrency(value)
        : new Intl.NumberFormat("pt-AO").format(value);

  return (
    <Card
      data-tour={dataTour}
      onClick={onClick}
      className={cn(
        "p-4 rounded-lg border border-border shadow-none relative overflow-hidden group hover:border-primary/40 transition-all bg-gradient-to-t from-primary/[0.02] to-card flex flex-col justify-between gap-2 min-h-[116px]",
        onClick && "cursor-pointer active:scale-[0.99]",
        className,
      )}
    >
      <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
        <span className="truncate pr-2">{label}</span>
        <div
          className={cn(
            "p-1.5 rounded-md transition-colors shrink-0 flex items-center justify-center size-7",
            VARIANT_ICON_STYLES[variant],
          )}
        >
          <Icon name={icon} className="size-4" />
        </div>
      </div>

      <div>
        <h4 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-foreground truncate tabular-nums">
          {formattedValue}
        </h4>
        {badgeText && (
          <p className="text-xs text-muted-foreground mt-1 truncate">{badgeText}</p>
        )}
      </div>
    </Card>
  );
}
