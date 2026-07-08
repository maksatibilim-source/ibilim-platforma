// Логин rate limit — 15 минутта бір username-ге 5 сәтсіз әрекет.
import { prisma } from "./db";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

// true қайтарса — блокталған (тым көп әрекет)
export async function isRateLimited(username: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS);
  const count = await prisma.loginAttempt.count({
    where: { username, createdAt: { gte: since } },
  });
  return count >= MAX_ATTEMPTS;
}

export async function recordFailedAttempt(username: string, ip: string): Promise<void> {
  await prisma.loginAttempt.create({ data: { username, ip } });
}

// Сәтті логин — осы username бойынша сәтсіз жазбаларды тазалау
export async function clearAttempts(username: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { username } });
}
