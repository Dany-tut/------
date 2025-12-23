# Структура проекта

Проект разделен на клиентскую и админскую части для предотвращения конфликтов при изменениях.

## Структура папок

```
src/
├── client/              # Клиентская часть (публичная)
│   ├── components/     # Компоненты только для клиентов
│   ├── hooks/          # Хуки только для клиентов
│   └── utils/          # Утилиты только для клиентов
│
├── admin/              # Админская часть
│   ├── components/     # Компоненты только для админов
│   ├── hooks/          # Хуки только для админов
│   └── utils/          # Утилиты только для админов
│
├── shared/             # Общие компоненты/утилиты
│   ├── components/     # Компоненты для обеих частей
│   └── utils/          # Утилиты для обеих частей
│
├── utils/
│   ├── themes/         # Конфигурации тем
│   │   ├── clientTheme.ts    # Тема клиентской части
│   │   └── adminTheme.ts     # Тема админской части
│   │
│   └── responsive/     # Адаптация для мобильной/ПК версий
│       ├── clientResponsive.ts  # Адаптация клиентской части
│       └── adminResponsive.ts   # Адаптация админской части
│
└── hooks/
    ├── client/         # Хуки для клиентской части
    │   ├── useClientTheme.ts
    │   └── useClientResponsive.ts
    │
    └── admin/          # Хуки для админской части
        ├── useAdminTheme.ts
        └── useAdminResponsive.ts
```

## Правила работы

### 1. Клиентская часть (`src/client/`, `src/hooks/client/`, `src/utils/themes/clientTheme.ts`)

- Используется только в публичной части приложения
- Изменения здесь НЕ влияют на админку
- Используйте `useClientTheme()` и `useClientResponsive()`

**Пример:**
```typescript
import { useClientTheme } from '@/hooks/client/useClientTheme';
import { useClientResponsive } from '@/hooks/client/useClientResponsive';

function ClientComponent() {
  const { theme, toggleTheme } = useClientTheme();
  const { isMobile } = useClientResponsive();
  // ...
}
```

### 2. Админская часть (`src/admin/`, `src/hooks/admin/`, `src/utils/themes/adminTheme.ts`)

- Используется только в админ-панели
- Изменения здесь НЕ влияют на клиентскую часть
- Используйте `useAdminTheme()` и `useAdminResponsive()`

**Пример:**
```typescript
import { useAdminTheme } from '@/hooks/admin/useAdminTheme';
import { useAdminResponsive } from '@/hooks/admin/useAdminResponsive';

function AdminComponent() {
  const { theme, toggleTheme } = useAdminTheme();
  const { isMobile } = useAdminResponsive();
  // ...
}
```

### 3. Общие компоненты (`src/shared/`, `src/components/shared/`)

- Используются в обеих частях
- НЕ должны содержать логику, специфичную для клиента или админа
- Изменения здесь влияют на обе части - будьте осторожны!

**Пример:**
```typescript
// ✅ Хорошо - общий компонент без специфичной логики
function Button({ children, onClick }) {
  return <button onClick={onClick}>{children}</button>;
}

// ❌ Плохо - содержит специфичную логику
function Button({ children, onClick, isAdmin }) {
  if (isAdmin) {
    // админская логика
  }
  // ...
}
```

## Темы

### Клиентская тема
- Конфигурация: `src/utils/themes/clientTheme.ts`
- Хук: `useClientTheme()`
- Хранится в `localStorage` как `client_theme`

### Админская тема
- Конфигурация: `src/utils/themes/adminTheme.ts`
- Хук: `useAdminTheme()`
- Хранится в `localStorage` как `admin_theme`

**Важно:** Темы независимы друг от друга. Можно иметь светлую тему в клиентской части и темную в админке одновременно.

## Адаптация (Responsive)

### Клиентская адаптация
- Конфигурация: `src/utils/responsive/clientResponsive.ts`
- Хук: `useClientResponsive()`
- Breakpoints можно изменить независимо от админки

### Админская адаптация
- Конфигурация: `src/utils/responsive/adminResponsive.ts`
- Хук: `useAdminResponsive()`
- Breakpoints можно изменить независимо от клиентской части

## Миграция существующего кода

### Шаг 1: Определите, где используется код
- Если только в клиентской части → переместите в `src/client/` или `src/hooks/client/`
- Если только в админке → переместите в `src/admin/` или `src/hooks/admin/`
- Если в обеих → оставьте в `src/shared/` или `src/components/shared/`

### Шаг 2: Обновите импорты
- Замените `useTheme` на `useClientTheme` или `useAdminTheme`
- Замените проверки `window.innerWidth < 768` на `useClientResponsive()` или `useAdminResponsive()`

### Шаг 3: Протестируйте
- Убедитесь, что изменения не сломали другую часть
- Проверьте работу тем независимо
- Проверьте адаптацию на мобильных и ПК

## Примеры миграции

### До:
```typescript
import { useTheme } from '@/hooks/useTheme';

function Component() {
  const { theme } = useTheme();
  const isMobile = window.innerWidth < 768;
}
```

### После (клиентская часть):
```typescript
import { useClientTheme } from '@/hooks/client/useClientTheme';
import { useClientResponsive } from '@/hooks/client/useClientResponsive';

function ClientComponent() {
  const { theme } = useClientTheme();
  const { isMobile } = useClientResponsive();
}
```

### После (админская часть):
```typescript
import { useAdminTheme } from '@/hooks/admin/useAdminTheme';
import { useAdminResponsive } from '@/hooks/admin/useAdminResponsive';

function AdminComponent() {
  const { theme } = useAdminTheme();
  const { isMobile } = useAdminResponsive();
}
```







