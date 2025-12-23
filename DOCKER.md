# Docker инструкции

## Быстрый старт

### Запуск всего проекта (frontend + backend)

```bash
docker-compose up -d
```

После запуска:
- **Frontend**: http://localhost
- **Backend API**: http://localhost:3001
- **API через frontend**: http://localhost/api

### Остановка

```bash
docker-compose down
```

### Просмотр логов

```bash
# Все сервисы
docker-compose logs -f

# Только backend
docker-compose logs -f backend

# Только frontend
docker-compose logs -f frontend
```

## Отдельная сборка и запуск

### Frontend

```bash
# Сборка образа
docker build -t avalin-frontend .

# Запуск контейнера
docker run -d -p 80:80 --name avalin-frontend avalin-frontend
```

### Backend

```bash
# Сборка образа
docker build -f Dockerfile.backend -t avalin-backend .

# Запуск контейнера
docker run -d -p 3001:3001 \
  -v $(pwd)/backend/database.db:/app/backend/database.db \
  -v $(pwd)/backend/uploads:/app/backend/uploads \
  -e JWT_SECRET=your-secret-key \
  -e ADMIN_PASSWORD=admin123 \
  --name avalin-backend \
  avalin-backend
```

## Переменные окружения

Создайте файл `.env` в корне проекта:

```env
JWT_SECRET=your-very-secret-key-change-this
ADMIN_PASSWORD=your-admin-password
```

Затем запустите:

```bash
docker-compose --env-file .env up -d
```

## Обновление после изменений

### Пересборка и перезапуск

```bash
# Остановить контейнеры
docker-compose down

# Пересобрать образы
docker-compose build --no-cache

# Запустить заново
docker-compose up -d
```

### Только frontend (если изменился только фронтенд)

```bash
docker-compose up -d --build frontend
```

### Только backend (если изменился только backend)

```bash
docker-compose up -d --build backend
```

## Полезные команды

### Вход в контейнер

```bash
# Backend
docker exec -it avalin-backend sh

# Frontend
docker exec -it avalin-frontend sh
```

### Просмотр используемых портов

```bash
docker-compose ps
```

### Очистка

```bash
# Остановить и удалить контейнеры
docker-compose down

# Удалить также volumes (осторожно - удалит данные!)
docker-compose down -v

# Удалить образы
docker-compose down --rmi all
```

## Структура

- `Dockerfile` - для production сборки frontend с nginx
- `Dockerfile.backend` - для backend сервера
- `docker-compose.yml` - оркестрация всех сервисов
- `nginx.conf` - конфигурация nginx для frontend

## Примечания

1. **База данных**: SQLite файл сохраняется в `./backend/database.db` через volume, чтобы данные не терялись при перезапуске контейнера.

2. **Загруженные файлы**: Файлы из `backend/uploads` также сохраняются через volume.

3. **API проксирование**: Nginx автоматически проксирует запросы `/api/*` на backend контейнер.

4. **Production**: Для production рекомендуется:
   - Использовать переменные окружения для секретов
   - Настроить SSL/TLS (HTTPS)
   - Использовать внешнюю базу данных вместо SQLite
   - Настроить мониторинг и логирование










