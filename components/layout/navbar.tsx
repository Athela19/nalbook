"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, User } from "lucide-react";
import { logoutAction } from "@/app/actions/logout";

interface NavbarProps {
  userName?: string;
  userEmail?: string;
  roles?: string[];
  className?: string;
}

const roleLabels: Record<string, string> = {
  super_admin: "Super Admin",
  director_partner: "Director / Partner",
  tax_manager: "Tax Manager",
  tax_consultant: "Tax Consultant",
  accounting_staff: "Accounting Staff",
  reviewer: "Reviewer",
  finance_staff: "Finance Staff",
  auditor: "Auditor",
};

function getInitials(name?: string, email?: string): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);

  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase(); // Muhamad Syarif -> MS
  }
  if (words.length === 1) {
    return words[0][0].toUpperCase();
  }
  return (email?.[0] ?? "?").toUpperCase();
}

export function Navbar({ userName, userEmail, roles = [], className = "" }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const initials = getInitials(userName, userEmail);
  const roleText = roles.map((r) => roleLabels[r] ?? r).join(", ");

  return (
    <header
      className={`flex h-16 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-4 sm:px-6 ${className}`}
    >
      <div className="flex items-center gap-4" />

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white">
            {initials}
          </div>

          <div className="hidden flex-col text-left sm:flex">
            <span className="text-sm font-medium leading-tight text-zinc-900">
              {userName ?? userEmail}
            </span>
            {roleText && (
              <span className="text-xs leading-tight text-zinc-400">{roleText}</span>
            )}
          </div>

          <ChevronDown
            className={`hidden h-4 w-4 text-zinc-400 transition-transform sm:block ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg"
          >
            <div className="border-b border-zinc-100 px-4 py-3 sm:hidden">
              <p className="truncate text-sm font-medium text-zinc-900">{userName}</p>
              {userEmail && <p className="truncate text-xs text-zinc-500">{userEmail}</p>}
              {roleText && <p className="mt-0.5 text-xs text-zinc-400">{roleText}</p>}
            </div>

            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100"
            >
              <User className="h-4 w-4" />
              Profile
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </form>
          </div>
        )}
      </div>
    </header>
  );
}