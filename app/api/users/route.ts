import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { apiError, json, requireUser } from "@/lib/api";
import type { Role, UserDTO } from "@/lib/types";

const STAFF_ROLES: Role[] = ["vice_principal", "teacher", "staff"];

function toDTO(u: {
  id: string;
  name: string;
  username: string;
  role: string;
  position: string;
  schoolId: string | null;
  tgChatId: string | null;
}): UserDTO {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    role: u.role as Role,
    position: u.position,
    schoolId: u.schoolId,
    tgChatId: u.tgChatId,
    hasTgLink: !!u.tgChatId,
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;
  const { searchParams } = new URL(req.url);
  const schoolId = searchParams.get("schoolId");

  if (user.role === "admin") {
    const users = await prisma.user.findMany({
      where: schoolId ? { schoolId } : {},
      orderBy: { createdAt: "asc" },
    });
    return json(users.map(toDTO));
  }

  // Директор — өз мектебінің қызметкерлері
  if (user.role === "director" && user.schoolId) {
    const users = await prisma.user.findMany({
      where: { schoolId: user.schoolId },
      orderBy: { createdAt: "asc" },
    });
    return json(users.map(toDTO));
  }

  return json([]);
}

export async function POST(req: NextRequest) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const position = typeof body?.position === "string" ? body.position.trim() : "";
  const role = body?.role as Role;

  if (!name || !username || !password) {
    return apiError("Аты, логин және пароль қажет", 400);
  }
  if (password.length < 8) {
    return apiError("Пароль кемінде 8 таңба болуы керек", 400);
  }
  if (!STAFF_ROLES.includes(role)) {
    return apiError("Рөл қате", 400);
  }

  let schoolId: string;
  if (user.role === "director") {
    if (!user.schoolId) return apiError("Мектеп табылмады", 400);
    schoolId = user.schoolId;
  } else if (user.role === "admin") {
    schoolId = typeof body?.schoolId === "string" ? body.schoolId : "";
    if (!schoolId) return apiError("Мектеп таңдаңыз", 400);
  } else {
    return apiError("Рұқсат жоқ", 403);
  }

  const exists = await prisma.user.findUnique({ where: { username } });
  if (exists) return apiError("Мұндай логин бұрыннан бар", 409);

  const passwordHash = await hashPassword(password);
  const created = await prisma.user.create({
    data: { name, username, passwordHash, role, position, schoolId },
  });

  return json(toDTO(created), 201);
}
