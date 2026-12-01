export const PERMISSION_GROUPS = [
  {
    label: "Akun",
    items: [
      { code: "auth.me", label: "Melihat profil sendiri" },
      { code: "auth.logout", label: "Keluar dari sesi" },
    ],
  },
  {
    label: "Pengguna dan peran",
    items: [
      { code: "user.manage", label: "Mengelola pengguna" },
      { code: "role.manage", label: "Mengelola peran dan izin" },
      { code: "audit.read", label: "Melihat audit log" },
    ],
  },
  {
    label: "Klien dan penugasan",
    items: [
      { code: "client.read", label: "Melihat klien" },
      { code: "client.write", label: "Mengelola klien" },
      { code: "client.assign", label: "Menugaskan / mencabut konsultan" },
      { code: "client.scope.all", label: "Melihat seluruh klien organisasi" },
      { code: "engagement.read", label: "Melihat engagement" },
      { code: "engagement.write", label: "Mengelola engagement" },
      { code: "document.read", label: "Melihat dokumen" },
      { code: "document.write", label: "Mengelola dokumen" },
    ],
  },
  {
    label: "Pembukuan",
    items: [
      { code: "accounting.read", label: "Melihat pembukuan" },
      { code: "accounting.write", label: "Mengelola pembukuan" },
    ],
  },
  {
    label: "Pajak",
    items: [
      { code: "tax.read", label: "Melihat data pajak" },
      { code: "tax.write", label: "Mengelola data pajak" },
      { code: "tax.approve", label: "Menyetujui data pajak" },
    ],
  },
  {
    label: "Laporan",
    items: [
      { code: "report.read", label: "Melihat laporan" },
      { code: "report.approve", label: "Menyetujui laporan" },
    ],
  },
] as const;

export type PermissionCode =
  (typeof PERMISSION_GROUPS)[number]["items"][number]["code"];

export const PERMISSION_CODES = PERMISSION_GROUPS.flatMap((group) =>
  group.items.map((item) => item.code),
);

const PERMISSION_LABELS = new Map<string, string>(
  PERMISSION_GROUPS.flatMap((group) =>
    group.items.map((item) => [item.code, item.label] as const),
  ),
);

export function isPermissionCode(value: string): value is PermissionCode {
  return (PERMISSION_CODES as readonly string[]).includes(value);
}

export function permissionLabel(code: string) {
  return PERMISSION_LABELS.get(code) ?? code;
}
