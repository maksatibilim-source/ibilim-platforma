// Тапсырма ↔ DTO түрлендіру және баған логикасы.
import type { Task, User, Comment } from "@prisma/client";
import type {
  ColumnId,
  Recurrence,
  TaskDTO,
  TaskStatus,
  TaskType,
} from "./types";

type TaskWithRels = Task & {
  assignedTo?: User | null;
  comments?: Comment[];
  _count?: { comments: number };
};

export function toTaskDTO(t: TaskWithRels): TaskDTO {
  return {
    id: t.id,
    schoolId: t.schoolId,
    title: t.title,
    type: t.type as TaskType,
    status: t.status as TaskStatus,
    weekKey: t.weekKey,
    columnId: t.columnId as ColumnId,
    orderIndex: t.orderIndex,
    deadline: t.deadline,
    recurrence: t.recurrence as Recurrence,
    assignedToId: t.assignedToId,
    assignedToName: t.assignedTo ? t.assignedTo.name : null,
    originWeek: t.originWeek,
    commentsCount: t._count ? t._count.comments : t.comments?.length ?? 0,
    createdAt: t.createdAt.toISOString(),
  };
}

export const VALID_COLUMNS: ColumnId[] = [
  "unassigned",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "next_week",
];

export function isValidColumn(id: string): id is ColumnId {
  return (VALID_COLUMNS as string[]).includes(id);
}
