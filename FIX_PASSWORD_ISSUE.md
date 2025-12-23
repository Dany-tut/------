# 🔧 Исправление проблемы с паролем

## ❌ Проблема:
API возвращает ошибку `FUNCTION_INVOCATION_FAILED` - serverless функция не работает.

## ✅ Решение:

### Шаг 1: Установите переменные окружения в Vercel

1. Зайдите в **Vercel Dashboard**
2. Откройте проект `avalin-react`
3. Перейдите в **"Settings"** → **"Environment Variables"**
4. **Добавьте переменную:**
   - **Key:** `ADMIN_PASSWORD`
   - **Value:** `admin123`
   - Выберите: **Production, Preview, Development**
   - Нажмите **"Save"**

5. **Также добавьте (если нет):**
   - **Key:** `JWT_SECRET`
   - **Value:** `my-super-secret-jwt-key-2024`
   - Выберите: **Production, Preview, Development**
   - Нажмите **"Save"**

### Шаг 2: Проверьте POSTGRES_URL

1. В том же разделе **"Environment Variables"**
2. Найдите переменную `POSTGRES_URL`
3. Если её нет - значит Supabase не подключен правильно
4. Нажмите **"Show secret"** чтобы увидеть значение

### Шаг 3: Пересоберите проект

После добавления переменных:

```bash
npm run build
npx vercel --prod
```

Или через Vercel Dashboard:
- **"Deployments"** → **"Redeploy"** на последнем деплое

### Шаг 4: Проверьте логи

1. Vercel Dashboard → **"Deployments"**
2. Выберите последний деплой
3. **"Functions"** → **"api"** → **"Logs"**
4. Ищите ошибки - там будет видно, в чём проблема

---

## 🔍 Частые проблемы:

### Проблема 1: Переменные окружения не установлены
**Решение:** Добавьте `ADMIN_PASSWORD` и `JWT_SECRET` в Vercel

### Проблема 2: POSTGRES_URL не установлен
**Решение:** Убедитесь, что Supabase подключен к проекту в Vercel

### Проблема 3: Ошибка подключения к БД
**Решение:** Проверьте, что таблицы созданы в Supabase

---

## 📝 Быстрая проверка:

Попробуйте открыть API напрямую:
```
https://avalin-react.vercel.app/api/admin/login
```

Если видите ошибку - проверьте логи в Vercel.

---

**После добавления переменных и редеплоя всё должно заработать! 🎯**







