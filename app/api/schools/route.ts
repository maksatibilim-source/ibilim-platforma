import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { apiError, json, requireUser } from "@/lib/api";
import type { SchoolDTO } from "@/lib/types";

function toDTO(s: {
  id: string;
  name: string;
  logo: string | null;
  sheetUrl: string | null;
  sheetRange: string | null;
  sheetYearStart: string | null;
  tgBotToken: string | null;
  createdAt: Date;
  users?: { name: string; role: string }[];
  _count?: { users: number };
}): SchoolDTO {
  const director = s.users?.find((u) => u.role === "director");
  return {
    id: s.id,
    name: s.name,
    logo: s.logo,
    sheetUrl: s.sheetUrl,
    sheetRange: s.sheetRange,
    sheetYearStart: s.sheetYearStart,
    tgBotToken: s.tgBotToken,
    createdAt: s.createdAt.toISOString(),
    directorName: director ? director.name : null,
    userCount: s._count?.users ?? s.users?.length ?? 0,
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;

  if (user.role === "admin") {
    const schools = await prisma.school.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        users: { select: { name: true, role: true } },
        _count: { select: { users: true } },
      },
    });
    return json(schools.map(toDTO));
  }

  if (!user.schoolId) return json([]);
  const school = await prisma.school.findUnique({
    where: { id: user.schoolId },
    include: {
      users: { select: { name: true, role: true } },
      _count: { select: { users: true } },
    },
  });
  return json(school ? [toDTO(school)] : []);
}

export async function POST(req: NextRequest) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  if (auth.user.role !== "admin") return apiError("Тек әкімшіге рұқсат", 403);

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const directorName =
    typeof body?.directorName === "string" ? body.directorName.trim() : "";
  const directorUsername =
    typeof body?.directorUsername === "string"
      ? body.directorUsername.trim()
      : "";
  const directorPassword =
    typeof body?.directorPassword === "string" ? body.directorPassword : "";
  const directorPosition =
    typeof body?.directorPosition === "string" ? body.directorPosition.trim() : "";

  if (!name || !directorName || !directorUsername || !directorPassword) {
    return apiError("Барлық өрісті толтырыңыз", 400);
  }
  if (directorPassword.length < 8) {
    return apiError("Пароль кемінде 8 таңба болуы керек", 400);
  }

  const exists = await prisma.user.findUnique({
    where: { username: directorUsername },
  });
  if (exists) return apiError("Мұндай логин бұрыннан бар", 409);

  const passwordHash = await hashPassword(directorPassword);

  const school = await prisma.school.create({
    data: {
      name,
      users: {
        create: {
          name: directorName,
          username: directorUsername,
          passwordHash,
          role: "director",
          position: directorPosition || "Директор",
        },
      },
    },
    include: {
      users: { select: { name: true, role: true } },
      _count: { select: { users: true } },
    },
  });

  return json(toDTO(school), 201);
}
