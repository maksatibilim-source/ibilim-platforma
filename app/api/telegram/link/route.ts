import { NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";

// Қолданушыға тіркеу коды генерациялау
export async function POST(req: NextRequest) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  // 6 таңбалы код (оқуға оңай)
  const code = randomBytes(4).toString("hex").toUpperCase().slice(0, 6);

  await prisma.user.update({
    where: { id: user.id },
    data: { tgLinkCode: code },
  });

  // Бот username-і болса, қолданушыға сілтеме көрсету үшін мектеп токенін тексереміз
  const school = user.schoolId
    ? await prisma.school.findUnique({ where: { id: user.schoolId } })
    : null;

  return json({ code, hasBot: !!school?.tgBotToken });
}
