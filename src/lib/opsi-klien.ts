export interface OpsiKlien {
  id: string;
  nama: string;
}

export async function ambilOpsiKlien(
  signal?: AbortSignal,
): Promise<OpsiKlien[]> {
  const options: OpsiKlien[] = [];
  let nextPage = 1;
  let pages = 1;
  while (nextPage <= pages) {
    const params = new URLSearchParams({
      sort: "nama",
      dir: "asc",
      page: String(nextPage),
      pageSize: "50",
    });
    const response = await fetch(`/api/klien?${params}`, { signal });
    const data = await response.json().catch(() => null);
    if (!data?.ok) {
      break;
    }
    options.push(
      ...data.data.rows
        .filter((row: OpsiKlien & { aktif: boolean }) => row.aktif)
        .map((row: OpsiKlien) => ({ id: row.id, nama: row.nama })),
    );
    pages = data.data.totalPages;
    nextPage += 1;
  }
  return options;
}
