// Статистика есептеу — директор дэшборды үшін.
import { prisma } from "./db";
import { addDays, currentWeekKey } from "./dates";
import type { Role, StatsMember, StatsResponse, WeeklyTrendPoint } from "./types";

const STAFF_ROLES: Role[] = ["vice_principal", "teacher", "staff"];

export async function computeStats(schoolId: string): Promise<StatsResponse> {
  // Қызметкерлер
  const members = await prisma.user.findMany({
    where: { schoolId, role: { in: STAFF_ROLES } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, position: true },
  });

  // Осы мектептің барлық тапсырмалары (тағайындалғаны бар)
  const tasks = await prisma.task.findMany({
    where: { schoolId },
    select: { assignedToId: true, status: true, weekKey: true },
  });

  const byMember = new Map<string, StatsMember>();
  for (const m of members) {
    byMember.set(m.id, {
      userId: m.id,
      name: m.name,
      position: m.position,
      total: 0,
      done: 0,
      in_progress: 0,
      pending: 0,
    });
  }

  for (const t of tasks) {
    if (!t.assignedToId) continue;
    const rec = byMember.get(t.assignedToId);
    if (!rec) continue;
    rec.total++;
    if (t.status === "done") rec.done++;
    else if (t.status === "in_progress") rec.in_progress++;
    else rec.pending++;
  }

  // Соңғы 8 апта тренді
  const cur = currentWeekKey();
  const weeks: string[] = [];
  for (let i = 7; i >= 0; i--) {
    weeks.push(addDays(cur, -i * 7));
  }
  const trend: WeeklyTrendPoint[] = weeks.map((wk) => {
    const inWeek = tasks.filter((t) => t.weekKey === wk);
    const total = inWeek.length;
    const done = inWeek.filter((t) => t.status === "done").length;
    return {
      weekKey: wk,
      total,
      done,
      rate: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  return { members: Array.from(byMember.values()), trend };
}
