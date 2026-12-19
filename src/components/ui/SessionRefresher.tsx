"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const REFRESH_INTERVAL_MS = 14 * 60 * 1000;

export default function SessionRefresher({
  needsRefresh,
}: {
  needsRefresh: boolean;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const lastRefreshAt = useRef(0);

  useEffect(() => {
    lastRefreshAt.current = Date.now();

    if (!needsRefresh) {
      return;
    }
    if (busy.current) {
      return;
    }
    busy.current = true;

    void (async () => {
      try {
        const response = await fetch("/api/auth/refresh", { method: "POST" });
        if (response.ok) {
          window.location.reload();
        } else {
          router.replace("/login");
        }
      } catch {
        router.replace("/login");
      }
    })();
  }, [needsRefresh, router]);

  useEffect(() => {
    if (needsRefresh) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const refresh = async () => {
      if (busy.current) {
        return;
      }
      busy.current = true;
      let sessionDead = false;
      try {
        const response = await fetch("/api/auth/refresh", { method: "POST" });
        if (!response.ok) {
          sessionDead = true;
        } else {
          lastRefreshAt.current = Date.now();
        }
      } catch {
        sessionDead = false;
      }
      busy.current = false;
      if (sessionDead) {
        router.replace("/login");
        return;
      }
      if (!cancelled) {
        timer = setTimeout(refresh, REFRESH_INTERVAL_MS);
      }
    };

    const onFocus = () => {
      if (Date.now() - lastRefreshAt.current >= REFRESH_INTERVAL_MS) {
        void refresh();
      }
    };

    timer = setTimeout(refresh, REFRESH_INTERVAL_MS);
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [needsRefresh, router]);

  if (!needsRefresh) {
    return null;
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <p className="text-sm text-zinc-500">Memperbarui sesi…</p>
    </main>
  );
}
