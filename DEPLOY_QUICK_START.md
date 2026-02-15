# 🚀 Быстрый старт: Деплой на серверы

## Шаг 1: Деплой Backend и AI Server на Railway

1. Зайдите на [railway.app](https://railway.app) и войдите через GitHub

2. Создайте новый проект: "New Project" → "Deploy from GitHub repo" (или "Empty Project")

3. **Добавьте Backend сервис:**
   - "+ New" → "Empty Service"
   - Name: `backend`
   - Start Command: `node backend/server.js`
   - Port: `3001`
   - Variables:
     ```
     NODE_ENV=production
     PORT=3001
     JWT_SECRET=ваш-секретный-ключ
     ADMIN_PASSWORD=ваш-пароль
     USE_POSTGRES=false
     ```

4. **Добавьте AI Server сервис:**
   - "+ New" → "Empty Service"
   - Name: `ai-server`
   - Start Command: `node backend/ai-server.js`
   - Port: `3002`
   - Variables:
     ```
     NODE_ENV=production
     AI_SERVER_PORT=3002
     USE_POSTGRES=false
     OPENAI_API_KEY=ваш-openai-ключ
     HUGGINGFACE_API_KEY=ваш-huggingface-ключ
     ```

5. **Получите URL серверов:**
   - В настройках каждого сервиса найдите "Settings" → "Networking"
   - Скопируйте URL (например: `https://backend-production-xxxx.up.railway.app`)

## Шаг 2: Обновление URL в Frontend

1. Создайте файл `.env.production` в корне проекта:
   ```env
   VITE_API_URL=https://ваш-backend-url.up.railway.app
   VITE_AI_SERVER_URL=https://ваш-ai-server-url.up.railway.app
   ```

2. Или обновите файл `src/config/api.ts` напрямую, заменив URL в строках:
   ```typescript
   export const API_URL = 'https://ваш-backend-url.up.railway.app';
   export const AI_SERVER_URL = 'https://ваш-ai-server-url.up.railway.app';
   ```

## Шаг 3: Деплой Frontend на Vercel

1. Зайдите на [vercel.com](https://vercel.com) и войдите через GitHub

2. Нажмите "Add New Project"

3. Подключите ваш GitHub репозиторий (или загрузите проект)

4. Настройки:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Environment Variables:
     - `VITE_API_URL` = ваш backend URL
     - `VITE_AI_SERVER_URL` = ваш AI server URL

5. Нажмите "Deploy"

6. После деплоя получите URL вида: `https://ваш-проект.vercel.app`

## Готово! 🎉

Теперь вы можете открыть приложение с любого компьютера по URL Vercel!

---

## 🔧 Если что-то не работает:

1. **Проверьте логи серверов** в Railway (Settings → Logs)
2. **Проверьте переменные окружения** - все ли правильно указаны
3. **Проверьте CORS** - убедитесь, что серверы разрешают запросы с вашего фронтенда
4. **Проверьте консоль браузера** (F12) на наличие ошибок

## 📝 Важно:

- Backend и AI Server должны быть запущены и доступны
- URL должны быть с `https://` (не `http://`)
- Переменные окружения должны быть установлены перед сборкой фронтенда
