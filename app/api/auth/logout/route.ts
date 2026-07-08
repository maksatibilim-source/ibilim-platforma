import { NextRequest } from "next/server";
import { destroySession } from "@/lib/auth";
import { apiError, checkOrigin, json } from "@/lib/api";

export async function POST(req: NextRequest) {
  if (!checkOrigin(req)) return apiError("Тыйым салынған сұраныс көзі", 403);
  await destroySession();
  return json({ ok: true });
}
