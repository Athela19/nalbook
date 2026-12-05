export const ROLE_PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

export type RoleUsageFilter = "all" | "used" | "unused" | "no_permissions";
export type RoleSortKey = "name" | "code" | "permissions" | "users";
export type RoleColumnKey = "code" | "permissions" | "users";
export type RoleDensity = "compact" | "comfortable";

export type RoleQuery = {
  q: string;
  usage: RoleUsageFilter;
  sort: RoleSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
  density: RoleDensity;
  hidden: RoleColumnKey[];
};

type ParamSource = { get(name: string): string | null };

const USAGES = new Set<string>(["all", "used", "unused", "no_permissions"]);
const SORT_KEYS = new Set<string>(["name", "code", "permissions", "users"]);
const OPTIONAL_KEYS = new Set<string>(["code", "permissions", "users"]);

function positiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseRoleQuery(source: ParamSource): RoleQuery {
  const usage = source.get("usage") ?? "all";
  const sort = source.get("sort") ?? "name";
  const pageSize = positiveInt(source.get("pageSize"), ROLE_PAGE_SIZE_OPTIONS[0]);

  return {
    q: (source.get("q") ?? "").trim(),
    usage: USAGES.has(usage) ? (usage as RoleUsageFilter) : "all",
    sort: SORT_KEYS.has(sort) ? (sort as RoleSortKey) : "name",
    dir: source.get("dir") === "desc" ? "desc" : "asc",
    page: positiveInt(source.get("page"), 1),
    pageSize: (ROLE_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)
      ? pageSize
      : ROLE_PAGE_SIZE_OPTIONS[0],
    density: source.get("density") === "comfortable" ? "comfortable" : "compact",
    hidden: (source.get("cols") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter((value) => OPTIONAL_KEYS.has(value)) as RoleColumnKey[],
  };
}

export function roleQueryToSearch(query: RoleQuery): string {
  const params = new URLSearchParams();

  if (query.q) params.set("q", query.q);
  if (query.usage !== "all") params.set("usage", query.usage);
  if (query.sort !== "name") params.set("sort", query.sort);
  if (query.dir !== "asc") params.set("dir", query.dir);
  if (query.page > 1) params.set("page", String(query.page));
  if (query.pageSize !== ROLE_PAGE_SIZE_OPTIONS[0]) {
    params.set("pageSize", String(query.pageSize));
  }
  if (query.density === "comfortable") params.set("density", "comfortable");
  if (query.hidden.length > 0) params.set("cols", query.hidden.join(","));

  return params.toString();
}

export function hasRoleFilters(query: RoleQuery): boolean {
  return query.q.length > 0 || query.usage !== "all";
}
