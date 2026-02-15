# 🚀 Инструкция по деплою

## ✅ Что уже сделано:

1. ✅ Создан конфигурационный файл `src/config/api.ts` для управления URL
2. ✅ Обновлен код для использования переменных окружения
3. ✅ Все URL `localhost:3002` заменены на конфигурируемые

## 📋 Что нужно сделать:

### 1. Задеплойте Backend и AI Server на Railway

**Самый простой способ:**

1. Зайдите на [railway.app](https://railway.app)
2. Создайте проект и добавьте 2 сервиса:
   - **Backend**: `node backend/server.js`, порт 3001
   - **AI Server**: `node backend/ai-server.js`, порт 3002
3. Добавьте переменные окружения (см. `DEPLOY_QUICK_START.md`)
4. Скопируйте URL серверов

### 2. Обновите URL в коде

**Вариант A (рекомендуется):** Создайте `.env.production`:
```env
VITE_API_URL=https://ваш-backend-url.up.railway.app
VITE_AI_SERVER_URL=https://ваш-ai-server-url.up.railway.app
```

**Вариант B:** Отредактируйте `src/config/api.ts`:
```typescript
export const API_URL = 'https://ваш-backend-url.up.railway.app';
export const AI_SERVER_URL = 'https://ваш-ai-server-url.up.railway.app';
```

### 3. Задеплойте Frontend на Vercel

```bash
npm run build
npx vercel --prod
```

Или через веб-интерфейс Vercel (см. `DEPLOY_QUICK_START.md`)

## 📚 Подробные инструкции:

- **DEPLOY_QUICK_START.md** - пошаговая инструкция
- **DEPLOY_FULL_GUIDE.md** - полное руководство со всеми вариантами

## ⚡ Быстрая команда для деплоя:

```bash
# 1. Соберите проект
npm run build

# 2. Задеплойте на Vercel
npx vercel --prod
```

**Важно:** Перед деплоем убедитесь, что Backend и AI Server уже задеплоены и работают!

---

## 🔗 После деплоя:

Вы получите URL вида: `https://ваш-проект.vercel.app`

Откройте его с любого компьютера - всё будет работать! 🎉
