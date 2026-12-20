"use client";

import { useEffect, useState } from "react";
import { SelectDropdown } from "@/src/components/ui/SelectDropdown";
import AkunSection from "../klien/AkunSection";

interface KlienOption {
  id: string;
  nama: string;
}

export default function CoaList() {
  const [klienOptions, setKlienOptions] = useState<KlienOption[]>([]);
  const [klienId, setKlienId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const options: KlienOption[] = [];
        let page = 1;
        let totalPages = 1;
        while (page <= totalPages) {
          const params = new URLSearchParams({
            sort: "nama",
            dir: "asc",
            page: String(page),
            pageSize: "50",
          });
          const response = await fetch(`/api/klien?${params}`, {
            signal: controller.signal,
          });
          const data = await response.json().catch(() => null);
          if (!data?.ok) {
            break;
          }
          options.push(
            ...data.data.rows.map((row: KlienOption) => ({
              id: row.id,
              nama: row.nama,
            })),
          );
          totalPages = data.data.totalPages;
          page += 1;
        }
        if (!controller.signal.aborted) {
          setKlienOptions(options);
        }
      } catch {
        if (!controller.signal.aborted) {
          setKlienOptions([]);
        }
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  return (
    <>
      <h1 className="text-2xl font-semibold text-primary">COA</h1>

      <div className="w-80">
        <SelectDropdown
          label="Klien"
          name="klienId"
          required
          value={klienId}
          onChange={(event) => setKlienId(event.target.value)}
          placeholder="Pilih klien"
          options={klienOptions.map((option) => ({
            value: option.id,
            label: option.nama,
          }))}
        />
      </div>

      {klienId ? (
        <AkunSection key={klienId} klienId={klienId} />
      ) : (
        <p className="text-sm text-zinc-500">Pilih klien terlebih dahulu.</p>
      )}
    </>
  );
}
