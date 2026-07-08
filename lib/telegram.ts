// Telegram хабарламалары — Telegram қатесі негізгі операцияны құламайды (try/catch).
import { formatDayMonth } from "./dates";

async function send(token: string, chatId: string, text: string): Promise<void> {
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
  } catch (e) {
    // Үнсіз өткізу — негізгі логиканы бұзбау керек
    console.error("Telegram send қатесі:", e);
  }
}

// Токен жоқ немесе chatId жоқ болса — үнсіз өткізу
export async function notifyTaskAssigned(
  token: string | null,
  chatId: string | null,
  title: string,
  weekKey: string,
  columnOffset: number | null,
  deadline: string | null
): Promise<void> {
  if (!token || !chatId) return;
  let dayText = "";
  if (columnOffset !== null) {
    const { addDays } = await import("./dates");
    dayText = formatDayMonth(addDays(weekKey, columnOffset));
  }
  const dl = deadline ? `, мерзімі ${deadline}` : "";
  const dayPart = dayText ? ` — ${dayText}` : "";
  await send(token, chatId, `📌 <b>Жаңа тапсырма:</b> ${escapeHtml(title)}${dayPart}${dl}`);
}

export async function notifyComment(
  token: string | null,
  chatId: string | null,
  taskTitle: string,
  authorName: string,
  text: string
): Promise<void> {
  if (!token || !chatId) return;
  await send(
    token,
    chatId,
    `💬 <b>${escapeHtml(taskTitle)}</b> тапсырмасына жаңа пікір\n<i>${escapeHtml(
      authorName
    )}:</i> ${escapeHtml(text)}`
  );
}

export async function notifyMarkedDone(
  token: string | null,
  chatId: string | null,
  taskTitle: string,
  staffName: string
): Promise<void> {
  if (!token || !chatId) return;
  await send(
    token,
    chatId,
    `✅ <b>${escapeHtml(staffName)}</b> «${escapeHtml(
      taskTitle
    )}» тапсырмасын орындалды деп белгіледі`
  );
}

// /start CODE командасынан кейінгі растау
export async function sendLinkConfirmation(
  token: string,
  chatId: string
): Promise<void> {
  await send(token, chatId, "✅ iBilim хабарландырулары қосылды");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
