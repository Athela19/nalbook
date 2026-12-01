import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

type ErrorDetail = { field: string; message: string };

export function apiOk<T>(data: T, status = 200, meta?: { request_id?: string }) {
  return NextResponse.json(
    { data, meta: { request_id: meta?.request_id ?? randomUUID() } },
    { status },
  );
}

export function apiList<T>(data: T, meta: { request_id?: string; page?: number; page_size?: number; total?: number; summary?: unknown } = {}) {
  return NextResponse.json(
    { data, meta: { request_id: meta.request_id ?? randomUUID(), ...meta } },
    { status: 200 },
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