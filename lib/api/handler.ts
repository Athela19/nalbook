import { connection, NextResponse } from "next/server";
import { AuthError } from "@/lib/auth/errors";
import { apiError } from "./response";

export async function handleApi(handler: () => Promise<NextResponse>) {
  await connection();

  try {
    return await handler();
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.code, error.message, error.status);
    }
    console.error("Permintaan API gagal:", error);
    return apiError("INTERNAL_ERROR", "Terjadi kesalahan pada server.", 500);
  }
}

export function validationError(issues: { path: PropertyKey[]; message: string }[]) {
  return apiError(
    "VALIDATION_ERROR",
    "Data yang dikirim tidak valid.",
    400,
    issues.map((issue) => ({
      field: issue.path.map(String).join("."),
      message: issue.message,
    })),
  );
}
