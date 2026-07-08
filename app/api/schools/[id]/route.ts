import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";
import { isValidDateKey } from "@/lib/dates";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;
  const schoolId = params.id;

  // Директор — тек өз мектебі
  const isAdmin = user.role === "admin";
  const isOwnDirector = user.role === "director" && user.schoolId === schoolId;
  if (!isAdmin && !isOwnDirector) {
    return apiError("Рұқсат жоқ", 403);
  }

  const body = await req.json().catch(() => null);
  if (!body) return apiError("Дұрыс емес сұраныс", 400);

  const data: Record<string, string | null> = {};

  // Admin ғана мектеп атын өзгертеді
  if (isAdmin && typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }
  // Логотип, Sheets параметрлері, tg токені — admin да, директор да
  if ("logo" in body) {
    const logo = body.logo;
    if (logo === null) data.logo = null;
    else if (typeof logo === "string") {
      if (logo.length > 210_000) return apiError("Логотип тым үлкен", 400);
      data.logo = logo;
    }
  }
  if ("sheetUrl" in body) {
    data.sheetUrl = typeof body.sheetUrl === "string" ? body.sheetUrl.trim() || null : null;
  }
  if ("sheetRange" in body) {
    data.sheetRange =
      typeof body.sheetRange === "string" ? body.sheetRange.trim() || null : null;
  }
  if ("sheetYearStart" in body) {
    const ys = body.sheetYearStart;
    if (ys === null || ys === "") data.sheetYearStart = null;
    else if (typeof ys === "string" && isValidDateKey(ys)) data.sheetYearStart = ys;
    else return apiError("Жыл басы қате форматта (YYYY-MM-DD)", 400);
  }
  if ("tgBotToken" in body) {
    data.tgBotToken =
      typeof body.tgBotToken === "string" ? body.tgBotToken.trim() || null : null;
  }

  if (Object.keys(data).length === 0) {
    return apiError("Өзгертетін дерек жоқ", 400);
  }

  const updated = await prisma.school.update({
    where: { id: schoolId },
    data,
  });

  return json({ ok: true, id: updated.id });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  if (auth.user.role !== "admin") return apiError("Тек әкімшіге рұқсат", 403);

  await prisma.school.delete({ where: { id: params.id } }).catch(() => null);
  return json({ ok: true });
}
