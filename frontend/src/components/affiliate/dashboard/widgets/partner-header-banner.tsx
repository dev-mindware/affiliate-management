"use client";

import React from "react";
import Link from "next/link";
import { Badge, Button, Card, Icon } from "@workspace/ui";
import { icons } from "lucide-react";

export interface PartnerBannerAction {
  label: string;
  icon: keyof typeof icons;
  href?: string;
  onClick?: () => void;
  variant?: "default" | "outline";
  disabled?: boolean;
}

interface PartnerHeaderBannerProps {
  userName?: string;
  levelLabel: string;
  description?: string;
  actions?: PartnerBannerAction[];
}

export function PartnerHeaderBanner({
  userName,
  levelLabel,
  description = "Acompanhe as suas indicações, comissões recorrentes e evolução no programa de parceiros.",
  actions = [],
}: PartnerHeaderBannerProps) {
  return (
    <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full bg-card p-5 rounded-2xl border border-border shadow-soft-sm">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg md:text-xl font-semibold tracking-tight text-foreground">
            {userName ? `Olá, ${userName}` : "Portal do Parceiro Mindware"}
          </h2>
          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs px-2.5 py-0.5 font-semibold rounded-full">
            {levelLabel}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>

      {actions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions.map((act) =>
            act.href ? (
              <Button
                key={act.label}
                variant={act.variant || "outline"}
                size="sm"
                asChild
                className="gap-1.5"
              >
                <Link href={act.href}>
                  <Icon name={act.icon} className="size-3.5" />
                  <span>{act.label}</span>
                </Link>
              </Button>
            ) : (
              <Button
                key={act.label}
                type="button"
                variant={act.variant || "outline"}
                size="sm"
                disabled={act.disabled}
                onClick={act.onClick}
                className="gap-1.5"
              >
                <Icon name={act.icon} className="size-3.5" />
                <span>{act.label}</span>
              </Button>
            ),
          )}
        </div>
      )}
    </Card>
  );
}

