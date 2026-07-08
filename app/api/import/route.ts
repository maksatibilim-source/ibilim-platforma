import { NextRequest } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";
import { apiError, json, requireUser } from "@/lib/api";
import { fetchSheetTasks, parseCsv, rowsToTasks } from "@/lib/sheets";
import { isValidDateKey } from "@/lib/dates";
import type { ImportedTask } from "@/lib/sheets";

export const runtime = "nodejs";

// Тапсырмаларды идемпотентті түрде жазу — (weekKey+title) бар болса қоспайды
async function persist(
  schoolId: string,
  tasks: ImportedTask[]
): Promise<{ added: number; skipped: number }> {
  let added = 0;
  let skipped = 0;

  // Осы мектептің бар тапсырмаларын жинау
  const existing = await prisma.task.findMany({
    where: { schoolId },
    select: { weekKey: true, title: true },
  });
  const seen = new Set(existing.map((t) => `${t.weekKey}||${t.title}`));

  for (const t of tasks) {
    const key = `${t.weekKey}||${t.title}`;
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    const last = await prisma.task.aggregate({
      where: { schoolId, weekKey: t.weekKey, columnId: "unassigned" },
      _max: { orderIndex: true },
    });
    await prisma.task.create({
      data: {
        schoolId,
        title: t.title,
        weekKey: t.weekKey,
        columnId: "unassigned",
        orderIndex: (last._max.orderIndex ?? -1) + 1,
        originWeek: t.weekKey,
      },
    });
    added++;
  }
  return { added, skipped };
}

export async function POST(req: NextRequest) {
  const auth = await requireUser(req, { mutation: true });
  if ("response" in auth) return auth.response;
  if (auth.user.role !== "admin") return apiError("Тек әкімшіге рұқсат", 403);

  const contentType = req.headers.get("content-type") || "";

  // ── Файлдан импорт (multipart) ──
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const schoolId = String(form.get("schoolId") || "");
    const file = form.get("file");
    if (!schoolId) return apiError("Мектеп таңдаңыз", 400);
    if (!(file instanceof File)) return apiError("Файл қажет", 400);

    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!school) return apiError("Мектеп табылмады", 404);

    const yearStart =
      (typeof form.get("yearStart") === "string" && String(form.get("yearStart"))) ||
      school.sheetYearStart ||
      "";
    if (!isValidDateKey(yearStart)) {
      return apiError("Оқу жылының басын көрсетіңіз (YYYY-MM-DD)", 400);
    }

    const buf = Buffer.from(await file.arrayBuffer());
    let rows: string[][];
    if (file.name.toLowerCase().endsWith(".csv")) {
      rows = parseCsv(buf.toString("utf-8"));
    } else {
      const wb = XLSX.read(buf, { type: "buffer" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json<string[]>(sheet, {
        header: 1,
        raw: false,
        defval: "",
      }) as string[][];
    }
    const tasks = rowsToTasks(rows, yearStart);
    const result = await persist(schoolId, tasks);
    return json(result);
  }

  // ── Sheets сілтемесінен импорт (JSON) ──
  const body = await req.json().catch(() => null);
  const schoolId = typeof body?.schoolId === "string" ? body.schoolId : "";
  if (!schoolId) return apiError("Мектеп таңдаңыз", 400);

  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  if (!school) return apiError("Мектеп табылмады", 404);
  if (!school.sheetUrl) return apiError("Sheets сілтемесі орнатылмаған", 400);
  if (!school.sheetYearStart || !isValidDateKey(school.sheetYearStart)) {
    return apiError("Оқу жылының басы орнатылмаған", 400);
  }

  let tasks: ImportedTask[];
  try {
    tasks = await fetchSheetTasks(
      school.sheetUrl,
      school.sheetRange,
      school.sheetYearStart
    );
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "Импорт қатесі", 400);
  }

  const result = await persist(schoolId, tasks);
  return json(result);
}
