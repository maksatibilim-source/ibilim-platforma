"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/lib/client";
import type { StatsResponse } from "@/lib/types";
import { formatWeekRange } from "@/lib/dates";
import TrendChart from "./TrendChart";

export default function TeamDashboard() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<StatsResponse>("/api/stats")
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
    );
  }
  if (!stats) return null;

  const totals = stats.members.reduce(
    (acc, m) => {
      acc.total += m.total;
      acc.done += m.done;
      return acc;
    },
    { total: 0, done: 0 }
  );
  const overallRate =
    totals.total > 0 ? Math.round((totals.done / totals.total) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Команда статистикасы</h1>
          <p className="text-sm text-neutral-500">
            Жалпы орындалу: {overallRate}%
          </p>
        </div>
        <a href="/api/stats/export" className="btn-primary">
          <Download size={18} />
          <span className="hidden sm:inline">Excel-ге жүктеу</span>
        </a>
      </div>

      {/* Тренд графигі */}
      <div className="card mb-4 p-5">
        <div className="mb-3 text-sm font-semibold">
          Соңғы 8 апта — орындалу пайызы
        </div>
        <TrendChart trend={stats.trend} />
      </div>

      {/* Қызметкерлер кестесі */}
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/5 text-left text-neutral-500 dark:border-white/5">
              <th className="px-4 py-3 font-medium">Қызметкер</th>
              <th className="px-3 py-3 text-center font-medium">Барлығы</th>
              <th className="px-3 py-3 text-center font-medium">Орындалды</th>
              <th className="px-3 py-3 text-center font-medium">Орындалуда</th>
              <th className="px-3 py-3 text-center font-medium">Күтуде</th>
              <th className="px-4 py-3 text-center font-medium">Пайыз</th>
            </tr>
          </thead>
          <tbody>
            {stats.members.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-neutral-400">
                  Қызметкер жоқ
                </td>
              </tr>
            )}
            {stats.members.map((m) => {
              const rate =
                m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
              return (
                <tr
                  key={m.userId}
                  className="border-b border-black/5 last:border-0 dark:border-white/5"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium">{m.name}</div>
                    <div className="text-xs text-neutral-400">{m.position}</div>
                  </td>
                  <td className="px-3 py-3 text-center">{m.total}</td>
                  <td className="px-3 py-3 text-center text-brand-700 dark:text-brand-100">
                    {m.done}
                  </td>
                  <td className="px-3 py-3 text-center text-gold-500">
                    {m.in_progress}
                  </td>
                  <td className="px-3 py-3 text-center text-neutral-500">
                    {m.pending}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-2 w-16 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-xs">{rate}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-2 px-1 text-xs text-neutral-400">
        Тренд аптасы: {formatWeekRange(stats.trend[0]?.weekKey || "")} —{" "}
        {formatWeekRange(stats.trend[stats.trend.length - 1]?.weekKey || "")}
      </div>
    </div>
  );
}
