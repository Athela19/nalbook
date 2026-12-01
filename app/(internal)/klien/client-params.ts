export const CLIENT_PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

export type ClientStatusFilter = "active" | "archived" | "all";
export type ClientTypeFilter = "" | "corporate" | "individual";
export type ClientSortKey = "name" | "client_code" | "client_type" | "status";
export type ClientDensity = "compact" | "comfortable";
export type ClientColumnKey = "client_type" | "npwp" | "consultant";
export type AssignedFilter = "" | "none";

export type ClientQuery = {
  q: string;
  type: ClientTypeFilter;
  status: ClientStatusFilter;
  assigned: AssignedFilter;
  sort: ClientSortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
  density: ClientDensity;
  hidden: ClientColumnKey[];
};

export type ClientColumn = {
  key: "client_code" | "name" | "client_type" | "npwp" | "consultant" | "status";
  label: string;
  sortable?: ClientSortKey;
  optional?: boolean;
  hideBelow?: "md" | "lg";
};

export const CLIENT_COLUMNS: ClientColumn[] = [
  { key: "client_code", label: "Kode klien", sortable: "client_code" },
  { key: "name", label: "Nama klien", sortable: "name" },
  { key: "client_type", label: "Jenis", sortable: "client_type", hideBelow: "md", optional: true },
  { key: "npwp", label: "NPWP", hideBelow: "lg", optional: true },
  { key: "consultant", label: "Konsultan", hideBelow: "lg", optional: true },
  { key: "status", label: "Status", sortable: "status" },
];

const SORT_KEYS = new Set<string>(CLIENT_COLUMNS.map((column) => column.sortable).filter(Boolean) as string[]);
const OPTIONAL_KEYS = new Set<string>(
  CLIENT_COLUMNS.filter((column) => column.optional).map((column) => column.key),
);

type ParamSource = { get(name: string): string | null };

export const DEFAULT_CLIENT_QUERY: ClientQuery = {
  q: "",
  type: "",
  status: "active",
  assigned: "",
  sort: "name",
  dir: "asc",
  page: 1,
  pageSize: CLIENT_PAGE_SIZE_OPTIONS[0],
  density: "compact",
  hidden: [],
};

function positiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseClientQuery(source: ParamSource): ClientQuery {
  const sort = source.get("sort") ?? "name";
  const pageSize = positiveInt(source.get("pageSize"), CLIENT_PAGE_SIZE_OPTIONS[0]);
  const type = source.get("type");
  const status = source.get("status");

  return {
    q: (source.get("q") ?? "").trim(),
    type: type === "corporate" || type === "individual" ? type : "",
    status: status === "archived" || status === "all" ? status : "active",
    assigned: source.get("assigned") === "none" ? "none" : "",
    sort: SORT_KEYS.has(sort) ? (sort as ClientSortKey) : "name",
    dir: source.get("dir") === "desc" ? "desc" : "asc",
    page: positiveInt(source.get("page"), 1),
    pageSize: (CLIENT_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)
      ? pageSize
      : CLIENT_PAGE_SIZE_OPTIONS[0],
    density: source.get("density") === "comfortable" ? "comfortable" : "compact",
    hidden: (source.get("cols") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter((value) => OPTIONAL_KEYS.has(value)) as ClientColumnKey[],
  };
}

export function clientQueryToSearch(query: ClientQuery): string {
  const params = new URLSearchParams();

  if (query.q) params.set("q", query.q);
  if (query.type) params.set("type", query.type);
  if (query.status !== "active") params.set("status", query.status);
  if (query.assigned) params.set("assigned", query.assigned);
  if (query.sort !== "name") params.set("sort", query.sort);
  if (query.dir !== "asc") params.set("dir", query.dir);
  if (query.page > 1) params.set("page", String(query.page));
  if (query.pageSize !== CLIENT_PAGE_SIZE_OPTIONS[0]) {
    params.set("pageSize", String(query.pageSize));
  }
  if (query.density === "comfortable") params.set("density", "comfortable");
  if (query.hidden.length > 0) params.set("cols", query.hidden.join(","));

  return params.toString();
}

export function clientQueryToApiParams(query: ClientQuery): URLSearchParams {
  const params = new URLSearchParams({
    page: String(query.page),
    page_size: String(query.pageSize),
    status: query.status,
    sort: query.sort,
    order: query.dir,
  });

  if (query.q) params.set("q", query.q);
  if (query.type) params.set("client_type", query.type);
  if (query.assigned) params.set("assigned", query.assigned);

  return params;
}

export function hasClientFilters(query: ClientQuery): boolean {
  return (
    query.q.length > 0 ||
    query.type.length > 0 ||
    query.status !== "active" ||
    query.assigned.length > 0
  );
}
