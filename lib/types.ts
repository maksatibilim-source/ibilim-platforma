// Ортақ TypeScript типтері

export type Role = "admin" | "director" | "vice_principal" | "teacher" | "staff";
export type TaskType = "major" | "minor";
export type TaskStatus = "pending" | "in_progress" | "done";
export type Recurrence = "none" | "weekly";
export type ColumnId =
  | "unassigned"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "next_week";

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  position: string;
  schoolId: string | null;
  tgChatId: string | null;
}

export interface SchoolDTO {
  id: string;
  name: string;
  logo: string | null;
  sheetUrl: string | null;
  sheetRange: string | null;
  sheetYearStart: string | null;
  tgBotToken: string | null;
  createdAt: string;
  directorName?: string | null;
  userCount?: number;
}

export interface UserDTO {
  id: string;
  name: string;
  username: string;
  role: Role;
  position: string;
  schoolId: string | null;
  tgChatId: string | null;
  hasTgLink?: boolean;
}

export interface CommentDTO {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface TaskDTO {
  id: string;
  schoolId: string;
  title: string;
  type: TaskType;
  status: TaskStatus;
  weekKey: string;
  columnId: ColumnId;
  orderIndex: number;
  deadline: string | null;
  recurrence: Recurrence;
  assignedToId: string | null;
  assignedToName: string | null;
  originWeek: string | null;
  commentsCount: number;
  comments?: CommentDTO[];
  createdAt: string;
}

export interface ReorderPayload {
  weekKey: string;
  columns: Record<string, string[]>;
}

export interface StatsMember {
  userId: string;
  name: string;
  position: string;
  total: number;
  done: number;
  in_progress: number;
  pending: number;
}

export interface WeeklyTrendPoint {
  weekKey: string;
  total: number;
  done: number;
  rate: number; // 0..100
}

export interface StatsResponse {
  members: StatsMember[];
  trend: WeeklyTrendPoint[];
}
