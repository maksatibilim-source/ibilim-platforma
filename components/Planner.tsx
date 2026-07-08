"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import { ChevronLeft, ChevronRight, GripVertical, Plus } from "lucide-react";
import { api } from "@/lib/client";
import type { ColumnId, SessionUser, TaskDTO, UserDTO } from "@/lib/types";
import {
  COLUMN_LABELS,
  DAY_COLUMNS,
  DAY_COLUMN_OFFSET,
} from "@/lib/constants";
import {
  addDays,
  currentWeekKey,
  dayColumnDate,
  formatDdMmYyyy,
  formatWeekRange,
} from "@/lib/dates";
import TaskCard from "./TaskCard";
import TaskDetailModal from "./TaskDetailModal";
import AddTaskModal from "./AddTaskModal";
import MoveToDay from "./MoveToDay";

const BOARD_COLUMNS: ColumnId[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
];

export default function Planner({
  user,
  staff,
}: {
  user: SessionUser;
  staff: UserDTO[];
}) {
  const isDirector = user.role === "director";
  const [weekKey, setWeekKey] = useState(() => currentWeekKey());
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const [detail, setDetail] = useState<TaskDTO | null>(null);
  const [adding, setAdding] = useState<string | null>(null); // columnId
  const [moving, setMoving] = useState<TaskDTO | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<TaskDTO[]>(`/api/tasks?weekKey=${weekKey}`)
      .then(setTasks)
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  }, [weekKey]);

  useEffect(() => {
    load();
  }, [load]);

  const grouped = useMemo(() => {
    const map: Record<string, TaskDTO[]> = {
      unassigned: [],
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      next_week: [],
    };
    for (const t of tasks) {
      (map[t.columnId] ?? map.unassigned).push(t);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => a.orderIndex - b.orderIndex);
    }
    return map;
  }, [tasks]);

  // ── Тапсырма өзгерістері ──
  function upsert(t: TaskDTO) {
    setTasks((prev) => {
      const idx = prev.findIndex((x) => x.id === t.id);
      if (idx === -1) return [...prev, t];
      const copy = [...prev];
      copy[idx] = t;
      return copy;
    });
  }
  function removeTask(id: string) {
    setTasks((prev) => prev.filter((x) => x.id !== id));
  }

  async function toggleDone(t: TaskDTO) {
    const next = t.status === "done" ? "pending" : "done";
    upsert({ ...t, status: next });
    try {
      const updated = await api.patch<TaskDTO>(`/api/tasks/${t.id}`, {
        status: next,
      });
      upsert(updated);
      if (next === "done" && t.recurrence === "weekly") load(); // көшірме пайда болуы мүмкін
    } catch {
      load();
    }
  }

  async function toggleRecurrence(t: TaskDTO) {
    const next = t.recurrence === "weekly" ? "none" : "weekly";
    upsert({ ...t, recurrence: next });
    try {
      await api.patch(`/api/tasks/${t.id}`, { recurrence: next });
    } catch {
      load();
    }
  }

  async function moveToColumn(t: TaskDTO, columnId: string) {
    setMoving(null);
    if (columnId === "next_week") {
      try {
        await api.patch(`/api/tasks/${t.id}`, { columnId: "next_week" });
      } finally {
        load();
      }
      return;
    }
    upsert({ ...t, columnId: columnId as ColumnId });
    try {
      await api.patch(`/api/tasks/${t.id}`, { columnId });
    } catch {
      load();
    }
  }

  async function onDragEnd(result: DropResult) {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    )
      return;

    // Оптимистік қайта реттеу
    const next: Record<string, TaskDTO[]> = {};
    for (const k of Object.keys(grouped)) next[k] = [...grouped[k]];
    const [moved] = next[source.droppableId].splice(source.index, 1);
    if (!moved) return;
    moved.columnId = destination.droppableId as ColumnId;
    next[destination.droppableId].splice(destination.index, 0, moved);

    const flat: TaskDTO[] = [];
    for (const k of Object.keys(next)) {
      next[k].forEach((t, i) => flat.push({ ...t, columnId: k as ColumnId, orderIndex: i }));
    }
    setTasks(flat);

    const columns: Record<string, string[]> = {};
    for (const k of Object.keys(next)) columns[k] = next[k].map((t) => t.id);

    try {
      await api.post("/api/tasks/reorder", { weekKey, columns });
      if (destination.droppableId === "next_week") load();
    } catch {
      load();
    }

    void draggableId;
  }

  // ── Апта навигациясы ──
  const weekNav = (
    <div className="flex items-center gap-2">
      <button
        onClick={() => setWeekKey((w) => addDays(w, -7))}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
        aria-label="Алдыңғы апта"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        onClick={() => setWeekKey(currentWeekKey())}
        className="min-w-[150px] rounded-xl border border-black/10 px-3 py-1.5 text-center text-sm font-medium hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
      >
        {formatWeekRange(weekKey)}
      </button>
      <button
        onClick={() => setWeekKey((w) => addDays(w, 7))}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
        aria-label="Келесі апта"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );

  function cardActions(t: TaskDTO, showDayMove: boolean) {
    return (
      <TaskCard
        task={t}
        isDirector={isDirector}
        showDayMove={showDayMove}
        onOpen={setDetail}
        onToggleDone={toggleDone}
        onToggleRecurrence={isDirector ? toggleRecurrence : undefined}
        onMoveToDay={isDirector ? setMoving : undefined}
        onDelete={isDirector ? (task) => removeAsk(task) : undefined}
      />
    );
  }

  async function removeAsk(t: TaskDTO) {
    if (!confirm("Тапсырманы өшіру керек пе?")) return;
    removeTask(t.id);
    await api.delete(`/api/tasks/${t.id}`).catch(() => load());
  }

  // ── Мобиль тізім (accordion) ──
  const mobileSections: { id: ColumnId; label: string; date?: string }[] = [
    { id: "unassigned", label: COLUMN_LABELS.unassigned },
    ...DAY_COLUMNS.map((d) => ({
      id: d.id,
      label: d.label,
      date: formatDdMmYyyy(dayColumnDate(weekKey, DAY_COLUMN_OFFSET[d.id])),
    })),
  ];

  const mobileView = (
    <div className="space-y-3">
      {mobileSections.map((sec) => {
        const list = grouped[sec.id];
        if (!isDirector && sec.id === "unassigned" && list.length === 0)
          return null;
        return (
          <details key={sec.id} open className="card p-0">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
              <span className="font-semibold">
                {sec.label}
                {sec.date && (
                  <span className="ml-2 text-xs font-normal text-neutral-400">
                    {sec.date}
                  </span>
                )}
              </span>
              <span className="text-xs text-neutral-400">{list.length}</span>
            </summary>
            <div className="space-y-2 px-3 pb-3">
              {list.map((t) => (
                <div key={t.id}>{cardActions(t, true)}</div>
              ))}
              {isDirector && (
                <button
                  onClick={() => setAdding(sec.id)}
                  className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-black/15 py-2 text-sm text-neutral-400 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/5"
                >
                  <Plus size={15} /> Тапсырма
                </button>
              )}
              {list.length === 0 && !isDirector && (
                <div className="py-2 text-center text-sm text-neutral-400">
                  Тапсырма жоқ
                </div>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );

  // ── Десктоп канбан ──
  const desktopView = (
    <DragDropContext onDragEnd={onDragEnd}>
      {/* Тағайындалмаған — жоғарғы көлденең контейнер */}
      {isDirector && (
        <Droppable droppableId="unassigned" direction="horizontal">
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`card mb-4 flex min-h-[92px] gap-3 overflow-x-auto p-3 ${
                snapshot.isDraggingOver ? "ring-2 ring-brand-600/40" : ""
              }`}
            >
              <div className="flex shrink-0 flex-col justify-center pr-1">
                <span className="text-sm font-semibold">
                  {COLUMN_LABELS.unassigned}
                </span>
                <button
                  onClick={() => setAdding("unassigned")}
                  className="mt-1 inline-flex items-center gap-1 text-xs text-brand-700 dark:text-brand-100"
                >
                  <Plus size={13} /> Қосу
                </button>
              </div>
              {grouped.unassigned.map((t, i) => (
                <Draggable key={t.id} draggableId={t.id} index={i}>
                  {(dp, ds) => (
                    <div
                      ref={dp.innerRef}
                      {...dp.draggableProps}
                      className={`w-64 shrink-0 ${ds.isDragging ? "dragging" : ""}`}
                    >
                      {cardActionsHandle(t, dp.dragHandleProps)}
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {BOARD_COLUMNS.map((col) => (
          <Droppable key={col} droppableId={col} isDropDisabled={!isDirector}>
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={`card flex min-h-[200px] flex-col p-2 ${
                  snapshot.isDraggingOver ? "ring-2 ring-brand-600/40" : ""
                }`}
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <div>
                    <div className="text-sm font-semibold">
                      {COLUMN_LABELS[col]}
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      {formatDdMmYyyy(
                        dayColumnDate(weekKey, DAY_COLUMN_OFFSET[col])
                      )}
                    </div>
                  </div>
                  {isDirector && (
                    <button
                      onClick={() => setAdding(col)}
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Plus size={15} />
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  {grouped[col].map((t, i) => (
                    <Draggable
                      key={t.id}
                      draggableId={t.id}
                      index={i}
                      isDragDisabled={!isDirector}
                    >
                      {(dp, ds) => (
                        <div
                          ref={dp.innerRef}
                          {...dp.draggableProps}
                          className={ds.isDragging ? "dragging" : ""}
                        >
                          {cardActionsHandle(t, dp.dragHandleProps)}
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                  {grouped[col].length === 0 && (
                    <div className="py-6 text-center text-xs text-neutral-300 dark:text-neutral-600">
                      Тапсырма жоқ
                    </div>
                  )}
                </div>
              </div>
            )}
          </Droppable>
        ))}
      </div>

      {/* Келесі аптаға өткізу — drop зонасы */}
      {isDirector && (
        <Droppable droppableId="next_week" direction="horizontal">
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`card mt-4 flex min-h-[70px] items-center gap-2 border-dashed p-3 text-sm text-gold-500 ${
                snapshot.isDraggingOver
                  ? "border-gold-400 bg-gold-100/40 dark:bg-gold-500/10"
                  : ""
              }`}
            >
              <ChevronRight size={16} />
              {COLUMN_LABELS.next_week}
              <div className="flex gap-2">
                {grouped.next_week.map((t, i) => (
                  <Draggable key={t.id} draggableId={t.id} index={i}>
                    {(dp) => (
                      <div
                        ref={dp.innerRef}
                        {...dp.draggableProps}
                        {...dp.dragHandleProps}
                        className="rounded-lg bg-white px-2 py-1 text-xs dark:bg-[#18241d]"
                      >
                        {t.title}
                      </div>
                    )}
                  </Draggable>
                ))}
              </div>
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      )}
    </DragDropContext>
  );

  function cardActionsHandle(
    t: TaskDTO,
    handleProps: React.HTMLAttributes<HTMLDivElement> | null | undefined
  ) {
    return (
      <TaskCard
        task={t}
        isDirector={isDirector}
        showDayMove={false}
        onOpen={setDetail}
        onToggleDone={toggleDone}
        onToggleRecurrence={isDirector ? toggleRecurrence : undefined}
        onDelete={isDirector ? removeAsk : undefined}
        dragHandle={
          isDirector ? (
            <div
              {...(handleProps ?? {})}
              className="cursor-grab text-neutral-300 hover:text-neutral-500 dark:text-neutral-600"
            >
              <GripVertical size={16} />
            </div>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Апталық жоспар</h1>
          <p className="text-sm text-neutral-500">
            {isDirector
              ? "Тапсырмаларды бөліп, аптаны басқарыңыз"
              : "Сізге бекітілген тапсырмалар"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {weekNav}
          <button
            onClick={() => setAdding("unassigned")}
            className="btn-primary"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Тапсырма</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-neutral-400">Жүктелуде...</div>
      ) : isMobile ? (
        mobileView
      ) : (
        desktopView
      )}

      {detail && (
        <TaskDetailModal
          task={detail}
          isDirector={isDirector}
          staff={staff}
          onClose={() => setDetail(null)}
          onUpdated={upsert}
          onDeleted={removeTask}
        />
      )}
      {adding !== null && (
        <AddTaskModal
          weekKey={weekKey}
          isDirector={isDirector}
          staff={staff}
          defaultColumn={adding}
          onClose={() => setAdding(null)}
          onCreated={(t) => {
            upsert(t);
            if (t.recurrence === "weekly") return;
          }}
        />
      )}
      {moving && (
        <MoveToDay
          task={moving}
          onClose={() => setMoving(null)}
          onPick={(col) => moveToColumn(moving, col)}
        />
      )}
    </div>
  );
}
