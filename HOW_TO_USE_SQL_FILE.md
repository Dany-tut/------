# 📝 Как использовать файл SUPABASE_TABLES.sql

## 📍 Где находится файл:

Файл `SUPABASE_TABLES.sql` находится в **корне вашего проекта**:
```
/Users/dany/грабер/SUPABASE_TABLES.sql
```

---

## 🔍 Как открыть файл:

### Вариант 1: Через редактор кода (VS Code, Cursor и т.д.)
1. Откройте проект в редакторе
2. В файловом дереве найдите файл `SUPABASE_TABLES.sql` в корне проекта
3. Откройте его
4. Скопируйте весь код (Ctrl+A, Ctrl+C)

### Вариант 2: Через терминал
```bash
cat SUPABASE_TABLES.sql
```
Или откройте в редакторе:
```bash
open SUPABASE_TABLES.sql
```

### Вариант 3: Просто скопируйте код ниже

---

## 📋 SQL код для копирования:

Скопируйте весь этот код и вставьте в Supabase SQL Editor:

```sql
-- SQL скрипт для создания таблиц в Supabase
-- Выполните этот скрипт в Supabase SQL Editor

-- Таблица направлений
CREATE TABLE IF NOT EXISTS directions (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  "previewMedia" TEXT
);

-- Таблица функций
CREATE TABLE IF NOT EXISTS functions (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  "shortDescription" TEXT,
  "fullDescription" TEXT,
  category VARCHAR(50) NOT NULL,
  tags TEXT,
  "priceRub" INTEGER NOT NULL,
  "previewMedia" TEXT,
  "isActive" INTEGER DEFAULT 1,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица проектов
CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(255) PRIMARY KEY,
  token VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'draft',
  "clientName" TEXT,
  company TEXT,
  city TEXT,
  phone TEXT,
  email TEXT,
  "directionId" TEXT,
  "projectTitle" TEXT,
  "mainRequestText" TEXT,
  "selectedFunctions" TEXT,
  pricing TEXT,
  attachments TEXT,
  "costCalculation" TEXT,
  "calculatorParams" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Создание индексов для оптимизации
CREATE INDEX IF NOT EXISTS idx_projects_token ON projects(token);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_functions_category ON functions(category);
CREATE INDEX IF NOT EXISTS idx_functions_isActive ON functions("isActive");
```

---

## ✅ Что делать дальше:

1. **Скопируйте весь SQL код выше** (или из файла)
2. **Откройте Supabase SQL Editor**
3. **Вставьте код** в редактор
4. **Нажмите "Run"** (или Ctrl+Enter / Cmd+Enter)
5. **Проверьте**, что таблицы созданы в "Table Editor"

---

**Готово! После этого пересоберите проект и всё заработает! 🎉**







