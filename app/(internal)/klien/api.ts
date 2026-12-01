export type ApiResult<T> = {
  ok: boolean;
  data?: T;
  meta?: {
    page?: number;
    page_size?: number;
    total?: number;
    summary?: ClientSummary;
  };
  message?: string;
  fieldErrors?: Record<string, string>;
};

export type ClientSummary = {
  total: number;
  active: number;
  archived: number;
  unassigned: number;
};

type ApiErrorBody = {
  error?: {
    message?: string;
    details?: { field: string; message: string }[];
  };
};

export async function apiCall<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const body = (await response.json().catch(() => null)) as
    | { data?: T; meta?: ApiResult<T>["meta"]; error?: ApiErrorBody["error"] }
    | null;

  if (!response.ok) {
    const fieldErrors: Record<string, string> = {};
    for (const detail of body?.error?.details ?? []) {
      if (!fieldErrors[detail.field]) fieldErrors[detail.field] = detail.message;
    }
    return {
      ok: false,
      message: body?.error?.message ?? "Terjadi kesalahan. Coba lagi.",
      fieldErrors,
    };
  }

  return { ok: true, data: body?.data, meta: body?.meta };
}
