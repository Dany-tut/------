import { useState, useEffect } from 'react';

export function useAdminTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    // Проверяем сохраненную тему или системную
    const saved = localStorage.getItem('admin-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    // Проверяем системную тему
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    // Применяем тему к документу
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    // Сохраняем в localStorage
    localStorage.setItem('admin-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return { theme, toggleTheme };
}
