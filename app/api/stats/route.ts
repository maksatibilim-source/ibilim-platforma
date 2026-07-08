import { NextRequest } from "next/server";
import { apiError, json, requireUser } from "@/lib/api";
import { computeStats } from "@/lib/stats";

export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;

  if (user.role !== "director" || !user.schoolId) {
    return apiError("Тек директорға рұқсат", 403);
  }

  const stats = await computeStats(user.schoolId);
  return json(stats);
}
