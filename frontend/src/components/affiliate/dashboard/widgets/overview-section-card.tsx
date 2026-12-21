"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, Icon } from "@workspace/ui";
import { cn } from "@workspace/utils";
import { icons } from "lucide-react";

interface OverviewSectionCardProps {
  title: string;
  icon: keyof typeof icons;
  href?: string;
  actionLabel?: string;
  headerAction?: React.ReactNode;
  className?: string;
  dataTour?: string;
  children: React.ReactNode;
}

export function OverviewSectionCard({
  title,
  icon,
  href,
  actionLabel = "Ver todos",
  headerAction,
  className,
  dataTour,
  children,
}: OverviewSectionCardProps) {
  return (
    <Card
      data-tour={dataTour}
      className={cn("flex flex-col h-full gap-0 py-4 rounded-lg shadow-none", className)}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold min-w-0">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0">
            <Icon name={icon} className="size-4" />
          </span>
          <span className="truncate">{title}</span>
        </CardTitle>

        {headerAction ? (
          <div className="shrink-0">{headerAction}</div>
        ) : href ? (
          <Link
            href={href}
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
          >
            <span>{actionLabel}</span>
            <Icon name="ArrowRight" className="size-3.5" />
          </Link>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 px-4">{children}</CardContent>
    </Card>
  );
}
