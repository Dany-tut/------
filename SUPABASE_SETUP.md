# 🚀 Настройка Supabase для Vercel

## Шаг 1: Получите Connection String из Supabase

1. В Supabase Dashboard откройте ваш проект
2. Перейдите в "Settings" → "Database"
3. Скопируйте "Connection string" (URI)
4. Формат: `postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres`

## Шаг 2: Установите переменные окружения в Vercel

1. Зайдите в [Vercel Dashboard](https://vercel.com/dashboard)
2. Откройте проект `avalin-react`
3. Перейдите в "Settings" → "Environment Variables"
4. Добавьте:
   ```
   DATABASE_URL = postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres
   JWT_SECRET = my-super-secret-jwt-key-2024
   ADMIN_PASSWORD = admin123
   ```
   ⚠️ **Важно:** Замените `[YOUR-PASSWORD]` на реальный пароль из Supabase!

## Шаг 3: Пересоберите и задеплойте

```bash
npm run build
npx vercel --prod
```

## Шаг 4: Проверьте работу

1. Откройте: https://avalin-react.vercel.app/admin/login
2. Введите пароль: `admin123`
3. Если вход успешен - всё работает! ✅

---

## ⚠️ Важно:

Код уже адаптирован для работы с PostgreSQL через Supabase. Адаптер автоматически определяет, использовать ли PostgreSQL (если есть `DATABASE_URL`) или SQLite (для локальной разработки).

---

## 🔧 Если что-то не работает:

1. **Проверьте переменные окружения в Vercel**
2. **Проверьте логи в Vercel Dashboard** → "Deployments" → выберите деплой → "Functions" → "api"
3. **Убедитесь, что пароль в DATABASE_URL правильный**







