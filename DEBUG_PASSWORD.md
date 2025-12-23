# 🔍 Отладка проблемы с паролем

## ❌ Проблема:
Все переменные окружения установлены, но пароль все равно не работает.

## 🔍 Возможные причины:

### 1. Переменные не применены к текущему деплою
**Решение:** Пересоберите проект ПОСЛЕ добавления переменных

### 2. Переменные установлены не для Production
**Решение:** Убедитесь, что галочка "Production" стоит

### 3. Проблема с инициализацией БД
**Решение:** Проверьте логи в Vercel

---

## ✅ Пошаговая отладка:

### Шаг 1: Проверьте переменные окружения

1. Vercel Dashboard → **"Settings"** → **"Environment Variables"**
2. Убедитесь, что переменные установлены для **"Production"**:
   - `ADMIN_PASSWORD` = `admin123` ✅
   - `JWT_SECRET` = `my-super-secret-jwt-key-2024` ✅
   - `POSTGRES_URL` = (должна быть автоматически) ✅

### Шаг 2: Создайте НОВЫЙ деплой

**Важно:** После добавления переменных нужно создать НОВЫЙ деплой!

1. Vercel Dashboard → **"Deployments"**
2. Нажмите **"Create Deployment"** (или **"Redeploy"**)
3. Выберите последний коммит
4. Дождитесь завершения

### Шаг 3: Проверьте логи

1. Vercel Dashboard → **"Deployments"**
2. Выберите последний деплой (после добавления переменных)
3. **"Functions"** → **"api"** → **"Logs"**
4. Попробуйте войти снова
5. Посмотрите логи - там будет видно:
   - Какой пароль приходит
   - Какой пароль ожидается
   - Есть ли ошибки

### Шаг 4: Проверьте через API напрямую

Попробуйте проверить API напрямую:

```bash
curl -X POST https://avalin-react.vercel.app/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"password":"admin123"}'
```

Если видите ошибку - проверьте логи.

---

## 🔧 Альтернативное решение: Добавить логирование

Можно временно добавить логирование в код, чтобы увидеть, какой пароль используется:

```javascript
app.post('/api/admin/login', async (req, res) => {
  try {
    await ensureDbInitialized();
    const { password } = req.body;
    console.log('Received password:', password);
    console.log('Expected password:', ADMIN_PASSWORD);
    console.log('Match:', password === ADMIN_PASSWORD);
    if (password === ADMIN_PASSWORD) {
      const token = jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token });
    } else {
      res.status(401).json({ error: 'Неверный пароль' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});
```

После этого проверьте логи в Vercel.

---

## 📝 Важно:

- Переменные окружения применяются только к **НОВЫМ** деплоям
- После добавления переменных **обязательно** создайте новый деплой
- Убедитесь, что переменные установлены для **Production** окружения

---

**Попробуйте создать новый деплой после проверки переменных! 🎯**







