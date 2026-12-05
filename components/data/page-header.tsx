"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";

export function DataPageHeader({
  title,
  description,
  meta,
  refreshing = false,
  refreshLabel = "Muat ulang",
  onRefresh,
  primaryAction,
  back,
}: {
  title: string;
  description?: string;
  meta?: string;
  refreshing?: boolean;
  refreshLabel?: string;
  onRefresh?: () => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
    disabled?: boolean;
  };
  back?: { href: string; label: string };
}) {
  const PrimaryIcon = primaryAction?.icon;

  return (
    <header className="border-b border-zinc-200 px-6 py-4">
      {back ? (
        <Link
          href={back.href}
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{title}</h1>
          {description ? <p className="mt-1 text-sm text-zinc-600">{description}</p> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {meta ? (
            <span className="mr-1 hidden text-xs text-zinc-500 sm:inline">{meta}</span>
          ) : null}
          {onRefresh ? (
            <IconButton
              icon={RefreshCw}
              label={refreshLabel}
              iconClassName={refreshing ? "animate-spin" : ""}
              onClick={onRefresh}
            />
          ) : null}
          {primaryAction ? (
            <Button
              size="xs"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
            >
              {PrimaryIcon ? <PrimaryIcon className="h-3.5 w-3.5" strokeWidth={2} /> : null}
              {primaryAction.label}
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
