import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Building2,
  FolderOpen,
  Home,
  Receipt,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  Briefcase,
  type LucideIcon,
} from "lucide-react";
import { LogoSystem } from "@/components/ui/logo";

interface SidebarProps {
  currentPath?: string;
  className?: string;
}

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

const navigation: NavItem[] = [
  { name: "Dasbor", href: "/dasbor", icon: Home },
  { name: "Klien", href: "/klien", icon: Users },
  { name: "Perusahaan", href: "/perusahaan", icon: Building2 },
  { name: "Engagement", href: "/engagement", icon: Briefcase },
  { name: "Pembukuan", href: "/pembukuan", icon: BookOpen },
  { name: "Pajak", href: "/pajak", icon: Receipt },
  { name: "Laporan", href: "/laporan", icon: BarChart3 },
  { name: "Dokumen", href: "/dokumen", icon: FolderOpen },
  { name: "Pengguna", href: "/pengaturan/pengguna", icon: UserCog },
  { name: "Peran & Izin", href: "/pengaturan/peran", icon: ShieldCheck },
  { name: "Pengaturan", href: "/pengaturan", icon: Settings },
];

function isItemActive(currentPath: string, href: string): boolean {
  if (href === "/dasbor") return currentPath === href;
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

export function Sidebar({ currentPath = "", className = "" }: SidebarProps) {
  return (
    <aside className={`flex flex-col border-r border-zinc-200 bg-white ${className}`}>
      <div className="flex h-16 shrink-0 items-center border-b border-zinc-100 px-6">
        <LogoSystem size="md" />
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-6">
        <nav className="space-y-1" aria-label="Navigasi utama">
          {navigation.map(({ name, href, icon: Icon }) => {
            const isActive = isItemActive(currentPath, href);

            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isActive
                    ? "bg-primary-soft text-primary"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? "text-primary" : "text-zinc-400 group-hover:text-zinc-600"
                  }`}
                  strokeWidth={1.5}
                />
                {name}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}