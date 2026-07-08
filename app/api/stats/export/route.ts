import { NextRequest } from "next/server";
import * as XLSX from "xlsx";
import { apiError, requireUser } from "@/lib/api";
import { computeStats } from "@/lib/stats";
import { formatWeekRange } from "@/lib/dates";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("response" in auth) return auth.response;
  const { user } = auth;

  if (user.role !== "director" || !user.schoolId) {
    return apiError("Тек директорға рұқсат", 403);
  }

  const stats = await computeStats(user.schoolId);

  // 1-парақ: қызметкерлер
  const memberRows = [
    ["Қызметкер", "Қызметі", "Барлығы", "Орындалды", "Орындалуда", "Күтуде", "Пайыз"],
    ...stats.members.map((m) => [
      m.name,
      m.position,
      m.total,
      m.done,
      m.in_progress,
      m.pending,
      m.total > 0 ? Math.round((m.done / m.total) * 100) : 0,
    ]),
  ];
  const wsMembers = XLSX.utils.aoa_to_sheet(memberRows);

  // 2-парақ: апталық тренд
  const trendRows = [
    ["Апта", "Барлығы", "Орындалды", "Пайыз"],
    ...stats.trend.map((t) => [
      formatWeekRange(t.weekKey),
      t.total,
      t.done,
      t.rate,
    ]),
  ];
  const wsTrend = XLSX.utils.aoa_to_sheet(trendRows);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsMembers, "Қызметкерлер");
  XLSX.utils.book_append_sheet(wb, wsTrend, "Апталық тренд");

  const buf: Buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const body = new Uint8Array(buf);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="ibilim-statistika.xlsx"',
    },
  });
}
