"use client";
import type { TaskDTO } from "@/lib/types";
import { COLUMN_LABELS, DAY_COLUMNS } from "@/lib/constants";
import { dayColumnDate, formatDdMmYyyy } from "@/lib/dates";
import { DAY_COLUMN_OFFSET } from "@/lib/constants";
import Modal from "./Modal";

// Мобильде drag орнына — күнге жылжыту тізімі
export default function MoveToDay({
  task,
  onPick,
  onClose,
}: {
  task: TaskDTO;
  onPick: (columnId: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal title="Күнге жылжыту" onClose={onClose}>
      <div className="space-y-2">
        <button
          onClick={() => onPick("unassigned")}
          className="w-full rounded-xl border border-black/10 px-4 py-3 text-left text-sm hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
        >
          {COLUMN_LABELS.unassigned}
        </button>
        {DAY_COLUMNS.map((d) => (
          <button
            key={d.id}
            onClick={() => onPick(d.id)}
            className="flex w-full items-center justify-between rounded-xl border border-black/10 px-4 py-3 text-left text-sm hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
          >
            <span>{d.label}</span>
            <span className="text-xs text-neutral-400">
              {formatDdMmYyyy(dayColumnDate(task.weekKey, DAY_COLUMN_OFFSET[d.id]))}
            </span>
          </button>
        ))}
        <button
          onClick={() => onPick("next_week")}
          className="w-full rounded-xl border border-gold-400/50 px-4 py-3 text-left text-sm text-gold-500 hover:bg-gold-100/50 dark:hover:bg-gold-500/10"
        >
          {COLUMN_LABELS.next_week}
        </button>
      </div>
    </Modal>
  );
}
