import type { Metadata } from "next";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AppShell } from "@/components/layout/appshell";
import { requirePermission } from "@/lib/auth/current";
import { getClientSummary, listClients } from "@/lib/clients/clients";
import { ClientManager } from "./client-manager";
import { parseClientQuery } from "./client-params";

export const instant = false;

export const metadata: Metadata = {
  title: "Klien — nalbook",
  description: "Kelola data klien dan perusahaan.",
};

export default async function KlienPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePermission("client.read");
  const params = new URLSearchParams();
  const raw = await searchParams;

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
  }

  const query = parseClientQuery(params);
  const initial = await listClients(user.id, user.organizationId, user.permissions, {
    page: query.page,
    pageSize: query.pageSize,
    q: query.q || undefined,
    clientType: query.type || undefined,
    status: query.status,
    assigned: query.assigned || undefined,
    sort: query.sort,
    order: query.dir,
  });
  const summary = await getClientSummary(user.id, user.organizationId, user.permissions);

  return (
    <AppShell
      currentPath="/klien"
      userName={user.name}
      userEmail={user.email}
      roles={user.roles}
    >
      <SessionRefresher />
      <div className="h-full">
        <ClientManager
          canWrite={user.permissions.includes("client.write")}
          canAssign={user.permissions.includes("client.assign")}
          initialClients={initial.data}
          initialMeta={initial.meta}
          initialSummary={summary}
          initialQuery={query}
        />
      </div>
    </AppShell>
  );
}
