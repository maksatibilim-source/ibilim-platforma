# iBilim — Мектеп тапсырмаларын басқару платформасы

Директор, орынбасар, мұғалім және қызметкерлерге арналған апталық жоспарлау
платформасы. Канбан (drag-and-drop), Telegram хабарландыру, Google Sheets
импорты, статистика және PWA.

## Технологиялар

- **Next.js 14** (App Router) + **TypeScript** (`strict`)
- **Tailwind CSS** (қараңғы/ашық тема)
- **Prisma ORM + PostgreSQL**
- Drag-and-drop: **@hello-pangea/dnd**
- Аутентификация: cookie-сессия + **bcryptjs**
- **PWA** (manifest, service worker, иконкалар)

## Рөлдер

`admin → director → (vice_principal | teacher | staff)`

- **Әкімші** — мектеп ашады, директор тағайындайды, логотип/Sheets параметрлерін
  баптайды, жоспар импорттайды, кез келген тіркелгінің логин/паролін ауыстырады.
- **Директор** — апталық жоспар құрады (drag-and-drop), тапсырма бекітеді,
  команда статистикасын көреді, қызметкерлерді басқарады.
- **Қызметкер** — өзіне бекітілген тапсырмаларды көреді, «Орындалды» деп
  белгілейді, пікір жазады, өзіне тапсырма қосады.

## Жергілікті іске қосу

### 1. PostgreSQL (Docker)

```bash
docker run --name ibilim-db -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ibilim -p 5432:5432 -d postgres:16
```

### 2. Орнату және баптау

```bash
npm install
cp .env.example .env   # мәндерді толтырыңыз
npx prisma migrate dev
npm run seed           # admin аккаунтын жасайды
npm run dev
```

`http://localhost:3000` — `.env`-тегі `ADMIN_USERNAME`/`ADMIN_PASSWORD`-пен кіріңіз.

## Айнымалылар (`.env`)

| Айнымалы          | Сипаттама                               |
| ----------------- | --------------------------------------- |
| `DATABASE_URL`    | PostgreSQL байланыс жолы                 |
| `ADMIN_USERNAME`  | Бастапқы admin логині                   |
| `ADMIN_PASSWORD`  | Бастапқы admin паролі (≥ 8 таңба)        |
| `ADMIN_NAME`      | Admin аты                               |
| `APP_URL`         | Origin тексерісі мен Telegram webhook үшін |

## Telegram

1. Директор/әкімші «Баптаулар» бөлімінде **бот токенін** сақтайды.
2. Қызметкер профилінде код алады да, ботқа `/start КОД` жібереді.
3. Webhook орнату:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<APP_URL>/api/telegram/webhook`

## Google Sheets импорты

- Кестеге «сілтемесі барлар көре алады» рұқсатын беріңіз (gviz CSV).
- Немесе `.xlsx/.csv` файл жүктеңіз.
- Әр жол = бір апта, тапсырмалар **D** бағанынан басталады.
- Апта № → күн: `monday = sheetYearStart + (N-1)*7`.

## Деплой (Railway + Postgres)

- `railway.json` → NIXPACKS, `startCommand: npm run start:prod`.
- `start:prod`: `prisma migrate deploy && node prisma/seed.mjs && next start`.
- Postgres плагинін қосып, `DATABASE_URL` мен admin айнымалыларын орнатыңыз.

## Икондарды қайта жасау

```bash
node scripts/gen-icons.mjs
```

## Уақыт белдеуі

Барлық күн есептеулері **Asia/Almaty (UTC+5)** және таза `"YYYY-MM-DD"` string
математикасына негізделген (timezone дрейфі жоқ).
