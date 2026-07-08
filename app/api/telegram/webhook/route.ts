import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { json } from "@/lib/api";
import { sendLinkConfirmation } from "@/lib/telegram";

export const runtime = "nodejs";

// Telegram webhook — /start CODE келгенде chat_id-ді сақтайды
export async function POST(req: NextRequest) {
  const update = await req.json().catch(() => null);
  const message = update?.message;
  const text: string = message?.text || "";
  const chatId = message?.chat?.id;

  if (!text || !chatId) return json({ ok: true });

  const match = text.trim().match(/^\/start\s+([A-Za-z0-9]{4,10})$/);
  if (!match) return json({ ok: true });

  const code = match[1].toUpperCase();
  const user = await prisma.user.findFirst({ where: { tgLinkCode: code } });
  if (!user) return json({ ok: true });

  await prisma.user.update({
    where: { id: user.id },
    data: { tgChatId: String(chatId), tgLinkCode: null },
  });

  // Растау хабарын жіберу (мектеп ботының токенімен)
  if (user.schoolId) {
    const school = await prisma.school.findUnique({ where: { id: user.schoolId } });
    if (school?.tgBotToken) {
      await sendLinkConfirmation(school.tgBotToken, String(chatId));
    }
  }

  return json({ ok: true });
}
