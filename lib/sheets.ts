// Google Sheets / xlsx импорты — жылдық жоспар.
// Әр жол = бір апта (1-жол = 1-апта), тапсырмалар D бағанынан (индекс 3) басталады.
import { addDays } from "./dates";

export interface ImportedTask {
  weekKey: string;
  title: string;
}

// gviz CSV endpoint құрастыру
export function buildGvizUrl(sheetUrl: string, range?: string | null): string | null {
  const idMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) return null;
  const id = idMatch[1];
  const gidMatch = sheetUrl.match(/[#&?]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : "0";
  let url = `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&gid=${gid}`;
  if (range) url += `&range=${encodeURIComponent(range)}`;
  return url;
}

// Стандартты CSV парсері — тырнақшадағы үтірлерді дұрыс өңдейді
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === ",") {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    field += c;
    i++;
  }
  // соңғы өрісті/жолды қосу
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

// Кестелік деректерден (2D массив) тапсырмаларды алу
export function rowsToTasks(
  rows: string[][],
  yearStart: string,
  dataStartCol = 3
): ImportedTask[] {
  const tasks: ImportedTask[] = [];
  rows.forEach((row, weekIndex) => {
    const weekKey = addDays(yearStart, weekIndex * 7);
    for (let col = dataStartCol; col < row.length; col++) {
      const title = (row[col] || "").trim();
      if (title) {
        tasks.push({ weekKey, title });
      }
    }
  });
  return tasks;
}

// gviz CSV-ті жүктеп, тапсырмаларға айналдыру
export async function fetchSheetTasks(
  sheetUrl: string,
  range: string | null,
  yearStart: string
): Promise<ImportedTask[]> {
  const gviz = buildGvizUrl(sheetUrl, range);
  if (!gviz) throw new Error("Sheets сілтемесі жарамсыз");
  const res = await fetch(gviz, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Кестені жүктеу мүмкін болмады (қолжетімділікті тексеріңіз)");
  }
  const csv = await res.text();
  const rows = parseCsv(csv);
  return rowsToTasks(rows, yearStart);
}
