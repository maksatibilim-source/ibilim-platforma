// Барлық күн логикасы — "YYYY-MM-DD" string түрінде.
// Timezone-нейтрал: математика Date.UTC арқылы, бірақ ешқашан жергілікті new Date() емес.
import { KZ_MONTHS, TZ } from "./constants";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(s: string): boolean {
  return DATE_RE.test(s);
}

// "YYYY-MM-DD" -> UTC миллисекунд (уақыт бөлігі әрдайым 00:00 UTC)
function toUTC(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUTC(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// dateKey-ге күн қосу (теріс болуы да мүмкін)
export function addDays(dateKey: string, days: number): string {
  return fromUTC(toUTC(dateKey) + days * 86400000);
}

// Берілген күннің апта дүйсенбісін қайтарады
export function getMonday(dateKey: string): string {
  const ms = toUTC(dateKey);
  const dow = new Date(ms).getUTCDay(); // 0=жексенбі..6=сенбі
  const diff = dow === 0 ? -6 : 1 - dow; // дүйсенбіге дейінгі жылжу
  return fromUTC(ms + diff * 86400000);
}

// Asia/Almaty бойынша бүгінгі күн "YYYY-MM-DD"
export function todayInAlmaty(): string {
  // en-CA локалі "YYYY-MM-DD" форматын береді
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

// Ағымдағы апта дүйсенбісі (Almaty)
export function currentWeekKey(): string {
  return getMonday(todayInAlmaty());
}

// "YYYY-MM-DD" -> "dd.mm.yyyy"
export function formatDdMmYyyy(dateKey: string): string {
  const [y, m, d] = dateKey.split("-");
  return `${d}.${m}.${y}`;
}

// "YYYY-MM-DD" -> "12 наурыз"
export function formatDayMonth(dateKey: string): string {
  const [, m, d] = dateKey.split("-").map(Number);
  return `${d} ${KZ_MONTHS[m - 1]}`;
}

// Апта диапазонын адам оқитындай: "10 – 14 наурыз"
export function formatWeekRange(weekKey: string): string {
  const friday = addDays(weekKey, 4);
  const [, m1] = weekKey.split("-").map(Number);
  const [, m2, d2] = friday.split("-").map(Number);
  const d1 = Number(weekKey.split("-")[2]);
  if (m1 === m2) {
    return `${d1} – ${d2} ${KZ_MONTHS[m2 - 1]}`;
  }
  return `${d1} ${KZ_MONTHS[m1 - 1]} – ${d2} ${KZ_MONTHS[m2 - 1]}`;
}

// columnId (monday..friday) үшін нақты күнді қайтарады
export function dayColumnDate(weekKey: string, offset: number): string {
  return addDays(weekKey, offset);
}

// deadline "HH:mm" сол күнге өтіп кеткен бе? (Almaty)
export function isDeadlinePassed(dateKey: string, deadline: string): boolean {
  const today = todayInAlmaty();
  if (dateKey < today) return true;
  if (dateKey > today) return false;
  // сол күн — сағатты салыстырамыз (Almaty)
  const nowHm = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
  return nowHm > deadline;
}

// weekKey валид дүйсенбі ме?
export function isMonday(dateKey: string): boolean {
  return isValidDateKey(dateKey) && getMonday(dateKey) === dateKey;
}
