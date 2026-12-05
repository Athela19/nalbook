export const USER_PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

export type UserStatusFilter = "all" | "active" | "inactive" | "locked";
export type UserSortKey = "name" | "role" | "status" | "lastLogin";
export type UserColumnKey = "role" | "lastLogin";
export type UserDensity = "compact" | "comfortable";

export type UserQuery = {
  q: string;
  status: UserStatusFilter;
  sort: UserSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
  density: UserDensity;
  hidden: UserColumnKey[];
};

type ParamSource = { get(name: string): string | null };

const STATUSES = new Set<string>(["all", "active", "inactive", "locked"]);
const SORT_KEYS = new Set<string>(["name", "role", "status", "lastLogin"]);
const OPTIONAL_KEYS = new Set<string>(["role", "lastLogin"]);

function positiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseUserQuery(source: ParamSource): UserQuery {
  const status = source.get("status") ?? "all";
  const sort = source.get("sort") ?? "name";
  const pageSize = positiveInt(source.get("pageSize"), USER_PAGE_SIZE_OPTIONS[0]);

  return {
    q: (source.get("q") ?? "").trim(),
    status: STATUSES.has(status) ? (status as UserStatusFilter) : "all",
    sort: SORT_KEYS.has(sort) ? (sort as UserSortKey) : "name",
    dir: source.get("dir") === "desc" ? "desc" : "asc",
    page: positiveInt(source.get("page"), 1),
    pageSize: (USER_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)
      ? pageSize
      : USER_PAGE_SIZE_OPTIONS[0],
    density: source.get("density") === "comfortable" ? "comfortable" : "compact",
    hidden: (source.get("cols") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter((value) => OPTIONAL_KEYS.has(value)) as UserColumnKey[],
  };
}

export function userQueryToSearch(query: UserQuery): string {
  const params = new URLSearchParams();

  if (query.q) params.set("q", query.q);
  if (query.status !== "all") params.set("status", query.status);
  if (query.sort !== "name") params.set("sort", query.sort);
  if (query.dir !== "asc") params.set("dir", query.dir);
  if (query.page > 1) params.set("page", String(query.page));
  if (query.pageSize !== USER_PAGE_SIZE_OPTIONS[0]) {
    params.set("pageSize", String(query.pageSize));
  }
  if (query.density === "comfortable") params.set("density", "comfortable");
  if (query.hidden.length > 0) params.set("cols", query.hidden.join(","));

  return params.toString();
}

export function hasUserFilters(query: UserQuery): boolean {
  return query.q.length > 0 || query.status !== "all";
}
