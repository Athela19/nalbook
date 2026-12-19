"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { MESSAGES } from "@/src/lib/messages";

export default function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError(MESSAGES.COMMON_NETWORK_ERROR);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded-md border border-zinc-300 px-3 py-2 font-normal outline-none focus:border-[#0D1C2E]"
          placeholder="nama@gmail.com"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 pr-20 font-normal outline-none focus:border-[#0D1C2E]"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[#0D1C2E]"
          >
            {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        </div>
      </label>
      <button
        type="submit"
        disabled={pending || !isFormValid}
        aria-label={pending ? "Memproses" : "Masuk"}
        className={`flex h-10 items-center justify-center self-center bg-[#0D1C2E] font-medium text-white transition-all duration-300 ${pending ? "w-10 cursor-wait rounded-full px-0" : "w-full rounded-md px-4"} ${isFormValid && !pending ? "cursor-pointer" : ""} ${!isFormValid && !pending ? "cursor-not-allowed opacity-50" : ""}`}
      >
        {pending ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        ) : (
          "Masuk"
        )}
      </button>
      {error ? (
        <p role="alert" className="text-center text-sm text-[#D92732]">
          {error}
        </p>
      ) : null}
      <p className="text-center text-xs text-zinc-500">
        Akun hanya dibuat oleh admin, silahkan hubungi admin.
      </p>
    </form>
  );
}
