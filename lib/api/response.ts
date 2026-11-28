import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

type ErrorDetail = { field: string; message: string };

export function apiOk(data: unknown, status = 200) {
  return NextResponse.json(
    { data, meta: { request_id: randomUUID() } },
    { status },
  );
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: ErrorDetail[],
) {
  return NextResponse.json(
    {
      error: { code, message, ...(details ? { details } : {}) },
      meta: { request_id: randomUUID() },
    },
    { status },
  );
}
