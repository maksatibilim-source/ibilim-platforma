"use client";
// Клиент жағындағы fetch көмекшісі — JSON, қателерді бірыңғай өңдеу.

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: string,
  url: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const msg = (data && data.error) || "Белгісіз қате";
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const api = {
  get: <T>(url: string) => request<T>("GET", url),
  post: <T>(url: string, body?: unknown) => request<T>("POST", url, body),
  patch: <T>(url: string, body?: unknown) => request<T>("PATCH", url, body),
  delete: <T>(url: string, body?: unknown) => request<T>("DELETE", url, body),
};

// Файлды multipart арқылы жүктеу
export async function uploadFile<T>(
  url: string,
  formData: FormData
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    body: formData,
    credentials: "same-origin",
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError((data && data.error) || "Жүктеу қатесі", res.status);
  }
  return data as T;
}
