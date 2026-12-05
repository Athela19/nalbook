"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_INTERVAL = 20 * 60 * 1000;

export function SessionRefresher() {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const response = await fetch("/api/v1/auth/refresh", {
          method: "POST",
          credentials: "same-origin",
        });

        if (!response.ok) {
          router.replace("/masuk?expired=1");
          return;
        }

        const body = (await response.json().catch(() => null)) as
          | { data?: { mfaRequired?: boolean } }
          | null;

        if (body?.data?.mfaRequired) {
          router.replace("/masuk/verifikasi");
        }
      } catch {
        router.replace("/masuk?expired=1");
      }
    }, REFRESH_INTERVAL);

    return () => clearInterval(timer);
  }, [router]);

  return null;
}
