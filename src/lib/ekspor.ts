import { ukuranChunkImpor } from "./impor";

export const ukuranChunkEkspor = ukuranChunkImpor;

export function susunCsv(header: string[], baris: string[][]): string {
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
  return [
    header.join(","),
    ...baris.map((row) => row.map(escape).join(",")),
  ].join("\n");
}

export function unduhCsv(
  namaFile: string,
  header: string[],
  baris: string[][],
): void {
  const blob = new Blob([susunCsv(header, baris)], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = namaFile;
  link.click();
  URL.revokeObjectURL(url);
}
