"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBook,
  FiCalendar,
  FiCheckSquare,
  FiCompass,
  FiEye,
  FiFileText,
  FiGrid,
  FiHome,
  FiLayers,
  FiList,
  FiLogOut,
  FiPackage,
  FiPercent,
  FiSettings,
  FiShield,
  FiShoppingCart,
  FiUsers,
} from "react-icons/fi";
import type { SessionUser } from "@/src/server/auth/service";
import Button from "@/src/components/ui/Button";

export default function AppSidebar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutPending, setLogoutPending] = useState(false);

  async function onLogout() {
    setLogoutPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
    } finally {
      router.replace("/login");
      router.refresh();
      setLogoutPending(false);
    }
  }

  if (!user) {
    return null;
  }

  const items = [
    { href: "/", label: "Beranda", icon: <FiHome size={18} /> },
    { href: "/klien", label: "Klien", icon: <FiUsers size={18} /> },
    { href: "/periode", label: "Periode Buku", icon: <FiCalendar size={18} /> },
    { href: "/coa", label: "COA", icon: <FiList size={18} /> },
    {
      href: "/baris-laporan",
      label: "Baris Laporan",
      icon: <FiGrid size={18} />,
    },
    { href: "/tarif", label: "Tarif Pajak", icon: <FiSettings size={18} /> },
    { href: "/buku-kas-bank", label: "Buku Kas & Bank", icon: <FiBook size={18} /> },
    {
      href: "/penjualan-pembelian",
      label: "Penjualan & Pembelian",
      icon: <FiShoppingCart size={18} />,
    },
    {
      href: "/neraca-lajur",
      label: "Neraca Lajur & Penyesuaian",
      icon: <FiLayers size={18} />,
    },
    { href: "/aset-tetap", label: "Aset Tetap", icon: <FiPackage size={18} /> },
    { href: "/pajak", label: "Pajak Bulanan", icon: <FiPercent size={18} /> },
    {
      href: "/laporan",
      label: "Laporan Keuangan",
      icon: <FiFileText size={18} />,
    },
    { href: "/spt", label: "SPT Tahunan", icon: <FiCheckSquare size={18} /> },
    {
      href: "/layanan",
      label: "Penyelesaian Layanan",
      icon: <FiCompass size={18} />,
    },
    { href: "/tax-planning", label: "Tax Planning", icon: <FiShield size={18} /> },
    { href: "/review", label: "Review & Audit", icon: <FiEye size={18} /> },
  ];

  return (
    <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col bg-primary text-inverse md:w-64">
      <Link href="/" className="flex items-center justify-center p-6">
        <span className="hidden text-2xl font-bold text-inverse md:inline">
          nalbook
        </span>
        <span className="text-2xl font-bold text-inverse md:hidden">P</span>
      </Link>
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-center gap-3 rounded-md px-3 py-2 text-sm font-medium md:justify-start ${active ? "bg-inverse/10 text-inverse" : "text-inverse/70 hover:bg-inverse/10 hover:text-inverse"}`}
            >
              {item.icon}
              <span className="hidden md:inline">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="flex shrink-0 flex-col gap-3 border-t border-inverse/10 p-4">
        <div className="hidden min-w-0 md:block">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-inverse/60">{user.email}</p>
        </div>
        <Button
          type="button"
          variant="primary"
          block
          loading={logoutPending}
          onClick={onLogout}
          ariaLabel="Keluar"
          className="border border-inverse"
        >
          <FiLogOut size={16} />
          <span className="hidden md:inline">Keluar</span>
        </Button>
      </div>
    </aside>
  );
}
