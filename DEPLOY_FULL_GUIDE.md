# 🚀 Полная инструкция по деплою на серверы

## 📋 Что нужно задеплоить

У вас 3 компонента:
1. **Frontend** (React + Vite) - интерфейс
2. **Backend** (Express, порт 3001) - основной API
3. **AI Server** (Express, порт 3002) - сервер для автосбора данных

---

## 🎯 Вариант 1: Railway (Рекомендуется - всё в одном месте)

Railway позволяет задеплоить все сервисы вместе.

### Шаг 1: Регистрация
1. Зайдите на [railway.app](https://railway.app)
2. Войдите через GitHub

### Шаг 2: Создание проекта
1. Нажмите "New Project"
2. Выберите "Deploy from GitHub repo" (если есть репозиторий)
   ИЛИ "Empty Project" (если нет репозитория)

### Шаг 3: Деплой Backend сервера
1. В проекте нажмите "+ New" → "GitHub Repo" или "Empty Service"
2. Настройки:
   - **Name**: `backend`
   - **Start Command**: `node backend/server.js`
   - **Port**: `3001`
3. Добавьте переменные окружения (Settings → Variables):
   ```
   NODE_ENV=production
   PORT=3001
   JWT_SECRET=ваш-секретный-ключ
   ADMIN_PASSWORD=ваш-пароль
   USE_POSTGRES=false
   DATABASE_URL=(если используете PostgreSQL)
   ```
4. Railway автоматически определит Node.js и установит зависимости

### Шаг 4: Деплой AI сервера
1. В том же проекте нажмите "+ New" → "Empty Service"
2. Настройки:
   - **Name**: `ai-server`
   - **Start Command**: `node backend/ai-server.js`
   - **Port**: `3002`
3. Добавьте переменные окружения:
   ```
   NODE_ENV=production
   AI_SERVER_PORT=3002
   USE_POSTGRES=false
   DATABASE_URL=(если используете PostgreSQL)
   OPENAI_API_KEY=ваш-openai-ключ
   HUGGINGFACE_API_KEY=ваш-huggingface-ключ
   ```
4. Railway автоматически определит Node.js

### Шаг 5: Деплой Frontend
1. В том же проекте нажмите "+ New" → "Empty Service"
2. Настройки:
   - **Name**: `frontend`
   - **Build Command**: `npm run build`
   - **Start Command**: `npx serve -s dist -l 80`
   - **Port**: `80`
3. Установите зависимости: `npm install -g serve` (или добавьте в package.json)

### Шаг 6: Получение URL
После деплоя Railway даст вам URL для каждого сервиса:
- Backend: `https://backend-production-xxxx.up.railway.app`
- AI Server: `https://ai-server-production-xxxx.up.railway.app`
- Frontend: `https://frontend-production-xxxx.up.railway.app`

### Шаг 7: Обновление URL в Frontend
Нужно обновить URL в коде фронтенда, чтобы он указывал на задеплоенные серверы.

---

## 🎯 Вариант 2: Render (Альтернатива Railway)

### Backend и AI Server на Render:
1. Зайдите на [render.com](https://render.com)
2. Создайте 2 Web Services:
   - Backend: `node backend/server.js`, порт 3001
   - AI Server: `node backend/ai-server.js`, порт 3002
3. Добавьте переменные окружения для каждого

### Frontend на Vercel:
1. Зайдите на [vercel.com](https://vercel.com)
2. Подключите репозиторий или загрузите проект
3. Настройки:
   - Framework: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`

---

## 🔧 Обновление URL в Frontend после деплоя

После деплоя серверов нужно обновить URL в коде. Есть два варианта:

### Вариант A: Использовать переменные окружения

1. Создайте файл `.env.production`:
```env
VITE_API_URL=https://backend-production-xxxx.up.railway.app
VITE_AI_SERVER_URL=https://ai-server-production-xxxx.up.railway.app
```

2. Обновите код, чтобы использовать эти переменные вместо `localhost:3001` и `localhost:3002`

### Вариант B: Быстрое решение - заменить в коде

Найдите все места, где используется `localhost:3001` и `localhost:3002` и замените на URL ваших серверов.

---

## 🚀 Быстрый деплой через Vercel (только Frontend)

Если нужно быстро задеплоить только фронтенд:

```bash
cd "/Users/dany/Авалин Калькулятор"
npm run build
npx vercel --prod
```

После деплоя получите URL вида: `https://ваш-проект.vercel.app`

**⚠️ Внимание:** Backend и AI Server нужно деплоить отдельно на Railway/Render!

---

## 📝 Чеклист перед деплоем

- [ ] Проверить, что проект собирается: `npm run build`
- [ ] Проверить, что `.env` файл содержит все необходимые переменные
- [ ] Убедиться, что база данных настроена (SQLite или PostgreSQL)
- [ ] Проверить, что API ключи (OpenAI, HuggingFace) добавлены
- [ ] Обновить URL в коде фронтенда на URL задеплоенных серверов

---

## 🔗 Полезные ссылки

- [Railway Documentation](https://docs.railway.app)
- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)

---

## 💡 Рекомендация

**Для быстрого старта:**
1. Задеплойте Frontend на Vercel (самый простой)
2. Задеплойте Backend и AI Server на Railway (всё в одном месте)
3. Обновите URL в коде фронтенда

**Для production:**
- Используйте PostgreSQL вместо SQLite
- Настройте собственный домен
- Добавьте мониторинг и логирование
