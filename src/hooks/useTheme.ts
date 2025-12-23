import { useState, useEffect } from 'react';

type Theme = 'light' | 'dark';

export function useTheme() {
  const getInitialTheme = (): Theme => {
    const savedTheme = localStorage.getItem('theme') as Theme;
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
    // По умолчанию используем светлую тему
    return 'light';
  };

  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  // Синхронизация между всеми экземплярами useTheme через кастомное событие
  useEffect(() => {
    // Слушаем кастомное событие для синхронизации в той же вкладке
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<Theme>;
      const newTheme = customEvent.detail;
      // Игнорируем события от самого себя, чтобы избежать бесконечного цикла
      if (newTheme !== theme && (newTheme === 'light' || newTheme === 'dark')) {
        setTheme(newTheme);
      }
    };
    
    window.addEventListener('themechange', handleThemeChange);
    
    return () => {
      window.removeEventListener('themechange', handleThemeChange);
    };
  }, [theme]);

  // Применяем тему к DOM с плавным переходом
  useEffect(() => {
    const root = document.documentElement;
    
    // Добавляем класс для плавного перехода
    root.style.transition = 'background-color 0.4s cubic-bezier(0.4, 0, 0.2, 1), color 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
    
    root.classList.remove('dark');
    if (theme === 'dark') {
      root.classList.add('dark');
    }
    localStorage.setItem('theme', theme);
    
    // Отправляем кастомное событие для синхронизации в той же вкладке
    window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
    
    // Убираем transition после завершения анимации
    const timer = setTimeout(() => {
      root.style.transition = '';
    }, 400);
    
    return () => clearTimeout(timer);
  }, [theme]);

  const toggleTheme = () => {
    const newTheme: Theme = theme === 'light' ? 'dark' : 'light';
    
    // Немедленно применяем тему
    const root = document.documentElement;
    root.classList.remove('dark');
    if (newTheme === 'dark') {
      root.classList.add('dark');
    }
    
    setTheme(newTheme);
  };

  return { 
    theme,
    themeMode: theme, // Для обратной совместимости
    toggleTheme, 
    setTheme 
  };
}

