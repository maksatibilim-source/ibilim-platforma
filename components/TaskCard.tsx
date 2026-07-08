"use client";
import { useState } from "react";
import {
  AlarmClock,
  CalendarClock,
  Check,
  MessageSquare,
  MoreHorizontal,
  Repeat,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import type { TaskDTO } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/constants";
import { isDeadlinePassed } from "@/lib/dates";

export default function TaskCard({
  task,
  isDirector,
  showDayMove,
  onOpen,
  onToggleDone,
  onToggleRecurrence,
  onMoveToDay,
  onDelete,
  dragHandle,
}: {
  task: TaskDTO;
  isDirector: boolean;
  showDayMove?: boolean;
  onOpen: (t: TaskDTO) => void;
  onToggleDone: (t: TaskDTO) => void;
  onToggleRecurrence?: (t: TaskDTO) => void;
  onMoveToDay?: (t: TaskDTO) => void;
  onDelete?: (t: TaskDTO) => void;
  dragHandle?: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const done = task.status === "done";
  const carriedOver = !!task.originWeek && task.originWeek < task.weekKey;
  const overdue =
    !!task.deadline && !done && isDeadlinePassed(task.weekKey, task.deadline);

  return (
    <div
      className={`card card-hover relative overflow-hidden p-3 ${
        overdue ? "border-danger/50" : ""
      }`}
    >
      {task.type === "major" && (
        <span className="absolute inset-y-0 left-0 w-[3px] bg-gold-400" />
      )}

      <div className="flex items-start gap-2 pl-1">
        <button
          onClick={() => onToggleDone(task)}
          aria-label="Орындалды"
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
            done
              ? "border-brand-700 bg-brand-700 text-white"
              : "border-black/20 hover:border-brand-600 dark:border-white/25"
          }`}
        >
          {done && <Check size={14} />}
        </button>

        <button
          onClick={() => onOpen(task)}
          className="min-w-0 flex-1 text-left"
        >
          <div
            className={`text-sm font-medium leading-snug ${
              done ? "text-neutral-400 line-through" : ""
            }`}
          >
            {task.title}
          </div>
        </button>

        {isDirector && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              onBlur={() => setTimeout(() => setMenuOpen(false), 150)}
              aria-label="Мәзір"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5"
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-8 z-20 w-52 overflow-hidden rounded-xl border border-black/10 bg-white py-1 text-sm shadow-lg dark:border-white/10 dark:bg-[#18241d]">
                <button
                  className="menu-item"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onOpen(task);
                    setMenuOpen(false);
                  }}
                >
                  <UserIcon size={15} /> Толығырақ / бекіту / мерзім
                </button>
                {onToggleRecurrence && (
                  <button
                    className="menu-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onToggleRecurrence(task);
                      setMenuOpen(false);
                    }}
                  >
                    <Repeat size={15} />
                    {task.recurrence === "weekly"
                      ? "Қайталауды өшіру"
                      : "Апта сайын қайтала"}
                  </button>
                )}
                {showDayMove && onMoveToDay && (
                  <button
                    className="menu-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onMoveToDay(task);
                      setMenuOpen(false);
                    }}
                  >
                    <CalendarClock size={15} /> Күнге жылжыту
                  </button>
                )}
                {onDelete && (
                  <button
                    className="menu-item text-danger"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onDelete(task);
                      setMenuOpen(false);
                    }}
                  >
                    <Trash2 size={15} /> Өшіру
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {dragHandle}
      </div>

      {/* Бейджлер */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-1">
        <span
          className={`badge ${
            done
              ? "bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100"
              : task.status === "in_progress"
              ? "bg-gold-100 text-gold-500 dark:bg-gold-500/15 dark:text-gold-400"
              : "bg-neutral-100 text-neutral-500 dark:bg-white/10 dark:text-neutral-300"
          }`}
        >
          {STATUS_LABELS[task.status]}
        </span>

        {task.type === "major" && (
          <span className="badge bg-gold-100 text-gold-500 dark:bg-gold-500/15 dark:text-gold-400">
            Маңызды
          </span>
        )}

        {task.recurrence === "weekly" && (
          <span className="badge bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-100">
            <Repeat size={11} /> Апта сайын
          </span>
        )}

        {task.deadline && (
          <span
            className={`badge ${
              overdue
                ? "bg-red-100 text-danger dark:bg-red-950/40"
                : "bg-neutral-100 text-neutral-500 dark:bg-white/10 dark:text-neutral-300"
            }`}
          >
            <AlarmClock size={11} /> {task.deadline}
          </span>
        )}

        {overdue && (
          <span className="badge bg-red-100 text-danger dark:bg-red-950/40">
            Мерзімі өтті
          </span>
        )}

        {carriedOver && (
          <span className="badge bg-gold-100 text-gold-500 dark:bg-gold-500/15 dark:text-gold-400">
            Өткен аптадан
          </span>
        )}

        {isDirector && task.assignedToName && (
          <span className="badge bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-100">
            <UserIcon size={11} /> {task.assignedToName}
          </span>
        )}

        {task.commentsCount > 0 && (
          <span className="badge bg-neutral-100 text-neutral-500 dark:bg-white/10 dark:text-neutral-300">
            <MessageSquare size={11} /> {task.commentsCount}
          </span>
        )}
      </div>
    </div>
  );
}
