import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE } from "@/lib/auth/constants";

export const instant = false;

export default async function Home() {
  const store = await cookies();
  redirect(store.has(ACCESS_COOKIE) ? "/dasbor" : "/masuk");
}
