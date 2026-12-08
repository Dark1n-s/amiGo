# 📘 amiGo — Веб-застосунок з інтеграцією стороннього API

> *Хмарна безсерверна (Serverless) платформа для створення, налаштування та вбудовування AI-консультантів для бізнесу з каскадною AI-маршрутизацією (Groq / Google Gemini), автентифікацією Google OAuth 2.0 та сповіщеннями в Telegram.*

---

## 👤 Автор

- **ПІБ**: Царенко О. А.
- **Група**: ФЕІ-24 (спеціальність F3 «Комп’ютерні науки»)
- **Керівник**: Кулик П. Р., асистент кафедри системного проектування
- **Репозиторій**: https://github.com/Dark1n-s/amiGo
- **Дата виконання**: 7.12.2026 р.

---

## 📌 Загальна інформація

- **Тип проєкту**: Вебзастосунок (SPA + Serverless Edge API + автономний JS-віджет)
- **Мова програмування**: TypeScript, JavaScript (ES5/ES2022), SQL, HTML5, CSS3
- **Фреймворки / Бібліотеки**: React 19, Vite 8, Tailwind CSS v4, Lucide React, React Markdown
- **Хмарна інфраструктура та БД**: Cloudflare Pages (Functions), Cloudflare D1 (SQLite), Cloudflare Workers KV
- **Інтегровані сторонні API**:
  - **Groq Cloud API** (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`) — основний рушій генерації відповідей і парсингу бази знань;
  - **Google Gemini API** (`gemini-2.5-flash`, `gemini-2.0-flash`) — резервний AI-провайдер із балансуванням пулу ключів;
  - **Google OAuth 2.0 / Identity Services** — автентифікація власників бізнесу;
  - **Telegram Bot API** — прив’язка менеджера в 1 клік, вебхуки та сповіщення про звернення клієнтів.

---

## 🧠 Опис функціоналу

- 🔐 **Автентифікація через Google OAuth 2.0** із серверною перевіркою `idToken` та безстановими підписаними сесіями (HMAC-SHA256 у `HttpOnly; Secure; SameSite=Lax` cookie `amigo_session`).
- 🛠️ **Конструктор AI-консультанта (`BotEditor`)**: налаштування персони, тону спілкування, бази знань (компанія, послуги, ціни, FAQ, кастомні правила) та брендингу віджета з живим прев’ю.
- ✨ **AI-імпорт бази знань**: автоматичне перетворення довільного тексту про бізнес у структурований JSON за допомогою LLM.
- ⚡ **Каскадна AI-маршрутизація з Failover**: автоматичне перемикання між Groq та пулом ключів Google Gemini у разі помилок або вичерпання лімітів, з відображенням телеметрії в інспекторі моделі.
- 🧲 **Автоматичне захоплення контактів**: розпізнавання номерів телефонів, email та `@telegram`-ніків із повідомлень клієнтів і збереження в картку діалогу.
- 🧑‍💼 **Гібридний режим «AI + Менеджер» (`LiveInboxModal`)**: перехід діалогу між станами (`bot` → `needs_human` → `human_active`), сповіщення в Telegram із прямим переходом у студію та відповіді оператора в реальному часі.
- 🧩 **Вбудовуваний віджет (`widget.js`)**: підключення на сторонній сайт одним тегом `<script>`, ізольований `iframe` та авторозрахунок контрасту іконки за стандартом WCAG 2.1.

---

## 🧱 Опис основних класів / файлів

| Клас / Файл | Призначення |
| :--- | :--- |
| `schema.sql` | SQL-схема ініціалізації таблиць `users`, `bots`, `conversations` та індексів у Cloudflare D1 |
| `functions/utils/session.ts` | Генерація та перевірка криптографічно підписаних сесійних токенів (HMAC-SHA256) |
| `functions/utils/telegram.ts` | Форматування та відправка сповіщень менеджеру в Telegram Bot API |
| `functions/api/auth/google.ts` | Серверна валідація Google ID Token, реєстрація користувача в D1 та видача сесійної cookie |
| `functions/api/auth/me.ts` | Перевірка поточної сесії користувача при завантаженні SPA |
| `functions/api/auth/logout.ts` | Завершення сесії та очищення cookie `amigo_session` |
| `functions/api/publish.ts` | Публікація конфігурації бота з подвійним записом (Dual-Write) у D1 та Workers KV |
| `functions/api/my-bots.ts` | Отримання списку ботів авторизованого користувача з D1 та їх синхронне видалення з D1 і KV |
| `functions/api/bot.ts` | Публічний API профілю віджета (Cache-Aside: KV → D1) без передачі приватних полів бази знань |
| `functions/api/chat.ts` | Ядро діалогу: формування системного промпту, маршрутизація Groq → Gemini, екстракція контактів та ескалація |
| `functions/api/generate-kb.ts` | Генерація структурованої бази знань (JSON) із неструктурованого опису бізнесу |
| `functions/api/telegram-connect.ts` | Формування параметрів прив’язки Telegram-акаунту менеджера в 1 клік |
| `functions/api/telegram-webhook.ts` | Вебхук для прийому команди `/start <botId>` від серверів Telegram та прив’язки чату власника |
| `functions/api/conversations.ts` | CRM-ендпоінт студії: вибірка діалогів, відправка відповідей менеджера та керування статусами |
| `functions/api/conversation-sync.ts` | Синхронізація повідомлень для віджета, виклик оператора та збереження контактів клієнта |
| `public/widget.js` | Автономний ES5-завантажувач віджета для зовнішніх сайтів із лінивим завантаженням `iframe` |
| `public/_redirects` | Правило маршрутизації `/c/* -> /index.html 200` для публічних сторінок чатів на Cloudflare Pages |
| `src/main.tsx` | Точка входу frontend-застосунку React |
| `src/App.tsx` | Головний контролер стану студії, навігації між лендінгом, конструктором, публічним порталом та інбоксом |
| `src/services/geminiApi.ts` | Клієнтський шар запитів до `/api/*` ендпоінтів платформи |
| `src/components/LandingPage.tsx` | Головна сторінка платформи з інтерактивною демонстрацією роботи віджета |
| `src/components/BotEditor.tsx` | Візуальний редактор персони, бази знань, AI-імпорту та оформлення віджета |
| `src/components/ChatArea.tsx` | Інтерфейс чату з підтримкою Markdown, виклику менеджера та інспектора AI-провайдера |
| `src/components/LiveInboxModal.tsx` | Модальний CRM-інбокс для роботи менеджера з діалогами та карткою клієнта |
| `src/components/PublicChatPage.tsx` | Публічна сторінка чат-консультанта `/c/:botId` та режим вбудованого `iframe`-віджета |

---

## ▶️ Як запустити проєкт "з нуля"

### 1. Встановлення інструментів

- **Node.js** v20.x / v22.x + **npm** v10+
- Обліковий запис **Cloudflare** та **Wrangler CLI** (`npm install -g wrangler`)

### 2. Клонування репозиторію

```bash
git clone https://github.com/Dark1n-s/amiGo.git
cd amiGo
```

### 3. Встановлення залежностей

```bash
npm install
```

### 4. Ініціалізація бази даних D1 та Workers KV

1. Створіть базу даних D1 та KV-сховище у Cloudflare:
   ```bash
   npx wrangler d1 create amigo-db
   npx wrangler kv namespace create BOTS_KV
   ```
2. Налаштуйте **Bindings** у Cloudflare Pages (`DB` для бази D1 та `BOTS_KV` для KV) і застосуйте схему бази даних:
   ```bash
   npx wrangler d1 execute amigo-db --file=./schema.sql
   ```

### 5. Створення `.dev.vars` (змінні середовища для локального запуску)

```env
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
SESSION_SECRET=your_random_64_char_secret_key
GROQ_API_KEY=gsk_your_groq_api_key
GEMINI_API_KEYS=AIzaSy_key_1,AIzaSy_key_2
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_BOT_USERNAME=your_telegram_bot_username
```

### 6. Запуск

```bash
# Збірка фронтенду та запуск локального Edge-середовища Cloudflare Pages (SPA + Functions API)
npm run build
npx wrangler pages dev dist
```

---

## 🔌 API приклади

### 🔐 Авторизація через Google

**`POST /api/auth/google`**

```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6..."
}
```

**Response (`200 OK`, встановлює `Set-Cookie: amigo_session=...`):**

```json
{
  "user": {
    "id": "109876543210987654321",
    "email": "user@example.com",
    "name": "Олександр",
    "picture": "https://lh3.googleusercontent.com/..."
  }
}
```

---

### 🚀 Публікація конфігурації бота

**`POST /api/publish`** *(вимагає активної cookie `amigo_session`)*

```json
{
  "bot": {
    "botName": "amiGo Консультант",
    "assistantPersonaName": "amiGo",
    "tone": "friendly",
    "model": "llama-3.3-70b-versatile",
    "welcomeMessage": "Вітаю! Чим можу допомогти?",
    "knowledgeBase": {
      "companyName": "Finita Studio",
      "industry": "Веб-розробка",
      "workingHours": "Пн–Пт: 09:00 – 19:00",
      "contacts": "@finita_studio",
      "services": [],
      "faq": [],
      "customRules": ""
    }
  }
}
```

**Response (`200 OK`):**

```json
{
  "botId": "7af70cd8",
  "id": "7af70cd8",
  "publishedId": "7af70cd8"
}
```

---

### 💬 Відправка повідомлення в чат з AI та автозахопленням контакту

**`POST /api/chat`**

```json
{
  "botId": "7af70cd8",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Підкажіть вартість лендінгу, мій номер +380991234567"
}
```

**Response (`200 OK`):**

```json
{
  "reply": "Розробка лендінгу під ключ коштує від 450$. Дякую за залишений номер — наш менеджер зв’яжеться з вами найближчим часом.",
  "provider": "groq",
  "isFallback": false,
  "status": "bot",
  "visitorContact": "+380991234567",
  "meta": {
    "provider": "groq",
    "isFallback": false,
    "model": "llama-3.3-70b-versatile",
    "latencyMs": 640
  }
}
```

---

## 🖱️ Інструкція для користувача

1. **Головна сторінка** — вітання, інтерактивне демо віджета та вхід у студію:
   - `Увійти через Google` — безпарольна авторизація власника бізнесу через обліковий запис Google.
2. **Після входу (Студія)**:
   - Кнопка `+ Новий бот` на бічній панелі створює чернетку нового AI-консультанта.
   - У вкладці `Конструктор` налаштовуються персона, стиль спілкування, база знань (вручну або через `AI-імпорт з тексту`), колір та позиція віджета.
   - Кнопка `Опублікувати` зберігає конфігурацію у D1 та Workers KV і генерує публічне посилання `/c/<botId>` та код вбудовування `<script>`.
   - Блок `Telegram-сповіщення` дозволяє прив’язати чат менеджера в 1 клік для отримання миттєвих сповіщень про звернення клієнтів.
3. **Робота з діалогами**:
   - Кнопка `Діалоги клієнтів` відкриває інбокс (`LiveInboxModal`), де відображаються активні чати, автоматично розпізнані контакти клієнта та кнопка ручного втручання оператора.

---

## 📷 Приклади / скриншоти

1. Головна сторінка та інтерактивна демонстрація віджета

2. Конструктор бота, база знань та налаштування брендингу

3. Модальне вікно AI-імпорту бази знань із довільного тексту

4. Тестовий чат у студії з інспектором маршрутизації AI

5. Публікація у Cloudflare KV та код вбудовування віджета

6. Публічний клієнтський портал та виклик менеджера

7. CRM-інбокс діалогів клієнтів із карткою контактів

8. Миттєве сповіщення менеджера в Telegram Bot API

---

## 🧪 Проблеми і рішення

| Проблема | Причина | Рішення |
| :--- | :--- | :--- |
| Вичерпання квот або тайм-аути одного AI-провайдера | Ліміти частоти запитів (HTTP 429) на безкоштовних тарифах LLM API | Реалізовано каскадний Failover (Groq → пул ключів Gemini, перемішаний за алгоритмом Фішера–Єйтса) та автопошук актуальних моделей при HTTP 404. |
| Повторення фраз або зниження якості української мови на легких моделях | Недостатній обсяг параметрів 8B-моделі без штрафів за повтори | Встановлено `llama-3.3-70b-versatile` як модель за замовчуванням та додано `frequency_penalty: 0.45` і `presence_penalty: 0.3`. |
| Ризик витоку приватної бази знань у клієнтський віджет | Передача повного об’єкта конфігурації браузеру відвідувача | Розділено внутрішній `BotConfig` і публічний `PublicBotProfile` у `GET /api/bot`, де вирізаються `knowledgeBase` і `telegramChatId`. |
| Помилка `no such table` при розгортанні нової бази D1 | Відсутність автоматичної міграції таблиць під час старту | Створено `schema.sql` для ініціалізації таблиць `users`, `bots`, `conversations` та індексів однією командою Wrangler. |

---

## 🧾 Використані джерела / література

- Документація Cloudflare Pages Functions, D1 та Workers KV — https://developers.cloudflare.com/
- Документація Groq Cloud API — https://console.groq.com/docs
- Документація Google Gemini API — https://ai.google.dev/gemini-api/docs
- Документація Telegram Bot API — https://core.telegram.org/bots/api
- Офіційна документація React 19 та TypeScript — https://react.dev/

---
