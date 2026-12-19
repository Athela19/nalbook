"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function SessionRefresher() {
  const router = useRouter();
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) {
      return;
    }
    attempted.current = true;

    void (async () => {
      try {
        const response = await fetch("/api/auth/refresh", {
          method: "POST",
        });
        router.replace(response.ok ? "/" : "/login");
        router.refresh();
      } catch {
        router.replace("/login");
      }
    })();
  }, [router]);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <p className="text-sm text-zinc-500">Memperbarui sesi…</p>
    </main>
  );
}
