"use client";
import { useState } from "react";
import { LogIn } from "lucide-react";
import { api, ApiError } from "@/lib/client";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/api/auth/login", { username, password });
      window.location.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Қате пайда болды");
      setLoading(false);
    }
  }

  return (
    <div className="app-bg flex min-h-screen items-center justify-center px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size={56} />
          <h1 className="mt-4 text-2xl font-bold text-brand-800 dark:text-brand-100">
            {APP_NAME}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {APP_TAGLINE}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Логин</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className="input"
              placeholder="Логиніңіз"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="input"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-danger dark:bg-red-950/40">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center"
          >
            <LogIn size={18} />
            {loading ? "Кіру..." : "Кіру"}
          </button>
        </form>
      </div>
    </div>
  );
}
