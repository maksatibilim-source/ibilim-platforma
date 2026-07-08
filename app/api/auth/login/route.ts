import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import {
  createSession,
  purgeExpiredSessions,
  verifyPassword,
} from "@/lib/auth";
import {
  clearAttempts,
  isRateLimited,
  recordFailedAttempt,
} from "@/lib/rateLimit";
import { apiError, checkOrigin, getIp, json } from "@/lib/api";

export async function POST(req: NextRequest) {
  if (!checkOrigin(req)) return apiError("Тыйым салынған сұраныс көзі", 403);

  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!username || !password) {
    return apiError("Логин мен пароль қажет", 400);
  }

  if (await isRateLimited(username)) {
    return apiError("Тым көп әрекет. 15 минуттан кейін қайталаңыз", 429);
  }

  const user = await prisma.user.findUnique({ where: { username } });
  const ok = user && (await verifyPassword(password, user.passwordHash));

  if (!user || !ok) {
    await recordFailedAttempt(username, getIp(req));
    return apiError("Логин немесе пароль қате", 401);
  }

  await clearAttempts(username);
  await purgeExpiredSessions();
  await createSession(user.id);

  return json({
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    position: user.position,
    schoolId: user.schoolId,
    tgChatId: user.tgChatId,
  });
}
