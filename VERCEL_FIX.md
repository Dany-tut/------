# 🔧 Исправление ошибки 404 на Vercel

## Проблема
Ошибка `404: NOT_FOUND` или `DEPLOYMENT_NOT_FOUND` на Vercel.

## Решение

### Вариант 1: Передеплой через CLI

1. Убедитесь, что проект собирается локально:
```bash
cd "/Users/dany/Авалин Калькулятор"
npm run build
```

2. Проверьте, что папка `dist` создалась и содержит файлы:
```bash
ls -la dist
```

3. Задеплойте заново:
```bash
npx vercel --prod
```

### Вариант 2: Через веб-интерфейс Vercel

1. Зайдите на [vercel.com](https://vercel.com)
2. Найдите ваш проект
3. Перейдите в "Settings" → "General"
4. Проверьте настройки:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
5. Нажмите "Redeploy" в разделе "Deployments"

### Вариант 3: Удалить и создать проект заново

1. В Vercel удалите текущий проект
2. Создайте новый проект:
   - "Add New Project"
   - Подключите GitHub репозиторий (если есть)
   - Или загрузите проект через CLI: `npx vercel`
3. Настройки:
   - Framework: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`

## Проверка конфигурации

Убедитесь, что файл `vercel.json` содержит правильную конфигурацию (уже обновлен).

## Если проблема сохраняется

1. Проверьте логи деплоя в Vercel Dashboard → Deployments → выберите деплой → Logs
2. Убедитесь, что все зависимости установлены
3. Проверьте, что нет ошибок в консоли при сборке

## Быстрая проверка

```bash
# 1. Очистите кеш и пересоберите
rm -rf dist node_modules/.vite
npm run build

# 2. Проверьте содержимое dist
ls -la dist

# 3. Задеплойте
npx vercel --prod
```
