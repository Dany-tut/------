# 🔧 Решение проблемы с паролем

## ❌ Проблема:
API возвращает ошибку `FUNCTION_INVOCATION_FAILED` - это значит, что serverless функция не работает.

## 🔍 Возможные причины:

1. **Переменные окружения не установлены** в Vercel
2. **Проблема с подключением к Supabase**
3. **Ошибка в коде при инициализации БД**

---

## ✅ Решение:

### Шаг 1: Проверьте переменные окружения в Vercel

1. Зайдите в **Vercel Dashboard**
2. Откройте проект `avalin-react`
3. Перейдите в **"Settings"** → **"Environment Variables"**
4. Убедитесь, что установлены:
   - `POSTGRES_URL` (должна быть автоматически от Supabase)
   - `JWT_SECRET` = `my-super-secret-jwt-key-2024`
   - `ADMIN_PASSWORD` = `admin123`
5. Если `ADMIN_PASSWORD` нет - добавьте:
   - **Key:** `ADMIN_PASSWORD`
   - **Value:** `admin123`
   - Выберите: **Production, Preview, Development**
   - Нажмите **"Save"**

### Шаг 2: Проверьте логи в Vercel

1. Vercel Dashboard → **"Deployments"**
2. Выберите последний деплой
3. Перейдите в **"Functions"** → **"api"**
4. Откройте **"Logs"**
5. Ищите ошибки - там будет видно, в чём проблема

### Шаг 3: Пересоберите проект

После добавления переменных окружения:

```bash
npm run build
npx vercel --prod
```

Или через Vercel Dashboard:
- **"Deployments"** → **"Redeploy"**

---

## 🔍 Частые ошибки:

### Ошибка: "Cannot connect to database"
- Проверьте, что `POSTGRES_URL` установлен
- Проверьте, что таблицы созданы в Supabase

### Ошибка: "ADMIN_PASSWORD is not defined"
- Добавьте переменную `ADMIN_PASSWORD` в Vercel

### Ошибка: "Module not found"
- Проверьте, что все зависимости установлены
- Убедитесь, что `pg` установлен: `npm install pg @types/pg`

---

## 📝 Проверка через терминал:

Проверьте, что переменные окружения установлены:

```bash
# В Vercel Dashboard проверьте переменные
# Или через Vercel CLI:
npx vercel env ls
```

---

**После добавления переменных и редеплоя всё должно заработать! 🎯**







