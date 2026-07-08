import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";
import { isValidColumn } from "@/lib/board";
import { addDays, isMonday } from "@/lib/dates";

// POST /api/tasks/reorder  body: { weekKey, columns: { columnId: taskId[] } }
export async function POST(req: NextRequest) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  const { user } = auth;

  if (user.role !== "director") return apiError("Рұқсат жоқ", 403);
  if (!user.schoolId) return apiError("Мектеп табылмады", 400);

  const body = await req.json().catch(() => null);
  const weekKey = typeof body?.weekKey === "string" ? body.weekKey : "";
  const columns = body?.columns as Record<string, string[]> | undefined;

  if (!isMonday(weekKey)) return apiError("Апта дұрыс емес", 400);
  if (!columns || typeof columns !== "object") return apiError("columns қажет", 400);

  // Осы аптадағы мектеп тапсырмаларын алдын ала жинаймыз (қауіпсіздік)
  const ownTasks = await prisma.task.findMany({
    where: { schoolId: user.schoolId, weekKey },
    select: { id: true },
  });
  const ownIds = new Set(ownTasks.map((t) => t.id));

  const nextWeek = addDays(weekKey, 7);
  const ops: Promise<unknown>[] = [];

  for (const [columnId, taskIds] of Object.entries(columns)) {
    if (!isValidColumn(columnId) || !Array.isArray(taskIds)) continue;

    taskIds.forEach((taskId, index) => {
      if (!ownIds.has(taskId)) return; // басқа мектеп/апта — өткіземіз

      if (columnId === "next_week") {
        // Келесі аптаға өткізу
        ops.push(
          (async () => {
            const t = await prisma.task.findUnique({ where: { id: taskId } });
            if (!t) return;
            const last = await prisma.task.aggregate({
              where: { schoolId: user.schoolId!, weekKey: nextWeek, columnId: "unassigned" },
              _max: { orderIndex: true },
            });
            await prisma.task.update({
              where: { id: taskId },
              data: {
                weekKey: nextWeek,
                columnId: "unassigned",
                orderIndex: (last._max.orderIndex ?? -1) + 1 + index,
                originWeek: t.originWeek ?? weekKey,
              },
            });
          })()
        );
      } else {
        ops.push(
          prisma.task.update({
            where: { id: taskId },
            data: { columnId, orderIndex: index },
          })
        );
      }
    });
  }

  await Promise.all(ops);
  return json({ ok: true });
}
