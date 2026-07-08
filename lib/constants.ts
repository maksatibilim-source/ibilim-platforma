// Барлық UI-мәтіндер қазақша, бір жерде.
import type { ColumnId, Role, TaskStatus, TaskType } from "./types";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Әкімші",
  director: "Директор",
  vice_principal: "Директордың орынбасары",
  teacher: "Мұғалім",
  staff: "Қызметкер",
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "Күтуде",
  in_progress: "Орындалуда",
  done: "Орындалды",
};

export const TYPE_LABELS: Record<TaskType, string> = {
  major: "Маңызды",
  minor: "Қосымша",
};

// Канбан бағандары (реті бойынша)
export const DAY_COLUMNS: { id: ColumnId; label: string }[] = [
  { id: "monday", label: "Дүйсенбі" },
  { id: "tuesday", label: "Сейсенбі" },
  { id: "wednesday", label: "Сәрсенбі" },
  { id: "thursday", label: "Бейсенбі" },
  { id: "friday", label: "Жұма" },
];

export const COLUMN_ORDER: ColumnId[] = [
  "unassigned",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "next_week",
];

export const COLUMN_LABELS: Record<ColumnId, string> = {
  unassigned: "Тапсырмалар",
  monday: "Дүйсенбі",
  tuesday: "Сейсенбі",
  wednesday: "Сәрсенбі",
  thursday: "Бейсенбі",
  friday: "Жұма",
  next_week: "Келесі аптаға өткізу",
};

// Дүйсенбі..жұма үшін columnId -> апта ішіндегі күн реті (0..4)
export const DAY_COLUMN_OFFSET: Record<string, number> = {
  monday: 0,
  tuesday: 1,
  wednesday: 2,
  thursday: 3,
  friday: 4,
};

export const KZ_MONTHS = [
  "қаңтар",
  "ақпан",
  "наурыз",
  "сәуір",
  "мамыр",
  "маусым",
  "шілде",
  "тамыз",
  "қыркүйек",
  "қазан",
  "қараша",
  "желтоқсан",
];

export const APP_NAME = "iBilim";
export const APP_TAGLINE = "Мектеп тапсырмаларын басқару платформасы";

export const TZ = "Asia/Almaty";
