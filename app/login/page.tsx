"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MESSAGES } from "@/src/lib/messages";
import Button from "@/src/components/ui/Button";
import Form from "@/src/components/ui/Form";
import { TextField } from "@/src/components/ui/TextField";
import PasswordField from "@/src/components/ui/PasswordField";
import FormMessage from "@/src/components/ui/FormMessage";

function safeNext(): string {
  const raw = new URLSearchParams(window.location.search).get("next");
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

export default function LoginPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormValid = isEmailValid && password.length > 0;

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setPending(false);
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await fetch("/api/auth/me");
        if (!cancelled && me.ok) {
          router.replace(safeNext());
          return;
        }
        const refreshed = await fetch("/api/auth/refresh", { method: "POST" });
        if (!cancelled && refreshed.ok) {
          router.replace(safeNext());
        }
      } catch {
        return;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !isFormValid) {
      return;
    }
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;
      if (!response.ok) {
        setError(data?.message ?? MESSAGES.COMMON_LOGIN_FAILED);
        setPending(false);
        return;
      }
      router.replace(safeNext());
      router.refresh();
    } catch {
      setError(MESSAGES.COMMON_NETWORK_ERROR);
      setPending(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-inverse p-6 shadow-sm">
        <h1 className="mb-6 text-center text-xl font-semibold text-primary">
          Masuk
        </h1>
        <Form onSubmit={onSubmit}>
          <TextField
            label="Email"
            requiredMark={false}
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@gmail.com"
          />
          <PasswordField
            label="Password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
          />
          <Button type="submit" block loading={pending} disabled={!isFormValid}>
            Masuk
          </Button>
          {error ? <FormMessage text={error} /> : null}
          <p className="text-center text-xs text-zinc-500">
            Akun hanya dibuat oleh admin, silahkan hubungi admin.
          </p>
        </Form>
      </div>
    </main>
  );
}
