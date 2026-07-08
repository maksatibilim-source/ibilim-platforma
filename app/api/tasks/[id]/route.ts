import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";
import { isValidColumn, toTaskDTO } from "@/lib/board";
import { addDays } from "@/lib/dates";
import { DAY_COLUMN_OFFSET } from "@/lib/constants";
import { notifyMarkedDone, notifyTaskAssigned } from "@/lib/telegram";
import type { Recurrence, TaskStatus, TaskType } from "@/lib/types";

const DEADLINE_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const STATUSES: TaskStatus[] = ["pending", "in_progress", "done"];

// Апта сайын қайталанатын тапсырманың келесі апталық көшірмесін жасау (идемпотентті)
async function ensureWeeklyClone(task: {
  schoolId: string;
  title: string;
  type: string;
  columnId: string;
  weekKey: string;
  deadline: string | null;
  assignedToId: string | null;
}) {
  const nextWeek = addDays(task.weekKey, 7);
  const existing = await prisma.task.findFirst({
    where: {
      schoolId: task.schoolId,
      weekKey: nextWeek,
      title: task.title,
      assignedToId: task.assignedToId,
    },
  });
  if (existing) return; // бұрыннан бар — идемпотентті

  const last = await prisma.task.aggregate({
    where: { schoolId: task.schoolId, weekKey: nextWeek, columnId: task.columnId },
    _max: { orderIndex: true },
  });
  await prisma.task.create({
    data: {
      schoolId: task.schoolId,
      title: task.title,
      type: task.type,
      status: "pending",
      weekKey: nextWeek,
      columnId: task.columnId,
      orderIndex: (last._max.orderIndex ?? -1) + 1,
      deadline: task.deadline,
      recurrence: "weekly",
      assignedToId: task.assignedToId,
      originWeek: nextWeek,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const task = await prisma.task.findUnique({ where: { id: params.id } });
  if (!task || task.schoolId !== user.schoolId) {
    return apiError("Тапсырма табылмады", 404);
  }

  const isDirector = user.role === "director";
  const isAssignee = task.assignedToId === user.id;
  if (!isDirector && !isAssignee) return apiError("Рұқсат жоқ", 403);

  const body = await req.json().catch(() => null);
  if (!body) return apiError("Дұрыс емес сұраныс", 400);

  const data: Record<string, unknown> = {};

  // Статус — директор да, орындаушы да
  if (typeof body.status === "string") {
    if (!STATUSES.includes(body.status as TaskStatus)) {
      return apiError("Статус қате", 400);
    }
    data.status = body.status;
  }

  // Қалған өрістер — тек директор
  if (isDirector) {
    if (typeof body.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (body.type === "major" || body.type === "minor") {
      data.type = body.type as TaskType;
    }
    if (body.recurrence === "weekly" || body.recurrence === "none") {
      data.recurrence = body.recurrence as Recurrence;
    }
    if ("deadline" in body) {
      if (body.deadline === null || body.deadline === "") data.deadline = null;
      else if (typeof body.deadline === "string" && DEADLINE_RE.test(body.deadline)) {
        data.deadline = body.deadline;
      } else return apiError("Мерзім HH:mm форматында", 400);
    }
    if ("assignedToId" in body) {
      const aid = body.assignedToId;
      if (aid === null || aid === "") data.assignedToId = null;
      else if (typeof aid === "string") {
        const assignee = await prisma.user.findUnique({ where: { id: aid } });
        if (!assignee || assignee.schoolId !== user.schoolId) {
          return apiError("Қызметкер табылмады", 400);
        }
        data.assignedToId = aid;
      }
    }
    if (typeof body.columnId === "string") {
      if (!isValidColumn(body.columnId)) return apiError("Баған қате", 400);
      if (body.columnId === "next_week") {
        // Келесі аптаға өткізу
        const nextWeek = addDays(task.weekKey, 7);
        data.weekKey = nextWeek;
        data.columnId = "unassigned";
        if (!task.originWeek) data.originWeek = task.weekKey;
        const last = await prisma.task.aggregate({
          where: { schoolId: task.schoolId, weekKey: nextWeek, columnId: "unassigned" },
          _max: { orderIndex: true },
        });
        data.orderIndex = (last._max.orderIndex ?? -1) + 1;
      } else {
        data.columnId = body.columnId;
      }
    }
  }

  if (Object.keys(data).length === 0) {
    return apiError("Өзгертетін дерек жоқ", 400);
  }

  const updated = await prisma.task.update({
    where: { id: params.id },
    data,
    include: {
      assignedTo: { select: { id: true, name: true } as never },
      _count: { select: { comments: true } },
    },
  });

  const becameDone = data.status === "done" && task.status !== "done";

  // Апта сайынғы көшірме
  if (becameDone && updated.recurrence === "weekly") {
    await ensureWeeklyClone(updated);
  }

  // Telegram хабарламалары
  const school = await prisma.school.findUnique({ where: { id: task.schoolId } });
  const token = school?.tgBotToken ?? null;

  // Қызметкер орындалды деп белгіледі → директорларға
  if (becameDone && !isDirector) {
    const directors = await prisma.user.findMany({
      where: { schoolId: task.schoolId, role: "director", tgChatId: { not: null } },
    });
    for (const d of directors) {
      await notifyMarkedDone(token, d.tgChatId, updated.title, user.name);
    }
  }

  // Директор жаңа адамға бекітті → сол адамға
  if (isDirector && "assignedToId" in data && data.assignedToId && data.assignedToId !== task.assignedToId) {
    const assignee = await prisma.user.findUnique({
      where: { id: data.assignedToId as string },
    });
    const col = (data.columnId as string) ?? task.columnId;
    const offset = col in DAY_COLUMN_OFFSET ? DAY_COLUMN_OFFSET[col] : null;
    await notifyTaskAssigned(
      token,
      assignee?.tgChatId ?? null,
      updated.title,
      updated.weekKey,
      offset,
      updated.deadline
    );
  }

  return json(toTaskDTO(updated as never));
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const task = await prisma.task.findUnique({ where: { id: params.id } });
  if (!task || task.schoolId !== user.schoolId) return json({ ok: true });

  // Директор ғана өшіре алады
  if (user.role !== "director") return apiError("Рұқсат жоқ", 403);

  await prisma.task.delete({ where: { id: params.id } }).catch(() => null);
  return json({ ok: true });
}
