# 🚀 Настройка Supabase в Vercel - Пошаговая инструкция

## ✅ Шаг 1: Переменные окружения уже установлены!

В Vercel Dashboard видно, что Supabase уже подключен. Переменные окружения автоматически установлены:
- `POSTGRES_URL` - connection string для PostgreSQL
- `POSTGRES_PRISMA_URL` - Prisma connection string
- `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE` - детали подключения

## 📝 Шаг 2: Создайте таблицы в Supabase

1. В Vercel Dashboard нажмите кнопку **"Open in Supabase"** (справа вверху)
2. В Supabase Dashboard перейдите в **"SQL Editor"** (в левом меню)
3. Откройте файл `SUPABASE_TABLES.sql` из проекта
4. Скопируйте весь SQL код
5. Вставьте в SQL Editor в Supabase
6. Нажмите **"Run"** (или Ctrl+Enter)

**ИЛИ** создайте таблицы через Table Editor:
1. Перейдите в **"Table Editor"**
2. Создайте 3 таблицы: `directions`, `functions`, `projects`
3. Добавьте колонки согласно схеме (см. `SUPABASE_TABLES.sql`)

## 🔧 Шаг 3: Обновите код для использования POSTGRES_URL

Код уже адаптирован! Адаптер автоматически использует `POSTGRES_URL` из Vercel.

## 🚀 Шаг 4: Пересоберите и задеплойте

```bash
npm run build
npx vercel --prod
```

Или через Vercel Dashboard:
1. Перейдите в **"Deployments"**
2. Нажмите **"Redeploy"** на последнем деплое

## ✅ Шаг 5: Проверьте работу

1. Откройте: https://avalin-react.vercel.app/admin/login
2. Введите пароль: `admin123`
3. Если вход успешен - всё работает! ✅

---

## 🔍 Если что-то не работает:

### Проверьте логи:
1. Vercel Dashboard → "Deployments" → выберите деплой
2. "Functions" → "api" → "Logs"
3. Ищите ошибки подключения к БД

### Проверьте переменные окружения:
1. Vercel Dashboard → "Settings" → "Environment Variables"
2. Убедитесь, что `POSTGRES_URL` установлен
3. Нажмите "Show secret" чтобы увидеть значение

### Проверьте таблицы в Supabase:
1. Откройте Supabase Dashboard
2. Перейдите в "Table Editor"
3. Убедитесь, что таблицы `directions`, `functions`, `projects` существуют

---

## 📝 Важно:

- Код автоматически использует PostgreSQL, если есть `POSTGRES_URL`
- Для локальной разработки (без `POSTGRES_URL`) используется SQLite
- Seed данные загрузятся автоматически при первом запуске

---

**После создания таблиц и редеплоя всё должно работать! 🎉**







