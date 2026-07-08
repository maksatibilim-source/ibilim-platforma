"use client";
import type { WeeklyTrendPoint } from "@/lib/types";
import { formatDayMonth } from "@/lib/dates";

// Қарапайым SVG bar+line график (8 нүкте) — сыртқы кітапхана жоқ
export default function TrendChart({ trend }: { trend: WeeklyTrendPoint[] }) {
  const W = 640;
  const H = 180;
  const padX = 28;
  const padY = 20;
  const innerW = W - padX * 2;
  const innerH = H - padY * 2;
  const n = trend.length;
  const step = n > 1 ? innerW / (n - 1) : 0;
  const barW = Math.min(34, (step || innerW) * 0.5);

  const x = (i: number) => padX + i * step;
  const y = (rate: number) => padY + innerH - (rate / 100) * innerH;

  const linePoints = trend.map((t, i) => `${x(i)},${y(t.rate)}`).join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full min-w-[520px]"
        role="img"
        aria-label="Апталық орындалу трендінің графигі"
      >
        {/* Тор сызықтары */}
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line
              x1={padX}
              x2={W - padX}
              y1={y(g)}
              y2={y(g)}
              className="stroke-black/10 dark:stroke-white/10"
              strokeWidth={1}
            />
            <text
              x={padX - 6}
              y={y(g) + 3}
              textAnchor="end"
              className="fill-neutral-400 text-[9px]"
            >
              {g}
            </text>
          </g>
        ))}

        {/* Бағандар */}
        {trend.map((t, i) => (
          <rect
            key={i}
            x={x(i) - barW / 2}
            y={y(t.rate)}
            width={barW}
            height={padY + innerH - y(t.rate)}
            rx={4}
            className="fill-brand-600/25"
          />
        ))}

        {/* Сызық */}
        <polyline
          points={linePoints}
          fill="none"
          className="stroke-brand-700 dark:stroke-brand-100"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Нүктелер + белгілер */}
        {trend.map((t, i) => (
          <g key={i}>
            <circle
              cx={x(i)}
              cy={y(t.rate)}
              r={3.5}
              className="fill-brand-700 dark:fill-brand-100"
            />
            <text
              x={x(i)}
              y={y(t.rate) - 8}
              textAnchor="middle"
              className="fill-neutral-500 text-[9px] dark:fill-neutral-300"
            >
              {t.rate}%
            </text>
            <text
              x={x(i)}
              y={H - 4}
              textAnchor="middle"
              className="fill-neutral-400 text-[8px]"
            >
              {formatDayMonth(t.weekKey)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
