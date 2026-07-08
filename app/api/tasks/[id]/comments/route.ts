import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";
import { notifyComment } from "@/lib/telegram";
import type { CommentDTO } from "@/lib/types";

function toDTO(c: {
  id: string;
  text: string;
  authorId: string;
  author: { name: string };
  createdAt: Date;
}): CommentDTO {
  return {
    id: c.id,
    text: c.text,
    authorId: c.authorId,
    authorName: c.author.name,
    createdAt: c.createdAt.toISOString(),
  };
}

async function loadTaskFor(userSchoolId: string | null, taskId: string) {
  if (!userSchoolId) return null;
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task || task.schoolId !== userSchoolId) return null;
  return task;
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const task = await loadTaskFor(user.schoolId, params.id);
  if (!task) return apiError("Тапсырма табылмады", 404);
  // Орындаушы тек өз тапсырмасын
  if (user.role !== "director" && task.assignedToId !== user.id) {
    return apiError("Рұқсат жоқ", 403);
  }

  const comments = await prisma.comment.findMany({
    where: { taskId: params.id },
    orderBy: { createdAt: "asc" },
    include: { author: { select: { name: true } } },
  });
  return json(comments.map(toDTO));
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const task = await loadTaskFor(user.schoolId, params.id);
  if (!task) return apiError("Тапсырма табылмады", 404);
  if (user.role !== "director" && task.assignedToId !== user.id) {
    return apiError("Рұқсат жоқ", 403);
  }

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) return apiError("Пікір бос болмауы керек", 400);

  const created = await prisma.comment.create({
    data: { taskId: params.id, authorId: user.id, text },
    include: { author: { select: { name: true } } },
  });

  // Telegram: авторға емес, екінші тарапқа
  const school = await prisma.school.findUnique({ where: { id: task.schoolId } });
  const token = school?.tgBotToken ?? null;

  // Егер орындаушы жазса → директорларға; директор жазса → орындаушыға
  if (user.role === "director") {
    if (task.assignedToId && task.assignedToId !== user.id) {
      const assignee = await prisma.user.findUnique({ where: { id: task.assignedToId } });
      await notifyComment(token, assignee?.tgChatId ?? null, task.title, user.name, text);
    }
  } else {
    const directors = await prisma.user.findMany({
      where: { schoolId: task.schoolId, role: "director", tgChatId: { not: null } },
    });
    for (const d of directors) {
      await notifyComment(token, d.tgChatId, task.title, user.name, text);
    }
  }

  return json(toDTO(created), 201);
}
