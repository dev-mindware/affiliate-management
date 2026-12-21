"use client";

import { useState } from "react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui";
import { SlidersHorizontal, X } from "lucide-react";

export interface FilterOption {
  label: string;
  value: string;
}

interface PartnerFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  status: string;
  onStatusChange: (value: string) => void;
  statusLabel?: string;
  statusOptions: FilterOption[];
  allLabel?: string;
  onClear?: () => void;
}

export function PartnerFilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Pesquisar...",
  status,
  onStatusChange,
  statusLabel = "Estado",
  statusOptions,
  allLabel = "Todos os Estados",
  onClear,
}: PartnerFilterBarProps) {
  const [open, setOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState(status);

  const hasFilters = Boolean(search || status);
  const activeCount = status ? 1 : 0;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraftStatus(status);
    }
    setOpen(nextOpen);
  };

  const handleApply = () => {
    onStatusChange(draftStatus);
    setOpen(false);
  };

  const handleClear = () => {
    setDraftStatus("");
    onSearchChange("");
    onStatusChange("");
    onClear?.();
    setOpen(false);
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3 bg-card p-4 rounded-2xl border shadow-soft-sm">
      <div className="flex items-center gap-2 flex-1">
        <div className="flex-1">
          <Input
            type="search"
            startIcon="Search"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="md:hidden">
          <Sheet open={open} onOpenChange={handleOpenChange}>
            <SheetTrigger asChild>
              <Button type="button" variant="outline" className="min-h-11 px-3 gap-2">
                <SlidersHorizontal className="size-4" />
                <span>Filtros</span>
                {activeCount > 0 && (
                  <span className="inline-flex items-center justify-center size-5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold">
                    {activeCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl p-6 max-h-[85dvh] flex flex-col gap-5">
              <SheetHeader>
                <SheetTitle>Filtrar Registos</SheetTitle>
              </SheetHeader>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">{statusLabel}</label>
                <Select
                  value={draftStatus || "ALL"}
                  onValueChange={(val) => setDraftStatus(val === "ALL" ? "" : val)}
                >
                  <SelectTrigger className="w-full min-h-11">
                    <SelectValue placeholder={allLabel} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{allLabel}</SelectItem>
                    {statusOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <SheetFooter className="flex-row gap-3 pt-2">
                <Button type="button" variant="outline" className="flex-1 min-h-11" onClick={handleClear}>
                  Limpar
                </Button>
                <Button type="button" className="flex-1 min-h-11" onClick={handleApply}>
                  Aplicar
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 shrink-0">
        <Select
          value={status || "ALL"}
          onValueChange={(val) => onStatusChange(val === "ALL" ? "" : val)}
        >
          <SelectTrigger className="w-[210px]">
            <SelectValue placeholder={allLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{allLabel}</SelectItem>
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button type="button" variant="ghost" size="sm" onClick={handleClear} className="gap-1.5">
            <X className="size-3.5" />
            <span>Limpar</span>
          </Button>
        )}
      </div>
    </div>
  );
}

