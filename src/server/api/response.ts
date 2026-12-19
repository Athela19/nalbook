import { NextResponse } from "next/server";
import { MESSAGES, type MessageKey } from "@/src/lib/messages";

export function apiOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(
  code: MessageKey,
  status: number,
  message?: string,
): NextResponse {
  return NextResponse.json(
    { ok: false, code, message: message ?? MESSAGES[code] },
    { status },
  );
}
