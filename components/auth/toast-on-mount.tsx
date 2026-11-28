"use client";

import { useEffect, useRef } from "react";
import { useToast, type AlertTone } from "@/components/ui/alert";

export function ToastOnMount({
  message,
  tone = "success",
}: {
  message: string;
  tone?: AlertTone;
}) {
  const { showToast } = useToast();
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    showToast(message, tone);
  }, [message, tone, showToast]);

  return null;
}
