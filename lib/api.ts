// Сервер жағындағы API көмекшілері — авторизация, Origin тексерісі, жауаптар.
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "./auth";
import type { SessionUser } from "./types";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// CSRF қорғанысы: мутациялық сұраныстарда Origin өз доменмен сәйкес болуы керек
export function checkOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // кейбір клиенттер origin жібермейді (мыс. Telegram)
  const host = req.headers.get("host");
  const appUrl = process.env.APP_URL;

  try {
    const originHost = new URL(origin).host;
    if (host && originHost === host) return true;
    if (appUrl && originHost === new URL(appUrl).host) return true;
  } catch {
    return false;
  }
  return false;
}

// Мутациялық route үшін ортақ гвард: аутентификация + Origin
export async function requireUser(
  req: NextRequest,
  opts: { mutation?: boolean } = {}
): Promise<{ user: SessionUser } | { response: NextResponse }> {
  if (opts.mutation && !checkOrigin(req)) {
    return { response: apiError("Тыйым салынған сұраныс көзі", 403) };
  }
  const user = await getCurrentUser();
  if (!user) {
    return { response: apiError("Авторизация қажет", 401) };
  }
  return { user };
}

export function getIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "";
}
