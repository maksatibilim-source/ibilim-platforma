import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { apiError, json, requireUser } from "@/lib/api";
import type { Role } from "@/lib/types";

const STAFF_ROLES: Role[] = ["vice_principal", "teacher", "staff"];

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return apiError("Қолданушы табылмады", 404);

  // Рұқсат: admin бәрін, директор өз мектебінің қызметкерлерін
  const isAdmin = user.role === "admin";
  const isOwnStaff =
    user.role === "director" &&
    target.schoolId === user.schoolId &&
    STAFF_ROLES.includes(target.role as Role);
  if (!isAdmin && !isOwnStaff) return apiError("Рұқсат жоқ", 403);

  const body = await req.json().catch(() => null);
  if (!body) return apiError("Дұрыс емес сұраныс", 400);

  const data: Record<string, string> = {};

  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }
  if (typeof body.position === "string") {
    data.position = body.position.trim();
  }
  if (typeof body.username === "string" && body.username.trim()) {
    const uname = body.username.trim();
    if (uname !== target.username) {
      const dup = await prisma.user.findUnique({ where: { username: uname } });
      if (dup) return apiError("Мұндай логин бұрыннан бар", 409);
      data.username = uname;
    }
  }
  if (typeof body.password === "string" && body.password.length > 0) {
    if (body.password.length < 8) {
      return apiError("Пароль кемінде 8 таңба болуы керек", 400);
    }
    data.passwordHash = await hashPassword(body.password);
  }
  // Рөлді тек admin өзгертеді (staff рөлдері арасында)
  if (isAdmin && typeof body.role === "string" && STAFF_ROLES.includes(body.role)) {
    data.role = body.role;
  }

  if (Object.keys(data).length === 0) {
    return apiError("Өзгертетін дерек жоқ", 400);
  }

  await prisma.user.update({ where: { id: params.id }, data });
  return json({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  if (params.id === user.id) return apiError("Өзіңізді жоя алмайсыз", 400);

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return json({ ok: true });

  const isAdmin = user.role === "admin";
  const isOwnStaff =
    user.role === "director" &&
    target.schoolId === user.schoolId &&
    STAFF_ROLES.includes(target.role as Role);
  if (!isAdmin && !isOwnStaff) return apiError("Рұқсат жоқ", 403);

  await prisma.user.delete({ where: { id: params.id } }).catch(() => null);
  return json({ ok: true });
}
