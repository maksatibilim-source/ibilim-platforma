import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";
import { isValidColumn, toTaskDTO } from "@/lib/board";
import { isMonday } from "@/lib/dates";
import { DAY_COLUMN_OFFSET } from "@/lib/constants";
import { notifyTaskAssigned } from "@/lib/telegram";
import type { Recurrence, TaskType } from "@/lib/types";

const DEADLINE_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const { searchParams } = new URL(req.url);
  const weekKey = searchParams.get("weekKey");
  if (!weekKey || !isMonday(weekKey)) {
    return apiError("weekKey дұрыс емес (дүйсенбі, YYYY-MM-DD)", 400);
  }
  if (!user.schoolId) return json([]);

  const where: Record<string, unknown> = { schoolId: user.schoolId, weekKey };
  // Қызметкер — тек өзіне бекітілген тапсырмалар
  if (user.role !== "director") {
    where.assignedToId = user.id;
  }

  const tasks = await prisma.task.findMany({
    where,
    orderBy: [{ columnId: "asc" }, { orderIndex: "asc" }],
    include: {
      assignedTo: { select: { id: true, name: true } as never },
      _count: { select: { comments: true } },
    },
  });

  return json(tasks.map((t) => toTaskDTO(t as never)));
}

export async function POST(req: NextRequest) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  if (!user.schoolId) return apiError("Мектеп табылмады", 400);
  if (user.role === "admin") return apiError("Әкімшіге рұқсат жоқ", 403);

  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const weekKey = typeof body?.weekKey === "string" ? body.weekKey : "";
  const type: TaskType = body?.type === "major" ? "major" : "minor";
  const columnId = typeof body?.columnId === "string" ? body.columnId : "unassigned";
  const recurrence: Recurrence = body?.recurrence === "weekly" ? "weekly" : "none";
  let deadline: string | null = null;
  if (typeof body?.deadline === "string" && body.deadline) {
    if (!DEADLINE_RE.test(body.deadline)) return apiError("Мерзім HH:mm форматында", 400);
    deadline = body.deadline;
  }

  if (!title) return apiError("Тапсырма атауын жазыңыз", 400);
  if (!isMonday(weekKey)) return apiError("Апта дұрыс емес", 400);
  if (!isValidColumn(columnId)) return apiError("Баған дұрыс емес", 400);

  // Тағайындау
  let assignedToId: string | null = null;
  if (user.role === "director") {
    assignedToId =
      typeof body?.assignedToId === "string" && body.assignedToId
        ? body.assignedToId
        : null;
  } else {
    // Қызметкер тек өзіне
    assignedToId = user.id;
  }

  // Тағайындалған адам сол мектепте ме?
  if (assignedToId) {
    const assignee = await prisma.user.findUnique({ where: { id: assignedToId } });
    if (!assignee || assignee.schoolId !== user.schoolId) {
      return apiError("Тағайындалатын қызметкер табылмады", 400);
    }
  }

  // Бағандағы соңғы orderIndex
  const last = await prisma.task.aggregate({
    where: { schoolId: user.schoolId, weekKey, columnId },
    _max: { orderIndex: true },
  });
  const orderIndex = (last._max.orderIndex ?? -1) + 1;

  const created = await prisma.task.create({
    data: {
      schoolId: user.schoolId,
      title,
      type,
      status: "pending",
      weekKey,
      columnId,
      orderIndex,
      deadline,
      recurrence,
      assignedToId,
      originWeek: weekKey,
    },
    include: {
      assignedTo: { select: { id: true, name: true } as never },
      _count: { select: { comments: true } },
    },
  });

  // Telegram хабарлама (басқа адамға бекітілсе)
  if (assignedToId && assignedToId !== user.id) {
    const [school, assignee] = await Promise.all([
      prisma.school.findUnique({ where: { id: user.schoolId } }),
      prisma.user.findUnique({ where: { id: assignedToId } }),
    ]);
    const offset =
      columnId in DAY_COLUMN_OFFSET ? DAY_COLUMN_OFFSET[columnId] : null;
    await notifyTaskAssigned(
      school?.tgBotToken ?? null,
      assignee?.tgChatId ?? null,
      title,
      weekKey,
      offset,
      deadline
    );
  }

  return json(toTaskDTO(created as never), 201);
}
