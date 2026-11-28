import { NextResponse } from "next/server";
import { logout } from "@/lib/auth/session";
import { clearAuthCookies, readAuthCookies } from "@/lib/auth/cookies";
import { requestMeta } from "@/lib/auth/request";

export async function POST(request: Request) {
  const { accessToken, refreshToken } = await readAuthCookies();
  if (accessToken || refreshToken) {
    await logout({ accessToken, refreshToken, ...requestMeta(request.headers) });
  }
  await clearAuthCookies();
  return new NextResponse(null, { status: 204 });
}
