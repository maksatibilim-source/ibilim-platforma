"use client";
import { useState } from "react";
import { Check, Send } from "lucide-react";
import { api, ApiError } from "@/lib/client";

export default function TelegramLink({ hasLink }: { hasLink: boolean }) {
  const [code, setCode] = useState("");
  const [linked, setLinked] = useState(hasLink);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    setError("");
    setLoading(true);
    try {
      const res = await api.post<{ code: string }>("/api/telegram/link");
      setCode(res.code);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6">
      <div className="mb-2 flex items-center gap-2">
        <Send size={20} className="text-brand-700 dark:text-brand-100" />
        <h2 className="text-lg font-bold">Telegram хабарландыру</h2>
      </div>

      {linked ? (
        <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:bg-brand-900/30 dark:text-brand-100">
          <Check size={18} /> Telegram қосылған. Жаңа тапсырмалар мен пікірлер
          туралы хабарландыру келеді.
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">
            Хабарландыру алу үшін төмендегі кодты алып, мектеп ботына{" "}
            <span className="font-mono font-semibold">/start КОД</span> деп
            жіберіңіз.
          </p>

          {code ? (
            <div className="mb-4 rounded-xl border border-brand-600/30 bg-brand-50 p-4 text-center dark:bg-brand-900/20">
              <div className="text-xs text-neutral-500">Сіздің кодыңыз:</div>
              <div className="mt-1 select-all font-mono text-2xl font-bold tracking-widest text-brand-800 dark:text-brand-100">
                /start {code}
              </div>
              <button
                onClick={() => setLinked(false)}
                className="mt-2 text-xs text-brand-700 underline dark:text-brand-100"
              >
                Ботқа жібердіңіз бе? Бетті жаңартыңыз
              </button>
            </div>
          ) : (
            <button
              onClick={generate}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? "Жасалуда..." : "Код алу"}
            </button>
          )}
        </>
      )}

      {error && <div className="mt-3 text-sm text-danger">{error}</div>}
    </div>
  );
}
