import { randomUUID } from "node:crypto";
import { isIP } from "node:net";

export function requestMeta(headers: { get(name: string): string | null }) {
  const forwarded = headers.get("x-forwarded-for");
  const candidate =
    forwarded?.split(",")[0]?.trim() || headers.get("x-real-ip") || null;
  const ip = candidate && isIP(candidate) ? candidate : null;
  return {
    ip,
    userAgent: headers.get("user-agent"),
    requestId: headers.get("x-request-id") || randomUUID(),
  };
}
