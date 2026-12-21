"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "@workspace/ui";
import { icons } from "lucide-react";
import { OverviewSectionCard } from "./overview-section-card";

export interface PartnerQuickActionItem {
  label: string;
  icon: keyof typeof icons;
  href?: string;
  onClick?: () => void;
  variant?: "default" | "outline";
}

interface PartnerQuickActionsProps {
  title?: string;
  icon?: keyof typeof icons;
  actions: PartnerQuickActionItem[];
}

export function PartnerQuickActions({
  title = "Ações Rápidas",
  icon = "Zap",
  actions,
}: PartnerQuickActionsProps) {
  return (
    <OverviewSectionCard title={title} icon={icon} dataTour="dashboard-quick-actions">
      {actions.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhuma ação rápida disponível.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 py-1">
          {actions.map((act) => {
            const isPrimary = act.variant === "default";
            const classes = `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all text-left w-full ${
              isPrimary
                ? "bg-primary text-primary-foreground border-primary hover:bg-primary/90 shadow-soft-sm"
                : "bg-card text-foreground border-border hover:bg-muted/70 hover:border-primary/40"
            }`;

            const inner = (
              <>
                <Icon
                  name={act.icon}
                  className={`size-4 shrink-0 ${isPrimary ? "text-primary-foreground" : "text-primary"}`}
                />
                <span className="truncate flex-1">{act.label}</span>
                <Icon name="ChevronRight" className="size-3.5 opacity-60 shrink-0" />
              </>
            );

            return act.href ? (
              <Link key={act.label} href={act.href} className={classes}>
                {inner}
              </Link>
            ) : (
              <button key={act.label} type="button" onClick={act.onClick} className={classes}>
                {inner}
              </button>
            );
          })}
        </div>
      )}
    </OverviewSectionCard>
  );
}

